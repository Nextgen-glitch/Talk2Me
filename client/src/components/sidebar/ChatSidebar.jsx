import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { Input } from '../ui/Input';
import { formatTime, formatChatPreview, formatRelative, cn, debounce } from '../../lib/utils';
import StatusRing from '../status/StatusRing';
import NewChatModal from './NewChatModal';
import NotificationPanel from './NotificationPanel';

export default function ChatSidebar() {
  const [currentPage, setCurrentPage] = React.useState('chats');
  const {
    user, chats, chatsLoading, contacts, activeChat, openChat, closeChat,
    theme, setTheme, logout, setShowNewChat, showNewChat,
    chatSearchQuery, setChatSearchQuery, showArchivedChats, setShowArchivedChats,
    loadStatusFeed, statusFeed, myStatuses, onlineUsers,
    notifications, unreadNotificationCount, loadNotifications,
  } = useStore();

  const [searchOpen, setSearchOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    if (currentPage === 'status') loadStatusFeed();
  }, [currentPage]);

  useEffect(() => {
    loadNotifications();
  }, []);

  const filteredChats = chats
    .filter(c => showArchivedChats ? c.is_archived : !c.is_archived)
    .filter(c => {
      if (!chatSearchQuery) return true;
      const name = c.type === 'direct' ? c.other_user?.display_name : c.name;
      return name?.toLowerCase().includes(chatSearchQuery.toLowerCase());
    })
    .sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return new Date(b.last_message_at) - new Date(a.last_message_at);
    });

  const archivedCount = chats.filter(c => c.is_archived).length;
  const statusHasUnviewed = statusFeed.some(group => group.statuses.some(s => !s.viewed_by_me));

  const navItems = [
    { id: 'chats', label: 'Chats', icon: ChatIcon, badge: chats.filter(c => c.unread_count > 0 && !c.is_archived).length },
    { id: 'status', label: 'Status', icon: StatusIcon, highlight: statusHasUnviewed },
    { id: 'contacts', label: 'Contacts', icon: ContactsIcon },
  ];

  if (user?.is_admin) {
    navItems.push({ id: 'admin', label: 'Admin', icon: AdminIcon });
  }

  return (
    <div className="flex flex-col h-full bg-light-panel dark:bg-whatsapp-panel">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-light-panel dark:bg-whatsapp-panel">
        <h1 className="text-xl font-bold text-primary-500">Talk2Me</h1>
        <div className="flex items-center gap-1">
          {/* Notifications */}
          <button
            onClick={() => setShowNotifications(true)}
            className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover relative"
          >
            <BellIcon />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>

          {/* Search */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover"
          >
            <SearchIcon />
          </button>

          {/* Menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover"
            >
              <DotsVerticalIcon />
            </button>
            <AnimatePresence>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute right-0 top-10 z-50 w-52 py-2 rounded-lg shadow-xl bg-white dark:bg-whatsapp-hover border border-light-border dark:border-whatsapp-border"
                  >
                    <MenuItem label="New group" onClick={() => { setShowMenu(false); useStore.setState({ showGroupCreate: true, showNewChat: true }); }} />
                    <MenuItem label="New broadcast" onClick={() => setShowMenu(false)} />
                    <MenuItem label={`${showArchivedChats ? 'Unarchived' : 'Archived'} chats`} onClick={() => { setShowArchivedChats(!showArchivedChats); setShowMenu(false); }} />
                    <MenuItem label="Settings" onClick={() => { useStore.setState({ showSettings: true }); setShowMenu(false); }} />
                    <MenuItem label={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); setShowMenu(false); }} />
                    <div className="my-1 border-t border-light-border dark:border-whatsapp-border" />
                    <MenuItem label="Log out" onClick={() => { logout(); setShowMenu(false); }} danger />
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Search bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-3 overflow-hidden"
          >
            <Input
              ref={searchRef}
              placeholder="Search or start new chat"
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              icon={<SearchIcon />}
              className="mb-2"
              autoFocus
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav tabs */}
      <div className="flex border-b border-light-border dark:border-whatsapp-border">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setCurrentPage(item.id)}
            className={`flex-1 py-2.5 text-sm font-medium relative transition-colors
              ${currentPage === item.id
                ? 'text-primary-500'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              <item.icon active={currentPage === item.id} />
              {item.label}
              {item.badge > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-primary-500 rounded-full text-[10px] text-white">
                  {item.badge}
                </span>
              )}
              {item.highlight && (
                <span className="w-2 h-2 bg-green-500 rounded-full" />
              )}
            </div>
            {currentPage === item.id && (
              <motion.div
                layoutId="navIndicator"
                className="absolute bottom-0 left-4 right-4 h-0.5 bg-primary-500 rounded-full"
              />
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {currentPage === 'chats' && (
          <>
            {/* Archived chats bar */}
            {!showArchivedChats && archivedCount > 0 && (
              <button
                onClick={() => setShowArchivedChats(true)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-light-hover dark:hover:bg-whatsapp-hover"
              >
                <ArchiveIcon />
                <span className="text-sm text-whatsapp-dark dark:text-white">Archived</span>
                <span className="text-xs text-primary-500">{archivedCount}</span>
              </button>
            )}

            {/* Chat list */}
            {chatsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <svg className="w-16 h-16 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-1.022L3 21l1.022-5.745A9.863 9.863 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-sm">{chatSearchQuery ? 'No chats found' : 'No chats yet'}</p>
              </div>
            ) : (
              filteredChats.map(chat => (
                <ChatListItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeChat}
                  onClick={() => openChat(chat.id)}
                  onlineUsers={onlineUsers}
                />
              ))
            )}
          </>
        )}

        {currentPage === 'status' && (
          <StatusList
            statusFeed={statusFeed}
            myStatuses={myStatuses}
            user={user}
            onAddStatus={() => useStore.setState({ showStatusCreate: true })}
            onViewStatus={(data) => useStore.setState({ showStatusViewer: data })}
          />
        )}

        {currentPage === 'contacts' && (
          <ContactList contacts={contacts} onChat={openChat} />
        )}

        {currentPage === 'admin' && (
          <AdminNav onSelect={(page) => useStore.setState({ showSettings: true })} />
        )}
      </div>

      {/* FAB - New chat */}
      {currentPage === 'chats' && (
        <button
          onClick={() => setShowNewChat(true)}
          className="absolute bottom-6 right-6 md:right-auto md:left-[370px] w-14 h-14 bg-primary-500 hover:bg-primary-600 rounded-full shadow-lg flex items-center justify-center text-white transition-all active:scale-95 z-10"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      )}

      {/* Modals */}
      {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} />}
      {showNotifications && <NotificationPanel onClose={() => setShowNotifications(false)} />}
    </div>
  );
}

function ChatListItem({ chat, active, onClick, onlineUsers }) {
  const { pinChat, muteChat, archiveChat } = useStore();
  const isOnline = chat.type === 'direct' && chat.other_user && onlineUsers.has(chat.other_user.id);
  const name = chat.type === 'direct' ? chat.other_user?.display_name : chat.name;
  const avatar = chat.type === 'direct' ? chat.other_user?.avatar_url : chat.avatar_url;
  const lastMsg = chat.last_message;

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors
        ${active ? 'bg-light-hover dark:bg-whatsapp-hover' : 'hover:bg-light-hover dark:hover:bg-whatsapp-hover'}`}
    >
      <Avatar src={avatar} name={name} size={48} online={isOnline} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm text-whatsapp-dark dark:text-white truncate">
            {name || 'Unknown'}
          </span>
          <span className={`text-xs flex-shrink-0 ml-2 ${chat.unread_count > 0 ? 'text-primary-500' : 'text-gray-400'}`}>
            {lastMsg ? formatTime(lastMsg.created_at) : ''}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate flex items-center gap-1">
            {chat.is_muted && <MuteIcon />}
            {chat.is_pinned && <PinIcon />}
            {lastMsg ? (
              <>
                {chat.type === 'group' && lastMsg.sender_id && (
                  <span className="text-primary-500">
                    {lastMsg.sender_name?.split(' ')[0]}:
                  </span>
                )}
                {formatChatPreview(lastMsg)}
              </>
            ) : (
              'No messages yet'
            )}
          </p>
          {chat.unread_count > 0 && (
            <span className="flex-shrink-0 ml-2 min-w-[20px] h-5 px-1.5 bg-primary-500 rounded-full text-[11px] text-white flex items-center justify-center">
              {chat.unread_count}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusList({ statusFeed, myStatuses, user, onAddStatus, onViewStatus }) {
  return (
    <div className="py-2">
      {/* My status */}
      <button
        onClick={onAddStatus}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-light-hover dark:hover:bg.5. hover:bg-whatsapp-hover"
      >
        <div className="relative">
          <Avatar src={user?.avatar_url} name={user?.display_name} size={48} />
          <div className="absolute bottom-0 right-0 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center border-2 border-white dark:border-whatsapp-panel">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
            </svg>
          </div>
        </div>
        <div className="text-left">
          <p className="text-sm font-medium text-whatsapp-dark dark:text-white">My Status</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {myStatuses.length > 0 ? `${myStatuses.length} update${myStatuses.length > 1 ? 's' : ''}` : 'Tap to add status update'}
          </p>
        </div>
      </button>

      <div className="my-1 border-t border-light-border dark:border-whatsapp-border" />

      {/* Recent updates */}
      {statusFeed.length > 0 && (
        <div className="px-4 py-2">
          <p className="text-xs font-medium text-primary-500 uppercase">Recent updates</p>
        </div>
      )}

      {statusFeed.map(group => (
        <button
          key={group.user.id}
          onClick={() => onViewStatus(group)}
          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-light-hover dark:hover:bg-whatsapp-hover"
        >
          <StatusRing seen={group.statuses.every(s => s.viewed_by_me)}>
            <Avatar src={group.user.avatar_url} name={group.user.display_name} size={44} />
          </StatusRing>
          <div className="text-left">
            <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{group.user.display_name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatRelative(group.statuses[0]?.created_at)}
            </p>
          </div>
        </button>
      ))}

      {statusFeed.length === 0 && (
        <div className="py-8 text-center text-gray-400 text-sm">
          No recent updates
        </div>
      )}
    </div>
  );
}

function ContactList({ contacts, onChat }) {
  const { createDirectChat } = useStore();

  return (
    <div className="py-2">
      {contacts.length === 0 ? (
        <div className="py-8 text-center text-gray-400 text-sm">
          No contacts yet
        </div>
      ) : (
        contacts.map(contact => (
          <button
            key={contact.id}
            onClick={() => createDirectChat(contact.id)}
            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-light-hover dark:hover:bg-whatsapp-hover"
          >
            <Avatar src={contact.avatar_url} name={contact.display_name} size={40} />
            <div className="text-left">
              <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{contact.display_name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{contact.bio || 'Hey there! I am using Talk2Me'}</p>
            </div>
          </button>
        ))
      )}
    </div>
  );
}

function AdminNav({ onSelect }) {
  return (
    <div className="py-2">
      {[
        { icon: DashboardIcon, label: 'Dashboard', page: 'dashboard' },
        { icon: UsersIcon, label: 'Users', page: 'users' },
        { icon: GroupsIcon, label: 'Groups', page: 'groups' },
        { icon: ReportsIcon, label: 'Reports', page: 'reports' },
        { icon: MessagesIcon, label: 'Messages', page: 'messages' },
      ].map(item => (
        <button
          key={item.page}
          onClick={() => onSelect(item.page)}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-light-hover dark:hover:bg-whatsapp-hover"
        >
          <item.icon />
          <span className="text-sm text-whatsapp-dark dark:text-white">{item.label}</span>
        </button>
      ))}
    </div>
  );
}

function MenuItem({ label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-2 text-sm hover:bg-light-hover dark:hover:bg-whatsapp-hover
        ${danger ? 'text-red-500' : 'text-whatsapp-dark dark:text-white'}`}
    >
      {label}
    </button>
  );
}

// Icons
function SearchIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
}
function DotsVerticalIcon() {
  return <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" /></svg>;
}
function BellIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V6a6 6 0 00-12 0v8.158c0 .526-.214 1.043-.595 1.405L3 17h5m0 0a3 3 0 006 0m-6 0h6" /></svg>;
}
function ChatIcon({ active }) {
  return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-1.022L3 21l1.022-5.745A9.863 9.863 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>;
}
function StatusIcon({ active }) {
  return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>;
}
function ContactsIcon({ active }) {
  return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
}
function AdminIcon({ active }) {
  return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.086c1.543-.94 3.562.24 3.052 1.952a1.724 1.724 0 001.086 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.086 2.573c.94 1.543-.24 3.562-1.952 3.052a1.724 1.724 0 00-2.573 1.086c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.086c-1.543.94-3.562-.24-3.052-1.952a1.724 1.724 0 00-1.086-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.086-2.573c-.94-1.543.24-3.562 1.952-3.052a1.724 1.724 0 002.573-1.086z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
}
function MuteIcon() {
  return <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 11-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 11-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
}
function PinIcon() {
  return <svg className="w-3 h-3 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-4 4a1 1 0 001.414 1.414L9 5.414V16a1 1 0 102 0V5.414l2.293 2.293a1 1 0 001.414-1.414l-4-4z" /></svg>;
}
function ArchiveIcon() {
  return <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8" /></svg>;
}
function DashboardIcon() { return <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>; }
function UsersIcon() { return <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 9a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function GroupsIcon() { return <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 3a2 2 0 110 4 2 2 0 010-4z" /></svg>; }
function ReportsIcon() { return <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.994 5h13.988c1.088 0 2.006-.898 1.98-1.998l-.012-.702c-.054-3.177-1.676-5.982-4.198-7.794A8.962 8.962 0 0012 4c-1.902 0-3.67.584-5.118 1.584-2.516 1.81-4.134 4.607-4.19 7.776l-.012.702c-.026 1.1.892 1.998 1.98 1.998z" /></svg>; }
function MessagesIcon() { return <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>; }
