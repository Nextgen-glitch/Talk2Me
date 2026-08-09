import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import updateLocale from 'dayjs/plugin/updateLocale';

dayjs.extend(relativeTime);
dayjs.extend(updateLocale);

export function formatTime(date) {
  if (!date) return '';
  const d = dayjs(date);
  const now = dayjs();
  
  if (d.isSame(now, 'day')) return d.format('HH:mm');
  if (d.isSame(now.subtract(1, 'day'), 'day')) return 'Yesterday';
  if (d.isSame(now, 'week')) return d.format('ddd');
  if (d.isSame(now, 'year')) return d.format('D MMM');
  return d.format('D/MM/YY');
}

export function formatMessageTime(date) {
  if (!date) return '';
  return dayjs(date).format('HH:mm');
}

export function formatFullDate(date) {
  if (!date) return '';
  return dayjs(date).format('DD/MM/YYYY HH:mm');
}

export function formatRelative(date) {
  if (!date) return '';
  return dayjs(date).fromNow();
}

export function formatLastSeen(date) {
  if (!date) return 'unknown';
  const d = dayjs(date);
  const now = dayjs();
  const diff = now.diff(d, 'minute');
  
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff} min ago`;
  if (d.isSame(now, 'day')) return `today at ${d.format('HH:mm')}`;
  if (d.isSame(now.subtract(1, 'day'), 'day')) return `yesterday at ${d.format('HH:mm')}`;
  return d.format('DD/MM/YYYY HH:mm');
}

export function formatChatPreview(message) {
  if (!message) return '';
  if (message.is_deleted) return '🗑️ Message deleted';
  
  const type = message.message_type;
  const content = message.content;
  
  switch (type) {
    case 'image': return '📷 Photo';
    case 'video': return '🎬 Video';
    case 'audio': return '🎵 Audio';
    case 'voice_note': return '🎤 Voice note';
    case 'document': return '📄 Document';
    case 'gif': return '🎞️ GIF';
    case 'sticker': return '🏷️ Sticker';
    case 'system': return content;
    default: return content.length > 50 ? content.substring(0, 50) + '...' : content;
  }
}

export function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function getAvatarColor(name) {
  if (!name) return '#25D366';
  const colors = [
    '#25D366', '#128C7E', '#075E54', '#34B7F1', '#00A884',
    '#5B61B9', '#D4477E', '#E8A43A', '#3B82F6', '#8B5CF6',
    '#EF4444', '#F59E0B', '#10B981', '#6366F1', '#EC4899',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatDuration(seconds) {
  if (!seconds || seconds === 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function truncate(str, len = 50) {
  if (!str) return '';
  return str.length > len ? str.substring(0, len) + '...' : str;
}

export function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function generateId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
