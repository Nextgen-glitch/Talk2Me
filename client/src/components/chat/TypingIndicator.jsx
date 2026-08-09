import React from 'react';
import useStore from '../../store';
import Avatar from '../ui/Avatar';

export default function TypingIndicator({ chatId }) {
  const { typingUsers, activeChatDetails, user } = useStore();
  const typing = typingUsers[chatId] || {};
  const typingUserIds = Object.keys(typing).filter(id => id !== user?.id);

  if (typingUserIds.length === 0) return null;

  const isGroup = activeChatDetails?.type === 'group';

  let text = '';
  if (isGroup) {
    const names = typingUserIds.map(uid => {
      const member = activeChatDetails?.members?.find(m => m.id === uid);
      return member?.display_name || 'Someone';
    });
    if (names.length === 1) text = `${names[0]} is typing`;
    else if (names.length === 2) text = `${names[0]} and ${names[1]} are typing`;
    else text = `${names.length} people are typing`;
  } else {
    text = 'typing';
  }

  return (
    <div className="px-4 py-1.5 bg-light-panel dark:bg-whatsapp-panel border-t border-light-border/50 dark:border-whatsapp-border/50">
      <div className="flex items-center gap-2">
        <div className="flex gap-0.5">
          <span className="typing-dot bg-primary-500 w-1.5 h-1.5" />
          <span className="typing-dot bg-primary-500 w-1.5 h-1.5" />
          <span className="typing-dot bg-primary-500 w-1.5 h-1.5" />
        </div>
        <span className="text-xs text-primary-500">{text}...</span>
      </div>
    </div>
  );
}
