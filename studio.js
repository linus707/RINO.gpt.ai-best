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
const blank=()=>({brand:"ace",design:"B",dzSet:0,fmt:"45",prompt:"",count:5,title:"",concept:"",slides:[],caption:"",tags:"",brief:{},chk:[],i:0,cid:"",busy:"",promptOut:""});
let S=blank();
/* ── 사진 보관 ──
   슬라이드에는 사진 번호(ph)만 적고 사진 자체는 따로 둬요: ① 화면용 PH(메모리) ② 이 기기 IndexedDB ③ 동기화가 켜져 있으면
   작업마다 하나씩 만드는 비공개 gist(studio.pg). 본 동기화 파일에 넣으면 10초마다 사진까지 오가서 느려지므로 나눴어요 */
const PH=new Map(),PHX=new Map();   // 번호 → 그림, 번호 → "load" | "miss"
const IMG={get:s=>s&&s.ph?PH.get(s.ph):undefined};
const PHD="data:image/jpeg;base64,",phOk=t=>typeof t==="string"&&t.length>40&&t.startsWith(PHD)&&!/[^A-Za-z0-9+/=]/.test(t.slice(PHD.length)),phIds=l=>[...new Set((l||[]).map(s=>s.ph).filter(x=>/^[a-z0-9]{6,20}$/.test(x||"")))];
const phImg=t=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=t});
const phDb=(mode,f)=>new Promise(done=>{const tmr=setTimeout(()=>done(null),4000),ok=v=>{clearTimeout(tmr);done(v)};/* 아이폰에서 가끔 응답이 없어 4초만 기다려요 */try{const r=indexedDB.open("rino-studio",1);r.onupgradeneeded=()=>r.result.createObjectStore("p",{keyPath:"id"});r.onerror=()=>ok(null);
  r.onsuccess=()=>{const db=r.result;try{const t=db.transaction("p",mode),q=f(t.objectStore("p"));t.oncomplete=()=>{db.close();ok(mode==="readonly"?q.result||null:true)};t.onerror=t.onabort=()=>{db.close();ok(null)}}catch{db.close();ok(null)}}}catch{ok(null)}});
const phGet=id=>phDb("readonly",o=>o.get(id)),phPut=r=>phDb("readwrite",o=>o.put(r)),phDel=ids=>ids.length?phDb("readwrite",o=>{ids.forEach(i=>o.delete(i))}):0;
const phNet=()=>!!(CFG.token&&CFG.gistId),phPgOk=g=>/^[0-9a-f]{20,40}$/.test(g||"")&&g!==CFG.gistId,PHN=id=>"ph-"+id+".txt",PHM="rino-studio-photo";
/* 보관함 주소(pg)가 작업에 없거나 틀려도 사진 번호로 찾아요: 다른 기기가 먼저 저장해 주소가 덮였을 때를 위한 것 */
async function phFind(ids){for(let n=1;n<4;n++){const r=await gh("/gists?per_page=100&page="+n,{cache:"no-store"});if(!r.ok)throw new Error(r.status);const l=await r.json(),g=l.find(g=>g.description===PHM&&ids.some(id=>(g.files||{})[PHN(id)]));if(g&&phPgOk(g.id))return g.id;if(l.length<100)break}return""}
let PHWHY="";
async function phLoad(slides,cid,pg,net){
  let want=phIds(slides).filter(id=>!PH.has(id)),got=0;if(!want.length)return 0;if(net)want.forEach(id=>PHX.set(id,"load"));
  const drop=id=>{PHX.delete(id);got++;want=want.filter(x=>x!==id)};
  for(const id of [...want]){const r=await phGet(id),im=r&&phOk(r.data)&&await phImg(r.data);if(im){PH.set(id,im);drop(id)}}
  if(!net||!want.length)return got;
  const pull=async g=>{const r=await gh("/gists/"+g,{cache:"no-store"});if(r.status===404)return;if(!r.ok)throw new Error(r.status);const fs=(await r.json()).files||{};
    for(const id of [...want]){const f=fs[PHN(id)];if(!f)continue;let t=f.content;if(f.truncated){const x=await fetch(f.raw_url);if(!x.ok)throw new Error(x.status);t=await x.text()}const im=phOk(t)&&await phImg(t);if(im){PH.set(id,im);drop(id);phPut({id,cid,data:t,up:g})}}};
  PHWHY="";
  if(!phNet())PHWHY="이 기기는 동기화가 연결되지 않았어요. 설정에서 동기화를 먼저 연결해 주세요";
  else try{if(phPgOk(pg))await pull(pg);if(want.length){const g=await phFind(want);if(g&&g!==pg)await pull(g)}if(want.length)PHWHY="사진이 아직 올라오지 않았어요. 사진을 넣은 기기에서 이 작업을 열고 「배경」 탭의 안내를 확인해 주세요"}
  catch(e){console.warn(e);PHWHY=/^\d+$/.test(e.message)?`GitHub에서 사진을 받지 못했어요 (오류 ${e.message})`:"인터넷 연결을 확인해 주세요"}
  want.forEach(id=>PHX.set(id,"miss"));return got;
}
/* 작업의 사진 불러오기. 다른 기기가 아직 올리는 중일 수 있어 조금 뒤 세 번 더 확인해요 */
let phTry=0;function phOpen(n){clearTimeout(phTry);const l=S.slides,cid=S.cid,c=D.contents.find(x=>x.id===cid);if(!phIds(l).some(x=>!PH.has(x)))return;
  phLoad(l,cid,c&&c.studio&&c.studio.pg,true).then(()=>{if(S.cid!==cid)return;phShow();if(phNet()&&n<3&&phIds(S.slides).some(x=>!PH.has(x)))phTry=setTimeout(()=>{if(page==="studio"&&S.cid===cid)phOpen(n+1)},[6000,20000,60000][n])})}
/* 「배경」 탭 안내: 이 작업의 사진이 어디까지 저장됐는지 */
const PHE=new Map();
function phState(){if(!phIds(S.slides).length)return"";const c=S.cid&&D.contents.find(x=>x.id===S.cid),p=(t,b)=>`<p class="m" role="status" id="stPhS" style="margin:10px 0 0">${t}${b?` <button class="bt g" onclick="stPhUp()">지금 올리기</button>`:""}</p>`;
  const ids=phIds(c&&c.studio&&c.studio.slides);if(!c||phIds(S.slides).some(x=>!ids.includes(x)))return p("위의 저장을 누르면 사진도 함께 저장돼요");
  if(!phNet())return p("사진이 이 기기에만 있어요. 설정에서 동기화를 연결하면 다른 기기에서도 열려요");
  if(phPgOk(c.studio.pg)&&!phWait().includes(S.cid))return p("사진까지 저장됐어요. 다른 기기에서도 열려요");
  return p(PHE.get(S.cid)==="up"?"사진을 올리는 중이에요. 화면을 닫지 마세요":"사진이 아직 이 기기에만 있어요"+(PHE.get(S.cid)?` (${esc(PHE.get(S.cid))})`:""),PHE.get(S.cid)!=="up")}
/* 글자를 치는 중이면 입력이 끊기지 않게 그림만 먼저 바꾸고, 멈춘 뒤에 화면을 새로 그려요(커서 자리는 그대로) */
let phKey=0,phT=0;["input","compositionstart","compositionupdate"].forEach(t=>document.addEventListener(t,()=>{if(page==="studio")phKey=Date.now()},true));
function phShow(){clearTimeout(phT);if(page!=="studio"||BK)return;if(Date.now()-phKey<1500){stPaintAll();phT=setTimeout(phShow,1500);return}
  const a=document.activeElement,id=a&&a.id,at=a&&/^(text|textarea)$/.test(a.type)?[a.selectionStart,a.selectionEnd]:0;redraw();const e=at&&id&&document.getElementById(id);if(e)e.setSelectionRange(...at)}
const phWait=()=>{try{return JSON.parse(localStorage["rino-st-up"]||"[]")}catch{return[]}},phWaitSet=(cid,on)=>{try{const l=phWait().filter(x=>x!==cid);if(on)l.push(cid);localStorage["rino-st-up"]=JSON.stringify(l)}catch{}};
let phQ=Promise.resolve();
const phPush=(cid,gone)=>phQ=phQ.then(()=>{PHE.set(cid,"up");return phUp(cid,gone||[])}).then(r=>{PHE.delete(cid);return r},e=>{console.warn(e);PHE.set(cid,/^\d+$/.test(e.message)?"GitHub 오류 "+e.message:"인터넷 연결 확인");return"fail"});
async function phUp(cid,gone,again){
  const find=()=>D.contents.find(c=>c.id===cid&&c.studio),c=find();if(!c){phWaitSet(cid,false);return"none"}
  if(!phNet())return"local";phWaitSet(cid,true);
  let pg=phPgOk(c.studio.pg)?c.studio.pg:"";const send=async files=>{const r=await gh(pg?"/gists/"+pg:"/gists",{method:pg?"PATCH":"POST",body:JSON.stringify(pg?{files}:{description:PHM,public:false,files:{"info.txt":{content:PHM},...files}})});
    if(pg&&r.status===404)return"lost";if(!r.ok)throw new Error(r.status);
    if(!pg){pg=(await r.json()).id;const n=find();if(n){n.studio={...n.studio,pg};save()}}return"ok"};
  const ids=phIds(c.studio.slides),recs=[];for(const id of ids){const r=await phGet(id);recs.push(r&&phOk(r.data)?r:{id,cid,data:(PH.get(id)||{}).src})}
  if(!pg&&!again&&recs.some(r=>r.up||!phOk(r.data))){pg=await phFind(ids);const n=pg&&find();if(n){n.studio={...n.studio,pg};save()}}
  for(const r of recs){const id=r.id;if(!phOk(r.data)||pg&&r.up===pg)continue;
    if(await send({[PHN(id)]:{content:r.data}})==="lost"){if(again)throw new Error(404);const n=find();if(n){n.studio={...n.studio};delete n.studio.pg}return phUp(cid,[],true)}
    await phPut({...r,up:pg})}
  if(!pg&&ids.length){phWaitSet(cid,false);return"part"}
  if(pg&&gone.length)try{await send(Object.fromEntries(gone.map(id=>[PHN(id),null])))}catch(e){console.warn(e)}
  phWaitSet(cid,false);return"ok";
}
/* 인터넷이 끊겨 못 올린 사진은 스튜디오를 열거나 다시 연결될 때 올려요 */
let phAt=0;function phRetry(force){if(!phNet()||!force&&Date.now()-phAt<60000)return;phAt=Date.now();phWait().forEach(c=>phPush(c))}
window.addEventListener("online",()=>phRetry(true));
const SHT=new Set();async function phShelf(){phRetry();let n=0;for(const c of D.contents.filter(c=>c.studio).slice(0,20)){const s=(c.studio.slides||[])[0];if(!s||!s.ph||SHT.has(s.ph))continue;SHT.add(s.ph);n+=await phLoad([s],c.id,"",false)}if(n&&page==="studio")stPaintAll()}
/* 휴지통에서도 완전히 지워진 작업의 사진 지우기. 되살린 작업이 아닌지, 우리가 만든 사진 보관함이 맞는지 확인한 뒤에만 지워요 */
window.stPhDrop=recs=>setTimeout(async()=>{for(const r of recs){const st=r&&r.studio;if(!st||D.contents.some(c=>c.id===r.id)||D.ledtrash.some(t=>t.rec&&t.rec.id===r.id))continue;await phDel(phIds(st.slides));
  if(SYNC_OK&&phNet()&&phPgOk(st.pg))try{const g=await gh("/gists/"+st.pg);if(g.ok&&(await g.json()).description===PHM)await gh("/gists/"+st.pg,{method:"DELETE"})}catch(e){console.warn(e)}}},4000);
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
/* 사진을 칸에 꽉 채워요. 위치(px·py 0~1)와 확대(pz 1~3)는 장마다 따로 기억해요 */
let PIC=null;
/* 밝기(pb -60~60). 아이폰 사파리는 ctx.filter 가 안 될 수 있어 겹쳐 칠하기로 같은 결과를 내요: 곱하기=어둡게, 닷지=밝게 */
function tone(ctx,w,h,v){v=Math.max(-60,Math.min(60,+v||0));if(!v)return;const k=1+v/100,g=Math.round(255*(k<1?k:1-1/k));ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation=k<1?"multiply":"color-dodge";ctx.fillStyle=`rgb(${g},${g},${g})`;ctx.fillRect(0,0,w,h);ctx.restore()}
function cover(ctx,img,w,h,sl){const f=sl||{},r=Math.max(w/img.width,h/img.height)*(f.pz||1),iw=img.width*r,ih=img.height*r,m=ctx.getTransform();ctx.drawImage(img,(w-iw)*(f.px??.5),(h-ih)*(f.py??.5),iw,ih);tone(ctx,w,h,f.pb);PIC={x:m.e,y:m.f,w,h,iw,ih}}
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

/* ── 잡지 디자인 A~D (기본형은 아래 paint 의 원래 그림) ── */
const DZ=[["A","표지형"],["B","여백형"],["C","반반형"],["D","활자형"],["base","기본형"]];
const DZDEF={ace:"B",trip:"A"};
const MAGC={trip:{bg:"#0c0c0e",ink:"#f4efe6",acc:"#e8b24a",paper:"#ffffff",pink:"#0c0c0e",dbg:"#e8b24a",dink:"#0c0c0e"},ace:{bg:"#ece1d1",ink:"#2e2118",acc:"#8a6f4d",paper:"#fbf8f3",pink:"#2e2118",dbg:"#5a3f2a",dink:"#f3e9da"}};
const dzOf=sl=>sl.dz||S.design||"base";
const mast=k=>String(k||"").replace(/[\s\d]+$/,"").trim().toUpperCase();   // "ROOM 01" → "ROOM"
/* 줄 수는 그대로 두고 폭만 좁혀서 두 줄 길이를 비슷하게 맞춰요 */
function balance(ctx,text,maxW,n){let lo=maxW*.45,hi=maxW;for(let i=0;i<9;i++){const m=(lo+hi)/2;if(wrap(ctx,text,m).length<=n&&!String(text).split(/\s+/).some(t=>ctx.measureText(t).width>m))hi=m;else lo=m}return wrap(ctx,text,hi)}
function magPaint(ctx,w,h,sl,o){
  const{dz,b,bk,photo,R,no}=o,C=MAGC[bk],cov=sl.role==="cover",sq=h<=w,tall=h>1600,T=tall?150:0,Q=tall?170:0,list=sl.layout==="list",cta=sl.layout==="cta";let over=false;
  const setLS=px=>{try{ctx.letterSpacing=px+"px"}catch{}},sf=(s,wt)=>`${wt} ${s}px ${SR}`,ss=(s,wt)=>`${wt} ${s}px ${SF}`;
  ctx.textBaseline="alphabetic";
  const fill=(c,x=0,y=0,ww=w,hh=h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,ww,hh)};
  const pic=(x,y,ww,hh)=>{ctx.save();ctx.beginPath();ctx.rect(x,y,ww,hh);ctx.clip();ctx.translate(x,y);if(photo)cover(ctx,photo,ww,hh,sl);else(SCENE[o.sc]||SCENE.room)(ctx,ww,hh,R);ctx.restore()};
  const foot=(x,y,c,al="left")=>{ctx.textAlign=al;ctx.font=ss(28,700);setLS(1.5);ctx.fillStyle=c;ctx.fillText(b.footer,x,y);setLS(0)};
  const folio=(x,y,c)=>{if(cov||!no)return;ctx.textAlign="right";ctx.font=ss(30,700);ctx.fillStyle=c;ctx.fillText(String(no),x,y)};
  /* 제목 → 본문을 한 칸 안에 넣어요. 넘치면 전체를 조금씩 줄여요 */
  const stack=({x,y,ww,hh,ink,hp,hl=2,wt=700,bp=36,al="left",va="top",rule=0,bl=9})=>{
    const X=al==="center"?x+ww/2:x,parts=list?String(sl.body||"").split("\n").map(s=>s.trim()).filter(Boolean).slice(0,6):cta?String(sl.body||"").split(/\s·\s|\n/).map(s=>s.trim()).filter(Boolean).slice(0,2):null;
    let L;
    for(let k=1;;k-=.05){
      const px=Math.round(hp*k),bx=Math.max(26,Math.round(bp*Math.max(k,.72)));ctx.font=sf(px,wt);setLS(-px*.04);
      let hs=sl.headline.trim()?wrap(ctx,sl.headline,ww):[];const hOk=hs.length<=hl;hs=hOk&&hs.length>1?balance(ctx,sl.headline,ww,hs.length):hs.slice(0,hl);setLS(0);
      ctx.font=ss(bx,500);const two=cta&&ww>=700,cw=two?(ww-48)/2:ww,bs=(parts||[sl.body]).map(t=>String(t||"").trim()?wrap(ctx,t,parts?cw:ww):[]),lh=bx*1.6,n=bs.map(a=>a.length);
      const bh=parts?(two?Math.max(0,...n)*lh+34:n.reduce((s,a)=>s+a*lh+bx*.8,0)):n[0]*lh,gap=hs.length&&bh?px*.24+20+(rule?34:0):0,tot=hs.length*px*1.18+gap+bh,fine=hOk&&tot<=hh&&(parts||n[0]<=bl);
      L={px,bx,hs,bs,lh,two,cw,tot,gap};if(fine||k<=.45){over=over||!fine;break}
    }
    let yy=va==="bottom"?y+hh-L.tot:va==="center"?y+(hh-L.tot)/2:y;ctx.fillStyle=ink;ctx.textAlign=al;ctx.font=sf(L.px,wt);setLS(-L.px*.04);
    L.hs.forEach(t=>{ctx.fillText(t,X-(al==="center"?L.px*.02:0),yy+L.px*.96);yy+=L.px*1.18});setLS(0);
    if(!L.bs.some(a=>a.length))return;yy+=L.gap;if(rule&&L.gap)fill(C.acc,x,yy-36,ww,6);
    const line=(xx,y0,ww2)=>{ctx.save();ctx.globalAlpha=.28;fill(ink,xx,y0,ww2,2);ctx.restore()},put=(a,xx,y0,al2)=>{ctx.font=ss(L.bx,500);ctx.textAlign=al2;ctx.fillStyle=ink;a.forEach((t,i)=>ctx.fillText(t,xx,y0+L.bx*1.2+i*L.lh))};
    if(!parts)put(L.bs[0],X,yy,al);else if(L.two){line(x,yy,ww);L.bs.forEach((a,i)=>put(a,x+i*(L.cw+48),yy+30,"left"))}
    else L.bs.forEach(a=>{line(x,yy,ww);put(a,x,yy+L.bx*.4,"left");yy+=a.length*L.lh+L.bx*.8});
  };
  if(dz==="A"){
    if(cov){pic(0,0,w,h);const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(0,0,0,.4)");g.addColorStop(.32,"rgba(0,0,0,.04)");g.addColorStop(.46,"rgba(0,0,0,.04)");g.addColorStop(1,"rgba(0,0,0,.8)");fill(g);
      const m=mast(sl.kicker);let mh=0;if(m){let px=sq?270:350;ctx.font=sf(px,900);setLS(0);px=Math.min(px,px*936/ctx.measureText(m).width);ctx.font=sf(px,900);ctx.textAlign="center";ctx.fillStyle="#fff";const y=T+56+px*.74;ctx.fillText(m,w/2,y);mh=y+20}
      stack({x:72,y:mh+40,ww:936,hh:h-Q-136-mh-40,ink:"#fff",hp:124,hl:3,wt:900,bp:42,va:"bottom",bl:2});foot(72,h-Q-68,"#fff")}
    else{const ih=Math.round(h*(list?(sq?.24:.34):sq?.42:.55));fill(C.bg);pic(0,0,w,ih);stack({x:72,y:ih+56,ww:936,hh:h-Q-130-ih-56,ink:C.ink,hp:80,bp:36});foot(72,h-Q-60,C.ink);folio(w-72,h-Q-60,C.ink)}
  }else if(dz==="B"){
    fill(C.paper);
    if(cov){const ty=sq?60:92,th=sq?200:240,iy=T+ty+th+36,ih=h-Q-iy-(sq?230:270),iw=sq?720:Math.min(820,ih*.8);
      const body=sl.body;ctx.save();stackOnly({...sl,body:"",layout:"top"},()=>stack({x:70,y:T+ty,ww:940,hh:th,ink:C.pink,hp:92,al:"center",va:"center"}));ctx.restore();pic((w-iw)/2,iy,iw,ih);
      const f=fit(ctx,body,s=>ss(s,500),860,2,38,26);over=over||f.over;ctx.font=ss(f.px,500);ctx.textAlign="center";ctx.fillStyle=C.pink;f.lines.forEach((t,i)=>ctx.fillText(t,w/2,iy+ih+70+i*f.px*1.5))}
    else{const iy=T+(sq?70:110),ih=list?(sq?210:360):sq?380:tall?760:540;pic(140,iy,800,ih);stack({x:140,y:iy+ih+54,ww:800,hh:h-Q-130-iy-ih-54,ink:C.pink,hp:72,bp:36,al:list||cta?"left":"center"})}
    foot(w/2,h-Q-68,C.pink,"center");folio(w-70,h-Q-68,C.pink)
  }else if(dz==="C"){
    fill(C.bg);
    if(cov){pic(0,0,540,h);stack({x:588,y:T+80,ww:444,hh:h-Q-T-80-140,ink:C.ink,hp:94,hl:5,wt:900,bp:36,rule:1,bl:4});foot(588,h-Q-70,C.ink)}
    else{pic(600,0,480,h);stack({x:48,y:T+80,ww:504,hh:h-Q-T-80-140,ink:C.ink,hp:76,hl:4,bp:34,bl:14});foot(48,h-Q-70,C.ink);folio(552,h-Q-70,C.ink)}
  }else{
    fill(C.dbg);
    if(cov){const ih=Math.round(h*.56);pic(350,h-ih,730,ih);stackOnly({...sl,body:"",layout:"top"},()=>stack({x:58,y:T+56,ww:964,hh:h-ih-T-56-36,ink:C.dink,hp:172,hl:3,wt:900}));
      stackOnly({...sl,headline:"",layout:"top"},()=>stack({x:62,y:h-ih,ww:250,hh:ih-Q-124,ink:C.dink,hp:10,bp:36,va:"bottom",bl:8}));ctx.textAlign="left";ctx.fillStyle=C.dink;const f=fit(ctx,b.footer,s=>ss(s,700),262,1,28,18);ctx.font=ss(f.px,700);ctx.fillText(b.footer,62,h-Q-68)}
    else{const ih=list?(sq?170:290):sq?290:Math.round(h*.325),n=sq?210:330,ty=T+(sq?190:290);pic(0,h-ih,w,ih);if(no){ctx.save();ctx.globalAlpha=.2;ctx.font=sf(n,900);ctx.textAlign="right";ctx.fillStyle=C.dink;ctx.fillText(String(no),w-60,T+40+n*.76);ctx.restore()}
      stack({x:62,y:ty,ww:956,hh:h-ih-100-ty,ink:C.dink,hp:112,wt:900,bp:37});foot(62,h-ih-34,C.dink)}
  }
  return{over};
  function stackOnly(tmp,f){const keep=sl;sl=tmp;f();sl=keep}
}

/* ── 슬라이드 한 장 그리기 ── */
function paint(cv,sl,opt){
  opt=opt||{};const f=FM[opt.fmt||S.fmt]||FM["45"],w=f.w,h=f.h,bk=BR[opt.brand]?opt.brand:S.brand,b=BR[bk],ace=bk==="ace";
  cv.width=w;cv.height=h;const ctx=cv.getContext("2d");
  const photo=IMG.get(sl),sc=b.scenes[sl.scene]||b.scenes[0],R=rng((opt.seed||sl.headline+sl.kicker)+sc[0]);
  const dz=opt.design||dzOf(sl);if(dz!=="base")return magPaint(ctx,w,h,sl,{dz,b,bk,photo,R,sc:sc[0],no:opt.no===undefined?S.slides.indexOf(sl)+1:opt.no});
  const film=!ace;                              // 하루: 검정 필름 프레임
  const M=film?64:0;
  ctx.fillStyle=b.pal.bg;ctx.fillRect(0,0,w,h);
  ctx.save();if(film){ctx.beginPath();ctx.rect(M,M,w-2*M,h-2*M);ctx.clip();ctx.translate(M,M)}
  const iw=film?w-2*M:w,ih=film?h-2*M:h;
  let dark;
  if(photo){cover(ctx,photo,iw,ih,sl);dark=true;
    const g=ctx.createLinearGradient(0,0,0,ih);g.addColorStop(0,ace?"rgba(44,30,20,.62)":"rgba(0,0,0,.55)");g.addColorStop(.5,ace?"rgba(44,30,20,.12)":"rgba(0,0,0,.35)");g.addColorStop(1,"rgba(0,0,0,.35)");ctx.fillStyle=g;ctx.fillRect(0,0,iw,ih)}
  else{(SCENE[sc[0]]||SCENE.room)(ctx,iw,ih,R);dark=DARK.has(sc[0]);
    const g=ctx.createLinearGradient(0,0,0,ih);g.addColorStop(0,dark?"rgba(0,0,0,.28)":"rgba(255,248,236,.28)");g.addColorStop(.6,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,iw,ih);
    /* 글자가 아래로 가면 어두운 바닥에 묻히므로, 아래를 더 어둡게 하고 밝은 글자를 써요 */
    if(!dark&&sl.layout==="bottom"){dark=true;const u=ctx.createLinearGradient(0,ih*.42,0,ih*.72);u.addColorStop(0,"rgba(40,27,18,0)");u.addColorStop(1,"rgba(40,27,18,.82)");ctx.fillStyle=u;ctx.fillRect(0,0,iw,ih)}}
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
  TAB="copy";render();if(t&&page==="studio")scrollTo(0,0);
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
let FONTOK=0;
async function stReady(){try{brandFont();await Promise.all([document.fonts.load(`700 40px ${SR}`,"가나다ABC"),document.fonts.load(`900 40px ${SR}`,"가나다ABC"),document.fonts.load(`500 30px ${SF}`,"가나다ABC")]);FONTOK=document.fonts.check(`900 40px ${SR.split(",")[0]}`,"가나다")?1:0}catch{}}
async function stPng(all,fmt){
  fmt=fmt||S.fmt;await stReady();const list=all?S.slides.map((s,i)=>i):[S.i];
  for(const i of list){dl(await blobOf(S.slides[i],fmt),fname(i,fmt));if(list.length>1)await new Promise(r=>setTimeout(r,450))}
  toast(list.length>1?`${list.length}장을 내려받았어요`:"PNG를 내려받았어요");
}
function stMd(){
  const b=B();
  return `## 이미지 스튜디오 · ${b.name} · ${b.label}\n\n- 컨셉: ${S.concept||"-"}\n- 규격: ${FM[S.fmt].n}\n- 디자인: ${(DZ.find(x=>x[0]===S.design)||["","기본형"])[1]}\n\n`+S.slides.map((s,i)=>`### ${i+1}번 장 (${s.role} · ${s.layout})\n\n- 라벨: ${s.kicker||"-"}\n- 제목: ${s.headline}\n- 본문: ${(s.body||"-").replace(/\n/g,"\n  ")}\n- 사진·장면 방향: ${s.note||b.scenes[s.scene][1]}\n`).join("\n")+`\n## 캡션\n\n${S.caption||"-"}\n\n## 해시태그\n\n${S.tags||"-"}\n`;
}
async function stSave(){
  if(!S.slides.length)return;
  const rec={title:S.title||S.slides[0].headline||"이미지 스튜디오",ch:B().ch,memo:`${B().name} · 카드뉴스 ${S.slides.length}장 (이미지 스튜디오)`,body:stMd(),studio:{brand:S.brand,design:S.design,fmt:S.fmt,prompt:S.prompt,title:S.title,concept:S.concept,slides:S.slides,caption:S.caption,tags:S.tags,brief:S.brief,chk:S.chk}};
  const ex=S.cid&&D.contents.find(c=>c.id===S.cid),had=ex&&ex.studio||{},ids=phIds(S.slides),gone=phIds(had.slides).filter(x=>!ids.includes(x));if(had.pg)rec.studio.pg=had.pg;rec.studio.slides=JSON.parse(JSON.stringify(S.slides));
  if(ex){Object.assign(ex,rec);ex.u=Date.now()}else{S.cid=uid();D.contents.unshift({id:S.cid,stage:"make",due:"",by:curName(),report:"",brand:"",...rec})}
  save();render();if(!ids.length&&!gone.length){toast("컨텐츠에 저장했어요");return}
  const cid=S.cid;toast("저장하는 중이에요");let kept=true;for(const id of ids){const im=PH.get(id),old=await phGet(id);if(im&&!old&&!await phPut({id,cid,data:im.src}))kept=false}
  await phDel(gone);const r=await phPush(cid,gone);
  toast(!ids.length?"컨텐츠에 저장했어요":r==="ok"?"사진까지 저장했어요. 다른 기기에서도 열려요":!kept?"글만 저장했어요. 이 기기에 사진을 둘 자리가 없어요":r==="part"?"저장했어요. 이 기기에 없는 사진은 넣은 기기에서 올려 주세요":r==="local"?"사진까지 이 기기에 저장했어요. 동기화를 연결하면 다른 기기에서도 열려요":"사진은 이 기기에 저장했어요. 인터넷이 연결되면 다른 기기에도 올릴게요");phShow();
}
function stOpen(id){const c=D.contents.find(x=>x.id===id);if(!c||!c.studio)return;const s=c.studio;S={...blank(),brand:s.brand,design:s.design||"base",fmt:s.fmt,prompt:s.prompt||"",title:s.title||c.title,concept:s.concept||"",slides:JSON.parse(JSON.stringify(s.slides||[])),caption:s.caption||"",tags:s.tags||"",brief:s.brief||{},chk:s.chk||[],cid:id,count:(s.slides||[]).length||5};TAB="copy";MV=false;go("studio");scrollTo(0,0);phOpen(0)}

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

/* ── 화면: 잡지 편집실 (첫 화면 = 표지 한 권 / 편집 화면 = 배열표 + 큰 지면 + 도구 / 넘겨 보기) ── */
let CSS=0,TAB="copy",DZONE=false,MV=false;
function css(){if(CSS)return;CSS=1;const s=document.createElement("style");s.textContent=`
.stx{container-type:inline-size;padding-bottom:96px;--desk:color-mix(in srgb,var(--accent) 9%,var(--fill2));--serif:${SR.replace(/"/g,"'")}}
.stx button{font:inherit;color:inherit}.stx :is(button,summary,.stfile):focus-visible,.stbook button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.stx textarea,.stx input:not([type=checkbox]),.stx select{width:100%;box-sizing:border-box;font:inherit;font-size:16px}
.stx canvas{display:block;background:var(--fill)}
.sttop{display:flex;align-items:center;gap:8px;margin:6px 0 18px}.sttop h1{flex:1;margin:0;font-size:22px;min-width:0}
.stx .tx{border:0;background:none;padding:0 10px;min-height:44px;border-radius:10px;color:var(--accent);font-weight:600;white-space:nowrap}
.stx .bt{border:0;border-radius:12px;min-height:46px;padding:0 18px;font-weight:600;background:var(--accent);color:var(--on-accent,#fff);white-space:nowrap}.stx .bt.g{background:var(--g-soft);color:var(--accent)}.stx .bt:disabled{opacity:.55}
:root[data-theme=dark] .stx .bt:not(.g){color:#10151f}
.in-studio .fab{display:none!important}.stopen{display:grid;gap:26px}.stcov{justify-self:center;width:min(58cqw,240px)}.stcov canvas{width:100%;height:auto;box-shadow:0 1px 2px rgba(20,30,55,.25),0 22px 44px -18px rgba(20,30,55,.45)}.stcov p{margin:14px 0 0;text-align:center;font-size:13px;color:var(--mut)}
.stmag{display:flex;align-items:baseline;gap:26px}.stmag button{border:0;background:none;padding:0;font-family:var(--serif);font-weight:700;font-size:clamp(44px,13cqw,68px);line-height:1.15;letter-spacing:-.04em;color:var(--mut);opacity:.42}.stmag button.on{color:var(--tx);opacity:1}
.stmagn{margin:4px 0 20px;color:var(--mut);font-size:15px}
.stlb{display:block;font-size:14px;font-weight:600;margin:16px 0 6px}.stlb small{font-weight:400;color:var(--mut);font-size:13px}.stlb:first-child{margin-top:0}
.stex{display:grid;margin:6px 0 0}.stex button{border:0;background:none;text-align:left;padding:10px 2px;min-height:44px;font-size:15px;line-height:1.4;border-bottom:1px solid var(--sep);color:var(--mut)}@media(hover:hover){.stex button:hover{color:var(--accent)}}
.stseg{display:flex;gap:3px;background:var(--fill);border-radius:12px;padding:3px}.stseg button{flex:1;min-width:0;border:0;background:none;border-radius:9px;min-height:42px;padding:0 4px;font-size:15px;color:var(--mut)}.stseg button.on{background:var(--card);color:var(--tx);font-weight:600;box-shadow:0 1px 3px rgba(20,30,55,.16)}
.stacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.stacts .bt:first-child{flex:1 1 200px}
.stx details{margin:16px 0 0;padding:0;background:none;border-top:1px solid var(--sep);border-radius:0}.stx summary{cursor:pointer;font-weight:600;font-size:15px;padding:13px 0;min-height:20px}
.stshelf{margin-top:44px}.stshelf h2{font-size:18px;margin:0 0 14px}.stshr{display:flex;align-items:flex-end;gap:22px;overflow-x:auto;padding:4px 2px 0}.stshr button{flex:0 0 118px;width:118px;border:0;background:none;padding:0;text-align:left}.stshr canvas{width:100%;height:auto;box-shadow:0 10px 20px -10px rgba(20,30,55,.5)}.stshr span{display:block;margin:0 -11px;height:7px;background:var(--sep)}.stshr b{display:block;height:2.8em;overflow:hidden;font-size:13px;line-height:1.4;font-weight:500;margin-top:9px}
.stx input.sttt{flex:1 1 220px;min-width:0;width:auto;border:0;background:none;box-shadow:none;padding:4px 0;font-family:var(--serif);font-weight:700;font-size:clamp(22px,4cqw,32px);letter-spacing:-.03em;text-overflow:ellipsis;border-radius:4px}.stx input.sttt:focus{box-shadow:0 2px 0 var(--accent)}
.stbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 4px}.stcon{margin:0 0 14px;color:var(--mut);font-size:15px}
.stfp{display:flex;align-items:flex-start;gap:16px;overflow-x:auto;padding:12px 4px 10px;margin-bottom:10px;border-top:1px solid var(--sep);position:relative}.stsp{display:flex;flex:0 0 auto}.stsp button{border:0;background:none;padding:0;width:68px;text-align:left;position:relative}.stsp button+button{text-align:right}
.stsp canvas{width:68px;height:auto}.stsp button+button canvas{box-shadow:-1px 0 0 rgba(20,30,55,.35)}.stsp i{display:block;font-style:normal;font-size:13px;margin-top:6px;color:var(--mut);font-variant-numeric:tabular-nums}.stsp .on canvas{outline:3px solid var(--accent);outline-offset:0;position:relative;z-index:1}.stsp .on i{color:var(--accent);font-weight:700}.stsp .over canvas{opacity:.45}
.stfp .stplus{flex:0 0 auto;width:68px;border:1.5px dashed var(--mut);border-radius:0;background:none;color:var(--mut);font-size:14px;font-weight:600}
.stwk{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.stdesk{background:var(--desk);border-radius:6px;padding:22px 8px 10px;min-width:0}.stpg{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center}.stpg canvas{justify-self:center;width:min(100%,calc(var(--ph,46vh)*var(--ar)));height:auto;box-shadow:0 1px 2px rgba(20,30,55,.25),0 20px 40px -16px rgba(20,30,55,.45)}
.stnv{width:44px;height:60px;border:0;background:none;display:grid;place-items:center;color:var(--accent)!important}.stnv:disabled{opacity:.25}
.sttl{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 4px;margin-top:12px}.sttl b{font-size:15px;padding:0 8px;font-variant-numeric:tabular-nums}.sttl .tx{font-size:14px}.sttl .dg{color:var(--red)}
.stmv{display:grid;gap:4px;justify-items:center;margin-top:12px;font-size:15px}.stmv p{margin:0;text-align:center;color:var(--mut);font-size:14px;line-height:1.5}.stmv label{display:flex;align-items:center;gap:12px;width:min(100%,340px);white-space:nowrap}.stx .stmv input{flex:1;min-width:0;border:0;background:none;padding:0;box-shadow:none;min-height:44px}.stmv{scroll-margin-bottom:110px}.stmv output{width:34px;text-align:right;font-variant-numeric:tabular-nums}.stmv div{display:flex;gap:8px;margin-top:6px}
.stpg canvas.mvp{cursor:grab}.stpg canvas.mvp:active{cursor:grabbing}.stpg canvas.mvt{touch-action:none;outline:3px solid var(--accent)}
.sttabs{display:flex;border-bottom:1px solid var(--sep);margin-bottom:16px}.sttabs button{flex:1;border:0;background:none;padding:0 2px;min-height:46px;font-size:15px;color:var(--mut);box-shadow:none;white-space:nowrap}.sttabs button.on{color:var(--tx);font-weight:700;box-shadow:inset 0 -3px 0 var(--accent)}.sttabs em{font-style:normal;font-size:12px;font-weight:700;margin-left:4px;padding:1px 6px;border-radius:9px;background:#a8660c;color:#fff}.sttabs em:empty{display:none}
.stscn{display:grid;align-items:start;grid-template-columns:repeat(4,1fr);gap:10px}.stscn button,.stlay button{border:0;background:none;padding:0;text-align:center;font-size:13px;line-height:1.35;color:var(--mut);min-width:0}.stscn canvas{width:100%;height:auto;margin-bottom:6px}.stscn .on canvas,.stlay .on svg{outline:3px solid var(--accent)}.stscn .on,.stlay .on{color:var(--tx);font-weight:600}
.stdz{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;align-items:start}.stdz button{border:0;background:none;padding:0;font-size:13px;line-height:1.35;color:var(--mut);min-width:0}.stdz canvas{width:100%;height:auto;margin-bottom:7px;box-shadow:0 0 0 1px var(--sep)}.stdz .on{color:var(--tx);font-weight:600}.stdz .on canvas{outline:3px solid var(--accent)}
.stlay{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.stlay svg{display:block;width:100%;height:auto;background:var(--fill);color:var(--tx);margin-bottom:6px}
.stfile{display:inline-flex;align-items:center;cursor:pointer}
.stnote{font-size:14px;line-height:1.55;color:var(--mut);margin:12px 0 0}
.ck{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5;padding:7px 0}.ck.ok{color:#2f7a4b}.ck.warn{color:#96590a}.ck.bad{color:#b3202c}.ck.info{color:var(--mut)}:root[data-theme=dark] .ck.ok{color:#8fc7a3}:root[data-theme=dark] .ck.warn{color:#e5b36c}:root[data-theme=dark] .ck.bad{color:#f08d94}
.stdl{display:grid;gap:8px}
@container (min-width:720px){.stopen{grid-template-columns:minmax(230px,34%) minmax(0,1fr);gap:clamp(32px,6cqw,72px);align-items:start}.stcov{width:100%;max-width:340px;position:sticky;top:20px}.stdesk{--ph:58vh}.stwk{grid-template-columns:minmax(0,1fr) minmax(300px,38%);align-items:start}.stex{grid-template-columns:1fr 1fr;column-gap:20px}}
.stbook{position:fixed;inset:0;z-index:60;background:#161c28;color:#e9edf5;display:grid;grid-template-rows:auto minmax(0,1fr) auto;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}.stbook button{border:0;background:none;color:inherit;font:inherit;min-width:48px;min-height:48px;padding:0 14px;border-radius:12px;font-weight:600}.stbook button:disabled{opacity:.25}.stbook button:focus-visible{outline-color:#93aee6}
.stbh,.stbf{display:flex;align-items:center;gap:8px;padding:8px 12px}.stbh b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:${SR.replace(/"/g,"'")};font-size:19px;padding-left:8px}.stbf{max-width:760px;width:100%;margin:auto;box-sizing:border-box}.stbf span{font-variant-numeric:tabular-nums;white-space:nowrap}.stbf div{flex:1;height:3px;background:#3b4559;border-radius:2px}.stbf div i{display:block;height:100%;background:#93aee6;border-radius:2px;transition:width .25s}
.stbk{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;align-items:center;min-height:0}.stbk>button{padding:0;height:100%}.stbkp{height:100%;min-height:0;display:flex;justify-content:center;align-items:center;perspective:2200px}.stbkp canvas{display:block;min-width:0;height:auto;box-shadow:0 24px 60px -18px #000}.stbkp canvas+canvas{box-shadow:-1px 0 0 rgba(0,0,0,.45),0 24px 60px -18px #000}
@media(max-width:600px){.stbk{grid-template-columns:36px minmax(0,1fr) 36px}.stbk>button{min-width:36px}}
.stbkp .tf{transform-origin:right center;animation:stf .38s ease-out}.stbkp .tb{transform-origin:left center;animation:stb .38s ease-out}@keyframes stf{from{transform:rotateY(80deg)}}@keyframes stb{from{transform:rotateY(-80deg)}}
@media(prefers-reduced-motion:reduce){.stbkp canvas{animation:none!important}.stbf i{transition:none}}`;document.head.appendChild(s)}

const o=(v,cur,l)=>`<option value="${v}"${String(v)===String(cur)?" selected":""}>${l}</option>`;
const seg=(name,list,cur,fn)=>`<div class="stseg" role="group" aria-label="${name}">${list.map(([v,l])=>`<button type="button" class="${String(v)===String(cur)?"on":""}" aria-pressed="${String(v)===String(cur)}" onclick="${fn(v)}">${l}</button>`).join("")}</div>`;
const chev=d=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d<0?"m15 5-7 7 7 7":"m9 5 7 7-7 7"}"/></svg>`;
const FN=[["45","4:5 피드"],["11","1:1 네이버"],["916","9:16 스토리"]];
const LAY=[["top","위"],["center","가운데"],["bottom","아래"],["list","목록"],["cta","2열"]];
const laySvg=k=>{const r=(x,y,w,h=5,a=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor" opacity="${a}"/>`;const b={top:r(8,10,34)+r(8,19,24,3,.4)+r(8,25,28,3,.4),center:r(12,28,36)+r(18,37,24,3,.4),bottom:r(8,50,34)+r(8,59,24,3,.4),list:r(8,10,34)+[26,36,46,56].map(y=>r(8,y,44,2,.4)).join(""),cta:r(8,10,34)+r(8,28,44,1,.4)+r(8,35,19,3,.4)+r(8,41,15,3,.4)+r(33,35,19,3,.4)+r(33,41,15,3,.4)}[k];return `<svg viewBox="0 0 60 75" aria-hidden="true">${b}</svg>`};
/* 쪽을 잡지처럼 묶어요: 표지는 혼자, 그다음은 두 쪽씩 */
const spreads=n=>{const a=n?[[0]]:[];for(let i=1;i<n;i+=2)a.push(i+1<n?[i,i+1]:[i]);return a};
function coverSlide(){
  const b=B(),src=(S.prompt.trim()||b.ex[0]).split(/\n|\s[—–-]\s|[|,.?!]/).map(x=>x.trim()).find(Boolean)||b.ex[0];let t=src;
  if(t.length>16){t=t.slice(0,16);const k=src[16]===" "?-1:t.lastIndexOf(" ");if(k>5)t=t.slice(0,k)}
  return{...sl0("cover"),kicker:b.series[0],headline:t.trim()};
}
const brief=()=>{const b=B(),busy=S.busy;return `<label class="stlb" for="stPrompt">무엇을 만들까요? <small>글, 주제, 블로그 본문 모두 좋아요</small></label>
  <textarea id="stPrompt" rows="4" placeholder="${esc(b.ex[0])}" oninput="stTyped(this.value)">${esc(S.prompt)}</textarea>
  <div class="stex">${b.ex.slice(0,4).map((e,i)=>`<button type="button" onclick="stEx(${i})">${esc(e)}</button>`).join("")}</div>
  <span class="stlb">장 수</span>${seg("장 수",[1,3,4,5,6,8].map(n=>[n,n]),S.count,v=>`stCount(${v})`)}
  <span class="stlb">크기</span>${seg("크기",FN,S.fmt,v=>`stFmt('${v}')`)}
  ${S.slides.length?"":`<span class="stlb">디자인</span>${seg("디자인",DZ,S.design,v=>`stDz('${v}')`)}`}
  <details><summary>자세한 요구사항 적기 (선택)</summary><p class="stnote" style="margin:0 0 8px">비워도 돼요. 적으면 AI가 반영하고, 외부 이미지 AI용 지시문에도 들어가요.</p>
  ${CRIT.map(([k,n,ph])=>`<label class="stlb" for="stB-${k}">${n}</label><input id="stB-${k}" value="${esc(S.brief[k]||"")}" placeholder="${esc(ph)}" oninput="S_.brief['${k}']=this.value">`).join("")}</details>
  <div class="stacts"><button class="bt" ${busy?"disabled":""} onclick="stDesign()">${busy==="design"?"만드는 중이에요 (1분 정도)":"AI로 만들기"}</button>${S.slides.length?"":`<button class="bt g" onclick="stBlank()">빈 지면에 직접 쓰기</button>`}</div>`};
views.studio=()=>{
  css();const b=B(),sl=S.slides[S.i],busy=S.busy;
  const back=`<button class="tx" style="margin-left:-10px" onclick="go('contents')">컨텐츠로</button>`;
  if(!sl){
    const recent=D.contents.filter(c=>c.studio&&(c.studio.slides||[]).length).slice(0,12);
    return `<div class="stx"><div class="sttop"><h1>이미지 스튜디오</h1>${back}</div>
    <div class="stopen"><div class="stcov"><canvas id="stCv" role="img" aria-label="표지 미리보기"></canvas><p>글을 쓰면 표지가 바로 바뀌어요</p></div>
    <div><div class="stmag" role="group" aria-label="잡지 고르기">${["ace","trip"].map(k=>`<button type="button" class="${S.brand===k?"on":""}" aria-pressed="${S.brand===k}" onclick="stBrand('${k}')">${BR[k].name}</button>`).join("")}</div><p class="stmagn">${esc(b.label)}</p>${brief()}</div></div>
    ${recent.length?`<section class="stshelf"><h2>지난 작업</h2><div class="stshr">${recent.map(c=>`<button onclick="stOpen('${esc(c.id)}')"><canvas data-sh="${esc(c.id)}"></canvas><span></span><b>${esc(c.title||"제목 없음")}</b></button>`).join("")}</div></section>`:""}${guide()}</div>`;
  }
  const n=S.slides.length,f=FM[S.fmt],isL=k=>k===sl.layout||(k==="top"&&dzOf(sl)!=="base"&&/^(center|bottom)$/.test(sl.layout));
  const pane={
  copy:()=>`<label class="stlb" for="stK">라벨 <small>${dzOf(sl)==="base"?"영문 3단어 이내":dzOf(sl)==="A"&&sl.role==="cover"?"표지에 큰 제호로 들어가요. 영문 한 단어가 좋아요":"이 디자인에서는 보이지 않아요"}</small></label><input id="stK" value="${esc(sl.kicker)}" oninput="stUp('kicker',this.value)" placeholder="${esc(b.series[S.i%4])}">
  <label class="stlb" for="stH">제목${S.brand==="ace"?" <small>한글 12~18자, 2줄 이내</small>":""}</label><input id="stH" value="${esc(sl.headline)}" oninput="stUp('headline',this.value)">
  <label class="stlb" for="stBd">본문 <small>목록과 2열은 줄을 바꿔 나눠요</small></label><textarea id="stBd" rows="5" oninput="stUp('body',this.value)">${esc(sl.body)}</textarea>
  <label class="stlb" for="stRev">AI에게 이 장만 고쳐 달라고 하기</label><div style="display:flex;gap:8px"><input id="stRev" style="flex:1;min-width:0;width:auto" placeholder="예: 제목을 더 짧게" onkeydown="if(event.key==='Enter'&&!event.isComposing)stRevise()"><button class="bt g" ${busy?"disabled":""} onclick="stRevise()">${busy==="rev"?"고치는 중":"고치기"}</button></div>`,
  bg:()=>`<span class="stlb">내 사진</span><div class="stacts" style="margin:0"><label class="bt stfile" style="flex:0 1 auto">이 장에 사진 넣기<input type="file" accept="image/*" hidden onchange="stPhoto(this,0)"></label><label class="bt g stfile">모든 장에 넣기<input type="file" accept="image/*" hidden onchange="stPhoto(this,1)"></label>${IMG.get(sl)?`<button class="bt g" onclick="stMv(true)">사진 위치·밝기 맞추기</button><button class="bt g" onclick="stPhotoOff()">사진 빼기</button>`:""}</div>${sl.ph&&!IMG.get(sl)?`<p class="m" role="status" style="margin:10px 0 0">${PHX.get(sl.ph)==="load"?"사진을 불러오는 중이에요":`사진을 불러오지 못했어요. ${esc(PHWHY)} <button class="bt g" onclick="stPhAgain()">다시 불러오기</button> <button class="bt g" onclick="stPhotoOff()">사진 빼기</button>`}</p>`:phState()}
  ${sl.note?`<p class="stnote">추천 사진: ${esc(sl.note)}</p>`:""}
  <span class="stlb">자동 배경${IMG.get(sl)?" <small>사진을 빼면 보여요</small>":""}</span><div class="stscn">${b.scenes.map((s,i)=>`<button type="button" class="${i===sl.scene?"on":""}" aria-pressed="${i===sl.scene}" onclick="stUp('scene',${i},1)"><canvas data-sc="${i}"></canvas>${esc(s[1].split(" · ").pop())}</button>`).join("")}</div>
  <details${S.promptOut?" open":""}><summary>외부 이미지 AI용 지시문</summary><p class="stnote" style="margin:0 0 10px">ChatGPT 같은 이미지 AI에 붙여넣어 배경을 만들고, 그 사진을 위에서 넣으세요.${S.brand==="ace"?" 침대는 AI로 만들지 말고 실제 모델 사진을 쓰세요.":""}</p>${S.promptOut?`<textarea rows="7" id="stPo" aria-label="지시문">${esc(S.promptOut)}</textarea>`:""}<div class="stacts" style="margin-top:8px"><button class="bt g" ${busy?"disabled":""} onclick="stPromptGo()">${busy==="prm"?"쓰는 중":S.promptOut?"다시 쓰기":"지시문 만들기"}</button>${S.promptOut?`<button class="bt g" onclick="stCopy('stPo')">지시문 복사</button>`:""}</div></details>`,
  lay:()=>`<span class="stlb">디자인</span><div class="stdz">${DZ.map(([k,l])=>`<button type="button" id="stD-${k}" class="${k===dzOf(sl)?"on":""}" aria-pressed="${k===dzOf(sl)}" onclick="stDz('${k}')"><canvas data-dz="${k}"></canvas>${l}</button>`).join("")}</div>
  <label class="ck"><input type="checkbox" id="stOne" ${DZONE?"checked":""} onchange="stDzOne(this.checked)"><span>이 장만 바꾸기</span></label>
  <span class="stlb">${dzOf(sl)==="base"?"글자 자리":"글 모양"}</span><div class="stlay">${(dzOf(sl)==="base"?LAY:[["top","문장"],["list","목록"],["cta","2열"]]).map(([k,l])=>`<button type="button" class="${isL(k)?"on":""}" aria-pressed="${isL(k)}" onclick="stUp('layout','${k}',1)">${laySvg(k)}${l}</button>`).join("")}</div>
  <span class="stlb">이 장의 역할</span>${seg("이 장의 역할",[["cover","표지"],["body","본문"],["cta","마무리"]],sl.role,v=>`stUp('role','${v}',1)`)}
  <span class="stlb">크기 <small>모든 장에 적용돼요</small></span>${seg("크기",FN,S.fmt,v=>`stFmt('${v}')`)}
  <span class="stlb">잡지</span>${seg("잡지",["ace","trip"].map(k=>[k,BR[k].name]),S.brand,v=>`stBrand('${v}')`)}`,
  chk:()=>`<div id="stCk"></div><span class="stlb">눈으로 확인할 것</span>${CHK.map((t,i)=>`<label class="ck"><input type="checkbox" ${S.chk.includes(i)?"checked":""} onchange="stChk(${i},this.checked)"><span>${esc(t)}</span></label>`).join("")}`,
  out:()=>`<span class="stlb">이미지 내려받기</span><div class="stdl"><button class="bt" onclick="stPng(1)">전체 ${n}장 PNG</button><button class="bt g" onclick="stPng(0)">이 장만 PNG</button><button class="bt g" onclick="stPng(1,'11')">네이버용 1:1 전체</button></div>
  <label class="stlb" for="stCap">캡션</label><textarea id="stCap" rows="7" oninput="S_.caption=this.value">${esc(S.caption)}</textarea><label class="stlb" for="stTag">해시태그</label><input id="stTag" value="${esc(S.tags)}" oninput="S_.tags=this.value"><div class="stacts" style="margin-top:8px"><button class="bt g" onclick="stCopy('stCap')">캡션 복사</button><button class="bt g" onclick="stCopy('stTag')">해시태그 복사</button></div>`};
  const pgb=i=>{const s=S.slides[i];return `<button type="button" draggable="true" id="stP${i}" data-i="${i}" class="${i===S.i?"on":""}" ${i===S.i?'aria-current="true"':""} aria-label="${i+1}쪽 ${esc(s.headline||"제목 없음")}" onclick="stGo(${i})"><canvas data-i="${i}"></canvas><i>${i+1}</i></button>`};
  return `<div class="stx"><div class="sttop" style="margin-bottom:4px"><h1 style="font-size:16px;color:var(--mut);font-weight:600">이미지 스튜디오, ${b.name}</h1>${back}<button class="tx" style="padding-right:0" onclick="stReset()">새 작업</button></div>
  <div class="stbar"><input id="stTitle" class="sttt" aria-label="작업 제목" placeholder="제목 없음" value="${esc(S.title)}" oninput="S_.title=this.value"><button class="bt g" id="stFlipB" onclick="stFlip()">넘겨 보기</button><button class="bt" onclick="stSave()">${S.cid?"다시 저장":"저장"}</button></div>
  ${S.concept?`<p class="stcon">${esc(S.concept)}</p>`:""}
  <div class="stfp" role="group" aria-label="배열표">${spreads(n).map(p=>`<div class="stsp">${p.map(pgb).join("")}</div>`).join("")}<button type="button" class="stplus" style="height:${Math.round(68*f.h/f.w)}px" onclick="stAdd()">장 추가</button></div>
  <div class="stwk"><div class="stdesk"><div class="stpg" style="--ar:${f.w/f.h}"><button class="stnv" id="stPrev" aria-label="이전 장" ${S.i?"":"disabled"} onclick="stGo(${S.i-1})">${chev(-1)}</button><canvas id="stPv" role="img" aria-label="${S.i+1}쪽 미리보기"></canvas><button class="stnv" id="stNext" aria-label="다음 장" ${S.i<n-1?"":"disabled"} onclick="stGo(${S.i+1})">${chev(1)}</button></div>
  ${MV&&IMG.get(sl)?`<div class="stmv"><p>사진을 끌어서 옮기세요. <br>확대하면 모든 방향으로 움직여요.</p><label for="stZ">확대<input type="range" id="stZ" min="1" max="3" step="0.05" value="${sl.pz||1}" oninput="stPz(this.value)"></label><label for="stB">밝기<input type="range" id="stB" min="-60" max="60" step="5" value="${sl.pb||0}" aria-valuetext="${pbT(sl.pb)}" oninput="stPb(this.value)"><output id="stBv" for="stB">${pbT(sl.pb)}</output></label><div><button class="bt g" onclick="stPc()">처음대로</button><button class="bt" id="stMvX" onclick="stMv(false)">완료</button></div></div>`:`<div class="sttl"><button class="tx" ${S.i?"":"disabled style='opacity:.35'"} onclick="stMove(-1)">앞으로 옮기기</button><b>${S.i+1} / ${n}</b><button class="tx" ${S.i<n-1?"":"disabled style='opacity:.35'"} onclick="stMove(1)">뒤로 옮기기</button><button class="tx dg" onclick="stDel()">지우기</button>${IMG.get(sl)?`<button class="tx" onclick="stMv(true)">사진 위치·밝기</button>`:""}</div>`}</div>
  <div><div class="sttabs" role="tablist">${[["copy","글"],["bg","배경"],["lay","배치"],["chk","검수"],["out","내보내기"]].map(([k,l])=>`<button type="button" role="tab" id="stT-${k}" aria-selected="${TAB===k}" class="${TAB===k?"on":""}" onclick="stTab('${k}')">${l}${k==="chk"?`<em id="stCkN"></em>`:""}</button>`).join("")}</div><div role="tabpanel" aria-labelledby="stT-${TAB}">${pane[TAB]()}</div></div></div>
  <details><summary>처음 쓴 내용으로 다시 만들기</summary><div style="max-width:640px">${brief()}</div></details>${guide()}</div>`;
};
const guide=()=>`<details><summary>이미지 제작 기준</summary><p class="stnote" style="margin-top:0">${FLOW.map((f,i)=>`${i+1}. ${f}`).join(" &nbsp; ")}</p>
<p class="stnote">사진처럼 보이는 AI 그림은 만들지 않아요. 배경은 내 사진이나 자동 배경을 쓰고, 글자는 앱이 직접 그려요.<br>작은 글자와 로고는 꼭 눈으로 확인해요. 상업·인쇄용은 해상도, 색, 상표, 사진 권리를 따로 검수해요.<br>쓰지 않는 것: ${esc(B().bans.join(", "))}</p></details>`;

let stPaintOver=false;
/* 작은 그림은 한 번 그린 뒤 내용이 바뀔 때만 다시 그려요 */
const TH=new WeakMap();
function thumb(c,sl,p){ // p: brand, fmt, design, no, slot
  const key=JSON.stringify(sl)+p.brand+p.fmt+p.design+p.no,ph=IMG.get(sl),slot=p.slot||"";let m=TH.get(sl);if(!m)TH.set(sl,m={});let t=m[slot];
  if(!t||t.key!==key||t.ph!==ph||t.f!==FONTOK){const full=document.createElement("canvas");paint(full,sl,p);const cv=document.createElement("canvas");cv.width=240;cv.height=Math.round(240*full.height/full.width);const x=cv.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(full,0,0,cv.width,cv.height);t=m[slot]={key,ph,cv,f:FONTOK}}
  c.width=t.cv.width;c.height=t.cv.height;c.getContext("2d").drawImage(t.cv,0,0);
}
function stAfter(){
  const fp=$(".stfp"),on=fp&&fp.querySelector(".on");if(on){const a=on.getBoundingClientRect(),z=fp.getBoundingClientRect();fp.scrollLeft+=a.left-z.left-(z.width-a.width)/2;dnd(fp)}
  mvBind();if(!S.slides.length)phShelf();stReady().then(()=>{if(page==="studio")stPaintAll()});
}
function stPaintAll(){
  const cv=$("#stCv");if(cv)paint(cv,coverSlide(),{seed:"cover",design:S.design});
  document.querySelectorAll(".stshr canvas").forEach(c=>{const x=D.contents.find(v=>v.id===c.dataset.sh);if(x&&x.studio)try{const s=x.studio;thumb(c,s.slides[0],{brand:s.brand,fmt:s.fmt,design:s.slides[0].dz||s.design||"base",no:1})}catch(e){console.warn(e)}});
  document.querySelectorAll(".stscn canvas").forEach(c=>{const k=B().scenes[+c.dataset.sc][0],t=document.createElement("canvas");t.width=540;t.height=675;SCENE[k](t.getContext("2d"),540,675,rng(k));c.width=160;c.height=200;c.getContext("2d").drawImage(t,0,0,160,200)});
  const sl=S.slides[S.i];if(!sl)return;
  const pv=$("#stPv");if(pv)stPaintOver=paint(pv,sl).over;
  document.querySelectorAll(".stfp canvas").forEach(c=>{const s=S.slides[+c.dataset.i];if(s)thumb(c,s,{brand:S.brand,fmt:S.fmt,design:dzOf(s),no:+c.dataset.i+1})});
  document.querySelectorAll(".stdz canvas").forEach(c=>thumb(c,sl,{brand:S.brand,fmt:S.fmt,design:c.dataset.dz,no:S.i+1,slot:c.dataset.dz}));
  const ck=stCheck(sl,stPaintOver),e=$("#stCk"),m=$("#stCkN"),bad=ck.filter(x=>x[0]==="warn"||x[0]==="bad").length;
  if(m)m.textContent=bad||"";
  if(e)e.innerHTML=`<span class="stlb">자동 점검, ${S.i+1}쪽</span>`+ck.map(([k,t])=>`<div class="ck ${k}"><span>${esc(t)}</span></div>`).join("");
}
/* 큰 지면에서 사진 끌기: 마우스는 바로, 손가락은 '사진 위치'를 눌렀을 때만(화면 스크롤을 막지 않게). 두 손가락으로 확대 */
const pbT=v=>(+v>0?"+":"")+(+v||0);let mvRaf=0;const r3=v=>Math.round(v*1000)/1000,lim=(v,a,b)=>Math.min(b,Math.max(a,v));
function mvDraw(end){cancelAnimationFrame(mvRaf);mvRaf=requestAnimationFrame(()=>{const pv=$("#stPv"),sl=S.slides[S.i];if(!pv||!sl)return;if(end)stPaintAll();else paint(pv,sl);const z=$("#stZ");if(z)z.value=sl.pz||1})}
function mvBy(sl,dx,dy){if(!PIC)return;const a=PIC.iw-PIC.w,b=PIC.ih-PIC.h;if(a>1)sl.px=r3(lim((sl.px??.5)-dx/a,0,1));if(b>1)sl.py=r3(lim((sl.py??.5)-dy/b,0,1))}
function mvBind(){
  const pv=$("#stPv"),sl=S.slides[S.i];if(!pv||!sl||!IMG.get(sl))return;pv.classList.add("mvp");if(MV){pv.classList.add("mvt");pv.tabIndex=0;pv.setAttribute("aria-label",`${S.i+1}쪽 사진 위치. 화살표 키로 옮겨요`)}
  const P=new Map();let gap=0,moved=false;const k=()=>pv.width/pv.getBoundingClientRect().width,dist=()=>{const[a,b]=[...P.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  pv.onpointerdown=e=>{if(!MV&&e.pointerType!=="mouse"||e.button)return;if(!P.size){paint(pv,sl);const r=pv.getBoundingClientRect(),x=(e.clientX-r.left)*k(),y=(e.clientY-r.top)*k();if(!PIC||x<PIC.x||y<PIC.y||x>PIC.x+PIC.w||y>PIC.y+PIC.h)return}
    e.preventDefault();P.set(e.pointerId,{x:e.clientX,y:e.clientY});try{pv.setPointerCapture(e.pointerId)}catch{}if(P.size===2)gap=dist()};
  pv.onpointermove=e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved=true;
    if(P.size===2){const d=dist();if(gap>0)sl.pz=r3(lim((sl.pz||1)*d/gap,1,3));gap=d}else mvBy(sl,dx*k(),dy*k());mvDraw()};
  pv.onpointerup=pv.onpointercancel=e=>{if(!P.delete(e.pointerId))return;gap=0;if(!P.size&&moved){moved=false;mvDraw(true)}};
  pv.onkeydown=e=>{const d={ArrowLeft:[-30,0],ArrowRight:[30,0],ArrowUp:[0,-30],ArrowDown:[0,30]}[e.key];if(!MV||!d)return;e.preventDefault();mvBy(sl,d[0],d[1]);mvDraw(true)};
}
/* 배열표에서 끌어서 순서 바꾸기 (손가락으로는 '옮기기' 버튼) */
function dnd(fp){let from=-1;const at=e=>e.target.closest("button[data-i]"),clr=()=>fp.querySelectorAll(".over").forEach(x=>x.classList.remove("over"));
  fp.addEventListener("dragstart",e=>{const b=at(e);if(!b)return;from=+b.dataset.i;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",String(from+1))});
  fp.addEventListener("dragover",e=>{const b=at(e);if(from<0||!b)return;e.preventDefault();clr();b.classList.add("over")});
  fp.addEventListener("dragend",()=>{from=-1;clr()});
  fp.addEventListener("drop",e=>{const b=at(e);if(from<0||!b)return;e.preventDefault();const to=+b.dataset.i,f=from;from=-1;if(f===to){clr();return}S.slides.splice(to,0,S.slides.splice(f,1)[0]);S.i=to;redraw()})}
/* 화면을 다시 그려도 보던 자리와 누르던 버튼을 지켜요 */
function redraw(){const y=scrollY,id=document.activeElement&&document.activeElement.id;render(true);scrollTo(0,y);const e=id&&document.getElementById(id);if(e&&!e.disabled)e.focus({preventScroll:true})}

/* ── 넘겨 보기 ── */
let BK=null;
const bkWide=()=>innerWidth>=700&&innerWidth>innerHeight&&S.fmt!=="916"||innerWidth>=1000;
async function stFlip(){
  if(BK||!S.slides.length)return;await stReady();if(BK||page!=="studio")return;
  const el=document.createElement("div");el.className="stbook";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","넘겨 보기");
  el.innerHTML=`<div class="stbh"><b>${esc(S.title||"제목 없음")}</b><button data-a="dl">전체 내려받기</button><button data-a="x">닫기</button></div><div class="stbk"><button data-a="p" aria-label="이전">${chev(-1)}</button><div class="stbkp"></div><button data-a="n" aria-label="다음">${chev(1)}</button></div><div class="stbf"><span aria-live="polite"></span><div><i></i></div></div>`;
  document.body.appendChild(el);const wide=bkWide();BK={el,wide,cur:S.i,cv:S.slides.map(s=>{const c=document.createElement("canvas");paint(c,s);return c}),of:document.body.style.overflow};document.body.style.overflow="hidden";
  el.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;({p:()=>bkGo(-1),n:()=>bkGo(1),x:bkClose,dl:()=>stPng(1)})[b.dataset.a]()});
  let x0=null;el.addEventListener("pointerdown",e=>{x0=e.target.closest("button")?null:e.clientX});el.addEventListener("pointerup",e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>45)bkGo(d<0?1:-1)});el.style.touchAction="pan-y";
  addEventListener("keydown",bkKey,true);addEventListener("resize",bkSize);bkShow(0);el.querySelector('[data-a="x"]').focus();
}
const bkSets=()=>BK.wide?spreads(S.slides.length):S.slides.map((_,i)=>[i]);
const bkAt=()=>bkSets().findIndex(p=>p.includes(BK.cur));
function bkFit(){const box=BK.el.querySelector(".stbkp"),f=FM[S.fmt],k=BK.wide?2:1,w=Math.floor(Math.min(box.clientWidth/k,(box.clientHeight-8)*f.w/f.h));box.querySelectorAll("canvas").forEach(c=>c.style.width=w+"px")}
function bkShow(d){
  const sets=bkSets(),i=bkAt(),p=sets[i],box=BK.el.querySelector(".stbkp");box.replaceChildren(...p.map(k=>BK.cv[k]));
  BK.cv.forEach(c=>c.className="");if(d){const c=d>0?BK.cv[p[0]]:BK.cv[p[p.length-1]];void c.offsetWidth;c.className=d>0?"tf":"tb"}
  bkFit();BK.el.querySelector(".stbf span").textContent=`${p.map(k=>k+1).join("-")} / ${S.slides.length}`;BK.el.querySelector(".stbf i").style.width=(p[p.length-1]+1)/S.slides.length*100+"%";
  BK.el.querySelector('[data-a="p"]').disabled=i===0;BK.el.querySelector('[data-a="n"]').disabled=i===sets.length-1;
}
function bkGo(d){const s=bkSets(),j=bkAt()+d;if(j<0||j>=s.length)return;BK.cur=s[j][0];bkShow(d)}
function bkSize(){if(!BK)return;BK.wide=bkWide();bkShow(0)}
function bkKey(e){if(!BK)return;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();bkClose()}else if(e.key==="ArrowRight")bkGo(1);else if(e.key==="ArrowLeft")bkGo(-1);else if(e.key==="Tab"){const f=[...BK.el.querySelectorAll("button:not(:disabled)")],a=f.indexOf(document.activeElement);e.preventDefault();f[(a+(e.shiftKey?-1:1)+f.length)%f.length].focus()}}
function bkClose(){if(!BK)return;const{el,of,cur}=BK;BK=null;el.remove();document.body.style.overflow=of;removeEventListener("keydown",bkKey,true);removeEventListener("resize",bkSize);if(page==="studio"&&S.slides[cur]){S.i=cur;redraw();const b=$("#stFlipB");if(b)b.focus({preventScroll:true})}}
let tm=0;
/* 전역 핸들러 */
Object.assign(window,{
  S_:new Proxy({},{get:(_,k)=>S[k],set:(_,k,v)=>{S[k]=v;return true}}),
  stDesign,stRevise,stPng,stSave,stOpen,stFlip,
  stTab(k){TAB=k;redraw()},stCount(n){S.count=n;redraw()},
  stTyped(v){S.prompt=v;if($("#stCv")){clearTimeout(tm);tm=setTimeout(stPaintAll,160)}},
  stBrand(k){if(S.brand===k)return;if(S.slides.length&&!confirm("브랜드를 바꾸면 배경 장면 이름과 말투 기준이 달라져요. 지금 카드는 그대로 두고 디자인만 바뀌어요. 바꿀까요?"))return;S.brand=k;if(!S.slides.length&&!S.dzSet)S.design=DZDEF[k];redraw()},
  stDz(k){S.dzSet=1;if(S.slides.length&&DZONE)S.slides[S.i].dz=k;else{S.design=k;S.slides.forEach(s=>delete s.dz)}redraw()},stDzOne(on){DZONE=on},
  stMv(on){MV=on;redraw();if(on)stReady().then(()=>requestAnimationFrame(()=>{const e=$("#stPv"),m=$(".stmv");if(!e||!m)return;m.scrollIntoView({block:"end"});e.focus({preventScroll:true})}))},
  stPz(v){const s=S.slides[S.i];if(!s)return;s.pz=lim(+v||1,1,3);mvDraw();clearTimeout(tm);tm=setTimeout(stPaintAll,200)},
  stPb(v){const s=S.slides[S.i];if(!s)return;s.pb=lim(+v||0,-60,60);const o=$("#stBv"),e=$("#stB");if(o)o.textContent=pbT(s.pb);if(e)e.setAttribute("aria-valuetext",pbT(s.pb));mvDraw();clearTimeout(tm);tm=setTimeout(stPaintAll,200)},
  stPc(){const s=S.slides[S.i];if(!s)return;delete s.px;delete s.py;delete s.pz;delete s.pb;const b=$("#stB");if(b){b.value=0;stPb(0);delete s.pb}mvDraw(true)},
  stFmt(v){S.fmt=v;redraw()},
  stEx(i){S.prompt=B().ex[i];redraw()},
  stBlank(){S.slides=[{...sl0("cover"),kicker:B().series[0],headline:"제목을 쓰세요",body:"한 줄 프레이즈"},{...sl0("body"),kicker:B().series[1],headline:"",body:""}];S.i=0;S.title=S.title||"새 카드뉴스";TAB="copy";render();scrollTo(0,0)},
  stGo(i){if(!S.slides[i])return;S.i=i;redraw()},
  stUp(k,v,now){const sl=S.slides[S.i];if(!sl)return;sl[k]=v;if(k==="role"&&v==="cover"&&sl.layout==="cta")sl.layout="top";clearTimeout(tm);if(now)redraw();else tm=setTimeout(stPaintAll,140)},
  stChk(i,on){S.chk=on?[...new Set([...S.chk,i])]:S.chk.filter(x=>x!==i)},
  stAdd(){const b=B();S.slides.splice(S.i+1,0,{...sl0("body"),kicker:b.series[(S.i+1)%4],scene:(S.i+1)%4});S.i++;TAB="copy";redraw()},
  stDel(){if(S.slides.length<2){alert("마지막 한 장은 지울 수 없어요");return}if(!confirm("이 장을 지울까요?"))return;S.slides.splice(S.i,1);S.i=Math.min(S.i,S.slides.length-1);redraw()},
  stMove(d){const j=S.i+d;if(j<0||j>=S.slides.length)return;[S.slides[S.i],S.slides[j]]=[S.slides[j],S.slides[S.i]];S.i=j;redraw()},
  stReset(){if(S.slides.length&&!confirm("지금 작업을 닫고 새로 시작할까요? (저장하지 않은 내용은 사라져요)"))return;const{brand,fmt}=S;S=blank();S.brand=brand;S.design=DZDEF[brand];S.fmt=fmt;DZONE=MV=false;TAB="copy";render();scrollTo(0,0)},
  stPromptGo:stPrompt,
  stCopy(id){const e=document.getElementById(id);if(!e)return;e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast("복사했어요"),()=>{document.execCommand("copy");toast("복사했어요")})}catch{document.execCommand("copy");toast("복사했어요")}},
  stPhoto(inp,all){const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
    const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const m=1800,r=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*r;c.height=im.height*r;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      const t=new Image(),pid=uid()+uid();t.onload=()=>{PH.set(pid,t);(all?S.slides:[S.slides[S.i]]).forEach(s=>{if(s.ph){delete s.px;delete s.py;delete s.pz;delete s.pb}s.ph=pid});redraw()};t.src=c.toDataURL("image/jpeg",.88)};im.onerror=()=>{URL.revokeObjectURL(u);alert("사진을 읽지 못했어요")};im.src=u},
  stPhotoOff(){const s=S.slides[S.i];if(s)delete s.ph;redraw()},
  stPhAgain(){phOpen(0);redraw()},
  async stPhUp(){const cid=S.cid,q=phPush(cid);setTimeout(phShow,50);const r=await q;phShow();toast(r==="ok"?"사진을 올렸어요. 다른 기기에서도 열려요":"아직 올리지 못했어요. 안내를 확인해 주세요")}
});

/* 등록 — index.html 이 모두 올라온 뒤에 실행돼요 */
IC.studio='<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.500 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500Z"/><path d="M12 6.500V20"/>';
if(!PAGES.some(p=>p[0]==="studio"))PAGES.push(["studio","🎨","이미지 스튜디오",1]);
const n6=NAV6.find(x=>x.k==="doc");if(n6&&!n6.ks.includes("studio"))n6.ks.push("studio");
const _render=window.render;
window.render=function(k){_render.call(this,k);document.body.classList.toggle("in-studio",page==="studio");if(page==="studio")stAfter();else if(BK)bkClose()};
})();
