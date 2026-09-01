const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for user authentication endpoints (login, signup)
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many auth attempts. Please try again in a few minutes.' },
});

/**
 * Rate limiter for message pagination and retrieval endpoints
 */
const messageRetrievalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  limit: 120, // max 120 pagination requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many message retrieval requests. Please slow down.' },
});

/**
 * General API rate limiter
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});

/**
 * In-Memory sliding-window rate limiter for WebSocket message events (room-send)
 */
class SocketRateLimiter {
  constructor(maxEvents = 10, windowMs = 3000) {
    this.maxEvents = maxEvents;
    this.windowMs = windowMs;
    this.userTimestamps = new Map();

    // Periodic cleanup of stale user records every 60 seconds
    setInterval(() => {
      const now = Date.now();
      for (const [userId, timestamps] of this.userTimestamps.entries()) {
        const recent = timestamps.filter((t) => now - t < this.windowMs);
        if (recent.length === 0) {
          this.userTimestamps.delete(userId);
        } else {
          this.userTimestamps.set(userId, recent);
        }
      }
    }, 60000);
  }

  /**
   * Checks if a user is allowed to send a message.
   * @param {string} userId
   * @returns {{ allowed: boolean, retryAfterMs?: number }}
   */
  check(userId) {
    const now = Date.now();
    const timestamps = this.userTimestamps.get(userId) || [];
    const recent = timestamps.filter((t) => now - t < this.windowMs);

    if (recent.length >= this.maxEvents) {
      const oldestInWindow = recent[0];
      const retryAfterMs = Math.max(0, this.windowMs - (now - oldestInWindow));
      return { allowed: false, retryAfterMs };
    }

    recent.push(now);
    this.userTimestamps.set(userId, recent);
    return { allowed: true };
  }
}

const socketMessageLimiter = new SocketRateLimiter(10, 3000); // 10 messages per 3s max

module.exports = {
  authLimiter,
  messageRetrievalLimiter,
  apiLimiter,
  SocketRateLimiter,
  socketMessageLimiter,
};

