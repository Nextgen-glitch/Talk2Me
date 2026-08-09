const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();

  // Get all contacts
  router.get('/', authMiddleware, (req, res) => {
    try {
      const contacts = db.prepare(`
        SELECT c.id as contact_id, c.nickname, c.is_blocked, c.is_favorite,
               u.id, u.username, u.display_name, u.bio, u.avatar_url, u.is_online, u.last_seen
        FROM contacts c JOIN users u ON c.contact_user_id = u.id
        WHERE c.user_id = ? AND u.is_active = 1
        ORDER BY c.is_favorite DESC, u.display_name
      `).all(req.user.id);
      res.json(contacts);
    } catch (err) {
      res.status(500).json({ error: 'Failed to get contacts' });
    }
  });

  // Add contact
  router.post('/', authMiddleware, (req, res) => {
    try {
      const { user_id, nickname } = req.body;
      if (!user_id) return res.status(400).json({ error: 'User ID required' });
      if (user_id === req.user.id) return res.status(400).json({ error: 'Cannot add yourself' });

      const targetUser = db.prepare('SELECT id FROM users WHERE id = ? AND is_active = 1').get(user_id);
      if (!targetUser) return res.status(404).json({ error: 'User not found' });

      const existing = db.prepare('SELECT id FROM contacts WHERE user_id = ? AND contact_user_id = ?').get(req.user.id, user_id);
      if (existing) return res.status(409).json({ error: 'Contact already exists' });

      const id = uuidv4();
      db.prepare('INSERT INTO contacts (id, user_id, contact_user_id, nickname) VALUES (?, ?, ?, ?)').run(id, req.user.id, user_id, nickname || '');

      const reciprocalExisting = db.prepare('SELECT id FROM contacts WHERE user_id = ? AND contact_user_id = ?').get(user_id, req.user.id);
      if (!reciprocalExisting) {
        db.prepare('INSERT INTO contacts (id, user_id, contact_user_id) VALUES (?, ?, ?)').run(uuidv4(), user_id, req.user.id);
      }

      const contact = db.prepare(`
        SELECT c.id as contact_id, c.nickname, c.is_blocked, c.is_favorite,
               u.id, u.username, u.display_name, u.bio, u.avatar_url, u.is_online, u.last_seen
        FROM contacts c JOIN users u ON c.contact_user_id = u.id WHERE c.id = ?
      `).get(id);

      res.status(201).json(contact);
    } catch (err) {
      res.status(500).json({ error: 'Failed to add contact' });
    }
  });

  // Update contact
  router.put('/:id', authMiddleware, (req, res) => {
    try {
      const { nickname, is_favorite } = req.body;
      const updates = [];
      const values = [];
      if (nickname !== undefined) { updates.push('nickname = ?'); values.push(nickname); }
      if (is_favorite !== undefined) { updates.push('is_favorite = ?'); values.push(is_favorite ? 1 : 0); }
      if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
      values.push(req.params.id, req.user.id);
      db.prepare(`UPDATE contacts SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);
      res.json({ message: 'Contact updated' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update contact' });
    }
  });

  // Block/unblock user
  router.put('/:id/block', authMiddleware, (req, res) => {
    try {
      const { block } = req.body;
      db.prepare('UPDATE contacts SET is_blocked = ? WHERE id = ? AND user_id = ?').run(block ? 1 : 0, req.params.id, req.user.id);
      res.json({ message: block ? 'User blocked' : 'User unblocked' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update block status' });
    }
  });

  // Delete contact
  router.delete('/:id', authMiddleware, (req, res) => {
    try {
      db.prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
      res.json({ message: 'Contact deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete contact' });
    }
  });

  return router;
};
