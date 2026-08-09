import React from 'react';
import useStore from '../../store';

export default function WelcomeScreen() {
  const { theme } = useStore();

  return (
    <div className="h-full flex flex-col items-center justify-center chat-bg-light dark:chat-bg-dark">
      <div className="flex flex-col items-center gap-6 max-w-md text-center px-4">
        <div className="w-24 h-24 rounded-full bg-primary-500/10 flex items-center justify-center">
          <svg className="w-12 h-12 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-1.022L3 21l1.022-5.745A9.863 9.863 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h1 className="text-2xl font-light text-whatsapp-dark dark:text-white">Talk2Me Web</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Send and receive messages without keeping your phone online.
          <br />
          Use Talk2Me on up to 4 linked devices and 1 phone at the same time.
        </p>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          End-to-end encrypted
        </div>
      </div>
    </div>
  );
}
