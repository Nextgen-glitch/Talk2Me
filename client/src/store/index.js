import { create } from 'zustand';
import { io } from 'socket.io-client';
import { api } from '../lib/api';

const useStore = create((set, get) => ({
  // Auth state
  user: null,
  isAuthenticated: false,
  authLoading: true,

  // Theme
  theme: localStorage.getItem('talk2me_theme') || 'dark',

  // Chats
  chats: [],
  activeChat: null,
  activeChatDetails: null,
  chatsLoading: false,

  // Messages
  messages: [],
  messagesLoading: false,
  hasMoreMessages: true,

  // Contacts
  contacts: [],

  // Status
  statusFeed: [],
  myStatuses: [],

  // Notifications
  notifications: [],
  unreadNotificationCount: 0,

  // Online users
  onlineUsers: new Set(),

  // Typing indicators: chatId -> Set of userIds
  typingUsers: {},

  // Search
  searchResults: [],
  searchQuery: '',
  isSearching: false,

  // UI state
  showEmojiPicker: false,
  showAttachmentMenu: false,
  replyTo: null,
  editingMessage: null,
  showForwardModal: null,
  showProfilePanel: false,
  showSettings: false,
  showNewChat: false,
  showGroupCreate: false,
  showStatusViewer: null,
  showStatusCreate: false,
  showContactInfo: null,
  chatSearchQuery: '',
  showArchivedChats: false,

  // Socket
  socket: null,

  // ======== AUTH ACTIONS ========

  initialize: async () => {
    const token = localStorage.getItem('talk2me_token');
    if (!token) {
      set({ authLoading: false, isAuthenticated: false });
      return;
    }

    try {
      const user = await api.getMe();
      set({ user, isAuthenticated: true, authLoading: false });
      get().connectSocket();
      get().loadChats();
      get().loadContacts();
      get().loadSettings();
    } catch (err) {
      set({ authLoading: false, isAuthenticated: false });
      api.setToken(null);
    }
  },

  login: async (email, password) => {
    const { token, user } = await api.login({ email, password });
    api.setToken(token);
    set({ user, isAuthenticated: true });
    get().connectSocket();
    get().loadChats();
    get().loadContacts();
    get().loadSettings();
  },

  register: async (data) => {
    const { token, user } = await api.register(data);
    api.setToken(token);
    set({ user, isAuthenticated: true });
    get().connectSocket();
    get().loadSettings();
  },

  logout: async () => {
    try { await api.logout(); } catch (e) {}
    const socket = get().socket;
    if (socket) socket.disconnect();
    api.setToken(null);
    set({ user: null, isAuthenticated: false, socket: null, chats: [], messages: [], contacts: [], activeChat: null });
  },

  updateProfile: async (data) => {
    const user = await api.updateProfile(data);
    set({ user });
  },

  // ======== THEME ========

  setTheme: (theme) => {
    localStorage.setItem('talk2me_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
    // Also update on server
    api.updateSettings({ theme }).catch(() => {});
  },

  // ======== SOCKET ========

  connectSocket: () => {
    const token = api.token;
    if (!token) return;

    const socket = io(window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('Socket connected');
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    socket.on('message:new', (message) => {
      const { activeChat, messages } = get();
      if (message.chat_id === activeChat) {
        set({ messages: [...messages, message] });
        // Mark as read
        socket.emit('message:read', { message_ids: [message.id], chat_id: message.chat_id });
      }
      // Update chat list
      get().loadChats();
    });

    socket.on('message:edited', (data) => {
      const { messages } = get();
      set({
        messages: messages.map(m =>
          m.id === data.message_id ? { ...m, content: data.content, is_edited: data.is_edited } : m
        ),
      });
    });

    socket.on('message:deleted', (data) => {
      const { messages } = get();
      set({
        messages: messages.map(m =>
          m.id === data.message_id ? { ...m, is_deleted: true } : m
        ),
      });
    });

    socket.on('message:read', (data) => {
      // Refresh messages for read receipts
      const { activeChat } = get();
      if (data.chat_id === activeChat) {
        get().loadMessages(activeChat, false);
      }
    });

    socket.on('message:delivered', (data) => {
      const { messages } = get();
      set({
        messages: messages.map(m =>
          m.id === data.message_id ? { ...m, delivered: true } : m
        ),
      });
    });

    socket.on('message:reaction:added', (data) => {
      const { messages } = get();
      set({
        messages: messages.map(m => {
          if (m.id !== data.message_id) return m;
          const reactions = [...(m.reactions || [])];
          const existing = reactions.find(r => r.emoji === data.emoji);
          if (existing) {
            existing.count++;
            existing.users.push({ user_id: data.user_id });
          } else {
            reactions.push({ emoji: data.emoji, count: 1, users: [{ user_id: data.user_id }] });
          }
          return { ...m, reactions };
        }),
      });
    });

    socket.on('message:reaction:removed', (data) => {
      const { messages } = get();
      set({
        messages: messages.map(m => {
          if (m.id !== data.message_id) return m;
          const reactions = (m.reactions || []).map(r => {
            if (r.emoji === data.emoji) {
              return { ...r, count: r.count - 1, users: r.users.filter(u => u.user_id !== data.user_id) };
            }
            return r;
          }).filter(r => r.count > 0);
          return { ...m, reactions };
        }),
      });
    });

    socket.on('typing:start', (data) => {
      const { typingUsers } = get();
      const chatTyping = { ...(typingUsers[data.chat_id] || {}) };
      chatTyping[data.user_id] = true;
      set({ typingUsers: { ...typingUsers, [data.chat_id]: chatTyping } });
    });

    socket.on('typing:stop', (data) => {
      const { typingUsers } = get();
      const chatTyping = { ...(typingUsers[data.chat_id] || {}) };
      delete chatTyping[data.user_id];
      set({ typingUsers: { ...typingUsers, [data.chat_id]: chatTyping } });
    });

    socket.on('user:online', (data) => {
      const onlineUsers = new Set(get().onlineUsers);
      onlineUsers.add(data.user_id);
      set({ onlineUsers });
    });

    socket.on('user:offline', (data) => {
      const onlineUsers = new Set(get().onlineUsers);
      onlineUsers.delete(data.user_id);
      set({ onlineUsers });
    });

    socket.on('online:users', (users) => {
      set({ onlineUsers: new Set(users) });
    });

    socket.on('chat:new', () => {
      get().loadChats();
    });

    socket.on('notification:new', () => {
      get().loadNotifications();
    });

    set({ socket });
  },

  // ======== CHAT ACTIONS ========

  loadChats: async () => {
    set({ chatsLoading: true });
    try {
      const chats = await api.getChats();
      set({ chats, chatsLoading: false });
    } catch (err) {
      set({ chatsLoading: false });
    }
  },

  openChat: async (chatId) => {
    set({ activeChat: chatId, messages: [], messagesLoading: true, hasMoreMessages: true, replyTo: null, editingMessage: null });
    try {
      const [messages, chatDetails] = await Promise.all([
        api.getMessages(chatId, { limit: 50 }),
        api.getChat(chatId),
      ]);
      set({ messages, messagesLoading: false, activeChatDetails: chatDetails });

      // Join socket room and mark read
      const socket = get().socket;
      if (socket) {
        socket.emit('chat:join', chatId);
        if (messages.length > 0) {
          socket.emit('message:read', {
            message_ids: [messages[messages.length - 1].id],
            chat_id: chatId,
          });
        }
      }
    } catch (err) {
      set({ messagesLoading: false });
    }
  },

  closeChat: () => {
    const { activeChat, socket } = get();
    if (socket && activeChat) {
      socket.emit('chat:leave', activeChat);
    }
    set({ activeChat: null, activeChatDetails: null, messages: [], replyTo: null, editingMessage: null });
  },

  loadMoreMessages: async () => {
    const { activeChat, messages, hasMoreMessages } = get();
    if (!activeChat || !hasMoreMessages || messages.length === 0) return;

    try {
      const olderMessages = await api.getMessages(activeChat, {
        limit: 50,
        before: messages[0].created_at,
      });

      if (olderMessages.length === 0) {
        set({ hasMoreMessages: false });
      } else {
        set({ messages: [...olderMessages, ...messages] });
      }
    } catch (err) {
      console.error('Load more messages error:', err);
    }
  },

  loadMessages: async (chatId, append = true) => {
    try {
      const messages = await api.getMessages(chatId, { limit: 50 });
      set({ messages });
    } catch (err) {
      console.error('Load messages error:', err);
    }
  },

  sendMessage: async (content, messageType = 'text', extra = {}) => {
    const { activeChat, socket, replyTo } = get();
    if (!activeChat) return;

    const data = {
      content,
      message_type: messageType,
      reply_to_id: replyTo?.id || null,
      ...extra,
    };

    if (socket) {
      socket.emit('message:send', { chat_id: activeChat, ...data });
    }

    set({ replyTo: null, editingMessage: null });
  },

  sendFileMessage: async (chatId, file, messageType) => {
    const { socket } = get();
    const formData = new FormData();
    formData.append('content', '');
    formData.append('message_type', messageType);
    formData.append('media', file);

    try {
      const message = await api.sendMessage(chatId, { media: file, message_type: messageType, content: '' });
      // Socket will broadcast
    } catch (err) {
      console.error('Send file error:', err);
    }
  },

  editMessage: async (messageId, content, chatId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('message:edit', { message_id: messageId, content, chat_id: chatId });
    }
    set({ editingMessage: null });
  },

  deleteMessage: async (messageId, chatId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('message:delete', { message_id: messageId, chat_id: chatId });
    }
  },

  addReaction: (messageId, emoji, chatId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('message:reaction', { message_id: messageId, emoji, chat_id: chatId });
    }
  },

  forwardMessage: async (messageId, chatIds) => {
    try {
      await api.forwardMessage(messageId, chatIds);
      get().loadChats();
    } catch (err) {
      console.error('Forward error:', err);
    }
  },

  createDirectChat: async (userId) => {
    try {
      const result = await api.createDirectChat(userId);
      get().loadChats();
      set({ showNewChat: false });
      get().openChat(result.chat_id);
      return result.chat_id;
    } catch (err) {
      console.error('Create direct chat error:', err);
    }
  },

  createGroupChat: async (data) => {
    try {
      const result = await api.createGroupChat(data);
      get().loadChats();
      set({ showGroupCreate: false, showNewChat: false });
      get().openChat(result.chat_id);
      return result.chat_id;
    } catch (err) {
      console.error('Create group error:', err);
    }
  },

  // Typing
  startTyping: () => {
    const { activeChat, socket } = get();
    if (socket && activeChat) {
      socket.emit('typing:start', { chat_id: activeChat });
    }
  },

  stopTyping: () => {
    const { activeChat, socket } = get();
    if (socket && activeChat) {
      socket.emit('typing:stop', { chat_id: activeChat });
    }
  },

  // Chat actions
  pinChat: async (chatId) => {
    const chat = get().chats.find(c => c.id === chatId);
    await api.pinChat(chatId, !chat?.is_pinned);
    get().loadChats();
  },

  muteChat: async (chatId) => {
    const chat = get().chats.find(c => c.id === chatId);
    await api.muteChat(chatId, !chat?.is_muted);
    get().loadChats();
  },

  archiveChat: async (chatId) => {
    const chat = get().chats.find(c => c.id === chatId);
    await api.archiveChat(chatId, !chat?.is_archived);
    get().loadChats();
  },

  leaveChat: async (chatId) => {
    await api.leaveChat(chatId);
    if (get().activeChat === chatId) get().closeChat();
    get().loadChats();
  },

  // ======== CONTACTS ========

  loadContacts: async () => {
    try {
      const contacts = await api.getContacts();
      set({ contacts });
    } catch (err) {
      console.error('Load contacts error:', err);
    }
  },

  addContact: async (userId, nickname) => {
    const contact = await api.addContact(userId, nickname);
    set({ contacts: [...get().contacts, contact] });
    get().loadContacts();
  },

  blockContact: async (contactId, block) => {
    await api.blockContact(contactId, block);
    get().loadContacts();
  },

  deleteContact: async (contactId) => {
    await api.deleteContact(contactId);
    set({ contacts: get().contacts.filter(c => c.contact_id !== contactId) });
  },

  // ======== STATUS ========

  loadStatusFeed: async () => {
    try {
      const statusFeed = await api.getStatusFeed();
      set({ statusFeed });
    } catch (err) {
      console.error('Load status feed error:', err);
    }
  },

  loadMyStatuses: async () => {
    try {
      const myStatuses = await api.getMyStatuses();
      set({ myStatuses });
    } catch (err) {
      console.error('Load my statuses error:', err);
    }
  },

  createStatus: async (data) => {
    await api.createStatus(data);
    get().loadStatusFeed();
    get().loadMyStatuses();
    set({ showStatusCreate: false });
  },

  deleteStatus: async (id) => {
    await api.deleteStatus(id);
    get().loadMyStatuses();
    get().loadStatusFeed();
  },

  viewStatus: async (id) => {
    const { socket } = get();
    if (socket) socket.emit('status:view', { status_id: id });
  },

  // ======== NOTIFICATIONS ========

  loadNotifications: async () => {
    try {
      const notifications = await api.getNotifications();
      const unreadNotificationCount = notifications.filter(n => !n.is_read).length;
      set({ notifications, unreadNotificationCount });
    } catch (err) {
      console.error('Load notifications error:', err);
    }
  },

  markNotificationRead: async (id) => {
    await api.markNotificationRead(id);
    get().loadNotifications();
  },

  markAllNotificationsRead: async () => {
    await api.markAllNotificationsRead();
    get().loadNotifications();
  },

  // ======== SEARCH ========

  searchUsers: async (query) => {
    set({ searchQuery: query, isSearching: true });
    if (!query.trim()) {
      set({ searchResults: [], isSearching: false });
      return;
    }
    try {
      const searchResults = await api.searchUsers(query);
      set({ searchResults, isSearching: false });
    } catch (err) {
      set({ isSearching: false });
    }
  },

  searchMessages: async (chatId, query) => {
    if (!query.trim()) return [];
    try {
      return await api.getMessages(chatId, { search: query, limit: 20 });
    } catch (err) {
      return [];
    }
  },

  // ======== SETTINGS ========

  settings: {},

  loadSettings: async () => {
    try {
      const settings = await api.getSettings();
      set({ settings });
      if (settings.theme) {
        set({ theme: settings.theme });
        document.documentElement.classList.toggle('dark', settings.theme === 'dark');
      }
    } catch (err) {
      console.error('Load settings error:', err);
    }
  },

  updateSettings: async (data) => {
    await api.updateSettings(data);
    set({ settings: { ...get().settings, ...data } });
    if (data.theme) get().setTheme(data.theme);
  },

  // ======== UI ACTIONS ========

  setReplyTo: (message) => set({ replyTo: message }),
  setEditingMessage: (message) => set({ editingMessage: message }),
  setShowEmojiPicker: (show) => set({ showEmojiPicker: show }),
  setShowAttachmentMenu: (show) => set({ showAttachmentMenu: show }),
  setShowForwardModal: (message) => set({ showForwardModal: message }),
  setShowProfilePanel: (show) => set({ showProfilePanel: show }),
  setShowSettings: (show) => set({ showSettings: show }),
  setShowNewChat: (show) => set({ showNewChat: show }),
  setShowGroupCreate: (show) => set({ showGroupCreate: show }),
  setShowStatusViewer: (data) => set({ showStatusViewer: data }),
  setShowStatusCreate: (show) => set({ showStatusCreate: show }),
  setShowContactInfo: (user) => set({ showContactInfo: user }),
  setChatSearchQuery: (query) => set({ chatSearchQuery: query }),
  setShowArchivedChats: (show) => set({ showArchivedChats: show }),
}));

export default useStore;
