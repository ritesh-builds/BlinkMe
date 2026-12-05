import { redis } from '../bootstrap/redis.js';
import { ENV } from '../bootstrap/env.js';
import { logger } from '../bootstrap/logger.js';

export interface AISettings {
  llmProvider: string;
  llmModel: string;
  embedProvider: string;
  embedModel: string;
  embedDims: number;
}

export async function getActiveAISettings(): Promise<AISettings> {
  try {
    const cached = await redis.get('settings:ai');
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (err: any) {
    // fallback to env
  }

  return {
    llmProvider: ENV.AI_LLM_PROVIDER,
    llmModel: ENV.AI_LLM_MODEL,
    embedProvider: ENV.AI_EMBED_PROVIDER,
    embedModel: ENV.AI_EMBED_MODEL,
    embedDims: ENV.AI_EMBED_DIMS
  };
}

export async function updateAISettings(settings: Partial<AISettings>): Promise<AISettings> {
  const current = await getActiveAISettings();
  const updated: AISettings = { ...current, ...settings };
  await redis.set('settings:ai', JSON.stringify(updated));
  logger.info({ updated }, 'AI settings updated live in Redis');
  return updated;
}

