const API_BASE = '/api';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('talk2me_token');
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('talk2me_token', token);
    } else {
      localStorage.removeItem('talk2me_token');
    }
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      this.setToken(null);
      window.location.href = '/auth';
      throw new Error('Authentication required');
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  }

  async upload(endpoint, formData) {
    const headers = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (response.status === 401) {
      this.setToken(null);
      window.location.href = '/auth';
      throw new Error('Authentication required');
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    return data;
  }

  // Auth
  async register(data) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(data) }); }
  async login(data) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify(data) }); }
  async getMe() { return this.request('/auth/me'); }
  async updateProfile(data) {
    if (data.avatar) {
      const fd = new FormData();
      if (data.display_name) fd.append('display_name', data.display_name);
      if (data.bio !== undefined) fd.append('bio', data.bio);
      if (data.phone !== undefined) fd.append('phone', data.phone);
      fd.append('avatar', data.avatar);
      return this.upload('/auth/profile', fd);
    }
    return this.request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });
  }
  async updatePassword(data) { return this.request('/auth/password', { method: 'PUT', body: JSON.stringify(data) }); }
  async logout() { return this.request('/auth/logout', { method: 'POST' }); }
  async searchUsers(q) { return this.request(`/auth/search?q=${encodeURIComponent(q)}`); }
  async getUser(id) { return this.request(`/auth/${id}`); }

  // Chats
  async getChats() { return this.request('/chats'); }
  async createDirectChat(userId) { return this.request('/chats/direct', { method: 'POST', body: JSON.stringify({ user_id: userId }) }); }
  async createGroupChat(data) { return this.request('/chats/group', { method: 'POST', body: JSON.stringify(data) }); }
  async getChat(id) { return this.request(`/chats/${id}`); }
  async updateGroup(id, data) { return this.request(`/chats/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
  async pinChat(id, pin) { return this.request(`/chats/${id}/pin`, { method: 'PUT', body: JSON.stringify({ pin }) }); }
  async muteChat(id, mute) { return this.request(`/chats/${id}/mute`, { method: 'PUT', body: JSON.stringify({ mute }) }); }
  async archiveChat(id, archive) { return this.request(`/chats/${id}/archive`, { method: 'PUT', body: JSON.stringify({ archive }) }); }
  async leaveChat(id) { return this.request(`/chats/${id}`, { method: 'DELETE' }); }
  async markChatRead(id, messageId) { return this.request(`/chats/${id}/read`, { method: 'PUT', body: JSON.stringify({ message_id: messageId }) }); }
  async addGroupMembers(chatId, userIds) { return this.request(`/chats/${chatId}/members`, { method: 'POST', body: JSON.stringify({ user_ids: userIds }) }); }
  async removeGroupMember(chatId, userId) { return this.request(`/chats/${chatId}/members/${userId}`, { method: 'DELETE' }); }
  async updateMemberRole(chatId, userId, role) { return this.request(`/chats/${chatId}/members/${userId}/role`, { method: 'PUT', body: JSON.stringify({ role }) }); }

  // Messages
  async getMessages(chatId, params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/messages/${chatId}${query ? '?' + query : ''}`);
  }
  async sendMessage(chatId, data) {
    if (data.media) {
      const fd = new FormData();
      fd.append('content', data.content || '');
      fd.append('message_type', data.message_type || 'text');
      if (data.reply_to_id) fd.append('reply_to_id', data.reply_to_id);
      if (data.media_duration) fd.append('media_duration', data.media_duration);
      fd.append('media', data.media);
      return this.upload(`/messages/${chatId}`, fd);
    }
    return this.request(`/messages/${chatId}`, { method: 'POST', body: JSON.stringify(data) });
  }
  async editMessage(id, content, chatId) { return this.request(`/messages/${id}`, { method: 'PUT', body: JSON.stringify({ content }) }); }
  async deleteMessage(id) { return this.request(`/messages/${id}`, { method: 'DELETE' }); }
  async addReaction(id, emoji) { return this.request(`/messages/${id}/reactions`, { method: 'POST', body: JSON.stringify({ emoji }) }); }
  async forwardMessage(id, chatIds) { return this.request(`/messages/${id}/forward`, { method: 'POST', body: JSON.stringify({ chat_ids: chatIds }) }); }

  // Contacts
  async getContacts() { return this.request('/contacts'); }
  async addContact(userId, nickname) { return this.request('/contacts', { method: 'POST', body: JSON.stringify({ user_id: userId, nickname }) }); }
  async updateContact(id, data) { return this.request(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
  async blockContact(id, block) { return this.request(`/contacts/${id}/block`, { method: 'PUT', body: JSON.stringify({ block }) }); }
  async deleteContact(id) { return this.request(`/contacts/${id}`, { method: 'DELETE' }); }

  // Status
  async getStatusFeed() { return this.request('/status/feed'); }
  async getMyStatuses() { return this.request('/status/mine'); }
  async createStatus(data) {
    if (data.media) {
      const fd = new FormData();
      fd.append('status_type', data.status_type || 'text');
      fd.append('content', data.content || '');
      if (data.background_color) fd.append('background_color', data.background_color);
      if (data.text_color) fd.append('text_color', data.text_color);
      if (data.font_style) fd.append('font_style', data.font_style);
      fd.append('media', data.media);
      return this.upload('/status', fd);
    }
    return this.request('/status', { method: 'POST', body: JSON.stringify(data) });
  }
  async viewStatus(id) { return this.request(`/status/${id}/view`, { method: 'POST' }); }
  async deleteStatus(id) { return this.request(`/status/${id}`, { method: 'DELETE' }); }

  // Settings
  async getSettings() { return this.request('/settings'); }
  async updateSettings(data) { return this.request('/settings', { method: 'PUT', body: JSON.stringify(data) }); }

  // Notifications
  async getNotifications(unreadOnly = false) { return this.request(`/notifications${unreadOnly ? '?unread_only=true' : ''}`); }
  async markNotificationRead(id) { return this.request(`/notifications/${id}/read`, { method: 'PUT' }); }
  async markAllNotificationsRead() { return this.request('/notifications/read-all', { method: 'PUT' }); }

  // Reports
  async createReport(data) { return this.request('/reports', { method: 'POST', body: JSON.stringify(data) }); }

  // Admin
  async getAdminStats() { return this.request('/admin/stats'); }
  async getAdminUsers(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/admin/users${query ? '?' + query : ''}`);
  }
  async updateUserStatus(id, isActive) { return this.request(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ is_active: isActive }) }); }
  async updateUserAdmin(id, isAdmin) { return this.request(`/admin/users/${id}/admin`, { method: 'PUT', body: JSON.stringify({ is_admin: isAdmin }) }); }
  async getAdminGroups(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/admin/groups${query ? '?' + query : ''}`);
  }
  async deleteAdminGroup(id) { return this.request(`/admin/groups/${id}`, { method: 'DELETE' }); }
  async getAdminReports(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/admin/reports${query ? '?' + query : ''}`);
  }
  async resolveReport(id, status) { return this.request(`/admin/reports/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }); }
  async getAdminMessages(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/admin/messages${query ? '?' + query : ''}`);
  }
  async deleteAdminMessage(id) { return this.request(`/admin/messages/${id}`, { method: 'DELETE' }); }
}

export const api = new ApiClient();
