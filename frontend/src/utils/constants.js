export const TOKEN_KEY = 'syncspace-token';

// In production or when hosted on Render as a unified service, VITE_API_URL can be empty/omitted
// to automatically use relative paths (same origin). When separate, VITE_API_URL points to the backend.
export const API_URL =
  import.meta.env.VITE_API_URL !== undefined && import.meta.env.VITE_API_URL !== ''
    ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
    : (import.meta.env.DEV ? 'http://localhost:8001' : '');

export const ROOM_SIZE_OPTIONS = [2, 3, 4, 5, 8, 10];
