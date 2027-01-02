import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

interface ErrorPayloadOptions {
  code: string;
  message: string;
  details?: unknown;
}

function sendErrorResponse(res: Response, statusCode: number, options: ErrorPayloadOptions): void {
  res.status(statusCode).json({
    success: false,
    message: options.message,
    error: {
      code: options.code,
      message: options.message,
      ...(options.details !== undefined ? { details: options.details } : {}),
    },
  });
}

function isBodyParserError(err: unknown): err is SyntaxError & { status?: number; type?: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    ('type' in err || err instanceof SyntaxError) &&
    'status' in err
  );
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendErrorResponse(res, err.statusCode, {
      code: err.code,
      message: err.message,
      details: err.details,
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    sendErrorResponse(res, 400, {
      code: 'VALIDATION_ERROR',
      message: fieldErrors[0]?.message ?? 'Invalid request data',
      details: fieldErrors,
    });
    return;
  }

  if (isBodyParserError(err)) {
    if (err.type === 'entity.too.large' || err.status === 413) {
      sendErrorResponse(res, 413, {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload is too large',
      });
      return;
    }
    if (err.type === 'entity.parse.failed' || err.status === 400) {
      sendErrorResponse(res, 400, {
        code: 'INVALID_JSON',
        message: 'Invalid JSON request body',
      });
      return;
    }
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    sendErrorResponse(res, 400, {
      code: 'VALIDATION_ERROR',
      message: fieldErrors[0]?.message ?? 'Database validation error',
      details: fieldErrors,
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    sendErrorResponse(res, 400, {
      code: 'INVALID_ID',
      message: `Invalid ${err.path}: ${String(err.value)}`,
    });
    return;
  }

  // MongoDB duplicate key error (E11000)
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue ?? {};
    const field = Object.keys(keyValue)[0] ?? 'field';
    sendErrorResponse(res, 409, {
      code: 'DUPLICATE_KEY',
      message: `A record with this ${field} already exists`,
    });
    return;
  }

  // Log only concise error info in production to avoid leaking sensitive payloads in logs.
  if (process.env.NODE_ENV === 'production') {
    console.error('Unhandled error:', err instanceof Error ? err.message : 'Unknown error');
  } else {
    console.error('Unhandled error:', err);
  }
  sendErrorResponse(res, 500, {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  });
}
