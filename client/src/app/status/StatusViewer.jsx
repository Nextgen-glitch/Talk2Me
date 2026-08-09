import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import Avatar from '../../components/ui/Avatar';

export default function StatusViewer({ onClose }) {
  const { showStatusViewer, viewStatus } = useStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);
  const DURATION = 5000; // 5 seconds per status

  const data = showStatusViewer;
  if (!data || !data.statuses?.length) return null;

  const statuses = data.statuses;
  const currentStatus = statuses[currentIndex];

  useEffect(() => {
    if (!currentStatus) return;

    // Mark as viewed
    viewStatus(currentStatus.id);

    // Auto-progress
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const p = Math.min((elapsed / DURATION) * 100, 100);
      setProgress(p);

      if (p >= 100) {
        clearInterval(timerRef.current);
        if (currentIndex < statuses.length - 1) {
          setCurrentIndex(prev => prev + 1);
          setProgress(0);
        } else {
          onClose();
        }
      }
    }, 50);

    return () => clearInterval(timerRef.current);
  }, [currentIndex]);

  const handleTap = (e) => {
    const x = e.clientX;
    const width = window.innerWidth;
    if (x < width / 3) {
      // Previous
      if (currentIndex > 0) {
        setCurrentIndex(prev => prev - 1);
        setProgress(0);
      }
    } else {
      // Next
      if (currentIndex < statuses.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setProgress(0);
      } else {
        onClose();
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
      onClick={handleTap}
    >
      {/* Progress bars */}
      <div className="absolute top-4 left-4 right-4 flex gap-1 z-10">
        {statuses.map((_, i) => (
          <div key={i} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all"
              style={{
                width: i < currentIndex ? '100%' : i === currentIndex ? `${progress}%` : '0%',
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-8 left-4 right-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <Avatar src={data.user.avatar_url} name={data.user.display_name} size={36} />
          <div>
            <p className="text-sm font-medium text-white">{data.user.display_name}</p>
            <p className="text-xs text-white/60">{new Date(currentStatus?.created_at).toLocaleTimeString()}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-white/60 hover:text-white">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Status content */}
      {currentStatus?.status_type === 'text' ? (
        <div
          className="flex items-center justify-center w-full h-full p-8"
          style={{ backgroundColor: currentStatus.background_color || '#25D366' }}
        >
          <p
            className="text-2xl font-medium text-center"
            style={{ color: currentStatus.text_color || '#ffffff', fontFamily: currentStatus.font_style }}
          >
            {currentStatus.content}
          </p>
        </div>
      ) : currentStatus?.status_type === 'image' ? (
        <div className="flex items-center justify-center w-full h-full">
          <img src={currentStatus.media_url} alt="" className="max-w-full max-h-full object-contain" />
        </div>
      ) : null}
    </motion.div>
  );
}

export function StatusCreator({ onClose }) {
  const { createStatus } = useStore();
  const [type, setType] = useState('text');
  const [text, setText] = useState('');
  const [bgColor, setBgColor] = useState('#25D366');
  const [textColor, setTextColor] = useState('#ffffff');
  const [fontStyle, setFontStyle] = useState('normal');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);

  const colors = [
    '#25D366', '#128C7E', '#075E54', '#34B7F1', '#00A884',
    '#5B61B9', '#D4477E', '#E8A43A', '#3B82F6', '#8B5CF6',
    '#EF4444', '#F59E0B', '#10B981', '#6366F1', '#EC4899',
  ];

  const handleMediaChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setType(file.type.startsWith('video') ? 'video' : 'image');
    }
  };

  const handlePost = async () => {
    try {
      await createStatus({
        status_type: type,
        content: text,
        background_color: bgColor,
        text_color: textColor,
        font_style: fontStyle,
        media: mediaFile,
      });
      onClose();
    } catch (err) {
      console.error('Status creation error:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 z-50 bg-whatsapp-dark flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-whatsapp-panel">
        <button onClick={onClose} className="text-gray-400">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h3 className="text-lg font-semibold text-white">Create Status</h3>
        <button
          onClick={handlePost}
          disabled={!text && !mediaFile}
          className="px-4 py-1.5 bg-primary-500 text-white rounded-lg text-sm disabled:opacity-50"
        >
          Post
        </button>
      </div>

      {/* Preview area */}
      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {type === 'text' ? (
          <div
            className="w-full h-full flex items-center justify-center p-8"
            style={{ backgroundColor: bgColor }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a status..."
              className="w-full h-full bg-transparent text-center text-2xl font-medium outline-none resize-none"
              style={{ color: textColor, fontFamily: fontStyle }}
              autoFocus
            />
          </div>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center bg-black">
            {mediaPreview && (
              type === 'video' ? (
                <video src={mediaPreview} className="max-w-full max-h-full" controls />
              ) : (
                <img src={mediaPreview} alt="" className="max-w-full max-h-full object-contain" />
              )
            )}
            <label className="absolute bottom-4 right-4 w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center cursor-pointer shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0118.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <input type="file" accept="image/*,video/*" className="hidden" onChange={handleMediaChange} />
            </label>
          </div>
        )}
      </div>

      {/* Controls (for text status) */}
      {type === 'text' && (
        <div className="px-4 py-3 bg-whatsapp-panel space-y-3">
          {/* Color picker */}
          <div className="flex gap-2 flex-wrap">
            {colors.map(c => (
              <button
                key={c}
                onClick={() => setBgColor(c)}
                className={`w-8 h-8 rounded-full ${bgColor === c ? 'ring-2 ring-white ring-offset-2 ring-offset-whatsapp-panel' : ''}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          {/* Text color & font */}
          <div className="flex gap-2">
            <button
              onClick={() => setTextColor(textColor === '#ffffff' ? '#000000' : '#ffffff')}
              className="px-3 py-1.5 rounded-lg bg-whatsapp-input text-sm text-white"
            >
              {textColor === '#ffffff' ? '⬜ White' : '⬛ Black'}
            </button>
            {['normal', 'serif', 'monospace'].map(f => (
              <button
                key={f}
                onClick={() => setFontStyle(f)}
                className={`px-3 py-1.5 rounded-lg text-sm ${fontStyle === f ? 'bg-primary-500 text-white' : 'bg-whatsapp-input text-gray-300'}`}
                style={{ fontFamily: f }}
              >
                Aa
              </button>
            ))}
          </div>

          {/* Media upload */}
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-whatsapp-input cursor-pointer">
            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm text-gray-400">Add photo/video</span>
            <input type="file" accept="image/*,video/*" className="hidden" onChange={handleMediaChange} />
          </label>
        </div>
      )}
    </motion.div>
  );
}
