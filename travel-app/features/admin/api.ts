import type { CategoryKey } from '@/constants/categories';
import type { Place } from '@/features/places/data';
import { PLACE_COLS, fromPlaceRow, loadOurPlaces } from '@/features/places/ourApi';
import { citySlug } from '@/features/trips/cities';
import { ensureSession, supabase } from '@/lib/supabase';
import { hotelsFromSheet, type SheetHotel } from './csv';

/**
 * 관리자 화면용 서버 호출. 권한은 서버가 판정한다(profiles.role = 'admin' 이 아니면 거절).
 * 앱 화면에서 숨기는 것은 편의일 뿐, 보안은 DB 규칙(RLS)과 서버 함수가 맡는다.
 */
const need = () => { if (!supabase) throw new Error('DEMO_MODE'); return supabase; };

export async function fetchIsAdmin(): Promise<boolean> {
  if (!supabase) return false;
  await ensureSession();
  const { data, error } = await supabase.rpc('is_admin');
  if (error) return false;
  return data === true;
}

export async function adminSignIn(email: string, password: string) {
  const { error } = await need().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// ── 리노 추천 장소 ──
export async function adminListPlaces(): Promise<Place[]> {
  await ensureSession();
  const { data, error } = await need().from('places').select(PLACE_COLS).order('city').order('category').order('name');
  if (error) throw error;
  return (data as Parameters<typeof fromPlaceRow>[0][]).map(fromPlaceRow);
}

export type PlaceForm = {
  id: string; city: string; name: string; category: CategoryKey; area: string; lat: string; lng: string; note: string;
  hours: string; fee: string; sourceUrl: string; verifiedAt: string; published: boolean;
};

export function validatePlace(f: PlaceForm): string | null {
  if (!/^[a-z0-9-]{3,60}$/.test(f.id)) return '장소 ID는 영어 소문자·숫자·하이픈 3자 이상이에요 (예: osk-dotonbori)';
  if (!f.name.trim()) return '이름을 적어 주세요';
  const lat = Number(f.lat), lng = Number(f.lng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) return '위도·경도를 숫자로 적어 주세요 (예: 34.6687 / 135.5013)';
  if (f.verifiedAt && !/^\d{4}-\d{2}-\d{2}$/.test(f.verifiedAt)) return '확인일은 2026-12-01 형식이에요';
  if (f.sourceUrl && !/^https?:\/\//.test(f.sourceUrl)) return '공식 출처는 http로 시작하는 주소여야 해요';
  if ((f.hours || f.fee) && !f.verifiedAt) return '영업시간·입장료를 적으면 확인일도 함께 적어 주세요 (공식 확인값만 저장)';
  return null;
}

export async function adminSavePlace(f: PlaceForm) {
  const err = validatePlace(f);
  if (err) throw new Error(err);
  await ensureSession();
  const { error } = await need().from('places').upsert({
    id: f.id, city: f.city, name: f.name.trim(), category: f.category, area: f.area.trim(), lat: Number(f.lat), lng: Number(f.lng),
    note: f.note.trim(), hours: f.hours.trim(), fee: f.fee.trim(), source_url: f.sourceUrl.trim(),
    verified_at: f.verifiedAt || null, published: f.published, source: f.verifiedAt ? 'official' : 'curated', updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.code === '42501' ? '관리자 권한이 없어요' : error.message);
  await loadOurPlaces();
}

export async function adminDeletePlace(id: string) {
  await ensureSession();
  const { error } = await need().from('places').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') throw new Error('가이드북 코스에 쓰이는 장소라 지울 수 없어요. 대신 "공개"를 꺼 주세요.');
    throw new Error(error.message);
  }
  await loadOurPlaces();
}

// ── 숙소 지도(구글 시트) 가져오기 ──
export async function previewSheet(url: string): Promise<SheetHotel[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`시트를 불러오지 못했어요 (${res.status})`);
  return hotelsFromSheet(await res.text());
}

export async function adminImportHotels(city: string, hotels: SheetHotel[]) {
  await ensureSession();
  const rows = hotels.map((h) => ({
    id: `stay-${citySlug(city)}-${h.key.toLowerCase().replace(/[^a-z0-9]/g, '') || 'x'}`,
    city, name: h.name, category: 'stay', area: h.area, lat: h.lat, lng: h.lng, note: h.note, source: 'sheet',
    source_url: /^https?:\/\//.test(h.link) ? h.link : '', published: true, updated_at: new Date().toISOString(),
  }));
  const { error } = await need().from('places').upsert(rows);
  if (error) throw new Error(error.message);
  await loadOurPlaces();
  return rows.length;
}

// ── 가이드북 ──
export type AdminGuidebook = {
  id: string; city: string; title: string; theme: string; days: number; preview_days: number; published: boolean;
  toc: { day: number; title: string }[];
  stops: { day: number; order: number; place_id: string; tip: string }[];
};

export async function adminListGuidebooks(): Promise<AdminGuidebook[]> {
  await ensureSession();
  const { data, error } = await need().from('guidebooks')
    .select('id,city,title,theme,days,preview_days,published,guidebook_days(day_number,title),guidebook_stops(day_number,sort_order,place_id,tip)').order('id');
  if (error) throw error;
  type R = Omit<AdminGuidebook, 'toc' | 'stops'> & { theme: string | null; guidebook_days: { day_number: number; title: string }[]; guidebook_stops: { day_number: number; sort_order: number; place_id: string; tip: string }[] };
  return (data as R[]).map((g) => ({
    id: g.id, city: g.city, title: g.title, theme: g.theme ?? '', days: g.days, preview_days: g.preview_days, published: g.published,
    toc: g.guidebook_days.map((d) => ({ day: d.day_number, title: d.title })).sort((a, b) => a.day - b.day),
    stops: g.guidebook_stops.map((s) => ({ day: s.day_number, order: s.sort_order, place_id: s.place_id, tip: s.tip }))
      .sort((a, b) => a.day - b.day || a.order - b.order),
  }));
}

export async function adminSaveGuidebook(g: AdminGuidebook) {
  if (!g.title.trim()) throw new Error('제목을 적어 주세요');
  await ensureSession();
  const stops = g.stops.filter((s) => s.day <= g.days).map((s, i, arr) => ({ ...s, order: arr.filter((x, j) => x.day === s.day && j < i).length }));
  const { error } = await need().rpc('admin_save_guidebook', { p: { ...g, stops } });
  if (error) throw new Error(error.message.includes('NOT_ADMIN') ? '관리자 권한이 없어요' : error.message.includes('BAD_ID') ? '가이드북 ID는 영어 소문자·숫자·하이픈이에요' : error.message);
}

// ── 이용권 코드 ──
export type AdminCode = { id: string; guidebook_id: string; memo: string; max_uses: number; used_count: number; expires_at: string | null; created_at: string };
export async function adminListCodes(): Promise<AdminCode[]> {
  await ensureSession();
  const { data, error } = await need().rpc('admin_list_codes');
  if (error) throw error;
  return data as AdminCode[];
}
export async function adminCreateCode(p: { guidebookId: string; code: string; maxUses: number; expires: string; memo: string }) {
  if (p.code.replace(/[^A-Za-z0-9]/g, '').length < 6) throw new Error('코드는 영문·숫자 6자 이상이에요');
  if (p.expires && !/^\d{4}-\d{2}-\d{2}$/.test(p.expires)) throw new Error('만료일은 2027-03-31 형식이에요');
  await ensureSession();
  const { error } = await need().rpc('admin_create_code', {
    p_guidebook: p.guidebookId, p_code: p.code, p_max_uses: p.maxUses,
    p_expires: p.expires ? `${p.expires}T23:59:59+09:00` : null, p_memo: p.memo,
  });
  if (error) throw new Error(error.code === '23505' ? '이미 있는 코드예요. 다른 코드를 써 주세요' : error.message);
}
export async function adminExpireCode(id: string) {
  await ensureSession();
  const { error } = await need().rpc('admin_expire_code', { p_id: id });
  if (error) throw error;
}

/** 외우기 쉬운 코드 만들기 (헷갈리는 글자 0·O·1·I 제외) */
export function randomCode(prefix = 'RINO') {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = () => Array.from({ length: 4 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  return `${prefix}-${pick()}-${pick()}`;
}

// ── 사용 현황 ──
export type AdminStats = {
  users_total: number; users_member: number; users_7d: number; trips_total: number; trips_7d: number; trips_from_guidebook: number;
  free_exhausted: number; saved_total: number; owners: number;
  top_cities: { city: string; n: number }[]; top_places: { source: 'our' | 'google'; id: string; n: number }[];
};
export async function adminStats(): Promise<AdminStats> {
  await ensureSession();
  const { data, error } = await need().rpc('admin_stats');
  if (error) throw error;
  return data as AdminStats;
}
