import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json을 기본으로 쓰고, 빌드할 때만 필요한 값을 환경변수에서 붙인다.
 * - ANDROID_GOOGLE_MAPS_API_KEY: Android 정식 빌드(EAS)용 Google 지도 키. Expo Go 개발 중에는 없어도 된다.
 * - EXPO_WEB_BASE: 웹을 하위 경로에 올릴 때 (예: linuscompany.co.kr/trip → "/trip"). 로컬 개발에서는 비워 둔다.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: {
    ...(config.experiments ?? {}),
    ...(process.env.EXPO_WEB_BASE ? { baseUrl: process.env.EXPO_WEB_BASE } : {}),
  },
  plugins: [
    ...(config.plugins ?? []),
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.ANDROID_GOOGLE_MAPS_API_KEY }],
  ],
});
