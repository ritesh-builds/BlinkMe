import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  // Server
  PORT: parseInt(process.env.PORT || '5004', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  ADMIN_KEY: process.env.ADMIN_KEY || 'dev-admin-key',

  // Mongo (Database name: blinkme)
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/blinkme',
  DB_NAME: process.env.DB_NAME || 'blinkme',

  // Redis (Uses DB 1 to isolate from other apps)
  REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379/1',

  // Kafka (Prefix: blinkme.)
  KAFKA_BROKERS: (process.env.KAFKA_BROKERS || '127.0.0.1:9092').split(','),
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || 'blinkme',
  KAFKA_TOPIC_PREFIX: process.env.KAFKA_TOPIC_PREFIX || 'blinkme.',

  // Typesense (Collection prefix: blinkme_)
  TYPESENSE_URL: process.env.TYPESENSE_URL || 'http://127.0.0.1:8108',
  TYPESENSE_API_KEY: process.env.TYPESENSE_API_KEY || 'xyzBlinkMeTypesenseKey123',
  TYPESENSE_COLLECTION_PREFIX: process.env.TYPESENSE_COLLECTION_PREFIX || 'blinkme_',

  // AI Defaults (Ollama local by default, zero cloud cost)
  AI_LLM_PROVIDER: process.env.AI_LLM_PROVIDER || 'ollama',
  AI_LLM_MODEL: process.env.AI_LLM_MODEL || 'gemma3:latest',
  AI_EMBED_PROVIDER: process.env.AI_EMBED_PROVIDER || 'ollama',
  AI_EMBED_MODEL: process.env.AI_EMBED_MODEL || 'bge-m3:latest',
  AI_EMBED_DIMS: parseInt(process.env.AI_EMBED_DIMS || '1024', 10),
  OLLAMA_URL: process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
  AI_TIMEOUT_MS: parseInt(process.env.AI_TIMEOUT_MS || '8000', 10),

  // Cloud API Keys (optional for live provider switching)
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',

  // Rate Limits
  RATE_LIMIT_SEARCH_PER_MIN: parseInt(process.env.RATE_LIMIT_SEARCH_PER_MIN || '120', 10),
  RATE_LIMIT_EVENTS_PER_MIN: parseInt(process.env.RATE_LIMIT_EVENTS_PER_MIN || '300', 10)
};
