const crypto = require('crypto');
const { pool } = require('../config/db');
const { verifyToken, getUserById, publicUser } = require('../utils/auth');
const { requireApprovedRoomMember } = require('../utils/helpers');
const { socketMessageLimiter } = require('../middleware/rateLimiter');
const messageCache = require('../cache/messageCache');

function setupSockets(io) {
  const onlineUsers = new Map();

  const getOnlineUsers = () =>
    Array.from(onlineUsers.values()).map((user) => ({
      id: user.id,
      name: user.name,
    }));

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = token ? verifyToken(token) : null;

      if (!payload?.sub) {
        return next(new Error('Please login again.'));
      }

      const user = await getUserById(payload.sub);
      if (!user) return next(new Error('Account not found.'));

      socket.user = publicUser(user);
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', async (socket) => {
    socket.join(`user:${socket.user.id}`);
    const { rows: userRooms } = await pool.query(
      `
        SELECT r.id, r.name, rm.role
        FROM rooms r
        JOIN room_members rm ON rm.room_id = r.id
        WHERE rm.user_id = $1 AND rm.status = 'approved'
      `,
      [socket.user.id],
    );

    userRooms.forEach((room) => {
      socket.join(`private-room:${room.id}`);
      if (room.role === 'admin') socket.join(`room-admin:${room.id}`);
    });

    onlineUsers.set(socket.id, socket.user);
    socket.broadcast.emit('user-joined', socket.user.name);
    io.emit('online-users', getOnlineUsers());

    socket.on('room-send', async ({ roomId, message: messageText }) => {
      const normalizedRoomId = String(roomId || '').trim().toUpperCase();
      const message = String(messageText || '').trim();
      if (!normalizedRoomId || !message) return;
      if (/^__SYNC_(PAYMENT|SETTLEMENT|BILL)__:/.test(message)) {
        return socket.emit('room-error', { roomId: normalizedRoomId, message: 'This message format is reserved.' });
      }

      // Rate limiting for socket messages
      const rateCheck = socketMessageLimiter.check(socket.user.id);
      if (!rateCheck.allowed) {
        const retrySec = (rateCheck.retryAfterMs / 1000).toFixed(1);
        return socket.emit('room-error', {
          roomId: normalizedRoomId,
          message: `You are sending messages too quickly. Please wait ${retrySec}s.`,
        });
      }

      try {
        await requireApprovedRoomMember(normalizedRoomId, socket.user.id);
        const id = crypto.randomUUID();
        const savedMessage = await pool.query(
          'INSERT INTO room_messages (id, room_id, user_id, body) VALUES ($1, $2, $3, $4) RETURNING created_at',
          [id, normalizedRoomId, socket.user.id, message.slice(0, 1000)],
        );

        const messagePayload = {
          roomId: normalizedRoomId,
          id,
          userId: socket.user.id,
          name: socket.user.name,
          message,
          createdAt: savedMessage.rows[0].created_at,
        };

        // Write-through update to in-memory message cache
        messageCache.addMessage(normalizedRoomId, messagePayload);

        socket.to(`private-room:${normalizedRoomId}`).emit('room-receive', messagePayload);
      } catch (error) {
        socket.emit('room-error', { roomId: normalizedRoomId, message: error.message });
      }
    });

    socket.on('join-room-channel', async (roomId) => {
      const normalizedRoomId = String(roomId || '').trim().toUpperCase();
      if (!normalizedRoomId) return;

      try {
        const member = await requireApprovedRoomMember(normalizedRoomId, socket.user.id);
        socket.join(`private-room:${normalizedRoomId}`);
        if (member.role === 'admin') socket.join(`room-admin:${normalizedRoomId}`);
      } catch (error) {
        socket.emit('room-error', { roomId: normalizedRoomId, message: error.message });
      }
    });

    // Room typing indicators
    socket.on('room-typing', ({ roomId }) => {
      const normalizedRoomId = String(roomId || '').trim().toUpperCase();
      if (!normalizedRoomId) return;
      socket.to(`private-room:${normalizedRoomId}`).emit('room-typing', { roomId: normalizedRoomId, name: socket.user.name });
    });

    socket.on('room-stop-typing', ({ roomId }) => {
      const normalizedRoomId = String(roomId || '').trim().toUpperCase();
      if (!normalizedRoomId) return;
      socket.to(`private-room:${normalizedRoomId}`).emit('room-stop-typing', { roomId: normalizedRoomId, name: socket.user.name });
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(socket.id);
      socket.broadcast.emit('left', socket.user.name);
      io.emit('online-users', getOnlineUsers());
    });
  });
}

module.exports = setupSockets;

