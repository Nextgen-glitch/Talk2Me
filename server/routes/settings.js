const express = require('express');
const { authMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();

  router.get('/', authMiddleware, (req, res) => {
    try {
      const settings = db.prepare('SELECT setting_key, setting_value FROM user_settings WHERE user_id = ?').all(req.user.id);
      const result = {};
      settings.forEach(s => { result[s.setting_key] = s.setting_value; });
      res.json(result);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/', authMiddleware, (req, res) => {
    try {
      const settings = req.body;
      const upsert = db.prepare(`INSERT INTO user_settings (id, user_id, setting_key, setting_value) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, setting_key) DO UPDATE SET setting_value = excluded.setting_value`);
      const upsertMany = db.transaction((entries) => {
        for (const [key, value] of Object.entries(entries)) {
          upsert.run(`${req.user.id}_${key}`, req.user.id, key, String(value));
        }
      });
      upsertMany(settings);
      res.json({ message: 'Settings updated' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.get('/:key', authMiddleware, (req, res) => {
    try {
      const setting = db.prepare('SELECT setting_value FROM user_settings WHERE user_id = ? AND setting_key = ?').get(req.user.id, req.params.key);
      if (!setting) return res.status(404).json({ error: 'Setting not found' });
      res.json({ key: req.params.key, value: setting.setting_value });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
