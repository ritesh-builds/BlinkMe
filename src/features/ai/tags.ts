import { ollamaClient } from '../../bootstrap/ollama.js';
import { ENV } from '../../bootstrap/env.js';
import { logger } from '../../bootstrap/logger.js';
import { INDIC_TAGS_SYSTEM_PROMPT, buildTagPrompt } from './tags.prompt.js';
import { sanitizeAndValidateTags, CleanedTagsResult } from './tag-rules.check.js';

export async function generateIndicTags(title: string, category?: string): Promise<CleanedTagsResult> {
  try {
    const prompt = buildTagPrompt(title, category);

    const response = await ollamaClient.chat({
      model: ENV.TAG_MODEL,
      messages: [
        { role: 'system', content: INDIC_TAGS_SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      format: 'json',
      options: {
        temperature: 0.2
      }
    });

    const parsed = JSON.parse(response.message.content);
    const sanitized = sanitizeAndValidateTags(parsed, category);

    logger.info({
      title,
      tagCount: sanitized.flat_search_tokens.length
    }, 'Pan-Indic tags generated via Gemma 3');

    return sanitized;
  } catch (err: any) {
    logger.warn({ err: err.message, title }, 'Ollama Gemma 3 call failed or not running, falling back to heuristic tags');
    return generateFallbackIndicTags(title, category);
  }
}

/**
 * Resilient deterministic fallback in case Ollama is temporarily offline
 */
export function generateFallbackIndicTags(title: string, category?: string): CleanedTagsResult {
  const normalized = title.toLowerCase();
  const tokens = normalized.split(/\s+/).filter(t => t.length > 2);

  const fallbackMap: Record<string, { hi: string[]; mr: string[]; bn: string[]; ta: string[]; roman: string[]; typos: string[] }> = {
    potato: {
      hi: ['आलू'],
      mr: ['बटाटा'],
      bn: ['আলু'],
      ta: ['உருளைக்கிழங்கு'],
      roman: ['aaloo', 'aloo', 'batata', 'urulaikizhangu'],
      typos: ['potatto', 'poteto', 'aalu', 'allu']
    },
    milk: {
      hi: ['दूध'],
      mr: ['दूध'],
      bn: ['দুধ'],
      ta: ['பால்'],
      roman: ['doodh', 'dudh', 'paal', 'haalu'],
      typos: ['milkk', 'dood', 'dhudh']
    },
    onion: {
      hi: ['प्याज'],
      mr: ['कांदा'],
      bn: ['পেঁয়াজ'],
      ta: ['வெங்காயம்'],
      roman: ['pyaz', 'kanda', 'vengayam'],
      typos: ['onon', 'pyaj', 'kandaa']
    },
    tomato: {
      hi: ['टमाटर'],
      mr: ['टोमॅटो'],
      bn: ['টমেটো'],
      ta: ['தக்காளி'],
      roman: ['tamatar', 'thakkali'],
      typos: ['tamato', 'tamatr']
    }
  };

  const raw: any = {
    regional_native: {},
    romanized: [...tokens],
    common_typos: []
  };

  for (const [key, mapping] of Object.entries(fallbackMap)) {
    if (normalized.includes(key)) {
      raw.regional_native.hi = mapping.hi;
      raw.regional_native.mr = mapping.mr;
      raw.regional_native.bn = mapping.bn;
      raw.regional_native.ta = mapping.ta;
      raw.romanized.push(...mapping.roman);
      raw.common_typos.push(...mapping.typos);
    }
  }

  return sanitizeAndValidateTags(raw, category);
}

