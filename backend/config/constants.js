const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const PORT = process.env.PORT || 8001;
const DATABASE_URL = process.env.DATABASE_URL;
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const FRONTEND_URL = process.env.FRONTEND_URL || '';
const isProduction = process.env.NODE_ENV === 'production';
const ROOM_SIZE_OPTIONS = [2, 3, 4, 5, 8, 10];
const MAX_ROOM_MEMBERS = Math.max(...ROOM_SIZE_OPTIONS);

if (!JWT_SECRET) {
  console.warn('JWT_SECRET is missing. Set a strong secret in .env before deploying to production.');
}

if (!DATABASE_URL) {
  console.warn('DATABASE_URL is missing. Defaulting to local PostgreSQL: postgres://postgres:postgres@localhost:5432/nodetalk');
}

const allowedOrigins = FRONTEND_URL
  ? FRONTEND_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (!isProduction) return true;
  if (allowedOrigins.length === 0 || allowedOrigins.includes('*')) return true;
  return allowedOrigins.includes(origin);
};

module.exports = {
  PORT,
  DATABASE_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  FRONTEND_URL,
  isProduction,
  ROOM_SIZE_OPTIONS,
  MAX_ROOM_MEMBERS,
  allowedOrigins,
  isAllowedOrigin,
};
