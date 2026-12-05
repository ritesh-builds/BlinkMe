import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { executeSearch, getSearchSuggestions, getPopularInStore } from './search/search.service.js';
import { CITIES, STORES, resolveStoreByPincode, searchStores } from './locations/stores.js';
import { QUICK_COMMERCE_AISLES } from './catalog/aisles.js';
import { getDb } from './bootstrap/database.js';
import { getKafkaProducer, TOPICS } from './bootstrap/kafka.js';
import { extractRuleTags, generateEnrichedTags } from './ai/tagging/rules.js';
import { getDashboardOverview } from './analytics/dashboard.js';
import { getPendingSuggestions, approveSuggestion, rejectSuggestion } from './analytics/suggestions.js';
import { getActiveAISettings, updateAISettings } from './ai/ai.config.js';
import { ENV } from './bootstrap/env.js';
import { randomUUID } from 'crypto';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: ENV.LOG_LEVEL }
  });

  await app.register(cors, { origin: true });

  // Serve static UI assets (HTML, theme.css, theme.js)
  await app.register(fastifyStatic, {
    root: path.join(process.cwd(), 'public'),
    prefix: '/',
    decorateReply: true
  });

  // Explicit UI Routes
  app.get('/', async (req, reply) => {
    return reply.sendFile('index.html');
  });

  app.get('/admin', async (req, reply) => {
    return reply.sendFile('admin.html');
  });

  app.get('/admin.html', async (req, reply) => {
    return reply.sendFile('admin.html');
  });

  // Health & Readiness
  app.get('/health', async () => ({ status: 'ok', time: new Date().toISOString() }));
  app.get('/ready', async () => ({ ready: true, services: { mongo: true, typesense: true, kafka: true } }));

  // ==========================================
  // SHOPPER SEARCH & LOCATIONS
  // ==========================================
  app.get('/search', async (req: any, reply) => {
    const { q, pincode, storeId, page, ignore } = req.query;
    const shopperId = req.headers['x-shopper-id'] || req.ip;
    const res = await executeSearch({ q, pincode, storeId, page, ignore, shopperId });
    return res;
  });

  app.get('/search/suggest', async (req: any) => {
    const { q, storeId } = req.query;
    const suggestions = await getSearchSuggestions(q, storeId);
    return { suggestions };
  });

  app.get('/search/popular', async (req: any) => {
    const { storeId } = req.query;
    return await getPopularInStore(storeId);
  });

  app.post('/events', async (req: any, reply) => {
    const event = req.body;
    const producer = await getKafkaProducer();
    await producer.send({
      topic: TOPICS.SEARCH_EVENTS,
      messages: [{ key: event.shopperId || 'anon', value: JSON.stringify(event) }]
    });
    return { accepted: true };
  });

  app.get('/locations/cities', async () => ({ cities: CITIES }));
  app.get('/locations/stores', async () => ({ stores: STORES }));
  app.get('/locations/resolve', async (req: any) => {
    const store = resolveStoreByPincode(req.query.pincode || '');
    return { store };
  });
  app.get('/locations/search', async (req: any) => {
    return { stores: searchStores(req.query.q || '') };
  });

  // ==========================================
  // PRODUCTS & ADMIN INGESTION
  // ==========================================
  app.get('/products/categories', async () => ({ aisles: QUICK_COMMERCE_AISLES }));

  app.get('/products', async (req: any) => {
    const db = getDb();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);
    const items = await db.collection('products')
      .find({})
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
    return { page, items };
  });

  app.get('/products/:id', async (req: any, reply) => {
    const db = getDb();
    const item = await db.collection('products').findOne({ productId: req.params.id });
    if (!item) return reply.status(404).send({ error: 'Product not found' });
    return item;
  });

  // POST /products -> Queued on Kafka, answers 202
  app.post('/products', async (req: any, reply) => {
    const body = req.body;
    const productId = body.productId || `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const event = {
      eventId: `ingest_${randomUUID()}`,
      productId,
      title: body.title,
      pack_size: body.pack_size || 'Standard',
      brand: body.brand || 'Generic',
      category: body.category || 'Grocery',
      price: Number(body.price),
      tags: body.tags || [],
      assigned_store_ids: body.assigned_store_ids,
      timestamp: new Date().toISOString()
    };

    const producer = await getKafkaProducer();
    await producer.send({
      topic: TOPICS.INGEST,
      messages: [{ key: productId, value: JSON.stringify(event) }]
    });

    reply.status(202).send({
      status: 'queued',
      productId,
      eventId: event.eventId,
      message: 'Product ingestion queued. Worker will enrich tags & vector.'
    });
  });

  // POST /products/preview-tags (mode: 'rules' or 'full')
  app.post('/products/preview-tags', async (req: any) => {
    const { title, category, brand, pack_size, mode = 'full' } = req.body;
    if (mode === 'rules') {
      const ruleTags = extractRuleTags(title, brand, category, pack_size);
      return { mode: 'rules', tags: ruleTags };
    }
    const full = await generateEnrichedTags(title, category, brand, pack_size);
    return { mode: 'full', ...full };
  });

  // ==========================================
  // ANALYTICS & DASHBOARD
  // ==========================================
  app.get('/analytics/overview', async (req: any) => {
    return await getDashboardOverview(req.query.city);
  });

  app.get('/analytics/suggestions', async () => {
    const suggestions = await getPendingSuggestions();
    return { suggestions };
  });

  app.post('/analytics/suggestions/approve', async (req: any, reply) => {
    const res = await approveSuggestion(req.body.id);
    if (!res.success) return reply.status(400).send(res);
    return res;
  });

  app.post('/analytics/suggestions/reject', async (req: any) => {
    await rejectSuggestion(req.body.id);
    return { success: true };
  });

  // ==========================================
  // SETTINGS (Switch AI Providers Live)
  // ==========================================
  app.get('/settings/ai', async () => {
    return await getActiveAISettings();
  });

  app.put('/settings/ai', async (req: any) => {
    return await updateAISettings(req.body);
  });

  return app;
}
