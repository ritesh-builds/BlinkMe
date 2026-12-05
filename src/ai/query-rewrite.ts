import { redis } from '../bootstrap/redis.js';
import { ollamaClient } from '../bootstrap/ollama.js';
import { getActiveAISettings } from './ai.config.js';
import { logger } from '../bootstrap/logger.js';

/**
 * Checks Redis for cached Hinglish query rewrite
 */
export async function getCachedQueryRewrite(query: string): Promise<string | null> {
  try {
    const key = `rewrite:${query.trim().toLowerCase()}`;
    return await redis.get(key);
  } catch {
    return null;
  }
}

/**
 * Asynchronous background Hinglish rewrite using Gemma 3
 * Writes result to Redis so the next shopper gets instant retrieval
 */
export async function triggerAsyncQueryRewrite(query: string): Promise<void> {
  const clean = query.trim().toLowerCase();
  // Don't rewrite simple single words like 'milk', 'doodh', 'aaloo'
  if (clean.split(/\s+/).length < 2) return;

  try {
    const settings = await getActiveAISettings();

    const prompt = `Rewrite this Indian shopper's colloquial Hinglish search into 2-3 standard Indian grocery keywords.
Shopper Query: "${clean}"

Respond with ONLY JSON:
{"rewritten": "milk bread"}`;

    const res = await ollamaClient.chat({
      model: settings.llmModel,
      messages: [{ role: 'user', content: prompt }],
      format: 'json',
      options: { temperature: 0.1 }
    });

    const parsed = JSON.parse(res.message.content);
    if (parsed.rewritten) {
      const key = `rewrite:${clean}`;
      await redis.set(key, parsed.rewritten, 'EX', 86400 * 7); // 7 day cache
      logger.info({ query: clean, rewritten: parsed.rewritten }, 'Hinglish query rewrite cached');
    }
  } catch (err: any) {
    // Non-blocking background worker
  }
}

