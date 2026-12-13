-- =====================================================================
-- 리노 트립 Supabase 한 번에 설치 (새 프로젝트용: SQL Editor에 전체 붙여 넣고 Run, 딱 한 번만)
-- 이미 설치한 프로젝트는 이 파일 말고, 새로 추가된 migrations 파일만 실행하세요
-- 자동 생성 파일: supabase/migrations/*.sql + seed.sql 을 순서대로 합친 것
-- =====================================================================


-- ---------- 20261127000000_init.sql ----------

-- 여행 앱 Phase 1 — 테이블 8개 (설계서 7장)
-- 원칙: 무료 횟수와 가이드북 열람 권한은 앱이 아니라 서버 데이터로 판정한다.
--       사용자는 자기 데이터만 읽고 쓴다 (Row Level Security).

create extension if not exists pgcrypto;

-- 1. users: Supabase Auth(auth.users)를 쓰고, 표시용 정보만 profiles에 둔다
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- 2. trips
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  city text not null,
  start_date date not null,
  end_date date not null,
  companion text not null default '',
  style text not null default '',
  status text not null default 'planning' check (status in ('planning', 'done')),
  from_guidebook_id text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index trips_user_idx on public.trips(user_id, created_at desc);

-- 3. trip_days
create table public.trip_days (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day_number int not null check (day_number >= 1),
  date date not null,
  unique (trip_id, day_number)
);

-- 4. places: 공식 출처로 확인한 값만, 확인일과 함께. 미발표는 '미발표'
create table public.places (
  id text primary key,
  name text not null,
  category text not null check (category in ('attraction', 'food', 'stay', 'cafe', 'shop', 'photo')),
  lat double precision not null,
  lng double precision not null,
  address text,
  area text,
  note text,
  source text not null default 'sample',
  verified_at date
);

-- 5. itinerary_items: 장소 원본은 참조만, 순서·시간은 일정 쪽에 저장
create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_day_id uuid not null references public.trip_days(id) on delete cascade,
  place_id text not null references public.places(id),
  sort_order int not null,
  visit_time time,
  memo text
);
create index itinerary_items_day_idx on public.itinerary_items(trip_day_id, sort_order);

-- 6. guidebooks / guidebook_days: 아이폰·안드로이드 상품 ID를 따로 저장
create table public.guidebooks (
  id text primary key,
  city text not null,
  title text not null,
  theme text,
  days int not null,
  preview_days int not null default 1,
  ios_product_id text,
  android_product_id text,
  web_product_id text,
  published boolean not null default false
);
create table public.guidebook_days (
  id uuid primary key default gen_random_uuid(),
  guidebook_id text not null references public.guidebooks(id) on delete cascade,
  day_number int not null,
  title text not null,
  place_ids text[] not null default '{}',
  unique (guidebook_id, day_number)
);

-- 7. purchases: 영수증을 서버(Edge Function)에서 검증한 뒤에만 'verified'
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guidebook_id text not null references public.guidebooks(id),
  store text not null check (store in ('apple', 'google', 'web')),
  receipt_status text not null default 'pending' check (receipt_status in ('pending', 'verified', 'refunded')),
  purchased_at timestamptz not null default now(),
  unique (user_id, guidebook_id, store)
);

-- 8. usage_counter: 무료 5회 판정의 기준
create table public.usage_counter (
  user_id uuid primary key references auth.users(id) on delete cascade,
  free_used int not null default 0 check (free_used >= 0),
  last_used_at timestamptz
);

-- ── Row Level Security ──────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_days enable row level security;
alter table public.places enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.guidebooks enable row level security;
alter table public.guidebook_days enable row level security;
alter table public.purchases enable row level security;
alter table public.usage_counter enable row level security;

create policy "본인 프로필" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());

-- 여행: 읽기·수정·삭제는 본인 것만. 새 여행 추가는 create_trip 함수로만(횟수 차감과 함께)
create policy "본인 여행 읽기" on public.trips for select using (user_id = auth.uid());
create policy "본인 여행 수정" on public.trips for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "본인 여행 삭제" on public.trips for delete using (user_id = auth.uid());

create policy "본인 일차" on public.trip_days for all
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()));

create policy "본인 일정 항목" on public.itinerary_items for all
  using (exists (select 1 from public.trip_days d join public.trips t on t.id = d.trip_id where d.id = trip_day_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trip_days d join public.trips t on t.id = d.trip_id where d.id = trip_day_id and t.user_id = auth.uid()));

-- 장소·가이드북 소개는 누구나 읽기(로그인 없이 미리보기 가능). 쓰기는 관리자(서비스 키)만
create policy "장소 공개 읽기" on public.places for select using (true);
create policy "가이드북 공개 읽기" on public.guidebooks for select using (published);

-- 가이드북 일차: 미리보기 범위는 누구나, 나머지는 검증된 구매자만
create policy "가이드북 일차 열람" on public.guidebook_days for select using (
  exists (
    select 1 from public.guidebooks g where g.id = guidebook_id and g.published and (
      day_number <= g.preview_days
      or exists (select 1 from public.purchases p where p.guidebook_id = g.id and p.user_id = auth.uid() and p.receipt_status = 'verified')
    )
  )
);

-- 구매·횟수: 본인 기록 읽기만. 쓰기는 서버 함수/Edge Function만
create policy "본인 구매 읽기" on public.purchases for select using (user_id = auth.uid());
create policy "본인 횟수 읽기" on public.usage_counter for select using (user_id = auth.uid());

-- ── 새 여행 만들기 = 무료 1회 차감 (한 번에, 원자적으로) ─────────────
create or replace function public.create_trip(
  p_city text, p_start_date date, p_end_date date, p_companion text, p_style text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_limit constant int := 5;
  v_used int;
  v_trip uuid;
  v_days int := p_end_date - p_start_date + 1;
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if v_days < 1 or v_days > 14 then raise exception 'INVALID_DATES'; end if;

  insert into usage_counter(user_id) values (v_user) on conflict (user_id) do nothing;
  select free_used into v_used from usage_counter where user_id = v_user for update;
  if v_used >= v_limit then raise exception 'FREE_LIMIT_REACHED'; end if;

  insert into trips(user_id, city, start_date, end_date, companion, style)
  values (v_user, p_city, p_start_date, p_end_date, coalesce(p_companion, ''), coalesce(p_style, ''))
  returning id into v_trip;

  insert into trip_days(trip_id, day_number, date)
  select v_trip, g, p_start_date + (g - 1) from generate_series(1, v_days) g;

  update usage_counter set free_used = free_used + 1, last_used_at = now() where user_id = v_user;
  return v_trip;
end $$;

revoke all on function public.create_trip(text, date, date, text, text) from public, anon;
grant execute on function public.create_trip(text, date, date, text, text) to authenticated;


-- ---------- 20261128000000_itinerary_reorder.sql ----------

-- Phase 2: 일정 순서 바꾸기를 한 번에 저장 (일부만 바뀌는 일 없이)
-- security invoker라서 RLS("본인 일정 항목")가 그대로 적용된다 — 남의 일정은 못 바꾼다.
create or replace function public.reorder_itinerary(p_day uuid, p_ids uuid[])
returns void
language sql security invoker set search_path = public as $$
  update itinerary_items i
     set sort_order = x.ord - 1
    from unnest(p_ids) with ordinality as x(id, ord)
   where i.id = x.id and i.trip_day_id = p_day;
$$;

revoke all on function public.reorder_itinerary(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_itinerary(uuid, uuid[]) to authenticated;


-- ---------- 20261129000000_auth_accounts.sql ----------

-- 3-1 로그인·가입
-- 1) 새 사용자(익명 포함)가 생기면 프로필을 만든다. 카카오·Apple 이름이 있으면 닉네임으로.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'nickname'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 이미 있는 사용자에게도 프로필 채우기
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- 2) 계정을 삭제해도 결제 기록은 법정 보관 기간 동안 남긴다(개인과의 연결만 끊음).
--    전자상거래법상 대금 결제·공급 기록 보관 의무가 있어 구매 기록을 같이 지우지 않는다.
alter table public.purchases alter column user_id drop not null;
alter table public.purchases drop constraint if exists purchases_user_id_fkey;
alter table public.purchases add constraint purchases_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;


-- ---------- 20261130000000_saved_places_google.sql ----------

-- 3-2 Google 장소 검색 + 저장(하트)·메모
-- Google 약관: 장소 ID(place_id)만 영구 저장 가능. 이름·주소·영업시간·좌표 같은 상세 정보는
-- DB에 쌓지 않고, 화면을 열 때 서버 함수(places)로 새로 받아 온다.

-- 1) 일정 항목이 '우리 장소'와 'Google 장소'를 모두 가리킬 수 있게
alter table public.itinerary_items drop constraint if exists itinerary_items_place_id_fkey;
alter table public.itinerary_items add column if not exists place_source text not null default 'our'
  check (place_source in ('our', 'google'));

-- 2) 저장한 장소 (하트) — 사용자가 직접 쓴 메모·별점·태그·다녀온 날은 사용자의 자산이라 자유롭게 저장
create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_source text not null check (place_source in ('our', 'google')),
  place_ref text not null,                 -- 우리 장소 id 또는 Google place_id
  memo text not null default '' check (char_length(memo) <= 1000),
  my_rating smallint check (my_rating between 1 and 5),
  tags text[] not null default '{}',
  visited_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, place_source, place_ref)
);
create index saved_places_user_idx on public.saved_places(user_id, created_at desc);
alter table public.saved_places enable row level security;
create policy "본인 저장 장소" on public.saved_places for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 3) 검색 비용 안전장치: 사용자별 하루 호출 수 (서버 함수만 쓰고, 앱은 못 건드림)
create table public.api_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  kind text not null,
  count int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.api_usage enable row level security;  -- 정책 없음 = 사용자 접근 불가
revoke all on public.api_usage from anon, authenticated;

create or replace function public.bump_api_usage(p_user uuid, p_kind text, p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into api_usage(user_id, day, kind, count) values (p_user, current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = api_usage.count + 1
  returning count into v;
  return v <= p_limit;
end $$;
revoke all on function public.bump_api_usage(uuid, text, int) from public, anon, authenticated;
grant execute on function public.bump_api_usage(uuid, text, int) to service_role;


-- ---------- 20261201000000_lists_stays.sql ----------

-- 3-3 나만의 장소 모음 · 숙소 후보 비교 · (내보내기는 앱에서 처리)

-- 1) 나만의 장소 모음 ("오사카 맛집 후보", "다음에 갈 카페")
create table public.place_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index place_lists_user_idx on public.place_lists(user_id, created_at desc);

create table public.place_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.place_lists(id) on delete cascade,
  place_source text not null check (place_source in ('our', 'google')),
  place_ref text not null,
  added_at timestamptz not null default now(),
  unique (list_id, place_source, place_ref)
);

alter table public.place_lists enable row level security;
alter table public.place_list_items enable row level security;
create policy "본인 모음" on public.place_lists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "본인 모음 항목" on public.place_list_items for all
  using (exists (select 1 from public.place_lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.place_lists l where l.id = list_id and l.user_id = auth.uid()));

-- 2) 숙소 후보 비교 → 하나를 골라 여행에 고정
create table public.trip_stay_candidates (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  place_source text not null check (place_source in ('our', 'google')),
  place_ref text not null,
  memo text not null default '' check (char_length(memo) <= 500),
  price_note text not null default '' check (char_length(price_note) <= 60), -- 사용자가 직접 적는 가격 메모
  created_at timestamptz not null default now(),
  unique (trip_id, place_source, place_ref)
);
alter table public.trip_stay_candidates enable row level security;
create policy "본인 숙소 후보" on public.trip_stay_candidates for all
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid()));

alter table public.trips add column if not exists stay_place_source text check (stay_place_source in ('our', 'google'));
alter table public.trips add column if not exists stay_place_ref text;


-- ---------- 20261202000000_guidebook_course_codes.sql ----------

-- Phase 4 (결제 제외): 가이드북 코스 · 이용권 코드 · 내 일정으로 불러오기

-- 1) 코스의 각 장소와 리노의 팁 (가이드북 본문). 미리보기 일차는 누구나, 나머지는 보유자만
create table public.guidebook_stops (
  id uuid primary key default gen_random_uuid(),
  guidebook_id text not null references public.guidebooks(id) on delete cascade,
  day_number int not null,
  sort_order int not null,
  place_id text not null references public.places(id),
  tip text not null default '',
  unique (guidebook_id, day_number, sort_order)
);
alter table public.guidebook_stops enable row level security;

-- 보유 여부 = 검증된 구매 기록(스토어·웹 결제 또는 이용권 코드)
create or replace function public.owns_guidebook(p_guidebook text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from purchases where guidebook_id = p_guidebook and user_id = auth.uid() and receipt_status = 'verified');
$$;
grant execute on function public.owns_guidebook(text) to anon, authenticated;

create policy "가이드북 장소 열람" on public.guidebook_stops for select using (
  exists (
    select 1 from public.guidebooks g where g.id = guidebook_id and g.published
      and (day_number <= g.preview_days or public.owns_guidebook(g.id))
  )
);

-- 2) 이용권 코드 (베타 테스터·이벤트 선물용). 코드는 해시만 저장하고 사용자는 표를 볼 수 없다
alter table public.purchases drop constraint if exists purchases_store_check;
alter table public.purchases add constraint purchases_store_check check (store in ('apple', 'google', 'web', 'code'));

create table public.guidebook_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  guidebook_id text not null references public.guidebooks(id) on delete cascade,
  max_uses int not null default 1 check (max_uses > 0),
  used_count int not null default 0,
  expires_at timestamptz,
  memo text not null default '',             -- 예: '인스타 이벤트 12월'
  created_at timestamptz not null default now()
);
alter table public.guidebook_codes enable row level security;   -- 정책 없음 = 사용자 접근 불가
revoke all on public.guidebook_codes from anon, authenticated;

create table public.guidebook_code_uses (
  code_id uuid not null references public.guidebook_codes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  used_at timestamptz not null default now(),
  primary key (code_id, user_id)
);
alter table public.guidebook_code_uses enable row level security;
revoke all on public.guidebook_code_uses from anon, authenticated;

-- 코드 정규화: 대소문자·공백·하이픈 무시
create or replace function public.normalize_code(p text) returns text language sql immutable as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- 관리자용(대시보드 SQL 편집기에서 실행): 코드 만들기
create or replace function public.create_guidebook_code(p_guidebook text, p_code text, p_max_uses int default 1, p_expires timestamptz default null, p_memo text default '')
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare v uuid;
begin
  if length(normalize_code(p_code)) < 6 then raise exception 'CODE_TOO_SHORT'; end if;
  insert into guidebook_codes(code_hash, guidebook_id, max_uses, expires_at, memo)
  values (encode(digest(normalize_code(p_code), 'sha256'), 'hex'), p_guidebook, p_max_uses, p_expires, p_memo)
  returning id into v;
  return v;
end $$;
revoke all on function public.create_guidebook_code(text, text, int, timestamptz, text) from public, anon, authenticated;

-- 사용자용: 코드 등록 → 검증된 구매 기록 생성. 하루 시도 횟수 제한(무작위 대입 방지)
-- 주의: 실패를 예외로 던지면 시도 횟수 기록까지 되돌려져 제한이 무력해진다 → 결과를 값으로 돌려준다
create or replace function public.redeem_guidebook_code(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_user uuid := auth.uid();
  c guidebook_codes%rowtype;
begin
  if v_user is null then return jsonb_build_object('error', 'NOT_AUTHENTICATED'); end if;
  if not bump_api_usage(v_user, 'redeem', 10) then return jsonb_build_object('error', 'TOO_MANY_ATTEMPTS'); end if;
  select * into c from guidebook_codes where code_hash = encode(digest(normalize_code(p_code), 'sha256'), 'hex') for update;
  if not found then return jsonb_build_object('error', 'INVALID_CODE'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('error', 'CODE_EXPIRED'); end if;
  if exists (select 1 from purchases where user_id = v_user and guidebook_id = c.guidebook_id and receipt_status = 'verified') then
    return jsonb_build_object('guidebook_id', c.guidebook_id);  -- 이미 보유: 횟수를 쓰지 않음
  end if;
  if c.used_count >= c.max_uses then return jsonb_build_object('error', 'CODE_USED_UP'); end if;
  insert into guidebook_code_uses(code_id, user_id) values (c.id, v_user);
  update guidebook_codes set used_count = used_count + 1 where id = c.id;
  insert into purchases(user_id, guidebook_id, store, receipt_status) values (v_user, c.guidebook_id, 'code', 'verified')
  on conflict (user_id, guidebook_id, store) do update set receipt_status = 'verified';
  return jsonb_build_object('guidebook_id', c.guidebook_id);
end $$;
revoke all on function public.redeem_guidebook_code(text) from public, anon;
grant execute on function public.redeem_guidebook_code(text) to authenticated;

-- 3) 내 일정으로 불러오기: 보유한 가이드북 코스를 내 여행으로 복사 (무료 횟수 차감 없음)
--    복사본은 사용자 일정이라 자유롭게 고칠 수 있고, 원본이 바뀌어도 그대로 유지된다
create or replace function public.import_guidebook(p_guidebook text, p_start date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  g guidebooks%rowtype;
  v_trip uuid;
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into g from guidebooks where id = p_guidebook and published;
  if not found then raise exception 'GUIDEBOOK_NOT_FOUND'; end if;
  if not exists (select 1 from purchases where user_id = v_user and guidebook_id = g.id and receipt_status = 'verified') then
    raise exception 'NOT_OWNED';
  end if;
  insert into trips(user_id, city, start_date, end_date, companion, style, from_guidebook_id)
  values (v_user, g.city, p_start, p_start + (g.days - 1), '', '가이드북 코스', g.id)
  returning id into v_trip;
  insert into trip_days(trip_id, day_number, date)
  select v_trip, n, p_start + (n - 1) from generate_series(1, g.days) n;
  insert into itinerary_items(trip_day_id, place_id, place_source, sort_order)
  select d.id, s.place_id, 'our', row_number() over (partition by s.day_number order by s.sort_order) - 1
  from guidebook_stops s join trip_days d on d.trip_id = v_trip and d.day_number = s.day_number
  where s.guidebook_id = g.id;
  return v_trip;
end $$;
revoke all on function public.import_guidebook(text, date) from public, anon;
grant execute on function public.import_guidebook(text, date) to authenticated;

-- 4) 목차(일차 제목)는 누구나 보이게, 코스 장소는 guidebook_stops(잠금 적용)로만.
--    예전 guidebook_days.place_ids에는 전체 코스가 들어 있어 잠금을 우회할 수 있으므로 지운다.
drop policy if exists "가이드북 일차 열람" on public.guidebook_days;
create policy "가이드북 목차 공개" on public.guidebook_days for select using (
  exists (select 1 from public.guidebooks g where g.id = guidebook_id and g.published)
);
alter table public.guidebook_days drop column if exists place_ids;


-- ---------- 20261203000000_api_grants.sql ----------

-- 앱(Data API)이 쓰는 권한을 명시적으로 준다.
-- (Supabase 프로젝트 설정에 따라 새 테이블이 자동으로 열리지 않을 수 있어서. 실제 접근 범위는 RLS 정책이 정한다)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.places, public.guidebooks, public.guidebook_days, public.guidebook_stops to anon;

-- 사용자가 직접 만지면 안 되는 표는 다시 막는다 (서버 함수만 사용)
revoke all on public.api_usage, public.guidebook_codes, public.guidebook_code_uses from anon, authenticated;
-- 여행 추가·구매 기록·무료 횟수는 서버 함수로만 (RLS 정책도 없지만 권한까지 닫아 둔다)
revoke insert on public.trips from authenticated;
revoke insert, update, delete on public.purchases, public.usage_counter from authenticated;


-- ---------- 20261204000000_admin.sql ----------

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


-- ---------- seed.sql ----------

-- 샘플 데이터 (화면 확인용). 실제 판매 전에 공식 출처 확인값으로 바꾼다.
insert into public.guidebooks (id, city, title, theme, days, preview_days, published)
values ('osaka-3n4d', '오사카', '오사카 3박 4일', '먹고 걷고 찍는 첫 오사카', 4, 1, true)
on conflict (id) do nothing;

insert into public.places (id, name, category, lat, lng, area, note, source) values
  ('osk-dotonbori', '도톤보리', 'attraction', 34.6687, 135.5013, '난바', '공식 일정 확인 전', 'sample'),
  ('osk-kuromon', '구로몬 시장', 'food', 34.6652, 135.5066, '닛폰바시', '대표 메뉴: 해산물 꼬치', 'sample'),
  ('osk-shinsaibashi', '신사이바시스지', 'shop', 34.6748, 135.5012, '신사이바시', '일정 근처 쇼핑 거리', 'sample'),
  ('osk-castle', '오사카성 공원', 'attraction', 34.6873, 135.5262, '모리노미야', '공식 일정 확인 전', 'sample'),
  ('osk-umeda-sky', '우메다 스카이빌딩', 'photo', 34.7053, 135.4896, '우메다', '촬영 팁: 해 질 녘 전망대', 'sample'),
  ('osk-nakazakicho', '나카자키초 골목 카페', 'cafe', 34.7088, 135.504, '나카자키초', '동선 중 휴식 지점', 'sample'),
  ('osk-namba-stay', '난바 권역 숙소', 'stay', 34.6655, 135.501, '난바', '교통 중심, 첫날·마지막 날 이동이 짧음', 'sample'),
  ('osk-shinsekai', '츠텐카쿠·신세카이', 'photo', 34.6525, 135.5063, '신세카이', '촬영 팁: 네온 간판, 야간 모드', 'sample')
on conflict (id) do nothing;

insert into public.guidebook_days (guidebook_id, day_number, title) values
  ('osaka-3n4d', 1, '난바 도착과 도톤보리 밤'),
  ('osaka-3n4d', 2, '오사카성과 강변 산책'),
  ('osaka-3n4d', 3, '우메다 전망과 신세카이 네온'),
  ('osaka-3n4d', 4, '시장 아침 후 출국')
on conflict (guidebook_id, day_number) do nothing;

-- 오사카 3박 4일 코스 + 리노의 팁 (샘플 문구 — 판매 전에 직접 다녀온 내용과 공식 정보로 교체)
insert into public.guidebook_stops (guidebook_id, day_number, sort_order, place_id, tip) values
  ('osaka-3n4d', 1, 0, 'osk-namba-stay', '첫날은 난바 권역에 짐을 풀면 공항 열차와 저녁 동선이 짧아져요.'),
  ('osaka-3n4d', 1, 1, 'osk-dotonbori', '해가 진 뒤 강 건너편 다리에서 간판이 물에 비치는 구도로 찍어 보세요.'),
  ('osaka-3n4d', 1, 2, 'osk-shinsaibashi', '아케이드라 비 오는 날 대체 코스로도 좋아요.'),
  ('osaka-3n4d', 2, 0, 'osk-castle', '천수각 입장 여부와 시간은 방문 전 공식 사이트에서 확인하세요.'),
  ('osaka-3n4d', 2, 1, 'osk-nakazakicho', '골목 카페가 모여 있어 오후 휴식 지점으로 넣었어요.'),
  ('osaka-3n4d', 3, 0, 'osk-umeda-sky', '해 질 녘 30분 전에 올라가면 낮·노을·야경을 한 번에 담을 수 있어요.'),
  ('osaka-3n4d', 3, 1, 'osk-shinsekai', '네온 간판은 아이폰 야간 모드보다 노출을 살짝 낮추는 편이 선명해요.'),
  ('osaka-3n4d', 4, 0, 'osk-kuromon', '출국 전 아침 식사 코스. 공항 가는 열차 시간을 먼저 정하고 움직이세요.')
on conflict (guidebook_id, day_number, sort_order) do nothing;


-- 설치 확인: 아래 결과가 4 / 8 이면 성공
select (select count(*) from public.guidebook_days) as 목차_일수, (select count(*) from public.guidebook_stops) as 코스_장소수;
