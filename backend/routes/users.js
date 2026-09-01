const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { toMoney } = require('../utils/money');

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const search = `%${String(req.query.search || '').trim().toLowerCase()}%`;
    const { rows } = await pool.query(
      `
        SELECT u.id, u.name, u.email, wa.balance_cents
        FROM users u
        JOIN wallet_accounts wa ON wa.user_id = u.id
        WHERE u.id <> $1
          AND (LOWER(u.name) LIKE $2 OR LOWER(u.email) LIKE $2)
        ORDER BY u.name ASC
        LIMIT 25
      `,
      [req.user.id, search],
    );

    res.json({
      users: rows.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        balance: toMoney(user.balance_cents),
      })),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

