import { z } from 'zod';

/**
 * Validates that an endpoint expecting no request body does not receive unexpected fields.
 */
export const emptyBodySchema = z.object({}).strict();

/**
 * Validates that an endpoint expecting no query parameters does not receive unexpected query keys.
 */
export const emptyQuerySchema = z.object({}).strict();
