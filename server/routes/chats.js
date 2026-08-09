const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

module.exports = function(db, config = {}) {
  const router = express.Router();

  // Get all chats for current user
  router.get('/', authMiddleware, (req, res) => {
    try {
      const chats = db.prepare(`
        SELECT c.id, c.type, c.name, c.description, c.avatar_url, c.created_by,
               c.last_message_at, c.created_at,
               cm.role, cm.is_muted, cm.is_pinned, cm.is_archived, cm.last_read_message_id
        FROM chats c JOIN chat_members cm ON c.id = cm.chat_id
        WHERE cm.user_id = ? AND c.is_deleted = 0
        ORDER BY cm.is_pinned DESC, c.last_message_at DESC
      `).all(req.user.id);

      const enriched = chats.map(chat => {
        let lastMessage = null;
        try {
          lastMessage = db.prepare(`
            SELECT m.id, m.content, m.message_type, m.sender_id, m.created_at, m.is_deleted,
                   u.display_name as sender_name, u.avatar_url as sender_avatar
            FROM messages m JOIN users u ON m.sender_id = u.id
            WHERE m.chat_id = ? AND m.is_deleted = 0 ORDER BY m.created_at DESC LIMIT 1
          `).get(chat.id);
        } catch(e) {}

        let members = [];
        try {
          members = db.prepare(`
            SELECT u.id, u.username, u.display_name, u.avatar_url, u.is_online, u.last_seen, cm.role
            FROM chat_members cm JOIN users u ON cm.user_id = u.id WHERE cm.chat_id = ?
          `).all(chat.id);
        } catch(e) {}

        let otherUser = null;
        if (chat.type === 'direct') {
          try {
            otherUser = db.prepare(`
              SELECT u.id, u.username, u.display_name, u.avatar_url, u.is_online, u.last_seen, u.bio
              FROM chat_members cm JOIN users u ON cm.user_id = u.id
              WHERE cm.chat_id = ? AND cm.user_id != ?
            `).get(chat.id, req.user.id);
          } catch(e) {}
        }

        let unreadCount = 0;
        try {
          const result = db.prepare(`
            SELECT COUNT(*) as count FROM messages
            WHERE chat_id = ? AND is_deleted = 0 AND sender_id != ?
            AND id NOT IN (SELECT message_id FROM message_reads WHERE user_id = ?)
          `).get(chat.id, req.user.id, req.user.id);
          unreadCount = result?.count || 0;
        } catch(e) {}

        return { ...chat, last_message: lastMessage, members, other_user: otherUser, unread_count: unreadCount };
      });

      res.json(enriched);
    } catch (err) {
      console.error('Get chats error:', err);
      res.status(500).json({ error: 'Failed to get chats' });
    }
  });

  // Create direct chat
  router.post('/direct', authMiddleware, (req, res) => {
    try {
      const { user_id } = req.body;
      if (!user_id) return res.status(400).json({ error: 'User ID required' });
      if (user_id === req.user.id) return res.status(400).json({ error: 'Cannot chat with yourself' });

      const blocked = db.prepare('SELECT id FROM contacts WHERE user_id = ? AND contact_user_id = ? AND is_blocked = 1').get(user_id, req.user.id);
      if (blocked) return res.status(403).json({ error: 'Cannot message this user' });

      const existing = db.prepare(`
        SELECT c.id FROM chats c
        JOIN chat_members cm1 ON c.id = cm1.chat_id AND cm1.user_id = ?
        JOIN chat_members cm2 ON c.id = cm2.chat_id AND cm2.user_id = ?
        WHERE c.type = 'direct' AND c.is_deleted = 0
      `).get(req.user.id, user_id);

      if (existing) return res.json({ chat_id: existing.id, existing: true });

      const chatId = uuidv4();
      const runInTransaction = db.transaction(() => {
        db.prepare('INSERT INTO chats (id, type, created_by) VALUES (?, ?, ?)').run(chatId, 'direct', req.user.id);
        db.prepare('INSERT INTO chat_members (id, chat_id, user_id, role) VALUES (?, ?, ?, ?)').run(uuidv4(), chatId, req.user.id, 'owner');
        db.prepare('INSERT INTO chat_members (id, chat_id, user_id, role) VALUES (?, ?, ?, ?)').run(uuidv4(), chatId, user_id, 'member');
      });
      runInTransaction();

      res.status(201).json({ chat_id: chatId, existing: false });
    } catch (err) {
      console.error('Create direct chat error:', err);
      res.status(500).json({ error: 'Failed to create chat' });
    }
  });

  // Create group chat
  router.post('/group', authMiddleware, (req, res) => {
    try {
      const { name, description, member_ids, avatar_url } = req.body;
      if (!name) return res.status(400).json({ error: 'Group name required' });
      if (!member_ids || member_ids.length === 0) return res.status(400).json({ error: 'At least one member required' });

      const chatId = uuidv4();
      const runInTransaction = db.transaction(() => {
        db.prepare('INSERT INTO chats (id, type, name, description, avatar_url, created_by) VALUES (?, ?, ?, ?, ?, ?)')
          .run(chatId, 'group', name, description || '', avatar_url || '', req.user.id);
        db.prepare('INSERT INTO chat_members (id, chat_id, user_id, role) VALUES (?, ?, ?, ?)').run(uuidv4(), chatId, req.user.id, 'owner');
        for (const memberId of member_ids) {
          if (memberId !== req.user.id) {
            db.prepare('INSERT OR IGNORE INTO chat_members (id, chat_id, user_id, role) VALUES (?, ?, ?, ?)').run(uuidv4(), chatId, memberId, 'member');
          }
        }
      });
      runInTransaction();

      res.status(201).json({ chat_id: chatId });
    } catch (err) {
      console.error('Create group error:', err);
      res.status(500).json({ error: 'Failed to create group' });
    }
  });

  // Get single chat
  router.get('/:id', authMiddleware, (req, res) => {
    try {
      const chat = db.prepare(`
        SELECT c.* FROM chats c JOIN chat_members cm ON c.id = cm.chat_id
        WHERE c.id = ? AND cm.user_id = ? AND c.is_deleted = 0
      `).get(req.params.id, req.user.id);

      if (!chat) return res.status(404).json({ error: 'Chat not found' });

      const members = db.prepare(`
        SELECT u.id, u.username, u.display_name, u.avatar_url, u.is_online, u.last_seen, cm.role, cm.joined_at
        FROM chat_members cm JOIN users u ON cm.user_id = u.id WHERE cm.chat_id = ?
      `).all(chat.id);

      let otherUser = null;
      if (chat.type === 'direct') {
        otherUser = db.prepare(`
          SELECT u.id, u.username, u.display_name, u.avatar_url, u.is_online, u.last_seen, u.bio
          FROM chat_members cm JOIN users u ON cm.user_id = u.id
          WHERE cm.chat_id = ? AND cm.user_id != ?
        `).get(chat.id, req.user.id);
      }

      res.json({ ...chat, members, other_user: otherUser });
    } catch (err) {
      res.status(500).json({ error: 'Failed to get chat' });
    }
  });

  // Update group
  router.put('/:id', authMiddleware, (req, res) => {
    try {
      const { name, description, avatar_url } = req.body;
      const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.id, req.user.id);
      if (!member || member.role === 'member') return res.status(403).json({ error: 'Admin access required' });

      const updates = [];
      const values = [];
      if (name) { updates.push('name = ?'); values.push(name); }
      if (description !== undefined) { updates.push('description = ?'); values.push(description); }
      if (avatar_url !== undefined) { updates.push('avatar_url = ?'); values.push(avatar_url); }
      if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

      updates.push("updated_at = datetime('now')");
      values.push(req.params.id);
      db.prepare(`UPDATE chats SET ${updates.join(', ')} WHERE id = ?`).run(...values);
      res.json({ message: 'Group updated' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update group' });
    }
  });

  // Pin/unpin chat
  router.put('/:id/pin', authMiddleware, (req, res) => {
    try {
      const { pin } = req.body;
      db.prepare('UPDATE chat_members SET is_pinned = ? WHERE chat_id = ? AND user_id = ?').run(pin ? 1 : 0, req.params.id, req.user.id);
      res.json({ message: pin ? 'Chat pinned' : 'Chat unpinned' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Mute/unmute chat
  router.put('/:id/mute', authMiddleware, (req, res) => {
    try {
      const { mute } = req.body;
      db.prepare('UPDATE chat_members SET is_muted = ? WHERE chat_id = ? AND user_id = ?').run(mute ? 1 : 0, req.params.id, req.user.id);
      res.json({ message: mute ? 'Chat muted' : 'Chat unmuted' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Archive/unarchive chat
  router.put('/:id/archive', authMiddleware, (req, res) => {
    try {
      const { archive } = req.body;
      db.prepare('UPDATE chat_members SET is_archived = ? WHERE chat_id = ? AND user_id = ?').run(archive ? 1 : 0, req.params.id, req.user.id);
      res.json({ message: archive ? 'Chat archived' : 'Chat unarchived' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Delete/leave chat
  router.delete('/:id', authMiddleware, (req, res) => {
    try {
      const chat = db.prepare('SELECT type FROM chats WHERE id = ?').get(req.params.id);
      if (!chat) return res.status(404).json({ error: 'Chat not found' });

      if (chat.type === 'direct') {
        db.prepare('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?').run(req.params.id, req.user.id);
      } else {
        const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.id, req.user.id);
        if (member?.role === 'owner') {
          const nextAdmin = db.prepare("SELECT user_id FROM chat_members WHERE chat_id = ? AND user_id != ? AND role = 'admin' LIMIT 1").get(req.params.id, req.user.id);
          if (nextAdmin) {
            db.prepare("UPDATE chat_members SET role = 'owner' WHERE chat_id = ? AND user_id = ?").run(req.params.id, nextAdmin.user_id);
          } else {
            const nextMember = db.prepare("SELECT user_id FROM chat_members WHERE chat_id = ? AND user_id != ? LIMIT 1").get(req.params.id, req.user.id);
            if (nextMember) db.prepare("UPDATE chat_members SET role = 'owner' WHERE chat_id = ? AND user_id = ?").run(req.params.id, nextMember.user_id);
          }
        }
        db.prepare('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?').run(req.params.id, req.user.id);
      }
      res.json({ message: 'Left chat' });
    } catch (err) { res.status(500).json({ error: 'Failed to leave chat' }); }
  });

  // Group member management
  router.post('/:id/members', authMiddleware, (req, res) => {
    try {
      const { user_ids } = req.body;
      if (!user_ids?.length) return res.status(400).json({ error: 'User IDs required' });
      const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.id, req.user.id);
      if (!member || member.role === 'member') return res.status(403).json({ error: 'Admin access required' });
      const insert = db.prepare('INSERT OR IGNORE INTO chat_members (id, chat_id, user_id, role) VALUES (?, ?, ?, ?)');
      for (const uid of user_ids) insert.run(uuidv4(), req.params.id, uid, 'member');
      res.json({ message: 'Members added' });
    } catch (err) { res.status(500).json({ error: 'Failed to add members' }); }
  });

  router.delete('/:id/members/:userId', authMiddleware, (req, res) => {
    try {
      const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.id, req.user.id);
      if (!member || member.role === 'member') return res.status(403).json({ error: 'Admin access required' });
      db.prepare('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?').run(req.params.id, req.params.userId);
      res.json({ message: 'Member removed' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  router.put('/:id/members/:userId/role', authMiddleware, (req, res) => {
    try {
      const { role } = req.body;
      if (!['admin', 'member'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
      const member = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.id, req.user.id);
      if (!member || member.role !== 'owner') return res.status(403).json({ error: 'Owner access required' });
      db.prepare('UPDATE chat_members SET role = ? WHERE chat_id = ? AND user_id = ?').run(role, req.params.id, req.params.userId);
      res.json({ message: 'Role updated' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  // Mark as read
  router.put('/:id/read', authMiddleware, (req, res) => {
    try {
      const { message_id } = req.body;
      db.prepare('UPDATE chat_members SET last_read_message_id = ? WHERE chat_id = ? AND user_id = ?').run(message_id, req.params.id, req.user.id);
      res.json({ message: 'Marked as read' });
    } catch (err) { res.status(500).json({ error: 'Failed' }); }
  });

  return router;
};
