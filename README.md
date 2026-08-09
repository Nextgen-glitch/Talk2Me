# Talk2Me 💬

A production-ready social messaging app inspired by WhatsApp, featuring a modern, premium, mobile-first UI with real-time messaging, voice notes, stories, and more.

## ✨ Features

### Core Messaging
- **1-to-1 & Group Chat** — Direct messages and group conversations with admin controls
- **Real-time Messaging** — Instant message delivery via WebSocket (Socket.io)
- **Message Types** — Text, photos, videos, voice notes, documents, GIFs, emojis, and stickers
- **Voice Notes** — Record, playback, pause/resume, and send voice messages
- **Media Sharing** — Upload and share photos, videos, and documents
- **Emoji Support** — Full emoji picker with quick-access emojis

### Message Actions
- **Reactions** — React to messages with emoji reactions
- **Replies** — Reply to specific messages with context
- **Forwarding** — Forward messages to other chats
- **Editing** — Edit your sent messages
- **Deletion** — Delete messages for yourself or everyone
- **Read Receipts** — Sent, delivered, and read indicators
- **Typing Indicators** — See when others are typing in real-time

### Chat Management
- **Pin Chats** — Pin important conversations to the top
- **Mute Chats** — Silence notifications for specific chats
- **Archive Chats** — Archive chats to keep your list clean
- **Search** — Search across chats and within messages
- **Delete/Leave** — Delete direct chats or leave groups

### Groups
- **Admin Controls** — Owner and admin roles with management capabilities
- **Member Management** — Add, remove, and promote/demote members
- **Group Customization** — Set group name, description, and photo

### Stories/Status
- **24-Hour Disappearing Stories** — Share moments that disappear after 24 hours
- **Text Stories** — Customizable background colors, fonts, and text colors
- **Media Stories** — Share photos and videos as stories
- **Story Viewer** — WhatsApp-style story viewer with auto-progress
- **View Tracking** — See who viewed your stories

### Social Features
- **Contacts/Friends System** — Add, manage, and organize contacts
- **User Discovery** — Search for users by name or username
- **User Profiles** — Avatar, bio, display name, and online status
- **Block/Report** — Block users or report inappropriate content

### Privacy & Security
- **Privacy Settings** — Control who sees your last seen, profile photo, and about
- **Read Receipt Toggle** — Option to disable read receipts
- **Typing Indicator Toggle** — Option to hide typing indicators
- **JWT Authentication** — Secure token-based authentication
- **Rate Limiting** — Protection against brute force and spam

### UI/UX
- **Dark/Light Mode** — Full theme support with smooth transitions
- **Mobile-First Responsive** — Optimized for mobile with desktop support
- **Smooth Animations** — Framer Motion animations throughout
- **WhatsApp-Inspired Design** — Premium, familiar UI patterns

### Notifications
- **In-App Notifications** — Notification panel with categories
- **Configurable** — Control notification types (messages, reactions, mentions, status)
- **Sound Settings** — Toggle notification sounds

### Admin Dashboard
- **Platform Statistics** — Users, messages, groups, and activity metrics
- **User Management** — Activate/deactivate users, manage admin roles
- **Group Management** — View and moderate groups
- **Content Moderation** — Review and manage reported content
- **Report Resolution** — Handle user reports with resolve/dismiss actions

### Settings
- **Account Settings** — Profile editing, password changes
- **Notification Settings** — Granular notification controls
- **Privacy Settings** — Last seen, profile photo, read receipts
- **Appearance Settings** — Theme and font size
- **Security Settings** — Two-factor authentication option
- **Storage Settings** — Auto-download preferences

## 🏗️ Architecture

```
Talk2Me/
├── server/                    # Express + Socket.io backend
│   ├── index.js               # Server entry point
│   ├── db/
│   │   └── schema.js          # Database schema & initialization (SQLite via sql.js)
│   ├── routes/
│   │   ├── auth.js            # Authentication & user management
│   │   ├── chats.js           # Chat CRUD & management
│   │   ├── messages.js        # Message CRUD & interactions
│   │   ├── contacts.js        # Contact/friend management
│   │   ├── status.js          # Stories/status feature
│   │   ├── settings.js        # User settings
│   │   ├── notifications.js   # Notification management
│   │   ├── reports.js         # User reports
│   │   └── admin.js           # Admin dashboard API
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── socket/
│   │   └── handler.js         # Socket.io event handlers
│   └── utils/
│       ├── jwt.js             # JWT token utilities
│       └── upload.js          # File upload handling (Multer)
├── client/                    # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx            # Root application component
│   │   ├── store/
│   │   │   └── index.js       # Zustand state management
│   │   ├── lib/
│   │   │   ├── api.js         # API client with all endpoints
│   │   │   └── utils.js       # Utility functions
│   │   ├── types/
│   │   │   └── index.js       # Type definitions & constants
│   │   ├── components/
│   │   │   ├── common/        # MainLayout
│   │   │   ├── ui/            # Reusable UI components
│   │   │   ├── chat/          # Chat view components
│   │   │   ├── sidebar/       # Chat list sidebar
│   │   │   ├── status/        # Status components
│   │   │   └── media/         # Media components
│   │   └── app/
│   │       ├── auth/          # Authentication pages
│   │       ├── settings/      # Settings pages
│   │       ├── admin/         # Admin dashboard
│   │       ├── status/        # Status viewer/creator
│   │       └── profile/       # Contact info panel
│   └── public/
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm 8+

### Installation

```bash
# Install all dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### Running the App

```bash
# Start both server and client in development mode
npm run dev

# Or start them separately:
npm run dev:server   # API server on port 3001
npm run dev:client   # Vite dev server on port 5173
```

### Production Build

```bash
# Build the frontend
npm run build

# Start the production server (serves built frontend)
npm start
```

## 🔑 Default Admin Account

- **Email:** admin@talk2me.app
- **Password:** admin123

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/password` | Change password |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/search?q=` | Search users |

### Chats
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chats` | Get all chats |
| POST | `/api/chats/direct` | Create direct chat |
| POST | `/api/chats/group` | Create group chat |
| GET | `/api/chats/:id` | Get chat details |
| PUT | `/api/chats/:id/pin` | Pin/unpin chat |
| PUT | `/api/chats/:id/mute` | Mute/unmute chat |
| PUT | `/api/chats/:id/archive` | Archive/unarchive |
| DELETE | `/api/chats/:id` | Leave/delete chat |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/:chatId` | Get messages |
| POST | `/api/messages/:chatId` | Send message |
| PUT | `/api/messages/:id` | Edit message |
| DELETE | `/api/messages/:id` | Delete message |
| POST | `/api/messages/:id/reactions` | Add/remove reaction |
| POST | `/api/messages/:id/forward` | Forward message |

### Contacts, Status, Settings, Notifications, Reports, Admin
Full REST API for all features — see source code for complete endpoint documentation.

### WebSocket Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `message:send` | Client→Server | Send message |
| `message:new` | Server→Client | New message received |
| `message:edit` | Client→Server | Edit message |
| `message:delete` | Client→Server | Delete message |
| `message:reaction` | Client→Server | Toggle reaction |
| `message:read` | Client→Server | Mark as read |
| `typing:start` | Client→Server | Start typing |
| `typing:stop` | Client→Server | Stop typing |
| `user:online` | Server→Client | User came online |
| `user:offline` | Server→Client | User went offline |
| `status:view` | Client→Server | View a status |

## 🛡️ Security

- **JWT Authentication** with 7-day token expiry
- **Password Hashing** via bcrypt with 10 salt rounds
- **Rate Limiting** on auth endpoints (50 req/15min) and general API (1000 req/15min)
- **Helmet.js** for security headers
- **CORS Configuration** for cross-origin protection
- **File Upload Validation** with type and size restrictions (100MB max)
- **SQL Injection Protection** via parameterized queries

## 💾 Database

SQLite via sql.js (WebAssembly) with the following tables:
- `users` — User accounts and profiles
- `contacts` — Friend connections and block status
- `chats` — Direct and group conversations
- `chat_members` — Chat membership and per-user settings
- `messages` — All message types with metadata
- `message_reads` — Read receipt tracking
- `message_reactions` — Message emoji reactions
- `statuses` — Disappearing stories (24h TTL)
- `status_views` — Story view tracking
- `notifications` — User notifications
- `user_settings` — Per-user configuration
- `reports` — User/content reports

## 📄 License

MIT License — See LICENSE for details.
