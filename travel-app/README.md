# 리노 트립 — 여행 앱 (Phase 1 뼈대 · Phase 2 일정·동선 · Phase 3-1 로그인 · 3-2 장소 검색·저장 · 3-3 모음·숙소 비교·내보내기 · 4 가이드북 코스·이용권 코드)

아이폰 · 안드로이드 · 웹을 **코드 하나**로 만드는 여행 앱의 뼈대예요.
구조 설계서(`travel-app-architecture.docx`) 11장 Phase 1 범위를 그대로 옮겼고, 디자인은 **D안(레드 배너 & 블루 버튼)**, 홈 화면 배치는 참고 코드(가운데 큰 헤드라인 + 버튼 하나 + 카테고리 줄 + 썸네일 카드)를 따랐어요.

> 앱 이름 "리노 트립"은 임시예요(설계서 13장: 앱 이름·아이콘 미정).

## 바로 실행해 보기

```bash
cd travel-app
npm install
npx expo start
```

- **아이폰·안드로이드**: 폰에 Expo Go 앱을 깔고, 터미널에 뜬 QR 코드를 찍으면 열려요.
- **웹**: 터미널에서 `w` 키를 누르면 브라우저에서 열려요.
- `.env`가 없으면 **데모 모드**로 동작해요. 서버 없이 이 기기에만 저장되고, 무료 5회 차감까지 그대로 체험할 수 있어요.

## 서버(Supabase) 연결하기

1. [supabase.com](https://supabase.com)에서 프로젝트를 만들어요.
2. **가장 쉬운 방법**: SQL Editor에 `supabase/setup_all.sql` 전체를 붙여 넣고 한 번 Run (마이그레이션 + 샘플을 합친 파일, 결과가 4 / 8이면 성공). 또는 `supabase/migrations/` 안의 파일을 **이름 순서대로** 실행하고(`..._init.sql` → `..._itinerary_reorder.sql` → `..._auth_accounts.sql` → `..._saved_places_google.sql` → `..._lists_stays.sql` → `..._guidebook_course_codes.sql` → `..._api_grants.sql`), 이어서 `supabase/seed.sql`(오사카 샘플)을 실행해요.
3. Authentication → Sign In / Providers에서 **Anonymous sign-ins**를 켜요. 로그인 전에도 사용자별로 무료 횟수를 세기 위해서예요.
4. `.env.example`을 복사해 `.env`를 만들고, Project URL과 anon(공개) 키를 넣어요.
5. `npx expo start`를 다시 실행하면 데모 모드 표시가 사라져요.

> 비밀 키(service_role 키, 결제 검증 키)는 앱 코드나 `.env`에 넣지 말고 Supabase Edge Functions에만 두세요.

## Phase 1 완료 기준 체크리스트

| 항목 | 상태 | 확인 방법 |
|---|---|---|
| 프로젝트·환경 (Expo + TS + Router, 폴더 구조, .env.example) | ✅ | iOS·Android 번들, 웹 빌드 성공 |
| 네비게이션 (하단 탭 5개, 넓은 화면은 사이드바) | ✅ | 폭 900px 이상이면 왼쪽 사이드바 |
| 화면 틀 7개 + 빈 상태 | ✅ | 모든 화면에 제목·빈 상태·다음 버튼 |
| 디자인 토큰 (`constants/design.ts`) | ✅ | 색·글자·간격은 토큰만 사용 |
| 데이터 틀 (Supabase 연결, 테이블 SQL, 로그인 틀) | ✅ | SQL은 PostgreSQL 16에서 실행 검증 |
| 무료 5회 틀 (서버 판정, 차감, 0회 안내) | ✅ | 5회 뒤 6번째 생성은 서버가 거절 |
| 오사카 샘플 자리 (카드, 잠금, 첫날 미리보기) | ✅ | 샘플 표시 포함 |

## Phase 4 (결제 제외) 가이드북 코스 · 이용권 코드 · 내 일정으로 불러오기

결제는 가격·PG가 정해진 뒤 붙이고, 그 전에 **결제 없이도 돌아가는 부분**을 먼저 만들었어요.

- **가이드북 본문이 서버로**: 목차(일차 제목)는 누구나, 코스 장소와 **리노 팁**은 미리보기 일차(1일차)만 누구나·나머지는 **보유자만** 보여요(DB 보안 규칙으로 잠금). 예전 표에 코스 전체가 들어 있던 열은 지웠어요.
- **이용권 코드**: 베타 테스터·인스타 이벤트 당첨자에게 코드를 주면, 앱에서 등록해 전체 코스를 열어요. 등록하면 **결제와 같은 '구매 기록'(store=code)** 이 생겨서, 나중에 결제를 붙여도 화면·권한 구조가 그대로예요.
  - 코드는 원문 대신 해시만 저장, 대소문자·하이픈·공백 무시, 사용 인원·만료일 지정, 사용자 1명당 하루 10번까지만 시도(무작위 대입 방지)
- **전체 코스 화면**: 일차별 지도·장소·리노 팁
- **내 일정으로 불러오기**: 출발일만 고르면 코스가 내 여행으로 복사돼요. **무료 횟수는 줄지 않고**, 복사본은 자유롭게 고칠 수 있으며 원본이 바뀌어도 그대로예요(설계서 7장). 몇 번이든 다시 불러올 수 있어요.
- 마이페이지 "내 가이드북", 스토어 "코드 등록" 버튼

### 이용권 코드 만들기 (리노가 Supabase 대시보드 → SQL Editor에서)
```sql
select create_guidebook_code('osaka-3n4d', 'RINO-BETA-2027', 30, '2027-03-31', '베타 테스터 30명');
```
- 순서대로: 가이드북 id, 코드(6자 이상), 최대 사용 인원, 만료일(없으면 `null`), 메모
- 쓰인 현황: `select memo, used_count, max_uses, expires_at from guidebook_codes;`
- 데모 모드에서는 `DEMO-OSAKA`로 체험할 수 있어요.

| 확인한 것 (로컬 Supabase·빈 DB에서 전체 마이그레이션 적용까지) | 결과 |
|---|---|
| 로그인 없이 목차 4일은 보이고 코스는 1일차 3곳만 | ✅ |
| 코드 등록(소문자·공백 허용) → 8곳 전체 열림, 구매 기록 store=code | ✅ |
| 같은 사람 재등록 시 횟수 안 씀, 인원 초과·만료 거절, 하루 10번 넘게 틀리면 막힘 | ✅ |
| 사용자는 코드 표를 못 봄, 보유 안 하면 불러오기 불가 | ✅ |
| 불러오기: 4일·8곳·순서 그대로, 무료 횟수 그대로 | ✅ |
| 앱 화면: 코드 등록 → 전체 코스(지도·팁) → 불러오기 → 일정 화면 | ✅ |

## Phase 3-3 내 모음 · 숙소 후보 비교 · 내 데이터 내보내기

- **내 모음**: "오사카 야경 코스"처럼 이름 붙인 모음을 만들고, 장소 상세의 "모음에 담기"로 넣고 빼요. 저장한 장소 화면의 "내 모음" 탭에서 이름 바꾸기·삭제.
- **숙소 후보 비교** (설계서 Phase 3 체크리스트): 일정 맨 위 숙소 카드 → 후보 추가(숙소 검색) → 지도에서 후보 A·B·C와 그날 동선을 함께 보고, **1일차·마지막 날·전체 평균 직선 거리**, 내가 적은 **가격 메모·메모**로 비교 → "이 숙소로 정하기"로 고정. 정한 숙소는 일정 맨 위와 지도에 '숙' 핀으로 보여요. 거리는 직선 거리예요(이동 시간 아님).
- **내 데이터 내보내기**: 마이페이지에서 엑셀용 CSV(한글 깨짐 방지) / 전체 백업 JSON. 일정·숙소·숙소 후보·저장한 장소·메모·모음이 담기고, Google 장소는 이름 대신 장소 ID와 Google 지도 링크로 담겨요(약관상 Google 정보를 밖으로 복사하지 않음). 웹은 바로 내려받기, 앱은 공유 창으로 저장해요.

| 확인한 것 (로컬 Supabase로 실제 실행) | 결과 |
|---|---|
| 모음 만들기·담기, 빈 이름 막기, 남의 모음 못 보고 못 넣음 | ✅ |
| 숙소 후보 추가·중복 방지·하나로 정하기, 남의 여행엔 못 넣고 못 바꿈, 여행 삭제 시 후보도 삭제 | ✅ |
| 앱 화면: 숙소 후보 2곳 거리 비교 → 가격 메모 → 정하기 → 새로고침 후 유지 → 일정·지도에 숙소 표시 | ✅ |
| 앱 화면: 모음 만들고 담기 → 모음 화면 확인 | ✅ |
| 내보내기: CSV(BOM 포함·엑셀 수식 주입 방지)·JSON 내려받기, Google 장소 이름은 빠짐 | ✅ |
| 데모 모드에서도 같은 흐름 동작 | ✅ |

## Phase 3-2 장소 검색(Google)·저장(하트)·메모

- **장소 탐색**: 위에는 "리노 추천"(우리가 확인한 장소), 아래는 Google 검색 결과. 검색 버튼이나 카테고리를 눌렀을 때만 Google을 불러요(글자마다 부르지 않아 비용 절약).
- **담기·하트**: Google 장소도 일정에 담고 지도에 핀으로 보여요. 하트를 누르면 "저장한 장소"에 모이고, 상세 화면에서 **내 별점·다녀온 날·메모**를 남겨요.
- **약관 지키기**: DB에는 Google 장소의 **ID만** 저장해요. 이름·주소·좌표는 화면을 열 때 서버 함수(`places`)로 받아 앱 메모리에만 둬요. Google 정보가 보이는 곳에는 "Google Maps" 출처를 표시해요.
- **비용 안전장치**: Google 키는 서버 함수에만 있어요. 평점·영업시간·전화처럼 비싼 필드는 요청하지 않고, 사용자 1명당 하루 검색 100회·상세 400회로 제한해요. 영업시간·후기는 "Google 지도에서 보기" 링크로 연결해요.

| 확인한 것 (로컬 Supabase + 가짜 Google 서버로 실제 실행) | 결과 |
|---|---|
| 로그인 안 한 호출 거절, 검색 결과를 앱 카테고리 6개로 변환 | ✅ |
| 카테고리만 눌러도 "오사카 숙소"처럼 검색, 한국어·도시 주변 우선 | ✅ |
| 비싼 필드 요청 안 함, 이상한 장소 id 걸러냄, 하루 한도 초과 시 거절 | ✅ |
| Google 장소 하트·메모·별점·다녀옴 저장, 중복 저장 방지, 남의 저장 못 봄 | ✅ |
| 앱 화면: 검색 → 담기 → 새로고침 후에도 일정·지도에 이름과 핀 → 메모 저장 → 저장 목록 | ✅ |
| 실제 Google 키로 검색 | ⏳ 아래 설정 후 확인 필요 |

### Google 키 설정 (리노가 직접)
1. [Google Cloud 콘솔](https://console.cloud.google.com)에서 프로젝트를 만들고 결제 계정을 연결해요(무료 사용량 안에서도 필요).
2. API 및 서비스 → **Places API (New)** 사용 설정
3. 사용자 인증 정보 → API 키 만들기 → **API 제한: Places API (New)만** 선택
4. 할당량에서 하루 요청 수 상한을 걸고, 결제 → 예산 알림을 만들어요(예: 월 1만 원 넘으면 메일).
5. 키를 Supabase 서버 비밀값으로 넣고 함수를 배포해요:
```bash
npx supabase secrets set GOOGLE_MAPS_API_KEY=발급받은키
```
```bash
npx supabase functions deploy places
```
> 정식 공개 전 확인: Google 장소 정보를 Google 이외 지도(아이폰 Apple 지도, 웹 OpenStreetMap) 위에 표시하는 조건과 출처 표시 방식을 최신 약관(Places API 정책)에서 확인해 주세요.

## Phase 3-1 로그인·가입

**흐름**: 처음엔 가입 없이 익명으로 쓰고 → 여행을 만들면 "가입하기"를 권하고 → 카카오·Apple·이메일을 **지금 계정에 연결**해요. 사용자 id가 그대로라 일정·순서·남은 무료 횟수가 그대로 남아요. 이미 가입된 수단이면 "그 계정으로 로그인할지" 따로 확인해요(이 기기의 가입 전 기록은 옮겨지지 않는다고 안내).

| 확인한 것 (로컬 Supabase 인증 서버 + DB로 실제 실행) | 결과 |
|---|---|
| 익명 → 이메일 코드로 가입, 같은 id 유지, 일정·순서·무료 횟수 그대로 | ✅ |
| 다른 기기에서 같은 이메일 연결 시 "이미 가입됨" 감지 → 기존 계정 로그인 | ✅ |
| 로그아웃하면 새 익명으로 시작, 다시 로그인하면 기록 복원 | ✅ |
| 계정 삭제 서버 함수: 로그인 없으면 거절, 본인 삭제, 기록 함께 삭제 | ✅ |
| 계정 삭제 후에도 결제 기록은 남고 개인 연결만 끊김 (전자상거래법 보관 의무) | ✅ |
| 카카오·Apple 로그인 | ⏳ 아래 콘솔 설정 후 실제 기기에서 확인 필요 |

### 리노가 직접 해야 하는 설정

**① Supabase 대시보드 → Authentication**
1. Sign In / Providers → **Allow anonymous sign-ins** 켜기
2. Sign In / Providers → **Allow manual linking** 켜기 (익명 계정에 카카오·Apple 연결)
3. URL Configuration → Redirect URLs에 추가: `rinotrip://auth/callback`, `exp://**`(Expo Go 개발용), `http://localhost:8081/auth/callback`, 정식 웹 주소의 `/auth/callback`
4. Emails → Templates → **Magic Link**와 **Change Email Address** 본문에 `{{ .Token }}`을 넣기 (예: `인증 코드: {{ .Token }}`) — 앱은 링크 대신 6자리 코드를 입력받아요
5. 정식 공개 전: Emails → SMTP Settings에서 자체 메일 발송 서비스 연결 (기본 메일은 시간당 발송 수가 아주 적어요)

**② 카카오 로그인** ([developers.kakao.com](https://developers.kakao.com))
1. 내 애플리케이션 → 앱 만들기 → REST API 키 확인
2. 카카오 로그인 → 활성화, Redirect URI에 `https://<프로젝트>.supabase.co/auth/v1/callback` 등록
3. 동의항목: 닉네임·프로필 사진, **카카오계정(이메일)** — 이메일 동의항목은 비즈 앱 전환이 필요할 수 있어요
4. 보안 → Client Secret 생성·사용 설정
5. Supabase → Providers → Kakao: Client ID = REST API 키, Secret = Client Secret

**③ Apple 로그인** (Apple Developer Program 가입 필요)
1. Certificates, Identifiers & Profiles → App ID `com.rino.trip`에 Sign in with Apple 켜기
2. 웹·Android용: Services ID 만들고 Return URL에 `https://<프로젝트>.supabase.co/auth/v1/callback`, 키(.p8) 생성
3. Supabase → Providers → Apple: Client IDs에 `com.rino.trip`(아이폰 앱)과 Services ID를 함께, Secret Key는 키로 만든 값
4. 아이폰의 Apple 기본 로그인 창은 개발 빌드(`eas build --profile development`)에서 확인해요

**④ 계정 삭제 서버 함수 배포**
```bash
npx supabase functions deploy delete-account
```

## Phase 2 완료 기준 체크리스트

| 항목 | 상태 | 확인 방법 |
|---|---|---|
| 일정에 장소 추가 | ✅ | 장소 탐색·장소 상세에서 "N일차에 담기", 같은 날 중복은 막음 |
| 끌어서 순서 바꾸기 | ✅ | 손잡이(⋮⋮)를 끌면 순서 변경, 화면 읽기 프로그램은 '위로/아래로 이동' |
| 껐다 켜도 일정이 남아 있다 | ✅ | 새로고침 후 같은 순서 유지 (데모: 기기 저장, 서버: Supabase) |
| 순서를 바꾸면 지도가 즉시 따라 바뀐다 | ✅ | 일정과 지도가 같은 데이터를 공유, 화면 먼저 반영 후 저장 |
| 날짜별 번호 핀과 동선 선 | ✅ | 날짜 탭을 바꾸면 그날 핀·선만 표시 |
| 웹에서도 같은 순서가 보인다 | ✅ | 웹은 Leaflet 지도, 앱은 react-native-maps — 같은 props |
| 남의 일정은 못 바꾼다 | ✅ | PostgreSQL에서 다른 사용자의 추가·삭제·순서 변경이 막히는 것 확인 |

이 단계에서 **하지 않은 것**(설계서 기준): 이동 시간 숫자 표시, 동선 자동 최적화 — 지도 제공자 조건·비용을 확인한 뒤 별도 단계로.

### 지도 설정
- **아이폰**: Apple 지도라 키가 필요 없어요.
- **Android**: Expo Go 개발 중에는 키 없이 열려요. 정식 빌드(EAS) 전에 Google Cloud에서 Maps SDK for Android 키를 만들고 패키지 이름(`com.rino.trip`)으로 제한한 뒤, `ANDROID_GOOGLE_MAPS_API_KEY`에 넣어요(`app.config.ts`가 읽어요).
- **웹**: Leaflet + OpenStreetMap 공개 타일이에요. 공개 타일은 개발·소량용이라, 정식 공개 전에 지도 제공자를 정해 `components/MapView.web.tsx`의 타일 주소만 바꾸면 돼요.

## 폴더 구조 (설계서 9장)

```
app/                  화면 (Expo Router, 파일 이름 = 주소) · login.tsx(로그인·가입), auth/callback.tsx(소셜 로그인 복귀)
                      saved.tsx(저장한 장소·내 모음), lists/[id].tsx(모음), trip/stay.tsx(숙소 후보 비교)
  (tabs)/             index(홈) itinerary(일정) map(지도) store(가이드북) mypage(마이페이지)
  trip/new.tsx        여행 만들기 (무료 1회 차감 지점)
  place/search.tsx    장소 탐색        place/[id].tsx  장소 상세
  guidebook/[id]/     index(상세·미리보기) course(구매 후 코스)
  login.tsx           로그인 틀
components/           공통 UI (버튼, 카드, 횟수 배지, 빈 상태, 잠금, 여행 가방 그림)
                      MapView.tsx(앱 지도) / MapView.web.tsx(웹 지도), DraggableList(끌어서 순서 바꾸기)
features/             기능 로직 (trips, places, guidebooks, usage, purchases, auth, saved, lists, stay, export)
lib/                  supabase.ts, maps.ts, iap.ts, env.ts
stores/               Zustand (선택한 여행·일차, 데모 저장소)
constants/            design.ts(토큰), categories.ts(장소 카테고리 6개)
supabase/             migrations(테이블·함수·가입 처리·저장 장소), seed.sql(오사카 샘플)
                      functions/delete-account(계정 삭제), functions/places(Google 장소 검색·상세)
```

## 핵심 규칙 (코드에 반영됨)

- **무료 횟수는 서버가 판정**해요. 앱은 `create_trip` 서버 함수만 부르고, 횟수 확인·차감·저장은 서버에서 한 번에 처리해요. 앱에서 직접 여행을 추가할 수 없게 막아 두었어요.
- **가이드북 열람 권한**도 서버(`purchases`, 검증된 영수증)로만 판정해요. 미리보기(1일차)는 로그인 없이 볼 수 있어요.
- **빨강은 브랜드·잠금·오류에만** 쓰고, 버튼과 선택 상태는 모두 파랑이에요.
- 장소의 영업시간·입장료는 **공식 출처 확인값과 확인일**이 있을 때만 보여 줘요. 지금 장소는 모두 샘플이에요.

## 다음 단계

- **Phase 4 결제**: 가격·PG 확정 후 인앱결제(앱) / 토스페이먼츠(웹), 영수증 서버 검증 → 검증되면 지금과 같은 구매 기록(purchases)에 저장
- **폰트**: 제목 잘난체, 본문 Pretendard 파일을 `assets/fonts`에 넣고 `expo-font`로 불러오기. 잘난체는 상업용 라이선스 조건을 먼저 확인해 주세요.

## 자주 쓰는 명령

```bash
npm run typecheck     # 타입 검사
npm run export:web    # 웹 정적 빌드 (dist/)
npx expo-doctor       # 설정 점검
```
