/* ════════ 홈 v4: 검색 포털형 홈 ════════
   · 위: 초록 검색 링 + 바로가기 8개. 검색은 앱 통합 검색(이 기기의 자료)에서 찾고, 네이버·구글 검색은 눌렀을 때만 새 창으로 열어요
   · 아래: 날씨(homemap.js 의 Open-Meteo) · 새 소식(컨텐츠) · 매장 · 오늘 일정 · 할 일. 모두 실제 자료만 보여요
   · 배송 분포 지도(homemap.js)는 설정 > 화면에 보관. CFG.homeMap=1 이면 이 기기의 홈을 지도로 써요
   디자인은 검색 포털 구성(색·검색 링·카드)을 따르고, 로고와 이름은 우리 것(LINUS)만 써요. */
(function(){
"use strict";
const $=s=>document.querySelector(s),WXCITY="대전";
let Q="",QI=0,QR=[],QF=0,WEEK=0;
const I={menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 8h18c0-1-3-1-3-8"/><path d="M10 20h4"/>',find:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="m16 16 4 4"/>',x:'<path d="M7 7l10 10M17 7 7 17"/>',eye:'<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>',bed:'<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.800"/>',go:'<path d="m9 18 6-6-6-6"/>'};
const sv=(k,z=18,w=1.8)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const man=n=>n>=1e8?(n/1e8).toFixed(1).replace(/\.0$/,"")+"억":n>=1e4?Math.round(n/1e4).toLocaleString("ko-KR")+"만":String(n);
const ago=ts=>{const m=Math.max(0,Math.round((Date.now()-ts)/60000));return !ts?"":m<1?"방금":m<60?m+"분 전":m<1440?Math.round(m/60)+"시간 전":Math.round(m/1440)+"일 전"};
const md=d=>+String(d).slice(5,7)+"/"+ +String(d).slice(8,10);
const live=()=>D.contents.filter(c=>c&&c.title);
const checks=()=>vtasks().filter(t=>!t.done&&t.res).length;

/* 바로가기: [아이콘, 이름, 할 일, 색, 알림 수] */
function shorts(){
  return [["pos","매장 POS","hmErp('pos')","#03A94D"],["revenue","판매 장부","hmLed()","#F05C20"],["office","AI 스튜디오","go('office')","#7656D6",checks()],["aichat","AI chat","go('aichat')","#C98A00"],
    ["contents","컨텐츠","go('contents')","#3579E8"],["schedule","일정","go('schedule')","#08A9A1"],["messenger","메신저","go('messenger')","#E0457B",msgUnreadAll()],["travelmap","ellttoong","location.href='travel/'","#E04444"]];
}

/* ── 검색 ── */
const ORD=["메뉴","직원","장부","컨텐츠","일정","할 일","업무","단가표","재고","수익","디데이","메시지"];
function find(q){ /* 자료 찾기는 앱의 통합 검색(gSearchIndex)을 그대로 써요 */
  const k=q.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!k.length)return [];
  const by={},put=(kind,t,s,a)=>{const L=by[kind]=by[kind]||[];if(L.length<4)L.push({k:kind,t,s,a})},hit=x=>k.every(w=>x.includes(w));
  [["배송 분포 지도","go('map')"],["월 손익","hmErp('pnl')"]].forEach(x=>{if(hit(x[0]))put("메뉴",x[0],"",x[1])});
  D.set.agents.forEach(g=>{if(hit([g.name,g.dept,g.title].join(" ").toLowerCase()))put("직원",g.name,g.dept,`npStaff('${sid(g.agent)}')`)});
  gSearchIndex().forEach(r=>{if(hit(r.text))put(r.kind,r.title,r.kind==="메뉴"?"":r.sub,r.act)});
  return ORD.flatMap(x=>by[x]||[]).slice(0,16);
}
function drop(){
  const q=Q.trim(),el=$("#npRes"),inp=$("#npQ"),x=$("#npX");if(!el||!inp)return;if(x)x.hidden=!Q;
  if(!q||!QF){el.hidden=true;inp.setAttribute("aria-expanded","false");inp.removeAttribute("aria-activedescendant");QR=[];return}
  QR=[...find(q),{k:"네이버",t:`‘${q}’ 네이버에서 검색`,web:"https://search.naver.com/search.naver?query="},{k:"구글",t:`‘${q}’ 구글에서 검색`,web:"https://www.google.com/search?q="}];QI=Math.max(0,Math.min(QI,QR.length-1));
  el.innerHTML=QR.map((r,i)=>`<div role="option" id="npO${i}" class="${i===QI?"on":""}" aria-selected="${i===QI}" onmousedown="event.preventDefault()" onclick="${r.web?`npWeb('${r.web}')`:`npPick();${esc(r.a)}`}"><em class="${r.web?"w":""}">${esc(r.k)}</em><b>${esc(r.t)}</b>${r.s?`<span>${esc(r.s)}</span>`:""}</div>`).join("");
  el.hidden=false;inp.setAttribute("aria-expanded","true");inp.setAttribute("aria-activedescendant","npO"+QI);const o=$("#npO"+QI);if(o)o.scrollIntoView({block:"nearest"});
}
window.npIn=v=>{Q=v;QI=0;QF=1;drop()};
window.npFocus=on=>{QF=on;drop()};
window.npClear=()=>{Q="";const i=$("#npQ");if(i){i.value="";i.focus()}drop()};
window.npKey=e=>{if(e.isComposing)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(!QR.length)return;e.preventDefault();QI=(QI+(e.key==="ArrowDown"?1:-1)+QR.length)%QR.length;drop()}else if(e.key==="Escape")npClear();else if(e.key==="Enter"){e.preventDefault();npSend()}};
window.npSend=()=>{if(!Q.trim()){const i=$("#npQ");if(i)i.focus();return}QF=1;drop();npRun(QI)};
window.npRun=i=>{const e=$("#npO"+i);if(e)e.click()};
window.npPick=()=>{Q="";QF=0;QR=[]};
window.npWeb=u=>{window.open(u+encodeURIComponent(Q.trim()),"_blank","noopener,noreferrer")};
window.npStaff=id=>{go("office");window.aihPick&&window.aihPick(id)};

/* ── 카드 ── */
const head=(t,tag,l,a)=>`<div class="np-hd"><h2>${t}</h2>${tag||""}${l?`<button class="np-lk" onclick="${a}">${l} ›</button>`:""}</div>`;
function wx(){
  const W=window.hmWxApi,x=W&&W.get(WXCITY),h=l=>head("오늘의 날씨",`<span class="np-tag g">${WXCITY}</span>`,l,"npWeek()");
  if(!x)return h("")+`<div class="np-no">${W&&W.failed(WXCITY)?'날씨를 불러오지 못했어요. <button class="np-lk" onclick="npWx()">다시 시도 ›</button>':"날씨를 불러오는 중이에요"}</div>`;
  const c=W.code(x.c[3]),d=x.d.find(q=>q[0]===today()),n=x.d[x.d.indexOf(d)+1];
  return h(WEEK?"접기":"주간 예보")+`<div class="np-wm"><span class="np-wi ${c[1]}">${W.icon(c[1],52)}</span><div><strong>${Math.round(x.c[0])}°</strong><p>${c[0]} · 체감 ${Math.round(x.c[1])}°</p></div></div>
  ${WEEK?`<div class="np-wk">${x.d.map(q=>`<div><small>${q[0]===today()?"오늘":WD[new Date(q[0]+"T00:00").getDay()]}</small>${W.icon(W.code(q[1])[1],22)}<b>${q[2]}°</b><span>${q[3]}°</span></div>`).join("")}</div>`
  :`<div class="np-wt">${d?`<span class="np-tag g">최고 ${d[2]}° / 최저 ${d[3]}°</span><span class="np-tag">강수 ${d[4]==null?"-":d[4]+"%"}</span>`:""}<span class="np-tag">습도 ${Math.round(x.c[2])}%</span></div>${n?`<p class="np-nx">내일은 ${W.code(n[1])[0]}, 최고 ${n[2]}° 예상이에요</p>`:""}`}
  <small class="np-src">출처 <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></small>`;
}
function news(){
  const L=live().slice().sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,5);
  return head("새 소식",'<span class="np-tag s">MY</span>',"전체 보기","go('contents')")+(L.length?`<ul>${L.map(c=>`<li><button onclick="openDoc('${sid(c.id)}')"><b>${esc(c.title)}</b><small>${[stInfo(c.stage)[1],c.by,ago(c.u)].filter(Boolean).map(esc).join(" · ")}</small></button></li>`).join("")}</ul>`:`<div class="np-no">직원에게 지시하면 결과가 여기에 올라와요. <button class="np-lk" onclick="go('office')">첫 지시 보내기 ›</button></div>`);
}
function shop(){
  const E=window.aihErpData?window.aihErpData():{m:0,diff:null,low:[]},t=today(),mo=t.slice(0,7),n=D.ledger.filter(x=>String(x.date).startsWith(mo)).length,sh=D.ledger.filter(x=>x.shipDate&&x.shipDate>=t).sort((a,b)=>a.shipDate.localeCompare(b.shipDate));
  const by={},from=ymd(new Date(Date.now()-90*864e5));D.ledger.forEach(x=>{if(String(x.date)<from)return;(x.lines&&x.lines.length?x.lines:[x]).forEach(l=>{const k=String(l.item||"").trim();if(k)by[k]=(by[k]||0)+(+l.qty||1)})});
  const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3),see=!!CFG.homeMoney;
  return head("우리 매장",E.low.length?`<span class="np-tag r">재고 부족 ${E.low.length}</span>`:"","ERP 열기","go('erp')")+`<div class="np-hero"><div><small>${+mo.slice(5)}월 매출${see&&E.diff!=null?` · 지난달보다 ${E.diff>=0?"▲":"▼"}${Math.abs(E.diff)}%`:""}</small><strong>${see?man(E.m)+"원":"금액 숨김"}</strong><span>판매 ${n}건 · 배송 예정 ${sh.length}건${sh[0]?` (다음 ${md(sh[0].shipDate)})`:""}</span></div><button onclick="npMoney()" aria-pressed="${see}" aria-label="매출 금액 ${see?"숨기기":"보기"}">${sv("eye",20)}</button></div>
  ${top.length?`<div class="np-pr">${top.map(([k,v])=>`<button onclick="hmLed()"><span>${sv("bed",26,1.6)}</span><b>${esc(k)}</b><small>최근 90일 ${v}개</small></button>`).join("")}</div>`:'<div class="np-no">장부에 판매를 적으면 많이 팔린 제품이 보여요</div>'}`;
}
function plan(){
  const t=today(),L=schItems(t);let nx="";if(!L.length)for(let i=1;i<15&&!nx;i++){const n=new Date(),d=ymd(new Date(n.getFullYear(),n.getMonth(),n.getDate()+i)),q=schItems(d)[0];if(q)nx=`다음 일정은 ${md(d)} ${esc(q.title||"")}`}
  return head("오늘 일정",L.length?`<span class="np-tag g">${L.length}</span>`:"","추가","homeAddEv()")+(L.length?`<ul>${L.slice(0,4).map(v=>`<li><button class="ln" onclick="hmEv('${t}')"><time>${esc(v.time||"종일")}</time><b>${esc(v.title||"(제목 없음)")}</b></button></li>`).join("")}</ul>${L.length>4?`<button class="np-lk m" onclick="hmEv('${t}')">외 ${L.length-4}개 더 보기 ›</button>`:""}`:`<div class="np-no">오늘 일정이 없어요${nx?"<br>"+nx:""}</div>`);
}
function todo(){
  const all=[...D.routine.items.map((x,i)=>({t:x[0],d:x[1],f:`rtTog(${i},true)`})),...tdList().map(x=>({t:x.title,d:x.done,f:`tdTog('${sid(x.id)}',true)`}))],L=all.filter(x=>!x.d);
  return head("할 일",all.length?`<span class="np-tag g">${all.length-L.length}/${all.length}</span>`:"","전체 보기","go('todo')")+(L.length?`<ul>${L.slice(0,4).map(x=>`<li><label class="ln"><input type="checkbox" onchange="${x.f}"><b>${esc(x.t)}</b></label></li>`).join("")}</ul>${L.length>4?`<button class="np-lk m" onclick="go('todo')">외 ${L.length-4}개 더 보기 ›</button>`:""}`:`<div class="np-no">${all.length?"오늘 할 일을 모두 끝냈어요":"아직 할 일이 없어요"}</div>`);
}
/* NOW 줄: 지금 챙길 것 하나. 없으면 숨겨요 */
function now(){
  const c=checks(),u=msgUnreadAll(),s=D.ledger.filter(x=>x.shipDate===today()).length;
  const L=[c&&[`직원이 올린 결과 ${c}건이 확인을 기다려요`,"go('office')"],s&&[`오늘 배송이 ${s}건 있어요`,`hmEv('${today()}')`],u&&[`안 읽은 메시지가 ${u}개 있어요`,"go('messenger')"]].filter(Boolean)[0];
  return L?`<button class="np-now" onclick="${L[1]}"><em>NOW</em><i></i><b>${L[0]}</b>${sv("go",16,2)}</button>`:"";
}
function portal(){
  css();const keep=document.activeElement&&document.activeElement.id==="npQ"; /* 쓰는 중에 화면이 다시 그려져도 커서를 지켜요 */
  const W=window.hmWxApi,u=msgUnreadAll(),dark=!isGlass()&&isDarkNow();
  setTimeout(()=>{if(W)W.load(WXCITY);const i=$("#npQ");if(keep&&i){i.focus({preventScroll:true});i.setSelectionRange(i.value.length,i.value.length)}},0);
  const dt=new Date().toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"});
  return `<div id="npt" class="${dark?"dk":""}"><nav class="np-top" aria-label="홈 위쪽"><span>${dt}</span><div><button class="np-pay" onclick="hmErp('pos')">L POS</button><button class="np-ut" onclick="go('messenger')" aria-label="메신저${u?`, 안 읽음 ${u}개`:""}">${sv("bell",18)}${u?"<i></i>":""}</button></div></nav>
  <section class="np-h"><h1>LINUS</h1><p>검색부터 업무까지, 오늘의 일을 한곳에서</p>
  <div class="np-sw"><form class="np-s" role="search" onsubmit="npSend();return false"><span aria-hidden="true">L</span><input id="npQ" type="search" value="${esc(Q)}" placeholder="무엇을 찾으세요?" aria-label="검색어" role="combobox" aria-expanded="false" aria-controls="npRes" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" oninput="npIn(this.value)" onfocus="npFocus(1)" onblur="npFocus(0)" onkeydown="npKey(event)"><button type="button" id="npX" onmousedown="event.preventDefault()" onclick="npClear()" aria-label="지우기" ${Q?"":"hidden"}>${sv("x",18,2)}</button><button aria-label="검색" onmousedown="event.preventDefault()">${sv("find",22,2.2)}</button></form><div id="npRes" role="listbox" aria-label="검색 결과" hidden></div></div>
  <div class="np-sc">${shorts().map(s=>`<button onclick="${s[2]}"><span style="--c:${s[3]}">${ic(s[0],24)}${s[4]?`<i>${s[4]>99?"99+":s[4]}</i>`:""}</span>${s[1]}</button>`).join("")}</div></section>
  ${now()}<section class="np-f"><article id="npWx">${wx()}</article><article>${news()}</article><article>${shop()}</article></section>
  <section class="np-f two"><article>${plan()}</article><article>${todo()}</article></section></div>`;
}
window.npWeek=()=>{WEEK=WEEK?0:1;wxDraw()};
window.npWx=()=>{window.hmWxApi.load(WXCITY,1)};
window.npMoney=()=>{CFG.homeMoney=CFG.homeMoney?0:1;saveCfg();render()};
const wxDraw=()=>{const e=$("#npWx");if(e)e.innerHTML=wx()};
window.addEventListener("hm-wx",wxDraw);

/* 홈 = 포털(기본) 또는 지도(설정에서 고른 기기만) */
const mapHome=views.home;
views.home=function(){return isAdmin()&&!CFG.homeMap?portal():mapHome.apply(this,arguments)};
views.map=()=>css()||`<div class="mapback"><button class="btn ghost" onclick="setTabK='look';go('settings')">← 설정으로</button></div>${window.hmHome()}`;
window.npHome=v=>{if(v)CFG.homeMap=1;else delete CFG.homeMap;saveCfg();render();toast(v?"이 기기의 홈이 지도로 바뀌었어요":"이 기기의 홈이 검색 화면으로 바뀌었어요")};
window.homeCard=()=>`<div class="card"><h3>🗺️ 배송 분포 지도 <span class="m sub" style="margin:0">${CFG.homeMap?"홈에서 사용 중":"보관 중"}</span></h3><div class="body"><div class="m sub">예전 홈의 지도예요. 배송지 분포, 지역별 순위, 날씨와 7일 일정이 그대로 있어요. 홈으로 되돌리는 것은 이 기기에만 적용돼요.</div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" onclick="go('map')">지도 열기</button><button class="btn ghost" onclick="npHome(${CFG.homeMap?0:1})">${CFG.homeMap?"홈을 검색 화면으로":"홈을 지도로 되돌리기"}</button></div></div></div>`;
const tick=()=>{if(!document.hidden&&page==="home"&&isAdmin()&&!CFG.homeMap&&window.hmWxApi)window.hmWxApi.load(WXCITY)};
setInterval(tick,120000);document.addEventListener("visibilitychange",tick);
if(page==="home"&&me()&&isAdmin())setTimeout(()=>{if(page==="home")render()},0);

function css(){
  if($("#npCss"))return;const s=document.createElement("style");s.id="npCss";s.textContent=`
@font-face{font-family:"NSN";src:url(fonts/nanum-square-neo/Bold.woff2) format("woff2");font-weight:500 700;font-display:swap}
@font-face{font-family:"NSN";src:url(fonts/nanum-square-neo/Heavy.woff2) format("woff2");font-weight:800 900;font-display:swap}
#npt{--g5:#03C75A;--gt:#017a37;--gb:#E0F8EC;--b0:#F4F6F8;--b1:#fff;--b2:#F5F6F7;--l1:#E5E8EB;--l2:#F0F0F0;--l3:#C7C7C7;--t1:#1E1E23;--t2:#555;--t3:#6B6B70;max-width:1080px;margin:0 auto;padding:4px 0 24px;color:var(--t1);letter-spacing:-.015em;font-weight:500;word-break:keep-all}
#npt.dk{--gt:#3ddc84;--gb:#12351f;--b0:#171719;--b1:#242426;--b2:#2e2e31;--l1:#353538;--l2:#303033;--l3:#55555a;--t1:#F2F2F4;--t2:#c9c9ce;--t3:#A0A0A5}
body:has(#npt):not(:has(#npt.dk)){--bg:#F4F6F8;--tx:#1E1E23;--mut:#6B6B70;--card:#fff;--mat:#fff;--mat-nav:#fff;--mat-side:#fff;--mat-sheet:#fff;--sep:rgba(0,0,0,.08);--line:rgba(0,0,0,.08);--fill:rgba(0,0,0,.05);--fill2:rgba(0,0,0,.035);--accent:#018236;--g:#018236;--acc2:#018236;--g-soft:#E0F8EC;background:#F4F6F8;color:#1E1E23;text-shadow:none}
body:has(#npt.dk){--accent:#3ddc84;--g:#3ddc84;--acc2:#3ddc84;--g-soft:rgba(61,220,132,.14);--bg:#171719;background:#171719}
body:has(#npt) #bgph,body:has(#npt) #fab,body:has(#npt) #chatfab,body:has(.mapback) #fab,body:has(.mapback) #chatfab{display:none!important}
#npt button{font:inherit;color:inherit;letter-spacing:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}#npt :is(button,label,a):focus-visible{outline:2px solid #018236;outline-offset:2px;border-radius:8px}#npt.dk :is(button,label,a):focus-visible{outline-color:var(--g5)}
#npt h1,#npt h2,#npt p,#npt ul{margin:0;padding:0;list-style:none}
.np-top{min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px;font-size:14px;font-weight:600;color:var(--t2)}.np-top>div{display:flex;gap:8px}
#npt .np-pay,#npt .np-ut{height:44px;border:1px solid var(--l1);border-radius:99px;background:var(--b1);color:var(--t2)}#npt .np-pay{padding:0 16px;font:800 13px/1 NSN,Pretendard,sans-serif}#npt .np-ut{width:44px;display:grid;place-items:center;position:relative}.np-ut i{position:absolute;top:10px;right:11px;width:8px;height:8px;border-radius:50%;background:#FF3B4E;border:2px solid var(--b1)}
.np-h{margin-top:4px;padding:36px clamp(14px,5vw,64px) 26px;text-align:center;border:1px solid var(--l1);border-radius:12px;background:var(--b1);box-shadow:0 1px 2px rgba(0,0,0,.04)}
#npt .np-h h1{color:var(--g5);font:900 clamp(40px,7vw,56px)/1 NSN,Pretendard,sans-serif;letter-spacing:-.06em}#npt .np-h>p{margin:12px 0 20px;color:var(--t3);font-size:14px;font-weight:600}
.np-sw{position:relative;width:min(650px,100%);margin:0 auto;text-align:left}.np-s{height:58px;display:flex;align-items:center;gap:4px;padding:0 7px 0 20px;background:var(--b1);border:2px solid var(--g5);border-radius:99px;box-shadow:0 8px 24px rgba(3,199,90,.12);box-sizing:border-box}.np-s:focus-within{box-shadow:0 0 0 3px rgba(3,199,90,.25),0 8px 24px rgba(3,199,90,.16)}
.np-s>span{color:var(--g5);font:900 21px/1 NSN,sans-serif}#npt .np-s input{flex:1;min-width:0;width:auto;height:50px;margin:0;padding:0 8px;border:0!important;background:none!important;box-shadow:none!important;outline:0;color:var(--t1)!important;font:600 17px/1.3 Pretendard,sans-serif;appearance:none;-webkit-appearance:none}#npt .np-s input::placeholder{color:var(--t3);opacity:1}#npt .np-s input::-webkit-search-cancel-button{display:none}
#npt .np-s button{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:50%;color:var(--g5)}#npt .np-s button[hidden]{display:none}#npt #npX{color:var(--t3);width:36px}
#npRes{position:absolute;left:0;right:0;top:66px;z-index:20;max-height:min(420px,55vh);overflow:auto;background:var(--b1);border:1px solid var(--l1);border-radius:16px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.16)}#npRes[hidden]{display:none}#npRes>div{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 10px;border-radius:10px;cursor:pointer;font-size:14px}#npRes>div.on,#npRes>div:hover{background:var(--b2)}#npRes em{flex:none;min-width:46px;text-align:center;font:700 11px/20px NSN,Pretendard,sans-serif;color:var(--gt);background:var(--gb);border-radius:4px;padding:0 5px;box-sizing:border-box}#npRes em.w{color:var(--t2);background:var(--b2);box-shadow:inset 0 0 0 1px var(--l1)}#npRes b{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#npRes span{flex:none;font-size:12px;color:var(--t3)}
.np-sc{width:min(760px,100%);margin:26px auto 0;display:grid;grid-template-columns:repeat(8,1fr);gap:14px 6px}#npt .np-sc button{text-align:center;font-size:12.5px;font-weight:700;white-space:nowrap;min-width:0}.np-sc span{position:relative;width:48px;height:48px;margin:0 auto 7px;display:grid;place-items:center;border-radius:14px;color:var(--c);background:var(--b2);border:1px solid var(--l2);transition:transform .2s cubic-bezier(.4,0,.2,1)}#npt.dk .np-sc span{filter:brightness(1.25)}.np-sc i{position:absolute;top:-6px;right:-8px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:99px;background:#D9263A;color:#fff;font:700 11px/20px Pretendard,sans-serif}
#npt .np-now{width:100%;min-height:50px;margin-top:14px;padding:8px 16px;display:flex;align-items:center;gap:9px;background:var(--b1);border:1px solid var(--l1);border-radius:12px;font-size:14px;box-sizing:border-box}.np-now em{font:900 13px/1 NSN,sans-serif;color:var(--gt)}.np-now i{width:6px;height:6px;border-radius:50%;background:#FF3B4E;flex:none}.np-now b{flex:1;font-weight:700;min-width:0}.np-now svg{color:var(--t3);flex:none}
.np-f{margin-top:14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.np-f.two{grid-template-columns:repeat(2,minmax(0,1fr))}.np-f article{min-width:0;padding:18px 20px;border:1px solid var(--l1);border-radius:12px;background:var(--b1);box-shadow:0 1px 2px rgba(0,0,0,.04)}
.np-hd{display:flex;align-items:center;gap:8px;min-height:32px}#npt h2{font:800 17px/1.3 NSN,Pretendard,sans-serif;color:var(--t1);letter-spacing:-.02em}#npt .np-lk{color:var(--t3);font-size:13px;font-weight:700;padding:8px 0}#npt .np-hd .np-lk{margin-left:auto;white-space:nowrap}#npt .np-lk.m{padding:10px 0 0}
.np-tag{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:4px;border:1px solid var(--l1);font-size:12px;font-weight:700;color:var(--t2);white-space:nowrap;box-sizing:border-box}.np-tag.g{background:var(--gb);color:var(--gt);border:0}.np-tag.s{background:#018236;color:#fff;border:0}.np-tag.r{background:#FFE5E5;color:#B3151F;border:0}
.np-wm{display:flex;align-items:center;gap:16px;margin:16px 0 18px}.np-wi{width:70px;height:70px;border-radius:50%;display:grid;place-items:center;flex:none;color:#4c6a8a;background:#e8eff6}.np-wi.sun,.np-wi.part{color:#a86a00;background:#FFF1BF}.np-wm strong{font:800 42px/1 NSN,Pretendard,sans-serif;letter-spacing:-.04em}#npt .np-wm p{margin-top:8px;color:var(--t3);font-size:14px;font-weight:600}.np-wt{padding-top:14px;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid var(--l2)}#npt .np-nx{margin-top:12px;font-size:13px;color:var(--t2)}.np-src{display:block;margin-top:12px;font-size:11px;color:var(--t3)}#npt .np-src a{color:inherit}
.np-wk{display:grid;grid-template-columns:repeat(7,1fr);padding-top:14px;border-top:1px solid var(--l2);text-align:center;font-size:12px}.np-wk small,.np-wk b,.np-wk span{display:block;font-size:12px}.np-wk svg{margin:6px auto;color:var(--t2)}.np-wk span{color:var(--t3)}
#npt article ul{margin-top:8px}#npt article li{border-bottom:1px solid var(--l2)}#npt article li:last-child{border:0}#npt article li>button{display:block;width:100%;padding:10px 0;min-height:44px}#npt article li b{display:block;font-size:14px;font-weight:650;line-height:1.45;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#npt article li small{display:block;margin-top:2px;font-size:12px;color:var(--t3)}#npt article li .ln{display:flex;align-items:center;gap:12px;min-height:46px;padding:4px 0;cursor:pointer}.ln time{flex:none;min-width:40px;font:700 13px/1 Pretendard,sans-serif;color:var(--gt)}#npt .ln b{flex:1;min-width:0}#npt .ln input{width:22px!important;height:22px!important;min-width:22px;margin:0;padding:0;flex:none;appearance:none;-webkit-appearance:none;box-sizing:border-box;border:2px solid #8a8a90!important;border-radius:6px!important;background:transparent!important}#npt .ln input:checked{background:#018236!important;border-color:#018236!important}
.np-hero{margin-top:14px;padding:16px;border-radius:8px;color:#fff;background:linear-gradient(135deg,#018a3e,#015D26);display:flex;align-items:center;gap:8px}.np-hero>div{flex:1;min-width:0}.np-hero small,.np-hero span{display:block;font-size:12.5px;font-weight:600}.np-hero strong{display:block;font:800 23px/1.3 NSN,Pretendard,sans-serif;margin:3px 0 5px}#npt .np-hero button{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.16)}#npt .np-hero button[aria-pressed=true]{background:rgba(255,255,255,.34)}
.np-pr{margin-top:14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#npt .np-pr button{min-width:0}.np-pr span{display:grid;place-items:center;height:58px;border-radius:8px;color:#3d5a47;background:linear-gradient(145deg,#E4EEE6,#B9D2C1)}.np-pr button:nth-child(2) span{color:#7a4a30;background:linear-gradient(145deg,#F8E6DB,#E3BCA5)}.np-pr button:nth-child(3) span{color:#3c5280;background:linear-gradient(145deg,#E1E9F8,#B0C3E4)}.np-pr b{display:block;margin-top:6px;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.np-pr small{font-size:11.5px;color:var(--t3)}
.np-no{padding:18px 0 8px;font-size:14px;line-height:1.65;color:var(--t3)}.mapback{margin:0 0 10px}
@media(hover:hover){.np-sc button:hover span{transform:translateY(-2px)}#npt li>button:hover b,#npt .np-lk:hover{color:var(--gt)}#npt .np-now:hover{border-color:var(--l3)}}
@media(prefers-reduced-motion:reduce){.np-sc span{transition:none}}
@media(max-width:1180px){.np-f:not(.two){grid-template-columns:repeat(2,minmax(0,1fr))}.np-f:not(.two) article:nth-child(3){grid-column:1/-1}}
@media(max-width:720px){.np-h{padding:28px 12px 20px}.np-sc{grid-template-columns:repeat(4,1fr);gap:16px 4px}.np-f,.np-f.two,.np-f:not(.two){grid-template-columns:minmax(0,1fr);gap:10px}.np-f{margin-top:10px}#npt .np-now{margin-top:10px}.np-f article{padding:16px}.np-s{height:54px;padding-left:17px}#npRes{top:61px}}
`;document.head.appendChild(s);
}
})();
