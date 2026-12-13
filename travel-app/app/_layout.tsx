import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { AuthListener } from '@/components/AuthListener';
import { PlacesGate } from '@/components/PlacesGate';
import { color } from '@/constants/design';
import { REDIRECT_KEY, WEB_BASE } from '@/lib/webBase';

/** 전체 레이아웃: 서버 데이터(TanStack Query) + 화면 쌓기(Stack). 탭은 (tabs)/_layout.tsx */
export default function RootLayout() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  // 웹: 새로고침·직접 들어온 주소(예: /trip/itinerary)를 404.html이 기억해 두었다면 그 화면으로 되돌린다
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      const saved = sessionStorage.getItem(REDIRECT_KEY);
      if (!saved) return;
      sessionStorage.removeItem(REDIRECT_KEY);
      const path = saved.startsWith(WEB_BASE + '/') ? saved.slice(WEB_BASE.length) : saved;
      if (path && path !== '/') setTimeout(() => router.replace(path as never), 0);
    } catch {}
  }, []);
  return (
    <QueryClientProvider client={qc}>
      <AuthListener />
      <StatusBar style="dark" />
      <PlacesGate>
      <Stack
        screenOptions={{
          headerTintColor: color.ink,
          headerStyle: { backgroundColor: color.bg },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: color.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="trip/new" options={{ title: '여행 만들기', presentation: 'modal' }} />
        <Stack.Screen name="place/search" options={{ title: '장소 탐색' }} />
        <Stack.Screen name="place/[id]" options={{ title: '장소' }} />
        <Stack.Screen name="guidebook/[id]/index" options={{ title: '가이드북' }} />
        <Stack.Screen name="guidebook/[id]/course" options={{ title: '전체 코스' }} />
        <Stack.Screen name="saved" options={{ title: '저장한 장소 · 내 모음' }} />
        <Stack.Screen name="lists/[id]" options={{ title: '모음' }} />
        <Stack.Screen name="trip/stay" options={{ title: '숙소 후보 비교' }} />
        <Stack.Screen name="login" options={{ title: '로그인 · 가입', presentation: 'modal' }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ headerShown: false, title: '리노 트립 관리' }} />
      </Stack>
      </PlacesGate>
    </QueryClientProvider>
  );
}
