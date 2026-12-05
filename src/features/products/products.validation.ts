import { z } from 'zod';
import { QUICK_COMMERCE_AISLES } from './categories.js';

export const createProductSchema = z.object({
  productId: z.string().optional(),
  title: z.string().min(2, 'Product title is too short'),
  pack_size: z.string().optional().default('1 unit'),
  brand: z.string().optional().default('Generic'),
  category: z.string().refine(val => val.length > 0, 'Category is required'),
  price: z.number().positive('Price must be greater than 0'),
  tags: z.array(z.string()).optional(),
  assigned_store_ids: z.array(z.string()).optional()
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

