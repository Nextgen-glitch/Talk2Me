const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();
  router.use(authMiddleware, adminMiddleware);

  router.get('/stats', (req, res) => {
    try {
      const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
      const activeUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE is_online = 1").get().count;
      const totalChats = db.prepare('SELECT COUNT(*) as count FROM chats WHERE is_deleted = 0').get().count;
      const totalMessages = db.prepare('SELECT COUNT(*) as count FROM messages WHERE is_deleted = 0').get().count;
      const totalGroups = db.prepare("SELECT COUNT(*) as count FROM chats WHERE type = 'group' AND is_deleted = 0").get().count;
      const pendingReports = db.prepare("SELECT COUNT(*) as count FROM reports WHERE status = 'pending'").get().count;
      let activeStatuses = 0;
      try { activeStatuses = db.prepare("SELECT COUNT(*) as count FROM statuses WHERE is_deleted = 0 AND expires_at > datetime('now')").get().count; } catch(e) {}

      res.json({ total_users: totalUsers, active_users: activeUsers, total_chats: totalChats, total_messages: totalMessages, total_groups: totalGroups, pending_reports: pendingReports, active_statuses: activeStatuses, new_users_today: 0, messages_today: 0 });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/users', (req, res) => {
    try {
      const { page = 1, limit = 50, search } = req.query;
      const offset = (page - 1) * limit;
      let query = 'SELECT id, username, email, display_name, is_online, is_admin, is_active, created_at, last_seen FROM users WHERE 1=1';
      const params = [];
      if (search) { query += ' AND (username LIKE ? OR email LIKE ? OR display_name LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), offset);
      const users = db.prepare(query).all(...params);
      const total = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
      res.json({ users, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/users/:id/status', (req, res) => {
    try {
      const { is_active } = req.body;
      db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, req.params.id);
      res.json({ message: is_active ? 'User activated' : 'User deactivated' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/users/:id/admin', (req, res) => {
    try {
      const { is_admin } = req.body;
      db.prepare('UPDATE users SET is_admin = ? WHERE id = ?').run(is_admin ? 1 : 0, req.params.id);
      res.json({ message: is_admin ? 'User promoted' : 'Admin rights removed' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/groups', (req, res) => {
    try {
      const { page = 1, limit = 50 } = req.query;
      const offset = (page - 1) * limit;
      const groups = db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM chat_members WHERE chat_id = c.id) as member_count FROM chats c WHERE c.type = 'group' ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).all(parseInt(limit), offset);
      const total = db.prepare("SELECT COUNT(*) as count FROM chats WHERE type = 'group'").get().count;
      res.json({ groups, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.delete('/groups/:id', (req, res) => {
    try { db.prepare("UPDATE chats SET is_deleted = 1 WHERE id = ?").run(req.params.id); res.json({ message: 'Group deleted' }); } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/reports', (req, res) => {
    try {
      const { status = 'pending', page = 1, limit = 50 } = req.query;
      const offset = (page - 1) * limit;
      const reports = db.prepare(`SELECT r.*, ru.display_name as reporter_name, tu.display_name as reported_user_name FROM reports r LEFT JOIN users ru ON r.reporter_id = ru.id LEFT JOIN users tu ON r.reported_user_id = tu.id WHERE r.status = ? ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(status, parseInt(limit), offset);
      res.json({ reports, total: reports.length });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/reports/:id', (req, res) => {
    try {
      const { status } = req.body;
      db.prepare("UPDATE reports SET status = ?, reviewed_by = ?, resolved_at = datetime('now') WHERE id = ?").run(status, req.user.id, req.params.id);
      res.json({ message: 'Report updated' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/messages', (req, res) => {
    try {
      const messages = db.prepare(`SELECT m.id, m.content, m.message_type, m.created_at, u.display_name as sender_name, c.name as chat_name FROM messages m JOIN users u ON m.sender_id = u.id JOIN chats c ON m.chat_id = c.id WHERE m.is_deleted = 0 ORDER BY m.created_at DESC LIMIT 50`).all();
      res.json(messages);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.delete('/messages/:id', (req, res) => {
    try { db.prepare("UPDATE messages SET is_deleted = 1 WHERE id = ?").run(req.params.id); res.json({ message: 'Message deleted' }); } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
