/** 웹이 하위 경로(/trip 등)에 올라가 있을 때의 앞부분. 로컬·앱에서는 빈 문자열 */
export const WEB_BASE = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');

/** GitHub Pages는 없는 주소를 404.html로 보낸다 → 404.html이 원래 주소를 기억해 앱 첫 화면으로 보내면, 앱이 그 주소로 되돌린다 */
export const REDIRECT_KEY = 'rino-trip-redirect';
