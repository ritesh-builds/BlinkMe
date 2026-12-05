import mongoose from 'mongoose';
import { ApiError } from './error.js';

export function ensureMongoReady(): void {
  // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.internal('Database is not ready to accept requests');
  }
}

