const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();

  router.get('/', authMiddleware, (req, res) => {
    try {
      const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
      res.json(notifications);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/:id/read', authMiddleware, (req, res) => {
    try {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
      res.json({ message: 'Marked as read' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/read-all', authMiddleware, (req, res) => {
    try {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
      res.json({ message: 'All marked as read' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Helper function for creating notifications
  function createNotification(userId, type, title, body, data = {}) {
    try {
      db.prepare('INSERT INTO notifications (id, user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?, ?)').run(uuidv4(), userId, type, title, body, JSON.stringify(data));
    } catch (err) {}
  }

  return { router, createNotification };
};
