import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Tag } from '@/components/Badges';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { MapView } from '@/components/MapView';
import { Field, Msg, Panel, Row, Toggle } from '@/components/admin/ui';
import { CATEGORIES, categoryOf, type CategoryKey } from '@/constants/categories';
import { color, radius, space } from '@/constants/design';
import { adminDeletePlace, adminImportHotels, adminListPlaces, adminSavePlace, previewSheet, type PlaceForm } from '@/features/admin/api';
import type { SheetHotel } from '@/features/admin/csv';
import type { Place } from '@/features/places/data';
import { CITIES, citySlug } from '@/features/trips/cities';

const toForm = (p: Place): PlaceForm => ({
  id: p.id, city: p.city, name: p.name, category: p.category, area: p.area, lat: String(p.lat), lng: String(p.lng), note: p.note,
  hours: p.hours ?? '', fee: p.fee ?? '', sourceUrl: p.sourceUrl ?? '', verifiedAt: p.verifiedAt ?? '', published: p.published !== false,
});
const blank = (city: string): PlaceForm => ({
  id: `${citySlug(city)}-`, city, name: '', category: 'attraction', area: '', lat: String(CITIES.find((c) => c.name === city)?.lat ?? ''),
  lng: String(CITIES.find((c) => c.name === city)?.lng ?? ''), note: '', hours: '', fee: '', sourceUrl: '', verifiedAt: '', published: true,
});

/** 리노 추천 장소 — 도시별 목록 + 편집 + 숙소 지도 시트 가져오기 */
export default function AdminPlaces() {
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin-places'], queryFn: adminListPlaces });
  const [city, setCity] = useState<string>('오사카');
  const [cat, setCat] = useState<CategoryKey | 'all'>('all');
  const [form, setForm] = useState<PlaceForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean }>({ t: '' });
  const [busy, setBusy] = useState(false);
  const rows = (list.data ?? []).filter((p) => p.city === city && (cat === 'all' || p.category === cat));
  const set = (k: keyof PlaceForm) => (v: string | boolean) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = async () => {
    if (!form) return;
    if (isNew && list.data?.some((p) => p.id === form.id)) return setMsg({ t: '이미 있는 장소 ID예요. 다른 ID를 써 주세요' });
    setBusy(true); setMsg({ t: '' });
    try { await adminSavePlace(form); setMsg({ t: '저장했어요. 앱에 바로 반영돼요', ok: true }); setIsNew(false); qc.invalidateQueries({ queryKey: ['admin-places'] }); }
    catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!form) return;
    setBusy(true);
    try { await adminDeletePlace(form.id); setForm(null); setMsg({ t: '지웠어요', ok: true }); qc.invalidateQueries({ queryKey: ['admin-places'] }); }
    catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };

  const editor = form ? (
    <Panel title={isNew ? '새 장소' : '장소 편집'} right={!isNew ? <Tag label={form.published ? '공개' : '숨김'} tone={form.published ? 'brand' : 'outline'} /> : null} style={wide ? { flex: 1 } : undefined}>
      <Row>
        <Field label="장소 ID" value={form.id} onChangeText={set('id')} editable={isNew} autoCapitalize="none" hint={isNew ? '영어 소문자·숫자·하이픈 (예: osk-dotonbori). 만든 뒤에는 바꿀 수 없어요' : '바꿀 수 없어요'} />
        <Field label="이름" value={form.name} onChangeText={set('name')} />
      </Row>
      <AppText v="caption" style={s.label}>도시</AppText>
      <View style={s.wrap}>{CITIES.map((c) => <Chip key={c.name} label={c.name} selected={form.city === c.name} onPress={() => set('city')(c.name)} />)}</View>
      <AppText v="caption" style={s.label}>카테고리</AppText>
      <View style={s.wrap}>{CATEGORIES.map((c) => <Chip key={c.key} label={c.label} selected={form.category === c.key} onPress={() => set('category')(c.key)} />)}</View>
      <Row>
        <Field label="동네" value={form.area} onChangeText={set('area')} />
        <Field label="위도" value={form.lat} onChangeText={set('lat')} inputMode="decimal" />
        <Field label="경도" value={form.lng} onChangeText={set('lng')} inputMode="decimal" hint="Google 지도에서 장소를 길게 눌러 나온 숫자 두 개" />
      </Row>
      {Number.isFinite(Number(form.lat)) && Number.isFinite(Number(form.lng)) && form.lat && form.lng ? (
        <View style={{ marginBottom: space.md }}>
          <MapView height={200} pins={[{ id: 'p', order: 1, lat: Number(form.lat), lng: Number(form.lng), label: form.name || '위치', color: categoryOf(form.category).color }]} />
        </View>
      ) : null}
      <Field label="한 줄 메모 (목록에 보이는 설명·팁)" value={form.note} onChangeText={set('note')} />
      <Panel style={{ backgroundColor: color.surface, borderWidth: 0 }}>
        <AppText v="bodyBold">공식 확인 정보</AppText>
        <AppText v="caption" color={color.sub} style={{ marginBottom: space.md }}>공식 사이트에서 확인한 값만 적고 확인일을 함께 적어요. 모르면 비워 두세요.</AppText>
        <Row>
          <Field label="영업시간" value={form.hours} onChangeText={set('hours')} placeholder="예: 9:00–17:00 (월 휴무)" />
          <Field label="입장료·가격대" value={form.fee} onChangeText={set('fee')} placeholder="예: 성인 600엔" />
        </Row>
        <Row>
          <Field label="확인일" value={form.verifiedAt} onChangeText={set('verifiedAt')} placeholder="2026-12-01" />
          <Field label="공식 출처 주소" value={form.sourceUrl} onChangeText={set('sourceUrl')} autoCapitalize="none" placeholder="https://" />
        </Row>
      </Panel>
      <Toggle label="앱에 공개" value={form.published} onChange={set('published')} />
      <Msg text={msg.t} ok={msg.ok} />
      <Row gap={space.sm}>
        <Button label="저장" onPress={save} loading={busy} />
        <Button label="닫기" variant="secondary" onPress={() => { setForm(null); setMsg({ t: '' }); }} />
        {!isNew ? <Button label="삭제" variant="ghost" onPress={remove} /> : null}
      </Row>
    </Panel>
  ) : null;

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.lg, gap: space.sm }}>
        <AppText v="title" style={{ flex: 1 }}>리노 추천 장소</AppText>
        <Button label="+ 새 장소" onPress={() => { setForm(blank(city)); setIsNew(true); setMsg({ t: '' }); }} style={{ minHeight: 40 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.sm }}>
        {CITIES.map((c) => <Chip key={c.name} label={`${c.name} ${(list.data ?? []).filter((p) => p.city === c.name).length}`} selected={city === c.name} onPress={() => setCity(c.name)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}>
        <Chip label="전체" selected={cat === 'all'} onPress={() => setCat('all')} />
        {CATEGORIES.map((c) => <Chip key={c.key} label={c.label} selected={cat === c.key} onPress={() => setCat(c.key)} />)}
      </ScrollView>
      {msg.t && !form ? <Msg text={msg.t} ok={msg.ok} /> : null}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg, alignItems: 'flex-start' }}>
        <Panel title={`${city} · ${rows.length}곳`} style={wide ? { width: 420 } : { alignSelf: 'stretch' }}>
          {list.isLoading ? <AppText color={color.sub}>불러오는 중…</AppText> : rows.length ? rows.map((p) => {
            const c = categoryOf(p.category);
            return (
              <Pressable key={p.id} onPress={() => { setForm(toForm(p)); setIsNew(false); setMsg({ t: '' }); }} accessibilityRole="button"
                style={[s.item, form?.id === p.id && !isNew && s.itemOn]}>
                <View style={[s.dot, { backgroundColor: c.color }]} />
                <View style={{ flex: 1 }}>
                  <AppText v="bodyBold" numberOfLines={1}>{p.name}</AppText>
                  <AppText v="caption" color={color.sub} numberOfLines={1}>{c.label} · {p.area} · {p.id}</AppText>
                </View>
                {p.published === false ? <Tag label="숨김" tone="outline" /> : p.verifiedAt ? <Tag label="확인됨" tone="rating" /> : null}
              </Pressable>
            );
          }) : <AppText v="caption" color={color.sub}>이 도시에 등록된 장소가 없어요. "+ 새 장소"나 아래 숙소 지도 가져오기를 써 보세요.</AppText>}
        </Panel>
        {wide ? editor : null}
      </View>
      {!wide ? editor : null}
      <SheetImport city={city} onDone={() => qc.invalidateQueries({ queryKey: ['admin-places'] })} />
    </View>
  );
}

/** 숙소 지도(구글 시트) → 리노 추천 숙소로 가져오기 */
function SheetImport({ city, onDone }: { city: string; onDone: () => void }) {
  const [url, setUrl] = useState('https://linuscompany.co.kr/travel-map/data/sample.csv');
  const [rows, setRows] = useState<SheetHotel[] | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean }>({ t: '' });
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true); setMsg({ t: '' }); setRows(null);
    try { const r = await previewSheet(url.trim()); setRows(r); if (!r.length) setMsg({ t: '시트에서 "호텔" 줄을 찾지 못했어요' }); }
    catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };
  const run = async () => {
    if (!rows?.length) return;
    setBusy(true);
    try { const n = await adminImportHotels(city, rows); setMsg({ t: `${city} 숙소 ${n}곳을 리노 추천 숙소로 가져왔어요`, ok: true }); setRows(null); onDone(); }
    catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };
  return (
    <Panel title="숙소 지도에서 가져오기">
      <AppText v="caption" color={color.sub} style={{ marginBottom: space.md }}>
        숙소 지도(/travel-map)에 쓰는 구글 시트의 "웹에 게시 → CSV" 주소를 넣으면, "호텔" 줄을 {city}의 리노 추천 숙소로 가져와요.
        같은 번호는 덮어써서 여러 번 가져와도 중복되지 않아요. 가져온 숙소는 앱의 숙소 후보 비교에서 바로 쓸 수 있어요.
      </AppText>
      <Row gap={space.sm}>
        <Field label="시트 CSV 주소" value={url} onChangeText={setUrl} autoCapitalize="none" />
        <View style={{ justifyContent: 'center', paddingTop: space.lg }}><Button label="미리보기" variant="secondary" onPress={load} loading={busy && !rows} /></View>
      </Row>
      {rows?.length ? (
        <View>
          {rows.map((h) => <AppText key={h.key} v="caption">{h.key}. {h.name} · {h.area} ({h.lat.toFixed(4)}, {h.lng.toFixed(4)})</AppText>)}
          <Button label={`${city}에 ${rows.length}곳 가져오기`} onPress={run} loading={busy} style={{ marginTop: space.md, alignSelf: 'flex-start' }} />
        </View>
      ) : null}
      <Msg text={msg.t} ok={msg.ok} />
    </Panel>
  );
}

const s = StyleSheet.create({
  label: { fontWeight: '700', marginBottom: space.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginBottom: space.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md },
  itemOn: { backgroundColor: color.actionSoft },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
