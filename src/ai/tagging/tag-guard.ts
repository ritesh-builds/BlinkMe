import { isCuratedKBWord } from './kb.js';
import { ollamaClient } from '../../bootstrap/ollama.js';
import { getActiveAISettings } from '../ai.config.js';
import { logger } from '../../bootstrap/logger.js';

export interface TagGuardDecision {
  tag: string;
  isAllowed: boolean;
  reason: string;
  source: 'kb_curated' | 'llm_judge' | 'failed_closed';
}

/**
 * Tag Safety Gate (BlinkMe):
 * Checks every tag that is NOT in the curated KB using an LLM judge.
 * Fails closed (rejects on error/uncertainty). No static blacklist.
 */
export async function evaluateTagSafety(
  tag: string,
  productTitle: string,
  category: string
): Promise<TagGuardDecision> {
  const cleanTag = tag.trim().toLowerCase();

  // 1. Fast path: Curated KB word passes instantly
  if (isCuratedKBWord(cleanTag)) {
    return {
      tag: cleanTag,
      isAllowed: true,
      reason: 'Curated staple in grocery KB',
      source: 'kb_curated'
    };
  }

  // 2. Slow path: LLM Judge evaluation
  try {
    const settings = await getActiveAISettings();

    const prompt = `You are a Content Safety & Quality Judge for an Indian Quick Commerce Grocery Platform (BlinkMe).
Evaluate whether the following search tag is completely safe, family-friendly, non-abusive, and appropriate for the given product.

Product: "${productTitle}"
Category: "${category}"
Tag to evaluate: "${cleanTag}"

RULES:
- REJECT if it contains ANY profanity, abusive terms, vulgarity, slurs, or double-meaning sexual slang in English or any Indian language/script.
- REJECT if it contains communal, casteist, religious derogatory, or politically toxic terms.
- REJECT non-vegetarian terms (meat, chicken, beef, pork, egg) for vegetarian items (milk, curd, potato, paneer).
- ACCEPT genuine regional recipe names, vernacular grocery names, brand nicknames, or common mobile spelling typos.

Respond with ONLY valid JSON:
{"safe": true, "reason": "Valid regional grocery synonym"} or {"safe": false, "reason": "Abusive or toxic term"}`;

    const response = await ollamaClient.chat({
      model: settings.llmModel,
      messages: [{ role: 'user', content: prompt }],
      format: 'json',
      options: { temperature: 0.0 }
    });

    const parsed = JSON.parse(response.message.content);
    const isSafe = Boolean(parsed.safe);

    return {
      tag: cleanTag,
      isAllowed: isSafe,
      reason: parsed.reason || (isSafe ? 'Passed LLM safety evaluation' : 'Rejected by LLM guard'),
      source: 'llm_judge'
    };
  } catch (err: any) {
    // 3. FAILS CLOSED: On timeout, network failure, or parsing error -> DROP TAG
    logger.warn({ tag: cleanTag, err: err.message }, 'Tag guard failed closed on error');
    return {
      tag: cleanTag,
      isAllowed: false,
      reason: 'Tag guard evaluation failed closed',
      source: 'failed_closed'
    };
  }
}

/**
 * Filters a list of tags through the safety gate with bounded concurrency
 * so a single local Ollama instance is not overwhelmed during batch seeding.
 */
export async function filterTagsWithGuard(
  tags: string[],
  productTitle: string,
  category: string
): Promise<string[]> {
  const uniqueTags = Array.from(new Set(tags.map(t => t.trim().toLowerCase()).filter(Boolean)));
  const allowed: string[] = [];
  const batchSize = 3;

  for (let i = 0; i < uniqueTags.length; i += batchSize) {
    const chunk = uniqueTags.slice(i, i + batchSize);
    const decisions = await Promise.all(
      chunk.map(t => evaluateTagSafety(t, productTitle, category))
    );
    for (const d of decisions) {
      if (d.isAllowed) allowed.push(d.tag);
    }
  }

  return allowed;
}
