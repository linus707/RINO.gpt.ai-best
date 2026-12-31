/* ════════ 홈 v3: 배송 분포 지도 + 날씨 + 일정 ════════
   · 왼쪽: 장부(D.ledger)의 배송지 주소를 시·도로 모아 지도에 표시. 주소는 이 기기 안에서만 읽고 밖으로 보내지 않아요.
   · 오른쪽: 선택한 지역의 날씨(Open-Meteo, 시·도 대표 좌표만 전송) + 7일 일정(D.events)
   · 색 역할: 자주=선택·배송 예정, 금갈=예정 없음, 남색=선택한 지역의 정보 판
   · AI 직원 사무실과 업무 보드는 사이드 메뉴 'AI 스튜디오'(aihome.js)에 있어요. */
(function(){
"use strict";
const LAND={"서울":"M121 152l2 3 4 8-2 8 2 1 5-2 2 2-3 3-1 8-8 6-3 0-3-3-10 3-8-7-4 1-1-6-6-4 1-3 3-3 3 2 7 0 6-10 4 2 5-8z","인천":"M73 161l6 6 7 1 1 2-2 3 0 5-1 1-2-1-2 2 1 4 5 4 0 3-3 0-3-6-5 0-2-4-2-2 1-11 1-1-1-2z","경기":"M122 57l-1-2-1 8 2 1 4-1 2 3 0 5 2 2 6 4 7-5 0 4-2 4 6 6 5-4 6-1 3 5 0 7 5 3 4 0 6 7 3 1 3 4-1 5-2 2-5 2-3 4 1 13-3 4 5 2 0 6-2 4 1 2 5 0 4-2 7 3 5 5 6 0 3 2 2-1 5 4-10 6 0 3 5 6-2 2 0 5-4 7 0 15-2 5 1 2-3 3-1 4-7 0-1 4 2 4-5 3-3 0-2 2-4-1-5 1-3 5-18 16-1 4-3-3-7-3-4-5-7 1-5 5-3-1-3 2-8 0-1 1 4-7-3-2-9-8 0-4-1-2-3 0-1-2-3-3 5-14-1-2-5-1-4 4-4-1-3-1 0-4-2-3-5-1-3 2-2-1 0-5 2-3 3 0 3 4 0 2 4 1 4-4 11 1 2-2 0-5-1-2-6-1-1-6-5-4 1-2 3-1 1-4 3 1 2 3 1 5 2 1 2-1 10 7 8-4 4 4 4 0 3-4 5-3 1-8 4-5-3-3-4 2-2 0 2-5-4-10-3-4-4 0-3 1-5 7-4-2-6 11-5 0-3-2-3 1-8-1-6-6-3 0-4 5-5 1-7 6-6 1-5-4 3-4 10-2 4-4 6 2 2-2 0-4-3-6-19 1-3-2 0-2 3-4 0-4-2-4-1-2-3 1 1 6-2 1-6-7 0-2 9-7 0-5 6-4 4 1 5 5 3 0 2 3 5 2 4 0 5-4 3-7 0-12 5-3 5-6 13-8 1-2 0-5-1-2-3-2-6 0-4-3 3-6 6-6 5 2 10-1 2-4z","강원":"M274 0l1 1 6 9 5 11 1 6 8 10 8 27 5 6 7 13 10 13 6 11 6 8 6 5 13 15 1 8 7 7 2 8 6 6 1 4 7 9 2 8 10 13 1 10 2 4-15 10-2 2 0 4-2 3-4-1-6-6-4-1-4 4-7 0-9-3-4 6-3 2-4-5-4-3-8 7 1 3-9-2-4-4-11-1-2-4-12 1-5-7-5 0-6 4-4-2 3-3 5-2 0-3-1-2-9 0-4-4-2 0-3 3-5 0-6 5-4 1-2-1 0-5-2-4-7 0-5 4-1 4 2 5-1 2-4-1-8 2-4-1-5-5 0-4 1-1 0-15 4-7 0-5 2-3 0-3-5-6 9-5 2-3-5-4-4 0-3-2-4 1-6-5-6-3-5 0-2 2-3-1 2-9-2-4-3 0 3-4-2-4 1-9 9-6 1-3-1-6-6-4-5-6-6-1-2-1-1-8-3-5-6 0-3 1-3 3-4-4 2-6-2-4-2 0-2 3-4 2-6-5 0-5-2-3-4 0-2-1 6-12 7-4 3 0 6-3 13 1 4-2 3 0 13 5 2 0 5-4 6-2 2 2 8 0 3-2 5-1 3 3 15-1 8 2 10 0 14-8 8-7 4-7 1-17z","충북":"M226 205l5 0 1 2 1 7 2 1 5 0 5-5 6 0 3-3 2 0 3 3 9 0 1 2-8 6 0 2 3 2 4 0 3-3 5-1 6 8 2-1 5 1 3-2 4 5 10 1 1 2-1 1-6 0-3 3 0 3-1 1-2 0-5 6-5 2-1 2 1 3-3 5 2 4 0 5-1 1-6-1-3 2-11-9-5 4-2 4-3-2-6 0-3 4-4-1-4 4 0 4 3 6-1 0-2-2-4 1-3-2-6 7-3 0-2 2 6 6 0 3-1 0-4-3-3 0-3 5-5 2 12 12-2 3 1 4-2 3 0 2 2 2-2 5 3 4-5 5-1 5 3 2 6-1 7 5 6-3 2 2 0 5 2 3-6-1-4 4 3 4 0 2-4 6 0 5-2 2-2 0-5 4-2-2-13 2-3-1-4-4-3 2-5-5-4-10 1-2-1-7-3-4-9-1 1-3-1-7 2-2 0-3 3-4 1-4-5-3-1-2-2-3-3 2-4-1-5-6-2 0-2-1 1-5-6-6 0-3-3-6 1-2-1-5 9-9 6 1 1-3-3-3 0-2-8-6 0-2-4-4 0-2 1-4 10-8 9-9 1-3 2-1 7 1 2-2 5-1 3-2 1-1-1-7 6 0 4-7 7 5 5 0 1-1 7 0 1 1 2-1 1-1-1-9z","충남":"M59 229l7 3 9 6 10 1 3 4 4 6 2 6 3 2 7-1 0 3 5-3 14-1 3-4 6-1 5 5 6 2 7 9 1 4 7 4 3 7-1 0-5-2-4 5-2 0-1 2-3 1-4 0-7-4-5 0-3 3 2 8 0 6 5 5 3 2 1 8 3 3-2 5 8 8 0 7-4 8 4 8 0 4 6 2 1 2 2 0 1-1 1-8 4 9 5 1 10-8 6 2 2 3 0 10 4 8 0 4-2 2 2 5-1 0-5-5-2 0-4 4 0 4-3 1-3-1-4-6-3 3-4 0 1-5-2-2-2-8-2-2-2 0-4 4-3 0-2 2-2-1-8 1-1-1-3 2-5 0-2-1 1-2-1-2-3-4-2-1-10 0-7 3-2 3-2 8-3 3-5 2-12-11-2-8-4-5-2 0-6-3 3-14-3-7 2-8-6-11 1-8-4-12 3-7-2-6-3-1-3 6-4 4 1 2-1 9 4 9 0 5-4 0-5-3-1-5 1-4-3-11-4-3 1-7-2-3-1-5-4-2-2 4-3 1-1-2 4-4-1-3-4-2-3 2-2-3 0-3 5-5 1-6 3-5 1 1 1 2 4 0 2-3 0-2 2-1 0 7 2 1 6 0 4-3 2-3 0-2-9-9 0-3 2-2 4 0 12 7 0-6-3-3z","세종":"M130 284l5 1 6 4 5 0 1 3-1 7 2 3 0 5 7 6-2 4 1 1 0 5-8 6-6-6 2-2 0-3-3-3-2-9-3-2-5-5-1-13z","대전":"M156 319l2 0 4 6 3 1 6-1 0 4 6 3-5 11 0 5 1 1-2 4 1 4-6 4-2 0-3-2-3-8-3 2 0 7-6-3-5-9 1-5 2-3 1-10 7-6z","전북":"M80 388l4 2 7-1 6-5 2-7 4-5 13-2 5 5 0 4 4 2 4 0 2-2 4 1 9-1 2-2 4 0 3-4 3 4 0 4 2 3 0 5-1 1 6 1 3-3 0 4 5 2 5 0 4-8 2 0 4 4 3 0 1-2-2-4 3-3 3 4 3-2 3 3 6 2 3 0 2-2 4-1 2 2 1 4 6 5-4 7-3 2-1 3-4 1-4 4-4-1-2 5-9 10 0 4-7 26 6 6 0 9 3 4-7 5 0 9-1 2-8-7-11-1-5 7-7 0-4 2-9-4-4 1-2-2-8 5-2 0-2-2-3 0-2-1 3-5-3-4 2-7-3-5-4 0-4 4-1 2 1 6-1 0-5-2-4-7-7-6-4 3-4 0-4 3-1 2 1 2-1 9-3 3-5 0-1 3-3 2-5-2-4 3-3-1 0-3-4-5 0-5 1-1-1-2-5-1-2 2 0-6 9-14 6-5 6 0 2-2 6-2 2-3-2-3-3 1-6-3-8 0-2-1 0-3 9-6 8-9 0-4 3-4 8 0 4 2 4 0 0-3-2-3-5-2-1-2 9-1 2-2-1-5-18 2-3-7-3 0-4 2-4-1 2-5 9 0 9-4z","전남":"M49 477l3 2-1 4 1 4 3 3 0 3 6 3 4-4 4 3 5-5 4 0 4-4 0-3 2-3-1-6 3-3 4 0 4-3 6 5 1 5 3 2 7 3 1-1-1-5 1-3 4-4 2 0 3 5-3 4 0 2 3 4-2 4 0 3 5 0 3 3 2 0 7-5 3 2 5-1 9 4 4-3 6 1 7-8 5 2 4 0 10 11 1 13 9 7 0 4 8 7 4 7 3 2-2 3 0 4-2 2 0 5 2 2 0 3-3 7 1 1 0 5 3 4 0 4 2 5 0 7-2 2-3 0-6-3 4-6 2-8-8-7-4 0-4 4-1 5 1 4 2 2-4 0-4-1-2-4 0-5 3-5-1-9-5-7-6-1-7 3-4 4-1 6-2 2 0 5 16 16 0 4-5 5 0 3 3 6 6 6 0 1-3 0-5-4 0-3-3-4-4 0-10 8-3-1-1-4-6-4-8-1-3 2-4 0 1-6 9-10 3 0 3-8 2 0 4 4 3-1 2-4 0-3-2-4-8-2-3-2-7 9-6 0-16 16-2 6-3 3-1 9-7 4 1 5 5 1 1 3-2 2-6 0-4-3-3 0-4 3 3 4 3-2 3 3-1 3-5-1-5-6-1-6 5-5 0-4-1-6-4-1-2 2-1 5-4 4 0 4 1 4 6 10 0 3-1 1-5 0-6-5-1-11-3 0-2 2-4 11-3 2-3 0-2-1-1-5-3-2 0-11-2-2 1-4-1-6-6-6-8 1 1 8-3 10-5 1-11 7-4-1-7-4-1-5 3-5 5-5 7-2 2-4 4-3 1-5-2-3 0-6 1-1-1-7 3-7 5-5 1-6-2-3-8 2-1-1 4-7-4-4-1-3-13-2-4-6 3-2 8 0 5-2 2 4 0 2 2 1 3 0 3-2 4 0 3-3 0-4-5-4-4 0-5 3-4-2-2 1-9 0-6-3-6-1-2-1 9-6 2 0 2 4 3 0 2-3 2 0 2 2 5 0 2-4 4 0 4-2 2 3 0 6 5 4 5 1 2-1 1-3-3-7-3-4-2 0-4-5-3 1-2-1 0-5 2-2 1-5 6-5z","광주":"M100 503l6 0 6 8 5 2 0 5-3 7-2 0-3 3-2-2-3 0-4 3-9 1-6-6-10-1 0-3-2-4 3-2 0-3 3-3 2 0 3-4 3 3 5 1z","경북":"M395 214l1 1 2 6 5 4-1 5 1 25 7 12 0 5 1 1-2 6-5 7 0 7 3 6 1 9-1 1 0 10-6 11-1 16 4 15 3 5-5 7 2 5 7 5 2 0 8-12 2-2 2 2-1 10-5 11 1 5-4 16 0 7-1 4-4 6 1 5-1 0-6-3-4 0-6 4-2 0-4-2 0-3-2-4-8 0-5-2-8 6-1 6-3 2-2-1-5 0-1 1-1-1-5 0-4 2-2 3-5 1-2 3-4 2-14-4-3 0-4 3-3-1-3-2-4-8 2-8 3-3 3 0 3 4 7 0 2-2-1-9 3-3-1-6 7-5 0-3-3-4 1-8-6-6-4 0-5 1-8 5-3 3-1 5-3 2 0 3-4-1 1-2 0-4-3 0-7 5-2 7 3 2 6 0 2 5-6 0-3 3 0 7 3 5 0 3-1 0-3-2-4 2 0 2 6 8-2 2-6-5-12 0-2 1-4-2 3-5 0-5-4-4-1-3-4-3-5-6-3-1-8 2-14-10 3-7 0-3-6-6 5-4 4-1 1-2 0-5 4-5 0-5-2-3 2-2 5 0 1 1 1-3-2-3 1-4-1-2-5-1-2 2-2 0-5-4-8 0-2-1 6-7 0-4-3-3 2-2-1-4 1-6-1-1 2-3 0-4-2-1-1-4-7-4 7-7 5 4 2 0 1-5-6-5 4-2 5-6 3 2 4-1 3 2 2-1 0-2-4-7 4-5 4 2 4-5 5 2 4 0 1-4 4-3 9 8 12-1 2-4-2-5 2-10 7-4 2-4 4-1 3-7 5 1 3-2 3 0 3 2 5 1 2-2-1-2 6-6 2 0 1 4 4 3 3 0 5-7 15 3 5-4 2 0 9 8 2 0 4-3 0-4 5-5zM453 155l7 0 5 2 1 9-3 5-8 2-11-5-1-2 1-6zM491 178l3 0 4 3 0 5-2 4-5-2-2-2 0-6z","대구":"M312 386l8 0 5 6-1 1 0 6 2 5-6 5 1 6-4 5 2 4 0 3-1 1-6 1-3-4-3-1-6 5-1 6-5 5-8 2-7-8 2-2 3 2 3 0 1-1 0-3-4-6 0-5 3-3 5 1 1-1 0-4-3-4-4 1-2-1-1-3 7-7 1 1 0 4 2 1 4 0 4-7 1-4z","경남":"M220 404l6 6 3 0 4 4 2 1 10-1 7 7 3 1 1 5 4 3-1 4-4 4 0 2 3 1 3 1 5 0 1-1 1 1 8 0 4 4 4 0 4-3 8-2 3-4 3 8 7 5 5-3 5 0 7 3 7 0 6-5 3 0 5-5 3-1 10 1 1 4-6 6 1 5 4 2 7 1 8 9 5 1 3 3 1 5-1 1-5 1-10 11-6 1-2 5-3 3-10 1-3 3-1 5-1 1-6 0-2 2 0 2 4 3 0 3-5-1-5-3-3 0-4-2-5-5-3 0-3 3 0 5 4 5 0 1-5 0-3-5-2-2-3 0-3 3-3 5 2 5-2 2-3 1 0 10 3 2 8-6 1 1 0 3 3 2 6-1 2-11 8-6 3 1-1 13 1 4 2 2-2 12-7 8-1 5-1 1-2 0-3-4-10 0-4-5-2-2-2 1 0 3-1 1-3 0 0-1-6-5-2-8-14-11-8 7-7-3-4 0-3 8-8 0-1-3 1-2 6-5 2-5-3-7-2 0-5 5-8-2-2 2 0 3 4 3 0 6-2 5 4 6 3 1 8-4 3 2-1 17-1 1-8-1-2-1 1-4-2-5-3 0-2 2 0 4-1 1-5-2 0-4-3-6 1-15-4-3 0-2-8-10-7-6-1-5-4-5-4-1-1-11-3-6 1-2 0-9 7-6 0-3-3-5 0-7-5-5 0-4 2-4 4-20 3-5 4-3 4-7 2 1 3-1 2-3 4-1z","울산":"M374 427l3 0 3 2 5-1 3 4 0 3 3 2 5 0 7-4 10 5-1 14-2 3-3 0-2 2-3 6 0 5-2 5-3 4-3 0-3-3-4 0-4-6-7-2-9-10-1 1-4-1-5-2 0-4 4-3 1-6 5-3-1-4 1-2z","부산":"M387 475l3 0 3 5-3 3-1 12-5 7-5 1-4 3-6 8 1 4-7-2-2 3-3 0-2-3-7 0-5 2-4 6-1-10-3-3 2-2 5 1 2-7 3-3 10-1 3-3 2-5 8-2 7-9 6-2z","제주":"M163 656l16 0 5 5 2 4 0 7-2 7-7 8-17 8-9 2-15 0-9-3-8-4-3-2-1-6 6-6 1-4 3-3 4-2 14-3z"};
/* 지역: [핀 x, 핀 y(끝점), 위도, 경도] — 날씨는 시·도청 부근 좌표 하나로 봐요 */
const RG={"서울":[122,166,37.567,126.978],"인천":[70,192,37.456,126.705],"경기":[160,232,37.264,127.029],"강원":[272,150,37.885,127.730],"충북":[212,270,36.642,127.489],"충남":[86,330,36.659,126.673],"세종":[143,300,36.480,127.289],"대전":[172,364,36.351,127.385],"전북":[140,446,35.820,127.109],"전남":[156,574,34.816,126.463],"광주":[96,516,35.160,126.852],"경북":[334,322,36.576,128.506],"대구":[312,424,35.871,128.601],"경남":[256,512,35.238,128.692],"울산":[396,462,35.539,129.311],"부산":[368,518,35.180,129.076],"제주":[157,688,33.489,126.498]};
const FULL={"충청북도":"충북","충청남도":"충남","전라북도":"전북","전라남도":"전남","경상북도":"경북","경상남도":"경남"};
const w=s=>s.split(" ");
const CITY={"경기":w("수원 성남 고양 용인 부천 안산 안양 남양주 화성 평택 의정부 시흥 파주 김포 광명 군포 이천 오산 하남 양주 구리 안성 포천 의왕 여주 양평 동두천 과천 가평 연천"),"강원":w("춘천 원주 강릉 동해 태백 속초 삼척 홍천 횡성 영월 평창 정선 철원 화천 양구 인제 양양"),"충북":w("청주 충주 제천 보은 옥천 영동 증평 진천 괴산 음성 단양"),"충남":w("천안 공주 보령 아산 서산 논산 계룡 당진 금산 부여 서천 청양 홍성 예산 태안"),"전북":w("전주 군산 익산 정읍 남원 김제 완주 진안 무주 장수 임실 순창 고창 부안"),"전남":w("목포 여수 순천 나주 광양 담양 곡성 구례 고흥 보성 화순 장흥 강진 해남 영암 무안 함평 영광 장성 완도 진도 신안"),"경북":w("포항 경주 김천 안동 구미 영주 영천 상주 문경 경산 의성 청송 영양 영덕 청도 고령 성주 칠곡 예천 봉화 울진 울릉"),"경남":w("창원 진주 통영 사천 김해 밀양 거제 양산 의령 함안 창녕 남해 하동 산청 함양 거창 합천"),"제주":w("제주 서귀포")};
const SEOUL=w("강남 서초 송파 강동 마포 용산 성동 광진 동대문 중랑 성북 강북 도봉 노원 은평 서대문 양천 강서 구로 금천 영등포 동작 관악 종로");
/* 시·도 없이 '정림동 ○○아파트'처럼 적힌 주소는 매장이 있는 대전의 동네 이름으로 추정해요 (끝의 '동'은 뺀 이름) */
const DJ={"서구":w("복수 도마 정림 변 괴정 가장 내 갈마 용문 탄방 둔산 월평 만년 가수원 관저 흑석 기성 도안 매노 산직 장안 평촌 오 우명 원정 용촌 봉곡 괴곡"),"유성구":w("원내 교촌 대정 용계 학하 계산 성북 세 송정 방 봉명 구암 덕명 복용 장대 궁 어은 구성 노은 지족 죽 하기 수남 신성 가정 도룡 관평 용산 탑립 전민 문지 원촌 송강 봉산 구즉 금고 반석 안산 외삼 상대 원신흥 갑 추목 자운 신봉 진잠 온천 방현 화암 덕진 금탄 신 둔곡 구룡 장"),"중구":w("은행 선화 목 중촌 대흥 문창 석교 대사 부사 용두 오류 태평 유천 문화 산성 사정 안영 침산 무수 구완 금 어남 호 옥계 목달 정생"),"동구":w("원 정 중 소제 신안 인 신흥 효 천 가오 대 자양 가양 용운 용전 성남 홍도 삼성 판암 삼정 구도 낭월 산내 대성 대별 이사 추 비룡 주산 마산 효평 직 세천 신상 신하 신촌 사성 내탑 주촌 장척 소호 삼괴 상소 하소"),"대덕구":w("오정 대화 회덕 비래 송촌 중리 법 신탄진 석봉 덕암 목상 문평 신일 읍내 와 연축 신대 상서 용호 이현 갈전 부수 황호 미호")};
const C2S={};Object.entries(CITY).forEach(([s,l])=>l.forEach(c=>C2S[c]=s));
const D2G={};Object.entries(DJ).forEach(([g,l])=>l.forEach(d=>{if(!D2G[d])D2G[d]=g}));
const SIDO=new RegExp("^("+Object.keys(FULL).join("|")+"|"+Object.keys(RG).join("|")+")(특별자치시|특별자치도|특별시|광역시|시|도)?(?=\\s|$|[가-힣])");

/* 주소 → {s:시·도, g:시군구, guess:추정 여부} · 못 알아보면 null */
function where(addr){
  const a=String(addr||"").replace(/[\[(]\s*\d{5}\s*[\])]/g," ").replace(/^\s*(우\)?)?\s*\d{5}(?!\d)/," ").replace(/[,·]/g," ").trim().replace(/\s+/g," ");if(!a)return null;
  const t0=a.split(" ")[0],city=t0.replace(/(시|군)$/,"");
  /* '제주시'·'광주시' 같은 줄임도 시·도로 읽혀요 */
  /* 2026년 통합된 '전남광주통합특별시' 주소도 광주·전남으로 나눠 읽어요 */
  if(/^(전남광주|광주전남)통합특별시/.test(a)){const r=a.replace(/^\S*?특별시\s*/,"");return where((/^(동|서|남|북|광산)구/.test(r)?"광주 ":"전남 ")+r)}
  const m=a.match(SIDO);
  if(m&&!(C2S[city]&&C2S[city]!=="제주")){
    const s=FULL[m[1]]||m[1],rest=a.slice(m[0].length).trim();let g="";
    const q=rest.match(/^([가-힣]{1,4}[시군구])(?=\s|$)/)||rest.match(/^([가-힣]{1,4}?[시군구])(?=[가-힣])/);
    if(q)g=q[1];else{const c=(rest.split(" ")[0]||"");if(C2S[c]===s)g=c;else if(s==="대전"){const d=dong(c);if(d)g=d}}
    if(s==="제주"&&!g&&m[2]==="시")g="제주시";
    return{s,g:short(s,g)||(s==="세종"?"세종시":"구·군 미기재")};
  }
  if(C2S[city])return{s:C2S[city],g:city};
  const gu=t0.replace(/구$/,"");
  if(/구$/.test(t0)){if(SEOUL.includes(gu))return{s:"서울",g:t0};if(DJ[t0])return{s:"대전",g:t0,guess:1}}
  const d=dong(t0);return d?{s:"대전",g:d,guess:1}:null;
}
/* 도 지역은 천안·천안시를 같은 곳으로 세요 */
const short=(s,g)=>CITY[s]?g.replace(/(시|군)$/,""):g;
function dong(t){const m=String(t||"").match(/^([가-힣]+?)\d*동$/);return m&&D2G[m[1]]||""}
window.hmWhere=where;

let SELR="",SELG="",SELD="",PER="1y",DAY="",UNK="",MORE=0,Z=1,SX=0,SY=0,CW=0;
const PERS=[["m","이번 달"],["3m","3개월"],["1y","1년"],["all","전체"]];
const rowDate=r=>r.shipDate||r.date||"";
function rows(){
  const n=new Date(),from=PER==="all"?"":ymd(PER==="m"?new Date(n.getFullYear(),n.getMonth(),1):new Date(n.getFullYear(),n.getMonth()-(PER==="3m"?2:11),1));
  const to=PER==="m"?ymd(new Date(n.getFullYear(),n.getMonth()+1,0)):"9999";
  return (D.ledger||[]).filter(r=>{const d=rowDate(r);if(!d||d<from||d>to)return false;const i=ledPayInfo(r);return !(i.canc>0&&i.net<=0)}); /* 전액 취소된 건은 빼요 */
}
function stat3(){
  const t=today(),by={},unk=[];let tot=0,guess=0;
  rows().forEach(r=>{const p=where(r.caddr);if(!p){unk.push(r);return}
    tot++;if(p.guess)guess++;const b=by[p.s]=by[p.s]||{n:0,up:0,g:{}};b.n++;if(r.shipDate&&r.shipDate>=t)b.up++;b.g[p.g]=(b.g[p.g]||0)+1});
  return{by,unk,tot,guess};
}
/* ── 구·동 경계 (geo/*.json · 2026-10-01 기준, 처음 누를 때 그 시·도 것만 받아요) ──
   출처: 통계청 SGIS(공공누리 1유형) → vuski/admdongkor(CC BY 4.0) → 앱용으로 단순화 */
const GF={"서울":"seoul","부산":"busan","대구":"daegu","인천":"incheon","광주":"gwangju","대전":"daejeon","울산":"ulsan","세종":"sejong","경기":"gyeonggi","강원":"gangwon","충북":"chungbuk","충남":"chungnam","전북":"jeonbuk","전남":"jeonnam","경북":"gyeongbuk","경남":"gyeongnam","제주":"jeju"};
const GEO={},GB={},GE={};
async function geoLoad(k){
  if(!k||GEO[k]||GB[k])return;GB[k]=1;delete GE[k];
  try{const r=await fetch("geo/"+GF[k]+".json?v=20261001");if(!r.ok)throw 0;const j=await r.json();Object.values(j.sub).forEach(q=>q.u=new Set(q.a.map(x=>x.n)));GEO[k]=j}catch{GE[k]=1}
  delete GB[k];if(SELR===k)redraw();
}
const oneG=k=>GEO[k]&&GEO[k].a.length===1?GEO[k].a[0].n:""; /* 세종처럼 구가 없는 곳은 바로 동으로 */
/* 주소 속 읍·면·동을 그 구의 실제 목록과 맞춰 봐요 ("우성아파트 101동" 같은 건 걸리지 않아요) */
function findDong(addr,q){
  for(const t of String(addr||"").split(/[\s,()\[\]\/]+/))for(let n=t.length;n>1;n--){
    const c=t.slice(0,n),nx=t[n]||"";if(/[가-힣]/.test(nx)&&(n<3||!/[동읍면]$/.test(c)||/[로길]/.test(nx)))continue;
    if(q.u.has(c))return{d:c,nm:c};const m=q.m[c];if(m)return{d:m[0],nm:c,amb:m.length>1};
  }
  return null;
}
function place(r,p){ /* 시·도 지도를 받은 뒤: 구·동 확정 */
  const G=GEO[p.s];if(!G)return{g:p.g};
  const it=G.a.find(x=>x.n===p.g||short(p.s,x.n)===p.g);
  if(it){const f=findDong(r.caddr,G.sub[it.n]);return{g:it.n,...(f||{})}}
  const hit=G.a.map(x=>({g:x.n,f:findDong(r.caddr,G.sub[x.n])})).filter(x=>x.f); /* 구 이름이 없거나 바뀐 곳은 동 이름으로 찾아요 */
  return hit.length===1?{g:hit[0].g,...hit[0].f}:{g:p.g,off:1};
}
function detail(){ /* 지금 보는 단계의 지역별 건수 */
  const t=today(),by={},none=[];let tot=0,up=0,amb=0;
  rows().forEach(r=>{const p=where(r.caddr);if(!p||p.s!==SELR)return;const q=place(r,p);if(SELG&&q.g!==SELG)return;
    const u=r.shipDate&&r.shipDate>=t;tot++;if(u)up++;const k=SELG?q.d:q.g;if(!k){none.push(r);return}
    const b=by[k]=by[k]||{n:0,up:0,nm:{}};b.n++;if(u)b.up++;if(SELG){if(q.amb)amb++;b.nm[q.nm]=(b.nm[q.nm]||0)+1}});
  return{by,none,tot,up,amb};
}
/* ── 지도 ── */
const SHADE=["#ddd3c9","#efcdbf","#e0a48f","#cf7a61","#b4472f"];
const shade=(n,max)=>!n?SHADE[0]:SHADE[Math.min(4,1+Math.floor(Math.sqrt(n/max)*3.999))];
/* 두께 표현은 필터 대신 도형 두 겹으로 그려요(아이폰·아이패드에서 필터가 흐리게 보이는 문제 방지) */
const relief=(d,dy,sw)=>`<path d="${d}" transform="translate(0 ${dy})" fill="#c9bdb1" stroke="#c9bdb1" stroke-width="${sw}" stroke-linejoin="round"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width="${sw}" stroke-linejoin="round"/>`;
function mapSvg(S){
  const max=Math.max(1,...Object.values(S.by).map(b=>b.n)),all=Object.values(LAND).join("");
  const land=Object.keys(LAND).map(k=>{const b=S.by[k];return `<path class="ar" d="${LAND[k]}" fill="${shade(b?b.n:0,max)}" fill-rule="evenodd" onclick="hmPick('${k}')"><title>${k} ${b?b.n:0}건</title></path>`}).join("");
  const pin=k=>{const b=S.by[k];if(!b)return "";const [x,y]=RG[k],n=b.n;
    return `<g class="pin" data-x="${x}" data-y="${y}" role="button" tabindex="0" aria-label="${k} ${n}건, 누르면 구·동 보기" onclick="hmPick('${k}')" onkeydown="if(event.key==='Enter')hmPick('${k}')" transform="translate(${x-20.5} ${y-52})"><ellipse cx="20.5" cy="52" rx="10" ry="3.5" fill="#3b2e27" opacity=".22"/><path d="M0 17C0-6 41-6 41 17C41 29 20.5 52 20.5 52S0 29 0 17Z" fill="${b.up?"#b4472f":"#8a6a24"}" stroke="#fff" stroke-width="1.5"/><text x="20.5" y="15" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="600">${k}</text><text x="20.5" y="30" text-anchor="middle" fill="#fff" font-size="${n>999?11:n>99?13:15}" font-weight="800">${n}</text></g>`};
  return `<svg viewBox="0 0 498 712" role="img" aria-label="시·도별 배송 분포 지도">${relief(all,9,3)}${land}${Object.keys(RG).sort((a,b)=>RG[a][1]-RG[b][1]).map(pin).join("")}</svg>`;
}
let LV=null;
function areaSvg(q,T){
  LV={q,T};const max=Math.max(1,...Object.values(T.by).map(b=>b.n)),all=q.a.map(x=>x.p).join("");
  return `<svg viewBox="0 0 ${q.w} ${q.h+14}" role="img" aria-label="${SELR} ${SELG} 배송 분포 지도">${relief(all,12,4)}${q.a.map((x,i)=>x.p?`<path class="ar ${x.n===SELD?"sel":""}" d="${x.p}" fill="${shade((T.by[x.n]||{}).n||0,max)}" fill-rule="evenodd" onclick="hmArea(${i})"><title>${x.n} ${(T.by[x.n]||{}).n||0}건</title></path>`:"").join("")}${SELD?`<path class="selo" d="${(q.a.find(x=>x.n===SELD)||{}).p||""}"/>`:""}<g class="lb"></g></svg>`;
}
/* 화면에 그려진 크기를 재서 글자를 놓아요: 글자는 늘 읽을 수 있는 크기, 겹치면 작은 동 이름부터 숨겨요(확대하면 나타나요) */
function layout(){
  const root=document.querySelector("#aih.hm");if(!root)return;
  CW=root.clientWidth;root.classList.toggle("md",CW<=1040);root.classList.toggle("sm",CW<=640);
  const sc=document.querySelector("#hmSc"),svg=sc&&sc.querySelector("svg");if(!svg)return;
  svg.style.cssText="";sc.style.height="";sc.classList.toggle("z",Z>1);
  if(Z>1){const r=svg.getBoundingClientRect();sc.style.height=r.height+"px";svg.style.cssText=`width:${r.width*Z}px;height:${r.height*Z}px;max-width:none;max-height:none`;sc.scrollLeft=SX;sc.scrollTop=SY}
  const m=svg.getScreenCTM();if(!m||!m.a)return;const u=1/m.a; /* 화면 1px = 지도 u */
  svg.querySelectorAll(".pin").forEach(g=>{const k=Math.max(1,Math.min(1.42,u*.92)),x=+g.dataset.x,y=+g.dataset.y;g.setAttribute("transform",`translate(${x-20.5*k} ${y-52*k}) scale(${k})`)});
  const lb=svg.querySelector(".lb");if(!lb||!LV)return;
  const fs=12*u,box=[],W=LV.q.w,out=[];
  const free=b=>!box.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  LV.q.a.map((x,i)=>({x,i,b:LV.T.by[x.n]})).filter(o=>o.x.p).sort((a,b)=>(b.x.n===SELD)-(a.x.n===SELD)||((b.b||{}).n||0)-((a.b||{}).n||0)||b.x.r-a.x.r).forEach(({x,b})=>{
    const w=x.n.length*fs*.98,cw=b?(String(b.n).length*.62+1)*fs:0,h=fs*1.2,ch=b?fs*1.5:0,on=x.n===SELD;
    const at=(ww,hh,dy)=>{const cx=Math.max(ww/2+2*u,Math.min(W-ww/2-2*u,x.x));return[cx-ww/2,x.y-hh/2+dy,cx+ww/2,x.y+hh/2+dy,cx]};
    const name=(cx,y)=>`<text x="${cx}" y="${y}" font-size="${fs}" text-anchor="middle" class="nm">${esc(x.n)}</text>`;
    const cnt=(cx,y)=>`<rect x="${cx-cw/2}" y="${y}" width="${cw}" height="${fs*1.4}" rx="${fs*.7}" fill="${b.up?"#b4472f":"#8a6a24"}"/><text x="${cx}" y="${y+fs*1.05}" font-size="${fs}" text-anchor="middle" fill="#fff" font-weight="800">${b.n}</text>`;
    if(!b&&!on&&w>x.r*2.9)return;
    const full=Math.max(w,cw);
    for(const dy of b?[0,-h*.8,h*.8]:[0]){const p=at(full,h+ch,dy);if(free(p)||on){box.push(p);out.push(name(p[4],p[1]+fs)+(b?cnt(p[4],p[1]+h):""));return}}
    if(b){const p=at(cw,ch,0);if(free(p)){box.push(p);out.push(cnt(p[4],p[1]))}}
  });
  lb.innerHTML=out.join("");
}
let RO=null,ROT=0;
function mounted(){
  const el=document.querySelector("#aih.hm");if(!el)return;layout();
  const sc=document.querySelector("#hmSc");if(sc)sc.onscroll=()=>{SX=sc.scrollLeft;SY=sc.scrollTop};
  if(RO)RO.disconnect();if(window.ResizeObserver){RO=new ResizeObserver(()=>{if(el.clientWidth===CW)return;cancelAnimationFrame(ROT);ROT=requestAnimationFrame(layout)});RO.observe(el)}
  if(document.fonts&&document.fonts.status!=="loaded")document.fonts.ready.then(layout);
}
function mapBox(S,T){
  const G=GEO[SELR],q=SELR?(G&&(SELG?G.sub[SELG]:G)):null;if(!q)LV=null;
  const crumb=SELR?`<nav class="hm-cr" aria-label="지도 위치"><button onclick="hmPick('')">전국</button><i>›</i>${SELG&&!oneG(SELR)?`<button onclick="hmPick('${SELR}')">${SELR}</button><i>›</i><b>${esc(SELG)}</b>`:`<b>${SELR}</b>`}</nav>`:`<div class="hm-cr"><span>지역을 누르면 구·동까지 볼 수 있어요</span></div>`;
  const body=!SELR?mapSvg(S):q?areaSvg(q,T):`<div class="hm-ld">${GE[SELR]?`지도를 불러오지 못했어요 <button onclick="hmGeo()">다시 시도</button>`:"구·동 지도를 불러오는 중이에요"}</div>`;
  let info="";if(q&&SELD){const b=T.by[SELD],al=b?Object.keys(b.nm).filter(n=>n!==SELD):[];info=`<div class="hm-in"><b>${esc(SELD)}</b><span>배송 ${b?b.n:0}건${b&&b.up?` · 예정 ${b.up}건`:""}${al.length?` · 주소 표기: ${esc(al.join(", "))}`:""}</span><button onclick="hmDong('')" aria-label="선택 해제">✕</button></div>`}
  return `<div class="hm-map" id="hmMap"><div class="hm-mh">${crumb}<div class="hm-z"><button onclick="hmZoom(-1)" ${Z<=1?"disabled":""} aria-label="지도 축소">−</button><button onclick="hmZoom(1)" ${Z>=3?"disabled":""} aria-label="지도 확대">＋</button></div></div><div id="hmSc">${body}</div>${info}${q?`<small class="hm-gs">경계: 통계청 SGIS · <a href="https://github.com/vuski/admdongkor" target="_blank" rel="noopener noreferrer">admdongkor</a>(CC BY 4.0) 단순화, 2026.10 기준</small>`:""}</div>`;
}
function rank(S,T){
  const by=SELR?T.by:S.by,L=Object.entries(by).sort((a,b)=>b[1].n-a[1].n),sum=SELR?T.tot:S.tot,mx=L.length?L[0][1].n:1,cap=MORE?999:6;
  const q=SELR&&GEO[SELR]&&(SELG?GEO[SELR].sub[SELG]:GEO[SELR]),off=k=>{if(!q)return "";const it=q.a.find(x=>x.n===k);return !it||!it.p?" · 지도 밖":""};
  const act=k=>!SELR?`hmPick('${k}')`:SELG?`hmDong('${esc(k)}')`:`hmGu('${esc(k)}')`;
  const back=!SELR?"":SELG&&!oneG(SELR)?`<button onclick="hmPick('${SELR}')">← ${SELR}</button>`:`<button onclick="hmPick('')">← 전국</button>`;
  return `<div class="hm-rk"><div class="hm-rh"><b>${!SELR?"지역 순위":SELG?esc(SELG)+" 동별":SELR+" 시군구별"}</b>${back}</div>${L.slice(0,cap).map(([k,b])=>`<button class="hm-r ${k===SELD?"on":""}" onclick="${act(k)}"><span>${esc(k)}</span><i><u style="width:${Math.max(3,b.n/mx*100)}%"></u></i><em>${b.n}건 · ${Math.round(b.n/sum*100)}%${off(k)}</em></button>`).join("")||(SELR&&T.none.length?"":`<div class="hm-no">${SELR?"이 기간에 나간 배송이 없어요":"주소가 있는 장부 기록이 아직 없어요. 장부에 배송지 주소를 넣으면 지도에 표시돼요."}</div>`)}${L.length>6?`<button class="hm-mo" onclick="hmMore()">${MORE?"접기":`${L.length-6}곳 더 보기`}</button>`:""}${SELG&&T.none.length?`<div class="hm-no">주소에 동이 없는 기록 ${T.none.length}건은 지도에 표시하지 못했어요. <button class="lk" onclick="hmUnk('d')">목록 보고 고치기</button></div>`:""}${SELG&&T.amb?`<div class="hm-no">${T.amb}건은 주소의 동이 행정동 여러 곳에 걸쳐 있어 대표 동 한 곳에 표시했어요.</div>`:""}</div>`;
}
/* ── 날씨 (Open-Meteo) ── */
const WK="rino-wx",HOME_R="대전";let WX={},WXB={},WXF={};
try{WX=JSON.parse(localStorage.getItem(WK)||"{}")||{}}catch{WX={}}
const WC=c=>c===0?["맑음","sun"]:c<=2?["구름 조금","part"]:c===3?["흐림","cloud"]:c<=48?["안개","fog"]:c<=57?["이슬비","rain"]:c<=67?["비","rain"]:c<=77?["눈","snow"]:c<=82?["소나기","rain"]:c<=86?["눈","snow"]:["천둥번개","storm"];
const CLOUD='<path d="M7 17a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.200 8.400 4.300 4.300 0 0 1 17 17Z"/>';
const WI={sun:'<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',part:'<path d="M8 6.500a3.500 3.500 0 0 1 6-1M9 1.500v1.500M3.500 5l1.200.900M14.500 2.500l-.800 1.200"/><g transform="translate(0 3)">'+CLOUD+'</g>',cloud:CLOUD,fog:CLOUD+'<path d="M5 20h14M8 22.500h8"/>',rain:CLOUD+'<path d="m8 19.500-1 2.500M12.500 19.500l-1 2.500M17 19.500l-1 2.500"/>',snow:CLOUD+'<path d="M8 20.500h.01M12 22h.01M16 20.500h.01" stroke-width="2.600"/>',storm:CLOUD+'<path d="m12.500 17-2 3h3l-2 3"/>'};
const wi=(k,z)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WI[k]}</svg>`;
const wxR=()=>SELR||HOME_R;
const wxOk=r=>WX[r]&&Date.now()-WX[r].at<1800000?WX[r]:null; /* 30분이 지난 값은 지금 날씨로 보여 주지 않아요 */
async function wxLoad(r,force){
  if(!force&&(wxOk(r)||WXB[r]||(WXF[r]&&Date.now()-WXF[r]<300000)))return;
  WXB[r]=1;
  try{
    const c=new AbortController(),tm=setTimeout(()=>c.abort(),12000);
    const q=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${RG[r][2]}&longitude=${RG[r][3]}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=7`,{signal:c.signal,referrerPolicy:"no-referrer",credentials:"omit"});
    clearTimeout(tm);const j=await q.json();if(!q.ok||!j.current||!j.daily)throw 0;
    const d=j.daily;WX[r]={at:Date.now(),c:[j.current.temperature_2m,j.current.apparent_temperature,j.current.relative_humidity_2m,j.current.weather_code,j.current.wind_speed_10m].map(Number),d:d.time.map((t,i)=>[String(t).slice(0,10),+d.weather_code[i],Math.round(d.temperature_2m_max[i]),Math.round(d.temperature_2m_min[i]),d.precipitation_probability_max[i]==null?null:+d.precipitation_probability_max[i]])};
    delete WXF[r];try{localStorage.setItem(WK,JSON.stringify(WX))}catch{}
  }catch{WXF[r]=Date.now()}
  delete WXB[r];const el=document.querySelector("#hmR");if(el)el.innerHTML=right();window.dispatchEvent(new Event("hm-wx"));
}
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
function wxBox(S){
  const r=wxR(),x=wxOk(r),b=S.by[r];
  const head=`<div class="hm-wh"><h2>${SELR?SELR+" 날씨":"대전 · 정림동점"}</h2><span>${SELR||HOME_R} ${b?`배송 ${b.n}건${b.up?` · 예정 ${b.up}건`:""}`:"배송 0건"}</span></div>`;
  if(!x)return head+`<div class="hm-wn">${WXF[r]?`날씨를 불러오지 못했어요 <button onclick="hmWx()">다시 시도</button>`:"날씨를 불러오는 중이에요"}</div>`;
  const c=WC(x.c[3]),d=x.d.find(q=>q[0]===today());
  return head+`<div class="hm-wt"><strong>${Math.round(x.c[0])}°</strong>${wi(c[1],72)}</div><p class="hm-wl">${c[0]}${d?` · 최고 ${d[2]}° / 최저 ${d[3]}°`:""}</p><div class="hm-wd"><span>체감 <b>${Math.round(x.c[1])}°</b></span><span>강수확률 <b>${d&&d[4]!=null?d[4]+"%":"-"}</b></span><span>습도 <b>${Math.round(x.c[2])}%</b></span><span>바람 <b>${x.c[4].toFixed(1)}m/s</b></span></div><small class="hm-src">출처: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · ${hm(x.at)} 기준</small>`;
}
/* ── 일정 ── */
const isShip=x=>x.src==="ev"&&x.e.cat==="delivery";
const wet=q=>!!q&&((q[4]!=null&&q[4]>=60)||["snow","storm"].includes(WC(q[1])[1]));
function sch(){
  const t=today(),x=wxOk(wxR()),days=[...Array(7)].map((_,i)=>{const n=new Date();return ymd(new Date(n.getFullYear(),n.getMonth(),n.getDate()+i))});
  if(!days.includes(DAY))DAY=t;
  const it=Object.fromEntries(days.map(d=>[d,schItems(d)])),L=it[DAY],dw=d=>x&&x.d.find(q=>q[0]===d);
  const risk=days.filter(d=>it[d].some(isShip)&&wet(dw(d)));
  const md=d=>+d.slice(5,7)+"/"+ +d.slice(8);
  const nx=!L.length&&days.find(d=>d>DAY&&it[d].length);
  return `<div class="hm-sh"><h2>일정</h2><div><button onclick="homeAddEv()">＋ 추가</button><button onclick="homeSch()">전체 보기 →</button></div></div>
  <div class="hm-wk">${days.map(d=>{const q=dw(d),wd=new Date(d+"T00:00").getDay();return `<button class="${d===DAY?"on":""}" onclick="hmDay('${d}')" aria-label="${md(d)} 일정 ${it[d].length}개"><small class="${wd===0?"su":""}">${d===t?"오늘":WD[wd]}</small><b>${+d.slice(8)}</b><span class="wi">${q?wi(WC(q[1])[1],19):""}</span><em class="${it[d].some(isShip)?"s":""}">${it[d].length||""}</em></button>`}).join("")}</div>
  ${risk.length?`<div class="hm-rk2">${wxR()} 기준 비·눈 예보와 배송이 겹치는 날: <b>${risk.map(md).join(", ")}</b></div>`:""}
  <div class="hm-ev">${L.slice(0,5).map(v=>`<button onclick="hmEv('${DAY}')"><i style="background:${esc(v.color||"#8F8F92")}"></i><span class="t">${esc(v.time||"종일")}</span><span class="n">${esc(v.title||"(제목 없음)")}</span></button>`).join("")||`<div class="hm-no">${DAY===t?"오늘":md(DAY)} 일정이 없어요${nx?` · 다음 일정은 ${md(nx)} ${esc(it[nx][0].title||"")}`:""}</div>`}${L.length>5?`<button class="more" onclick="hmEv('${DAY}')">외 ${L.length-5}개 더 보기</button>`:""}</div>`;
}
const right=()=>`<section class="hm-w">${wxBox(stat3())}</section><section class="hm-s">${sch()}</section>`;
/* ── 바로가기 ── */
function links(){
  const all=vtasks().filter(t=>!t.done&&A().some(a=>a.name===t.who)),chk=all.filter(t=>t.res).length,low=(D.inv||[]).filter(x=>x.qty<=x.min).length;
  const L=[["erp","판매 장부","배송지 입력",`hmLed()`],["revenue","월 손익","매출·비용",`hmErp('pnl')`],["inventory","재고·구매",low?`부족 ${low}개`:"부족 없음",`hmErp('stock')`,low],["pos","매장 POS","판매 화면",`hmErp('pos')`],["office","AI 스튜디오",chk?`확인 필요 ${chk}건`:"사무실·업무 보드",`go('office')`,chk],["chat","직원 지시","진행 "+(all.length-chk)+"건",`go('chat')`],["contents","컨텐츠",(D.contents||[]).length+"개",`go('contents')`],["messenger","메신저",msgUnreadAll()?`안 읽음 ${msgUnreadAll()}개`:"대화·할 일",`go('messenger')`,msgUnreadAll()]];
  return `<section class="hm-l"><div class="lead"><h2>업무 <br>바로가기</h2></div><nav>${L.map(l=>`<button onclick="${l[3]}">${ic(l[0],28)}<span>${l[1]}<small class="${l[4]?"hot":""}">${l[2]}</small></span></button>`).join("")}</nav></section>`;
}
const A=()=>D.set.agents||[];
function unk(S,T){
  const D2=UNK==="d"&&SELG&&T,L=D2?T.none:S.unk;if(!UNK||!L.length)return "";
  return `<section class="hm-u"><div class="hm-sh"><h2>${D2?esc(SELG)+" · 동이 없는 기록":"지역을 알 수 없는 기록"} ${L.length}건</h2><div><button onclick="hmUnk('')">닫기</button></div></div><p>${D2?"도로명 주소만 있으면 동을 알 수 없어요. 주소 끝에 (정림동)처럼 동 이름을 적으면 지도에 표시돼요.":"주소가 비었거나 시·도를 읽지 못한 기록이에요."} 누르면 장부에서 고칠 수 있어요.</p>${L.slice().sort((a,b)=>rowDate(b).localeCompare(rowDate(a))).slice(0,20).map(r=>`<button onclick="hmFix('${esc(r.id)}')"><span>${esc(rowDate(r))}</span><b>${esc(D2?r.caddr:r.item||"(제품 미입력)")}</b><em>${D2?"동 없음":r.caddr?"주소 확인 필요":"주소 없음"}</em></button>`).join("")}${L.length>20?`<p>최근 20건만 보여요.</p>`:""}</section>`;
}
function home(){
  window.aihCss&&window.aihCss();css();if(SELR&&!SELG)SELG=oneG(SELR);
  const S=stat3(),T=SELR?detail():null,tot=SELR?T.tot:S.tot;
  setTimeout(()=>{wxLoad(wxR());if(SELR&&!GE[SELR])geoLoad(SELR)},0);queueMicrotask(mounted);
  return `<div id="aih" class="hm ${CW&&CW<=1040?"md":""} ${CW&&CW<=640?"sm":""}"><section class="hm-top"><div class="hm-m"><div class="hm-c"><h1>${SELR?SELR+(SELG&&SELG!=="세종시"?" "+esc(SELG):""):"배송 분포"}</h1><p>${SELR?"배송 분포예요. 지도나 순위를 누르면 더 자세히 보여요.":"어느 지역으로 얼마나 나갔는지 장부 주소로 모았어요."}</p><div class="hm-p" role="group" aria-label="기간">${PERS.map(p=>`<button class="${PER===p[0]?"on":""}" aria-pressed="${PER===p[0]}" onclick="hmPer('${p[0]}')">${p[1]}</button>`).join("")}</div><div class="hm-t"><strong>${tot}</strong>건 <span>${SELR?(T.up?`배송 예정 ${T.up}건`:"배송 예정 없음"):Object.keys(S.by).length+"개 시·도"}</span></div></div>${mapBox(S,T)}<div class="hm-c2">${rank(S,T)}
  <div class="hm-lg"><span><i style="background:#b4472f"></i>배송 예정 있음</span><span><i style="background:#8a6a24"></i>예정 없음</span></div>
  ${!SELR&&S.unk.length?`<button class="hm-uk" onclick="hmUnk('s')">지역 미확인 ${S.unk.length}건 보기</button>`:""}${!SELR&&S.guess?`<div class="hm-no">시·도가 없는 주소 ${S.guess}건은 대전으로 추정했어요</div>`:""}</div></div><div class="hm-side" id="hmR">${right()}</div></section>${unk(S,T)}${links()}</div>`;
}
const redraw=()=>{const el=document.querySelector("#aih.hm");if(el)el.outerHTML=home()};
/* 순위에서 눌렀을 때 지도가 화면 위로 벗어나 있으면 지도로 올려 줘요(폰) */
const toMap=()=>{const m=document.querySelector("#hmMap");if(m&&m.getBoundingClientRect().top<0)m.scrollIntoView({block:"start",behavior:"smooth"})};
const step=()=>{SELD="";UNK="";MORE=0;Z=1;SX=SY=0;redraw();toMap()};
window.hmPick=k=>{SELR=k;SELG="";delete GE[k];step()};
window.hmGu=g=>{const G=GEO[SELR];if(!G||!G.sub[g])return;SELG=g;step()};
window.hmDong=d=>{SELD=d===SELD?"":d;redraw();toMap()};
window.hmArea=i=>{const x=LV&&LV.q.a[i];if(!x)return;SELG?window.hmDong(x.n):window.hmGu(x.n)};
window.hmGeo=()=>{delete GE[SELR];redraw()};
window.hmMore=()=>{MORE=MORE?0:1;redraw()};
window.hmZoom=d=>{const sc=document.querySelector("#hmSc");if(!sc)return;const L=[1,1.7,3],i=Math.max(0,Math.min(2,L.indexOf(Z)+d)),k=L[i]/Z,w=sc.clientWidth,h=sc.clientHeight;
  SX=Math.max(0,(sc.scrollLeft+w/2)*k-w/2);SY=Math.max(0,(sc.scrollTop+h/2)*k-h/2);Z=L[i];layout();document.querySelectorAll(".hm-z button").forEach((b,j)=>b.disabled=j?Z>=3:Z<=1)};
window.hmPer=p=>{PER=p;redraw()};
window.hmDay=d=>{DAY=d;const el=document.querySelector("#hmR");if(el)el.innerHTML=right()};
window.hmEv=d=>{schSel=d;schM=d.slice(0,7);go("schedule")};
window.hmWx=()=>{const r=wxR();delete WXF[r];wxLoad(r,1);const el=document.querySelector("#hmR");if(el)el.innerHTML=right()};
window.hmUnk=k=>{UNK=k===UNK?"":k;redraw();if(UNK){const e=document.querySelector(".hm-u");if(e)e.scrollIntoView({block:"nearest"})}};
window.hmErp=k=>{window.erpTab?(go("erp"),window.erpTab(k)):go("erp")};
window.hmLed=()=>{revCo=REV_GOAL;revTab="led";go("revenue")};
window.hmFix=id=>{const r=D.ledger.find(x=>x.id===id);if(!r)return;ledM=(r.date||today()).slice(0,7);ledQ="";hmLed();ledOpen(id)};

function css(){
  if(document.querySelector("#hmCss"))return;const s=document.createElement("style");s.id="hmCss";s.textContent=`
#aih.hm{display:block;--nv:#3b2e27;--ac:#b4472f;--ln:#e9dfd6;--t2:#5a4d45;color:var(--nv);letter-spacing:-.02em;word-break:keep-all;max-width:1500px;margin:0 auto}
.hm button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left;border-radius:0}.hm button:focus-visible,.hm g:focus-visible{outline:2px solid var(--nv);outline-offset:2px}
.hm h1,.hm h2,.hm p{margin:0}#aih.hm h2{margin:0}
.hm-top{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(320px,1fr);background:#fff;border:1px solid var(--ln)}
.hm-m{background:#f3ede6;display:grid;grid-template-columns:minmax(230px,.72fr) minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:14px;padding:34px 16px 20px 30px;min-width:0}.hm-map{grid-column:2;grid-row:1/3}.hm-c,.hm-c2{min-width:0}
.hm-c h1{font-size:36px;line-height:1.2;font-weight:700;letter-spacing:-.045em;color:var(--nv)}.hm-c>p{font-size:14px;line-height:1.7;margin-top:10px;color:var(--t2)}
.hm-p{display:flex;gap:6px;margin-top:20px;flex-wrap:wrap}.hm .hm-p button{border:1px solid var(--ln);background:#fff;border-radius:40px;padding:7px 13px;font-size:13px;line-height:1.4}.hm .hm-p button.on{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:600}
.hm-t{margin-top:20px;font-size:16px}.hm-t strong{font-size:46px;line-height:1;font-weight:600;letter-spacing:-.05em;margin-right:3px}.hm-t span{color:var(--t2);font-size:13px;margin-left:6px}
.hm-rk{margin-top:18px;border-top:2px solid var(--t2);padding-top:10px}.hm-rh{display:flex;justify-content:space-between;align-items:center;font-size:14px;min-height:26px}.hm .hm-rh button{color:var(--ac);font-size:13px;font-weight:600;padding:4px 0}
.hm .hm-r{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;padding:8px 0;border-bottom:1px solid #e2d8ce;font-size:14px}.hm-r>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hm-r i{height:6px;background:#e2d8ce;display:block}.hm-r u{display:block;height:100%;background:var(--ac)}.hm-r em{font-style:normal;font-size:12px;color:var(--t2);white-space:nowrap}.hm-r.on span{color:var(--ac);font-weight:700}.hm .hm-mo,.hm .lk{color:var(--ac);font-weight:600;font-size:13px;padding:9px 0}.hm .lk{padding:0;text-decoration:underline;text-underline-offset:3px}@media(hover:hover){.hm button.hm-r:hover span{color:var(--ac)}.hm-map .ar:hover{filter:brightness(.95)}}
.hm-no{font-size:13px;line-height:1.6;color:var(--t2);padding:8px 0}
.hm-lg{display:flex;gap:14px;margin-top:14px;font-size:12px;color:var(--t2);flex-wrap:wrap}.hm-lg span{display:flex;align-items:center;gap:6px}.hm-lg i{width:11px;height:11px;border-radius:50% 50% 50% 0;transform:rotate(-45deg)}
.hm .hm-uk{margin-top:12px;font-size:13px;font-weight:600;border-bottom:2px solid var(--ac);padding-bottom:3px}
.hm-map{min-width:0;display:flex;flex-direction:column}.hm-mh{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:40px}.hm-cr{display:flex;align-items:center;gap:7px;font-size:14px;flex-wrap:wrap}.hm-cr span{color:var(--t2);font-size:13px}.hm .hm-cr button{color:var(--ac);font-weight:600;padding:9px 2px}.hm-cr i{font-style:normal;color:var(--t2)}
.hm-z{display:flex;flex:none}.hm .hm-z button{width:40px;height:40px;background:#fff;border:1px solid var(--ln);font-size:19px;text-align:center;line-height:1}.hm .hm-z button+button{border-left:0}.hm .hm-z button:disabled{color:#B9BCC2;cursor:default}
#hmSc{display:flex;justify-content:center;align-items:center;flex:1;min-height:300px;overflow:hidden}#hmSc.z{display:block;overflow:auto;flex:none;-webkit-overflow-scrolling:touch}
#hmSc svg{display:block;width:100%;height:auto;max-height:640px;font-family:inherit;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}.hm-map .ar{cursor:pointer;stroke:#fff;stroke-width:1.2px;vector-effect:non-scaling-stroke;stroke-linejoin:round}.hm-map .pin{cursor:pointer}.hm-map .selo{fill:none;stroke:var(--nv);stroke-width:2.5px;vector-effect:non-scaling-stroke;stroke-linejoin:round;pointer-events:none}.hm-map .lb{pointer-events:none}.hm-map .nm{fill:var(--nv);font-weight:600;paint-order:stroke;stroke:rgba(255,255,255,.85);stroke-width:.22em;stroke-linejoin:round}
.hm-ld{padding:60px 0;font-size:14px;color:var(--t2)}.hm .hm-ld button{color:var(--ac);font-weight:600;margin-left:6px}.hm-in{display:flex;align-items:center;gap:10px;background:var(--nv);color:#fff;padding:4px 4px 4px 14px;font-size:14px;margin-top:8px}.hm-in b{white-space:nowrap}.hm-in span{flex:1;min-width:0;font-size:13px;opacity:.9}.hm .hm-in button{width:40px;height:40px;text-align:center;flex:none}.hm-gs{display:block;font-size:11px;color:var(--t2);margin-top:8px}#aih.hm .hm-gs a{color:var(--t2)}
.hm-side{display:flex;flex-direction:column;min-width:0}.hm-w{background:var(--nv);color:#fff;padding:28px 26px 20px}
.hm-wh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}#aih.hm .hm-wh h2{font-size:23px;font-weight:500;letter-spacing:-.04em;color:#fff}.hm-wh span{font-size:13px;opacity:.85}
.hm-wt{display:flex;justify-content:space-between;align-items:center;margin-top:16px}.hm-wt strong{font-size:63px;line-height:1;font-weight:500;letter-spacing:-.05em}.hm-wl{font-size:14px;margin-top:8px!important}
.hm-wd{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;margin-top:16px}.hm-wd span{display:flex;justify-content:space-between;font-size:13px;padding:8px 0;border-top:1px solid rgba(255,255,255,.2)}.hm-wd b{font-weight:600}
.hm-src{display:block;font-size:11px;opacity:.75;margin-top:8px}#aih.hm .hm-src a{color:#fff}.hm-wn{padding:34px 0 26px;font-size:14px}.hm .hm-wn button{border-bottom:2px solid #fff;margin-left:8px;font-weight:600}
.hm-s{padding:22px 24px 20px;flex:1}.hm-sh{display:flex;justify-content:space-between;align-items:center;gap:10px}#aih.hm .hm-sh h2{font-size:20px;font-weight:700;letter-spacing:-.035em}.hm-sh>div{display:flex;gap:14px}.hm .hm-sh button{font-size:13px;font-weight:600;color:var(--ac);padding:6px 0;white-space:nowrap}
.hm-wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));margin-top:12px;border-top:1px solid var(--ln);border-bottom:1px solid var(--ln)}.hm .hm-wk button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 0 8px}.hm-wk small{font-size:11px;color:var(--t2)}.hm-wk .su{color:var(--ac)}.hm-wk b{font-size:17px;font-weight:600}.hm-wk .wi{height:20px;color:var(--t2)}.hm-wk em{font-style:normal;font-size:11px;line-height:17px;min-width:17px;height:17px;text-align:center;border-radius:9px;font-weight:700}.hm-wk em:not(:empty){background:#e9dfd6}.hm-wk em.s:not(:empty){background:var(--ac);color:#fff}
.hm .hm-wk .on{background:var(--nv);color:#fff}.hm-wk .on em:not(:empty){color:var(--nv)}.hm-wk .on em.s:not(:empty){color:#fff}.hm-wk .on small,.hm-wk .on .wi{color:#fff}
.hm-rk2{background:#fdf4f0;color:var(--ac);font-size:13px;padding:9px 12px;margin-top:12px}
.hm-ev{margin-top:8px}.hm .hm-ev button{display:flex;gap:10px;align-items:center;width:100%;padding:10px 0;border-bottom:1px solid #e9dfd6;font-size:14px}.hm-ev i{width:8px;height:8px;flex:none}.hm-ev .t{color:var(--t2);font-size:12px;width:38px;flex:none}.hm-ev .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.hm .hm-ev .more{color:var(--ac);font-weight:600;font-size:13px;border:0}
.hm-l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,5fr);margin-top:22px;background:#fff}.hm-l .lead{background:var(--ac);padding:22px 20px;display:flex;align-items:center}#aih.hm .lead h2{color:#fff;font-size:21px;line-height:1.35;letter-spacing:-.04em}.hm-l nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--ln)}
.hm .hm-l nav button{display:flex;align-items:center;gap:13px;min-height:78px;padding:12px 16px;border-right:1px solid var(--ln);border-bottom:1px solid var(--ln);font-size:15px;font-weight:600}.hm .hm-l nav button:hover{background:#f3ede6}.hm-l svg{flex:none}.hm-l small{display:block;font-size:12px;font-weight:400;color:var(--t2);margin-top:2px}.hm-l small.hot{color:var(--ac);font-weight:600}
.hm-u{background:#fff;border:1px solid var(--ln);padding:20px 24px;margin-top:22px}.hm-u p{font-size:13px;color:var(--t2);margin:4px 0 8px}.hm .hm-u>button{display:grid;grid-template-columns:92px minmax(0,1fr) auto;gap:12px;width:100%;padding:10px 0;border-top:1px solid #e9dfd6;font-size:14px}.hm-u b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hm-u em{font-style:normal;color:var(--ac);font-size:12px}.hm-u>button span{color:var(--t2)}
@media(max-width:1500px){.hm-m{padding-left:24px}.hm-c h1{font-size:31px}.hm-top{grid-template-columns:minmax(0,1.6fr) minmax(300px,1fr)}}
/* 태블릿·폰은 화면이 아니라 '메뉴를 뺀 실제 폭'으로 나눠요(메뉴를 접거나 돌려도 맞게) */
.hm.md .hm-top{grid-template-columns:minmax(0,1fr)}.hm.md .hm-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr)}.hm.md .hm-l nav button{padding:12px}.hm.md .hm-rh button,.hm.md .hm-uk{padding-top:10px;padding-bottom:10px}.hm.md .hm-no .lk{display:block;padding:10px 0}.hm.md #hmSc svg{max-height:600px}
.hm.sm .hm-side{display:flex}.hm.sm .hm-m{display:flex;flex-direction:column;padding:22px 16px 16px}.hm.sm .hm-c h1{font-size:29px}.hm.sm .hm-c>p{margin-top:6px}.hm.sm .hm-p{margin-top:14px}.hm.sm .hm-p button{padding:10px 14px}.hm.sm .hm-t{margin-top:14px}.hm.sm .hm-t strong{font-size:38px}.hm.sm .hm-map{margin-top:8px}.hm.sm #hmSc{flex:none}.hm.sm #hmSc svg{max-height:none;max-height:min(620px,78vh)}.hm.sm .hm-r{padding:12px 0}.hm.sm .hm-rk{margin-top:16px}.hm.sm .hm-z button{width:44px;height:44px}.hm.sm .hm-w{padding:22px 16px 18px}.hm.sm .hm-s{padding:20px 16px}.hm.sm .hm-l{grid-template-columns:minmax(0,1fr)}.hm.sm .hm-l .lead{padding:14px 16px}.hm.sm .lead br{display:none}.hm.sm .hm-l nav{grid-template-columns:repeat(2,minmax(0,1fr));border-left:1px solid var(--ln)}.hm.sm .hm-l nav button{padding:10px 12px;font-size:14px;gap:10px}.hm.sm .hm-u{padding:18px 16px}.hm.sm .hm-u>button{grid-template-columns:78px minmax(0,1fr) auto;font-size:13px;padding:13px 0}.hm.sm .hm-sh button{padding:11px 0}
`;document.head.appendChild(s);
}
/* 지금 홈은 portal.js 가 그리고, 이 지도는 설정 > 화면에서 열어요(기기별로 홈으로 되돌릴 수도 있어요) */
window.hmHome=home;window.hmWxApi={get:wxOk,load:wxLoad,failed:r=>!!WXF[r],code:WC,icon:wi};
const onMap=()=>isAdmin()&&(page==="map"||(page==="home"&&!!CFG.homeMap));
const _h=views.home;
views.home=function(){return isAdmin()?home():_h.apply(this,arguments)};
/* 이 파일은 첫 화면이 그려진 뒤에 붙어요. 이미 홈이 떠 있으면 바로 지도 홈으로 바꿔 그려요 */
/* 날씨는 홈을 보고 있을 때만 30분마다 새로 받아요 */
setInterval(()=>{if(!document.hidden&&onMap())wxLoad(wxR())},120000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&onMap())wxLoad(wxR())});
})();
