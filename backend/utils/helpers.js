const crypto = require('crypto');
const { pool } = require('../config/db');

const makeRoomId = () => crypto.randomBytes(4).toString('hex').toUpperCase();

const requireApprovedRoomMember = async (roomId, userId) => {
  const { rows } = await pool.query(
    `
      SELECT rm.role, rm.status, r.name, r.max_members, r.created_by, r.password
      FROM room_members rm
      JOIN rooms r ON r.id = rm.room_id
      WHERE rm.room_id = $1 AND rm.user_id = $2
    `,
    [roomId, userId],
  );

  const member = rows[0];
  if (!member || member.status !== 'approved') {
    const error = new Error('You are not approved for this room.');
    error.statusCode = 403;
    throw error;
  }

  return member;
};

const roomPayload = (room) => ({
  id: room.id,
  name: room.name,
  maxMembers: Number(room.max_members),
  role: room.role,
  status: room.status,
  memberCount: Number(room.member_count || 0),
  password: room.password || null,
});

module.exports = {
  makeRoomId,
  requireApprovedRoomMember,
  roomPayload,
};

