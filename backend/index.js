const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const helmet = require('helmet');

const { PORT, isProduction, allowedOrigins, isAllowedOrigin } = require('./config/constants');
const { pool, initDb } = require('./config/db');
const { requireAuth } = require('./middleware/auth');
const { messageRetrievalLimiter } = require('./middleware/rateLimiter');
const { requireApprovedRoomMember } = require('./utils/helpers');
const messageCache = require('./cache/messageCache');

const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const { createWalletRouter, createTransfersRouter } = require('./routes/wallet');
const createRoomsRouter = require('./routes/rooms');
const createMessagesRouter = require('./routes/messages');
const setupSockets = require('./sockets/socketHandler');

const app = express();
const server = http.createServer(app);

// Socket.io initialization
const io = socketIo(server, {
  cors: {
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
});

// Setup realtime socket handlers
setupSockets(io);

// Security & Parsing Middlewares
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);
app.use(express.json({ limit: '1mb' }));

// CORS headers
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (!isProduction) {
    if (origin) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Credentials', 'true');
    } else {
      res.header('Access-Control-Allow-Origin', '*');
    }
  } else if (isAllowedOrigin(origin)) {
    res.header('Access-Control-Allow-Origin', origin || allowedOrigins[0] || 'http://localhost:5173');
  }

  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Static assets
const frontendPath = path.join(__dirname, '../frontend');
const distPath = path.join(frontendPath, 'dist');
const publicPath = path.join(frontendPath, 'public');

app.use(express.static(distPath));
app.use(express.static(publicPath));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/wallet', createWalletRouter(io));
app.use('/api/transfers', createTransfersRouter(io, messageCache));
app.use(
  '/api/rooms/:roomId/messages',
  createMessagesRouter({ pool, requireAuth, requireApprovedRoomMember, messageCache, messageRetrievalLimiter }),
);
app.use('/api/rooms', createRoomsRouter({ io, messageCache }));

// SPA Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Server error:', err);
  }

  res.status(statusCode).json({ message: err.message || 'Something went wrong.' });
});

// Initialize database and start server
initDb()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`PostgreSQL connected${isProduction ? '' : ' (development mode)'}`);
    });
  })
  .catch((error) => {
    console.error('PostgreSQL startup failed. Database error details:');
    console.error(error);
    if (error?.cause) console.error('Database error cause:', error.cause);
    process.exit(1);
  });
