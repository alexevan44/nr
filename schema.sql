-- Run this once in the Supabase SQL editor (Project > SQL Editor).
create table if not exists public.journals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.journals enable row level security;

create policy "Users read their own journal" on public.journals
  for select using (auth.uid() = user_id);
create policy "Users insert their own journal" on public.journals
  for insert with check (auth.uid() = user_id);
create policy "Users update their own journal" on public.journals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
