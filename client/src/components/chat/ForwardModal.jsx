import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { Modal } from '../ui/Modal';

export default function ForwardModal({ message, onClose }) {
  const { chats, forwardMessage, activeChat } = useStore();
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');

  const availableChats = chats
    .filter(c => c.id !== activeChat)
    .filter(c => {
      if (!search) return true;
      const name = c.type === 'direct' ? c.other_user?.display_name : c.name;
      return name?.toLowerCase().includes(search.toLowerCase());
    });

  const handleForward = () => {
    if (selected.length === 0) return;
    forwardMessage(message.id, selected);
    onClose();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Forward Message"
      size="md"
      footer={
        <>
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
          <button
            onClick={handleForward}
            disabled={selected.length === 0}
            className="px-4 py-2 text-sm bg-primary-500 text-white rounded-lg disabled:opacity-50 hover:bg-primary-600"
          >
            Forward ({selected.length})
          </button>
        </>
      }
    >
      {message && (
        <div className="mb-4 p-3 bg-light-hover dark:bg-whatsapp-hover rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Forwarding message from {message.sender_name}:</p>
          <p className="text-sm text-whatsapp-dark dark:text-white truncate">{message.content}</p>
        </div>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search chats..."
        className="w-full px-3 py-2 mb-3 rounded-lg bg-light-input dark:bg-whatsapp-input text-sm text-whatsapp-dark dark:text-white placeholder-gray-400 outline-none"
      />

      <div className="space-y-1 max-h-60 overflow-y-auto">
        {availableChats.map(chat => {
          const name = chat.type === 'direct' ? chat.other_user?.display_name : chat.name;
          const avatar = chat.type === 'direct' ? chat.other_user?.avatar_url : chat.avatar_url;
          const isSelected = selected.includes(chat.id);

          return (
            <div
              key={chat.id}
              onClick={() => setSelected(prev => isSelected ? prev.filter(id => id !== chat.id) : [...prev, chat.id])}
              className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors
                ${isSelected ? 'bg-primary-500/10' : 'hover:bg-light-hover dark:hover:bg-whatsapp-hover'}`}
            >
              <Avatar src={avatar} name={name} size={36} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-whatsapp-dark dark:text-white truncate">{name}</p>
                {chat.type === 'group' && <p className="text-xs text-gray-400">{chat.members?.length} members</p>}
              </div>
              {isSelected && (
                <svg className="w-5 h-5 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
