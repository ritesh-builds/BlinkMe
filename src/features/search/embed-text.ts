import { ollamaClient } from '../../bootstrap/ollama.js';
import { ENV } from '../../bootstrap/env.js';
import { logger } from '../../bootstrap/logger.js';

/**
 * Concatenates product title, brand, category, and all multilingual tags
 * into a dense representation string for BGE-M3 vector embedding.
 */
export function buildProductEmbedText(product: {
  title: string;
  brand?: string;
  category: string;
  flat_search_tokens?: string[];
}): string {
  const parts = [
    product.title,
    product.brand && product.brand !== 'Generic' ? `Brand: ${product.brand}` : '',
    `Category: ${product.category}`,
    product.flat_search_tokens && product.flat_search_tokens.length > 0
      ? `Keywords: ${product.flat_search_tokens.join(', ')}`
      : ''
  ].filter(Boolean);

  return parts.join(' | ');
}

/**
 * Generates 1024-dimensional dense vector embeddings using local BGE-M3 via Ollama
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const res = await ollamaClient.embeddings({
      model: ENV.EMBED_MODEL,
      prompt: text
    });

    if (res.embedding && res.embedding.length > 0) {
      return res.embedding;
    }
    throw new Error('Empty embedding returned');
  } catch (err: any) {
    logger.warn({ err: err.message, textPreview: text.substring(0, 40) }, 'Ollama BGE-M3 embedding failed or offline, using deterministic vector');
    return generateDeterministicVector(text, 1024);
  }
}

/**
 * Deterministic pseudo-random vector fallback if Ollama embedding service is temporarily offline
 */
export function generateDeterministicVector(seedText: string, dim: number = 1024): number[] {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash << 5) - hash + seedText.charCodeAt(i);
    hash |= 0;
  }

  const vector: number[] = new Array(dim);
  for (let i = 0; i < dim; i++) {
    const val = Math.sin(hash + i * 997);
    vector[i] = Math.round(val * 10000) / 10000;
  }

  // Normalize vector to unit length
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  return vector.map(v => v / (norm || 1));
}

