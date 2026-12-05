import Typesense from 'typesense';
import { ENV } from './env.js';
import { logger } from './logger.js';

const parsedUrl = new URL(ENV.TYPESENSE_URL);

export const typesenseClient = new Typesense.Client({
  nodes: [
    {
      host: parsedUrl.hostname,
      port: parseInt(parsedUrl.port || '8108', 10),
      protocol: parsedUrl.protocol.replace(':', '')
    }
  ],
  apiKey: ENV.TYPESENSE_API_KEY,
  connectionTimeoutSeconds: 5
});

export const ALIAS_PRODUCTS = `${ENV.TYPESENSE_COLLECTION_PREFIX}products`;

export function getCollectionSchema(name: string) {
  return {
    name,
    fields: [
      { name: 'id', type: 'string' },
      { name: 'title', type: 'string' },
      { name: 'brand', type: 'string', facet: true, optional: true },
      { name: 'category', type: 'string', facet: true },
      { name: 'aisle', type: 'string', facet: true, optional: true },
      { name: 'tags', type: 'string[]' },
      { name: 'flat_search_tokens', type: 'string[]' },
      { name: 'available_store_ids', type: 'string[]', facet: true },
      { name: 'price', type: 'float', facet: true },
      { name: 'in_stock', type: 'bool', facet: true },
      {
        name: 'embedding',
        type: 'float[]',
        num_dim: ENV.AI_EMBED_DIMS
      }
    ],
    default_sorting_field: 'price'
  };
}

export async function ensureTypesenseCollection(): Promise<string> {
  try {
    const aliases: any = await typesenseClient.aliases().retrieve().catch(() => ({ aliases: [] }));
    const aliasObj = (aliases.aliases || []).find((a: any) => a.name === ALIAS_PRODUCTS);

    if (aliasObj) {
      return aliasObj.collection_name;
    }

    // Default primary collection
    const baseCollectionName = `${ENV.TYPESENSE_COLLECTION_PREFIX}products_v1`;
    const collections = await typesenseClient.collections().retrieve();
    const exists = collections.some((c: any) => c.name === baseCollectionName);

    if (!exists) {
      await typesenseClient.collections().create(getCollectionSchema(baseCollectionName));
      logger.info({ collection: baseCollectionName }, 'Typesense collection created');
    }

    // Point alias to base collection
    await typesenseClient.aliases().upsert(ALIAS_PRODUCTS, {
      collection_name: baseCollectionName
    });
    logger.info({ alias: ALIAS_PRODUCTS, pointsTo: baseCollectionName }, 'Typesense alias configured');

    return baseCollectionName;
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Typesense ensureCollection skipped or deferred');
    return `${ENV.TYPESENSE_COLLECTION_PREFIX}products_v1`;
  }
}
