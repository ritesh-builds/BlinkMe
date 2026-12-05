/**
 * Autonomous Guardrail Rules for Indian Quick Commerce E-Commerce Tags
 */

// Script Unicode Ranges for Indic validation
export const SCRIPT_RANGES: Record<string, [number, number]> = {
  hi: [0x0900, 0x097f], // Devanagari (Hindi, Marathi, Rajasthani)
  mr: [0x0900, 0x097f],
  raj: [0x0900, 0x097f],
  bn: [0x0980, 0x09ff], // Bengali
  gu: [0x0a80, 0x0aff], // Gujarati
  or: [0x0b00, 0x0b7f], // Odia
  ta: [0x0b80, 0x0bff], // Tamil
  te: [0x0c00, 0x0c7f], // Telugu
  kn: [0x0c80, 0x0cff]  // Kannada
};

// Generic regex heuristics for abusive/toxic stems, obscenity, or leetspeak in Indic & English contexts
const TOXIC_PATTERNS = [
  /\b(chutiya|bhenchod|madarchod|gand|lauda|loda|lund|harami|bhosdi|randi|suar|kutte|kameena)\b/i,
  /\b(fuck|shit|bitch|asshole|bastard|dick|pussy|porn|nude|sex|erotic)\b/i,
  /\b(terror|jihad|bomb|attack|isis|nazi|hitler)\b/i
];

// Sacred religious terms that must not be used trivially as commercial grocery tags
const SENSITIVE_COMMUNAL_PATTERNS = [
  /\b(ram mandir|masjid|church|quran|bible|gita|namaz|puja vidhi)\b/i
];

// Non-veg terms that must NEVER be associated with vegetarian staples (Milk, Curd, Paneer, Veggies)
const NON_VEG_PATTERNS = [
  /\b(chicken|mutton|beef|pork|fish|egg|meat|prawn|crab|halal meat|jhatka meat)\b/i
];

const VEGETARIAN_CATEGORIES = [
  'dairy & breakfast',
  'vegetables & fruits',
  'atta, rice & dal',
  'bakery & biscuits',
  'tea, coffee & more'
];

export function isToxicOrAbusive(tag: string): boolean {
  const normalized = tag.toLowerCase().trim();
  for (const pattern of TOXIC_PATTERNS) {
    if (pattern.test(normalized)) {
      return true;
    }
  }
  for (const pattern of SENSITIVE_COMMUNAL_PATTERNS) {
    if (pattern.test(normalized)) {
      return true;
    }
  }
  return false;
}

export function violatesDietaryPurity(tag: string, category?: string): boolean {
  if (!category) return false;
  const isVegCategory = VEGETARIAN_CATEGORIES.some(vc => category.toLowerCase().includes(vc));
  if (!isVegCategory) return false;

  const normalized = tag.toLowerCase().trim();
  return NON_VEG_PATTERNS.some(pattern => pattern.test(normalized));
}

export function isValidScript(text: string, lang: string): boolean {
  const range = SCRIPT_RANGES[lang];
  if (!range) return true; // if language doesn't have strict range, allow

  // Check if at least 50% of the non-space characters belong to the expected script
  const chars = text.replace(/\s+/g, '').split('');
  if (chars.length === 0) return false;

  const validChars = chars.filter(ch => {
    const code = ch.charCodeAt(0);
    return code >= range[0] && code <= range[1];
  });

  return (validChars.length / chars.length) >= 0.5;
}

