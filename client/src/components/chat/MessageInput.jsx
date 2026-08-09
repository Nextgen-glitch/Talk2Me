import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import { REACTION_EMOJIS } from '../../types';

export default function MessageInput() {
  const {
    activeChat, sendMessage, editMessage, startTyping, stopTyping,
    replyTo, setReplyTo, editingMessage, setEditingMessage,
    showEmojiPicker, setShowEmojiPicker, showAttachmentMenu, setShowAttachmentMenu,
    sendFileMessage, user,
  } = useStore();

  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const docInputRef = useRef(null);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content);
      inputRef.current?.focus();
    }
  }, [editingMessage]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed && !editingMessage) return;

    if (editingMessage) {
      editMessage(editingMessage.id, trimmed, activeChat);
      setText('');
      return;
    }

    // Detect message type
    let msgType = 'text';
    let content = trimmed;

    // Check for GIF URLs
    if (trimmed.match(/\.(gif|GIF)(\?|$)/)) {
      msgType = 'gif';
    }

    sendMessage(content, msgType);
    setText('');
    stopTyping();
    inputRef.current?.focus();
  }, [text, activeChat, editingMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e) => {
    setText(e.target.value);
    // Typing indicator
    if (e.target.value.trim()) {
      startTyping();
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => stopTyping(), 3000);
    } else {
      stopTyping();
    }
  };

  const handleFileSelect = async (e, messageType) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat) return;

    try {
      const formData = new FormData();
      formData.append('content', '');
      formData.append('message_type', messageType);
      formData.append('media', file);

      const response = await fetch(`/api/messages/${activeChat}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('talk2me_token')}`,
        },
        body: formData,
      });

      if (response.ok) {
        // Socket will broadcast the message
        setShowAttachmentMenu(false);
      }
    } catch (err) {
      console.error('File upload error:', err);
    }

    e.target.value = '';
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], 'voice_note.webm', { type: 'audio/webm' });

        try {
          const formData = new FormData();
          formData.append('content', '');
          formData.append('message_type', 'voice_note');
          formData.append('media_duration', recordingDuration.toString());
          formData.append('media', file);

          await fetch(`/api/messages/${activeChat}`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('talk2me_token')}`,
            },
            body: formData,
          });
        } catch (err) {
          console.error('Voice note upload error:', err);
        }
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setRecordingDuration(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingDuration(d => d + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);
    }
  };

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Emoji data
  const quickEmojis = ['😀', '😂', '❤️', '👍', '🎉', '🔥', '😍', '🤔', '😢', '🙏', '💯', '✨'];

  return (
    <div className="bg-light-panel dark:bg-whatsapp-panel border-t border-light-border dark:border-whatsapp-border">
      {/* Emoji picker */}
      <AnimatePresence>
        {showEmojiPicker && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-light-border dark:border-whatsapp-border overflow-hidden"
          >
            <div className="p-3">
              <div className="grid grid-cols-8 gap-2">
                {quickEmojis.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => { setText(text + emoji); inputRef.current?.focus(); }}
                    className="w-10 h-10 flex items-center justify-center text-2xl hover:bg-light-hover dark:hover:bg-whatsapp-hover rounded-lg transition-transform hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
                {[
                  '😊','😇','🥰','😍','🤩','😘','😗','😚','😋','😛','🤪','😝',
                  '🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒',
                  '🙄','😬','😮','😯','😲','😳','🥺','😢','😭','😤','😠','😡',
                  '🤬','😈','👿','💀','☠️','💩','🤡','👹','👺','👻','👽','👾',
                  '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕',
                  '👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇',
                  '🎉','🎊','🎈','🎁','🏆','🥇','⭐','🌟','✨','💫','🔥','💥',
                  '🎵','🎶','🎤','🎧','🎸','🎹','🥁','🎺','🎻','🎬','🎮','🎯',
                ].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => { setText(text + emoji); inputRef.current?.focus(); }}
                    className="w-10 h-10 flex items-center justify-center text-xl hover:bg-light-hover dark:hover:bg-whatsapp-hover rounded-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachment menu */}
      <AnimatePresence>
        {showAttachmentMenu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-light-border dark:border-whatsapp-border overflow-hidden"
          >
            <div className="grid grid-cols-4 gap-3 p-4">
              <AttachButton icon="📷" label="Photo" color="bg-purple-500" onClick={() => imageInputRef.current?.click()} />
              <AttachButton icon="🎬" label="Video" color="bg-pink-500" onClick={() => videoInputRef.current?.click()} />
              <AttachButton icon="📄" label="Document" color="bg-blue-500" onClick={() => docInputRef.current?.click()} />
              <AttachButton icon="🎤" label="Voice" color="bg-green-500" onClick={() => { startRecording(); setShowAttachmentMenu(false); }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden file inputs */}
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, 'image')} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => handleFileSelect(e, 'video')} />
      <input ref={docInputRef} type="file" className="hidden" onChange={(e) => handleFileSelect(e, 'document')} />

      {/* Input row */}
      <div className="flex items-end gap-2 px-4 py-2">
        {isRecording ? (
          // Recording mode
          <div className="flex-1 flex items-center gap-3">
            <button
              onClick={stopRecording}
              className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <rect x="5" y="5" width="10" height="10" rx="2" />
              </svg>
            </button>
            <div className="flex-1 flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm text-red-500 font-medium">{formatDuration(recordingDuration)}</span>
              <div className="flex-1 h-1 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min((recordingDuration / 60) * 100, 100)}%` }} />
              </div>
            </div>
            <button
              onClick={() => { setIsRecording(false); clearInterval(recordingIntervalRef.current); if (mediaRecorderRef.current) { mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop()); } }}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <>
            {/* Emoji button */}
            <button
              onClick={() => { setShowEmojiPicker(!showEmojiPicker); setShowAttachmentMenu(false); }}
              className={`p-2 rounded-full transition-colors ${showEmojiPicker ? 'text-primary-500' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            {/* Attach button */}
            <button
              onClick={() => { setShowAttachmentMenu(!showAttachmentMenu); setShowEmojiPicker(false); }}
              className={`p-2 rounded-full transition-colors ${showAttachmentMenu ? 'text-primary-500' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.829 2.829l6.414-6.586a4 4 0 00-5.658-5.658l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>

            {/* Text input */}
            <div className="flex-1">
              <textarea
                ref={inputRef}
                value={text}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={editingMessage ? 'Edit message...' : replyTo ? 'Reply...' : 'Type a message'}
                rows={1}
                className="w-full max-h-32 px-4 py-2.5 rounded-xl bg-light-input dark:bg-whatsapp-input text-sm text-whatsapp-dark dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none resize-none overflow-y-auto"
                style={{ minHeight: '40px' }}
                onInput={(e) => {
                  e.target.style.height = '40px';
                  e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                }}
              />
            </div>

            {/* Send / Voice button */}
            {text.trim() || editingMessage ? (
              <button
                onClick={handleSend}
                className="w-10 h-10 rounded-full bg-primary-500 hover:bg-primary-600 flex items-center justify-center text-white transition-all active:scale-95"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.5A1 1 0 009 15.5V9.707l5.725 1.409a1 1 0 001.169-1.409l-7-14z" />
                </svg>
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="w-10 h-10 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover flex items-center justify-center text-gray-500 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function AttachButton({ icon, label, color, onClick }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 group">
      <div className={`w-12 h-12 ${color} rounded-full flex items-center justify-center text-xl group-hover:scale-110 transition-transform shadow-sm`}>
        {icon}
      </div>
      <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
    </button>
  );
}
