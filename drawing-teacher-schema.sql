-- 工图老师：问答记录 + 服务端限额
-- 在 Supabase → SQL Editor → New query 中粘贴并运行。

create table if not exists public.drawing_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_type text not null default 'general',
  question text not null default '',
  image_name text not null default '',
  answer text not null,
  model text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists drawing_sessions_user_created_idx
  on public.drawing_sessions (user_id, created_at desc);

alter table public.drawing_sessions enable row level security;

grant select, insert, delete
  on public.drawing_sessions
  to authenticated;

drop policy if exists "drawing_sessions_select_own" on public.drawing_sessions;
create policy "drawing_sessions_select_own" on public.drawing_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "drawing_sessions_insert_own" on public.drawing_sessions;
create policy "drawing_sessions_insert_own" on public.drawing_sessions
  for insert with check (auth.uid() = user_id);

drop policy if exists "drawing_sessions_delete_own" on public.drawing_sessions;
create policy "drawing_sessions_delete_own" on public.drawing_sessions
  for delete using (auth.uid() = user_id);

drop policy if exists "drawing_sessions_admin_all" on public.drawing_sessions;
create policy "drawing_sessions_admin_all" on public.drawing_sessions
  for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 每次调用模型前写一条 attempt。即使上游失败也计数，避免被刷接口；
-- 这是低成本 MVP 的保守策略，后续会员体系可改为成功后计费/失败返还。
create table if not exists public.drawing_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  status text not null default 'attempt',
  model text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists drawing_usage_user_date_idx
  on public.drawing_usage (user_id, usage_date);

create index if not exists drawing_usage_date_idx
  on public.drawing_usage (usage_date);

alter table public.drawing_usage enable row level security;

-- 不向客户端开放 drawing_usage 表；只能通过下面的 security definer 函数调用。
revoke all on public.drawing_usage from anon, authenticated;

create or replace function public.consume_drawing_quota(
  p_daily_limit integer default 2,
  p_global_daily_limit integer default 100,
  p_model text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_user_limit integer := least(greatest(coalesce(p_daily_limit, 2), 1), 20);
  v_global_limit integer := least(greatest(coalesce(p_global_daily_limit, 100), 1), 1000);
  v_used integer;
  v_global_used integer;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select exists (
    select 1 from public.profiles
    where id = v_uid and role = 'super_admin'
  ) into v_is_admin;

  if v_is_admin then
    v_user_limit := 50;
  end if;

  select count(*) into v_used
  from public.drawing_usage
  where user_id = v_uid
    and usage_date = current_date;

  if v_used >= v_user_limit then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'USER_DAILY_LIMIT',
      'used', v_used,
      'limit', v_user_limit,
      'remaining', 0
    );
  end if;

  select count(*) into v_global_used
  from public.drawing_usage
  where usage_date = current_date;

  if v_global_used >= v_global_limit then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'GLOBAL_DAILY_LIMIT',
      'used', v_used,
      'limit', v_user_limit,
      'remaining', greatest(v_user_limit - v_used, 0),
      'global_used', v_global_used,
      'global_limit', v_global_limit
    );
  end if;

  insert into public.drawing_usage (user_id, usage_date, status, model)
  values (v_uid, current_date, 'attempt', left(coalesce(p_model, ''), 80));

  return jsonb_build_object(
    'allowed', true,
    'reason', 'OK',
    'used', v_used + 1,
    'limit', v_user_limit,
    'remaining', greatest(v_user_limit - v_used - 1, 0),
    'global_used', v_global_used + 1,
    'global_limit', v_global_limit
  );
end;
$$;

revoke execute on function public.consume_drawing_quota(integer, integer, text) from public, anon;
grant execute on function public.consume_drawing_quota(integer, integer, text) to authenticated;

-- 查询本人今日额度（不写 usage）。
create or replace function public.drawing_quota_today(p_daily_limit integer default 2)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_limit integer := least(greatest(coalesce(p_daily_limit, 2), 1), 20);
  v_used integer;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select exists (
    select 1 from public.profiles
    where id = v_uid and role = 'super_admin'
  ) into v_is_admin;

  if v_is_admin then
    v_limit := 50;
  end if;

  select count(*) into v_used
  from public.drawing_usage
  where user_id = v_uid and usage_date = current_date;

  return jsonb_build_object(
    'used', least(v_used, v_limit),
    'limit', v_limit,
    'remaining', greatest(v_limit - v_used, 0)
  );
end;
$$;

revoke execute on function public.drawing_quota_today(integer) from public, anon;
grant execute on function public.drawing_quota_today(integer) to authenticated;
