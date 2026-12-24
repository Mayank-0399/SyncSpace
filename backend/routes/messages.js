const express = require('express');
const { hydrateBillMessages } = require('../utils/billMessages');

/**
 * Creates the messages router with dependencies injected
 * @param {object} deps
 * @param {import('pg').Pool} deps.pool
 * @param {Function} deps.requireAuth
 * @param {Function} deps.requireApprovedRoomMember
 * @param {import('../cache/messageCache')} deps.messageCache
 * @param {Function} deps.messageRetrievalLimiter
 * @returns {express.Router}
 */
function createMessagesRouter({ pool, requireAuth, requireApprovedRoomMember, messageCache, messageRetrievalLimiter }) {
  const router = express.Router({ mergeParams: true });

  /**
   * GET /api/rooms/:roomId/messages
   * Paginated message retrieval (50 messages per page) with in-memory caching and rate limiting
   */
  router.get('/', requireAuth, messageRetrievalLimiter, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      await requireApprovedRoomMember(roomId, req.user.id);

      const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
      const before = req.query.before ? String(req.query.before).trim() : null;

      // 1. Check cache for initial (latest) messages request
      if (!before) {
        const cachedLatest = messageCache.getLatest(roomId, limit);
        if (cachedLatest && cachedLatest.length >= limit) {
          return res.json({
            messages: await hydrateBillMessages(pool, roomId, cachedLatest),
            hasMore: true,
            oldestCursor: cachedLatest[0]?.createdAt || null,
            cached: true,
          });
        }
      } else {
        // Check slice cache for older paginated chunks
        const cachedSlice = messageCache.getSlice(roomId, before, limit);
        if (cachedSlice) {
          return res.json({
            messages: await hydrateBillMessages(pool, roomId, cachedSlice.messages),
            hasMore: cachedSlice.hasMore,
            oldestCursor: cachedSlice.messages[0]?.createdAt || null,
            cached: true,
          });
        }
      }

      // 2. Query database for message chunk (fetch limit + 1 to check hasMore)
      let queryText;
      let queryParams;

      if (!before) {
        queryText = `
          SELECT rm.id, rm.body, rm.created_at, u.id AS user_id, u.name
          FROM room_messages rm
          JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = $1
          ORDER BY rm.created_at DESC
          LIMIT $2
        `;
        queryParams = [roomId, limit + 1];
      } else {
        queryText = `
          SELECT rm.id, rm.body, rm.created_at, u.id AS user_id, u.name
          FROM room_messages rm
          JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = $1 AND rm.created_at < $2
          ORDER BY rm.created_at DESC
          LIMIT $3
        `;
        queryParams = [roomId, before, limit + 1];
      }

      const { rows } = await pool.query(queryText, queryParams);

      const hasMore = rows.length > limit;
      const resultRows = hasMore ? rows.slice(0, limit) : rows;

      // Reverse so messages are returned in chronological order (oldest to newest)
      const messages = resultRows.reverse().map((item) => ({
        id: item.id,
        userId: item.user_id,
        name: item.name,
        message: item.body,
        createdAt: item.created_at,
      }));

      const oldestCursor = messages[0]?.createdAt || null;

      // 3. Store in cache
      if (!before) {
        messageCache.setLatest(roomId, messages);
      } else {
        messageCache.setSlice(roomId, before, limit, messages, hasMore);
      }

      res.json({
        messages: await hydrateBillMessages(pool, roomId, messages),
        hasMore,
        oldestCursor,
        cached: false,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = createMessagesRouter;

