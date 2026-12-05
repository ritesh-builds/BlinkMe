import { Ollama } from 'ollama';
import { ENV } from './env.js';
import { logger } from './logger.js';

export const ollamaClient = new Ollama({ host: ENV.OLLAMA_URL });

export async function checkOllamaHealth(): Promise<void> {
  try {
    const list = await ollamaClient.list();
    const modelNames = list.models.map((m: any) => m.name);
    logger.info({ models: modelNames }, 'Ollama is online');
  } catch {
    logger.warn(`Ollama not reachable at ${ENV.OLLAMA_URL} — start Ollama before using AI features`);
  }
}
