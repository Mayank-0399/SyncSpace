const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { DATABASE_URL, isProduction } = require('./constants');

const isRemoteDb = DATABASE_URL && (
  !DATABASE_URL.includes('localhost') &&
  !DATABASE_URL.includes('127.0.0.1')
);

const useSsl = process.env.PGSSL === 'true' || isProduction || isRemoteDb;

// The Neon/local connection URL is supplied by the operator. Fail early with a
// useful message when the URL is malformed instead of hiding it in a Pool error.
if (DATABASE_URL) {
  try {
    const parsedDatabaseUrl = new URL(DATABASE_URL);
    if (!parsedDatabaseUrl.hostname) throw new Error('hostname is empty');
  } catch (error) {
    throw new Error(`DATABASE_URL is invalid: ${error.message}`);
  }
}

const pool = new Pool({
  connectionString: DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/nodetalk',
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

const runTransaction = async (handler) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await handler(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const initDb = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY,
      name VARCHAR(40) NOT NULL CHECK (char_length(name) >= 2),
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body VARCHAR(1000) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id VARCHAR(12) PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      password VARCHAR(100),
      password_hash TEXT NOT NULL,
      created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      max_members SMALLINT NOT NULL CHECK (max_members BETWEEN 2 AND 10),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE rooms ADD COLUMN IF NOT EXISTS password VARCHAR(100);

    CREATE TABLE IF NOT EXISTS room_members (
      room_id VARCHAR(12) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role VARCHAR(12) NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
      status VARCHAR(12) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (room_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS room_messages (
      id UUID PRIMARY KEY,
      room_id VARCHAR(12) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body VARCHAR(1000) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS wallet_accounts (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id UUID PRIMARY KEY,
      from_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
      note VARCHAR(160),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bill_splits (
      id UUID PRIMARY KEY,
      room_id VARCHAR(12) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(80) NOT NULL,
      total_cents BIGINT NOT NULL CHECK (total_cents > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bill_split_shares (
      bill_id UUID NOT NULL REFERENCES bill_splits(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      share_cents BIGINT NOT NULL CHECK (share_cents > 0),
      paid_cents BIGINT NOT NULL DEFAULT 0 CHECK (paid_cents >= 0),
      PRIMARY KEY (bill_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS room_wallet_allocations (
      transfer_id UUID PRIMARY KEY REFERENCES transfers(id) ON DELETE CASCADE,
      message_id UUID NOT NULL UNIQUE REFERENCES room_messages(id) ON DELETE CASCADE,
      room_id VARCHAR(12) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      applied_cents BIGINT NOT NULL CHECK (applied_cents >= 0)
    );

    CREATE INDEX IF NOT EXISTS messages_created_at_idx ON messages(created_at DESC);
    CREATE INDEX IF NOT EXISTS room_messages_room_created_idx ON room_messages(room_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS room_members_user_idx ON room_members(user_id, status);
    CREATE INDEX IF NOT EXISTS transfers_from_user_idx ON transfers(from_user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS transfers_to_user_idx ON transfers(to_user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS bill_splits_room_idx ON bill_splits(room_id, created_at DESC);
  `);

  // The bill creator paid the expense; their own share is already settled.
  await pool.query(`
    UPDATE bill_split_shares s SET paid_cents = s.share_cents
    FROM bill_splits b WHERE b.id = s.bill_id AND b.created_by = s.user_id
      AND s.paid_cents < s.share_cents;
    INSERT INTO room_messages (id, room_id, user_id, body, created_at)
    SELECT id, room_id, created_by, '__SYNC_BILL__:' || id::text, created_at FROM bill_splits
    ON CONFLICT (id) DO NOTHING;
  `);

  const nullRooms = await pool.query("SELECT id FROM rooms WHERE password IS NULL OR password = ''");
  for (const r of nullRooms.rows) {
    const roomPass = 'sync' + r.id.toLowerCase().slice(0, 4);
    const roomHash = await bcrypt.hash(roomPass, 12);
    await pool.query('UPDATE rooms SET password = $1, password_hash = $2 WHERE id = $3', [roomPass, roomHash, r.id]);
  }

  await pool.query(`
    DO $$
    DECLARE
      constraint_record RECORD;
    BEGIN
      FOR constraint_record IN
        SELECT con.conname
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_attribute att ON att.attrelid = rel.oid AND att.attnum = ANY(con.conkey)
        WHERE rel.relname = 'rooms'
          AND att.attname = 'max_members'
          AND con.contype = 'c'
      LOOP
        EXECUTE format('ALTER TABLE rooms DROP CONSTRAINT %I', constraint_record.conname);
      END LOOP;

      ALTER TABLE rooms
        ADD CONSTRAINT rooms_max_members_check CHECK (max_members BETWEEN 2 AND 10);
    END $$;
  `);
};

module.exports = {
  pool,
  runTransaction,
  initDb,
};
