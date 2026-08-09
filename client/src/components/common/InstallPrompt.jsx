import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Show after a short delay so the page loads first
      setTimeout(() => setShow(true), 3000);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Also check if already installed
    window.addEventListener('appinstalled', () => {
      setShow(false);
      setDeferredPrompt(null);
    });

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShow(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-sm z-50"
        >
          <div className="bg-white dark:bg-whatsapp-panel rounded-2xl shadow-2xl border border-light-border dark:border-whatsapp-border p-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.05-.67.175-.168.221-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334-.145.047-.31.07-.471-.048-.168-.168-.639-.925-.784-1.085-.145-.16-.31-.233-.506-.1-.296.149-1.26.61-2.393.726-.927.124-1.878-.052-2.82-.334-.145-.047-.31-.07-.471.048-.168.168-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334z"/>
                  <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/>
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-whatsapp-dark dark:text-white">Install Talk2Me</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Add to your home screen for a faster, app-like experience
                </p>
              </div>
              <button
                onClick={() => setShow(false)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-whatsapp-hover text-gray-400"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleInstall}
                className="flex-1 py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium rounded-xl transition-all active:scale-95"
              >
                Install App
              </button>
              <button
                onClick={() => setShow(false)}
                className="flex-1 py-2 bg-gray-100 dark:bg-whatsapp-hover text-whatsapp-dark dark:text-white text-sm font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-whatsapp-input transition-colors"
              >
                Not Now
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
