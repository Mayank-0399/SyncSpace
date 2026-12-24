const express = require('express');
const crypto = require('crypto');
const { pool, runTransaction } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { toMoney, parseAmountCents } = require('../utils/money');
const { requireApprovedRoomMember } = require('../utils/helpers');
const { applyRoomPayment, recordRoomAllocation } = require('../utils/splitPayments');

function createWalletRouter(io) {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const direction = String(req.query.direction || 'all');
      const searchTerm = String(req.query.search || '').trim().toLowerCase();
      const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
      const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
      const params = [req.user.id];
      const conditions = ['(t.from_user_id = $1 OR t.to_user_id = $1)'];

      if (direction === 'sent') conditions.push('t.from_user_id = $1');
      if (direction === 'received') conditions.push('t.to_user_id = $1');
      if (searchTerm) {
        params.push(`%${searchTerm}%`);
        const searchIndex = params.length;
        conditions.push(`(LOWER(sender.name) LIKE $${searchIndex} OR LOWER(receiver.name) LIKE $${searchIndex} OR LOWER(COALESCE(t.note, '')) LIKE $${searchIndex})`);
      }

      const accountQuery = pool.query('SELECT balance_cents FROM wallet_accounts WHERE user_id = $1', [req.user.id]);
      const limitIndex = params.length + 1;
      const offsetIndex = params.length + 2;
      const transferQuery = pool.query(
        `
          SELECT t.id, t.amount_cents, t.note, t.created_at, t.from_user_id, t.to_user_id,
                 sender.name AS from_name, receiver.name AS to_name
          FROM transfers t
          JOIN users sender ON sender.id = t.from_user_id
          JOIN users receiver ON receiver.id = t.to_user_id
          WHERE ${conditions.join(' AND ')}
          ORDER BY t.created_at DESC, t.id DESC
          LIMIT $${limitIndex} OFFSET $${offsetIndex}
        `,
        [...params, limit + 1, offset],
      );

      const [accountResult, transferResult] = await Promise.all([accountQuery, transferQuery]);
      const account = accountResult.rows[0];

      res.json({
        balance: toMoney(account?.balance_cents || 0),
        hasMoreTransfers: transferResult.rows.length > limit,
        transfers: transferResult.rows.slice(0, limit).map((transfer) => ({
          id: transfer.id,
          amount: toMoney(transfer.amount_cents),
          note: transfer.note,
          createdAt: transfer.created_at,
          direction: transfer.from_user_id === req.user.id ? 'sent' : 'received',
          otherUser: transfer.from_user_id === req.user.id ? transfer.to_name : transfer.from_name,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
function createTransfersRouter(io, messageCache) {
  const router = express.Router();

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const toUserId = String(req.body.toUserId || '');
      const amountCents = parseAmountCents(req.body.amount);
      const note = String(req.body.note || '').trim().slice(0, 160) || null;
      const roomId = String(req.body.roomId || '').trim().toUpperCase();

      if (!toUserId || toUserId === req.user.id) {
        return res.status(400).json({ message: 'Choose another user to send money to.' });
      }

      if (!amountCents) {
        return res.status(400).json({ message: 'Enter a valid amount.' });
      }

      if (roomId) {
        await requireApprovedRoomMember(roomId, req.user.id);
        await requireApprovedRoomMember(roomId, toUserId);
      }

      const result = await runTransaction(async (client) => {
        const receiver = await client.query('SELECT id, name FROM users WHERE id = $1', [toUserId]);
        if (!receiver.rowCount) {
          const error = new Error('Recipient account not found.');
          error.statusCode = 404;
          throw error;
        }

        // Lock and update matching shares before locking wallet accounts, as in /settle.
        // Any later failure rolls the share updates back with the transfer.
        const splitApplied = roomId ? await applyRoomPayment(client, {
          roomId, fromUserId: req.user.id, toUserId, amountCents,
        }) : 0n;

        const accounts = await client.query(
          `
            SELECT user_id, balance_cents
            FROM wallet_accounts
            WHERE user_id IN ($1, $2)
            ORDER BY user_id
            FOR UPDATE
          `,
          [req.user.id, toUserId],
        );

        const fromAccount = accounts.rows.find((account) => account.user_id === req.user.id);
        const toAccount = accounts.rows.find((account) => account.user_id === toUserId);

        if (!fromAccount || !toAccount) {
          const error = new Error('Wallet account not found.');
          error.statusCode = 404;
          throw error;
        }

        if (BigInt(fromAccount.balance_cents) < BigInt(amountCents)) {
          const error = new Error('Insufficient balance.');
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

        const transfer = await client.query(
          `
            INSERT INTO transfers (id, from_user_id, to_user_id, amount_cents, note)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, amount_cents, created_at
          `,
          [crypto.randomUUID(), req.user.id, toUserId, amountCents, note],
        );

        const balances = await client.query('SELECT user_id, balance_cents FROM wallet_accounts WHERE user_id IN ($1, $2)', [
          req.user.id,
          toUserId,
        ]);
        const senderBalance = balances.rows.find((account) => account.user_id === req.user.id);
        const receiverBalance = balances.rows.find((account) => account.user_id === toUserId);

        let roomMessage = null;
        if (roomId) {
          const messageId = crypto.randomUUID();
          const createdAt = transfer.rows[0].created_at;
          const paymentData = JSON.stringify({
            transferId: transfer.rows[0].id,
            amount: toMoney(transfer.rows[0].amount_cents),
            splitApplied: toMoney(splitApplied),
            fromUserId: req.user.id,
            fromName: req.user.name,
            toUserId: receiver.rows[0].id,
            toName: receiver.rows[0].name,
            note,
            createdAt,
          });
          await client.query(
            'INSERT INTO room_messages (id, room_id, user_id, body) VALUES ($1, $2, $3, $4)',
            [messageId, roomId, req.user.id, `__SYNC_PAYMENT__:${paymentData}`],
          );
          await recordRoomAllocation(client, transfer.rows[0].id, messageId, roomId, splitApplied);
          roomMessage = {
            roomId,
            id: messageId,
            userId: req.user.id,
            name: req.user.name,
            message: `__SYNC_PAYMENT__:${paymentData}`,
            createdAt,
          };
        }

        return {
          transfer: transfer.rows[0],
          senderBalance: toMoney(senderBalance.balance_cents),
          receiverBalance: toMoney(receiverBalance.balance_cents),
          senderName: req.user.name,
          senderId: req.user.id,
          recipientName: receiver.rows[0].name,
          recipientId: receiver.rows[0].id,
          roomMessage,
          splitApplied: toMoney(splitApplied),
        };
      });

      const transferEvent = {
        id: result.transfer.id,
        amount: toMoney(result.transfer.amount_cents),
        note,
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

      if (result.roomMessage) {
        messageCache?.addMessage(roomId, result.roomMessage);
        io.to(`private-room:${roomId}`).emit('room-receive', result.roomMessage);
        if (result.splitApplied > 0) io.to(`private-room:${roomId}`).emit('bills-updated', { roomId });
      }

      res.status(201).json({
        message: `Sent ${toMoney(result.transfer.amount_cents).toFixed(2)} credits to ${result.recipientName}.`,
        balance: result.senderBalance,
        splitApplied: result.splitApplied,
        transfer: {
          id: result.transfer.id,
          amount: toMoney(result.transfer.amount_cents),
          createdAt: result.transfer.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createWalletRouter,
  createTransfersRouter,
};




