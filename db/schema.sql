-- Gezellig Go optional accounts and progress sync.
-- Idempotent: safe to run on every deploy (Netlify DB / Postgres 13+).

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

create table if not exists user_progress (
  user_id uuid primary key references users (id) on delete cascade,
  progress jsonb not null,
  updated_at timestamptz not null default now()
);
