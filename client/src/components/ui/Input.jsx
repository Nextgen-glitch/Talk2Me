import React from 'react';

export function Input({ icon, className = '', error, ...props }) {
  return (
    <div className="w-full">
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
        <input
          className={`w-full rounded-lg border border-whatsapp-border dark:border-whatsapp-border
            bg-light-input dark:bg-whatsapp-input
            text-whatsapp-dark dark:text-white
            placeholder-gray-400 dark:placeholder-gray-500
            px-4 py-2.5 text-sm outline-none
            focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20
            transition-all duration-150
            ${icon ? 'pl-10' : ''}
            ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
            ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function TextArea({ className = '', ...props }) {
  return (
    <textarea
      className={`w-full rounded-lg border border-whatsapp-border dark:border-whatsapp-border
        bg-light-input dark:bg-whatsapp-input
        text-whatsapp-dark dark:text-white
        placeholder-gray-400 dark:placeholder-gray-500
        px-4 py-2.5 text-sm outline-none resize-none
        focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20
        transition-all duration-150 ${className}`}
      {...props}
    />
  );
}
