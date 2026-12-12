/**
 * 여행 만들기에서 고르는 도시와 지도 기본 중심 (핀이 없을 때).
 * linuscompany 여행 홈(/travel/config.js)의 도시 목록과 맞춰 둔다 → 도시 카드의 "일정 짜기"로 바로 이어진다.
 */
export const CITIES = [
  { name: '오사카', slug: 'osaka', lat: 34.6687, lng: 135.5013 },
  { name: '후쿠오카', slug: 'fukuoka', lat: 33.5902, lng: 130.4017 },
  { name: '도쿄', slug: 'tokyo', lat: 35.6812, lng: 139.7671 },
  { name: '방콕', slug: 'bangkok', lat: 13.7563, lng: 100.5018 },
  { name: '다낭', slug: 'danang', lat: 16.0544, lng: 108.2022 },
  { name: '파리', slug: 'paris', lat: 48.8566, lng: 2.3522 },
  { name: '로마', slug: 'rome', lat: 41.9028, lng: 12.4964 },
  { name: '뉴욕', slug: 'newyork', lat: 40.7128, lng: -74.006 },
  { name: '시드니', slug: 'sydney', lat: -33.8688, lng: 151.2093 },
] as const;

export const cityCenter = (name: string) => CITIES.find((c) => c.name === name) ?? CITIES[0];
export const isKnownCity = (name: string | undefined) => !!name && CITIES.some((c) => c.name === name);
export const citySlug = (name: string) => CITIES.find((c) => c.name === name)?.slug ?? 'city';
