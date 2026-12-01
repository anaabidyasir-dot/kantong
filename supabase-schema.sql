-- Kantong cloud schema
-- Run this whole file in Supabase Dashboard > SQL Editor > New query.
-- This schema gives each signed-in user access only to their own records.

create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"tx":[],"bud":{},"goals":[],"debts":[],"tasks":[],"next":""}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;
revoke all on public.user_data from anon, public;
grant select, insert, update, delete on public.user_data to authenticated;

drop policy if exists "Users read their own Kantong data" on public.user_data;
create policy "Users read their own Kantong data"
  on public.user_data for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users create their own Kantong data" on public.user_data;
create policy "Users create their own Kantong data"
  on public.user_data for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update their own Kantong data" on public.user_data;
create policy "Users update their own Kantong data"
  on public.user_data for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete their own Kantong data" on public.user_data;
create policy "Users delete their own Kantong data"
  on public.user_data for delete to authenticated
  using (auth.uid() = user_id);


-- Enable Realtime for cross-device financial updates, without duplicating publication entries.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_data'
  ) then
    alter publication supabase_realtime add table public.user_data;
  end if;
end
$$;

notify pgrst, 'reload schema';
