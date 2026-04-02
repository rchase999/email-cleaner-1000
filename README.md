# Email Cleaner 1000

A full-stack web app for scanning, analyzing, and bulk-cleaning email accounts across multiple providers. Connect via IMAP, visualize inbox analytics, build filters, and execute batch actions — all from a single dashboard.

## Features

- **Multi-provider support** — Gmail (OAuth / app password), Outlook (OAuth), Yahoo (app password), and any generic IMAP server
- **Inbox scanning** — Batch-scans folders with real-time progress via Server-Sent Events
- **Analytics dashboard** — Top senders, age distribution, category breakdown, read/unread stats, size analysis, temporal patterns
- **Email categorization** — Auto-categorizes emails into newsletter, promotion, social, transactional, finance, travel, work, personal, automated
- **Advanced filtering** — AND/OR filter builder with 18+ fields, regex support, date ranges, size ranges, and nestable groups
- **Batch actions** — Move to trash, archive, permanent delete, move to folder, mark read/unread, flag/unflag, CSV export — all with dry-run preview
- **Subscription management** — Detects mailing lists, shows frequency stats, supports one-click and mailto unsubscribe
- **Configurable safety** — Dry-run by default, protected folders, batch size limits, undo timeout

## Tech Stack

| Layer | Stack |
|-------|-------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, Recharts, TanStack Table |
| Backend | Node.js, Express, TypeScript, ImapFlow, SSE |
| Shared | TypeScript types & constants (workspace package) |
| Deploy | Docker multi-stage build, Docker Compose |

## Quick Start

### Prerequisites

- Node.js 18+
- npm 9+

### Install & Run

```bash
git clone https://github.com/rchase999/email-cleaner-1000.git
cd email-cleaner-1000

npm install
npm run dev
```

This starts both the client (http://localhost:5173) and server (http://localhost:3001) concurrently.

### Environment Variables

Copy `.env.example` to `.env` in the project root and fill in:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
SESSION_TIMEOUT_MS=900000

# Gmail OAuth (optional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Outlook OAuth (optional)
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=

OAUTH_REDIRECT_BASE=http://localhost:3001
```

OAuth credentials are only needed if you want to use the OAuth login flow. You can connect with app passwords without them.

### Docker

```bash
docker compose up --build
```

Serves the full app on http://localhost:3000 with a health check at `/api/health`.

## Project Structure

```
email-cleanup/
├── client/              # React SPA
│   └── src/
│       ├── components/  # Pages: scan, dashboard, filter, actions, unsubscribe, rules, settings
│       ├── stores/      # Zustand stores (connection, email, filter, action, settings, ui)
│       └── api/         # API client
├── server/              # Express API
│   └── src/
│       ├── routes/      # connection, scan, search, actions, folders, oauth, export, unsubscribe
│       ├── services/    # IMAP, session store, SSE manager
│       ├── lib/         # Category engine, logger
│       └── middleware/  # Auth, error handling, request logging
├── shared/              # Shared types, constants, validation
└── scripts/             # Utility scripts (test data generation)
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start client + server in development mode |
| `npm run build` | Build client and server for production |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Lint all workspaces |
| `npm run format` | Format code with Prettier |

## Connecting an Email Account

**Yahoo** — Generate an app password at [Account Security](https://login.yahoo.com/account/security) and connect with it.

**Gmail** — Either use OAuth sign-in (requires `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) or generate an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (requires 2FA).

**Outlook** — Use the OAuth sign-in flow (requires `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET`).

**Other IMAP** — Enter your IMAP host, port, and credentials directly.

## License

MIT
