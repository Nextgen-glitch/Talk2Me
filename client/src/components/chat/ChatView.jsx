import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import ChatHeader from './ChatHeader';
import TypingIndicator from './TypingIndicator';
import { formatMessageTime, cn } from '../../lib/utils';

export default function ChatView() {
  const {
    activeChat, activeChatDetails, messages, messagesLoading,
    loadMoreMessages, hasMoreMessages, user, theme,
    replyTo, setReplyTo, editingMessage, setEditingMessage,
    showEmojiPicker, showAttachmentMenu,
  } = useStore();

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  // Handle scroll for "scroll to bottom" button
  const handleScroll = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;

    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    setShowScrollBtn(!isNearBottom);

    // Load more messages when scrolling to top
    if (el.scrollTop < 100 && hasMoreMessages && !messagesLoading) {
      loadMoreMessages();
    }
  }, [hasMoreMessages, messagesLoading]);

  if (!activeChat || !activeChatDetails) return null;

  const isGroup = activeChatDetails.type === 'group';
  const chatName = isGroup ? activeChatDetails.name : activeChatDetails.other_user?.display_name;
  const chatAvatar = isGroup ? activeChatDetails.avatar_url : activeChatDetails.other_user?.avatar_url;

  // Group messages by date
  const groupedMessages = {};
  messages.forEach(msg => {
    if (msg.is_deleted && !msg.content) return;
    const date = new Date(msg.created_at).toLocaleDateString();
    if (!groupedMessages[date]) groupedMessages[date] = [];
    groupedMessages[date].push(msg);
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <ChatHeader
        chat={activeChatDetails}
        name={chatName}
        avatar={chatAvatar}
        isGroup={isGroup}
      />

      {/* Messages area */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className={`flex-1 overflow-y-auto px-4 md:px-16 py-2 chat-bg-light dark:chat-bg-dark no-scrollbar relative`}
      >
        {messagesLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="bg-light-panel dark:bg-whatsapp-outgoing px-4 py-2 rounded-lg shadow-sm">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isGroup ? 'No messages in this group yet' : 'No messages yet. Say hello! 👋'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {Object.entries(groupedMessages).map(([date, msgs]) => (
              <div key={date}>
                {/* Date separator */}
                <div className="flex items-center justify-center my-3">
                  <span className="px-3 py-1 bg-light-panel dark:bg-whatsapp-outgoing rounded-lg shadow-sm text-xs text-gray-500 dark:text-gray-400">
                    {formatDateLabel(date)}
                  </span>
                </div>

                {/* Messages */}
                {msgs.map((msg, idx) => {
                  const prevMsg = idx > 0 ? msgs[idx - 1] : null;
                  const isConsecutive = prevMsg && prevMsg.sender_id === msg.sender_id &&
                    new Date(msg.created_at) - new Date(prevMsg.created_at) < 60000;

                  return (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isOwn={msg.sender_id === user?.id}
                      isConsecutive={isConsecutive}
                      showSender={isGroup && !isConsecutive}
                    />
                  );
                })}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Scroll to bottom button */}
        <AnimatePresence>
          {showScrollBtn && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="absolute bottom-4 right-4 md:right-20 w-10 h-10 bg-light-panel dark:bg-whatsapp-panel rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-whatsapp-hover"
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Typing indicator */}
      <TypingIndicator chatId={activeChat} />

      {/* Reply preview */}
      <AnimatePresence>
        {replyTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-light-border dark:border-whatsapp-border"
          >
            <div className="flex items-center gap-2 px-4 py-2 bg-light-bg dark:bg-whatsapp-dark">
              <div className="w-1 h-8 bg-primary-500 rounded-full" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-primary-500 font-medium">
                  {replyTo.sender_id === user?.id ? 'You' : replyTo.sender_name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{replyTo.content}</p>
              </div>
              <button
                onClick={() => setReplyTo(null)}
                className="p-1 hover:bg-light-hover dark:hover:bg-whatsapp-hover rounded-full"
              >
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit preview */}
      <AnimatePresence>
        {editingMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-light-border dark:border-whatsapp-border"
          >
            <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20">
              <svg className="w-4 h-4 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <p className="text-xs text-yellow-600 flex-1">Editing message</p>
              <button onClick={() => setEditingMessage(null)} className="text-xs text-yellow-600 hover:text-yellow-700">
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <MessageInput />
    </div>
  );
}

function formatDateLabel(dateStr) {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}
