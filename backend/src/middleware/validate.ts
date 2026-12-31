import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Validates req.body, req.query, or req.params against a Zod schema.
 * Replaces the parsed value on the request (so trimming/coercion applies) and forwards
 * ZodError to the central error handler on failure.
 */
export function validate(schema: ZodType, part: RequestPart = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const rawTarget = part === 'body' ? (req.body ?? {}) : req[part];
    const result = schema.safeParse(rawTarget);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (part === 'query') {
      // Express 5 exposes req.query as a read-only getter on the prototype.
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } else {
      (req as unknown as Record<RequestPart, unknown>)[part] = result.data;
    }
    next();
  };
}
