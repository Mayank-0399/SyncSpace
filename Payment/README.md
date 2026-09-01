# Paytm Clone

A simple full-stack Paytm-style app for practicing authentication, user search, balance checks, and money transfers.

## Tech Stack

- React + Vite frontend
- Express backend
- MongoDB with Mongoose
- JWT authentication

## Setup

Install backend dependencies:

```bash
cd backend
npm install
```

Create a backend `.env` file:

```bash
MONGO_URL=mongodb+srv://username:password@cluster-url/paytmclone?appName=Cluster0
```

Start the backend:

```bash
node index.js
```

Install frontend dependencies:

```bash
cd frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

## API Notes

- Auth routes are under `/api/v1/user`
- Account routes are under `/api/v1/account`
- Protected account routes need an `Authorization: Bearer <token>` header
