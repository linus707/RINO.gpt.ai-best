import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Tag } from '@/components/Badges';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Field, Msg, Panel, Row, Toggle } from '@/components/admin/ui';
import { categoryOf } from '@/constants/categories';
import { color, radius, space } from '@/constants/design';
import { adminListGuidebooks, adminListPlaces, adminSaveGuidebook, type AdminGuidebook } from '@/features/admin/api';
import { guidebooksKey } from '@/features/guidebooks/hooks';
import { CITIES, citySlug } from '@/features/trips/cities';

const blankBook = (): AdminGuidebook => ({ id: '', city: '오사카', title: '', theme: '', days: 3, preview_days: 1, published: false, toc: [], stops: [] });

/** 가이드북 코스·팁 — 정보, 일차별 제목, 장소 순서, 리노 팁을 고치고 한 번에 저장 */
export default function AdminGuidebooks() {
  const qc = useQueryClient();
  const books = useQuery({ queryKey: ['admin-guidebooks'], queryFn: adminListGuidebooks });
  const places = useQuery({ queryKey: ['admin-places'], queryFn: adminListPlaces });
  const [g, setG] = useState<AdminGuidebook | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [day, setDay] = useState(1);
  const [picker, setPicker] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean }>({ t: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!g && books.data?.length) setG(books.data[0]); }, [books.data]);

  const upd = (patch: Partial<AdminGuidebook>) => setG((x) => (x ? { ...x, ...patch } : x));
  const dayStops = g ? g.stops.filter((s) => s.day === day) : [];
  const setDayStops = (next: AdminGuidebook['stops']) => g && upd({ stops: [...g.stops.filter((s) => s.day !== day), ...next.map((s, i) => ({ ...s, order: i }))] });
  const move = (i: number, d: number) => { const a = [...dayStops]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setDayStops(a); };
  const tocTitle = (n: number) => g?.toc.find((t) => t.day === n)?.title ?? '';
  const setToc = (n: number, title: string) => g && upd({ toc: [...g.toc.filter((t) => t.day !== n), { day: n, title }].sort((a, b) => a.day - b.day) });
  const cityPlaces = (places.data ?? []).filter((p) => p.city === g?.city);
  const name = (id: string) => (places.data ?? []).find((p) => p.id === id);

  const save = async () => {
    if (!g) return;
    setBusy(true); setMsg({ t: '' });
    try {
      await adminSaveGuidebook(g);
      setMsg({ t: g.published ? '저장했어요. 앱에 바로 반영돼요' : '저장했어요 (비공개 상태라 앱에는 아직 안 보여요)', ok: true });
      setIsNew(false);
      qc.invalidateQueries({ queryKey: ['admin-guidebooks'] });
      qc.invalidateQueries({ queryKey: guidebooksKey });
    } catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.lg, gap: space.sm }}>
        <AppText v="title" style={{ flex: 1 }}>가이드북 코스</AppText>
        <Button label="+ 새 가이드북" onPress={() => { setG(blankBook()); setIsNew(true); setDay(1); setMsg({ t: '' }); }} style={{ minHeight: 40 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}>
        {(books.data ?? []).map((b) => <Chip key={b.id} label={`${b.title}${b.published ? '' : ' (비공개)'}`} selected={!isNew && g?.id === b.id} onPress={() => { setG(b); setIsNew(false); setDay(1); setMsg({ t: '' }); }} />)}
      </ScrollView>
      {!g ? <AppText color={color.sub}>{books.isLoading ? '불러오는 중…' : '가이드북이 없어요'}</AppText> : (
        <>
          <Panel title="기본 정보" right={<Tag label={g.published ? '공개' : '비공개'} tone={g.published ? 'brand' : 'outline'} />}>
            <Row>
              <Field label="가이드북 ID" value={g.id} onChangeText={(t) => upd({ id: t })} editable={isNew} autoCapitalize="none"
                hint={isNew ? `영어 소문자·숫자·하이픈 (예: ${citySlug(g.city)}-3n4d). 만든 뒤 바꿀 수 없어요` : '바꿀 수 없어요'} />
              <Field label="제목" value={g.title} onChangeText={(t) => upd({ title: t })} placeholder="예: 후쿠오카 2박 3일" />
            </Row>
            <Field label="한 줄 소개" value={g.theme} onChangeText={(t) => upd({ theme: t })} placeholder="예: 먹고 걷고 찍는 첫 오사카" />
            <AppText v="caption" style={{ fontWeight: '700', marginBottom: space.xs }}>도시</AppText>
            <View style={s.wrap}>{CITIES.map((c) => <Chip key={c.name} label={c.name} selected={g.city === c.name} onPress={() => upd({ city: c.name })} />)}</View>
            <Row>
              <Field label="일수" value={String(g.days)} inputMode="numeric" onChangeText={(t) => upd({ days: Math.max(1, Math.min(14, Number(t.replace(/\D/g, '')) || 1)) })} />
              <Field label="무료 미리보기 일수" value={String(g.preview_days)} inputMode="numeric" onChangeText={(t) => upd({ preview_days: Math.max(0, Math.min(g.days, Number(t.replace(/\D/g, '')) || 0)) })} hint="보통 1 (1일차만 무료)" />
            </Row>
            <Toggle label="앱에 공개" value={g.published} onChange={(v) => upd({ published: v })} />
          </Panel>

          <Panel title="일차별 코스와 리노 팁">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}>
              {Array.from({ length: g.days }, (_, i) => i + 1).map((n) => (
                <Chip key={n} label={`${n}일차${n <= g.preview_days ? ' · 무료' : ''}`} selected={day === n} onPress={() => { setDay(n); setPicker(false); }} />
              ))}
            </ScrollView>
            <Field label={`${day}일차 제목`} value={tocTitle(day)} onChangeText={(t) => setToc(day, t)} placeholder="예: 난바 도착과 도톤보리 밤" />
            {dayStops.map((st, i) => {
              const p = name(st.place_id);
              return (
                <View key={`${st.place_id}-${i}`} style={s.stop}>
                  <View style={s.stopHead}>
                    <View style={[s.num, { backgroundColor: p ? categoryOf(p.category).color : color.faint }]}><AppText v="caption" color={color.white} style={{ fontWeight: '800' }}>{i + 1}</AppText></View>
                    <AppText v="bodyBold" style={{ flex: 1 }} numberOfLines={1}>{p?.name ?? `${st.place_id} (없는 장소)`}</AppText>
                    <Pressable onPress={() => move(i, -1)} accessibilityLabel="위로" style={s.iconBtn}><AppText>▲</AppText></Pressable>
                    <Pressable onPress={() => move(i, 1)} accessibilityLabel="아래로" style={s.iconBtn}><AppText>▼</AppText></Pressable>
                    <Pressable onPress={() => setDayStops(dayStops.filter((_, j) => j !== i))} accessibilityLabel="빼기" style={s.iconBtn}><Icon name="close" size={16} color={color.sub} /></Pressable>
                  </View>
                  <Field label="리노 팁" value={st.tip} multiline onChangeText={(t) => setDayStops(dayStops.map((x, j) => (j === i ? { ...x, tip: t } : x)))}
                    placeholder="직접 가 보고 느낀 점, 촬영 구도, 동선 팁" />
                </View>
              );
            })}
            {picker ? (
              <View style={s.picker}>
                <AppText v="caption" color={color.sub} style={{ marginBottom: space.sm }}>{g.city}의 리노 추천 장소에서 골라요 (없으면 "리노 추천 장소"에서 먼저 등록)</AppText>
                <View style={s.wrap}>
                  {cityPlaces.map((p) => (
                    <Chip key={p.id} label={`${categoryOf(p.category).label} · ${p.name}`}
                      onPress={() => { setDayStops([...dayStops, { day, order: dayStops.length, place_id: p.id, tip: '' }]); setPicker(false); }} />
                  ))}
                </View>
                {!cityPlaces.length ? <AppText v="caption" color={color.danger}>이 도시에 등록된 장소가 없어요</AppText> : null}
              </View>
            ) : (
              <Button label={`+ ${day}일차에 장소 추가`} variant="secondary" onPress={() => setPicker(true)} style={{ alignSelf: 'flex-start' }} />
            )}
          </Panel>
          <Msg text={msg.t} ok={msg.ok} />
          <Button label="가이드북 저장" onPress={save} loading={busy} style={{ alignSelf: 'flex-start', minWidth: 200 }} />
          <AppText v="caption" color={color.sub} style={{ marginTop: space.sm }}>
            이미 "내 일정으로 불러오기" 한 사용자의 일정은 바뀌지 않아요(복사본). 새로 불러오는 사람부터 반영돼요.
          </AppText>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginBottom: space.md },
  stop: { backgroundColor: color.surface, borderRadius: radius.md, padding: space.md, marginBottom: space.sm },
  stopHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: color.bg },
  picker: { backgroundColor: color.actionSoft, borderRadius: radius.md, padding: space.md },
});
