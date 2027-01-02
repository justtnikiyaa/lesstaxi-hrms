import rateLimit from 'express-rate-limit';

function buildRateLimitPayload(message: string) {
  return {
    success: false,
    message,
    error: {
      code: 'RATE_LIMITED',
      message,
    },
  };
}

/**
 * Strict rate limiter for authentication endpoints (login & password change)
 * to mitigate credential stuffing and brute-force attacks.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: buildRateLimitPayload(
    'Too many authentication attempts. Please wait 15 minutes and try again.',
  ),
});

/**
 * General API rate limiter across all /api/* routes (skipping liveness health checks).
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: buildRateLimitPayload('Too many requests. Please slow down and try again shortly.'),
});
