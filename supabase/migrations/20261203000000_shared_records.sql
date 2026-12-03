-- CivicIntent shared data: every record of the demo lives in one workspace.
-- Run once in a new Supabase project (SQL editor or `supabase db push`).
create schema if not exists private;

create table public.workspaces (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

-- links a signed-in account to the CivicIntent person it plays and the workspace it may use
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  person_id text not null,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index profiles_workspace_idx on public.profiles (workspace_id);

-- one row per app record (person, document, application, bill, complaint, payment, audit entry)
create table public.records (
  workspace_id text not null references public.workspaces (id) on delete cascade,
  kind text not null check (kind in ('people', 'documents', 'applications', 'bills', 'complaints', 'payments', 'audit', 'meta')),
  id text not null check (length(id) between 1 and 80),
  data jsonb not null,
  sort bigint not null default 0,
  origin text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  primary key (workspace_id, kind, id)
);
create index records_workspace_kind_sort_idx on public.records (workspace_id, kind, sort desc);
create index records_updated_by_idx on public.records (updated_by);

-- the workspace of whoever is asking; lives outside the public API
create or replace function private.my_workspace()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select workspace_id from public.profiles where user_id = (select auth.uid())
$$;
revoke all on function private.my_workspace() from public;
grant usage on schema private to authenticated;
grant execute on function private.my_workspace() to authenticated;

-- the database itself stamps who changed a record and when
create or replace function private.stamp_record()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;
create trigger records_stamp before insert or update on public.records
for each row execute function private.stamp_record();

alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.records enable row level security;

create policy "members read their workspace" on public.workspaces
  for select to authenticated using (id = (select private.my_workspace()));

create policy "people read their own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

create policy "members read records" on public.records
  for select to authenticated using (workspace_id = (select private.my_workspace()));
create policy "members add records" on public.records
  for insert to authenticated with check (workspace_id = (select private.my_workspace()));
create policy "members change records" on public.records
  for update to authenticated
  using (workspace_id = (select private.my_workspace()))
  with check (workspace_id = (select private.my_workspace()));
create policy "members remove records" on public.records
  for delete to authenticated using (workspace_id = (select private.my_workspace()));

-- open only what signed-in members need (no access at all without signing in)
grant select on public.workspaces to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.records to authenticated;

-- live updates to other devices
alter publication supabase_realtime add table public.records;

insert into public.workspaces (id, name) values ('demo', 'CivicIntent demo');
