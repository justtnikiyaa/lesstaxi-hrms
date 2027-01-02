import 'dotenv/config';

const DEFAULT_JWT_PLACEHOLDER = 'change-this-to-a-strong-random-secret';

/**
 * Reads a required environment variable and fails fast at startup if it is missing,
 * so misconfiguration is caught immediately instead of at the first database or auth call.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function positiveNumber(name: string, fallback: number, max: number): number {
  const raw = process.env[name];
  if (!raw || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > max) {
    throw new Error(`Invalid environment variable ${name}: must be a number between 0 and ${max}`);
  }
  return parsed;
}

function parsePort(fallback: number): number {
  const raw = process.env.PORT;
  if (!raw || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('Invalid environment variable PORT: must be an integer between 1 and 65535');
  }
  return parsed;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const mongoUri = required('MONGO_URI');
const jwtSecret = required('JWT_SECRET');

if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
  throw new Error('Invalid MONGO_URI: must begin with mongodb:// or mongodb+srv://');
}

if (nodeEnv === 'production' && (jwtSecret.length < 32 || jwtSecret === DEFAULT_JWT_PLACEHOLDER)) {
  throw new Error(
    'Insecure JWT_SECRET in production: must be at least 32 characters and not the default placeholder',
  );
}

const corsOriginRaw = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
const corsOrigins = corsOriginRaw
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  throw new Error('CORS_ORIGIN must specify at least one allowed origin');
}

export const env = {
  nodeEnv,
  port: parsePort(5000),
  mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: corsOriginRaw,
  corsOrigins,
  appTimezone: process.env.APP_TIMEZONE ?? 'Asia/Colombo',
  standardWorkHoursPerDay: positiveNumber('STANDARD_WORK_HOURS_PER_DAY', 8, 24),
  salaryCurrency: (process.env.SALARY_CURRENCY ?? 'LKR').trim().toUpperCase(),
  overtimeRateMultiplier: positiveNumber('OVERTIME_RATE_MULTIPLIER', 1.5, 5),
  appUrl: (process.env.APP_URL ?? corsOrigins[0] ?? 'http://localhost:3000').replace(/\/+$/, ''),
  smtp: {
    host: (process.env.SMTP_HOST ?? '').trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: (process.env.SMTP_USER ?? '').trim(),
    pass: (process.env.SMTP_PASS ?? '').trim(),
    from: (process.env.SMTP_FROM ?? 'LessTaxi HRMS <no-reply@lesstaxi.com>').trim(),
  },
} as const;
