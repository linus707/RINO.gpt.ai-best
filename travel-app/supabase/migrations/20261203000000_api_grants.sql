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
