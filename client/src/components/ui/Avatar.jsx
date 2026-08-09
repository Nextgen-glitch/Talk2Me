import React from 'react';
import { getInitials, getAvatarColor } from '../../lib/utils';

export default function Avatar({ src, name, size = 40, online, className = '', onClick }) {
  const initials = getInitials(name);
  const color = getAvatarColor(name);

  const sizeClasses = {
    24: 'w-6 h-6 text-[8px]',
    28: 'w-7 h-7 text-[9px]',
    32: 'w-8 h-8 text-[10px]',
    36: 'w-9 h-9 text-[11px]',
    40: 'w-10 h-10 text-xs',
    44: 'w-11 h-11 text-sm',
    48: 'w-12 h-12 text-sm',
    56: 'w-14 h-14 text-base',
    64: 'w-16 h-16 text-lg',
    80: 'w-20 h-20 text-xl',
    96: 'w-24 h-24 text-2xl',
    120: 'w-30 h-30 text-3xl',
  };

  const sizeClass = sizeClasses[size] || `w-10 h-10 text-xs`;

  return (
    <div
      className={`relative flex-shrink-0 ${className}`}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : {}}
    >
      {src ? (
        <img
          src={src}
          alt={name || ''}
          className={`${sizeClass} rounded-full object-cover`}
          onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
        />
      ) : null}
      <div
        className={`${sizeClass} rounded-full flex items-center justify-center font-medium ${src ? 'hidden' : ''}`}
        style={{ backgroundColor: color, color: '#fff' }}
      >
        {initials}
      </div>
      {online !== undefined && (
        <div
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2
            ${online ? 'bg-green-500' : 'bg-gray-400'}
            dark:border-whatsapp-panel border-light-panel`}
        />
      )}
    </div>
  );
}
