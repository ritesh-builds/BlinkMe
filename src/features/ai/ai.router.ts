import { Router, Request, Response, NextFunction } from 'express';
import { generateIndicTags } from './tags.js';

export const aiRouter = Router();

aiRouter.post('/tags/suggest', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, category } = req.body;
    if (!title || typeof title !== 'string') {
      res.status(400).json({ error: 'Title is required for tag suggestions' });
      return;
    }

    const tagsResult = await generateIndicTags(title, category);
    res.json({
      success: true,
      tags: tagsResult.flat_search_tokens,
      details: tagsResult
    });
  } catch (err) {
    next(err);
  }
});

