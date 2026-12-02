/** 아주 작은 CSV 읽기 (따옴표·쉼표·줄바꿈 포함 칸 처리) — 숙소 지도 구글 시트 가져오기용 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

/** 숙소 지도 시트의 '호텔' 줄 → 리노 추천 숙소 후보 */
export type SheetHotel = { key: string; name: string; area: string; lat: number; lng: number; note: string; link: string };
export function hotelsFromSheet(text: string): SheetHotel[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) return [];
  const col = (name: string) => head.findIndex((h) => h.trim() === name);
  const at = (r: string[], name: string) => (col(name) >= 0 ? (r[col(name)] ?? '').trim() : '');
  return rows
    .filter((r) => at(r, '구분') === '호텔')
    .map((r, i) => ({
      key: at(r, '번호') || String(i + 1),
      name: at(r, '이름'),
      area: at(r, '동네'),
      lat: Number(at(r, '위도')),
      lng: Number(at(r, '경도')),
      note: at(r, '한줄소개') || at(r, '장점'),
      link: at(r, '상세링크') || at(r, '구글맵'),
    }))
    .filter((h) => h.name && Number.isFinite(h.lat) && Number.isFinite(h.lng) && h.lat !== 0);
}
