import React from 'react';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { Drawer } from '../ui/Modal';
import { formatRelative } from '../../lib/utils';

export default function NotificationPanel({ onClose }) {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useStore();

  const iconForType = (type) => {
    switch (type) {
      case 'message': return '💬';
      case 'reaction': return '❤️';
      case 'mention': return '📢';
      case 'status': return '🔄';
      default: return '🔔';
    }
  };

  return (
    <Drawer isOpen={true} onClose={onClose} title="Notifications">
      <div className="p-2">
        {notifications.length > 0 && (
          <div className="flex justify-end mb-2">
            <button
              onClick={markAllNotificationsRead}
              className="text-xs text-primary-500 hover:text-primary-600"
            >
              Mark all read
            </button>
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm">
            No notifications
          </div>
        ) : (
          notifications.map(n => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markNotificationRead(n.id)}
              className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors
                ${n.is_read ? 'opacity-60' : 'bg-primary-500/5'}`}
            >
              <span className="text-xl">{iconForType(n.type)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{n.title}</p>
                {n.body && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{n.body}</p>}
                <p className="text-xs text-gray-400 mt-1">{formatRelative(n.created_at)}</p>
              </div>
              {!n.is_read && <div className="w-2 h-2 bg-primary-500 rounded-full mt-1.5" />}
            </div>
          ))
        )}
      </div>
    </Drawer>
  );
}
