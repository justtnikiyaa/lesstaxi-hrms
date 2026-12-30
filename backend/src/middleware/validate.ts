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
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(result.error);
      return;
    }
    (req as unknown as Record<RequestPart, unknown>)[part] = result.data;
    next();
  };
}
