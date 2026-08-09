export const User = {
  id: '', username: '', email: '', phone: '', display_name: '',
  bio: '', avatar_url: '', is_online: false, is_admin: false,
  last_seen: '', created_at: '',
};

export const Chat = {
  id: '', type: 'direct', name: '', description: '', avatar_url: '',
  created_by: '', last_message_at: '', created_at: '',
  role: 'member', is_muted: false, is_pinned: false, is_archived: false,
  last_message: null, members: [], other_user: null, unread_count: 0,
};

export const Message = {
  id: '', chat_id: '', sender_id: '', content: '', message_type: 'text',
  media_url: '', media_thumbnail: '', media_duration: 0, media_size: 0,
  reply_to_id: '', forwarded_from_id: '', is_edited: false, is_deleted: false,
  sender_name: '', sender_avatar: '', reactions: [],
  reply_content: '', reply_type: '', reply_sender_name: '',
  created_at: '', updated_at: '',
};

export const Status = {
  id: '', user_id: '', status_type: 'text', content: '', media_url: '',
  background_color: '#25D366', text_color: '#ffffff', font_style: 'normal',
  expires_at: '', created_at: '', viewers: [], viewed_by_me: false,
};

export const Contact = {
  contact_id: '', nickname: '', is_blocked: false, is_favorite: false,
  id: '', username: '', display_name: '', bio: '', avatar_url: '',
  is_online: false, last_seen: '',
};

export const Notification = {
  id: '', user_id: '', type: '', title: '', body: '', data: {},
  is_read: false, created_at: '',
};

export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  VOICE_NOTE: 'voice_note',
  DOCUMENT: 'document',
  GIF: 'gif',
  STICKER: 'sticker',
  SYSTEM: 'system',
};

export const CHAT_TYPES = {
  DIRECT: 'direct',
  GROUP: 'group',
};

export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🎉', '🔥', '💯', '😍', '🤔', '👎'];

export const STATUS_COLORS = [
  '#25D366', '#128C7E', '#075E54', '#34B7F1', '#00A884',
  '#5B61B9', '#D4477E', '#E8A43A', '#3B82F6', '#8B5CF6',
  '#EF4444', '#F59E0B', '#10B981', '#6366F1', '#EC4899',
];

export const STATUS_FONTS = ['normal', 'serif', 'monospace', 'cursive'];
