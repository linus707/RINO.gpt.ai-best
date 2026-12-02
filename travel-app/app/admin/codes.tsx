import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Tag } from '@/components/Badges';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Field, Msg, Panel, Row } from '@/components/admin/ui';
import { color, space } from '@/constants/design';
import { adminCreateCode, adminExpireCode, adminListCodes, adminListGuidebooks, randomCode } from '@/features/admin/api';

/** 이용권 코드 — 발급, 사용 현황, 만료시키기 (코드 원문은 저장되지 않으니 발급할 때 꼭 복사해 두기) */
export default function AdminCodes() {
  const qc = useQueryClient();
  const codes = useQuery({ queryKey: ['admin-codes'], queryFn: adminListCodes });
  const books = useQuery({ queryKey: ['admin-guidebooks'], queryFn: adminListGuidebooks });
  const [book, setBook] = useState('osaka-3n4d');
  const [code, setCode] = useState(randomCode());
  const [max, setMax] = useState('30');
  const [expires, setExpires] = useState('');
  const [memo, setMemo] = useState('');
  const [msg, setMsg] = useState<{ t: string; ok?: boolean }>({ t: '' });
  const [made, setMade] = useState('');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true); setMsg({ t: '' }); setMade('');
    try {
      await adminCreateCode({ guidebookId: book, code: code.trim(), maxUses: Math.max(1, Number(max) || 1), expires, memo });
      setMade(code.trim()); setMsg({ t: '발급했어요. 아래 코드를 지금 복사해 두세요 (나중에 다시 볼 수 없어요)', ok: true });
      setCode(randomCode()); setMemo('');
      qc.invalidateQueries({ queryKey: ['admin-codes'] });
    } catch (e) { setMsg({ t: (e as Error).message }); }
    finally { setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard?.writeText(made); setMsg({ t: '복사했어요', ok: true }); } catch { /* 앱에서는 길게 눌러 복사 */ } };
  const status = (c: { expires_at: string | null; used_count: number; max_uses: number }) =>
    c.expires_at && new Date(c.expires_at) < new Date() ? '만료' : c.used_count >= c.max_uses ? '모두 사용' : '사용 가능';

  return (
    <View>
      <AppText v="title" style={{ marginBottom: space.lg }}>이용권 코드</AppText>
      <Panel title="새 코드 발급">
        <AppText v="caption" style={{ fontWeight: '700', marginBottom: space.xs }}>가이드북</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginBottom: space.md }}>
          {(books.data ?? []).map((b) => <Chip key={b.id} label={b.title} selected={book === b.id} onPress={() => setBook(b.id)} />)}
        </View>
        <Row>
          <Field label="코드" value={code} onChangeText={setCode} autoCapitalize="characters" hint="그대로 쓰거나 원하는 단어로 바꿔도 돼요 (영문·숫자 6자 이상)" />
          <Field label="최대 사용 인원" value={max} onChangeText={(t) => setMax(t.replace(/\D/g, ''))} inputMode="numeric" />
          <Field label="만료일 (비우면 없음)" value={expires} onChangeText={setExpires} placeholder="2027-03-31" />
        </Row>
        <Field label="메모 (어디에 쓰는 코드인지)" value={memo} onChangeText={setMemo} placeholder="예: 인스타 12월 이벤트 당첨자" />
        <Row gap={space.sm}>
          <Button label="발급하기" onPress={create} loading={busy} />
          <Button label="코드 새로 만들기" variant="secondary" onPress={() => setCode(randomCode())} />
        </Row>
        <Msg text={msg.t} ok={msg.ok} />
        {made ? (
          <View style={{ backgroundColor: color.actionSoft, padding: space.lg, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <AppText selectable style={{ fontSize: 24, fontWeight: '800', letterSpacing: 2, flex: 1 }}>{made}</AppText>
            <Button label="복사" variant="secondary" onPress={copy} />
          </View>
        ) : null}
      </Panel>
      <Panel title={`발급한 코드 ${codes.data?.length ?? 0}개`} right={<Button label="새로고침" variant="ghost" onPress={() => codes.refetch()} />}>
        {codes.error ? <AppText color={color.danger}>{(codes.error as Error).message}</AppText> : null}
        {(codes.data ?? []).map((c) => (
          <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.line, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 200 }}>
              <AppText v="bodyBold">{c.memo || '(메모 없음)'}</AppText>
              <AppText v="caption" color={color.sub}>{c.guidebook_id} · 발급 {c.created_at.slice(0, 10)}{c.expires_at ? ` · 만료 ${c.expires_at.slice(0, 10)}` : ''}</AppText>
            </View>
            <AppText v="bodyBold">{c.used_count} / {c.max_uses}명</AppText>
            <Tag label={status(c)} tone={status(c) === '사용 가능' ? 'brand' : 'outline'} />
            {status(c) === '사용 가능' ? (
              <Button label="만료시키기" variant="ghost" onPress={async () => { await adminExpireCode(c.id); qc.invalidateQueries({ queryKey: ['admin-codes'] }); }} />
            ) : null}
          </View>
        ))}
        {!codes.isLoading && !codes.data?.length ? <AppText v="caption" color={color.sub}>아직 발급한 코드가 없어요</AppText> : null}
      </Panel>
    </View>
  );
}
