const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'talk2me.db');
const UPLOADS_DIR = path.join(__dirname, '..', 'data', 'uploads');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let dbInstance = null;

// Compatibility wrapper to provide better-sqlite3-like API over sql.js
class PreparedStatement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
  }

  run(...params) {
    const flatParams = Array.isArray(params[0]) ? params[0] : params;
    try {
      this.db.run(this.sql, flatParams);
      return {
        changes: this.db.getRowsModified(),
        lastInsertROWID: null,
      };
    } catch (err) {
      console.error('SQL run error:', err.message, this.sql, flatParams);
      throw err;
    }
  }

  get(...params) {
    const flatParams = Array.isArray(params[0]) ? params[0] : params;
    try {
      const stmt = this.db.prepare(this.sql);
      if (flatParams.length > 0) stmt.bind(flatParams);
      let result = null;
      if (stmt.step()) {
        result = stmt.getAsObject();
      }
      stmt.free();
      return result;
    } catch (err) {
      console.error('SQL get error:', err.message, this.sql, flatParams);
      throw err;
    }
  }

  all(...params) {
    const flatParams = Array.isArray(params[0]) ? params[0] : params;
    try {
      const stmt = this.db.prepare(this.sql);
      if (flatParams.length > 0) stmt.bind(flatParams);
      const results = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      return results;
    } catch (err) {
      console.error('SQL all error:', err.message, this.sql, flatParams);
      throw err;
    }
  }
}

class DatabaseWrapper {
  constructor(rawDb) {
    this.rawDb = rawDb;
  }

  prepare(sql) {
    return new PreparedStatement(this.rawDb, sql);
  }

  exec(sql) {
    try {
      this.rawDb.exec(sql);
    } catch (err) {
      console.error('SQL exec error:', err.message);
      throw err;
    }
  }

  pragma(pragmaStr) {
    try {
      this.rawDb.exec(`PRAGMA ${pragmaStr}`);
    } catch (err) {
      // Ignore pragma errors for compatibility
    }
  }

  transaction(fn) {
    return (...args) => {
      this.rawDb.exec('BEGIN TRANSACTION');
      try {
        const result = fn(...args);
        this.rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        this.rawDb.exec('ROLLBACK');
        throw err;
      }
    };
  }

  close() {
    // Save to file before closing
    this.save();
    this.rawDb.close();
  }

  save() {
    const data = this.rawDb.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

async function initializeDatabase() {
  const SQL = await initSqlJs();

  let rawDb;
  // Try to load existing database
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    rawDb = new SQL.Database(fileBuffer);
  } else {
    rawDb = new SQL.Database();
  }

  const db = new DatabaseWrapper(rawDb);

  // Enable WAL mode and foreign keys
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      is_online INTEGER DEFAULT 0,
      last_seen TEXT DEFAULT (datetime('now')),
      is_admin INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      contact_user_id TEXT NOT NULL,
      nickname TEXT DEFAULT '',
      is_blocked INTEGER DEFAULT 0,
      is_favorite INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (contact_user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, contact_user_id)
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('direct', 'group')),
      name TEXT DEFAULT '',
      description TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_by TEXT,
      is_deleted INTEGER DEFAULT 0,
      last_message_at TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS chat_members (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT DEFAULT 'member' CHECK(role IN ('member', 'admin', 'owner')),
      is_muted INTEGER DEFAULT 0,
      is_pinned INTEGER DEFAULT 0,
      is_archived INTEGER DEFAULT 0,
      last_read_message_id TEXT,
      joined_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(chat_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      content TEXT DEFAULT '',
      message_type TEXT DEFAULT 'text' CHECK(message_type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'sticker', 'system', 'voice_note')),
      media_url TEXT DEFAULT '',
      media_thumbnail TEXT DEFAULT '',
      media_duration REAL DEFAULT 0,
      media_size INTEGER DEFAULT 0,
      reply_to_id TEXT,
      forwarded_from_id TEXT,
      is_edited INTEGER DEFAULT 0,
      is_deleted INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS message_reads (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      read_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(message_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS message_reactions (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(message_id, user_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS statuses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      status_type TEXT DEFAULT 'text' CHECK(status_type IN ('text', 'image', 'video')),
      content TEXT DEFAULT '',
      media_url TEXT DEFAULT '',
      background_color TEXT DEFAULT '#25D366',
      text_color TEXT DEFAULT '#ffffff',
      font_style TEXT DEFAULT 'normal',
      expires_at TEXT NOT NULL,
      is_deleted INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS status_views (
      id TEXT PRIMARY KEY,
      status_id TEXT NOT NULL,
      viewer_id TEXT NOT NULL,
      viewed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (status_id) REFERENCES statuses(id) ON DELETE CASCADE,
      FOREIGN KEY (viewer_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(status_id, viewer_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT DEFAULT '',
      data TEXT DEFAULT '{}',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      setting_key TEXT NOT NULL,
      setting_value TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, setting_key)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL,
      reported_user_id TEXT,
      reported_message_id TEXT,
      reported_chat_id TEXT,
      reason TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
      reviewed_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      resolved_at TEXT,
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
    CREATE INDEX IF NOT EXISTS idx_chat_members_user ON chat_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_chat_members_chat ON chat_members(chat_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_user ON contacts(user_id);
    CREATE INDEX IF NOT EXISTS idx_statuses_user ON statuses(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_message_reads_message ON message_reads(message_id);
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON message_reactions(message_id);
  `);

  // Save after schema creation
  db.save();

  return db;
}

function createDefaultSettings(userId, db) {
  const defaults = {
    'theme': 'dark',
    'notifications_enabled': 'true',
    'notification_sound': 'true',
    'notification_message': 'true',
    'notification_group': 'true',
    'notification_reaction': 'true',
    'notification_mention': 'true',
    'notification_status': 'true',
    'privacy_last_seen': 'everyone',
    'privacy_profile_photo': 'everyone',
    'privacy_about': 'everyone',
    'privacy_read_receipts': 'true',
    'privacy_typing_indicators': 'true',
    'privacy_groups': 'everyone',
    'security_two_factor': 'false',
    'appearance_theme': 'dark',
    'appearance_font_size': '16',
    'appearance_chat_wallpaper': '',
    'storage_auto_download_photos': 'true',
    'storage_auto_download_videos': 'false',
    'storage_auto_download_documents': 'false',
  };

  const insert = db.prepare(
    'INSERT OR IGNORE INTO user_settings (id, user_id, setting_key, setting_value) VALUES (?, ?, ?, ?)'
  );

  const runInTransaction = db.transaction((settings) => {
    for (const [key, value] of Object.entries(settings)) {
      insert.run(`${userId}_${key}`, userId, key, value);
    }
  });

  runInTransaction(defaults);
}

function seedAdmin(db) {
  const bcrypt = require('bcryptjs');
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existing) {
    const { v4: uuidv4 } = require('uuid');
    const id = uuidv4();
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(
      'INSERT INTO users (id, username, email, password_hash, display_name, is_admin) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, 'admin', 'admin@talk2me.app', hash, 'Admin', 1);
    createDefaultSettings(id, db);
    db.save();
    console.log('Admin user seeded: admin / admin123');
  }
}

module.exports = { initializeDatabase, createDefaultSettings, UPLOADS_DIR, seedAdmin };
