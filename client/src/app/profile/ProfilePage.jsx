import React, { useState, useEffect } from 'react';
import useStore from '../../store';
import Avatar from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Drawer } from '../../components/ui/Modal';
import { formatLastSeen, formatRelative } from '../../lib/utils';
import { api } from '../../lib/api';

export default function ContactInfoPanel({ onClose }) {
  const { activeChatDetails, user, onlineUsers, createDirectChat } = useStore();
  const [activeTab, setActiveTab] = useState('info');

  if (!activeChatDetails) return null;

  const isGroup = activeChatDetails.type === 'group';
  const otherUser = activeChatDetails.other_user;
  const isOnline = otherUser && onlineUsers.has(otherUser.id);

  return (
    <Drawer isOpen={true} onClose={onClose} title={isGroup ? 'Group Info' : 'Contact Info'}>
      <div className="p-4">
        {/* Header section */}
        <div className="flex flex-col items-center text-center mb-6">
          <Avatar
            src={isGroup ? activeChatDetails.avatar_url : otherUser?.avatar_url}
            name={isGroup ? activeChatDetails.name : otherUser?.display_name}
            size={80}
            online={!isGroup && isOnline}
          />
          <h3 className="text-lg font-semibold text-whatsapp-dark dark:text-white mt-3">
            {isGroup ? activeChatDetails.name : otherUser?.display_name}
          </h3>
          {!isGroup && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isOnline ? 'online' : `last seen ${formatLastSeen(otherUser?.last_seen)}`}
            </p>
          )}
          {isGroup && (
            <p className="text-sm text-gray-500 dark:text-gray-400">Group • {activeChatDetails.members?.length} members</p>
          )}
        </div>

        {/* Info */}
        <div className="space-y-3 mb-6">
          {!isGroup && otherUser?.bio && (
            <div className="p-3 bg-light-hover dark:bg-whatsapp-hover rounded-lg">
              <p className="text-xs text-gray-400 uppercase mb-1">Bio</p>
              <p className="text-sm text-whatsapp-dark dark:text-white">{otherUser.bio}</p>
            </div>
          )}
          {!isGroup && otherUser?.username && (
            <div className="p-3 bg-light-hover dark:bg-whatsapp-hover rounded-lg">
              <p className="text-xs text-gray-400 uppercase mb-1">Username</p>
              <p className="text-sm text-whatsapp-dark dark:text-white">@{otherUser.username}</p>
            </div>
          )}
          {isGroup && activeChatDetails.description && (
            <div className="p-3 bg-light-hover dark:bg-whatsapp-hover rounded-lg">
              <p className="text-xs text-gray-400 uppercase mb-1">Description</p>
              <p className="text-sm text-whatsapp-dark dark:text-white">{activeChatDetails.description}</p>
            </div>
          )}
        </div>

        {/* Group members */}
        {isGroup && (
          <div>
            <h4 className="text-sm font-medium text-primary-500 mb-2">{activeChatDetails.members?.length} members</h4>
            <div className="space-y-1">
              {activeChatDetails.members?.map(member => (
                <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-light-hover dark:hover:bg-whatsapp-hover">
                  <Avatar src={member.avatar_url} name={member.display_name} size={36} online={onlineUsers.has(member.id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-whatsapp-dark dark:text-white truncate">{member.display_name}</p>
                    <p className="text-xs text-gray-400">{member.role === 'owner' ? '👑 Owner' : member.role === 'admin' ? '⭐ Admin' : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
