-- Kanban task board schema. Run once in Supabase → SQL Editor.
create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  status      text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  priority    text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  position    double precision not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists tasks_user_status_position on public.tasks (user_id, status, position);

-- Row Level Security: every user can only see and change their own tasks.
alter table public.tasks enable row level security;

drop policy if exists "Users manage their own tasks" on public.tasks;
create policy "Users manage their own tasks" on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
