const { readBearerToken, verifyToken, getUserById } = require('../utils/auth');

const requireAuth = async (req, res, next) => {
  try {
    const token = readBearerToken(req);
    const payload = token ? verifyToken(token) : null;

    if (!payload?.sub) {
      return res.status(401).json({ message: 'Please login again.' });
    }

    const user = await getUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Account not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Please login again.' });
  }
};

module.exports = {
  requireAuth,
};

