/**
 * 디자인 토큰 — 모든 화면은 이 값만 쓴다. (설계서 10장, LINUS 네이비 — docs/LINUS_색상설계.md)
 * 규칙: 대표 네이비(brand)는 배너·강조에, 행동 버튼은 진한 네이비(action)에, 오류·잠금은 진홍(danger)에.
 * 카드는 그림자 없이 평평하게, 썸네일과 글자로만 구분한다.
 */
export const color = {
  bg: '#FFFFFF',
  surface: '#F5F7FA', // 입력창·카드 바탕
  line: '#DDE2EA',
  ink: '#1B2333', // 본문 글자
  sub: '#5D6779', // 보조 글자
  faint: '#AAB4C3',
  brand: '#3A5A98', // 대표 네이비 — 배너·강조 단어
  brandSoft: '#F3F6FB',
  action: '#2F4A7D', // 버튼·선택 상태
  actionPressed: '#182848',
  actionSoft: '#E6ECF6',
  danger: '#B3202C', // 오류·잠금·할인
  rating: '#FFB803',
  white: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.4)',
} as const;

/** 글자 크기(pt): 제목 22 / 소제목 17 / 본문 15 / 보조 13. display는 홈 헤드라인 전용 */
export const font = {
  display: { fontSize: 30, lineHeight: 38, fontWeight: '800' as const, letterSpacing: -0.6 },
  title: { fontSize: 22, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.4 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const, letterSpacing: -0.2 },
  bodyBold: { fontSize: 15, lineHeight: 22, fontWeight: '700' as const, letterSpacing: -0.2 },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const, letterSpacing: -0.1 },
} as const;
// 글꼴: 제목 잘난체 / 본문 Pretendard 예정. assets/fonts에 넣고 expo-font로 불러오면 된다(라이선스 확인 후).

/** 간격은 4의 배수만 */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 4, md: 8, lg: 12, xl: 16, full: 999 } as const;

/** 넓은 화면(PC 웹) 기준 폭 — 이보다 넓으면 사이드바 + 가운데 정렬 콘텐츠 */
export const layout = { wideBreakpoint: 900, contentMaxWidth: 960 } as const;
