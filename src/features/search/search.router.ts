import { Router, Request, Response, NextFunction } from 'express';
import { executeHybridSearch, getTopMissedQueries, mapDemandQueryToProduct } from './search.service.js';

export const searchRouter = Router();

// Customer Storefront Hybrid Search
searchRouter.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query.q as string;
    const storeId = req.query.storeId as string | undefined;
    const pincode = req.query.pincode as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    if (!query || !query.trim()) {
      res.json({ success: true, hits: [] });
      return;
    }

    const results = await executeHybridSearch({
      query,
      storeId,
      pincode,
      limit
    });

    res.json({
      success: true,
      query,
      storeId: results.storeId,
      cached: results.cached,
      hits: results.hits
    });
  } catch (err) {
    next(err);
  }
});

// Admin Demand Analytics: Top unmatched queries
searchRouter.get('/missed-demand', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const list = await getTopMissedQueries(20);
    res.json({
      success: true,
      missedQueries: list
    });
  } catch (err) {
    next(err);
  }
});

// Admin 1-Click Alias Mapping
searchRouter.post('/map-demand', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { query, productId } = req.body;
    if (!query || !productId) {
      res.status(400).json({ error: 'Both query and productId are required' });
      return;
    }

    const result = await mapDemandQueryToProduct(query, productId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

