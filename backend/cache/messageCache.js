/**
 * In-Memory High-Performance Message Cache for Sync Space
 * Provides fast latest message caching, TTL cursor slice caching,
 * and automatic write-through updates when real-time messages arrive.
 */
class MessageCache {
  constructor({ maxLatestPerRoom = 100, sliceTtlMs = 60000 } = {}) {
    this.maxLatestPerRoom = maxLatestPerRoom;
    this.sliceTtlMs = sliceTtlMs;
    // Map<roomId, Array<Message>>
    this.latestByRoom = new Map();
    // Map<cacheKey, { messages: Array<Message>, hasMore: boolean, expiresAt: number }>
    this.slices = new Map();

    // Clean up expired slice entries every 2 minutes
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.slices.entries()) {
        if (entry.expiresAt <= now) {
          this.slices.delete(key);
        }
      }
    }, 120000);
  }

  _sliceKey(roomId, before, limit) {
    return `${roomId}:before:${before || 'null'}:limit:${limit}`;
  }

  /**
   * Get latest cached messages for a room (ordered chronologically oldest to newest)
   * @param {string} roomId
   * @param {number} limit
   * @returns {Array<object>|null}
   */
  getLatest(roomId, limit = 50) {
    const list = this.latestByRoom.get(roomId);
    if (!list) return null;
    // Return the last `limit` messages
    return list.slice(-limit);
  }

  /**
   * Store latest messages for a room
   * @param {string} roomId
   * @param {Array<object>} messages (chronological order)
   */
  setLatest(roomId, messages) {
    if (!Array.isArray(messages)) return;
    this.latestByRoom.set(roomId, messages.slice(-this.maxLatestPerRoom));
  }

  /**
   * Get a cached paginated slice
   * @param {string} roomId
   * @param {string} before
   * @param {number} limit
   * @returns {{ messages: Array<object>, hasMore: boolean }|null}
   */
  getSlice(roomId, before, limit = 50) {
    const key = this._sliceKey(roomId, before, limit);
    const entry = this.slices.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.slices.delete(key);
      return null;
    }
    return { messages: entry.messages, hasMore: entry.hasMore };
  }

  /**
   * Set a cached paginated slice with TTL
   * @param {string} roomId
   * @param {string} before
   * @param {number} limit
   * @param {Array<object>} messages
   * @param {boolean} hasMore
   */
  setSlice(roomId, before, limit, messages, hasMore) {
    const key = this._sliceKey(roomId, before, limit);
    this.slices.set(key, {
      messages,
      hasMore,
      expiresAt: Date.now() + this.sliceTtlMs,
    });
  }

  /**
   * Update cache when a new message is sent in real-time
   * @param {string} roomId
   * @param {object} message
   */
  addMessage(roomId, message) {
    // An uncached room may already have history in the database.
    if (!this.latestByRoom.has(roomId)) return;
    const existing = this.latestByRoom.get(roomId);
    // Ensure message isn't duplicated
    if (!existing.some((m) => m.id === message.id)) {
      existing.push(message);
      if (existing.length > this.maxLatestPerRoom) {
        existing.shift();
      }
      this.latestByRoom.set(roomId, existing);
    }

    // Invalidate historical slice cache for this room to avoid stale boundaries
    for (const key of this.slices.keys()) {
      if (key.startsWith(`${roomId}:`)) {
        this.slices.delete(key);
      }
    }
  }

  /**
   * Invalidate all cache entries for a room (e.g., room deleted)
   * @param {string} roomId
   */
  invalidateRoom(roomId) {
    this.latestByRoom.delete(roomId);
    for (const key of this.slices.keys()) {
      if (key.startsWith(`${roomId}:`)) {
        this.slices.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    this.latestByRoom.clear();
    this.slices.clear();
  }
}

const messageCache = new MessageCache({
  maxLatestPerRoom: 100,
  sliceTtlMs: 60000, // 1 minute slice cache
});

module.exports = messageCache;

