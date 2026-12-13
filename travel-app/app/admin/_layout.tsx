import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Slot, router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field, Msg, Panel } from '@/components/admin/ui';
import { color, radius, space } from '@/constants/design';
import { adminSignIn, fetchIsAdmin } from '@/features/admin/api';
import { useAccount } from '@/features/auth/hooks';
import { isDemoMode } from '@/lib/env';
import { useAuthStore } from '@/stores/authStore';

const NAV = [
  { href: '/admin', label: '사용 현황' },
  { href: '/admin/places', label: '리노 추천 장소' },
  { href: '/admin/guidebooks', label: '가이드북 코스' },
  { href: '/admin/codes', label: '이용권 코드' },
] as const;

/** 관리자 화면 틀 — 관리자 계정만 들어올 수 있다 (권한 판정은 서버) */
export default function AdminLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const path = usePathname();
  const account = useAccount();
  const userId = useAuthStore((s) => s.session?.user.id);
  const admin = useQuery({ queryKey: ['is-admin', userId], queryFn: fetchIsAdmin, enabled: !isDemoMode && !!userId });

  if (isDemoMode) return <Gate title="관리자 화면은 서버 연결이 필요해요" body=".env에 Supabase 주소와 공개 키를 넣은 뒤 다시 열어 주세요." />;
  if (account.kind === 'loading' || (admin.isLoading && account.kind === 'member')) return <Gate title="확인 중…" body="" />;
  if (account.kind !== 'member') return <AdminLogin />;
  if (!admin.data) {
    return (
      <Gate title="관리자 권한이 없는 계정이에요" body={`${account.email ?? '이 계정'}은 일반 사용자예요. Supabase SQL Editor에서 관리자로 지정한 계정으로 로그인해 주세요.`}>
        <AdminLogin compact />
      </Gate>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.surface }} edges={['top']}>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        <View style={[wide ? s.side : s.topbar]}>
          {wide ? <AppText v="subtitle" style={{ paddingHorizontal: space.md, marginBottom: space.lg, fontWeight: '800' }}>리노 트립 관리</AppText> : null}
          <ScrollView horizontal={!wide} showsHorizontalScrollIndicator={false} contentContainerStyle={wide ? { gap: 4 } : { gap: space.sm, paddingHorizontal: space.md }}>
            {NAV.map((n) => {
              const on = n.href === '/admin' ? path === '/admin' : path.startsWith(n.href);
              return (
                <Pressable key={n.href} onPress={() => router.replace(n.href)} accessibilityRole="link" accessibilityState={{ selected: on }}
                  style={[s.nav, on && s.navOn]}>
                  <AppText v="bodyBold" color={on ? color.action : color.ink}>{n.label}</AppText>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.replace('/')} accessibilityRole="link" style={s.nav}>
              <AppText v="body" color={color.sub}>← 앱으로</AppText>
            </Pressable>
          </ScrollView>
          {wide ? <AppText v="caption" color={color.sub} style={{ padding: space.md, marginTop: 'auto' as never }}>{account.email}</AppText> : null}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? space.xxl : space.lg, maxWidth: 1280, width: '100%', alignSelf: 'center' }}>
          <Slot />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function Gate({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', padding: space.lg }}>
      <View style={{ width: '100%', maxWidth: 440 }}>
        <Panel>
          <AppText v="title">{title}</AppText>
          {body ? <AppText v="body" color={color.sub} style={{ marginTop: space.xs }}>{body}</AppText> : null}
          {children}
          <Button label="앱으로 돌아가기" variant="ghost" onPress={() => router.replace('/')} style={{ marginTop: space.md }} />
        </Panel>
      </View>
    </SafeAreaView>
  );
}

/** 관리자 로그인 — 이메일+비밀번호 (메일 발송 서비스 없이도 동작. 계정은 Supabase 대시보드에서 만든다) */
function AdminLogin({ compact }: { compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const go = async () => {
    setBusy(true); setErr('');
    try { await adminSignIn(email.trim(), pw); qc.invalidateQueries(); }
    catch { setErr('이메일 또는 비밀번호가 맞지 않아요'); }
    finally { setBusy(false); }
  };
  const form = (
    <View style={{ marginTop: space.lg }}>
      <Field label="관리자 이메일" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="비밀번호" value={pw} onChangeText={setPw} secureTextEntry autoComplete="password" onSubmitEditing={go} />
      <Msg text={err} />
      <Button label="관리자로 로그인" onPress={go} loading={busy} disabled={!email || !pw} />
    </View>
  );
  if (compact) return form;
  return <Gate title="관리자 로그인" body="리노 트립 관리 화면이에요. 관리자 계정으로 로그인해 주세요.">{form}</Gate>;
}

const s = StyleSheet.create({
  side: { width: 230, backgroundColor: color.bg, borderRightWidth: 1, borderRightColor: color.line, paddingVertical: space.xl, paddingHorizontal: space.sm },
  topbar: { backgroundColor: color.bg, borderBottomWidth: 1, borderBottomColor: color.line, paddingVertical: space.sm },
  nav: { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.md, justifyContent: 'center' },
  navOn: { backgroundColor: color.actionSoft },
});
