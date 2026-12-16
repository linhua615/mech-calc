-- 机械工具箱：收藏、计算历史、输入状态
-- 在 Supabase → SQL Editor → New query 中粘贴并运行。

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);

create table if not exists public.calc_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  title text not null,
  inputs jsonb not null default '{}'::jsonb,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists calc_history_user_created_idx
  on public.calc_history (user_id, created_at desc);

create table if not exists public.tool_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null,
  inputs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);

alter table public.favorites enable row level security;
alter table public.calc_history enable row level security;
alter table public.tool_state enable row level security;

-- 允许登录用户访问表；真正能读写哪些行仍由下面的 RLS 策略限制。
grant select, insert, update, delete
  on public.favorites, public.calc_history, public.tool_state
  to authenticated;

-- favorites
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites
  for delete using (auth.uid() = user_id);

-- calc_history
drop policy if exists "history_select_own" on public.calc_history;
create policy "history_select_own" on public.calc_history
  for select using (auth.uid() = user_id);

drop policy if exists "history_insert_own" on public.calc_history;
create policy "history_insert_own" on public.calc_history
  for insert with check (auth.uid() = user_id);

drop policy if exists "history_delete_own" on public.calc_history;
create policy "history_delete_own" on public.calc_history
  for delete using (auth.uid() = user_id);

-- tool_state
drop policy if exists "state_select_own" on public.tool_state;
create policy "state_select_own" on public.tool_state
  for select using (auth.uid() = user_id);

drop policy if exists "state_insert_own" on public.tool_state;
create policy "state_insert_own" on public.tool_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "state_update_own" on public.tool_state;
create policy "state_update_own" on public.tool_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "state_delete_own" on public.tool_state;
create policy "state_delete_own" on public.tool_state
  for delete using (auth.uid() = user_id);
