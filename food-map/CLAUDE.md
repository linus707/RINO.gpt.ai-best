# 맛집 지도 (food-map) 작업 규칙

나라 → 도시 → 동네로 좁혀 보는 전세계 맛집·카페 지도. 사장님(리노)은 코딩 초보라서 결과는 쉬운 한국어로, 직접 할 일은 번호 순서로 설명해요.

## 구조
- `config.js`: 문구·시트 주소·국기·그림. 리노가 직접 고치는 유일한 파일
- `core.js`: 화면과 상관없는 계산 (CSV, 거르기, 핀 묶기, 공유 주소). 새 계산은 여기에 넣고 테스트도 추가
- `app.js`: 화면 그리기. 상태는 `state`(country, city, area, cat, kind) 하나이고, 바꿀 때는 항상 `change()`를 거쳐요
- `mapengine.js`: 구글 지도·무료 지도 두 가지를 같은 방법으로 쓰게 해줘요. 구글이 안 되면 무료 지도로 자동 전환. 지도 기능은 두 쪽 모두에 넣어요
- `data/sample.csv`: 예시 데이터 겸 구글 시트 양식
- `data/tokyo-naraland.csv`: 나라(@naraland.s2)님 도쿄 모음 181곳. `config.js`의 `collections`로 불러와요
- `sw.js`: 오프라인용. 캐시 구조를 바꾸면 `CACHE` 이름의 숫자를 올려요
- 지도 라이브러리와 글꼴은 `../travel-map/vendor/leaflet`, `../fonts`를 함께 써요

## 지킬 것
- 빌드 도구·npm 패키지 없이 정적 파일로만 만들어요.
- 시트에서 온 글자는 화면에 넣기 전에 반드시 `esc()`, 링크는 `safeUrl()`을 거쳐요.
- 외부 주소를 새로 쓰면 `index.html`의 CSP에도 추가해요. 비밀 키는 화면 코드에 넣지 않아요.
- 색은 빨강 = 브랜드·맛집, 파랑 = 버튼·카페. 누르는 버튼은 높이 44px 안팎.
- **데이터는 리노가 직접 모았거나 허락받은 것만.** 허락받은 모음은 `collections`에 넣어 가게마다 출처를 보여주고, 출처 표시를 지우지 않아요. 나라님 도쿄 모음은 목록·메모를 허락받았다고 리노가 확인했어요(2026-12-29). 디자인·코드는 허락 범위가 아니에요. 구글맵의 평점·후기 수·사진도 복사하지 않고 '내평점'만 써요.
- 가게 정보나 다녀온 후기를 지어내지 않아요. 모르는 칸은 비워 둬요.
- 시트의 칸 이름을 바꾸면 `core.js`, `data/sample.csv`, `README.md`, 테스트를 함께 고쳐요.

## 확인
저장소 맨 위 폴더에서:
```bash
python3 -m http.server 8000            # http://localhost:8000/food-map/
node tests/food-map.mjs --core         # 계산만 (1초)
node tests/food-map.mjs                # 화면까지
node tests/pages-csp.mjs               # index.html(보안 설정)을 고쳤을 때
```
화면을 고쳤으면 폰 폭(390px)과 PC 폭 스크린샷을 눈으로 확인해요.
`main`에 합치면 `linuscompany.co.kr/food-map/`에 바로 공개돼요. 합치기는 리노가 결정해요.
