const { v4: uuidv4 } = require('uuid');
const { verifyToken } = require('../utils/jwt');

const onlineUsers = new Map();
const typingUsers = new Map();

function setupSocket(io, db, config = {}) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    const decoded = verifyToken(token);
    if (!decoded) return next(new Error('Invalid token'));
    socket.user = decoded;
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    console.log(`User connected: ${userId} (${socket.id})`);

    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);

    try {
      db.prepare("UPDATE users SET is_online = 1, last_seen = datetime('now') WHERE id = ?").run(userId);
    } catch(e) {}
    io.emit('user:online', { user_id: userId });

    try {
      const chats = db.prepare('SELECT chat_id FROM chat_members WHERE user_id = ?').all(userId);
      chats.forEach(chat => socket.join(`chat:${chat.chat_id}`));
    } catch(e) {}

    socket.emit('online:users', Array.from(onlineUsers.keys()));

    socket.on('chat:join', (chatId) => socket.join(`chat:${chatId}`));
    socket.on('chat:leave', (chatId) => socket.leave(`chat:${chatId}`));

    // Send message
    socket.on('message:send', (data) => {
      try {
        const { chat_id, content, message_type = 'text', media_url, media_duration, media_size, reply_to_id, forwarded_from_id } = data;

        const member = db.prepare('SELECT id FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat_id, userId);
        if (!member) return;

        const id = uuidv4();
        db.prepare(`INSERT INTO messages (id, chat_id, sender_id, content, message_type, media_url, media_duration, media_size, reply_to_id, forwarded_from_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(id, chat_id, userId, content || '', message_type, media_url || '', media_duration || 0, media_size || 0, reply_to_id || null, forwarded_from_id || null);

        db.prepare("UPDATE chats SET last_message_at = datetime('now') WHERE id = ?").run(chat_id);

        const message = db.prepare(`SELECT m.*, u.display_name as sender_name, u.avatar_url as sender_avatar FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?`).get(id);

        // Clear typing
        if (typingUsers.has(chat_id)) {
          typingUsers.get(chat_id).delete(userId);
          if (typingUsers.get(chat_id).size === 0) typingUsers.delete(chat_id);
        }
        io.to(`chat:${chat_id}`).emit('typing:stop', { chat_id, user_id: userId });
        io.to(`chat:${chat_id}`).emit('message:new', message);
        socket.emit('message:delivered', { message_id: id, chat_id });

        // Notifications
        try {
          const members = db.prepare('SELECT user_id, is_muted FROM chat_members WHERE chat_id = ? AND user_id != ?').all(chat_id, userId);
          const senderName = message.sender_name;
          const chat = db.prepare('SELECT type, name FROM chats WHERE id = ?').get(chat_id);
          members.forEach(m => {
            if (!m.is_muted) {
              try {
                const chatName = chat?.type === 'group' ? chat.name : senderName;
                const notifBody = chat?.type === 'group' ? `${senderName}: ${content}` : content;
                db.prepare('INSERT INTO notifications (id, user_id, type, title, body) VALUES (?, ?, ?, ?, ?)')
                  .run(uuidv4(), m.user_id, 'message', `New message from ${chatName}`, notifBody || '');
              } catch(e) {}
            }
          });
        } catch(e) {}
      } catch (err) { console.error('Message send error:', err); }
    });

    socket.on('message:edit', (data) => {
      try {
        const { message_id, content, chat_id } = data;
        const message = db.prepare('SELECT sender_id FROM messages WHERE id = ?').get(message_id);
        if (!message || message.sender_id !== userId) return;
        db.prepare("UPDATE messages SET content = ?, is_edited = 1, updated_at = datetime('now') WHERE id = ?").run(content, message_id);
        io.to(`chat:${chat_id}`).emit('message:edited', { message_id, content, chat_id, is_edited: true });
      } catch (err) {}
    });

    socket.on('message:delete', (data) => {
      try {
        const { message_id, chat_id } = data;
        const message = db.prepare('SELECT sender_id FROM messages WHERE id = ?').get(message_id);
        if (!message || message.sender_id !== userId) return;
        db.prepare("UPDATE messages SET is_deleted = 1, updated_at = datetime('now') WHERE id = ?").run(message_id);
        io.to(`chat:${chat_id}`).emit('message:deleted', { message_id, chat_id });
      } catch (err) {}
    });

    socket.on('message:reaction', (data) => {
      try {
        const { message_id, emoji, chat_id } = data;
        const existing = db.prepare('SELECT id FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').get(message_id, userId, emoji);
        if (existing) {
          db.prepare('DELETE FROM message_reactions WHERE id = ?').run(existing.id);
          io.to(`chat:${chat_id}`).emit('message:reaction:removed', { message_id, emoji, user_id: userId, chat_id });
        } else {
          db.prepare('INSERT INTO message_reactions (id, message_id, user_id, emoji) VALUES (?, ?, ?, ?)').run(uuidv4(), message_id, userId, emoji);
          io.to(`chat:${chat_id}`).emit('message:reaction:added', { message_id, emoji, user_id: userId, chat_id });
        }
      } catch (err) {}
    });

    socket.on('message:read', (data) => {
      try {
        const { message_ids, chat_id } = data;
        if (!message_ids?.length) return;
        const insert = db.prepare('INSERT OR IGNORE INTO message_reads (id, message_id, user_id) VALUES (?, ?, ?)');
        for (const mid of message_ids) insert.run(uuidv4(), mid, userId);
        db.prepare('UPDATE chat_members SET last_read_message_id = ? WHERE chat_id = ? AND user_id = ?').run(message_ids[message_ids.length - 1], chat_id, userId);
        io.to(`chat:${chat_id}`).emit('message:read', { message_ids, user_id: userId, chat_id });
      } catch (err) {}
    });

    socket.on('typing:start', (data) => {
      const { chat_id } = data;
      if (!typingUsers.has(chat_id)) typingUsers.set(chat_id, new Map());
      typingUsers.get(chat_id).set(userId, Date.now());
      socket.to(`chat:${chat_id}`).emit('typing:start', { chat_id, user_id: userId });
      setTimeout(() => {
        if (typingUsers.has(chat_id) && typingUsers.get(chat_id).has(userId)) {
          if (Date.now() - typingUsers.get(chat_id).get(userId) >= 4500) {
            typingUsers.get(chat_id).delete(userId);
            io.to(`chat:${chat_id}`).emit('typing:stop', { chat_id, user_id: userId });
          }
        }
      }, 5000);
    });

    socket.on('typing:stop', (data) => {
      const { chat_id } = data;
      if (typingUsers.has(chat_id)) typingUsers.get(chat_id).delete(userId);
      socket.to(`chat:${chat_id}`).emit('typing:stop', { chat_id, user_id: userId });
    });

    socket.on('status:view', (data) => {
      try {
        const { status_id } = data;
        db.prepare('INSERT OR IGNORE INTO status_views (id, status_id, viewer_id) VALUES (?, ?, ?)').run(uuidv4(), status_id, userId);
        const status = db.prepare('SELECT user_id FROM statuses WHERE id = ?').get(status_id);
        if (status) io.emit('status:viewed', { status_id, viewer_id: userId });
      } catch (err) {}
    });

    socket.on('chat:created', (data) => {
      const { chat_id, member_ids } = data;
      member_ids?.forEach(mid => io.emit('chat:new', { chat_id }));
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId} (${socket.id})`);
      if (onlineUsers.has(userId)) {
        onlineUsers.get(userId).delete(socket.id);
        if (onlineUsers.get(userId).size === 0) {
          onlineUsers.delete(userId);
          try { db.prepare("UPDATE users SET is_online = 0, last_seen = datetime('now') WHERE id = ?").run(userId); } catch(e) {}
          io.emit('user:offline', { user_id: userId });
        }
      }
      for (const [chatId, typers] of typingUsers.entries()) {
        if (typers.has(userId)) {
          typers.delete(userId);
          io.to(`chat:${chatId}`).emit('typing:stop', { chat_id: chatId, user_id: userId });
        }
      }
    });
  });
}

module.exports = { setupSocket, onlineUsers, typingUsers };
