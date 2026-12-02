import { create } from 'zustand';
import type { Place } from './data';

/** 리노 추천 장소 캐시 — 앱 시작 때 한 번 불러오고, 관리자가 고치면 다시 불러온다 */
type S = { places: Place[] | null; version: number; set: (p: Place[] | null) => void };
export const usePlacesStore = create<S>()((set) => ({
  places: null,
  version: 0,
  set: (places) => set((s) => ({ places, version: s.version + 1 })),
}));
