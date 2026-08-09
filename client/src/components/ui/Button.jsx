import React from 'react';

export function Button({ children, variant = 'primary', size = 'md', className = '', disabled, ...props }) {
  const variants = {
    primary: 'bg-primary-500 hover:bg-primary-600 text-white',
    secondary: 'bg-transparent hover:bg-whatsapp-hover text-whatsapp-dark dark:text-white border border-whatsapp-border dark:border-whatsapp-border',
    ghost: 'bg-transparent hover:bg-whatsapp-hover dark:hover:bg-whatsapp-hover text-gray-600 dark:text-gray-300',
    danger: 'bg-red-500 hover:bg-red-600 text-white',
    success: 'bg-green-500 hover:bg-green-600 text-white',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      className={`rounded-lg font-medium transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ children, className = '', active, ...props }) {
  return (
    <button
      className={`p-2 rounded-full transition-colors duration-150
        ${active ? 'bg-primary-500/20 text-primary-500' : 'hover:bg-whatsapp-hover dark:hover:bg-whatsapp-hover text-gray-500 dark:text-gray-400'}
        ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
