export interface ParsedQuery {
  rawQuery: string;
  cleanQuery: string;
  brand?: string;
  maxPrice?: number;
  minPrice?: number;
  size?: string;
  filterByExpression?: string;
}

const KNOWN_BRANDS = [
  'amul', 'mother dairy', 'nestle', 'britannia', 'parle', "lay's", 'lays',
  'kurkure', 'haldiram', 'aashirvaad', 'fortune', 'tata', 'surf excel', 'coca cola', 'thums up'
];

/**
 * Jaldi V2 Query Parser:
 * Turns "amul doodh 1 litre 60 se kam" into brand, size, price filters
 */
export function parseSearchQuery(query: string, ignoreFilters: string[] = []): ParsedQuery {
  let working = query.toLowerCase().trim();
  let brand: string | undefined;
  let maxPrice: number | undefined;
  let minPrice: number | undefined;
  let size: string | undefined;

  // 1. Price extraction ("60 se kam", "under 60", "below 50", "less than 100")
  if (!ignoreFilters.includes('price')) {
    const maxPriceMatch = working.match(/(?:under|below|less than|se kam|ke andar)\s*([₹\d]+)/i)
      || working.match(/([₹\d]+)\s*(?:se kam|ke andar)/i);

    if (maxPriceMatch) {
      const num = parseInt(maxPriceMatch[1].replace('₹', ''), 10);
      if (!isNaN(num)) {
        maxPrice = num;
        working = working.replace(maxPriceMatch[0], ' ');
      }
    }

    const minPriceMatch = working.match(/(?:above|more than|se zyada)\s*([₹\d]+)/i);
    if (minPriceMatch) {
      const num = parseInt(minPriceMatch[1].replace('₹', ''), 10);
      if (!isNaN(num)) {
        minPrice = num;
        working = working.replace(minPriceMatch[0], ' ');
      }
    }
  }

  // 2. Size extraction ("1 litre", "500ml", "1kg", "250g")
  if (!ignoreFilters.includes('size')) {
    const sizeMatch = working.match(/(\d+(?:\.\d+)?\s*(?:kg|g|gm|litre|liter|ltr|l|ml))/i);
    if (sizeMatch) {
      size = sizeMatch[1].trim();
      working = working.replace(sizeMatch[0], ' ');
    }
  }

  // 3. Brand extraction
  if (!ignoreFilters.includes('brand')) {
    for (const b of KNOWN_BRANDS) {
      const regex = new RegExp(`\\b${b}\\b`, 'i');
      if (regex.test(working)) {
        brand = b;
        working = working.replace(regex, ' ');
        break;
      }
    }
  }

  const cleanQuery = working.replace(/\s+/g, ' ').trim() || query;

  // Construct Typesense filter_by string
  const filters: string[] = [];
  if (brand) filters.push(`brand:=${brand}`);
  if (maxPrice !== undefined) filters.push(`price:<=${maxPrice}`);
  if (minPrice !== undefined) filters.push(`price:>=${minPrice}`);

  return {
    rawQuery: query,
    cleanQuery,
    brand,
    maxPrice,
    minPrice,
    size,
    filterByExpression: filters.length > 0 ? filters.join(' && ') : undefined
  };
}

