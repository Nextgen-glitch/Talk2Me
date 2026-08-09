import React, { useState, useEffect } from 'react';
import useStore from '../../store';
import Avatar from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { formatRelative } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, theme, setTheme, settings, updateSettings, logout, updateProfile } = useStore();
  const [activeSection, setActiveSection] = useState('profile');
  const [editMode, setEditMode] = useState(false);
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const handleSaveProfile = async () => {
    try {
      await updateProfile({
        display_name: displayName,
        bio,
        phone,
        avatar: avatarFile,
      });
      setEditMode(false);
      setAvatarFile(null);
      setAvatarPreview(null);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const sections = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'privacy', label: 'Privacy', icon: '🔒' },
    { id: 'appearance', label: 'Appearance', icon: '🎨' },
    { id: 'security', label: 'Security', icon: '🛡️' },
    { id: 'storage', label: 'Storage', icon: '💾' },
    { id: 'about', label: 'About', icon: 'ℹ️' },
  ];

  return (
    <div className="h-screen w-screen flex bg-light-bg dark:bg-whatsapp-dark">
      {/* Settings sidebar */}
      <div className="w-80 bg-light-panel dark:bg-whatsapp-panel border-r border-light-border dark:border-whatsapp-border flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-light-border dark:border-whatsapp-border">
          <button
            onClick={() => useStore.setState({ showSettings: false })}
            className="p-1.5 rounded-full hover:bg-light-hover dark:hover:bg-whatsapp-hover"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-lg font-semibold text-whatsapp-dark dark:text-white">Settings</h2>
        </div>

        <div className="flex-1 overflow-y-auto">
          {sections.map(s => (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors
                ${activeSection === s.id ? 'bg-light-hover dark:bg-whatsapp-hover text-primary-500' : 'text-whatsapp-dark dark:text-white hover:bg-light-hover dark:hover:bg-whatsapp-hover'}`}
            >
              <span className="text-lg">{s.icon}</span>
              {s.label}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-light-border dark:border-whatsapp-border">
          <Button variant="danger" onClick={logout} className="w-full">Log Out</Button>
        </div>
      </div>

      {/* Settings content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeSection === 'profile' && (
          <ProfileSection
            user={user}
            editMode={editMode}
            setEditMode={setEditMode}
            displayName={displayName}
            setDisplayName={setDisplayName}
            bio={bio}
            setBio={setBio}
            phone={phone}
            setPhone={setPhone}
            avatarFile={avatarFile}
            setAvatarFile={setAvatarFile}
            avatarPreview={avatarPreview}
            setAvatarPreview={setAvatarPreview}
            handleAvatarChange={handleAvatarChange}
            handleSaveProfile={handleSaveProfile}
          />
        )}
        {activeSection === 'notifications' && (
          <NotificationSection settings={settings} updateSettings={updateSettings} />
        )}
        {activeSection === 'privacy' && (
          <PrivacySection settings={settings} updateSettings={updateSettings} />
        )}
        {activeSection === 'appearance' && (
          <AppearanceSection theme={theme} setTheme={setTheme} settings={settings} updateSettings={updateSettings} />
        )}
        {activeSection === 'security' && (
          <SecuritySection settings={settings} updateSettings={updateSettings} />
        )}
        {activeSection === 'storage' && (
          <StorageSection settings={settings} updateSettings={updateSettings} />
        )}
        {activeSection === 'about' && <AboutSection />}
      </div>
    </div>
  );
}

function ProfileSection({ user, editMode, setEditMode, displayName, setDisplayName, bio, setBio, phone, setPhone, avatarFile, setAvatarFile, avatarPreview, setAvatarPreview, handleAvatarChange, handleSaveProfile }) {
  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Profile</h3>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative">
          <Avatar
            src={avatarPreview || user?.avatar_url}
            name={user?.display_name}
            size={80}
          />
          {editMode && (
            <label className="absolute bottom-0 right-0 w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white cursor-pointer shadow-lg">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0118.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
          )}
        </div>
        <div>
          <p className="font-medium text-whatsapp-dark dark:text-white">{user?.display_name}</p>
          <p className="text-sm text-gray-500">@{user?.username}</p>
        </div>
      </div>

      {editMode ? (
        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Display Name</label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              className="w-full px-4 py-2.5 rounded-lg border border-whatsapp-border dark:border-whatsapp-border bg-light-input dark:bg-whatsapp-input text-sm text-whatsapp-dark dark:text-white outline-none focus:border-primary-500 resize-none"
              rows={3}
            />
            <p className="text-xs text-gray-400 mt-1">{bio.length}/200</p>
          </div>
          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400 mb-1 block">Phone</label>
            <Input value={phone || ''} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <Button onClick={handleSaveProfile}>Save</Button>
            <Button variant="ghost" onClick={() => setEditMode(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <InfoRow label="Display Name" value={user?.display_name} />
          <InfoRow label="Bio" value={user?.bio || 'Hey there! I am using Talk2Me'} />
          <InfoRow label="Phone" value={user?.phone || 'Not set'} />
          <InfoRow label="Email" value={user?.email} />
          <Button onClick={() => setEditMode(true)}>Edit Profile</Button>
        </div>
      )}
    </div>
  );
}

function NotificationSection({ settings, updateSettings }) {
  const items = [
    { key: 'notifications_enabled', label: 'Enable Notifications', desc: 'Receive push notifications' },
    { key: 'notification_sound', label: 'Notification Sound', desc: 'Play sound for new messages' },
    { key: 'notification_message', label: 'Message Notifications', desc: 'Notify for new messages' },
    { key: 'notification_group', label: 'Group Notifications', desc: 'Notify for group messages' },
    { key: 'notification_reaction', label: 'Reaction Notifications', desc: 'Notify for message reactions' },
    { key: 'notification_mention', label: 'Mention Notifications', desc: 'Notify when mentioned' },
    { key: 'notification_status', label: 'Status Notifications', desc: 'Notify for status updates' },
  ];

  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Notifications</h3>
      <div className="space-y-4">
        {items.map(item => (
          <ToggleRow
            key={item.key}
            label={item.label}
            desc={item.desc}
            value={settings[item.key] === 'true'}
            onChange={(v) => updateSettings({ [item.key]: String(v) })}
          />
        ))}
      </div>
    </div>
  );
}

function PrivacySection({ settings, updateSettings }) {
  const privacyOptions = ['everyone', 'contacts', 'nobody'];

  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Privacy</h3>
      <div className="space-y-4">
        <SelectRow label="Last Seen" value={settings.privacy_last_seen} options={privacyOptions} onChange={(v) => updateSettings({ privacy_last_seen: v })} />
        <SelectRow label="Profile Photo" value={settings.privacy_profile_photo} options={privacyOptions} onChange={(v) => updateSettings({ privacy_profile_photo: v })} />
        <SelectRow label="About" value={settings.privacy_about} options={privacyOptions} onChange={(v) => updateSettings({ privacy_about: v })} />
        <SelectRow label="Who Can Add to Groups" value={settings.privacy_groups} options={privacyOptions} onChange={(v) => updateSettings({ privacy_groups: v })} />
        <ToggleRow label="Read Receipts" desc="Show when you've read messages" value={settings.privacy_read_receipts === 'true'} onChange={(v) => updateSettings({ privacy_read_receipts: String(v) })} />
        <ToggleRow label="Typing Indicators" desc="Show when you're typing" value={settings.privacy_typing_indicators === 'true'} onChange={(v) => updateSettings({ privacy_typing_indicators: String(v) })} />
      </div>
    </div>
  );
}

function AppearanceSection({ theme, setTheme, settings, updateSettings }) {
  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Appearance</h3>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-whatsapp-dark dark:text-white mb-2 block">Theme</label>
          <div className="flex gap-3">
            {['light', 'dark'].map(t => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                  theme === t ? 'border-primary-500 bg-primary-500/5' : 'border-light-border dark:border-whatsapp-border'
                }`}
              >
                <div className={`w-full h-20 rounded-lg mb-2 ${t === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`} />
                <p className="text-sm font-medium text-whatsapp-dark dark:text-white capitalize">{t}</p>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-whatsapp-dark dark:text-white mb-2 block">Font Size</label>
          <input
            type="range"
            min="12"
            max="20"
            value={settings.appearance_font_size || '16'}
            onChange={(e) => updateSettings({ appearance_font_size: e.target.value })}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

function SecuritySection({ settings, updateSettings }) {
  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Security</h3>
      <div className="space-y-4">
        <ToggleRow label="Two-Factor Authentication" desc="Add extra security to your account" value={settings.security_two_factor === 'true'} onChange={(v) => updateSettings({ security_two_factor: String(v) })} />
      </div>
    </div>
  );
}

function StorageSection({ settings, updateSettings }) {
  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">Storage & Data</h3>
      <div className="space-y-4">
        <ToggleRow label="Auto-Download Photos" desc="Download photos automatically" value={settings.storage_auto_download_photos === 'true'} onChange={(v) => updateSettings({ storage_auto_download_photos: String(v) })} />
        <ToggleRow label="Auto-Download Videos" desc="Download videos automatically" value={settings.storage_auto_download_videos === 'true'} onChange={(v) => updateSettings({ storage_auto_download_videos: String(v) })} />
        <ToggleRow label="Auto-Download Documents" desc="Download documents automatically" value={settings.storage_auto_download_documents === 'true'} onChange={(v) => updateSettings({ storage_auto_download_documents: String(v) })} />
      </div>
    </div>
  );
}

function AboutSection() {
  return (
    <div className="max-w-lg">
      <h3 className="text-xl font-semibold text-whatsapp-dark dark:text-white mb-6">About Talk2Me</h3>
      <div className="space-y-3 text-sm text-gray-500 dark:text-gray-400">
        <p><strong className="text-whatsapp-dark dark:text-white">Talk2Me</strong> v1.0.0</p>
        <p>A modern, secure messaging platform built with love.</p>
        <p>🔒 End-to-end encrypted</p>
        <p>🚀 Real-time messaging</p>
        <p>📱 Mobile-first design</p>
        <p>🌙 Dark & Light mode</p>
        <p className="text-xs mt-4">© 2024 Talk2Me. All rights reserved.</p>
      </div>
    </div>
  );
}

// Shared components
function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-gray-400 uppercase">{label}</span>
      <span className="text-sm text-whatsapp-dark dark:text-white mt-0.5">{value}</span>
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="text-sm font-medium text-whatsapp-dark dark:text-white">{label}</p>
        {desc && <p className="text-xs text-gray-400">{desc}</p>}
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-11 h-6 rounded-full transition-all relative ${value ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'}`}
      >
        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${value ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

function SelectRow({ label, value, options, onChange }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm font-medium text-whatsapp-dark dark:text-white">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-1.5 rounded-lg bg-light-input dark:bg-whatsapp-input text-sm text-whatsapp-dark dark:text-white border border-light-border dark:border-whatsapp-border outline-none"
      >
        {options.map(o => (
          <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>
        ))}
      </select>
    </div>
  );
}
