import { ollamaClient } from '../../bootstrap/ollama.js';
import { getActiveAISettings } from '../ai.config.js';
import { filterTagsWithGuard } from './tag-guard.js';
import { logger } from '../../bootstrap/logger.js';

/**
 * Instant deterministic rule tags (no LLM latency)
 */
export function extractRuleTags(title: string, brand?: string, category?: string, packSize?: string): string[] {
  const tags = new Set<string>();

  // Title words
  const words = title.toLowerCase().split(/[\s,+/()_-]+/).filter(w => w.length > 2);
  words.forEach(w => tags.add(w));

  if (brand && brand !== 'Generic') tags.add(brand.toLowerCase());
  if (category) tags.add(category.toLowerCase());
  if (packSize) tags.add(packSize.toLowerCase());

  return Array.from(tags);
}

/**
 * Generates Pan-Indic tags using LLM (Gemma 3) and verifies with Tag Guard
 */
export async function generateEnrichedTags(
  title: string,
  category: string,
  brand?: string,
  packSize?: string
): Promise<{ ruleTags: string[]; aiTags: string[]; allVerifiedTags: string[] }> {
  const ruleTags = extractRuleTags(title, brand, category, packSize);
  const settings = await getActiveAISettings();

  let rawAiTags: string[] = [];

  try {
    const prompt = `You are Jaldi V2 Indic Grocery Tagging Engine.
Product: "${title}" | Category: "${category}"

Generate 10-15 high-intent grocery search keywords:
1. Native names in Hindi (दूध), Marathi (बटाटा), Tamil (பால்), Bengali (আলু), Telugu, Kannada, Gujarati.
2. Romanized spellings (doodh, batata, urulaikizhangu, kanda).
3. Common mobile typos (potatto, milkk, dood).

Output ONLY JSON:
{"tags": ["doodh", "दूध", "paal", "பால்", "batata", "milkk"]}`;

    const response = await ollamaClient.chat({
      model: settings.llmModel,
      messages: [{ role: 'user', content: prompt }],
      format: 'json',
      options: { temperature: 0.1 }
    });

    const parsed = JSON.parse(response.message.content);
    if (Array.isArray(parsed.tags)) {
      rawAiTags = parsed.tags.map((t: string) => String(t).trim().toLowerCase());
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, 'LLM tag generation warning, relying on rule tags');
  }

  // Pass ALL candidate tags through the Tag Safety Gate (fails closed)
  const candidateTags = Array.from(new Set([...ruleTags, ...rawAiTags]));
  const verifiedTags = await filterTagsWithGuard(candidateTags, title, category);

  return {
    ruleTags,
    aiTags: rawAiTags,
    allVerifiedTags: verifiedTags
  };
}

