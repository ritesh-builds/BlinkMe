import { isToxicOrAbusive, violatesDietaryPurity, isValidScript } from './tag-rules.js';

export interface CleanedTagsResult {
  regional_native: Record<string, string[]>;
  romanized: string[];
  common_typos: string[];
  flat_search_tokens: string[];
}

export function sanitizeAndValidateTags(
  rawTags: {
    regional_native?: Record<string, string[]>;
    romanized?: string[];
    common_typos?: string[];
  },
  category?: string
): CleanedTagsResult {
  const sanitizedRegional: Record<string, string[]> = {};
  const flatSet = new Set<string>();

  // 1. Process Regional Native Scripts
  if (rawTags.regional_native) {
    for (const [lang, tagList] of Object.entries(rawTags.regional_native)) {
      if (!Array.isArray(tagList)) continue;

      const validList: string[] = [];
      for (const t of tagList) {
        if (typeof t !== 'string') continue;
        const clean = t.trim();
        if (clean.length < 2) continue;

        // Autonomous guardrail checks
        if (isToxicOrAbusive(clean)) continue;
        if (violatesDietaryPurity(clean, category)) continue;
        if (!isValidScript(clean, lang)) continue; // Drop script leaks

        validList.push(clean);
        flatSet.add(clean.toLowerCase());
      }

      if (validList.length > 0) {
        sanitizedRegional[lang] = [...new Set(validList)];
      }
    }
  }

  // 2. Process Romanized transliterations
  const sanitizedRomanized: string[] = [];
  if (Array.isArray(rawTags.romanized)) {
    for (const t of rawTags.romanized) {
      if (typeof t !== 'string') continue;
      const clean = t.trim().toLowerCase();
      if (clean.length < 2) continue;

      if (isToxicOrAbusive(clean)) continue;
      if (violatesDietaryPurity(clean, category)) continue;

      sanitizedRomanized.push(clean);
      flatSet.add(clean);
    }
  }

  // 3. Process Common Typos
  const sanitizedTypos: string[] = [];
  if (Array.isArray(rawTags.common_typos)) {
    for (const t of rawTags.common_typos) {
      if (typeof t !== 'string') continue;
      const clean = t.trim().toLowerCase();
      if (clean.length < 2) continue;

      if (isToxicOrAbusive(clean)) continue;
      if (violatesDietaryPurity(clean, category)) continue;

      sanitizedTypos.push(clean);
      flatSet.add(clean);
    }
  }

  return {
    regional_native: sanitizedRegional,
    romanized: [...new Set(sanitizedRomanized)],
    common_typos: [...new Set(sanitizedTypos)],
    flat_search_tokens: Array.from(flatSet)
  };
}

