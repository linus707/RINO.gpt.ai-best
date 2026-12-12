import { ensureSession, supabase } from '@/lib/supabase';
import type { CategoryKey } from '@/constants/categories';
import type { Place } from './data';
import { usePlacesStore } from './store';

type Row = {
  id: string; city: string; name: string; category: CategoryKey; area: string | null; lat: number; lng: number; note: string | null;
  source: string; verified_at: string | null; hours: string; fee: string; source_url: string; published: boolean;
};
export const fromPlaceRow = (r: Row): Place => ({
  id: r.id, city: r.city, name: r.name, category: r.category, area: r.area ?? '', lat: r.lat, lng: r.lng, note: r.note ?? '',
  source: r.source, verifiedAt: r.verified_at, hours: r.hours, fee: r.fee, sourceUrl: r.source_url, published: r.published,
});
export const PLACE_COLS = 'id,city,name,category,area,lat,lng,note,source,verified_at,hours,fee,source_url,published';

/** 서버에서 리노 추천 장소를 불러와 캐시에 넣는다 (관리자는 비공개 포함). 실패하면 샘플을 그대로 쓴다 */
export async function loadOurPlaces() {
  if (!supabase) return;
  await ensureSession();
  const { data, error } = await supabase.from('places').select(PLACE_COLS).order('city').order('name');
  if (error) throw error;
  const list = (data as Row[]).map(fromPlaceRow);
  usePlacesStore.getState().set(list.length ? list : null);
}
