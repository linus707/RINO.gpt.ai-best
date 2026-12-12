import { Linking, Platform } from 'react-native';

/** linuscompany 여행 사이트 주소 — 웹에서는 같은 사이트 안에서, 앱에서는 브라우저로 연다 */
const ORIGIN = 'https://linuscompany.co.kr';
export function openSite(path: '/travel/' | '/travel-map/' | string) {
  if (Platform.OS === 'web') { window.location.href = path; return; }
  Linking.openURL(ORIGIN + path);
}
