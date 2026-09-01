require('dotenv').config();

const JWT_SECRETKEY = process.env.JWT_SECRET || process.env.SESSION_SECRET || 'nodetalk-local-dev-secret-change-me';

module.exports = JWT_SECRETKEY;
