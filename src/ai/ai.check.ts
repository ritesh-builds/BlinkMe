import { ollamaClient } from '../bootstrap/ollama.js';
import { getActiveAISettings } from './ai.config.js';
import { logger } from '../bootstrap/logger.js';

async function checkAI(): Promise<void> {
  logger.info('🔍 Running Jaldi V2 AI Provider & Model Check...');
  const settings = await getActiveAISettings();

  // 1. Check LLM Model (Gemma 3)
  try {
    const chatRes = await ollamaClient.chat({
      model: settings.llmModel,
      messages: [{ role: 'user', content: 'Say "OK"' }]
    });
    logger.info({ model: settings.llmModel, response: chatRes.message.content.trim() }, '✅ LLM Model Online');
  } catch (err: any) {
    logger.error({ err: err.message, model: settings.llmModel }, '❌ LLM Model Failed');
  }

  // 2. Check Embedding Model (BGE-M3)
  try {
    const embedRes = await ollamaClient.embeddings({
      model: settings.embedModel,
      prompt: 'amul milk'
    });
    logger.info({ model: settings.embedModel, dims: embedRes.embedding.length }, '✅ Embedding Model Online');
  } catch (err: any) {
    logger.error({ err: err.message, model: settings.embedModel }, '❌ Embedding Model Failed');
  }

  process.exit(0);
}

checkAI();

