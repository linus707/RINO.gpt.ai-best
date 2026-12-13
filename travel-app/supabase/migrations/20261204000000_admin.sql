-- 관리자 화면: 리노 추천 장소 · 가이드북 코스 · 이용권 코드 · 사용 현황
-- 관리자 = profiles.role = 'admin' 인 계정 (대시보드 SQL로 지정)

-- 1) 역할
alter table public.profiles add column if not exists role text not null default 'user' check (role in ('user', 'admin'));
-- 사용자가 자기 역할을 바꾸지 못하게: 프로필 정책을 "읽기 + 이름만 수정"으로 바꾼다
drop policy if exists "본인 프로필" on public.profiles;
create policy "본인 프로필 읽기" on public.profiles for select using (id = auth.uid());
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy "본인 이름 수정" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) 리노 추천 장소: 관리 항목 추가 (공식 출처로 확인한 값 + 확인일)
alter table public.places add column if not exists city text not null default '오사카';
alter table public.places add column if not exists hours text not null default '';      -- 영업시간 (공식 확인값)
alter table public.places add column if not exists fee text not null default '';        -- 입장료·가격대 (공식 확인값)
alter table public.places add column if not exists source_url text not null default ''; -- 확인한 공식 출처
alter table public.places add column if not exists published boolean not null default true;
alter table public.places add column if not exists updated_at timestamptz not null default now();
create index if not exists places_city_idx on public.places(city);

drop policy if exists "장소 공개 읽기" on public.places;
create policy "장소 공개 읽기" on public.places for select using (published or public.is_admin());
create policy "관리자 장소 쓰기" on public.places for insert with check (public.is_admin());
create policy "관리자 장소 수정" on public.places for update using (public.is_admin()) with check (public.is_admin());
create policy "관리자 장소 삭제" on public.places for delete using (public.is_admin());
grant select on public.places to anon;
grant select, insert, update, delete on public.places to authenticated;

-- 3) 가이드북: 관리자는 비공개 포함 전부 읽고 고칠 수 있다
create policy "관리자 가이드북 전체" on public.guidebooks for all using (public.is_admin()) with check (public.is_admin());
create policy "관리자 목차 전체" on public.guidebook_days for all using (public.is_admin()) with check (public.is_admin());
create policy "관리자 코스 전체" on public.guidebook_stops for all using (public.is_admin()) with check (public.is_admin());

-- 가이드북 한 권 저장(정보 + 목차 + 코스를 한 번에 교체) — 중간에 일부만 저장되는 일 없이
create or replace function public.admin_save_guidebook(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_id text := p->>'id'; v_days int := (p->>'days')::int;
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  if v_id is null or v_id !~ '^[a-z0-9-]{3,40}$' then raise exception 'BAD_ID'; end if;
  if v_days is null or v_days < 1 or v_days > 14 then raise exception 'BAD_DAYS'; end if;
  insert into guidebooks(id, city, title, theme, days, preview_days, published)
  values (v_id, p->>'city', p->>'title', coalesce(p->>'theme', ''), v_days, greatest(0, least(v_days, coalesce((p->>'preview_days')::int, 1))), coalesce((p->>'published')::boolean, false))
  on conflict (id) do update set city = excluded.city, title = excluded.title, theme = excluded.theme, days = excluded.days,
    preview_days = excluded.preview_days, published = excluded.published;
  delete from guidebook_days where guidebook_id = v_id;
  insert into guidebook_days(guidebook_id, day_number, title)
  select v_id, (d->>'day')::int, coalesce(d->>'title', '') from jsonb_array_elements(coalesce(p->'toc', '[]'::jsonb)) d
  where (d->>'day')::int between 1 and v_days;
  delete from guidebook_stops where guidebook_id = v_id;
  insert into guidebook_stops(guidebook_id, day_number, sort_order, place_id, tip)
  select v_id, (s->>'day')::int, (s->>'order')::int, s->>'place_id', coalesce(s->>'tip', '')
  from jsonb_array_elements(coalesce(p->'stops', '[]'::jsonb)) s
  where (s->>'day')::int between 1 and v_days;
end $$;
revoke all on function public.admin_save_guidebook(jsonb) from public, anon;
grant execute on function public.admin_save_guidebook(jsonb) to authenticated;

-- 4) 이용권 코드 관리
create or replace function public.admin_list_codes()
returns table (id uuid, guidebook_id text, memo text, max_uses int, used_count int, expires_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query select c.id, c.guidebook_id, c.memo, c.max_uses, c.used_count, c.expires_at, c.created_at from guidebook_codes c order by c.created_at desc;
end $$;

create or replace function public.admin_create_code(p_guidebook text, p_code text, p_max_uses int, p_expires timestamptz, p_memo text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  return create_guidebook_code(p_guidebook, p_code, greatest(1, p_max_uses), p_expires, coalesce(p_memo, ''));
end $$;

create or replace function public.admin_expire_code(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  update guidebook_codes set expires_at = now() where id = p_id;
end $$;

-- 5) 사용 현황 (숫자만, 개인 정보 없이)
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_admin() then raise exception 'NOT_ADMIN'; end if;
  select jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_member', (select count(*) from auth.users where not coalesce(is_anonymous, false)),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'trips_total', (select count(*) from trips),
    'trips_7d', (select count(*) from trips where created_at > now() - interval '7 days'),
    'trips_from_guidebook', (select count(*) from trips where from_guidebook_id is not null),
    'free_exhausted', (select count(*) from usage_counter where free_used >= 5),
    'saved_total', (select count(*) from saved_places),
    'owners', (select count(distinct user_id) from purchases where receipt_status = 'verified'),
    'top_cities', coalesce((select jsonb_agg(x) from (select city, count(*) as n from trips group by city order by n desc limit 5) x), '[]'::jsonb),
    'top_places', coalesce((select jsonb_agg(x) from (
        select i.place_source as source, i.place_id as id, count(*) as n from itinerary_items i
        group by 1, 2 order by n desc limit 10) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;

revoke all on function public.admin_list_codes() from public, anon;
revoke all on function public.admin_create_code(text, text, int, timestamptz, text) from public, anon;
revoke all on function public.admin_expire_code(uuid) from public, anon;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_list_codes() to authenticated;
grant execute on function public.admin_create_code(text, text, int, timestamptz, text) to authenticated;
grant execute on function public.admin_expire_code(uuid) to authenticated;
grant execute on function public.admin_stats() to authenticated;
