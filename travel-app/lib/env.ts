/**
 * 앱에서 읽는 환경변수 이름은 여기 한 곳에만 둔다. 값은 .env (커밋 금지), 이름은 .env.example
 * Supabase 연결 화면이 보여 주는 이름이 버전마다 달라서(ANON_KEY / PUBLISHABLE_KEY / KEY) 셋 다 받는다.
 * 넣는 값은 공개용 키(sb_publishable_... 또는 anon)뿐 — 비밀 키(sb_secret_..., service_role)는 절대 넣지 않는다.
 */
const publicKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  '';

export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: publicKey,
};

/** 비밀 키를 실수로 넣으면 앱에 실리지 않게 막는다 */
if (env.supabaseAnonKey.startsWith('sb_secret_')) {
  throw new Error('비밀 키(sb_secret_)는 앱에 넣으면 안 돼요. Publishable key를 넣어 주세요.');
}

/** Supabase 값이 없으면 데모 모드 — 기기 안에만 저장하고 화면 흐름만 확인한다 */
export const isDemoMode = !env.supabaseUrl || !env.supabaseAnonKey;
