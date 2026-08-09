const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { generateToken } = require('../utils/jwt');
const { authMiddleware } = require('../middleware/auth');
const { upload, getMediaUrl } = require('../utils/upload');
const { createDefaultSettings } = require('../db/schema');

module.exports = function(db, config = {}) {
  const router = express.Router();
  const bcryptSaltRounds = config.BCRYPT_SALT_ROUNDS || 10;

  // Configure JWT
  const jwt = require('../utils/jwt');
  jwt.configure(config.JWT_SECRET, config.JWT_EXPIRES_IN);

  // Register
  router.post('/register', async (req, res) => {
    try {
      const { username, email, password, display_name, phone } = req.body;

      if (!username || !email || !password || !display_name) {
        return res.status(400).json({ error: 'Username, email, password, and display name are required' });
      }

      if (username.length < 3 || username.length > 30) {
        return res.status(400).json({ error: 'Username must be 3-30 characters' });
      }

      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
      if (existing) {
        return res.status(409).json({ error: 'Username or email already exists' });
      }

      const id = uuidv4();
      const password_hash = await bcrypt.hash(password, bcryptSaltRounds);

      db.prepare(
        'INSERT INTO users (id, username, email, phone, password_hash, display_name) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, username.toLowerCase(), email.toLowerCase(), phone || null, password_hash, display_name);

      createDefaultSettings(id, db);

      const token = generateToken({ id, username, is_admin: 0 });

      const user = db.prepare('SELECT id, username, email, phone, display_name, bio, avatar_url, is_admin, created_at FROM users WHERE id = ?').get(id);

      res.status(201).json({ token, user });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  // Login
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1').get(email.toLowerCase());
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      db.prepare("UPDATE users SET is_online = 1, last_seen = datetime('now') WHERE id = ?").run(user.id);

      const token = generateToken({ id: user.id, username: user.username, is_admin: user.is_admin });

      const safeUser = {
        id: user.id, username: user.username, email: user.email, phone: user.phone,
        display_name: user.display_name, bio: user.bio, avatar_url: user.avatar_url,
        is_admin: user.is_admin, is_online: 1, created_at: user.created_at,
      };

      res.json({ token, user: safeUser });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Get current user
  router.get('/me', authMiddleware, (req, res) => {
    try {
      const user = db.prepare(
        'SELECT id, username, email, phone, display_name, bio, avatar_url, is_online, is_admin, last_seen, created_at FROM users WHERE id = ?'
      ).get(req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: 'Failed to get user' });
    }
  });

  // Update profile
  router.put('/profile', authMiddleware, upload.single('avatar'), (req, res) => {
    try {
      const { display_name, bio, phone } = req.body;
      const updates = [];
      const values = [];

      if (display_name) { updates.push('display_name = ?'); values.push(display_name); }
      if (bio !== undefined) { updates.push('bio = ?'); values.push(bio); }
      if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
      if (req.file) {
        const avatarUrl = getMediaUrl(req.file.path);
        updates.push('avatar_url = ?');
        values.push(avatarUrl);
      }

      if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

      updates.push("updated_at = datetime('now')");
      values.push(req.user.id);

      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

      const user = db.prepare(
        'SELECT id, username, email, phone, display_name, bio, avatar_url, is_online, is_admin, last_seen, created_at FROM users WHERE id = ?'
      ).get(req.user.id);

      res.json(user);
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ error: 'Profile update failed' });
    }
  });

  // Update password
  router.put('/password', authMiddleware, async (req, res) => {
    try {
      const { current_password, new_password } = req.body;
      if (!current_password || !new_password) return res.status(400).json({ error: 'Current and new password required' });

      const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
      const valid = await bcrypt.compare(current_password, user.password_hash);
      if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

      const hash = await bcrypt.hash(new_password, 10);
      db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, req.user.id);

      res.json({ message: 'Password updated' });
    } catch (err) {
      res.status(500).json({ error: 'Password update failed' });
    }
  });

  // Logout
  router.post('/logout', authMiddleware, (req, res) => {
    try {
      db.prepare("UPDATE users SET is_online = 0, last_seen = datetime('now') WHERE id = ?").run(req.user.id);
      res.json({ message: 'Logged out' });
    } catch (err) {
      res.status(500).json({ error: 'Logout failed' });
    }
  });

  // Search users
  router.get('/search', authMiddleware, (req, res) => {
    try {
      const { q } = req.query;
      if (!q) return res.json([]);

      const users = db.prepare(
        `SELECT id, username, display_name, bio, avatar_url, is_online, last_seen
         FROM users WHERE (username LIKE ? OR display_name LIKE ?) AND id != ? AND is_active = 1 LIMIT 20`
      ).all(`%${q}%`, `%${q}%`, req.user.id);

      res.json(users);
    } catch (err) {
      res.status(500).json({ error: 'Search failed' });
    }
  });

  // Get user by ID
  router.get('/:id', authMiddleware, (req, res) => {
    try {
      const user = db.prepare(
        'SELECT id, username, display_name, bio, avatar_url, is_online, last_seen, created_at FROM users WHERE id = ? AND is_active = 1'
      ).get(req.params.id);

      if (!user) return res.status(404).json({ error: 'User not found' });

      const blocked = db.prepare(
        'SELECT id FROM contacts WHERE user_id = ? AND contact_user_id = ? AND is_blocked = 1'
      ).get(req.params.id, req.user.id);

      res.json({ ...user, is_blocked_by_them: !!blocked });
    } catch (err) {
      res.status(500).json({ error: 'Failed to get user' });
    }
  });

  return router;
};
