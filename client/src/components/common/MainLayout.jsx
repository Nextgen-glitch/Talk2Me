import React from 'react';
import useStore from '../../store';
import ChatSidebar from '../sidebar/ChatSidebar';
import ChatView from '../chat/ChatView';
import WelcomeScreen from '../chat/WelcomeScreen';
import SettingsPage from '../../app/settings/SettingsPage';
import { StatusCreator } from '../../app/status/StatusViewer';
import StatusViewer from '../../app/status/StatusViewer';
import ContactInfoPanel from '../../app/profile/ProfilePage';
import ForwardModal from '../chat/ForwardModal';
import AdminPage from '../../app/admin/AdminPage';

export default function MainLayout() {
  const {
    activeChat, showSettings, showStatusCreate, showContactInfo,
    showForwardModal, setShowForwardModal, showStatusViewer, theme,
    user
  } = useStore();

  if (showSettings && !activeChat) {
    // Check if it's admin settings
    const url = window.location.pathname;
    return <SettingsPage />;
  }

  return (
    <div className={`h-screen w-screen flex ${theme === 'dark' ? 'dark' : ''}`}>
      <div className="h-full flex bg-light-bg dark:bg-whatsapp-dark w-full">
        {/* Sidebar */}
        <div className={`${activeChat ? 'hidden md:flex' : 'flex'} w-full md:w-[420px] lg:w-[440px] xl:w-[480px] flex-shrink-0 flex-col h-full border-r border-light-border dark:border-whatsapp-border`}>
          <ChatSidebar />
        </div>

        {/* Main content area */}
        <div className={`${!activeChat ? 'hidden md:flex' : 'flex'} flex-1 flex-col h-full`}>
          {activeChat ? (
            <ChatView />
          ) : (
            <WelcomeScreen />
          )}
        </div>
      </div>

      {/* Modals / Overlays */}
      {showStatusCreate && (
        <StatusCreator onClose={() => useStore.setState({ showStatusCreate: false })} />
      )}

      {showStatusViewer && (
        <StatusViewer onClose={() => useStore.setState({ showStatusViewer: null })} />
      )}

      {showContactInfo && activeChat && (
        <ContactInfoPanel onClose={() => useStore.setState({ showContactInfo: false })} />
      )}

      {showForwardModal && (
        <ForwardModal
          message={showForwardModal}
          onClose={() => setShowForwardModal(null)}
        />
      )}
    </div>
  );
}
