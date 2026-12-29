-- Run this once inside your Supabase project -> SQL Editor
create table if not exists public.pulsedm_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (server uses service_role key which bypasses RLS)
alter table public.pulsedm_state enable row level security;
