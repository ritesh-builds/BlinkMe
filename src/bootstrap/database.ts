import { MongoClient, Db } from 'mongodb';
import { ENV } from './env.js';
import { logger } from './logger.js';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectMongo(): Promise<Db> {
  if (db) return db;

  client = new MongoClient(ENV.MONGO_URI, {
    minPoolSize: 5,
    maxPoolSize: 50,
    serverSelectionTimeoutMS: 5000
  });

  await client.connect();
  db = client.db(ENV.DB_NAME);
  logger.info({ uri: ENV.MONGO_URI, db: ENV.DB_NAME }, `Connected to MongoDB (${ENV.DB_NAME})`);

  // Ensure essential collections and indexes
  await db.collection('products').createIndex({ productId: 1 }, { unique: true });
  await db.collection('products').createIndex({ status: 1 });
  await db.collection('products').createIndex({ 'available_store_ids': 1 });
  await db.collection('stats_daily').createIndex({ date: 1, city: 1 });
  await db.collection('events_raw').createIndex({ timestamp: -1 });

  return db;
}

export function getDb(): Db {
  if (!db) throw new Error('MongoDB not initialized. Call connectMongo() first.');
  return db;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
