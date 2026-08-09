const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const rateLimit = require('express-rate-limit');
const fs = require('fs');

const { initializeDatabase, UPLOADS_DIR, seedAdmin } = require('./db/schema');

// ─── Load .env if present ───────────────────────────────────────
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
  console.log('✓ .env file loaded');
}

// ─── Config from env ────────────────────────────────────────────
const config = {
  PORT:                     parseInt(process.env.PORT) || 3001,
  NODE_ENV:                 process.env.NODE_ENV || 'development',
  JWT_SECRET:               process.env.JWT_SECRET || 'talk2me-super-secret-key-change-in-production',
  JWT_EXPIRES_IN:           process.env.JWT_EXPIRES_IN || '7d',
  BCRYPT_SALT_ROUNDS:       parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10,
  CORS_ORIGIN:              process.env.CORS_ORIGIN || '*',
  MAX_FILE_SIZE_MB:         parseInt(process.env.MAX_FILE_SIZE_MB) || 100,
  MAX_FILES_PER_UPLOAD:     parseInt(process.env.MAX_FILES_PER_UPLOAD) || 10,
  UPLOAD_CACHE_DAYS:        parseInt(process.env.UPLOAD_CACHE_DAYS) || 7,
  RATE_LIMIT_MAX:           parseInt(process.env.RATE_LIMIT_MAX) || 1000,
  RATE_LIMIT_WINDOW_MIN:    parseInt(process.env.RATE_LIMIT_WINDOW_MIN) || 15,
  AUTH_RATE_LIMIT_MAX:      parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 50,
  AUTH_RATE_LIMIT_WINDOW_MIN: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MIN) || 15,
  SOCKET_PING_TIMEOUT:      parseInt(process.env.SOCKET_PING_TIMEOUT) || 60000,
  SOCKET_PING_INTERVAL:     parseInt(process.env.SOCKET_PING_INTERVAL) || 25000,
  TYPING_AUTO_CLEAR_MS:     parseInt(process.env.TYPING_AUTO_CLEAR_MS) || 5000,
  TYPING_STOP_DELAY_MS:     parseInt(process.env.TYPING_STOP_DELAY_MS) || 3000,
  STATUS_EXPIRY_HOURS:      parseInt(process.env.STATUS_EXPIRY_HOURS) || 24,
  DB_SAVE_INTERVAL_SEC:     parseInt(process.env.DB_SAVE_INTERVAL_SEC) || 30,
  NOTIFICATIONS_ENABLED:    (process.env.NOTIFICATIONS_ENABLED || 'true') === 'true',
  DEFAULT_THEME:            process.env.DEFAULT_THEME || 'dark',
  SEED_ADMIN:               (process.env.SEED_ADMIN || 'true') === 'true',
  ADMIN_EMAIL:              process.env.ADMIN_EMAIL || 'admin@talk2me.app',
  ADMIN_USERNAME:           process.env.ADMIN_USERNAME || 'admin',
  ADMIN_DISPLAY_NAME:       process.env.ADMIN_DISPLAY_NAME || 'Admin',
  ADMIN_PASSWORD:           process.env.ADMIN_PASSWORD || 'admin123',
};

async function startServer() {
  // Initialize database
  const db = await initializeDatabase(config);
  if (config.SEED_ADMIN) seedAdmin(db, config);

  // Save DB periodically
  setInterval(() => {
    try { db.save(); } catch (e) {}
  }, config.DB_SAVE_INTERVAL_SEC * 1000);

  const app = express();
  const server = http.createServer(app);

  // Socket.io setup
  const io = new Server(server, {
    cors: {
      origin: config.CORS_ORIGIN,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
    pingTimeout: config.SOCKET_PING_TIMEOUT,
    pingInterval: config.SOCKET_PING_INTERVAL,
  });

  // Setup socket handlers
  const { setupSocket } = require('./socket/handler');
  setupSocket(io, db, config);

  // Make config accessible
  app.set('io', io);
  app.set('db', db);
  app.set('config', config);

  // Middleware
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin: config.CORS_ORIGIN,
    credentials: true,
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MIN * 60 * 1000,
    max: config.RATE_LIMIT_MAX,
    message: 'Too many requests, please try again later',
  });
  app.use('/api/', limiter);

  const authLimiter = rateLimit({
    windowMs: config.AUTH_RATE_LIMIT_WINDOW_MIN * 60 * 1000,
    max: config.AUTH_RATE_LIMIT_MAX,
    message: 'Too many auth attempts',
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);

  // Ensure upload subdirectories
  const SUBDIRS = ['avatars', 'photos', 'videos', 'audio', 'documents', 'gifs', 'stickers', 'statuses', 'thumbnails'];
  SUBDIRS.forEach(dir => fs.mkdirSync(path.join(UPLOADS_DIR, dir), { recursive: true }));

  // Serve uploaded files
  app.use('/uploads', express.static(UPLOADS_DIR, {
    maxAge: `${config.UPLOAD_CACHE_DAYS}d`,
  }));

  // Load routes — each receives (db, config)
  const authRoutes       = require('./routes/auth')(db, config);
  const chatRoutes       = require('./routes/chats')(db, config);
  const messageRoutes    = require('./routes/messages')(db, config);
  const contactRoutes    = require('./routes/contacts')(db, config);
  const statusRoutes     = require('./routes/status')(db, config);
  const settingsRoutes   = require('./routes/settings')(db, config);
  const adminRoutes      = require('./routes/admin')(db, config);
  const notificationMod  = require('./routes/notifications')(db, config);
  const reportRoutes     = require('./routes/reports')(db, config);

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/chats', chatRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/contacts', contactRoutes);
  app.use('/api/status', statusRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationMod.router);
  app.use('/api/reports', reportRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), env: config.NODE_ENV });
  });

  // Serve static frontend in production
  const CLIENT_BUILD_DIR = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(CLIENT_BUILD_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(CLIENT_BUILD_DIR, 'index.html'));
  });

  // Error handling middleware
  app.use((err, req, res, next) => {
    console.error('Server error:', err);
    if (err.name === 'MulterError') {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large' });
      return res.status(400).json({ error: 'Upload error: ' + err.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`
  ╔══════════════════════════════════════╗
  ║        Talk2Me Server Running        ║
  ║  Port: ${String(config.PORT).padEnd(28)}║
  ║  Env:  ${String(config.NODE_ENV).padEnd(28)}║
  ║  URL:  http://localhost:${config.PORT}         ║
  ╚══════════════════════════════════════╝
    `);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = { config };
