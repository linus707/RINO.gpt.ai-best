import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { color } from '@/constants/design';
import { loadOurPlaces } from '@/features/places/ourApi';
import { usePlacesStore } from '@/features/places/store';
import { isDemoMode } from '@/lib/env';

/**
 * 리노 추천 장소를 먼저 불러온 뒤 화면을 그린다(작은 표라 금방 끝남).
 * 서버가 늦거나 실패하면 3초 뒤 샘플로 그대로 진행한다.
 */
export function PlacesGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(isDemoMode);
  usePlacesStore((s) => s.version); // 장소가 바뀌면 화면 전체를 다시 그림
  useEffect(() => {
    if (isDemoMode) return;
    const t = setTimeout(() => setReady(true), 3000);
    loadOurPlaces().catch(() => {}).finally(() => { clearTimeout(t); setReady(true); });
    return () => clearTimeout(t);
  }, []);
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.bg }}><ActivityIndicator color={color.action} /></View>;
  return <>{children}</>;
}
