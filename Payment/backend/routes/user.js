const crypto = require('crypto');
const express = require('express');
const zod = require('zod');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool, runTransaction } = require('../db');
const JWT_SECRETKEY = require('../config');

const router = express.Router();

const signupSchema = zod.object({
  username: zod.string().email(),
  password: zod.string().min(8),
  firstname: zod.string().min(2).max(25),
  lastname: zod.string().min(1).max(25),
});

const loginSchema = zod.object({
  username: zod.string().email(),
  password: zod.string().min(1),
});

const updateBody = zod.object({
  firstname: zod.string().min(2).max(25).optional(),
  lastname: zod.string().min(1).max(25).optional(),
  password: zod.string().min(8).optional(),
});

function createToken(userId) {
  return jwt.sign({ userId }, JWT_SECRETKEY, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

async function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(403).json({ msg: 'Invalid auth' });
  }

  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRETKEY);
    req.userId = decoded.userId || decoded.sub;
    if (!req.userId) return res.status(401).json({ msg: 'Invalid token' });
    next();
  } catch (err) {
    return res.status(401).json({ msg: 'Invalid token' });
  }
}

router.post('/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ msg: 'Invalid Inputs' });

    const username = parsed.data.username.trim().toLowerCase();
    const firstname = parsed.data.firstname.trim();
    const lastname = parsed.data.lastname.trim();
    const name = `${firstname} ${lastname}`.slice(0, 40);
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [username]);

    if (existingUser.rowCount) {
      return res.status(409).json({ msg: 'User already exists' });
    }

    const userId = crypto.randomUUID();
    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

    await runTransaction(async (client) => {
      await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
        userId,
        name,
        username,
        hashedPassword,
      ]);
      await client.query('INSERT INTO wallet_accounts (id, user_id, balance_cents) VALUES ($1, $2, $3)', [
        crypto.randomUUID(),
        userId,
        250000,
      ]);
    });

    res.json({ msg: 'Welcome Onboard', token: createToken(userId) });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ msg: 'Invalid Inputs' });

    const username = parsed.data.username.trim().toLowerCase();
    const { rows } = await pool.query('SELECT id, password_hash FROM users WHERE email = $1', [username]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    res.json({ msg: 'Login successful', token: createToken(user.id) });
  } catch (error) {
    next(error);
  }
});

router.put('/', auth, async (req, res, next) => {
  try {
    const parsed = updateBody.safeParse(req.body);
    if (!parsed.success) return res.status(411).json({ msg: 'Error while updating info' });

    const current = await pool.query('SELECT name FROM users WHERE id = $1', [req.userId]);
    if (!current.rowCount) return res.status(404).json({ msg: 'User not found' });

    const [oldFirst = '', oldLast = ''] = current.rows[0].name.split(' ');
    const firstname = parsed.data.firstname || oldFirst;
    const lastname = parsed.data.lastname || oldLast;
    const name = `${firstname} ${lastname}`.trim().slice(0, 40);

    if (parsed.data.password) {
      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      await pool.query('UPDATE users SET name = $1, password_hash = $2, updated_at = NOW() WHERE id = $3', [
        name,
        passwordHash,
        req.userId,
      ]);
    } else {
      await pool.query('UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2', [name, req.userId]);
    }

    res.json({ msg: 'User updated successfully' });
  } catch (error) {
    next(error);
  }
});

router.get('/bulk', auth, async (req, res, next) => {
  try {
    const filter = `%${String(req.query.filter || '').trim().toLowerCase()}%`;
    const { rows } = await pool.query(
      `
        SELECT id, name, email
        FROM users
        WHERE id <> $1 AND (LOWER(name) LIKE $2 OR LOWER(email) LIKE $2)
        ORDER BY name ASC
        LIMIT 25
      `,
      [req.userId, filter],
    );

    res.json({
      user: rows.map((user) => {
        const [firstname = user.name, ...rest] = user.name.split(' ');
        return {
          username: user.email,
          firstname,
          lastname: rest.join(' '),
          _id: user.id,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.auth = auth;
