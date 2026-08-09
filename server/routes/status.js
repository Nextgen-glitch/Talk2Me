const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');
const { upload, getMediaUrl } = require('../utils/upload');

module.exports = function(db, config = {}) {
  const router = express.Router();

  // Get status feed
  router.get('/feed', authMiddleware, (req, res) => {
    try {
      const statuses = db.prepare(`
        SELECT s.*, u.id as user_id, u.username, u.display_name, u.avatar_url
        FROM statuses s JOIN users u ON s.user_id = u.id
        WHERE s.is_deleted = 0 AND s.expires_at > datetime('now')
        AND (s.user_id = ? OR s.user_id IN (SELECT contact_user_id FROM contacts WHERE user_id = ? AND is_blocked = 0))
        ORDER BY u.display_name, s.created_at DESC
      `).all(req.user.id, req.user.id);

      const grouped = {};
      statuses.forEach(s => {
        if (!grouped[s.user_id]) {
          grouped[s.user_id] = { user: { id: s.user_id, username: s.username, display_name: s.display_name, avatar_url: s.avatar_url }, statuses: [] };
        }
        let viewers = [];
        try {
          viewers = db.prepare(`SELECT sv.viewer_id, sv.viewed_at, u.display_name, u.avatar_url FROM status_views sv JOIN users u ON sv.viewer_id = u.id WHERE sv.status_id = ?`).all(s.id);
        } catch(e) {}
        const viewedByMe = viewers.some(v => v.viewer_id === req.user.id);
        grouped[s.user_id].statuses.push({
          id: s.id, status_type: s.status_type, content: s.content, media_url: s.media_url,
          background_color: s.background_color, text_color: s.text_color, font_style: s.font_style,
          expires_at: s.expires_at, created_at: s.created_at, viewers, viewed_by_me: viewedByMe,
        });
      });

      res.json(Object.values(grouped));
    } catch (err) { res.status(500).json({ error: 'Failed to get status feed' }); }
  });

  // Get my statuses
  router.get('/mine', authMiddleware, (req, res) => {
    try {
      const statuses = db.prepare(`SELECT s.* FROM statuses s WHERE s.user_id = ? AND s.is_deleted = 0 AND s.expires_at > datetime('now') ORDER BY s.created_at DESC`).all(req.user.id);
      const enriched = statuses.map(s => {
        let viewers = [];
        try { viewers = db.prepare(`SELECT sv.viewer_id, sv.viewed_at, u.display_name, u.avatar_url FROM status_views sv JOIN users u ON sv.viewer_id = u.id WHERE sv.status_id = ?`).all(s.id); } catch(e) {}
        return { ...s, viewers };
      });
      res.json(enriched);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Create status
  router.post('/', authMiddleware, upload.single('media'), (req, res) => {
    try {
      const { status_type = 'text', content, background_color, text_color, font_style } = req.body;
      const id = uuidv4();
      let mediaUrl = '';
      if (req.file) mediaUrl = getMediaUrl(req.file.path);
      else if (req.body.media_url) mediaUrl = req.body.media_url;

      db.prepare(`INSERT INTO statuses (id, user_id, status_type, content, media_url, background_color, text_color, font_style, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+24 hours'))`)
        .run(id, req.user.id, status_type, content || '', mediaUrl, background_color || '#25D366', text_color || '#ffffff', font_style || 'normal');

      const status = db.prepare('SELECT * FROM statuses WHERE id = ?').get(id);
      res.status(201).json(status);
    } catch (err) { res.status(500).json({ error: 'Failed to create status' }); }
  });

  // View status
  router.post('/:id/view', authMiddleware, (req, res) => {
    try {
      db.prepare('INSERT OR IGNORE INTO status_views (id, status_id, viewer_id) VALUES (?, ?, ?)').run(uuidv4(), req.params.id, req.user.id);
      res.json({ message: 'Status viewed' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Delete status
  router.delete('/:id', authMiddleware, (req, res) => {
    try {
      const status = db.prepare('SELECT user_id FROM statuses WHERE id = ?').get(req.params.id);
      if (!status) return res.status(404).json({ error: 'Status not found' });
      if (status.user_id !== req.user.id) return res.status(403).json({ error: 'Not your status' });
      db.prepare("UPDATE statuses SET is_deleted = 1 WHERE id = ?").run(req.params.id);
      res.json({ message: 'Status deleted' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
