import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

export default function NewChatModal({ onClose }) {
  const { searchUsers, searchResults, contacts, createDirectChat, createGroupChat, showGroupCreate } = useStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [tab, setTab] = useState('contacts');

  const handleSearch = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (val.length >= 2) searchUsers(val);
  };

  const toggleSelect = (user) => {
    setSelected(prev =>
      prev.find(u => u.id === user.id)
        ? prev.filter(u => u.id !== user.id)
        : [...prev, user]
    );
  };

  const handleStartChat = (userId) => {
    createDirectChat(userId);
    onClose();
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selected.length === 0) return;
    setIsCreating(true);
    try {
      await createGroupChat({
        name: groupName,
        description: groupDesc,
        member_ids: selected.map(u => u.id),
      });
      onClose();
    } catch (err) {
      console.error(err);
    }
    setIsCreating(false);
  };

  const allUsers = query.length >= 2 ? searchResults : contacts;
  const uniqueUsers = allUsers.filter((u, i, arr) => arr.findIndex(x => x.id === u.id) === i);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={showGroupCreate ? 'New Group' : 'New Chat'}
      size="md"
    >
      {!showGroupCreate && (
        <div className="flex border-b border-light-border dark:border-whatsapp-border mb-3 -mx-6 -mt-4 px-6 pt-2">
          <button
            onClick={() => setTab('contacts')}
            className={`flex-1 py-2 text-sm font-medium ${tab === 'contacts' ? 'text-primary-500 border-b-2 border-primary-500' : 'text-gray-400'}`}
          >
            Contacts
          </button>
          <button
            onClick={() => setTab('search')}
            className={`flex-1 py-2 text-sm font-medium ${tab === 'search' ? 'text-primary-500 border-b-2 border-primary-500' : 'text-gray-400'}`}
          >
            Search
          </button>
        </div>
      )}

      {showGroupCreate && (
        <div className="space-y-3 mb-4">
          <Input
            placeholder="Group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <Input
            placeholder="Group description (optional)"
            value={groupDesc}
            onChange={(e) => setGroupDesc(e.target.value)}
          />

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selected.map(u => (
                <span key={u.id} className="flex items-center gap-1 px-2 py-1 bg-primary-500/10 text-primary-500 rounded-full text-xs">
                  {u.display_name || u.username}
                  <button onClick={() => toggleSelect(u)} className="hover:text-red-400">×</button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <Input
        placeholder={showGroupCreate ? 'Search contacts to add' : 'Search by name or username'}
        value={query}
        onChange={handleSearch}
        icon={
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        }
      />

      <div className="mt-3 max-h-64 overflow-y-auto space-y-1">
        {uniqueUsers.map(user => {
          const isSelected = selected.find(u => u.id === user.id);
          return (
            <div
              key={user.id}
              onClick={() => showGroupCreate ? toggleSelect(user) : handleStartChat(user.id)}
              className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors
                ${isSelected ? 'bg-primary-500/10' : 'hover:bg-light-hover dark:hover:bg-whatsapp-hover'}`}
            >
              <Avatar src={user.avatar_url} name={user.display_name || user.username} size={40} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-whatsapp-dark dark:text-white truncate">
                  {user.display_name || user.username}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user.bio || `@${user.username}`}
                </p>
              </div>
              {showGroupCreate && isSelected && (
                <svg className="w-5 h-5 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          );
        })}

        {uniqueUsers.length === 0 && query.length >= 2 && (
          <p className="text-center text-gray-400 text-sm py-4">No users found</p>
        )}
      </div>

      {showGroupCreate && (
        <div className="flex justify-end gap-2 mt-4 -mx-6 -mb-4 px-6 py-4 border-t border-light-border dark:border-whatsapp-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selected.length === 0 || isCreating}
            className="px-4 py-2 text-sm bg-primary-500 text-white rounded-lg disabled:opacity-50 hover:bg-primary-600"
          >
            {isCreating ? 'Creating...' : 'Create Group'}
          </button>
        </div>
      )}
    </Modal>
  );
}
