import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Panel, Row, Stat } from '@/components/admin/ui';
import { color, space } from '@/constants/design';
import { adminStats } from '@/features/admin/api';
import { placeById } from '@/features/places/data';

/** 사용 현황 — 숫자만 모아 본다 (개인 정보는 보여 주지 않음) */
export default function AdminHome() {
  const q = useQuery({ queryKey: ['admin-stats'], queryFn: adminStats });
  const d = q.data;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.lg }}>
        <AppText v="title" style={{ flex: 1 }}>사용 현황</AppText>
        <Button label="새로고침" variant="secondary" onPress={() => q.refetch()} loading={q.isFetching} style={{ minHeight: 40 }} />
      </View>
      {q.error ? <AppText color={color.danger}>불러오지 못했어요: {(q.error as Error).message}</AppText> : null}
      {d ? (
        <>
          <Row>
            <Stat label="전체 사용자" value={d.users_total} sub={`가입 회원 ${d.users_member}명 · 최근 7일 +${d.users_7d}`} />
            <Stat label="만든 여행" value={d.trips_total} sub={`최근 7일 +${d.trips_7d}`} />
            <Stat label="가이드북 코스로 만든 여행" value={d.trips_from_guidebook} />
            <Stat label="가이드북 보유자" value={d.owners} sub="결제 + 이용권 코드" />
          </Row>
          <View style={{ height: space.md }} />
          <Row>
            <Stat label="무료 5회를 다 쓴 사람" value={d.free_exhausted} sub="추가 결제 수요 신호" />
            <Stat label="저장(하트)된 장소" value={d.saved_total} />
          </Row>
          <View style={{ height: space.lg }} />
          <Row gap={space.lg}>
            <Panel title="많이 가는 도시" style={{ flex: 1, minWidth: 280 }}>
              {d.top_cities.length ? d.top_cities.map((c) => <Line key={c.city} name={c.city} n={c.n} max={d.top_cities[0].n} />) : <AppText v="caption" color={color.sub}>아직 없어요</AppText>}
            </Panel>
            <Panel title="일정에 많이 담긴 장소" style={{ flex: 1, minWidth: 280 }}>
              {d.top_places.length ? d.top_places.map((p) => (
                <Line key={`${p.source}:${p.id}`} name={p.source === 'our' ? placeById(p.id)?.name ?? p.id : `Google 장소 (${p.id.slice(0, 10)}…)`} n={p.n} max={d.top_places[0].n} />
              )) : <AppText v="caption" color={color.sub}>아직 없어요</AppText>}
            </Panel>
          </Row>
        </>
      ) : null}
    </View>
  );
}

function Line({ name, n, max }: { name: string; n: number; max: number }) {
  return (
    <View style={{ marginBottom: space.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText v="body" numberOfLines={1} style={{ flex: 1 }}>{name}</AppText>
        <AppText v="bodyBold">{n}</AppText>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color.surface, marginTop: 4 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: color.action, width: `${Math.max(4, (n / Math.max(1, max)) * 100)}%` }} />
      </View>
    </View>
  );
}
