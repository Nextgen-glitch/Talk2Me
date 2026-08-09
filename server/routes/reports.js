const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();

  router.post('/', authMiddleware, (req, res) => {
    try {
      const { reported_user_id, reported_message_id, reported_chat_id, reason, description } = req.body;
      if (!reason) return res.status(400).json({ error: 'Reason required' });
      const id = uuidv4();
      db.prepare(`INSERT INTO reports (id, reporter_id, reported_user_id, reported_message_id, reported_chat_id, reason, description) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(id, req.user.id, reported_user_id || null, reported_message_id || null, reported_chat_id || null, reason, description || '');
      res.status(201).json({ id, message: 'Report submitted' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/mine', authMiddleware, (req, res) => {
    try {
      const reports = db.prepare('SELECT * FROM reports WHERE reporter_id = ? ORDER BY created_at DESC').all(req.user.id);
      res.json(reports);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
