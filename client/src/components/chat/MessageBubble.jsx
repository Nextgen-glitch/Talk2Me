import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../ui/Avatar';
import { formatMessageTime, formatDuration, formatFileSize, cn } from '../../lib/utils';
import { REACTION_EMOJIS, MESSAGE_TYPES } from '../../types';

export default function MessageBubble({ message, isOwn, isConsecutive, showSender }) {
  const { user, setReplyTo, setEditingMessage, deleteMessage, addReaction, setShowForwardModal, activeChat } = useStore();
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);

  if (message.is_deleted) {
    return (
      <div className={cn('flex mb-1', isOwn ? 'justify-end' : 'justify-start')}>
        <div className={cn(
          'max-w-[75%] md:max-w-[60%] px-3 py-2 rounded-lg',
          isOwn
            ? 'bg-light-outgoing dark:bg-whatsapp-outgoing rounded-tr-none'
            : 'bg-light-incoming dark:bg-whatsapp-incoming rounded-tl-none',
          !isConsecutive ? 'mt-2' : ''
        )}>
          <p className="text-xs text-gray-400 italic">🚫 This message was deleted</p>
        </div>
      </div>
    );
  }

  const isSystem = message.message_type === MESSAGE_TYPES.SYSTEM;

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="px-3 py-1 bg-light-panel/80 dark:bg-whatsapp-panel/80 rounded-lg text-xs text-gray-500">
          {message.content}
        </span>
      </div>
    );
  }

  const time = formatMessageTime(message.created_at);

  const handleContextMenu = (e) => {
    e.preventDefault();
    setShowContextMenu(true);
  };

  return (
    <div
      className={cn('flex mb-0.5', isOwn ? 'justify-end' : 'justify-start')}
      onContextMenu={handleContextMenu}
    >
      <div
        className={cn(
          'relative max-w-[75%] md:max-w-[60%] group',
          !isConsecutive ? 'mt-2' : ''
        )}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => { setShowActions(false); setShowReactions(false); }}
      >
        {/* Sender name (for groups) */}
        {showSender && (
          <p className="text-xs font-medium text-primary-500 mb-0.5 ml-3">
            {message.sender_name}
          </p>
        )}

        {/* Message bubble */}
        <div
          className={cn(
            'px-2.5 py-1.5 rounded-lg shadow-sm',
            isOwn
              ? 'bg-light-outgoing dark:bg-whatsapp-outgoing'
              : 'bg-light-incoming dark:bg-whatsapp-incoming',
            !isConsecutive && (isOwn ? 'rounded-tr-sm' : 'rounded-tl-sm')
          )}
        >
          {/* Reply reference */}
          {message.reply_to_id && (
            <div className="mb-1.5 pl-2 border-l-2 border-primary-500 bg-primary-500/5 rounded-r px-2 py-1">
              <p className="text-xs font-medium text-primary-500">{message.reply_sender_name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{message.reply_content}</p>
            </div>
          )}

          {/* Forwarded label */}
          {message.forwarded_from_id && (
            <p className="text-xs text-gray-400 italic mb-1">Forwarded message</p>
          )}

          {/* Content */}
          <MessageContent message={message} isOwn={isOwn} />

          {/* Time + status */}
          <div className="flex items-center justify-end gap-1 mt-0.5 -mb-0.5">
            {message.is_edited && (
              <span className="text-[10px] text-gray-400">edited</span>
            )}
            <span className="text-[10px] text-gray-400">{time}</span>
            {isOwn && <MessageStatus message={message} />}
          </div>
        </div>

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className="flex flex-wrap gap-0.5 mt-0.5 ml-2">
            {message.reactions.map(r => (
              <button
                key={r.emoji}
                onClick={() => addReaction(message.id, r.emoji, activeChat)}
                className={cn(
                  'flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px]',
                  'bg-light-panel dark:bg-whatsapp-panel shadow-sm border border-light-border dark:border-whatsapp-border',
                  r.users?.some(u => u.user_id === user?.id) ? 'border-primary-500' : ''
                )}
              >
                <span>{r.emoji}</span>
                <span className="text-gray-500">{r.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Hover actions */}
        <AnimatePresence>
          {showActions && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                'absolute top-0 flex items-center gap-0.5 z-10',
                isOwn ? '-left-8' : '-right-8'
              )}
            >
              {/* Reaction quick action */}
              <button
                onClick={() => setShowReactions(!showReactions)}
                className="w-7 h-7 rounded-full bg-light-panel dark:bg-whatsapp-panel shadow flex items-center justify-center hover:bg-light-hover dark:hover:bg-whatsapp-hover text-sm"
              >
                😊
              </button>

              {/* Reply */}
              <button
                onClick={() => setReplyTo(message)}
                className="w-7 h-7 rounded-full bg-light-panel dark:bg-whatsapp-panel shadow flex items-center justify-center hover:bg-light-hover dark:hover:bg-whatsapp-hover"
              >
                <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              </button>

              {/* More */}
              <button
                onClick={() => setShowContextMenu(true)}
                className="w-7 h-7 rounded-full bg-light-panel dark:bg-whatsapp-panel shadow flex items-center justify-center hover:bg-light-hover dark:hover:bg-whatsapp-hover"
              >
                <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reaction picker */}
        <AnimatePresence>
          {showReactions && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              className={cn(
                'absolute z-20 flex gap-0.5 p-1 rounded-full shadow-xl',
                'bg-light-panel dark:bg-whatsapp-panel border border-light-border dark:border-whatsapp-border',
                isOwn ? 'right-0' : 'left-0',
                'bottom-full mb-1'
              )}
            >
              {REACTION_EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => { addReaction(message.id, emoji, activeChat); setShowReactions(false); }}
                  className="w-8 h-8 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover flex items-center justify-center text-base transition-transform hover:scale-125"
                >
                  {emoji}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Context menu */}
        <AnimatePresence>
          {showContextMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowContextMenu(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  'absolute z-50 w-44 py-1 rounded-lg shadow-xl',
                  'bg-white dark:bg-whatsapp-hover border border-light-border dark:border-whatsapp-border',
                  isOwn ? 'right-0' : 'left-0',
                  'top-full mt-1'
                )}
              >
                <ContextButton label="Reply" icon="↩️" onClick={() => { setReplyTo(message); setShowContextMenu(false); }} />
                <ContextButton label="React" icon="😊" onClick={() => { setShowReactions(true); setShowContextMenu(false); }} />
                {isOwn && (
                  <ContextButton label="Edit" icon="✏️" onClick={() => { setEditingMessage(message); setShowContextMenu(false); }} />
                )}
                <ContextButton label="Forward" icon="↗️" onClick={() => { setShowForwardModal(message); setShowContextMenu(false); }} />
                <div className="my-1 border-t border-light-border dark:border-whatsapp-border" />
                <ContextButton label="Copy" icon="📋" onClick={() => { navigator.clipboard?.writeText(message.content); setShowContextMenu(false); }} />
                {isOwn && (
                  <ContextButton label="Delete" icon="🗑️" danger onClick={() => { deleteMessage(message.id, activeChat); setShowContextMenu(false); }} />
                )}
                <ContextButton label="Report" icon="🚩" danger onClick={() => setShowContextMenu(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function MessageContent({ message, isOwn }) {
  switch (message.message_type) {
    case MESSAGE_TYPES.IMAGE:
      return (
        <div className="rounded-lg overflow-hidden mb-1 max-w-[280px]">
          <img
            src={message.media_url}
            alt=""
            className="w-full h-auto max-h-[300px] object-cover cursor-pointer"
            loading="lazy"
          />
          {message.content && <p className="text-sm text-whatsapp-dark dark:text-white mt-1">{message.content}</p>}
        </div>
      );

    case MESSAGE_TYPES.VIDEO:
      return (
        <div className="rounded-lg overflow-hidden mb-1 max-w-[280px]">
          <video
            src={message.media_url}
            controls
            className="w-full max-h-[300px]"
            preload="metadata"
          />
          {message.content && <p className="text-sm text-whatsapp-dark dark:text-white mt-1">{message.content}</p>}
        </div>
      );

    case MESSAGE_TYPES.VOICE_NOTE:
    case MESSAGE_TYPES.AUDIO:
      return (
        <div className="flex items-center gap-2 min-w-[200px]">
          <AudioPlayer url={message.media_url} duration={message.media_duration} />
        </div>
      );

    case MESSAGE_TYPES.DOCUMENT:
      return (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-black/5 dark:bg-white/5">
          <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div className="min-w-0">
            <p className="text-sm text-whatsapp-dark dark:text-white truncate">{message.content || 'Document'}</p>
            <p className="text-xs text-gray-400">{formatFileSize(message.media_size)}</p>
          </div>
        </div>
      );

    case MESSAGE_TYPES.GIF:
      return (
        <div className="rounded-lg overflow-hidden mb-1 max-w-[280px]">
          <img src={message.media_url} alt="GIF" className="w-full" />
        </div>
      );

    case MESSAGE_TYPES.STICKER:
      return (
        <div className="max-w-[160px]">
          <img src={message.media_url} alt="Sticker" className="w-full" />
        </div>
      );

    default:
      return (
        <p className="text-sm text-whatsapp-dark dark:text-white whitespace-pre-wrap break-words">
          {message.content}
        </p>
      );
  }
}

function AudioPlayer({ url, duration }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  return (
    <div className="flex items-center gap-2 w-full">
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
          }
        }}
        onEnded={() => { setPlaying(false); setProgress(0); }}
      />
      <button onClick={togglePlay} className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white flex-shrink-0">
        {playing ? (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
        )}
      </button>
      <div className="flex-1">
        <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
          <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-[10px] text-gray-400 mt-0.5">{formatDuration(duration)}</p>
      </div>
    </div>
  );
}

function MessageStatus({ message }) {
  // Simplified read receipt: single check = sent, double check = delivered, blue double = read
  return (
    <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 16 11" fill="none">
      <path d="M11.071 1.321a.75.75 0 01.108 1.057l-5 6a.75.75 0 01-1.057.108l-2.5-2a.75.75 0 111.056-1.072l1.971 1.577 4.472-5.365a.75.75 0 011.057-.108z" fill="currentColor" />
      <path d="M14.071 1.321a.75.75 0 01.108 1.057l-5 6a.75.75 0 01-1.057.108l-.5-.4a.75.75 0 111.056-1.072l.471.377 4.472-5.365a.75.75 0 011.057-.108z" fill="currentColor" />
    </svg>
  );
}

function ContextButton({ label, icon, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-light-hover dark:hover:bg-whatsapp-hover',
        danger ? 'text-red-500' : 'text-whatsapp-dark dark:text-white'
      )}
    >
      <span className="text-sm">{icon}</span>
      {label}
    </button>
  );
}
