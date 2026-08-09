const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');
const { upload, getMediaUrl } = require('../utils/upload');

module.exports = function(db, config = {}) {
  const router = express.Router();

  // Get messages for a chat
  router.get('/:chatId', authMiddleware, (req, res) => {
    try {
      const member = db.prepare('SELECT id FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
      if (!member) return res.status(403).json({ error: 'Not a member of this chat' });

      const { limit = 50, before, after, search } = req.query;

      let messages;
      if (search) {
        messages = db.prepare(`
          SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar,
                 rm.content as reply_content, rm.message_type as reply_type,
                 ru.display_name as reply_sender_name
          FROM messages m JOIN users u ON m.sender_id = u.id
          LEFT JOIN messages rm ON m.reply_to_id = rm.id
          LEFT JOIN users ru ON rm.sender_id = ru.id
          WHERE m.chat_id = ? AND m.is_deleted = 0 AND m.content LIKE ?
          ORDER BY m.created_at DESC LIMIT ?
        `).all(req.params.chatId, `%${search}%`, parseInt(limit));
      } else if (before) {
        messages = db.prepare(`
          SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar,
                 rm.content as reply_content, rm.message_type as reply_type,
                 ru.display_name as reply_sender_name
          FROM messages m JOIN users u ON m.sender_id = u.id
          LEFT JOIN messages rm ON m.reply_to_id = rm.id
          LEFT JOIN users ru ON rm.sender_id = ru.id
          WHERE m.chat_id = ? AND m.is_deleted = 0 AND m.created_at < ?
          ORDER BY m.created_at DESC LIMIT ?
        `).all(req.params.chatId, before, parseInt(limit));
      } else {
        messages = db.prepare(`
          SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar,
                 rm.content as reply_content, rm.message_type as reply_type,
                 ru.display_name as reply_sender_name
          FROM messages m JOIN users u ON m.sender_id = u.id
          LEFT JOIN messages rm ON m.reply_to_id = rm.id
          LEFT JOIN users ru ON rm.sender_id = ru.id
          WHERE m.chat_id = ? AND m.is_deleted = 0
          ORDER BY m.created_at DESC LIMIT ?
        `).all(req.params.chatId, parseInt(limit));
      }

      // Add reactions
      messages = messages.map(msg => {
        let reactions = [];
        try {
          const rawReactions = db.prepare(`
            SELECT mr.emoji, mr.user_id, u.display_name
            FROM message_reactions mr JOIN users u ON mr.user_id = u.id WHERE mr.message_id = ?
          `).all(msg.id);

          const grouped = {};
          rawReactions.forEach(r => {
            if (!grouped[r.emoji]) grouped[r.emoji] = { emoji: r.emoji, count: 0, users: [] };
            grouped[r.emoji].count++;
            grouped[r.emoji].users.push({ user_id: r.user_id, display_name: r.display_name });
          });
          reactions = Object.values(grouped);
        } catch(e) {}

        return { ...msg, reactions };
      });

      if (!after) messages.reverse();

      res.json(messages);
    } catch (err) {
      console.error('Get messages error:', err);
      res.status(500).json({ error: 'Failed to get messages' });
    }
  });

  // Send message
  router.post('/:chatId', authMiddleware, upload.array('media', 10), (req, res) => {
    try {
      const member = db.prepare('SELECT id FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
      if (!member) return res.status(403).json({ error: 'Not a member of this chat' });

      const { content, message_type = 'text', reply_to_id, forwarded_from_id, media_url, media_duration } = req.body;

      const id = uuidv4();
      let url = media_url || '';
      let duration = parseFloat(media_duration) || 0;
      let size = 0;

      if (req.files && req.files.length > 0) {
        url = getMediaUrl(req.files[0].path);
        size = req.files[0].size;
      }

      db.prepare(`
        INSERT INTO messages (id, chat_id, sender_id, content, message_type, media_url, media_duration, media_size, reply_to_id, forwarded_from_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, req.params.chatId, req.user.id, content || '', message_type, url, duration, size, reply_to_id || null, forwarded_from_id || null);

      db.prepare("UPDATE chats SET last_message_at = datetime('now') WHERE id = ?").run(req.params.chatId);

      const message = db.prepare(`
        SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?
      `).get(id);

      res.status(201).json(message);
    } catch (err) {
      console.error('Send message error:', err);
      res.status(500).json({ error: 'Failed to send message' });
    }
  });

  // Edit message
  router.put('/:id', authMiddleware, (req, res) => {
    try {
      const { content } = req.body;
      if (!content) return res.status(400).json({ error: 'Content required' });
      const message = db.prepare('SELECT sender_id FROM messages WHERE id = ?').get(req.params.id);
      if (!message) return res.status(404).json({ error: 'Message not found' });
      if (message.sender_id !== req.user.id) return res.status(403).json({ error: 'Not your message' });
      db.prepare("UPDATE messages SET content = ?, is_edited = 1, updated_at = datetime('now') WHERE id = ?").run(content, req.params.id);
      const updated = db.prepare('SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?').get(req.params.id);
      res.json(updated);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Delete message
  router.delete('/:id', authMiddleware, (req, res) => {
    try {
      const message = db.prepare('SELECT sender_id, chat_id FROM messages WHERE id = ?').get(req.params.id);
      if (!message) return res.status(404).json({ error: 'Message not found' });
      if (message.sender_id !== req.user.id) {
        const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(message.chat_id, req.user.id);
        if (!member || member.role === 'member') return res.status(403).json({ error: 'Not authorized' });
      }
      db.prepare("UPDATE messages SET is_deleted = 1, updated_at = datetime('now') WHERE id = ?").run(req.params.id);
      res.json({ message: 'Message deleted' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Add reaction
  router.post('/:id/reactions', authMiddleware, (req, res) => {
    try {
      const { emoji } = req.body;
      if (!emoji) return res.status(400).json({ error: 'Emoji required' });
      const existing = db.prepare('SELECT id FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').get(req.params.id, req.user.id, emoji);
      if (existing) {
        db.prepare('DELETE FROM message_reactions WHERE id = ?').run(existing.id);
        res.json({ action: 'removed' });
      } else {
        db.prepare('INSERT INTO message_reactions (id, message_id, user_id, emoji) VALUES (?, ?, ?, ?)').run(uuidv4(), req.params.id, req.user.id, emoji);
        res.json({ action: 'added' });
      }
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Forward message
  router.post('/:id/forward', authMiddleware, (req, res) => {
    try {
      const { chat_ids } = req.body;
      if (!chat_ids?.length) return res.status(400).json({ error: 'Chat IDs required' });
      const original = db.prepare('SELECT * FROM messages WHERE id = ? AND is_deleted = 0').get(req.params.id);
      if (!original) return res.status(404).json({ error: 'Message not found' });

      const forwarded = [];
      for (const chatId of chat_ids) {
        const member = db.prepare('SELECT id FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chatId, req.user.id);
        if (!member) continue;
        const id = uuidv4();
        db.prepare(`INSERT INTO messages (id, chat_id, sender_id, content, message_type, media_url, media_duration, media_size, forwarded_from_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(id, chatId, req.user.id, original.content, original.message_type, original.media_url, original.media_duration, original.media_size, original.id);
        db.prepare("UPDATE chats SET last_message_at = datetime('now') WHERE id = ?").run(chatId);
        const msg = db.prepare('SELECT m.*, u.display_name as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?').get(id);
        forwarded.push(msg);
      }
      res.json(forwarded);
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Mark as read
  router.post('/:chatId/read', authMiddleware, (req, res) => {
    try {
      const { message_ids } = req.body;
      if (!message_ids?.length) return res.status(400).json({ error: 'Message IDs required' });
      const insert = db.prepare('INSERT OR IGNORE INTO message_reads (id, message_id, user_id) VALUES (?, ?, ?)');
      for (const mid of message_ids) insert.run(uuidv4(), mid, req.user.id);
      res.json({ message: 'Messages marked as read' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
