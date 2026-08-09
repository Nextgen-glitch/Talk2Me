import React, { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import useStore from './store';
import AuthPage from './app/auth/AuthPage';
import MainLayout from './components/common/MainLayout';
import LoadingScreen from './components/ui/LoadingScreen';
import InstallPrompt from './components/common/InstallPrompt';

export default function App() {
  const { isAuthenticated, authLoading, theme, initialize } = useStore();

  useEffect(() => {
    // Apply initial theme
    const savedTheme = localStorage.getItem('talk2me_theme') || 'dark';
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    initialize();
  }, []);

  if (authLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className={`h-screen w-screen overflow-hidden ${theme === 'dark' ? 'dark' : ''}`}>
      {isAuthenticated ? <MainLayout /> : <AuthPage />}
      <InstallPrompt />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: theme === 'dark' ? '#233138' : '#ffffff',
            color: theme === 'dark' ? '#e9edef' : '#111b21',
            borderRadius: '8px',
            fontSize: '14px',
          },
        }}
      />
    </div>
  );
}
