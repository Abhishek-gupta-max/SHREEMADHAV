import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// Local development uses backend/.env; a deployed copy without it falls back to .env.production.
const localEnv = path.join(rootDir, '.env');
dotenv.config({ path: fs.existsSync(localEnv) ? localEnv : path.join(rootDir, '.env.production'), quiet: true });

const required = (name) => {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const int = (name, fallback) => {
  const parsed = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = required('JWT_SECRET');

if (isProduction && (jwtSecret.length < 32 || jwtSecret.startsWith('replace-with'))) {
  throw new Error('JWT_SECRET must be a random string of at least 32 characters in production');
}

export const env = Object.freeze({
  rootDir,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: int('PORT', 5000),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === 'true',
  serveFrontend: process.env.SERVE_FRONTEND === 'true',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: int('DB_PORT', 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    database: required('DB_NAME'),
    connectionLimit: int('DB_CONNECTION_LIMIT', 10),
  },

  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    cookieName: process.env.COOKIE_NAME || 'smos_session',
  },

  uploads: {
    dir: path.resolve(rootDir, process.env.UPLOAD_DIR || 'uploads'),
    maxFileSize: int('MAX_FILE_SIZE_MB', 5) * 1024 * 1024,
    maxSupportingFiles: int('MAX_SUPPORTING_FILES', 4),
  },

  // Optional free self-hosted model for the website AI assistant.
  // Leave ASSISTANT_PROVIDER empty to keep the assistant in demo mode.
  assistant: {
    provider: ['ollama', 'openai-compatible'].includes(process.env.ASSISTANT_PROVIDER) ? process.env.ASSISTANT_PROVIDER : '',
    baseUrl: process.env.ASSISTANT_BASE_URL || '',
    model: process.env.ASSISTANT_MODEL || '',
    apiKey: process.env.ASSISTANT_API_KEY || '',
    timeoutMs: int('ASSISTANT_TIMEOUT_MS', 30000),
    maxTokens: int('ASSISTANT_MAX_TOKENS', 400),
  },
});
