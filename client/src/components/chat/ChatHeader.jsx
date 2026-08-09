import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { formatLastSeen, cn } from '../../lib/utils';

export default function ChatHeader({ chat, name, avatar, isGroup }) {
  const {
    closeChat, onlineUsers, pinChat, muteChat, archiveChat, leaveChat,
    setShowContactInfo, searchMessages, activeChat,
  } = useStore();

  const [showMenu, setShowMenu] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const otherUser = chat.other_user;
  const isOnline = otherUser && onlineUsers.has(otherUser.id);
  const membersCount = isGroup ? chat.members?.length : 0;

  const handleSearch = async (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (q.length >= 2) {
      const results = await searchMessages(activeChat, q);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  return (
    <div className="flex items-center px-4 py-2 bg-light-panel dark:bg-whatsapp-panel border-b border-light-border dark:border-whatsapp-border">
      {/* Back button (mobile) */}
      <button
        onClick={closeChat}
        className="md:hidden p-1.5 mr-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover"
      >
        <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Avatar & Name */}
      <button
        onClick={() => setShowContactInfo(true)}
        className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80"
      >
        <Avatar
          src={avatar}
          name={isGroup ? name : otherUser?.display_name}
          size={40}
          online={!isGroup && isOnline}
        />
        <div className="text-left min-w-0">
          <h2 className="text-sm font-medium text-whatsapp-dark dark:text-white truncate">
            {name || 'Unknown'}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {searchMode ? 'Search messages' :
              isGroup ? `${membersCount} members` :
              isOnline ? 'online' :
              otherUser?.last_seen ? `last seen ${formatLastSeen(otherUser.last_seen)}` : ''
            }
          </p>
        </div>
      </button>

      {/* Search bar (when in search mode) */}
      <AnimatePresence>
        {searchMode && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="flex items-center gap-2 overflow-hidden"
          >
            <input
              autoFocus
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Search messages..."
              className="w-48 px-3 py-1.5 rounded-lg bg-light-input dark:bg-whatsapp-input text-sm text-whatsapp-dark dark:text-white placeholder-gray-400 outline-none"
            />
            <button onClick={() => { setSearchMode(false); setSearchQuery(''); setSearchResults([]); }}>
              <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action buttons */}
      <div className="flex items-center gap-1">
        {!searchMode && (
          <button
            onClick={() => setSearchMode(true)}
            className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
        )}

        {/* Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover text-gray-500"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
            </svg>
          </button>

          <AnimatePresence>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-10 z-50 w-52 py-2 rounded-lg shadow-xl bg-white dark:bg-whatsapp-hover border border-light-border dark:border-whatsapp-border"
                >
                  {isGroup && chat.role !== 'member' && (
                    <MenuButton label="Group info" onClick={() => { setShowContactInfo(true); setShowMenu(false); }} />
                  )}
                  <MenuButton
                    label={chat.is_muted ? 'Unmute' : 'Mute'}
                    onClick={() => { muteChat(chat.id); setShowMenu(false); }}
                  />
                  <MenuButton
                    label={chat.is_pinned ? 'Unpin' : 'Pin'}
                    onClick={() => { pinChat(chat.id); setShowMenu(false); }}
                  />
                  <MenuButton
                    label="Archive"
                    onClick={() => { archiveChat(chat.id); setShowMenu(false); }}
                  />
                  <div className="my-1 border-t border-light-border dark:border-whatsapp-border" />
                  <MenuButton
                    label={isGroup ? 'Leave group' : 'Delete chat'}
                    onClick={() => { leaveChat(chat.id); setShowMenu(false); }}
                    danger
                  />
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function MenuButton({ label, onClick, danger }) {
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
