const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/constants');
const { pool } = require('../config/db');

const tokenSecret = () => JWT_SECRET || 'nodetalk-local-dev-secret-change-me';

const createToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    tokenSecret(),
    {
      expiresIn: JWT_EXPIRES_IN,
      issuer: 'nodetalk',
      audience: 'nodetalk-client',
    },
  );

const verifyToken = (token) =>
  jwt.verify(token, tokenSecret(), {
    issuer: 'nodetalk',
    audience: 'nodetalk-client',
  });

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
});

const readBearerToken = (req) => {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' ? token : null;
};

const getUserById = async (id) => {
  const { rows } = await pool.query('SELECT id, name, email, password_hash FROM users WHERE id = $1', [id]);
  return rows[0] || null;
};

module.exports = {
  createToken,
  verifyToken,
  publicUser,
  readBearerToken,
  getUserById,
};

