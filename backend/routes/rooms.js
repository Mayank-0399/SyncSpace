const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool, runTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { ROOM_SIZE_OPTIONS, MAX_ROOM_MEMBERS } = require('../config/constants');
const { makeRoomId, requireApprovedRoomMember, roomPayload } = require('../utils/helpers');
const { publicUser } = require('../utils/auth');
const { toMoney, parseAmountCents } = require('../utils/money');
const { splitEvenly } = require('../utils/splitEngine');
const { BILL_PREFIX, hydrateBillMessages } = require('../utils/billMessages');
const { applyRoomPayment, recordRoomAllocation } = require('../utils/splitPayments');

function createRoomsRouter({ io, messageCache }) {
  const router = express.Router();

  // Reconcile older room wallet payments that predate automatic allocation.
  // Match the saved message to an actual transfer before changing any shares.
  router.post('/:roomId/reconcile-payments', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      await requireApprovedRoomMember(roomId, req.user.id);
      const messages = await pool.query(`
        SELECT m.id, m.user_id, m.body FROM room_messages m
        LEFT JOIN room_wallet_allocations a ON a.message_id = m.id
        WHERE m.room_id = $1 AND left(m.body, 17) = '__SYNC_PAYMENT__:' AND a.message_id IS NULL
        ORDER BY m.created_at, m.id
      `, [roomId]);
      let appliedCents = 0n;
      for (const message of messages.rows) {
        let payment;
        try { payment = JSON.parse(message.body.slice(17)); } catch { continue; }
        if (!payment || typeof payment !== 'object') continue;
        const cents = parseAmountCents(payment.amount);
        const recipient = String(payment.toUserId || '');
        const date = new Date(payment.createdAt);
        if (!cents || payment.fromUserId !== message.user_id || !Number.isFinite(date.getTime()) ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recipient)) continue;
        const applied = await runTransaction(async client => {
          const matches = await client.query(`
            SELECT t.id, t.created_at FROM transfers t
            JOIN room_members rm ON rm.room_id = $1 AND rm.user_id = t.to_user_id
            WHERE t.from_user_id = $2 AND t.to_user_id = $3 AND t.amount_cents = $4
              AND date_trunc('milliseconds', t.created_at) = $5::timestamptz
              AND t.note IS NOT DISTINCT FROM $6
              AND t.created_at = (SELECT created_at FROM room_messages WHERE id = $7 AND room_id = $1 AND user_id = $2)
            ORDER BY t.id LIMIT 2 FOR UPDATE OF t
          `, [roomId, message.user_id, recipient, cents, date, payment.note || null, message.id]);
          if (matches.rows.length !== 1) return 0n;
          const transfer = matches.rows[0];
          const recorded = await client.query('SELECT 1 FROM room_wallet_allocations WHERE transfer_id = $1 OR message_id = $2', [transfer.id, message.id]);
          if (recorded.rowCount) return 0n;
          const amount = await applyRoomPayment(client, { roomId, fromUserId: message.user_id,
            toUserId: recipient, amountCents: cents, paidAt: transfer.created_at });
          await recordRoomAllocation(client, transfer.id, message.id, roomId, amount);
          return amount;
        });
        appliedCents += applied;
      }
      if (appliedCents > 0n) io.to(`private-room:${roomId}`).emit('bills-updated', { roomId });
      res.json({ applied: toMoney(appliedCents) });
    } catch (error) { next(error); }
  });

  // Create room
  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const name = String(req.body.name || '').trim();
      const password = String(req.body.password || '');
      const maxMembers = Number(req.body.maxMembers);

      if (name.length < 2 || name.length > 60) {
        return res.status(400).json({ message: 'Room name must be 2 to 60 characters.' });
      }
      if (password.length < 4 || password.length > 40) {
        return res.status(400).json({ message: 'Room password must be 4 to 40 characters.' });
      }
      if (!ROOM_SIZE_OPTIONS.includes(maxMembers)) {
        return res.status(400).json({ message: `Room size must be between 2 and ${MAX_ROOM_MEMBERS} people.` });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      let roomId = makeRoomId();
      for (let attempts = 0; attempts < 5; attempts += 1) {
        const exists = await pool.query('SELECT id FROM rooms WHERE id = $1', [roomId]);
        if (!exists.rowCount) break;
        roomId = makeRoomId();
      }

      const room = await runTransaction(async (client) => {
        const created = await client.query(
          'INSERT INTO rooms (id, name, password, password_hash, created_by, max_members) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, password, max_members',
          [roomId, name, password, passwordHash, req.user.id, maxMembers],
        );

        await client.query(
          'INSERT INTO room_members (room_id, user_id, role, status) VALUES ($1, $2, $3, $4)',
          [roomId, req.user.id, 'admin', 'approved'],
        );

        return created.rows[0];
      });

      res.status(201).json({
        room: roomPayload({ ...room, role: 'admin', status: 'approved', member_count: 1, password: room.password }),
        message: `Room ${room.id} created.`,
      });
    } catch (error) {
      next(error);
    }
  });

  // List rooms & incoming requests
  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const { rows } = await pool.query(
        `
          SELECT r.id, r.name, r.password, r.max_members, rm.role, rm.status,
                 COUNT(approved.user_id) AS member_count
          FROM rooms r
          JOIN room_members rm ON rm.room_id = r.id AND rm.user_id = $1
          LEFT JOIN room_members approved ON approved.room_id = r.id AND approved.status = 'approved'
          GROUP BY r.id, r.name, r.password, r.max_members, rm.role, rm.status
          ORDER BY r.created_at DESC
        `,
        [req.user.id],
      );

      const { rows: pendingRequests } = await pool.query(
        `
          SELECT rm.room_id, r.name AS room_name, u.id AS user_id, u.name AS user_name, u.email AS user_email, rm.created_at
          FROM room_members rm
          JOIN rooms r ON r.id = rm.room_id
          JOIN users u ON u.id = rm.user_id
          JOIN room_members admin_check ON admin_check.room_id = rm.room_id AND admin_check.user_id = $1 AND admin_check.role = 'admin'
          WHERE rm.status = 'pending'
          ORDER BY rm.created_at DESC
        `,
        [req.user.id],
      );

      res.json({
        rooms: rows.map(roomPayload),
        incomingRequests: pendingRequests.map((r) => ({
          roomId: r.room_id,
          roomName: r.room_name,
          userId: r.user_id,
          userName: r.user_name,
          userEmail: r.user_email,
          createdAt: r.created_at,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  // Join room
  router.post('/join', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.body.roomId || '').trim().toUpperCase();
      const password = String(req.body.password || '');

      const { rows } = await pool.query('SELECT id, name, password_hash FROM rooms WHERE id = $1', [roomId]);
      const room = rows[0];
      if (!room) return res.status(404).json({ message: 'Room not found.' });

      const passwordMatches = await bcrypt.compare(password, room.password_hash);
      if (!passwordMatches) return res.status(401).json({ message: 'Wrong room password.' });

      const memberCount = await pool.query(
        "SELECT COUNT(*)::int AS count FROM room_members WHERE room_id = $1 AND status = 'approved'",
        [roomId],
      );
      const roomLimit = await pool.query('SELECT max_members FROM rooms WHERE id = $1', [roomId]);
      if (memberCount.rows[0].count >= Number(roomLimit.rows[0].max_members)) {
        return res.status(400).json({ message: 'This room is already full.' });
      }

      await pool.query(
        `
          INSERT INTO room_members (room_id, user_id, role, status)
          VALUES ($1, $2, 'member', 'pending')
          ON CONFLICT (room_id, user_id)
          DO UPDATE SET status = CASE WHEN room_members.status = 'rejected' THEN 'pending' ELSE room_members.status END,
                        updated_at = NOW()
        `,
        [roomId, req.user.id],
      );

      const admins = await pool.query(
        "SELECT user_id FROM room_members WHERE room_id = $1 AND role = 'admin'",
        [roomId],
      );

      const payload = {
        roomId,
        roomName: room.name,
        user: publicUser(req.user),
      };

      io.to(`room-admin:${roomId}`).emit('room-requested', payload);
      admins.rows.forEach((admin) => {
        io.to(`user:${admin.user_id}`).emit('room-requested', payload);
      });

      res.status(202).json({ message: 'Join request sent to the room admin.' });
    } catch (error) {
      next(error);
    }
  });

  // Get active room details
  router.get('/:roomId', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const member = await requireApprovedRoomMember(roomId, req.user.id);

      const membersQuery = pool.query(
        `
          SELECT u.id, u.name, u.email, rm.role, rm.status
          FROM room_members rm
          JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = $1
          ORDER BY rm.role ASC, u.name ASC
        `,
        [roomId],
      );

      // Check messageCache for latest messages
      let cachedMessages = messageCache.getLatest(roomId, 50);
      let messagesPromise;

      if (!cachedMessages) {
        messagesPromise = pool.query(
          `
            SELECT rm.id, rm.body, rm.created_at, u.id AS user_id, u.name
            FROM room_messages rm
            JOIN users u ON u.id = rm.user_id
            WHERE rm.room_id = $1
            ORDER BY rm.created_at DESC
            LIMIT 50
          `,
          [roomId],
        );
      }

      let billsCursor = null;
      if (req.query.billsCursor) {
        try { billsCursor = JSON.parse(Buffer.from(String(req.query.billsCursor), 'base64url').toString('utf8')); }
        catch { return res.status(400).json({ message: 'Invalid bill pagination cursor.' }); }
      }
      const billsQuery = pool.query(
        `
          SELECT bs.id, bs.title, bs.total_cents, bs.created_at, bs.created_by, creator.name AS created_by_name,
                 COALESCE(json_agg(json_build_object('userId', bss.user_id, 'name', u.name, 'share', bss.share_cents / 100.0, 'paid', bss.paid_cents / 100.0) ORDER BY u.name) FILTER (WHERE bss.user_id IS NOT NULL), '[]') AS shares
          FROM bill_splits bs
          JOIN users creator ON creator.id = bs.created_by
          LEFT JOIN bill_split_shares bss ON bss.bill_id = bs.id
          LEFT JOIN users u ON u.id = bss.user_id
          WHERE bs.room_id = $1 AND ($2::timestamptz IS NULL OR (bs.created_at, bs.id) < ($2::timestamptz, $3::uuid))
          GROUP BY bs.id, creator.name
          ORDER BY bs.created_at DESC, bs.id DESC
          LIMIT 16
        `,
        [roomId, billsCursor?.createdAt || null, billsCursor?.id || null],
      );

      const debtsQuery = pool.query(`
        SELECT debtor.id AS debtor_id, debtor.name AS debtor_name, payer.id AS payer_id, payer.name AS payer_name,
          SUM(bss.share_cents - bss.paid_cents) AS owed_cents
        FROM bill_splits bs JOIN bill_split_shares bss ON bss.bill_id = bs.id
        JOIN users debtor ON debtor.id = bss.user_id JOIN users payer ON payer.id = bs.created_by
        WHERE bs.room_id = $1 AND bss.user_id <> bs.created_by AND bss.paid_cents < bss.share_cents
        GROUP BY debtor.id, debtor.name, payer.id, payer.name ORDER BY debtor.name, payer.name
      `, [roomId]);
      const [members, messagesResult, bills, debts] = await Promise.all([
        membersQuery,
        messagesPromise || Promise.resolve(null),
        billsQuery,
        debtsQuery,
      ]);

      let finalMessages;
      if (cachedMessages) {
        finalMessages = cachedMessages;
      } else {
        finalMessages = (messagesResult?.rows || []).reverse().map((item) => ({
          id: item.id,
          userId: item.user_id,
          name: item.name,
          message: item.body,
          createdAt: item.created_at,
        }));
        messageCache.setLatest(roomId, finalMessages);
      }

      const hasMoreBills = bills.rows.length > 15;
      const billRows = bills.rows.slice(0, 15);
      res.json({
        room: {
          id: roomId,
          name: member.name,
          maxMembers: Number(member.max_members),
          role: member.role,
          password: member.password,
        },
        members: members.rows.map((item) => ({ id: item.id, name: item.name, email: item.email, role: item.role, status: item.status })),
        messages: await hydrateBillMessages(pool, roomId, finalMessages),
        debts: debts.rows.map(d => ({ fromUserId: d.debtor_id, fromName: d.debtor_name,
          toUserId: d.payer_id, toName: d.payer_name, amount: toMoney(d.owed_cents) })),
        bills: billRows.map((bill) => ({
          id: bill.id,
          title: bill.title,
          total: toMoney(bill.total_cents),
          createdById: bill.created_by,
          createdBy: bill.created_by_name,
          createdAt: bill.created_at,
          shares: bill.shares,
        })),
        hasMoreBills,
        nextBillsCursor: hasMoreBills ? Buffer.from(JSON.stringify({ createdAt: billRows[billRows.length - 1].created_at, id: billRows[billRows.length - 1].id })).toString('base64url') : null,
      });
    } catch (error) {
      next(error);
    }
  });

  // Handle join requests (approve / reject)
  router.post('/:roomId/requests/:userId', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const userId = String(req.params.userId || '');
      const action = String(req.body.action || '');
      const admin = await requireApprovedRoomMember(roomId, req.user.id);

      if (admin.role !== 'admin') return res.status(403).json({ message: 'Only the room admin can manage requests.' });
      if (!['approve', 'reject'].includes(action)) return res.status(400).json({ message: 'Choose approve or reject.' });

      if (action === 'approve') {
        const count = await pool.query("SELECT COUNT(*)::int AS count FROM room_members WHERE room_id = $1 AND status = 'approved'", [roomId]);
        if (count.rows[0].count >= Number(admin.max_members)) {
          return res.status(400).json({ message: 'This room is already full.' });
        }
      }

      const status = action === 'approve' ? 'approved' : 'rejected';
      const result = await pool.query(
        "UPDATE room_members SET status = $1, updated_at = NOW() WHERE room_id = $2 AND user_id = $3 AND role = 'member' RETURNING user_id",
        [status, roomId, userId],
      );

      if (!result.rowCount) return res.status(404).json({ message: 'Request not found.' });

      io.to(`user:${userId}`).emit('room-request-updated', { roomId, status });
      io.to(`private-room:${roomId}`).emit('room-members-updated', { roomId });
      io.to(`room-admin:${roomId}`).emit('room-members-updated', { roomId });
      res.json({ message: `Request ${status}.` });
    } catch (error) {
      next(error);
    }
  });

  // Delete room
  router.delete('/:roomId', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const member = await requireApprovedRoomMember(roomId, req.user.id);
      if (member.role !== 'admin') return res.status(403).json({ message: 'Only the room admin can delete this room.' });

      await pool.query('DELETE FROM rooms WHERE id = $1', [roomId]);
      messageCache.invalidateRoom(roomId);
      io.to(`private-room:${roomId}`).emit('room-deleted', { roomId });
      res.json({ message: 'Room deleted.' });
    } catch (error) {
      next(error);
    }
  });

  // Update room password
  router.put('/:roomId/password', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const newPassword = String(req.body.password || '').trim();
      const member = await requireApprovedRoomMember(roomId, req.user.id);

      if (member.role !== 'admin') {
        return res.status(403).json({ message: 'Only the room admin can update the password.' });
      }
      if (newPassword.length < 4 || newPassword.length > 40) {
        return res.status(400).json({ message: 'Password must be between 4 and 40 characters.' });
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await pool.query('UPDATE rooms SET password = $1, password_hash = $2 WHERE id = $3', [newPassword, passwordHash, roomId]);
      io.to(`private-room:${roomId}`).emit('room-password-updated', { roomId, password: newPassword });
      res.json({ message: 'Room password updated.', password: newPassword });
    } catch (error) {
      next(error);
    }
  });

  // Create bill split
  router.post('/:roomId/bills', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const title = String(req.body.title || '').trim();
      const totalCents = parseAmountCents(req.body.total);
      const requestedParticipants = Array.isArray(req.body.participantIds)
        ? [...new Set(req.body.participantIds.map((id) => String(id || '').trim()).filter(Boolean))]
        : [];
      const includeSelf = req.body.includeSelf !== false;
      await requireApprovedRoomMember(roomId, req.user.id);

      if (title.length < 2 || title.length > 80) {
        return res.status(400).json({ message: 'Bill title must be 2 to 80 characters.' });
      }
      if (!totalCents) return res.status(400).json({ message: 'Enter a valid bill total.' });

      const approved = await pool.query(
        "SELECT user_id FROM room_members WHERE room_id = $1 AND status = 'approved' ORDER BY created_at ASC",
        [roomId],
      );
      const approvedMembers = approved.rows.map((row) => row.user_id);
      const approvedSet = new Set(approvedMembers);
      const members = requestedParticipants.length
        ? requestedParticipants.filter((userId) => approvedSet.has(userId))
        : approvedMembers.filter((userId) => includeSelf || userId !== req.user.id);

      if (requestedParticipants.length && members.length !== requestedParticipants.length) {
        return res.status(400).json({ message: 'Split participants must be approved room members.' });
      }
      if (!includeSelf && members.includes(req.user.id)) {
        return res.status(400).json({ message: 'Remove yourself from participants or turn on include me.' });
      }
      if (members.length < 2) return res.status(400).json({ message: 'Add another approved member before splitting a bill.' });

      const shares = await splitEvenly(members, totalCents);
      const bill = await runTransaction(async (client) => {
        const created = await client.query(
          'INSERT INTO bill_splits (id, room_id, created_by, title, total_cents) VALUES ($1, $2, $3, $4, $5) RETURNING id, title, total_cents, created_at',
          [crypto.randomUUID(), roomId, req.user.id, title, totalCents],
        );

        for (const share of shares) {
          await client.query('INSERT INTO bill_split_shares (bill_id, user_id, share_cents, paid_cents) VALUES ($1, $2, $3, $4)', [
            created.rows[0].id,
            share.userId,
            share.shareCents,
            share.userId === req.user.id ? share.shareCents : 0,
          ]);
        }

        await client.query('INSERT INTO room_messages (id, room_id, user_id, body, created_at) VALUES ($1, $2, $3, $4, $5)',
          [created.rows[0].id, roomId, req.user.id, BILL_PREFIX + created.rows[0].id, created.rows[0].created_at]);

        return created.rows[0];
      });

      const shareDetails = await pool.query(
        `
          SELECT bss.user_id, u.name, bss.share_cents, bss.paid_cents
          FROM bill_split_shares bss
          JOIN users u ON u.id = bss.user_id
          WHERE bss.bill_id = $1
          ORDER BY u.name ASC
        `,
        [bill.id],
      );

      const fullShares = shareDetails.rows.map((r) => ({
        userId: r.user_id,
        name: r.name,
        share: toMoney(r.share_cents),
        paid: toMoney(r.paid_cents),
      }));

      const billPayload = {
        id: bill.id,
        title: bill.title,
        total: toMoney(bill.total_cents),
        createdById: req.user.id,
        createdBy: req.user.name,
        createdAt: bill.created_at,
        shares: fullShares,
      };

      messageCache.addMessage(roomId, { id: bill.id, userId: req.user.id, name: req.user.name,
        message: BILL_PREFIX + bill.id, createdAt: bill.created_at });
      io.to(`private-room:${roomId}`).emit('bill-created', billPayload);

      res.status(201).json({
        message: 'Bill split created.',
        bill: billPayload,
      });
    } catch (error) {
      next(error);
    }
  });

  // Settle debt with wallet
  router.post('/:roomId/settle', requireAuth, async (req, res, next) => {
    try {
      const roomId = String(req.params.roomId || '').toUpperCase();
      const toUserId = String(req.body.toUserId || '').trim();
      const amountCents = parseAmountCents(req.body.amount);
      const billId = req.body.billId ? String(req.body.billId).trim() : null;

      if (!toUserId || toUserId === req.user.id) {
        return res.status(400).json({ message: 'Choose another member to settle with.' });
      }
      if (!amountCents) {
        return res.status(400).json({ message: 'Enter a valid settlement amount.' });
      }
      if (billId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(billId)) {
        return res.status(400).json({ message: 'Invalid bill.' });
      }
      await requireApprovedRoomMember(roomId, req.user.id);
      await requireApprovedRoomMember(roomId, toUserId);

      const result = await runTransaction(async (client) => {
        // Lock only shares owed by this sender to this bill's payer.
        const unpaidShares = await client.query(`
          SELECT bss.bill_id, bss.share_cents, bss.paid_cents
          FROM bill_split_shares bss JOIN bill_splits bs ON bs.id = bss.bill_id
          WHERE bs.room_id = $1 AND bs.created_by = $2 AND bss.user_id = $3
            AND ($4::uuid IS NULL OR bs.id = $4::uuid) AND bss.paid_cents < bss.share_cents
          ORDER BY bs.created_at, bs.id FOR UPDATE OF bss
        `, [roomId, toUserId, req.user.id, billId]);
        const owed = unpaidShares.rows.reduce((sum, share) => sum + BigInt(share.share_cents) - BigInt(share.paid_cents), 0n);
        if (BigInt(amountCents) > owed) {
          const error = new Error('This amount exceeds the outstanding debt to this member.');
          error.statusCode = 400;
          throw error;
        }
        const recipient = await client.query('SELECT id, name FROM users WHERE id = $1', [toUserId]);
        if (!recipient.rowCount) {
          const error = new Error('Recipient user not found.');
          error.statusCode = 404;
          throw error;
        }

        const accounts = await client.query('SELECT user_id, balance_cents FROM wallet_accounts WHERE user_id IN ($1, $2) ORDER BY user_id FOR UPDATE', [
          req.user.id,
          toUserId,
        ]);

        const fromAccount = accounts.rows.find((account) => account.user_id === req.user.id);
        const toAccount = accounts.rows.find((account) => account.user_id === toUserId);

        if (!fromAccount || !toAccount) {
          const error = new Error('Wallet account not found.');
          error.statusCode = 404;
          throw error;
        }

        if (BigInt(fromAccount.balance_cents) < BigInt(amountCents)) {
          const error = new Error('Insufficient wallet balance to settle up.');
          error.statusCode = 400;
          throw error;
        }

        await client.query('UPDATE wallet_accounts SET balance_cents = balance_cents - $1, updated_at = NOW() WHERE user_id = $2', [
          amountCents,
          req.user.id,
        ]);
        await client.query('UPDATE wallet_accounts SET balance_cents = balance_cents + $1, updated_at = NOW() WHERE user_id = $2', [
          amountCents,
          toUserId,
        ]);

        const note = `Settled Splitwise debt in room ${roomId}`;
        const transfer = await client.query(
          `
            INSERT INTO transfers (id, from_user_id, to_user_id, amount_cents, note)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, amount_cents, created_at
          `,
          [crypto.randomUUID(), req.user.id, toUserId, amountCents, note],
        );

        let remainingToApply = BigInt(amountCents);
        for (const share of unpaidShares.rows) {
          if (remainingToApply <= 0n) break;
          const needed = BigInt(share.share_cents) - BigInt(share.paid_cents);
          const apply = remainingToApply < needed ? remainingToApply : needed;
          await client.query(
            'UPDATE bill_split_shares SET paid_cents = paid_cents + $1 WHERE bill_id = $2 AND user_id = $3',
            [apply.toString(), share.bill_id, req.user.id],
          );
          remainingToApply -= apply;
        }

        const messageId = crypto.randomUUID();
        const settlementData = JSON.stringify({
          type: 'settlement',
          amount: toMoney(amountCents),
          fromUserId: req.user.id,
          fromName: req.user.name,
          toUserId: toUserId,
          toName: recipient.rows[0].name,
          note,
          createdAt: new Date().toISOString(),
        });

        await client.query(
          'INSERT INTO room_messages (id, room_id, user_id, body) VALUES ($1, $2, $3, $4)',
          [messageId, roomId, req.user.id, `__SYNC_SETTLEMENT__:${settlementData}`],
        );

        const balances = await client.query('SELECT user_id, balance_cents FROM wallet_accounts WHERE user_id IN ($1, $2)', [
          req.user.id,
          toUserId,
        ]);
        const senderBalance = balances.rows.find((account) => account.user_id === req.user.id);
        const receiverBalance = balances.rows.find((account) => account.user_id === toUserId);

        return {
          transfer: transfer.rows[0],
          messageId,
          settlementData,
          senderBalance: toMoney(senderBalance.balance_cents),
          receiverBalance: toMoney(receiverBalance.balance_cents),
          senderName: req.user.name,
          senderId: req.user.id,
          recipientName: recipient.rows[0].name,
          recipientId: recipient.rows[0].id,
        };
      });

      const transferEvent = {
        id: result.transfer.id,
        amount: toMoney(result.transfer.amount_cents),
        note: `Settled debt in room ${roomId}`,
        createdAt: result.transfer.created_at,
        fromUserId: result.senderId,
        fromName: result.senderName,
        toUserId: result.recipientId,
        toName: result.recipientName,
      };

      io.to(`user:${result.senderId}`).emit('payment-received', {
        ...transferEvent,
        direction: 'sent',
        balance: result.senderBalance,
        otherUser: result.recipientName,
      });
      io.to(`user:${result.recipientId}`).emit('payment-received', {
        ...transferEvent,
        direction: 'received',
        balance: result.receiverBalance,
        otherUser: result.senderName,
      });

      const settlementMessagePayload = {
        roomId,
        id: result.messageId,
        userId: result.senderId,
        name: result.senderName,
        message: `__SYNC_SETTLEMENT__:${result.settlementData}`,
        createdAt: new Date().toISOString(),
      };

      messageCache.addMessage(roomId, settlementMessagePayload);
      io.to(`private-room:${roomId}`).emit('room-receive', settlementMessagePayload);

      io.to(`private-room:${roomId}`).emit('bills-updated', { roomId });

      res.json({
        message: `Settled ${toMoney(result.transfer.amount_cents).toFixed(2)} with ${result.recipientName}.`,
        balance: result.senderBalance,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = createRoomsRouter;

