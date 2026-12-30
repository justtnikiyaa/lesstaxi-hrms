import 'dotenv/config';

/**
 * Reads a required environment variable and fails fast at startup if it is missing,
 * so misconfiguration is caught immediately instead of at the first database call.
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
} as const;
