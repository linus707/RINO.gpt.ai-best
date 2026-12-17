# 제품 광고 이미지 제작 매뉴얼 (직원 학습용)

> **출처:** DAY4 - 제품 광고 이미지 제작 (원 창작자 콘텐츠)
> **이용 안내:** 저작권은 원 창작자에게 있습니다. 사내 교육용으로만 사용하고, 외부 재배포·재공유는 금지합니다. 이 자료를 활용해 콘텐츠를 만들 때는 출처를 표기합니다.

---

## 0. 한눈에 보기 (이것만 기억하세요)

| 단계 | 하는 일 | 사용 도구 | 결과물 |
| --- | --- | --- | --- |
| PART 1 | 브랜드 기획 시트 작성 | GPT | 10개 항목 시트 |
| PART 2 | 시트 → 영어 프롬프트 변환 | GPT (마스터 프롬프트) | 모델컷·제품컷·디테일컷 프롬프트 |
| PART 3 | 이미지 생성 | 힉스필드 (GPT 이미지 2 / 나노 바나나 2) | 원본 이미지 |
| PART 4 | 디테일 수정 | 나노 바나나 | 라벨·배경·오브젝트 보정본 |
| PART 5 | 톤 통일 | 나노 바나나, 캔바/포토샵 | 일관된 브랜드 이미지 세트 |

**핵심 원칙 4가지**
1. "예쁘게 만들어줘"는 금지. AI가 만든 평균적인 이미지(AI 티)가 나옵니다.
2. **톤 · 모델 방향 · 반복 오브젝트 · 컬러** 4가지를 먼저 정한다.
3. 프롬프트는 길고 구체적인 **영어**로, **7개 블록**으로 쪼개서 만든다.
4. 마음에 안 드는 부분은 **처음부터 다시 만들지 말고 해당 부분만 수정**한다.

---

## PART 1. 브랜드 기획 (GPT)

### 1-1. 기획 시트 양식 (복사해서 채우기)

```
[브랜드 기획 시트]

1. 제품명 / 카테고리 : [ ]
2. 한 줄 브랜드 느낌 : [ ]
3. 참고할 분위기(레퍼런스 국가·장르) : [ ]
4. 컬러 팔레트 (2~3개, HEX 권장) : [ ]
5. 빛의 느낌 : [ ]
6. 모델 방향 : [ ]
7. 반복해서 등장시킬 오브젝트 3~6개 : [ ]
8. 절대 넣고 싶지 않은 것 : [ ]
9. 이미지 비율 : [ ]
10. 모델 표정·포즈 (모델컷용) : [ ]
```

### 1-2. 작성 예시: 가상 브랜드 "블러쉬드 Blushed"

```
[브랜드 기획 시트]

1. 제품명 / 카테고리 : 블러쉬드 / 투명 유리구슬 캡슐 케이스 립 틴트
2. 한 줄 브랜드 느낌 : 방금 바른 듯한 촉촉한 핑크. 보기만 해도 귀엽고 사랑스러운 첫인상
3. 참고할 분위기 : 깨끗하고 맑은 한국 뷰티 캠페인에 수줍고 장난기 있는 사랑스러움을 더한 무드.
   흰 스튜디오, 플랫한 조명, 그림자 거의 없음. 완벽하게 연출된 카탈로그 화보가 아니라
   촬영 중 자연스럽게 포착된 순간처럼
4. 컬러 팔레트 : 로즈 핑크 #E8A0B4 (입술·볼·틴트 액체에만) / 순백 #FFFFFF (배경·옷·소품). 그 외 색 없음
5. 빛의 느낌 : 스튜디오 소프트박스 정면 조명, 그림자 거의 없이 밝고 균일하게.
   배경은 순백(#FFFFFF). 노란 끼 절대 없이, 화이트밸런스 중립
6. 모델 방향 : 20대 초반 한국 여성. 둥근 베이비페이스, 통통하고 부드러운 볼, 작고 섬세한 이목구비,
   살짝 처진 듯 순한 눈매 (갸름하고 성숙한 얼굴이면 블러셔를 넣어도 평범한 광고컷이 됨 — 얼굴형이 핵심).
   볼 중앙과 눈 아래까지 로즈핑크 블러셔를 넓고 부드럽게. 하얗고 투명한 피부, 촉촉한 핑크 립.
   긴 흑발 생머리에 얼굴 양옆으로 잔머리 몇 가닥. 흰색 소프트 니트 또는 기본 흰 티셔츠 (카라·단추·리브 없이)
7. 반복 오브젝트 : 없음 — 모든 컷에 소품 0개, 제품과 모델만
8. 절대 넣고 싶지 않은 것 : 시크함, 세련됨, 도도함, 성숙한 이목구비, 날렵한 턱선, 강한 음영 메이크업,
   무표정 뷰티샷, 정형화된 모델 포즈, 노란·주황 톤, 창가 햇빛, 컬러 가구, 테이블 소품 진열, 리본·하트
9. 이미지 비율 : 3:4 (인스타 피드용, 업로드 시 4:5로 살짝 잘라 써도 됨)
10. 모델 표정·포즈 : 수줍으면서 장난기 있는 따뜻한 미소, 입꼬리만 살짝. 좋아하는 사람을 바라보는 듯한
    밝고 애정 어린 눈빛. 두 손을 볼·턱 주변으로 작게 모으고 손끝은 살짝 구부리기, 어깨는 편안하게 안쪽으로,
    고개 살짝 기울이기. 구도는 가슴 위 (테이블 안 보이게). 치아 보이는 웃음 X, 눈 감김 X, 무표정 X
```

**작성 팁**
- 6번(모델 방향)은 **얼굴형까지** 구체적으로 쓴다. 분위기를 좌우하는 가장 큰 요소다.
- 8번(넣지 말 것)은 많이 적을수록 AI 티가 줄어든다.
- 7번이 "없음"이어도 괜찮다. 소품이 없는 것도 하나의 브랜드 규칙이다.

### 1-3. 시트를 다 못 채웠을 때: GPT에게 맡기기

제품명과 브랜드 느낌만 적고 나머지는 GPT에게 제안받는다. 마음에 드는 답변은 그대로 시트에 옮겨 적는다.

```
당신은 소규모 브랜드 전문 아트디렉터입니다.

아래 기획 시트를 보고, 비어 있는 항목은 브랜드 느낌에 맞게 제안해 주세요.
이미 채워진 항목은 바꾸지 말고, 더 구체적으로 다듬어 주세요.

특히 아래 두 가지는 꼭 포함해 주세요.
- 반복 오브젝트 5개: 왜 이 브랜드에 어울리는지 한 줄 이유와 함께
- 컬러 팔레트: HEX 코드 3개와 각 컬러의 역할(배경/포인트/보조)

[기획 시트 붙여넣기]
```

---

## PART 2. 영어 프롬프트 만들기 (GPT)

### 2-1. 프롬프트의 7개 블록

| 블록 | 담는 내용 | 예시 |
| --- | --- | --- |
| ① 전체 정의 | 무슨 이미지인지 한 문장 | 립 틴트 브랜드의 뷰티 캠페인 사진 |
| ② 장면 | 누가, 어디서, 뭘 하는지 | 턱 괴고 제품을 볼 옆에 들고 있음 |
| ③ 세계관 오브젝트 | 기획 시트 7번 그대로 (없으면 생략) | 유리컵, 손거울 등 |
| ④ 포즈·표정 | 표정, 동작, 시선 | 고개 기울이고 두 손 턱 근처, 입꼬리만 올린 작은 미소 |
| ⑤ 무드 | 감정 방향 | 밝고 생기발랄, 깨끗함 |
| ⑥ 모델 정의 | 얼굴·피부·헤어·스타일 | 아기 얼굴, 통통한 볼, 순한 눈매, 흑발 생머리 |
| ⑦ 빛·카메라 | 조명 방향, 렌즈 | 스튜디오 플랫 조명, 순백 배경, 85mm |

- **제품만 나오는 컷**은 ④ 포즈·표정, ⑥ 모델 정의가 필요 없다. 대신 제품 배치·형태·라벨 유지 지시를 더 구체적으로 쓴다.

### 2-2. 컷의 종류와 사용 프롬프트

| 컷 종류 | 용도 | 사용하는 마스터 프롬프트 | 첨부 이미지 |
| --- | --- | --- | --- |
| 모델컷 | **고정 모델 얼굴 정하기 (최초 1회만)** | 마스터 프롬프트 1 | 없음 |
| 제품컷 / 디테일컷 | 제품 단독, 질감 클로즈업 | 마스터 프롬프트 1 | 패키지샷 1장 |
| 연출컷 | 고정 모델 + 제품 합성 장면 | 마스터 프롬프트 2 | ① 고정 모델 ② 패키지샷 |

> **중요:** 모델컷은 돌릴 때마다 얼굴이 바뀐다. 마음에 드는 얼굴 1장을 **브랜드 고정 모델**로 정하고, 그 뒤 모델이 나오는 모든 컷은 반드시 **마스터 프롬프트 2**로 만든다.

### 2-3. 마스터 프롬프트 1 (기본 3종: 모델컷·제품컷·디테일컷)

```
당신은 상업 광고 사진 전문 프롬프트 엔지니어입니다.

아래 [브랜드 기획 시트]를 바탕으로 이미지 생성용 영어 프롬프트를 만들어 주세요.

[요청]
1. [모델컷] 프롬프트 1개 — 모델이 제품과 함께 있는 라이프스타일 장면
2. [제품컷] 프롬프트 1개 — 제품만 있는 단독 장면
3. [디테일컷] 프롬프트 1개 — 제품 질감을 클로즈업한 장면

[구성 규칙]
- 각 프롬프트는 아래 7개 블록 순서로 작성 (제품컷·디테일컷은 ④⑥ 생략)
  ① 전체 정의 ② 장면 ③ 세계관 오브젝트 ④ 포즈·표정 ⑤ 무드 ⑥ 모델 정의 ⑦ 빛·카메라
- 블록 제목이나 번호는 출력하지 말고, 블록 사이를 빈 줄로 나눈 영어 문단만 출력
  (그대로 복사해서 이미지 생성 도구에 붙여넣을 수 있게)
- 출력에는 프롬프트 텍스트만. 설명, 인사말, 주석, 제목을 붙이지 않기
- 세 프롬프트 모두 ⑤ 무드 블록과 ⑦ 빛·카메라 블록은 토씨 하나 안 틀리고 똑같은 문장 사용
- 블록마다 형용사는 3개 이하. 짧고 구체적인 문장. 미사여구 금지
  (예외: ④ 포즈·표정 블록의 감정 단어는 개수 제한 없음 — warm, bashful, playful,
   affectionate처럼 감정을 여러 개 쌓아야 정석적인 광고 미소를 벗어납니다)
- 마지막 줄은 고정:
  "realistic commercial photography, natural skin texture, no illustration style,
   no over-retouching, no color grading filter. Aspect ratio 3:4."

[내용 규칙]
- 실존 인물, 실제 브랜드명, 특정 작가 이름은 절대 넣지 않기
- 다음 단어는 쓰지 않기: warm, glow, bloom, atmospheric, sensual, luxurious, premium,
  editorial, cinematic, dreamy (노란 필터와 과한 광택을 만드는 단어들)
- 기획 시트 8번 "넣고 싶지 않은 것"은 영어로 옮겨서 "Absolutely no ~" 문장으로 ⑤ 무드 블록 끝에 넣기
- 팔레트 색은 "어디에만" 나와야 하는지 지정하고, 그 외 색은 "no other colors"로 막기
  (예: "Rose pink appears only on the lips and cheeks. No other colors.")
- 거울, 유리, 물처럼 반사되는 물건은 반사 내용을 묘사하지 말고 놓인 상태만 묘사
  (예: "a small round hand mirror lying face-down")
- 제품 자국·스와치가 있다면 크기와 형태를 지정 (예: "one short neat stroke, small and clean").
  시트에 없으면 넣지 않기
- 배경이 스튜디오 순백이면 ⑦ 블록에 반드시 포함:
  "pure white seamless background, even soft studio lighting, almost no shadows,
   neutral white balance, no yellow or orange cast anywhere"

[모델컷 전용 규칙]
- 제품은 "a small smooth oval object about the length of her thumb, held lightly between her fingertips
  (product to be replaced later)"로만 쓰기. 크기를 지정하지 않으면 오브젝트 크기를 랜덤으로 생성하는 경우가 많습니다.
- 재질(glass, bead, plastic 등)이나 색은 언급 금지 — 그 단어가 장면에 번져서
  유리구슬 같은 엉뚱한 소품이 생기는 경우가 있습니다
- 모델컷에는 소품을 넣지 않기.
- 구도(어디까지 보이는지)를 명시. 시트에 없으면 가슴 위로
- ⑤ 무드 블록에 순간감 문장 포함: "a candid charming moment captured during the shoot,
  not a perfectly posed catalog portrait"
- 표정은 기획 시트 10번을 그대로 영어로 옮기고, 반대 극단을 "Not a ~, not a ~"로 한 줄 막기
- 시선 방향(카메라를 보는지, 딴 데를 보는지)을 반드시 명시

[제품컷·디테일컷 전용 규칙]
- 첫 줄에 "Use the attached product image as the exact reference for the product shape and label." 고정
- 장면에는 요청된 연출에 명시된 요소만 넣기. 시트 7번 오브젝트는 연출에서
  직접 언급한 경우에만 사용하고, 언급이 없으면 제품 외 아무것도 넣지 않기
- "Keep the product label text exactly as in the reference image." 포함
- 디테일컷은 제품 질감(액체, 표면, 자국)을 최소 3가지 구체적으로 묘사

[브랜드 기획 시트]
(여기에 STEP 1에서 완성한 시트 붙여넣기)
```

**결과가 마음에 안 들 때:** 같은 대화에서 **수정할 블록만 지정**한다.
- 예) "모델컷 ④ 블록만 조금 더 장난스럽게 바꿔줘."
- 예) "⑦ 블록의 색온도를 조금 더 차갑게 해줘."
→ 잘 나온 나머지 블록은 그대로 유지된다.

### 2-4. 마스터 프롬프트 2 (연출컷: 고정 모델 + 제품 합성)

```
당신은 상업 광고 사진 전문 프롬프트 엔지니어입니다.

아래 [브랜드 기획 시트]와 [연출 요청]을 바탕으로, 이미지 편집 모델에 넣을
영어 프롬프트 1개를 만들어 주세요. 참조 이미지 2장과 함께 사용됩니다.

[전제]
- 첫 번째 참조 이미지 = 고정 모델 (얼굴 유지용)
- 두 번째 참조 이미지 = 제품 패키지샷

[구성 규칙]
- 맨 앞은 아래 문단을 토씨 그대로 고정:
  "The first image shows the model for this campaign.
   Keep her appearance consistent with the first image.
   The second image is the product. Keep the product shape, color, and label
   exactly as in the second image."
- 그다음 [연출 요청]을 장면·포즈·표정 블록으로 풀어서 작성
  (표정의 감정 단어는 개수 제한 없음)
- 제품이 화면 어디에 어떻게 있는지 반드시 명시
  ([연출 요청]에 없으면 "held lightly between her fingertips"로)
- 무드 블록과 빛·카메라 블록은 시트 기준으로 작성하되,
  이미 만든 모델컷 프롬프트가 있다면 그 프롬프트의 ⑤⑦ 블록과 똑같은 문장 사용
- 얼굴 묘사 금지 (눈매, 얼굴형, 블러셔, 헤어 등) — 얼굴은 첫 번째 이미지가 담당합니다
- 임시 오브젝트 문장 금지 ("placeholder", "product to be replaced later" 등)
- 블록 제목 없이 빈 줄로 나눈 영어 문단만 출력
- 마지막 줄 고정:
  "realistic commercial photography, natural skin texture, no illustration style,
   no over-retouching, no color grading filter. Aspect ratio 3:4."

[연출 요청]
(원하는 장면을 한 줄로: 예 - 제품을 볼 옆에 대고 수줍게 웃는 컷 /
 캡슐 뚜껑을 여는 순간 / 완드로 입술에 바르기 직전)

[브랜드 기획 시트]
(STEP 1에서 완성한 시트 붙여넣기)
```

### 2-5. 연출 요청 예시 모음 (`[제품]`, `[뚜껑/캡]`, `[바르는 부위]`는 우리 제품에 맞게 교체)

광고 컷은 **소개 → 사용 → 리액션** 흐름으로 역할을 나눠 기획한다.

**소개컷 — 제품 보여주기**
- [제품]을 볼 옆에 대고 카메라를 보며 수줍게 웃는 컷
- 두 손으로 [제품]을 감싸 쥐고 얼굴 앞에 살짝 들어 보이는 컷
- [제품]을 손끝으로 잡고 고개를 기울여 신기한 듯 바라보는 컷
- [제품]을 카메라 쪽으로 내밀며 "이거 써봐" 하듯 권하는 컷
- 양손 손바닥 위에 [제품]을 올려 보물처럼 보여주는 컷
- [제품]을 눈높이로 들어 올려 제품과 얼굴이 나란히 보이는 컷
- 검지와 엄지로 [제품]을 집어 카메라 가까이 보여주는 컷, 얼굴은 뒤에서 살짝 아웃포커스

**사용컷 — 쓰는 동작**
- [뚜껑/캡]을 여는 순간, 시선은 제품에
- [바르는 도구]를 꺼내 [바르는 부위]에 대기 직전의 컷
- [바르는 부위]에 바르는 중인 옆모습 컷, 눈은 살짝 아래로
- 방금 사용한 [부위]를 보여주며 손끝으로 가볍게 만지는 컷
- 손등에 [제품]을 살짝 발라 발색을 확인하는 컷
- 다 바르고 [뚜껑/캡]을 닫는 순간, 입꼬리는 살짝 올라간 채
- 고개를 살짝 들고 [바르는 부위]에 바르는 정면 컷, 시선은 위로

**리액션컷 — 감정 보여주기**
- 쓰고 나서 만족한 듯 눈웃음 짓는 컷, 제품은 손에 든 채
- 카메라를 거울처럼 보며 [부위]를 확인하는 컷
- [제품]을 볼에 콕 갖다 대고 장난스럽게 웃는 컷
- 바르고 나서 "어때?" 하듯 고개를 갸웃하며 카메라를 보는 컷
- 두 볼에 손을 대고 수줍어하는 컷, 제품은 한 손에
- 만족스러운 듯 눈을 살짝 감고 미소 짓는 컷
- [제품]을 입술 앞에 세워 "비밀이야" 하듯 장난치는 컷
- 책상에 [제품]이 쏟아져 있고, 볼에 [내용물]을 손끝 길이만큼 짧게 묻힌 채 장난치다 걸린 듯한 익살스러운 표정의 컷
  (자국은 **"짧은 한 줄, 번지지 않게"** 로 크기를 꼭 지정)

**무드컷 — 분위기·여백**
- [제품]을 쥔 손을 턱 아래에 괴고 카메라를 지그시 보는 컷
- 어깨 너머로 살짝 돌아보며 [제품]을 얼굴 옆에 든 컷
- 화면 한쪽에 여백을 두고 몸을 반대쪽으로 붙인 컷, 제품은 가슴 앞에
- 고개를 숙이고 손에 든 [제품]을 내려다보는 컷, 속눈썹이 보이게
- 옆모습으로 서서 [제품]만 카메라 쪽으로 향하게 든 컷

**클로즈업컷 — 손·부위 중심 (얼굴 일부만)**
- [제품]을 쥔 손과 입술만 프레임에 담은 클로즈업
- 턱 아래부터 잘린 프레임, [바르는 부위]에 바르는 순간의 클로즈업
- 손끝에 든 [제품] 클로즈업, 배경에 흐릿한 미소
- 손등 발색 스와치와 [제품]을 나란히 든 손 클로즈업

**시리즈컷 — 캐러셀·릴스 전환용**
- 같은 포즈에서 표정만 3단계로: 무심 → 살짝 미소 → 눈웃음
- [제품]을 든 손 위치만 3단계로: 가슴 앞 → 볼 옆 → 카메라 앞
- 바르기 전 / 바르는 중 / 바른 후, 같은 구도로 3컷

### 2-6. 제품 연출컷 요청 모음 (모델 없이 제품만)

**기본 구도 변형**
- [제품]을 정면으로 세우고 [뚜껑/캡]을 열어 옆에 나란히 둔 컷
- [제품]을 옆으로 눕히고 [바르는 도구]를 대각선으로 걸쳐 둔 컷
- [바르는 도구] 끝에 [내용물] 한 방울이 맺혀 떨어지기 직전인 클로즈업
- [제품] 하나만 화면 아래쪽에 작게 두고 위쪽은 여백으로 비운 컷

**질감·액체 연출**
- [제품] 옆으로 [내용물]이 가늘게 흘러내려 바닥에 작게 고인 컷
- 바닥에 [내용물]을 한 번 그은 스와치 자국과 [제품]을 나란히 둔 컷
- [제품] 표면에 물방울이 잘게 맺혀 있는 클로즈업
- [내용물] 웅덩이 위에 [제품]을 세워 살짝 비치게 한 컷

**물량 연출**
- [제품] 여러 개를 피라미드로 쌓고 맨 위 하나만 라벨이 정면인 컷
- [제품] 5~6개를 한 줄로 세우고 하나만 앞으로 빼놓은 컷
- [제품] 여러 개가 프레임 위에서 쏟아져 내리는 순간 포착 컷

**재미 연출**
- [제품]이 공중에 살짝 떠 있고 [뚜껑/캡]이 위에서 분리돼 함께 떠 있는 컷
- [제품]이 바닥에 닿기 직전 떨어지는 순간, 그림자가 아래 작게
- [제품] 두 개가 서로 기대어 아슬아슬하게 균형 잡은 컷

**라인업·세트 연출**
- [제품] 3개를 나란히 세우되, 케이스와 라벨은 동일하고 안의 [내용물] 색만 [색1] / [색2] / [색3]으로 다르게
- 색이 다른 [제품] 3개를 계단처럼 높이 차를 두고 배치, 라벨은 전부 정면
- 색이 다른 [제품] 5개를 부채꼴로 눕혀 펼친 플랫레이 (위에서 촬영)
- 같은 [제품] 여러 개를 한 줄로 눕히고 딱 하나만 [뚜껑/캡]이 열려 있는 컷

### 2-7. GPT가 만들어 준 프롬프트 결과 예시 (블러쉬드)

> GPT는 같은 입력에도 매번 조금씩 다르게 쓴다. **단어까지 같을 필요는 없고, 구조와 규칙이 지켜졌는지만 확인**한다.

#### (A) 연출컷: 두 손을 볼·턱 주변에 모으고 제품을 손끝에 들고 수줍게 웃는 컷

```
The first image is the model reference. Keep her exact face, facial features,
and overall impression. Do not redesign or alter her face.
The second image is the product. Keep the product shape, color, and label
exactly as in the second image.

Create a bright Korean beauty campaign portrait in a seamless pure white studio. Frame the model from the chest up with no table visible and no props or decorative objects in the scene. Keep the composition intimate, simple, and centered around the model and the product.

Bring both hands closely around her cheeks and chin in a small, compact gesture, with the fingers softly bent rather than spread wide. Hold the product delicately between the fingertips of one hand, positioned clearly beside the lower cheek and close to the face so the product remains immediately visible without covering the face. Keep the product fully recognizable and naturally integrated into the pose.

Give her a shy, playful, affectionate smile with only the corners of the lips slightly lifted, as if she has just been caught looking at someone she likes. Her expression should feel sweet, warm, bashful, bright, endearing, and subtly mischievous rather than posed. Keep her eyes open and engaged with the camera. No teeth-showing smile, no closed eyes, no neutral expression. Let her shoulders relax slightly inward and tilt her head gently, creating a naturally cute and tender gesture rather than a standardized beauty-model pose.

The mood is clean, fresh, soft, cute, lovable, shy, and playfully affectionate, like a candid moment captured between takes rather than a perfectly staged catalog beauty shot. Keep the visual world extremely minimal and airy, with pure white dominating the frame and rose pink appearing only through the existing makeup and tint liquid. Avoid chic, sophisticated, aloof, mature, dramatic, or fashion-editorial energy. No yellow or orange tones, no colored furniture, no ribbons, no hearts, and no additional props.

Use bright, even frontal studio softbox lighting with almost no visible shadows. Keep the seamless background pure white (#FFFFFF) and the white balance completely neutral with absolutely no yellow warmth. Use a chest-up beauty portrait composition with a natural commercial campaign perspective, keeping both the model and the product clearly readable. The image should feel flat-lit, luminous, crisp, and softly photographic rather than dramatically sculpted.

realistic commercial photography, natural skin texture, no illustration style,
no over-retouching, no color grading filter. Aspect ratio 3:4.
```

#### (B) 연출컷: 완드를 꺼내 입술에 바르기 직전 (디테일 컷)

```
The first image is the model reference. Keep her exact face, facial features,
and overall impression. Do not redesign or alter her face.
The second image is the product. Keep the product shape, color, and label
exactly as in the second image.

Create an intimate beauty detail shot in a seamless pure white studio, captured at the exact moment just before applying the lip tint. Frame tightly around the lower half of the face, lips, hand, applicator wand, and product, making the application moment the clear visual focus. Keep the scene minimal and uncluttered with no additional props visible.

The applicator wand has just been pulled out of the product and is held delicately between her fingertips, angled naturally toward her lips. Position the rose-pink tint-coated applicator tip just a few millimeters in front of the lower lip, close enough to feel like application is about to happen but not yet touching the lips. Keep the open product clearly visible in her other hand near the lower edge of the frame, with its shape, transparent capsule case, color, and label fully recognizable.

Her lips are slightly parted in a soft, natural way as she prepares to apply the tint. The moment should feel gentle, shy, playful, curious, sweet, and quietly excited rather than sensual or glamorous. Keep the gesture relaxed and spontaneous, like a candid instant captured immediately before the applicator touches the lips. No exaggerated open mouth, no teeth-focused expression, and no rigid beauty-model posing.

The mood is clean, fresh, soft, cute, lovable, shy, and playfully affectionate, like a candid moment captured between takes rather than a perfectly staged catalog beauty shot. Keep the visual world extremely minimal and airy, with pure white dominating the frame and rose pink appearing only through the existing makeup and tint liquid. Avoid chic, sophisticated, aloof, mature, dramatic, or fashion-editorial energy. No yellow or orange tones, no colored furniture, no ribbons, no hearts, and no additional props.

Use bright, even frontal studio softbox lighting with almost no visible shadows. Keep the seamless background pure white (#FFFFFF) and the white balance completely neutral with absolutely no yellow warmth. Use a tight beauty detail composition focused sharply on the lips, applicator tip, hand, and product, with enough depth of field to keep the key application details crisp and clearly readable. The image should feel flat-lit, luminous, crisp, and softly photographic rather than dramatically sculpted.

realistic commercial photography, natural skin texture, no illustration style,
no over-retouching, no color grading filter. Aspect ratio 3:4.
```

#### (C) 연출컷: 캡슐 뚜껑을 여는 순간, 시선은 제품에

```
The first image is the model reference. Keep her exact face, facial features,
and overall impression. Do not redesign or alter her face.
The second image is the product. Keep the product shape, color, and label
exactly as in the second image.

Create a bright Korean beauty campaign portrait in a seamless pure white studio, captured at the exact moment she begins opening the product. Frame her from the chest up with no table visible and no props or decorative objects in the scene. Make the interaction between her hands and the product the central action of the image.

Hold the product naturally with both hands close to the lower part of her face. One hand gently supports the transparent capsule case while the fingertips of the other hand are in the middle of opening the capsule lid. Capture the lid partially lifted at the precise moment it separates from the case, clearly communicating the opening action. Keep the product prominently visible near the center of the frame without covering her face, preserving its exact shape, transparent capsule construction, color, proportions, and label from the second reference image.

Direct her gaze downward toward the product in her hands rather than toward the camera, as if she is quietly absorbed in opening it for the first time. Give her a subtle, shy, playful, affectionate smile with only the corners of the lips slightly lifted. The expression should feel sweet, curious, delighted, warm, endearing, and naturally excited by the product. Keep the shoulders relaxed slightly inward and the gesture small and delicate, avoiding a rigid or standardized beauty-model pose. No teeth-showing smile, no closed eyes, and no neutral expression.

The mood is clean, fresh, soft, cute, lovable, shy, and playfully affectionate, like a candid moment captured between takes rather than a perfectly staged catalog beauty shot. Keep the visual world extremely minimal and airy, with pure white dominating the frame and rose pink appearing only through the existing makeup and tint liquid. Avoid chic, sophisticated, aloof, mature, dramatic, or fashion-editorial energy. No yellow or orange tones, no colored furniture, no ribbons, no hearts, and no additional props.

Use bright, even frontal studio softbox lighting with almost no visible shadows. Keep the seamless background pure white (#FFFFFF) and the white balance completely neutral with absolutely no yellow warmth. Use a chest-up beauty portrait composition with a natural commercial campaign perspective, keeping both the model and the product clearly readable. The image should feel flat-lit, luminous, crisp, and softly photographic rather than dramatically sculpted.

realistic commercial photography, natural skin texture, no illustration style,
no over-retouching, no color grading filter. Aspect ratio 3:4.
```

#### (D) 제품컷: 색이 다른 제품 5개를 부채꼴로 눕힌 플랫레이 (위에서 촬영)

```
Use the attached product image as the exact reference for the product shape and label. Create a commercial product photograph showing five identical lip tint products. Keep the product label text exactly as in the reference image.

Lay all five products flat on a pure white surface and arrange them in a clean fan shape. Place their lower ends close together and spread their upper ends outward with even spacing. Keep the case, cap, proportions, and label identical across all five products. Change only the tint liquid inside each product, using five distinct shades from light pink through rose pink, coral, deep rose, and muted berry. These tint shades are the only colored elements. No other colors.

The mood is clean, fresh, and cute. The five shades should feel like one cohesive product collection in a Korean beauty campaign. Absolutely no chic styling, sophisticated styling, aloof mood, mature facial features, sharp jawline, strong contour makeup, expressionless beauty shots, standardized model poses, yellow or orange tones, window sunlight, colored furniture, arranged table props, ribbons, or hearts.

Photograph directly from above at a 90-degree angle. Keep all five products fully visible and in sharp focus. Pure white seamless background, even soft studio lighting, almost no shadows, neutral white balance, no yellow or orange cast anywhere. Keep the fan-shaped arrangement centered with clear negative space around it.

realistic commercial photography, natural skin texture, no illustration style,
no over-retouching, no color grading filter. Aspect ratio 3:4.
```

#### 예시에서 배울 점 (체크포인트)
- 연출컷 프롬프트 맨 앞에 **참조 이미지 역할 문단**(모델 / 제품)이 고정으로 들어간다.
- 모든 컷의 **⑤ 무드, ⑦ 빛·카메라 블록 문장이 동일**하다 → 시리즈 톤이 통일된다.
- 팔레트 색이 **어디에만** 나오는지 지정하고("rose pink appearing only through the existing makeup and tint liquid") 나머지는 막는다.
- "No teeth-showing smile, no closed eyes, no neutral expression"처럼 **반대 극단을 막는 문장**이 있다.
- 시선 방향이 명시된다 (정면 응시 / 제품을 내려다봄).
- 제품컷은 `Use the attached product image as the exact reference...` 와 `Keep the product label text exactly...` 가 들어간다.
- 연출컷에는 **얼굴 묘사가 없다** (얼굴은 첫 번째 참조 이미지가 담당).

---

## PART 3. 힉스필드에서 이미지 생성하기

### 3-1. 제품 사진이 없다면: 패키지샷부터 만든다

실제 제품이 없거나 가상 브랜드라면 **제품 단독 사진(패키지샷)을 AI로 먼저 만들고**, 이것을 참조 이미지로 쓴다. 무드 없이 "제품 형태 정의"만 하므로 프롬프트가 짧다.

**원하는 패키지 디자인이 있을 때**
- 마음에 드는 디자인 사진을 GPT에 보여주고 "이 케이스의 형태적 특징을 문장으로 풀어줘"라고 요청한 뒤, 나온 문장을 아래 틀의 형태 부분에 넣는다.
- **금지:** 다른 브랜드의 실제 제품 사진을 이미지 생성 도구에 참조로 직접 넣어 복제하는 것. 패키지 디자인도 그 브랜드의 자산이라 그대로 베끼면 문제가 된다.
- **안전한 방법:** "둥근 캡슐형", "투명 케이스에 액체가 비침"처럼 **형태의 원리만** 가져와서 **우리 브랜드의 색·라벨·비율로 새로 만든다.**

**패키지샷 프롬프트 틀**

```
A clean product packshot of a [제품 형태: 예) slim cylindrical lip tint tube].

Material and finish: [재질: 예) frosted translucent plastic body, glossy white cap].
Body color: [HEX]. Cap color: [HEX].
Label: minimal, the brand name "[브랜드명 영문]" in small simple sans-serif type
centered on the body, no other text, no logo mark.

Front view, standing upright, perfectly centered, whole product visible with margin around it.
Plain pure white background, no props, no reflections, no shadow except a very soft contact shadow.

Even soft studio lighting, no color cast.
Shot on a 100mm lens at f/8, sharp focus across the entire product.

realistic commercial product photography, no illustration style. Aspect ratio 1:1.
```

**예시 (블러쉬드)**

```
A clean product packshot of a lip tint in a glass-bead style capsule case.

Shape: a short rounded capsule — a smooth cylinder with fully rounded, dome-like ends,
like an elongated glass bead or a transparent pill. No sharp edges anywhere.
The case is made of thick, perfectly clear glass-like material,
and the rose-pink liquid tint inside fills the body, visible through the clear walls
with soft refraction at the curved edges.
The cap is the top half of the capsule, also clear, with a thin transparent seam line
where it meets the body. The doe-foot wand is faintly visible inside the liquid.

Color: the liquid is muted dusty rose #E8A0B4, low saturation, NOT hot pink, NOT fuchsia.
The case itself is colorless and transparent — only the liquid gives it color.

Label: only the word "Blushed" printed in very small, thin white sans-serif type
on the clear surface of the body, slightly transparent so the liquid shows behind it.
Absolutely no stars, sparkles, hearts, icons, symbols, trademark marks, or any other decoration.
No other text anywhere on the product.

Front view, standing upright, centered, whole product visible with generous margin.
Plain pure white background, no props,
no shadow except a very soft contact shadow.
Subtle, natural glass highlights only — no exaggerated glossy reflections.

Even soft diffused studio lighting, no color cast.
Shot on a 100mm lens at f/8, sharp focus across the entire product.

realistic commercial product photography, minimal Korean beauty brand aesthetic,
no illustration style. Aspect ratio 1:1.
```

### 3-2. 힉스필드 작업 순서

1. 힉스필드 접속 → 상단 메뉴 **Image** 클릭
2. **Create Image (Generate AI images)** 선택
3. 모델 선택: **GPT 이미지 2** 또는 **나노 바나나 2** 등
4. 프롬프트 입력창에 PART 2에서 GPT가 만든 **영어 프롬프트를 통째로** 붙여넣기
5. **제품컷·디테일컷** → 제품 패키지샷 1장 첨부 후 프롬프트 붙여넣기
6. **연출컷** → 첨부 순서 **① 고정 모델 → ② 패키지샷** 후 프롬프트 붙여넣기

> 첨부 순서가 중요하다. 프롬프트에 "first image = 모델, second image = 제품"이라고 적혀 있으므로 순서가 바뀌면 결과가 틀어진다.

---

## PART 4. 나노 바나나로 디테일 수정하기

구도·조명·표정은 마음에 드는데 **라벨, 손 모양, 배경색 같은 작은 부분**만 아쉬울 때는 **다시 생성하지 말고 나노 바나나로 해당 부분만 수정**한다. 제품 패키지샷을 함께 넣으면 제품 모양·라벨도 맞출 수 있고, 새로 생성할 때 생기는 결과 변화도 줄어든다.

**① 패키지·라벨 교체** (실제 제품 사진 함께 업로드)

```
첫 번째 이미지의 틴트 캡슐 라벨을 두 번째 이미지의 제품 라벨로 정확히 교체해 줘.
캡슐 모양, 조명, 그림자, 손 위치는 그대로 유지하고 라벨만 바꿔.
라벨 글자는 두 번째 이미지와 똑같이.
```

**② 불필요한 오브젝트 제거**

```
오른쪽 아래에 있는 [손거울]을 자연스럽게 지워 줘.
지운 자리는 주변 흰색 바닥과 이어지게 채우고, 나머지는 전부 그대로.
```

**③ 배경색·배경 교체**

```
배경을 [#FFFFFF] 순백으로 바꿔 줘.
빛 방향과 인물·제품의 그림자는 그대로 유지
```

**④ 제품 개수·위치 조정**

```
왼쪽에 있는 틴트 캡슐과 똑같은 캡슐을 오른쪽에 하나 더 추가해 줘.
조명과 그림자는 기존 캡슐과 같은 방향으로, 라벨은 첫 번째 캡슐과 동일하게.
```

**한글 지시가 안 먹을 때:** 지시를 무시하거나 엉뚱하게 반영하면 GPT에 "이 지시를 이미지 편집 모델용 영어 프롬프트로 번역해줘"라고 붙여넣어 영어로 다시 넣는다. 이 가이드의 모든 한글 지시문에 통한다.

---

## PART 5. 이미지 톤 맞추기

여러 장을 나란히 놓으면 서로 다른 브랜드처럼 보일 수 있다. 그래서 **기준 이미지 1장**을 정해두고 나머지를 맞춘다.

### 5-1. 점검표

| 항목 | 확인 방법 | 안 맞을 때 |
| --- | --- | --- |
| 색온도 | 흰 티셔츠·흰 배경의 색이 비슷한가 | 기준 이미지 색감에 맞춰 보정 |
| 그림자 농도 | 한쪽만 유독 진한 그림자가 없는가 | 기준 이미지처럼 부드럽게 수정 |
| 배경 밝기 | 배경 밝기가 비슷한가 | 캔바·포토샵에서 밝기·대비만 미세 조정 |

### 5-2. 색감·색온도 맞추기 (나노 바나나에 기준 이미지 + 보정할 이미지 함께 넣기)

```
첫 번째 이미지의 색감과 색온도를 기준으로
두 번째 이미지를 보정해 줘.

구도와 제품의 형태는 그대로 유지해줘.
```

### 5-3. 그림자만 맞추기

```
두 번째 이미지의 그림자를
첫 번째 이미지처럼 부드럽고 연하게 바꿔 줘.

제품과 구도는 그대로 유지해줘.
```

### 5-4. 그래도 안 맞으면: 제품컷을 다시 생성

수정을 반복해도 어색하면 다시 생성하는 편이 빠르다. **기준 모델컷을 참조 이미지로 함께 넣고**, 프롬프트 맨 앞에 아래 문장을 추가한다. 처음부터 조명·색감 조건이 통일되어 나중에 보정할 부분이 줄어든다.

```
Match the color grading, light direction, and shadow softness of the attached reference image exactly.
```

---

## 직원용 실무 체크리스트

### A. 작업 시작 전
- [ ] 기획 시트 10개 항목을 모두 채웠는가 (못 채운 항목은 GPT 아트디렉터 프롬프트로 보완)
- [ ] 제품 패키지샷(1:1, 순백 배경)이 준비되었는가
- [ ] 다른 브랜드의 실제 제품 사진을 참조로 쓰지 않는가

### B. 프롬프트 작성 시
- [ ] 마스터 프롬프트에 기획 시트를 붙여넣었는가
- [ ] ⑤ 무드, ⑦ 빛·카메라 블록이 모든 컷에서 **동일**한가
- [ ] 금지 단어(warm, glow, bloom, atmospheric, sensual, luxurious, premium, editorial, cinematic, dreamy)가 없는가
- [ ] 팔레트 색이 "어디에만" 나오는지 지정했는가
- [ ] 시선 방향과 구도(어디까지 보이는지)가 명시되었는가
- [ ] 수정이 필요할 때 전체를 다시 요청하지 않고 **블록 단위로** 수정했는가

### C. 생성 시
- [ ] 모델컷은 고정 모델 선정용으로 **1번만** 사용했는가
- [ ] 연출컷은 **고정 모델 → 패키지샷** 순서로 첨부했는가
- [ ] 연출컷 프롬프트에 얼굴 묘사가 없는가

### D. 검수·보정 시
- [ ] 제품 라벨 글자가 참조 이미지와 같은가 (다르면 나노 바나나로 라벨만 교체)
- [ ] 불필요한 소품·반사물이 없는가
- [ ] 색온도·그림자·배경 밝기가 기준 이미지와 맞는가
- [ ] 노란·주황 끼가 없는가
- [ ] 파일명에 컷 종류와 버전을 적어 저장했는가 (예: `blushed_연출컷_뚜껑열기_v2.png`)

---

## 자주 겪는 문제와 해결법

| 문제 | 원인 | 해결 |
| --- | --- | --- |
| 이미지가 "AI 티"가 난다 | "예쁘게" 같은 모호한 지시, 평균적 결과 | 톤·모델·오브젝트·컬러를 구체적으로 지정 |
| 노란 필터, 과한 광택 | warm, glow, premium 등의 단어 | 금지 단어 제거, 중립 화이트밸런스 문구 포함 |
| 모델 얼굴이 매번 바뀐다 | 모델컷을 반복 생성 | 얼굴 1장 고정 후 마스터 프롬프트 2 + 참조 이미지 사용 |
| 엉뚱한 소품(유리구슬 등)이 생긴다 | 모델컷에 재질·색 단어를 적음 | 모델컷 제품은 "작은 매끈한 타원형 오브젝트"로만 표기 |
| 제품 크기가 제각각 | 크기 미지정 | "엄지 길이 정도"처럼 크기 명시 |
| 제품 라벨이 달라진다 | 참조 이미지 미첨부 / 지시 부족 | 패키지샷 첨부 + "Keep the product label text exactly..." |
| 제품 자국(스와치)이 번지거나 너무 크다 | 크기 미지정 | "one short neat stroke, small and clean"처럼 크기·형태 지정 |
| 컷마다 톤이 다르다 | 기준 이미지 없음 | PART 5의 기준 이미지 보정 또는 재생성 |
| 한글 수정 지시가 무시된다 | 모델이 한글을 약하게 반영 | GPT로 영어 번역 후 재입력 |

---

## 용어 정리

| 용어 | 뜻 |
| --- | --- |
| 기획 시트 | 브랜드 방향을 10개 항목으로 정리한 문서. 모든 프롬프트의 재료 |
| 마스터 프롬프트 | GPT에게 "시트 → 영어 프롬프트"를 시키는 지시문 |
| 모델컷 | 모델이 제품과 함께 나오는 컷. 고정 얼굴 선정용 |
| 제품컷 | 제품만 나오는 단독 컷 |
| 디테일컷 | 제품 질감 클로즈업 컷 |
| 연출컷 | 고정 모델 + 제품을 합성해 만드는 장면 컷 |
| 패키지샷 | 순백 배경의 제품 정면 단독 사진. 참조 이미지로 사용 |
| 고정 모델 | 브랜드 대표로 정한 모델 얼굴 1장 |
| 기준 이미지 | 톤 통일의 기준으로 삼는 이미지 1장 |
| 힉스필드 | 이미지 생성 도구 (GPT 이미지 2, 나노 바나나 2 등 모델 선택 가능) |
| 나노 바나나 | 기존 이미지의 일부만 수정하는 데 강한 이미지 편집 모델 |

---

## 전체 작업 흐름 요약

```
기획 시트 작성 (GPT)
   ↓
패키지샷 준비 (없으면 AI로 생성)
   ↓
마스터 프롬프트 1 → 모델컷·제품컷·디테일컷 프롬프트
   ↓
힉스필드 생성 → 마음에 드는 모델 얼굴 1장 = 고정 모델
   ↓
마스터 프롬프트 2 + [연출 요청] → 연출컷 프롬프트
   ↓
힉스필드 생성 (고정 모델 + 패키지샷 첨부)
   ↓
나노 바나나로 라벨·소품·배경 부분 수정
   ↓
기준 이미지에 맞춰 색감·그림자 통일 → 완성
```
