const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { testConnection } = require('./config/db');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

function normalizeOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      const configuredOrigins = String(env.clientOrigin || '')
        .split(',')
        .map(normalizeOrigin)
        .filter(Boolean);

      if (configuredOrigins.includes('*')) {
        return callback(null, origin);
      }

      const normalizedRequestOrigin = normalizeOrigin(origin);
      if (configuredOrigins.includes(normalizedRequestOrigin)) {
        return callback(null, origin);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Uploaded complaint evidence is served only through authorized endpoints, never publicly.

app.get('/test', (_req, res) => {
  res.json({ status: 'ok', message: 'GramSetu backend is running' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    return res.json({ status: 'ok', database: 'connected' });
  } catch {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint not found' });
});

app.use(errorHandler);

module.exports = app;

