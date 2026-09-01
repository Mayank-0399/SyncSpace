const express = require('express');
const cors = require('cors');
const mainRouter = require('./routes/index');
const { initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5174';

app.use(
  cors({
    origin: FRONTEND_URL.split(',').map((origin) => origin.trim()),
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/api/v1', mainRouter);

app.use((err, req, res, next) => {
  if (!err.statusCode || err.statusCode >= 500) {
    console.error('Payment API error:', err);
  }

  res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
    msg: err.message || 'Internal server error',
  });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`payment compatibility api running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('PostgreSQL startup failed:', error.message);
    process.exit(1);
  });
