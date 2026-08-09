const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const rateLimit = require('express-rate-limit');
const fs = require('fs');

const { initializeDatabase, UPLOADS_DIR, seedAdmin } = require('./db/schema');

async function startServer() {
  // Initialize database
  const db = await initializeDatabase();
  seedAdmin(db);

  // Save DB periodically
  setInterval(() => {
    try { db.save(); } catch (e) {}
  }, 30000);

  const app = express();
  const server = http.createServer(app);

  // Socket.io setup
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Setup socket handlers
  const { setupSocket } = require('./socket/handler');
  setupSocket(io, db);

  // Make db and io accessible to routes
  app.set('io', io);
  app.set('db', db);

  // Middleware
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: 'Too many requests, please try again later',
  });
  app.use('/api/', limiter);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    message: 'Too many auth attempts',
  });

  // Dynamic route loading with db injection
  const createRouteLoader = (routePath) => {
    const router = express.Router();
    const routeModule = require(routePath);
    // If module is a function, call it with db
    if (typeof routeModule === 'function') {
      return routeModule(db);
    }
    return routeModule;
  };

  // Load routes - each route module receives db as parameter
  const authRoutes = require('./routes/auth')(db);
  const chatRoutes = require('./routes/chats')(db);
  const messageRoutes = require('./routes/messages')(db);
  const contactRoutes = require('./routes/contacts')(db);
  const statusRoutes = require('./routes/status')(db);
  const settingsRoutes = require('./routes/settings')(db);
  const adminRoutes = require('./routes/admin')(db);
  const notificationModule = require('./routes/notifications')(db);
  const reportRoutes = require('./routes/reports')(db);

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);

  // Ensure upload subdirectories
  const SUBDIRS = ['avatars', 'photos', 'videos', 'audio', 'documents', 'gifs', 'stickers', 'statuses', 'thumbnails'];
  SUBDIRS.forEach(dir => {
    fs.mkdirSync(path.join(UPLOADS_DIR, dir), { recursive: true });
  });

  // Serve uploaded files
  app.use('/uploads', express.static(UPLOADS_DIR, {
    maxAge: '7d',
  }));

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/chats', chatRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/contacts', contactRoutes);
  app.use('/api/status', statusRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationModule.router);
  app.use('/api/reports', reportRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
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
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large' });
      }
      return res.status(400).json({ error: 'Upload error: ' + err.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  const PORT = process.env.PORT || 3001;

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`
  ╔═══════════════════════════════════╗
  ║     Talk2Me Server Running        ║
  ║     Port: ${PORT}                    ║
  ║     http://localhost:${PORT}         ║
  ╚═══════════════════════════════════╝
    `);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
