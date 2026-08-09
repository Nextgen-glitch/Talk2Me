import React, { useState, useEffect } from 'react';
import useStore from '../../store';
import Avatar from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/api';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const [page, setPage] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [reports, setReports] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try { setStats(await api.getAdminStats()); } catch (e) {}
  };

  const loadUsers = async () => {
    setLoading(true);
    try { const data = await api.getAdminUsers(); setUsers(data.users || []); } catch (e) {}
    setLoading(false);
  };

  const loadGroups = async () => {
    setLoading(true);
    try { const data = await api.getAdminGroups(); setGroups(data.groups || []); } catch (e) {}
    setLoading(false);
  };

  const loadReports = async () => {
    setLoading(true);
    try { const data = await api.getAdminReports(); setReports(data.reports || []); } catch (e) {}
    setLoading(false);
  };

  const loadMessages = async () => {
    setLoading(true);
    try { setMessages(await api.getAdminMessages()); } catch (e) {}
    setLoading(false);
  };

  useEffect(() => {
    if (page === 'users') loadUsers();
    else if (page === 'groups') loadGroups();
    else if (page === 'reports') loadReports();
    else if (page === 'messages') loadMessages();
  }, [page]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'groups', label: 'Groups', icon: '👥' },
    { id: 'reports', label: 'Reports', icon: '🚨' },
    { id: 'messages', label: 'Messages', icon: '💬' },
  ];

  return (
    <div className="h-screen w-screen flex bg-light-bg dark:bg-whatsapp-dark">
      {/* Admin sidebar */}
      <div className="w-64 bg-light-panel dark:bg-whatsapp-panel border-r border-light-border dark:border-whatsapp-border flex flex-col">
        <div className="px-4 py-3 border-b border-light-border dark:border-whatsapp-border">
          <h2 className="text-lg font-semibold text-whatsapp-dark dark:text-white">Admin Dashboard</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-1 transition-colors
                ${page === item.id ? 'bg-primary-500/10 text-primary-500' : 'text-whatsapp-dark dark:text-white hover:bg-light-hover dark:hover:bg-whatsapp-hover'}`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-light-border dark:border-whatsapp-border">
          <Button variant="ghost" onClick={() => useStore.setState({ showSettings: false })} className="w-full text-sm">
            ← Back to App
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {page === 'dashboard' && stats && <DashboardView stats={stats} />}
        {page === 'users' && <UsersView users={users} loading={loading} onRefresh={loadUsers} />}
        {page === 'groups' && <GroupsView groups={groups} loading={loading} onRefresh={loadGroups} />}
        {page === 'reports' && <ReportsView reports={reports} loading={loading} onRefresh={loadReports} />}
        {page === 'messages' && <MessagesView messages={messages} loading={loading} onRefresh={loadMessages} />}
      </div>
    </div>
  );
}

function DashboardView({ stats }) {
  const cards = [
    { label: 'Total Users', value: stats.total_users, icon: '👥', color: 'bg-blue-500' },
    { label: 'Active Now', value: stats.active_users, icon: '🟢', color: 'bg-green-500' },
    { label: 'Total Messages', value: stats.total_messages, icon: '💬', color: 'bg-purple-500' },
    { label: 'Groups', value: stats.total_groups, icon: '👥', color: 'bg-orange-500' },
    { label: 'Pending Reports', value: stats.pending_reports, icon: '🚨', color: 'bg-red-500' },
    { label: 'Active Statuses', value: stats.active_statuses, icon: '📱', color: 'bg-pink-500' },
    { label: 'New Today', value: stats.new_users_today, icon: '✨', color: 'bg-teal-500' },
    { label: 'Messages Today', value: stats.messages_today, icon: '📊', color: 'bg-indigo-500' },
  ];

  return (
    <div>
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Dashboard</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className={`${c.color} rounded-xl p-4 text-white`}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">{c.icon}</span>
            </div>
            <p className="text-2xl font-bold">{c.value.toLocaleString()}</p>
            <p className="text-sm opacity-80">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersView({ users, loading, onRefresh }) {
  const handleToggle = async (id, active) => {
    try {
      await api.updateUserStatus(id, !active);
      onRefresh();
      toast.success(active ? 'User deactivated' : 'User activated');
    } catch (e) { toast.error('Failed'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white">Users</h3>
        <Button variant="ghost" onClick={onRefresh}>↻ Refresh</Button>
      </div>
      {loading ? <p className="text-gray-400">Loading...</p> : (
        <div className="bg-light-panel dark:bg-whatsapp-panel rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-light-hover dark:bg-whatsapp-hover">
              <tr>
                <th className="text-left p-3 text-gray-500">User</th>
                <th className="text-left p-3 text-gray-500">Email</th>
                <th className="text-left p-3 text-gray-500">Role</th>
                <th className="text-left p-3 text-gray-500">Status</th>
                <th className="text-left p-3 text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-t border-light-border dark:border-whatsapp-border">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Avatar src={u.avatar_url} name={u.display_name} size={32} />
                      <span className="text-whatsapp-dark dark:text-white">{u.display_name}</span>
                    </div>
                  </td>
                  <td className="p-3 text-gray-500">{u.email}</td>
                  <td className="p-3">{u.is_admin ? 'Admin' : 'User'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => handleToggle(u.id, u.is_active)}
                      className={`px-3 py-1 rounded text-xs ${u.is_active ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function GroupsView({ groups, loading, onRefresh }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white">Groups</h3>
        <Button variant="ghost" onClick={onRefresh}>↻ Refresh</Button>
      </div>
      {loading ? <p className="text-gray-400">Loading...</p> : (
        <div className="space-y-2">
          {groups.map(g => (
            <div key={g.id} className="flex items-center justify-between p-3 bg-light-panel dark:bg-whatsapp-panel rounded-lg">
              <div className="flex items-center gap-3">
                <Avatar src={g.avatar_url} name={g.name} size={40} />
                <div>
                  <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{g.name}</p>
                  <p className="text-xs text-gray-400">{g.member_count} members</p>
                </div>
              </div>
              <Button variant="danger" size="sm" onClick={async () => { await api.deleteAdminGroup(g.id); onRefresh(); }}>Delete</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportsView({ reports, loading, onRefresh }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white">Reports</h3>
        <Button variant="ghost" onClick={onRefresh}>↻ Refresh</Button>
      </div>
      {loading ? <p className="text-gray-400">Loading...</p> : (
        <div className="space-y-2">
          {reports.map(r => (
            <div key={r.id} className="p-4 bg-light-panel dark:bg-whatsapp-panel rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{r.reason}</p>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                  r.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                }`}>{r.status}</span>
              </div>
              <p className="text-xs text-gray-400 mb-2">Reported by: {r.reporter_name}</p>
              {r.description && <p className="text-sm text-gray-500">{r.description}</p>}
              {r.status === 'pending' && (
                <div className="flex gap-2 mt-2">
                  <Button size="sm" variant="success" onClick={async () => { await api.resolveReport(r.id, 'resolved'); onRefresh(); }}>Resolve</Button>
                  <Button size="sm" variant="ghost" onClick={async () => { await api.resolveReport(r.id, 'dismissed'); onRefresh(); }}>Dismiss</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MessagesView({ messages, loading, onRefresh }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white">Recent Messages</h3>
        <Button variant="ghost" onClick={onRefresh}>↻ Refresh</Button>
      </div>
      {loading ? <p className="text-gray-400">Loading...</p> : (
        <div className="space-y-2">
          {messages.map(m => (
            <div key={m.id} className="flex items-center justify-between p-3 bg-light-panel dark:bg-whatsapp-panel rounded-lg">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-whatsapp-dark dark:text-white truncate">{m.content}</p>
                <p className="text-xs text-gray-400">by {m.sender_name} in {m.chat_name}</p>
              </div>
              <Button variant="danger" size="sm" onClick={async () => { await api.deleteAdminMessage(m.id); onRefresh(); }}>Delete</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
