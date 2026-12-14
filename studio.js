/* ════════ 이미지 스튜디오 (컨텐츠 > 🎨) ════════
   카피 → 레이아웃 → PNG. 사진처럼 보이는 AI 이미지를 새로 그리지는 않아요.
   · 배경: 내 사진(업로드) 또는 브랜드 톤의 자동 배경 장면(침대 형상은 그리지 않음)
   · 글자: 캔버스에 직접 그려서 오타 없이 정확하게 (이미지 AI는 글자가 자주 깨지므로)
   · 카피·장면 설계·지시문 정리: 설정에 넣어 둔 AI 키로 (키 없이도 직접 써서 만들 수 있어요)
   index.html 의 전역(D, save, render, toast, esc, uid, go, aiHeaders, CFG, DRAFT_MODEL …)을 그대로 써요. */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const SF=["Pretendard Variable","Pretendard","Apple SD Gothic Neo","Noto Sans KR","sans-serif"].map(f=>/ /.test(f)?`"${f}"`:f).join(",");
const SR=['"Noto Serif KR"',"AppleMyungjo","Batang","serif"].join(",");

/* ── 브랜드 기준 (업로드한 '카드뉴스 스튜디오' 디자인 기준 + 이미지 생성 기준 요약) ── */
const FM={"45":{w:1080,h:1350,n:"4:5 피드"},"11":{w:1080,h:1080,n:"1:1 네이버"},"916":{w:1080,h:1920,n:"9:16 스토리"}};
const BR={
ace:{name:"윤결",label:"에이스침대 정림동점",ch:"furn",footer:"에이스침대 정림동점",
 pal:{bg:"#ece1d1",ink:"#2e2118",acc:"#8a6f4d"},series:["ROOM 01","NIGHT 02","DETAIL 03","STORE 04"],
 scenes:[["room","ROOM · 플라스터 벽과 아치"],["night","NIGHT · 밤과 램프 빛"],["detail","DETAIL · 린넨·울 클로즈업"],["store","STORE · 매장 아치와 펜던트"]],
 ex:["신혼부부 침대 상담 기록 — 매장에서 실제로 물어보는 질문 3가지","부모님 침대, 높이부터 다시 봐야 하는 이유","부부가 따로 자는 게 아니라, 각자 편하게 자는 트윈 전환 상담","침대 가격을 하루 비용으로 나눠 보기"],
 style:"웜 베이지·토프 플라스터 에디토리얼, 풀블리드 실제 공간 사진이 본체이고 글자는 라벨",
 color:"린넨·플라스터·월넛·코냑 (바탕 60~70 / 질감 20~30 / 앵커 10), 2700K 램프 2개 측면광",
 bans:["등록 안 된 일반·AI 침대 이미지","네이비·골드 포스터형","확인 안 된 가격·혜택","타 브랜드·타 매장 사진/혜택 복제","소품 5개 초과·여백 채우기","JEONGLIM 워드마크","썸네일 사진 안 구성·혜택·옵션·사이즈 정보 줄"],
 rules:`- 웜 베이지·토프 플라스터 바탕, 색 이름은 린넨·플라스터·월넛·코냑. 풀블리드 실제 공간 사진이 본체, 글자는 라벨.
- 영문 라벨(kicker)은 3단어 이내 세리프 느낌. 한글 제목은 12~18자, 2줄 이내. 여백 35~45%.
- 한 장에 아이디어 1개, 팁 1개. A 에디토리얼(신뢰) / B 혜택 포스터 / C 제품 큐레이션 / D 통일 카드뉴스 중 역할 하나만. 혜택·가격 문구는 B에만.
- 시리즈 넘버링 kicker: ROOM 01 / NIGHT 02 / DETAIL 03 / STORE 04.
- 표지(cover)는 글 요소 4개만: 카테고리(kicker) · 제목 · 한 줄 프레이즈(body, 한 줄) · 매장명(자동). 표지 안에 구성·혜택·옵션·사이즈 정보 줄 금지.
- 믿음이 가는 수면 전문가 톤. 과장 광고·의학적 효능 단정 금지. 다른 가구 브랜드를 깎아내리지 않는다.
- 침대 모델명·가격·혜택·할인율은 확인되지 않았으면 만들지 말고 [입력]으로 비운다. AI로 만든 침대 이미지·JEONGLIM 워드마크 금지.`},
trip:{name:"하루",label:"얼뚱트립 @ellttoong.trip",ch:"blog",footer:"@ELLTTOONG.TRIP",
 pal:{bg:"#0c0c0e",ink:"#f4efe6",acc:"#e8b24a"},series:["CITY 01","SKY 02","STREET 03","FRAME 04"],
 scenes:[["city","CITY · 해 질 녘 스카이라인"],["sky","SKY · 새벽 하늘과 능선"],["street","STREET · 밤거리 네온"],["frame","FRAME · 창틀 너머 풍경"]],
 ex:["아이폰 인생샷 설정 10가지 — 댓글 '인생샷'으로 요약본 받기","불꽃 사진, 아이폰으로 이렇게 찍으면 인생샷 됩니다","도시를 영화처럼 담는 아이폰 구도 5가지","국내 인생샷 스팟 20곳"],
 style:"필름 프레임의 검정 여백, 굵고 타이트한 타이포, 본인이 찍은 사진을 뒤에 깔고 어둡게 눌러 제목을 얹는다",
 color:"검정 여백 + 한 가지 강조색, 전경·중경·배경 세 층",
 bans:["결 없는 AI 여행 이미지","이모지 아이콘 나열","뻔한 3카드 구성","확인 안 된 장소 정보"],
 rules:`- 필름 프레임의 검정 여백, 굵고 타이트한 타이포. 제목은 크게, 라벨은 아주 작게.
- 본인이 찍은 사진을 카드 뒤 전면에 깔고 어둡게 눌러 제목을 얹는 배경 장이 기본.
- "여행을 영화처럼 기록하는 사람" 톤. 감성은 살리되 실용 정보(설정값, 동선, 팁)를 반드시 넣는다.
- 이모지 아이콘 나열·뻔한 3카드 구성 금지. 장소·가격·영업시간처럼 확인 안 된 정보는 만들지 말고 [입력]으로 비운다.
- 시리즈 넘버링 kicker: CITY 01 / SKY 02 / STREET 03 / FRAME 04.`}
};
/* 이미지 생성 기준 10항목 (업로드한 '이미지 생성 기준과 제작 방법') */
const CRIT=[
["purpose","주제와 목적","무엇을 표현하고 어디에 쓰나요? 예: 인스타 피드 카드뉴스 표지"],
["subject","핵심 대상","꼭 들어갈 인물·사물·장면. 예: 안방 협탁 위 램프와 책"],
["composition","구도와 시점","배치·거리·카메라. 예: 정면 대칭, 상단 40% 빈 벽"],
["style","스타일","표현 기법과 분위기"],
["color","색상과 조명","팔레트·대비·광원"],
["background","배경과 환경","장소·시간대·주변 요소"],
["text","텍스트","이미지 안에 꼭 들어갈 문구(정확히)"],
["constraints","제약 조건","빼야 할 것·지켜야 할 것"],
["use","사용 맥락","웹·인쇄·네이버 블로그·인스타 등"]
];
const CHK=["주제와 핵심 대상이 분명한가?","구도와 배경이 목적에 맞는가?","스타일·색상·조명이 의도와 어울리는가?","중요한 요소가 잘리거나 가려지지 않았는가?","이미지 안의 글자(문구)가 정확한가?","제외 요청한 요소가 들어가지 않았는가?","안전·권리(사진 출처·사용 허가)를 지켰는가?","최종 사용처의 비율·목적에 맞는가?"];
const FLOW=["요청 해석","요구사항 정리","모호성 확인","지시문 구성","생성·편집","결과 확인","후속 수정"];

/* ── 상태 ── */
const blank=()=>({brand:"ace",fmt:"45",prompt:"",count:5,title:"",concept:"",slides:[],caption:"",tags:"",brief:{},chk:[],i:0,cid:"",busy:"",promptOut:""});
let S=blank();
const IMG=new WeakMap();           // 슬라이드 → 업로드한 사진(저장 안 함)
const sl0=(role="body")=>({role,kicker:"",headline:"",body:"",layout:role==="cover"?"top":role==="cta"?"cta":"top",scene:0,note:""});
const B=()=>BR[S.brand];

/* ── 글자·사진 그리기 도구 ── */
function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
const lum=hex=>{const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return(.299*r+.587*g+.114*b)/255};
function wrap(ctx,text,maxW){
  const out=[];
  String(text||"").split("\n").forEach(par=>{
    if(!par.trim()){out.push("");return}
    let line="";
    par.split(/(\s+)/).forEach(tok=>{
      if(!tok)return;
      if(ctx.measureText(line+tok).width<=maxW){line+=tok;return}
      if(line.trim()){out.push(line.trimEnd());line=""}
      tok=tok.trimStart();
      for(const ch of tok){if(ctx.measureText(line+ch).width>maxW&&line){out.push(line);line=ch}else line+=ch}
    });
    if(line.trim())out.push(line.trimEnd());
  });
  return out;
}
/* maxLines 안에 들어갈 때까지 글자 크기를 줄여요. 못 맞추면 over:true */
function fit(ctx,text,font,maxW,maxLines,px,min){
  for(let s=px;s>=min;s-=2){ctx.font=font(s);const ls=wrap(ctx,text,maxW);if(ls.length<=maxLines)return{px:s,lines:ls,over:false}}
  ctx.font=font(min);const ls=wrap(ctx,text,maxW);return{px:min,lines:ls.slice(0,maxLines),over:true}
}
function cover(ctx,img,w,h){const r=Math.max(w/img.width,h/img.height),iw=img.width*r,ih=img.height*r;ctx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih)}
function glow(ctx,x,y,r,rgb,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function archPath(ctx,x,y,w,h){const r=w/2;ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+r);ctx.arc(x+r,y+r,r,Math.PI,0);ctx.lineTo(x+w,y+h);ctx.closePath()}
function grain(ctx,w,h,R,n,rgb,a){for(let i=0;i<n;i++){const x=R()*w,y=R()*h;ctx.fillStyle=`rgba(${rgb},${a*R()})`;ctx.fillRect(x,y,1+R()*2,1+R()*2)}}

/* ── 자동 배경 장면 (침대·간판 글자·남의 사진은 그리지 않아요) ── */
const SCENE={
room(ctx,w,h,R){
  let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#eadfcc");g.addColorStop(1,"#d6c3a4");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){ctx.strokeStyle=`rgba(120,95,65,${.025*R()})`;ctx.lineWidth=2+R()*10;ctx.beginPath();const x=R()*w,y=R()*h;ctx.moveTo(x,y);ctx.lineTo(x+(R()-.5)*160,y+(R()-.5)*50);ctx.stroke()}
  const aw=w*.38,ax=R()<.5?w*.5:w*.12,ay=h*.3;
  ctx.save();archPath(ctx,ax,ay,aw,h*.5);ctx.fillStyle="rgba(250,244,232,.85)";ctx.shadowColor="rgba(60,40,20,.28)";ctx.shadowBlur=60;ctx.shadowOffsetX=18;ctx.shadowOffsetY=20;ctx.fill();ctx.restore();
  const side=ax>w/2?0:1;for(let i=0;i<14;i++){const cx=(side?w*.82:w*.02)+i*(w*.012);ctx.fillStyle=`rgba(236,224,205,${.35+.03*(i%3)})`;ctx.fillRect(cx,0,w*.008,h*.72)}
  glow(ctx,w*.18,h*.78,w*.45,"255,214,150",.38);glow(ctx,w*.84,h*.8,w*.4,"255,205,140",.32);
  g=ctx.createLinearGradient(0,h*.84,0,h);g.addColorStop(0,"rgba(90,64,40,0)");g.addColorStop(1,"rgba(90,64,40,.5)");ctx.fillStyle=g;ctx.fillRect(0,h*.84,w,h*.16);
  grain(ctx,w,h,R,1400,"90,70,45",.18)},
night(ctx,w,h,R){
  let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#2c1f15");g.addColorStop(1,"#120c08");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const aw=w*.34,ax=R()<.5?w*.54:w*.12,ay=h*.22;ctx.save();archPath(ctx,ax,ay,aw,h*.46);const wg=ctx.createLinearGradient(0,ay,0,ay+h*.46);wg.addColorStop(0,"#44546e");wg.addColorStop(1,"#1b2434");ctx.fillStyle=wg;ctx.fill();ctx.restore();
  glow(ctx,ax+aw*.5,ay+aw*.55,aw*1.2,"205,216,236",.28);
  glow(ctx,w*.16,h*.82,w*.42,"255,200,120",.5);glow(ctx,w*.86,h*.84,w*.38,"255,196,110",.45);
  grain(ctx,w,h,R,1200,"255,230,190",.08)},
detail(ctx,w,h,R){
  ctx.fillStyle="#d9c9ae";ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=3){ctx.fillStyle=`rgba(${150+R()*30|0},${125+R()*25|0},${95+R()*20|0},${.1+.12*R()})`;ctx.fillRect(0,y,w,1+R()*1.4)}
  for(let x=0;x<w;x+=4){ctx.fillStyle=`rgba(255,250,238,${.05+.08*R()})`;ctx.fillRect(x,0,1,h)}
  ctx.save();ctx.translate(0,h*.6);ctx.rotate(-.05);const wg=ctx.createLinearGradient(0,0,0,h*.22);wg.addColorStop(0,"rgba(120,96,70,.55)");wg.addColorStop(1,"rgba(190,168,138,.25)");ctx.fillStyle=wg;ctx.fillRect(-60,0,w+120,h*.22);
  for(let x=-40;x<w+40;x+=22){ctx.strokeStyle="rgba(60,42,28,.25)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h*.22);ctx.stroke()}ctx.restore();
  ctx.fillStyle="#4a3322";ctx.fillRect(0,h*.84,w,h*.16);for(let i=0;i<40;i++){ctx.strokeStyle=`rgba(20,10,5,${.15+.2*R()})`;ctx.lineWidth=1+R()*2;ctx.beginPath();const y=h*.84+R()*h*.16;ctx.moveTo(0,y);ctx.bezierCurveTo(w*.3,y+10,w*.6,y-10,w,y+R()*8);ctx.stroke()}
  glow(ctx,w*.2,h*.1,w*.7,"255,226,170",.3)},
store(ctx,w,h,R){
  let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#e6dac6");g.addColorStop(1,"#cdb996");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const n=3,aw=w*.26,gap=(w-aw*n)/(n+1);for(let i=0;i<n;i++){const x=gap+i*(aw+gap);ctx.save();archPath(ctx,x,h*.3,aw,h*.45);ctx.fillStyle="rgba(247,240,226,.8)";ctx.shadowColor="rgba(60,40,20,.22)";ctx.shadowBlur=40;ctx.shadowOffsetX=12;ctx.shadowOffsetY=14;ctx.fill();ctx.restore()}
  [.22,.5,.78].forEach(f=>{ctx.strokeStyle="rgba(60,44,30,.6)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w*f,0);ctx.lineTo(w*f,h*.12);ctx.stroke();ctx.fillStyle="#f3dcae";ctx.beginPath();ctx.arc(w*f,h*.13,18,0,Math.PI*2);ctx.fill();glow(ctx,w*f,h*.13,170,"255,214,150",.45)});
  ctx.fillStyle="#5a3f2a";ctx.fillRect(0,h*.82,w,h*.18);ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(0,h*.82,w,3);
  grain(ctx,w,h,R,1000,"90,70,45",.16)},
city(ctx,w,h,R){
  let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#171a35");g.addColorStop(.55,"#6a4a68");g.addColorStop(.8,"#e08b5c");g.addColorStop(1,"#f2b97a");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<90;i++){ctx.fillStyle=`rgba(255,255,255,${.3*R()})`;ctx.fillRect(R()*w,R()*h*.4,1.5,1.5)}
  [["#2a2236",.62],["#17141f",.7]].forEach(([c,base],li)=>{let x=-20;while(x<w){const bw=50+R()*90,bh=h*(.08+R()*(li?.22:.16));ctx.fillStyle=c;ctx.fillRect(x,h*base+h*.1-bh+(li?0:-h*.04),bw,bh+h*.3);
    if(li)for(let wy=0;wy<bh;wy+=22)for(let wx=8;wx<bw-8;wx+=18)if(R()<.28){ctx.fillStyle=`rgba(255,${200+R()*40|0},120,.85)`;ctx.fillRect(x+wx,h*base+h*.1-bh+wy+10,7,10)}x+=bw+R()*8}});
  ctx.fillStyle="#0c0b10";ctx.fillRect(0,h*.88,w,h*.12)},
sky(ctx,w,h,R){
  let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#26325c");g.addColorStop(.5,"#8a6f93");g.addColorStop(.75,"#f1b48d");g.addColorStop(1,"#f8d9b4");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<7;i++){const y=h*(.18+R()*.45);ctx.fillStyle=`rgba(255,226,214,${.1+.12*R()})`;ctx.beginPath();ctx.ellipse(R()*w,y,w*(.25+R()*.3),12+R()*18,0,0,Math.PI*2);ctx.fill()}
  [["#5a4a6e",.7],["#3a3350",.78],["#1d1a2b",.86]].forEach(([c,b],i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,h);const ph=R()*6;for(let x=0;x<=w;x+=12)ctx.lineTo(x,h*b+Math.sin(x/140+ph+i)*h*.03+Math.sin(x/47+i*2)*h*.012);ctx.lineTo(w,h);ctx.closePath();ctx.fill()})},
street(ctx,w,h,R){
  ctx.fillStyle="#08070d";ctx.fillRect(0,0,w,h);const vx=w*(.42+R()*.16),vy=h*.46;
  for(let i=-8;i<=8;i++){ctx.strokeStyle=`rgba(120,100,170,${.1+.05*(i%2)})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(vx,vy);ctx.lineTo(vx+i*w*.18,h);ctx.stroke()}
  const cols=[["255,60,150"],["40,220,255"],["255,170,60"],["150,90,255"]];
  for(let i=0;i<9;i++){const c=cols[i%4][0],side=i%2?1:-1,x=vx+side*(w*(.12+R()*.34)),y=vy-h*(.05+R()*.28),bw=18+R()*30,bh=h*(.08+R()*.25);glow(ctx,x,y+bh/2,Math.max(bh,120)*1.2,c,.35);ctx.fillStyle=`rgba(${c},.9)`;ctx.fillRect(x,y,bw,bh)}
  const g=ctx.createLinearGradient(0,h*.6,0,h);g.addColorStop(0,"rgba(255,70,160,0)");g.addColorStop(1,"rgba(60,200,255,.25)");ctx.fillStyle=g;ctx.fillRect(0,h*.6,w,h*.4);grain(ctx,w,h,R,700,"255,255,255",.1)},
frame(ctx,w,h,R){
  ctx.fillStyle="#0a0a0c";ctx.fillRect(0,0,w,h);const aw=w*.62,ax=(w-aw)/2,ay=h*.16,ah=h*.62;
  ctx.save();archPath(ctx,ax,ay,aw,ah);ctx.clip();let g=ctx.createLinearGradient(0,ay,0,ay+ah);g.addColorStop(0,"#5d7fb0");g.addColorStop(.6,"#f1c79a");g.addColorStop(1,"#f6dcb8");ctx.fillStyle=g;ctx.fillRect(ax,ay,aw,ah);
  [["#6d7f68",.62],["#41543f",.72],["#233224",.82]].forEach(([c,b],i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(ax,ay+ah);for(let x=0;x<=aw;x+=10)ctx.lineTo(ax+x,ay+ah*b+Math.sin(x/90+i*1.7+R()*.2)*ah*.04);ctx.lineTo(ax+aw,ay+ah);ctx.closePath();ctx.fill()});ctx.restore();
  ctx.strokeStyle="#2a2623";ctx.lineWidth=16;archPath(ctx,ax,ay,aw,ah);ctx.stroke()}
};
const DARK=new Set(["night","city","sky","street","frame"]);

/* ── 슬라이드 한 장 그리기 ── */
function paint(cv,sl,opt){
  opt=opt||{};const f=FM[opt.fmt||S.fmt]||FM["45"],w=f.w,h=f.h,b=B(),ace=S.brand==="ace";
  cv.width=w;cv.height=h;const ctx=cv.getContext("2d");
  const photo=IMG.get(sl),sc=b.scenes[sl.scene]||b.scenes[0],R=rng(sl.headline+sl.kicker+sc[0]);
  const film=!ace;                              // 하루: 검정 필름 프레임
  const M=film?64:0;
  ctx.fillStyle=b.pal.bg;ctx.fillRect(0,0,w,h);
  ctx.save();if(film){ctx.beginPath();ctx.rect(M,M,w-2*M,h-2*M);ctx.clip();ctx.translate(M,M)}
  const iw=film?w-2*M:w,ih=film?h-2*M:h;
  let dark;
  if(photo){cover(ctx,photo,iw,ih);dark=true;
    const g=ctx.createLinearGradient(0,0,0,ih);g.addColorStop(0,ace?"rgba(44,30,20,.62)":"rgba(0,0,0,.55)");g.addColorStop(.5,ace?"rgba(44,30,20,.12)":"rgba(0,0,0,.35)");g.addColorStop(1,"rgba(0,0,0,.35)");ctx.fillStyle=g;ctx.fillRect(0,0,iw,ih)}
  else{(SCENE[sc[0]]||SCENE.room)(ctx,iw,ih,R);dark=DARK.has(sc[0]);
    const g=ctx.createLinearGradient(0,0,0,ih);g.addColorStop(0,dark?"rgba(0,0,0,.28)":"rgba(255,248,236,.28)");g.addColorStop(.6,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,iw,ih)}
  ctx.restore();
  const ink=dark?(ace?"#f3e9da":b.pal.ink):b.pal.ink,sub=dark?"rgba(243,233,218,.82)":"rgba(46,33,24,.78)",acc=dark?"#e6c98f":b.pal.acc;
  const pad=film?M+36:84,W=w-pad*2;let over=false;
  const setLS=px=>{try{ctx.letterSpacing=px+"px"}catch{}};
  ctx.textBaseline="alphabetic";ctx.textAlign=sl.layout==="center"||sl.role==="cover"?"center":"left";
  const X=ctx.textAlign==="center"?w/2:pad;
  const serif=s=>`700 ${s}px ${SR}`,sans=(s,wt=500)=>`${wt} ${s}px ${SF}`;
  const fy=h-(film?M+44:64);
  /* 푸터(매장명·계정): 시리즈 전체 같은 자리 */
  ctx.save();ctx.textAlign="center";ctx.fillStyle=(!photo&&/^(detail|store)$/.test(sc[0]))?"rgba(243,233,218,.85)":sub;ctx.font=sans(30,700);setLS(3);ctx.fillText(b.footer,w/2,fy);ctx.restore();setLS(0);
  const cov=sl.role==="cover";
  const kick=(y)=>{ctx.font=sans(cov?36:28,700);ctx.fillStyle=acc;setLS(cov?6:5);ctx.fillText(sl.kicker.toUpperCase(),X,y);setLS(0)};
  const block=(y0,anchor)=>{
    /* 제목 → 본문 높이를 먼저 재서 위/가운데/아래로 놓아요 (표지는 제목 → 카테고리 → 한 줄 프레이즈) */
    const hp=cov?118:84,hf=fit(ctx,sl.headline,serif,W,cov?1:2,hp,40);
    const bp=cov?52:36,bf=sl.layout==="list"||sl.layout==="cta"?null:fit(ctx,sl.body,s=>sans(s,500),W,cov?1:7,bp,24);
    over=over||hf.over||(bf&&bf.over);
    const lh=hf.px*1.2,blh=bf?bf.px*1.55:0;
    let rows=[];if(sl.layout==="list")rows=String(sl.body||"").split("\n").map(s=>s.trim()).filter(Boolean).slice(0,6);
    const listH=rows.length?rows.length*76+40:0,ctaH=sl.layout==="cta"?230:0,kH=sl.kicker?(cov?90:56):0;
    const total=kH+hf.px*.9+(hf.lines.length-1)*lh+(bf?hf.px*.3+bf.px*1.2+(bf.lines.length-1)*blh:0)+listH+ctaH;
    let y=anchor==="top"?y0:anchor==="bottom"?fy-100-total:(h-total)/2;
    if(sl.kicker&&!cov){kick(y+26);y+=kH}
    y+=hf.px*.9;ctx.font=serif(hf.px);ctx.fillStyle=ink;hf.lines.forEach((ln,i)=>{ctx.fillText(ln,X,y+i*lh)});y+=(hf.lines.length-1)*lh;
    if(sl.kicker&&cov){y+=62;kick(y);y+=kH-62}
    if(bf){y+=hf.px*.3+bf.px*1.2;ctx.font=sans(bf.px);ctx.fillStyle=sub;bf.lines.forEach((ln,i)=>ctx.fillText(ln,X,y+i*blh));y+=(bf.lines.length-1)*blh}
    if(sl.layout==="list"){y+=hf.px*.3+72;ctx.font=sans(34,500);rows.forEach((r,i)=>{ctx.fillStyle=sub;ctx.strokeStyle=dark?"rgba(255,255,255,.28)":"rgba(46,33,24,.25)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(pad,y+i*76-46);ctx.lineTo(w-pad,y+i*76-46);ctx.stroke();ctx.fillText(r,pad,y+i*76)});if(rows.length>=6)over=over||false}
    if(sl.layout==="cta"){y+=hf.px*.3+40;ctx.strokeStyle=dark?"rgba(255,255,255,.35)":"rgba(46,33,24,.3)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-pad,y);ctx.stroke();
      const parts=String(sl.body||"").split(/\s·\s|\n/).map(s=>s.trim()).filter(Boolean).slice(0,2),cw=(W-40)/2;ctx.textAlign="left";
      parts.forEach((p,i)=>{const ff=fit(ctx,p,s=>sans(s,500),cw,5,30,22);ctx.font=sans(ff.px);ctx.fillStyle=sub;over=over||ff.over;ff.lines.forEach((ln,j)=>ctx.fillText(ln,pad+i*(cw+40),y+48+j*ff.px*1.5))});
      if(parts.length>1){ctx.beginPath();ctx.moveTo(pad+cw+20,y+16);ctx.lineTo(pad+cw+20,y+170);ctx.stroke()}}
  };
  const anchor=sl.layout==="center"?"center":sl.layout==="bottom"?"bottom":"top";
  block(film?M+90:Math.round(h*.1),anchor);
  return{over};
}

/* ── AI 호출 ── */
async function ai(system,user,max){
  if(!CFG.aiKey){if(!isAdmin()){alert("이 기기에는 AI 키가 없어요. 관리자에게 문의해 주세요");return null}alert("설정에서 AI 키를 먼저 입력해 주세요. 키 없이도 직접 글을 쓰면 이미지는 만들 수 있어요");return null}
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),120000);
  try{
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal:ctl.signal,headers:aiHeaders(),body:JSON.stringify({model:DRAFT_MODEL,max_tokens:max||4096,system,messages:[{role:"user",content:user}]})});
    const j=await r.json();if(!r.ok)throw new Error(j.error&&j.error.message||r.status);
    const t=(j.content||[]).map(x=>x.text||"").join("");if(!t.trim())throw new Error("빈 응답이 왔어요");return t;
  }catch(e){alert("AI 호출에 실패했어요: "+(e.name==="AbortError"?"시간이 너무 오래 걸렸어요":(e.message||"알 수 없는 오류"))+"\n(키가 올바른지, 사용 한도가 남았는지 확인해 주세요)");return null}
  finally{clearTimeout(to)}
}
const jparse=t=>{const a=t.indexOf("{"),z=t.lastIndexOf("}");if(a<0||z<a)throw new Error("AI 답변을 읽지 못했어요");return JSON.parse(t.slice(a,z+1))};
const briefText=()=>CRIT.map(([k,n])=>S.brief[k]?`- ${n}: ${S.brief[k]}`:"").filter(Boolean).join("\n");
function sysDesign(){const b=B();return `너는 ${b.name}, "${b.label}"의 전담 UX/UI 디자이너 겸 카피라이터다. 카드뉴스의 카피와 레이아웃을 한 번에 설계한다.
[브랜드 기준]
${b.rules}
[금지] ${b.bans.join(" / ")}
[이미지 제작 원칙] 주제·핵심 대상·구도·스타일·색상/조명·배경·비율·텍스트·제약·사용 맥락을 정리해 반영한다. 정보가 충분하면 질문하지 말고 합리적인 기본값을 쓴다. 이미지 안의 글자는 짧고 정확해야 한다.
[사실 규칙] 확인되지 않은 가격·혜택·모델명·수치·장소 정보는 만들지 말고 [입력]으로 비운다. 출처가 있는 일반 상식만 쓴다.
[레이아웃] layout은 top(상단 타이포) / center(가운데) / bottom(하단) / list(본문을 줄바꿈 목록으로) / cta(본문을 " · "로 나눈 2열) 중 하나. scene은 0~3 (${b.scenes.map((s,i)=>i+"="+s[1]).join(", ")}). role은 cover / body / cta.
[출력] 설명 없이 JSON 한 덩어리만:
{"title":"프로젝트 제목","concept":"한 줄 컨셉","slides":[{"role":"cover","kicker":"영문 라벨","headline":"제목","body":"본문 또는 한 줄 프레이즈","layout":"top","scene":0,"note":"사진 촬영·선택 방향 한 줄"}],"caption":"인스타 캡션(줄바꿈 포함)","hashtags":["#태그"]}`}
async function stDesign(){
  const p=S.prompt.trim();if(!p){alert("만들고 싶은 내용을 먼저 적어 주세요");return}
  S.busy="design";render();
  const t=await ai(sysDesign(),`내용:\n${p}\n\n장 수: ${S.count}장 (첫 장 cover${S.count>1?", 마지막 장 cta":""})\n규격: ${FM[S.fmt].n}\n${briefText()?"요구사항 정리:\n"+briefText():""}`,4096);
  S.busy="";
  if(t){try{const j=jparse(t);S.title=j.title||p.slice(0,30);S.concept=j.concept||"";S.slides=(j.slides||[]).slice(0,10).map((s,i)=>({...sl0(s.role),role:["cover","body","cta"].includes(s.role)?s.role:"body",kicker:String(s.kicker||""),headline:String(s.headline||""),body:String(s.body||""),layout:["top","center","bottom","list","cta"].includes(s.layout)?s.layout:"top",scene:Math.max(0,Math.min(3,+s.scene||0)),note:String(s.note||"")}));
    S.caption=String(j.caption||"");S.tags=(j.hashtags||[]).join(" ");S.i=0;S.chk=[];if(!S.slides.length)throw new Error("슬라이드가 비어 있어요")}catch(e){alert("AI 답변을 읽지 못했어요: "+e.message+"\n한 번 더 눌러 주세요")}}
  render();
}
async function stRevise(){
  const el=$("#stRev"),ins=el&&el.value.trim(),sl=S.slides[S.i];if(!ins||!sl)return;
  S.busy="rev";render();
  const t=await ai(sysDesign().split("[출력]")[0]+`[출력] 설명 없이 JSON 한 덩어리만: {"kicker":"","headline":"","body":"","layout":"top","scene":0,"note":""}`,`현재 장: ${JSON.stringify(sl)}\n수정 요청: ${ins}\n요청한 부분만 바꾸고 나머지는 그대로 유지해 전체 장 JSON을 돌려줘.`,1200);
  S.busy="";
  if(t){try{const j=jparse(t);["kicker","headline","body","note"].forEach(k=>{if(typeof j[k]==="string")sl[k]=j[k]});if(["top","center","bottom","list","cta"].includes(j.layout))sl.layout=j.layout;if(j.scene>=0&&j.scene<=3)sl.scene=+j.scene}catch(e){alert("수정 결과를 읽지 못했어요: "+e.message)}}
  render();
}
async function stPrompt(){
  const sl=S.slides[S.i],b=B();if(!sl)return;S.busy="prm";render();
  const t=await ai(`너는 이미지 생성 AI(ChatGPT·Midjourney 등)에 넣을 지시문을 정리하는 사람이다. 중요한 대상과 장면을 먼저 쓰고, 이어서 구도·스타일·조명·색상·비율·세부 조건을 자연어 한국어 문단 하나로 정리한다. 마지막에 "넣지 않을 것"을 한 문장으로 쓴다. 이미지 안에 글자는 넣지 않는다(글자는 따로 얹는다). 설명 없이 지시문만 쓴다.${S.brand==="ace"?" 침대·매트리스 제품 형상은 그리지 않는다(실제 모델 사진을 따로 합성). 방 분위기·벽·빛·소품만 묘사한다.":""}`,
    `브랜드 톤: ${b.style}\n색상·조명: ${b.color}\n비율: ${FM[S.fmt].n} (${FM[S.fmt].w}×${FM[S.fmt].h})\n이 장의 장면 방향: ${sl.note||b.scenes[sl.scene][1]}\n이 장의 제목(참고, 이미지에 넣지 않음): ${sl.headline}\n${briefText()}\n금지: ${b.bans.join(", ")}`,900);
  S.busy="";if(t)S.promptOut=t.trim();render();
}

/* ── 저장·내보내기 ── */
function blobOf(sl,fmt){return new Promise(res=>{const c=document.createElement("canvas");paint(c,sl,{fmt});c.toBlob(res,"image/png")})}
function dl(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
const fname=(i,fmt)=>`${(S.title||"cardnews").replace(/[\\/:*?"<>|\s]+/g,"_").slice(0,24)}_${String(i+1).padStart(2,"0")}_${fmt||S.fmt}.png`;
async function stReady(){try{brandFont();await Promise.all([document.fonts.load(`700 40px ${SR}`,"가나다ABC"),document.fonts.load(`500 30px ${SF}`,"가나다ABC")])}catch{}}
async function stPng(all,fmt){
  fmt=fmt||S.fmt;await stReady();const list=all?S.slides.map((s,i)=>i):[S.i];
  for(const i of list){dl(await blobOf(S.slides[i],fmt),fname(i,fmt));if(list.length>1)await new Promise(r=>setTimeout(r,450))}
  toast(list.length>1?`${list.length}장을 내려받았어요`:"PNG를 내려받았어요");
}
function stMd(){
  const b=B();
  return `## 이미지 스튜디오 · ${b.name} · ${b.label}\n\n- 컨셉: ${S.concept||"-"}\n- 규격: ${FM[S.fmt].n}\n\n`+S.slides.map((s,i)=>`### ${i+1}번 장 (${s.role} · ${s.layout})\n\n- 라벨: ${s.kicker||"-"}\n- 제목: ${s.headline}\n- 본문: ${(s.body||"-").replace(/\n/g,"\n  ")}\n- 사진·장면 방향: ${s.note||b.scenes[s.scene][1]}\n`).join("\n")+`\n## 캡션\n\n${S.caption||"-"}\n\n## 해시태그\n\n${S.tags||"-"}\n`;
}
function stSave(){
  if(!S.slides.length)return;
  const rec={title:S.title||S.slides[0].headline||"이미지 스튜디오",ch:B().ch,memo:`${B().name} · 카드뉴스 ${S.slides.length}장 (이미지 스튜디오)`,body:stMd(),studio:{brand:S.brand,fmt:S.fmt,prompt:S.prompt,title:S.title,concept:S.concept,slides:S.slides,caption:S.caption,tags:S.tags,brief:S.brief,chk:S.chk}};
  const ex=S.cid&&D.contents.find(c=>c.id===S.cid);
  if(ex){Object.assign(ex,rec);ex.u=Date.now()}else{S.cid=uid();D.contents.unshift({id:S.cid,stage:"make",due:"",by:curName(),report:"",brand:"",...rec})}
  save();toast("컨텐츠에 저장했어요 (사진은 저장되지 않아요. 다시 열면 사진만 다시 올려 주세요)");render();
}
function stOpen(id){const c=D.contents.find(x=>x.id===id);if(!c||!c.studio)return;const s=c.studio;S={...blank(),brand:s.brand,fmt:s.fmt,prompt:s.prompt||"",title:s.title||c.title,concept:s.concept||"",slides:JSON.parse(JSON.stringify(s.slides||[])),caption:s.caption||"",tags:s.tags||"",brief:s.brief||{},chk:s.chk||[],cid:id,count:(s.slides||[]).length||5};go("studio")}

/* ── 점검 (기계가 확인할 수 있는 것만) ── */
function stCheck(sl,over){
  const out=[],ace=S.brand==="ace",hl=sl.headline||"";
  if(!hl.trim())out.push(["warn","제목이 비어 있어요"]);
  if(over)out.push(["warn","글자가 칸을 넘쳐 최소 크기로 줄었어요. 글을 줄여 주세요"]);
  if(ace&&sl.role!=="cover"&&/[가-힣]/.test(hl)){const n=hl.replace(/\s/g,"").length;if(hl.replace(/[^가-힣]/g,"").length>18)out.push(["warn",`한글 제목이 ${n}자예요 (권장 12~18자·2줄 이내)`])}
  if(/\[입력\]/.test(sl.headline+sl.body+S.caption))out.push(["warn","[입력] 칸이 남아 있어요. 확정 전에는 게시하지 마세요"]);
  if(/JEONGLIM/i.test(sl.headline+sl.body+sl.kicker))out.push(["bad","JEONGLIM 워드마크는 쓰지 않아요"]);
  if(ace&&sl.role==="cover"&&/(\d+\s?%|할인|증정|무료|원\b|만원)/.test(sl.headline+sl.body))out.push(["warn","표지에는 혜택·가격 문구를 넣지 않아요 (본문·캡션·다음 장에서)"]);
  if(ace&&!IMG.get(sl))out.push(["info","실제 에이스 모델 사진이 필요해요. 지금은 침대 없는 자동 배경이에요 (모델명·사용 허가 확인 후 사진 업로드)"]);
  if(!ace&&!IMG.get(sl))out.push(["info","내가 찍은 사진을 올리면 풀블리드 배경으로 바뀌어요"]);
  if(!out.some(x=>x[0]!=="info"))out.unshift(["ok","자동 점검 통과"]);
  return out;
}

/* ── 화면 ── */
let CSS=0;
function css(){if(CSS)return;CSS=1;const s=document.createElement("style");s.textContent=`
.stx .tabs{margin:8px 0}.stx textarea,.stx input,.stx select{width:100%;box-sizing:border-box;font:inherit}
.stx .thumbs{display:flex;gap:8px;overflow-x:auto;padding:4px 0 10px}.stx .thumbs canvas{width:72px;height:auto;border-radius:8px;border:2px solid transparent;flex:0 0 auto;cursor:pointer;background:#ddd}
.stx .thumbs canvas.on{border-color:var(--accent)}.stx .pv{display:block;width:100%;max-width:420px;height:auto;margin:0 auto;border-radius:12px;box-shadow:var(--shadow);background:#ddd}
.stx .ed{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}@media(min-width:900px){.stx .ed{grid-template-columns:minmax(0,420px) minmax(0,1fr)}}
.stx .ck{display:flex;gap:8px;align-items:flex-start;font-size:14px;margin:4px 0}.stx .ck input{width:auto;margin-top:3px}
.stx .fl{font-size:12px;color:var(--mut);margin:8px 0 2px;display:block}.stx .ok{color:#1f9d55}.stx .warn{color:#c27803}.stx .bad{color:#d92d20}.stx .info{color:var(--mut)}
.stx details{border-radius:14px;margin:8px 0;padding:6px 12px;background:var(--fill2)}.stx summary{font-weight:700;cursor:pointer;padding:6px 0}
.stx .flow{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.stx .flow span{font-size:12px;background:var(--fill);border-radius:999px;padding:3px 10px}`;document.head.appendChild(s)}

const o=(v,cur,l)=>`<option value="${v}"${String(v)===String(cur)?" selected":""}>${l}</option>`;
views.studio=()=>{
  css();const b=B(),sl=S.slides[S.i],busy=S.busy;
  const recent=D.contents.filter(c=>c.studio).slice(0,6);
  const brandTabs=`<div class="cstab brandtab">${["ace","trip"].map(k=>`<button class="${S.brand===k?"on":""}" style="--c:var(--accent)" onclick="stBrand('${k}')">${BR[k].name} · ${BR[k].label.split(" ")[0]}</button>`).join("")}</div>`;
  const head=`<button class="btn ghost" style="padding:8px 12px" onclick="go('contents')">← 컨텐츠</button>
  <h1 style="margin-top:12px">🎨 이미지 스튜디오</h1><div class="sub">글을 넣으면 카드뉴스 카피·배치를 짜고, 글자가 정확한 PNG로 내려받아요</div>
  <div class="m sub" style="font-size:13px">사진처럼 보이는 AI 그림은 만들지 않아요. 배경은 <b>내 사진</b> 또는 브랜드 톤 <b>자동 배경</b>(침대 없음), 글자는 앱이 직접 그려서 오타가 없어요.</div>${brandTabs}`;
  const make=`<div class="form"><label class="fl" style="margin:0">만들고 싶은 내용 (글·주제·블로그 본문 아무거나)</label>
  <textarea id="stPrompt" rows="5" placeholder="${esc(b.ex[0])}" oninput="S_.prompt=this.value">${esc(S.prompt)}</textarea>
  <div class="row" style="gap:6px;flex-wrap:wrap">${b.ex.slice(0,4).map((e,i)=>`<button class="pill" style="background:var(--mut)" onclick="stEx(${i})">${esc(e.length>16?e.slice(0,16)+"…":e)}</button>`).join("")}</div>
  <div class="filters"><select onchange="S_.count=+this.value">${[1,3,4,5,6,8].map(n=>o(n,S.count,n+"장")).join("")}</select><select onchange="stFmt(this.value)">${Object.entries(FM).map(([k,f])=>o(k,S.fmt,f.n+" "+f.w+"×"+f.h)).join("")}</select></div>
  <details><summary>📝 요구사항 정리 (선택 · 이미지 생성 기준 10항목)</summary><div class="m sub" style="font-size:12px">비워도 돼요. 적으면 AI가 반영하고, 아래 '외부 이미지 AI용 지시문'에도 들어가요.</div>
  ${CRIT.map(([k,n,ph])=>`<label class="fl">${n}</label><input value="${esc(S.brief[k]||"")}" placeholder="${esc(ph)}" oninput="S_.brief['${k}']=this.value">`).join("")}</details>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn grow" ${busy?"disabled":""} onclick="stDesign()">${busy==="design"?"✍️ 짜는 중… (1분 정도)":"✨ AI로 카피·배치 짜기"}</button><button class="btn ghost" onclick="stBlank()">빈 카드로 직접 쓰기</button></div></div>
  ${recent.length?`<div class="m sub">최근 작업</div><div class="row" style="gap:6px;flex-wrap:wrap">${recent.map(c=>`<button class="pill" style="background:var(--accent)" onclick="stOpen('${c.id}')">${esc((c.title||"").slice(0,18))}</button>`).join("")}</div>`:""}`;
  if(!sl)return `<div class="stx">${head}${make}${guide()}</div>`;
  const over=!!stPaintOver;
  const chk=stCheck(sl,over);
  const ed=`<div class="ed"><div><canvas id="stPv" class="pv"></canvas><div class="m sub" style="text-align:center;margin-top:6px">${S.i+1} / ${S.slides.length}장 · ${FM[S.fmt].n}</div></div>
  <div class="form" style="margin:0"><label class="fl" style="margin:0">라벨 (영문 3단어 이내)</label><input value="${esc(sl.kicker)}" oninput="stUp('kicker',this.value)" placeholder="${esc(b.series[S.i%4])}">
  <label class="fl">제목${S.brand==="ace"?" (한글 12~18자·2줄 이내)":""}</label><input value="${esc(sl.headline)}" oninput="stUp('headline',this.value)">
  <label class="fl">본문 (장당 팁 1개 · list/cta는 줄바꿈 또는 ' · '로 나눠요)</label><textarea rows="4" oninput="stUp('body',this.value)">${esc(sl.body)}</textarea>
  <div class="filters"><select onchange="stUp('layout',this.value,1)">${[["top","상단 타이포"],["center","가운데"],["bottom","하단 문구"],["list","목록"],["cta","2열 안내"]].map(([v,l])=>o(v,sl.layout,l)).join("")}</select><select onchange="stUp('role',this.value,1)">${[["cover","표지"],["body","본문"],["cta","마무리"]].map(([v,l])=>o(v,sl.role,l)).join("")}</select></div>
  <label class="fl">배경 장면</label><select onchange="stUp('scene',+this.value,1)">${b.scenes.map((s,i)=>o(i,sl.scene,s[1])).join("")}</select>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><label class="btn ghost" style="cursor:pointer;display:inline-block">📷 내 사진 올리기<input type="file" accept="image/*" hidden onchange="stPhoto(this,0)"></label><label class="btn ghost" style="cursor:pointer;display:inline-block">📷 모든 장에 적용<input type="file" accept="image/*" hidden onchange="stPhoto(this,1)"></label>${IMG.get(sl)?`<button class="btn ghost" onclick="stPhotoOff()">사진 빼기</button>`:""}</div>
  ${sl.note?`<div class="m sub" style="font-size:12px">📸 ${esc(sl.note)}</div>`:""}</div></div>`;
  const ck=`<div class="card"><h3>✅ 결과 확인</h3><div class="body">${chk.map(([k,t])=>`<div class="ck ${k}">${k==="ok"?"✔":k==="info"?"ℹ️":"⚠"} <span>${esc(t)}</span></div>`).join("")}<div class="m sub" style="margin-top:8px">직접 눈으로 확인할 것</div>${CHK.map((t,i)=>`<label class="ck"><input type="checkbox" ${S.chk.includes(i)?"checked":""} onchange="stChk(${i},this.checked)"><span>${esc(t)}</span></label>`).join("")}</div></div>`;
  const rev=`<div class="form"><label class="fl" style="margin:0">🔁 이 장만 고치기 — 바꿀 부분을 구체적으로</label><div class="row" style="gap:6px"><input id="stRev" class="grow" placeholder="예: 제목을 더 짧게, 본문은 그대로 / 밤 장면으로" onkeydown="if(event.key==='Enter')stRevise()"><button class="btn" ${busy?"disabled":""} onclick="stRevise()">${busy==="rev"?"…":"고치기"}</button></div></div>`;
  const out=`<div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0"><button class="btn" onclick="stPng(0)">⬇️ 이 장 PNG</button><button class="btn" onclick="stPng(1)">⬇️ 전체 PNG</button><button class="btn ghost" onclick="stPng(1,'11')">네이버용 1:1 전체</button><button class="btn ghost" onclick="stPromptGo()">${busy==="prm"?"정리 중…":"📋 외부 이미지 AI용 지시문"}</button><button class="btn" style="background:var(--done)" onclick="stSave()">💾 컨텐츠에 저장${S.cid?" (덮어쓰기)":""}</button></div>
  ${S.promptOut?`<div class="form"><label class="fl" style="margin:0">지시문 (ChatGPT·Midjourney 등에 붙여넣어 배경 사진을 만들고, 그 사진을 위에서 올려 쓰세요)</label><textarea rows="7" id="stPo" onclick="this.select()">${esc(S.promptOut)}</textarea><button class="btn ghost" onclick="stCopy('stPo')">복사</button>${S.brand==="ace"?`<div class="m sub" style="font-size:12px">에이스침대는 AI로 만든 침대 이미지를 쓰지 않아요. 방 분위기 배경만 만들고 실제 모델 사진을 합성하세요.</div>`:""}</div>`:""}
  <div class="form"><label class="fl" style="margin:0">캡션</label><textarea id="stCap" rows="6" oninput="S_.caption=this.value">${esc(S.caption)}</textarea><label class="fl">해시태그</label><input id="stTag" value="${esc(S.tags)}" oninput="S_.tags=this.value"><div class="row" style="gap:6px"><button class="btn ghost" onclick="stCopy('stCap')">캡션 복사</button><button class="btn ghost" onclick="stCopy('stTag')">해시태그 복사</button></div></div>`;
  const strip=`<div class="thumbs">${S.slides.map((s,i)=>`<canvas data-i="${i}" class="${i===S.i?"on":""}" onclick="stGo(${i})"></canvas>`).join("")}</div>
  <div class="row" style="gap:6px;flex-wrap:wrap"><button class="pill" style="background:var(--accent)" onclick="stAdd()">＋ 장 추가</button><button class="pill" style="background:var(--mut)" onclick="stMove(-1)">◀ 앞으로</button><button class="pill" style="background:var(--mut)" onclick="stMove(1)">뒤로 ▶</button><button class="pill" style="background:#d92d20" onclick="stDel()">🗑 이 장 지우기</button><button class="pill" style="background:var(--mut)" onclick="stReset()">새로 시작</button></div>`;
  return `<div class="stx">${head}<div class="m"><b>${esc(S.title||"제목 없음")}</b>${S.concept?` · <span class="sub">${esc(S.concept)}</span>`:""}</div>${strip}${ed}${rev}${ck}${out}<details><summary>✍️ 처음 입력·요구사항 다시 쓰기</summary>${make}</details>${guide()}</div>`;
};
const guide=()=>`<details><summary>📖 이미지 제작 기준 (스튜디오가 따르는 순서)</summary><div class="flow">${FLOW.map((f,i)=>`<span>${i+1}. ${f}</span>`).join("")}</div>
<div class="m sub" style="font-size:13px;line-height:1.6">· 결과 형식이 모호하면 이미지인지 편집 가능한 자료인지 먼저 정해요 (여기서는 카드뉴스 PNG).<br>· 중요한 대상·장면을 먼저, 이어서 구도·스타일·조명·색상·비율·제외 조건을 정리해요.<br>· 같은 지시도 결과가 달라질 수 있어요. 작은 글자·로고·세밀한 구조는 꼭 눈으로 확인해요.<br>· 상업·인쇄 용도는 해상도·색·글자·상표·사진 권리를 따로 검수해요.<br>· 브랜드 금지 목록: ${esc(B().bans.join(" · "))}</div></details>`;

let stPaintOver=false;
function stAfter(){
  const sl=S.slides[S.i];if(!sl)return;
  stReady().then(()=>{stPaintAll()});
}
function stPaintAll(){
  const pv=$("#stPv");if(pv){const r=paint(pv,S.slides[S.i]);stPaintOver=r.over}
  document.querySelectorAll(".thumbs canvas").forEach(c=>{const i=+c.dataset.i,s=S.slides[i];if(!s)return;const t=document.createElement("canvas");paint(t,s);c.width=144;c.height=Math.round(144*t.height/t.width);c.getContext("2d").drawImage(t,0,0,c.width,c.height)});
}
let tm=0;
const AFTER_KEYS={};
/* 전역 핸들러 */
Object.assign(window,{
  S_:new Proxy({},{get:(_,k)=>S[k],set:(_,k,v)=>{S[k]=v;return true}}),
  stDesign,stRevise,stPng,stSave,stOpen,
  stBrand(k){if(S.brand===k)return;if(S.slides.length&&!confirm("브랜드를 바꾸면 배경 장면 이름과 말투 기준이 달라져요. 지금 카드는 그대로 두고 디자인만 바뀌어요. 바꿀까요?"))return;S.brand=k;render()},
  stFmt(v){S.fmt=v;if(S.slides.length)render()},
  stEx(i){S.prompt=B().ex[i];render()},
  stBlank(){S.slides=[{...sl0("cover"),kicker:B().series[0],headline:"제목을 쓰세요",body:"한 줄 프레이즈"},{...sl0("body"),kicker:B().series[1],headline:"",body:""}];S.i=0;S.title=S.title||"새 카드뉴스";render()},
  stGo(i){S.i=i;render()},
  stUp(k,v,redraw){const sl=S.slides[S.i];if(!sl)return;sl[k]=v;if(k==="role"&&v==="cover"&&sl.layout==="cta")sl.layout="top";clearTimeout(tm);tm=setTimeout(()=>{stPaintAll();const w=document.querySelectorAll(".stx .ck.warn,.stx .ck.ok,.stx .ck.bad");if(redraw){const y=scrollY;render();scrollTo(0,y)}},redraw?0:140)},
  stChk(i,on){S.chk=on?[...new Set([...S.chk,i])]:S.chk.filter(x=>x!==i)},
  stAdd(){const b=B();S.slides.splice(S.i+1,0,{...sl0("body"),kicker:b.series[(S.i+1)%4],scene:(S.i+1)%4});S.i++;render()},
  stDel(){if(S.slides.length<2){alert("마지막 한 장은 지울 수 없어요");return}if(!confirm("이 장을 지울까요?"))return;S.slides.splice(S.i,1);S.i=Math.min(S.i,S.slides.length-1);render()},
  stMove(d){const j=S.i+d;if(j<0||j>=S.slides.length)return;[S.slides[S.i],S.slides[j]]=[S.slides[j],S.slides[S.i]];S.i=j;render()},
  stReset(){if(S.slides.length&&!confirm("지금 작업을 닫고 새로 시작할까요? (저장하지 않은 내용은 사라져요)"))return;const{brand,fmt}=S;S=blank();S.brand=brand;S.fmt=fmt;render()},
  stPromptGo:stPrompt,
  stCopy(id){const e=document.getElementById(id);if(!e)return;e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast("복사했어요"),()=>{document.execCommand("copy");toast("복사했어요")})}catch{document.execCommand("copy");toast("복사했어요")}},
  stPhoto(inp,all){const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
    const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const m=1800,r=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*r;c.height=im.height*r;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      const t=new Image();t.onload=()=>{(all?S.slides:[S.slides[S.i]]).forEach(s=>IMG.set(s,t));render()};t.src=c.toDataURL("image/jpeg",.88)};im.onerror=()=>{URL.revokeObjectURL(u);alert("사진을 읽지 못했어요")};im.src=u},
  stPhotoOff(){IMG.delete(S.slides[S.i]);render()}
});

/* 등록 — index.html 이 모두 올라온 뒤에 실행돼요 */
if(!PAGES.some(p=>p[0]==="studio"))PAGES.push(["studio","🎨","이미지 스튜디오",1]);
const n6=NAV6.find(x=>x.k==="doc");if(n6&&!n6.ks.includes("studio"))n6.ks.push("studio");
const _render=window.render;
window.render=function(k){_render.call(this,k);if(page==="studio")stAfter()};
})();
