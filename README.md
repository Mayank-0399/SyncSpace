# Sync Space

Sync Space combines the original realtime chat app and the demo payments app into one React experience. Users sign up once, chat in the shared room, keep a simulated wallet balance, search other users, and send demo credits. No real money is involved.

## Features

- Email/password signup and login with bcrypt-hashed passwords
- JWT-protected HTTP APIs and Socket.IO connections
- Realtime chat, online presence, and saved message history
- Private 2-3 person rooms with room ID/password access
- Admin approval for room join requests and admin-only room deletion
- PostgreSQL persistence for users, messages, wallet accounts, and transfers
- Transaction-safe demo money transfers with row-level account locks
- Transfer history filters and room bill splitting
- Integrated React + Tailwind UI for chat and wallet actions
- Legacy payment API compatibility under `Payment/backend`

## Tech Stack

Backend:
- Node.js, Express, Socket.IO
- PostgreSQL via `pg`
- JWT, bcryptjs, Helmet, express-rate-limit

Frontend:
- React with Vite
- Tailwind CSS
- lucide-react icons
- socket.io-client

## Prerequisites

- Node.js 16+
- npm
- PostgreSQL

## Main App Setup

Install backend dependencies:

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=8000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/nodetalk
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

Create the database if it does not exist:

```bash
createdb nodetalk
```

The backend creates its tables automatically on startup.

Optional split-bill C++ engine:

```bash
cd backend
g++ -O2 splitwise-engine.cpp -o splitwise-engine
```

Then add the compiled program path to `backend/.env`:

```env
SPLITWISE_ENGINE_PATH=./splitwise-engine
```

If this is not set, the backend uses the same equal-split logic in JavaScript so the app still runs.

Start the backend:

```bash
npm start
```

Install and run the frontend:

```bash
cd ../frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Legacy Payment App

The old payment app remains in `Payment/` for compatibility, but it now uses PostgreSQL instead of MongoDB and shares the same table shape.

```bash
cd Payment/backend
npm install
npm start
```

Use a matching `.env`:

```env
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/nodetalk
JWT_SECRET=replace-with-the-same-secret-used-by-backend
FRONTEND_URL=http://localhost:5174
```

Then run the legacy frontend if needed:

```bash
cd ../frontend
npm install
npm run dev
```

## API Summary

Authentication:
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

Wallet:
- `GET /api/wallet`
- `GET /api/users?search=may`
- `POST /api/transfers`

Chat socket events:
- Client emits `send`
- Server emits `chat-history`, `receive`, `user-joined`, `left`, and `online-users`

## Database Tables

The backend creates:
- `users`
- `messages`
- `wallet_accounts`
- `transfers`
- `rooms`
- `room_members`
- `room_messages`
- `bill_splits`
- `bill_split_shares`

Transfers are demo credits only. The transfer route updates both balances and records the ledger entry inside one PostgreSQL transaction.

## Security Notes

- Set a strong `JWT_SECRET`; the local fallback is only for development.
- Passwords are hashed with bcryptjs at 12 rounds.
- Auth routes are rate limited.
- HTTP headers are hardened with Helmet.
- SQL queries use parameterized PostgreSQL queries.
- Wallet transfers lock account rows with `FOR UPDATE` before changing balances.
