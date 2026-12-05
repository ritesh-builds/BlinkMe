import mongoose, { Schema, Document } from 'mongoose';
import { IndicTagsStructure, StoreInventoryStatus } from './products.types.js';

export interface IProductDocument extends Document {
  productId: string;
  title: string;
  pack_size: string;
  brand: string;
  category: string;
  price: number;
  tags: IndicTagsStructure;
  flat_search_tokens: string[];
  embedding: number[];
  inventory: Map<string, StoreInventoryStatus>;
  available_store_ids: string[];
  is_active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProductDocument>(
  {
    productId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, index: true },
    pack_size: { type: String, default: 'Standard' },
    brand: { type: String, default: 'Generic', index: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    tags: {
      regional_native: { type: Map, of: [String], default: {} },
      romanized: { type: [String], default: [] },
      common_typos: { type: [String], default: [] },
      flat_search_tokens: { type: [String], default: [] }
    },
    flat_search_tokens: { type: [String], default: [], index: true },
    embedding: { type: [Number], default: [] },
    inventory: {
      type: Map,
      of: new Schema({
        stock: { type: Number, default: 10 },
        is_available: { type: Boolean, default: true }
      }, { _id: false }),
      default: {}
    },
    available_store_ids: { type: [String], default: [], index: true },
    is_active: { type: Boolean, default: true, index: true }
  },
  {
    timestamps: true
  }
);

export const ProductModel = mongoose.model<IProductDocument>('Product', ProductSchema);

