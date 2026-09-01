const crypto = require('crypto');
const express = require('express');
const { auth } = require('./user');
const { pool, runTransaction } = require('../db');

const router = express.Router();

const toMoney = (cents) => Number(cents || 0) / 100;
const toCents = (amount) => {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
};

router.get('/balance', auth, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT balance_cents FROM wallet_accounts WHERE user_id = $1', [req.userId]);
    res.json({ balance: toMoney(rows[0]?.balance_cents || 0) });
  } catch (error) {
    next(error);
  }
});

router.post('/transfer', auth, async (req, res, next) => {
  try {
    const amountCents = toCents(req.body.amount);
    const to = String(req.body.to || '');

    if (!amountCents) return res.status(400).json({ message: 'Enter a valid amount' });
    if (!to || to === req.userId) return res.status(400).json({ message: 'Invalid account' });

    await runTransaction(async (client) => {
      const accounts = await client.query(
        `
          SELECT user_id, balance_cents
          FROM wallet_accounts
          WHERE user_id IN ($1, $2)
          ORDER BY user_id
          FOR UPDATE
        `,
        [req.userId, to],
      );

      const fromAccount = accounts.rows.find((account) => account.user_id === req.userId);
      const toAccount = accounts.rows.find((account) => account.user_id === to);

      if (!fromAccount || !toAccount) {
        const error = new Error('Invalid account');
        error.statusCode = 400;
        throw error;
      }

      if (BigInt(fromAccount.balance_cents) < BigInt(amountCents)) {
        const error = new Error('Insufficient balance');
        error.statusCode = 400;
        throw error;
      }

      await client.query('UPDATE wallet_accounts SET balance_cents = balance_cents - $1, updated_at = NOW() WHERE user_id = $2', [
        amountCents,
        req.userId,
      ]);
      await client.query('UPDATE wallet_accounts SET balance_cents = balance_cents + $1, updated_at = NOW() WHERE user_id = $2', [
        amountCents,
        to,
      ]);
      await client.query(
        'INSERT INTO transfers (id, from_user_id, to_user_id, amount_cents) VALUES ($1, $2, $3, $4)',
        [crypto.randomUUID(), req.userId, to, amountCents],
      );
    });

    res.json({ message: 'Transfer successful' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
