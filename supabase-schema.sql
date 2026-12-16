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

-- ============ 用户角色与唯一超级管理员 ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user'
    check (role in ('user', 'admin', 'super_admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 前端只能读取角色，不能自行修改 role；角色变更仅能通过数据库/SQL 完成。
grant select on public.profiles to authenticated;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
  );
$$;

-- 全表最多只能有一个 super_admin。
create unique index if not exists profiles_single_super_admin_idx
  on public.profiles (role)
  where role = 'super_admin';

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin" on public.profiles
  for select
  using (id = auth.uid() or public.is_super_admin());

-- 超级管理员可通过受 RLS 保护的 API 管理全部业务数据。
drop policy if exists "favorites_admin_all" on public.favorites;
create policy "favorites_admin_all" on public.favorites
  for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "history_admin_all" on public.calc_history;
create policy "history_admin_all" on public.calc_history
  for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "state_admin_all" on public.tool_state;
create policy "state_admin_all" on public.tool_state
  for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 新注册用户自动创建普通用户档案。
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 部署后手动执行一次，把 YOUR_EMAIL 改成管理员邮箱：
-- insert into public.profiles (id, email, role)
-- select id, email, 'super_admin'
-- from auth.users
-- where email = 'YOUR_EMAIL'
-- on conflict (id) do update
--   set role = 'super_admin',
--       email = excluded.email,
--       updated_at = now();
