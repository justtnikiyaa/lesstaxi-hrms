import 'dotenv/config';

/**
 * Reads a required environment variable and fails fast at startup if it is missing,
 * so misconfiguration is caught immediately instead of at the first database or auth call.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGO_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  appTimezone: process.env.APP_TIMEZONE ?? 'Asia/Colombo',
} as const;
