import { Request, Response, NextFunction } from 'express';
import { logger } from '../bootstrap/logger.js';

export class ApiError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(statusCode: number, message: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(msg: string, details?: any) {
    return new ApiError(400, msg, details);
  }

  static notFound(msg: string = 'Resource not found') {
    return new ApiError(404, msg);
  }

  static internal(msg: string = 'Internal Server Error') {
    return new ApiError(500, msg);
  }
}

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  const statusCode = err.statusCode || (err.status && typeof err.status === 'number' ? err.status : 500);
  const message = err.message || 'An unexpected error occurred';

  logger.error({
    path: req.path,
    method: req.method,
    statusCode,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  }, 'API Error Handled');

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    details: err.details || null
  });
}

