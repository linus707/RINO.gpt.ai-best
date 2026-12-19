/* ════════ AI 스튜디오 홈 v2 (기업형 사무실) ════════
   설계: docs/AI스튜디오_기획서.md
   · 위: 회사 헤더 + 현황 지표(가동 직원·진행·확인 필요·완료)
   · 왼쪽: 팀장 영환 지시창(받는 사람 선택 → 편지 전달 → ▶ 시작)
   · 가운데: 한 층짜리 사무실 — 팀 구역·책상·라운지·결재 줄. 직원은 상태에 따라 걸어 다녀요
       쉬는 중=라운지 산책 / 지시 도착=자리 대기 / 일하는 중=책상 타이핑 / 확인 필요=팀장 결재 줄
   · 오른쪽: 업무 보드(확인 필요 → 진행 → 시작 대기 → 완료)  · 아래: 활동 기록
   index.html 의 전역(D, save, render, esc, go, vtasks, dispatchTask, startNow, mCan, isAdmin, CFG …)을 그대로 써요. */
(function(){
"use strict";
const $=s=>document.querySelector(s);
let SEL="younghwan",DRAFT="",DUE="",BUSY=0;

/* 사무실 배치 (가로·세로 %) */
const ZONES=[
 ["기획총괄팀",2,3,36,37,"#ffe3ec"],["콘텐츠팀",40,3,28,37,"#fff0d6"],["마케팅팀",70,3,28,37,"#e9e3ff"],
 ["고객응대팀",2,61,18,36,"#dff5ea"],["수익사업팀",22,61,18,36,"#fde4d4"],["경영지원팀",42,61,18,36,"#e4eefb"],["신사업·법규팀",62,61,18,36,"#f1e6f7"],
 ["완성 보관함",82,61,16,36,"#e6f0ff"]];
const DESK={younghwan:[10,22],naru:[28,22],giho:[48,22],harin:[60,22],jisu:[78,22],daon:[90,22],siyeon:[11,82],yujin:[31,82],mina:[51,82],bizsetup:[71,82]};
const LOUNGE=[[14,50],[30,52],[50,49],[66,52],[84,50],[40,47],[58,53]];
const SKIN=["#f2c9a5","#e8b48f","#f6d5b8","#d9a07c"],HAIR=["#3b2a20","#1f1a2e","#5a3a28","#2b2b2b","#7a4b2a"],
 CLO={younghwan:"#c8553d",naru:"#5856d6",giho:"#ff9500",harin:"#e8a46a",jisu:"#af52de",daon:"#8e7cf0",siyeon:"#34c759",yujin:"#e5762f",mina:"#3b82c4",bizsetup:"#a05cc0"};
const POS={},TGT={},LASTMOVE={};  /* 직원별 현재 위치·목표 (다시 그려도 유지) */

const A=()=>D.set.agents||[];
const byId=id=>A().find(a=>a.agent===id);
const byName=n=>A().find(a=>a.name===n);
const myTasks=n=>vtasks().filter(t=>t.who===n);
function state(a){
  const open=myTasks(a.name).filter(t=>!t.done);
  if(open.some(t=>t.res))return ["check","확인 필요"];
  if(open.some(t=>t.startAt))return ["work","일하는 중"];
  if(open.length)return ["wait","지시 도착"];
  return ["rest","쉬는 중"];
}
const tState=t=>t.done?["done","완료"]:t.res?["check","확인 필요"]:t.startAt?["work","진행 중"]:["wait","시작 대기"];
const curTitle=a=>{const t=myTasks(a.name).find(x=>!x.done);return t?(t.title||"").slice(0,10):""};
const ago=ts=>{const m=Math.max(0,Math.round((Date.now()-ts)/60000));return m<1?"방금":m<60?m+"분 전":m<1440?Math.round(m/60)+"시간 전":Math.round(m/1440)+"일 전"};

function css(){
  if($("#aihCss"))return;
  const s=document.createElement("style");s.id="aihCss";
  s.textContent=`
#aih{--ink:#1f2430;--brand:#c8553d;display:grid;grid-template-columns:270px minmax(0,1fr) 270px;gap:14px;align-items:start}
#aih>div{min-width:0}#aih .pn{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:none}
#aih .hdr{grid-column:1/-1;display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:18px;padding:16px 20px}
#aih .hdr h1{margin:0;font-size:19px;font-weight:800;letter-spacing:-.2px}#aih .hdr .sb{font-size:12px;color:var(--mut);margin-top:2px}
#aih .kpi{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap}
#aih .kpi div{background:var(--fill2);border-radius:12px;padding:7px 16px;text-align:center;min-width:68px}
#aih .kpi b{display:block;font-size:20px;color:var(--ink)}#aih .kpi span{font-size:11px;color:var(--mut)}
#aih .kpi .hot{background:#fff1e0}#aih .kpi .hot b{color:#e07b00}
#aih h2{font-size:16px;margin:0 0 8px}
#aih .who{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#aih .who .av{width:42px;height:42px;border-radius:50%;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800}
#aih .say{background:var(--fill2);border-radius:14px;padding:11px;font-size:13px;line-height:1.6;color:var(--mut)}
#aih select,#aih textarea,#aih input[type=date]{width:100%;border:1px solid var(--line);border-radius:12px;padding:9px;font:inherit;background:var(--card);color:var(--tx);box-sizing:border-box}
#aih textarea{resize:vertical;margin:8px 0}#aih select,#aih textarea,#aih input[type=date]{background:#fff;color:#1f2430}#aih textarea::placeholder{color:#a0a6b3}#aih a{color:#c8553d}
#aih .chip{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:12px;margin:0 4px 4px 0;cursor:pointer;background:#fff;color:var(--mut)}
#aih .go{width:100%;border:0;border-radius:12px;padding:11px;background:var(--brand);color:#fff;font:inherit;font-weight:800;cursor:pointer}
#aih .go.sub2{margin-top:6px;background:var(--fill);color:var(--tx);font-weight:600}#aih .go:disabled{opacity:.5}
/* 깔끔한 밝은 화면: 홈이 보이는 동안 배경 사진·눈 효과를 끄고 밝은 색으로 */
body:has(#aih){--bg:#f5f6f8;--tx:#1f2430;--mut:#7a8190;--card:#fff;--mat:#fff;--mat-nav:#fff;--mat-side:#fff;--mat-sheet:#fff;--sep:rgba(0,0,0,.08);--line:rgba(0,0,0,.08);--fill:rgba(0,0,0,.05);--fill2:rgba(0,0,0,.035);--accent:#c8553d;--g:#c8553d;--acc2:#c8553d;background:#f5f6f8;color:#1f2430;text-shadow:none}
body:has(#aih) #bgph{display:none}
body:has(#aih) .card,body:has(#aih) .stat,body:has(#aih) .item{border:1px solid rgba(0,0,0,.08)!important;box-shadow:none!important;-webkit-backdrop-filter:none;backdrop-filter:none;background:#fff}
/* 사무실 */
#aih .office{position:relative;width:100%;aspect-ratio:16/11;min-height:0;background:#fafaf8;border-radius:18px;border:1px solid var(--line);overflow:hidden}
#aih .zone{position:absolute;border-radius:14px;border:0;color:#2b2230;opacity:.92}
#aih .zone span{position:absolute;top:6px;left:10px;font-size:12px;font-weight:800;opacity:.8}
#aih .lounge{position:absolute;left:2%;right:2%;top:43%;height:15%;border-radius:14px;background:#f0ede6;color:#9a8f7b;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:space-between;padding:0 18px;box-sizing:border-box}
#aih .prop{position:absolute;transform:translate(-50%,-50%);font-size:22px;line-height:1;pointer-events:none}
#aih .vaultbox{cursor:pointer}
#aih .vaultbox big{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);font-size:36px}
#aih .vaultbox em{position:absolute;bottom:8px;left:0;right:0;text-align:center;font-style:normal;font-size:11px;font-weight:700}
#aih .ch{position:absolute;width:62px;margin:-52px 0 0 -31px;text-align:center;cursor:pointer;transition:left var(--dur,2.5s) linear,top var(--dur,2.5s) linear;z-index:3}
#aih .ch svg{width:46px;height:52px;display:block;margin:0 auto;transition:transform .3s}
#aih .ch.face-l svg{transform:scaleX(-1)}
#aih .ch.walk svg{animation:aihwk .34s ease-in-out infinite}
#aih .ch .nn{font-size:11px;font-weight:800;color:#2b2230;background:rgba(255,255,255,.85);border-radius:99px;display:inline-block;padding:0 7px;margin-top:-2px}
#aih .ch.sel .nn{background:var(--ink);color:#fff}
#aih .ch .bub{position:absolute;top:-16px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:10px;font-weight:800;border-radius:99px;padding:2px 8px;background:#fff;border:1px solid var(--line);color:#8a8f9c}
#aih .ch.work .bub{color:var(--brand)}#aih .ch.wait .bub{color:#6b4cf0}
#aih .ch.check .bub{background:#ff9500;border-color:#ff9500;color:#fff;animation:aihp 1s ease-in-out infinite}
#aih .ch.work svg:not(.x){animation:aihtp .3s steps(2) infinite}
#aih .ch.walk.work svg{animation:aihwk .34s ease-in-out infinite}
#aih .ch .task{font-size:9px;color:#5b5163;max-width:84px;margin:0 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#aih .ch .zz{position:absolute;right:-2px;top:2px;font-size:10px;font-weight:800;color:#8a7a9a;animation:aihz 2.4s ease-in infinite}
#aih .env{position:absolute;z-index:9;font-size:22px;pointer-events:none;animation:aihf 1.1s ease-in forwards}
/* 보드 */
#aih .col{margin-top:10px}#aih .col h3{margin:0 0 4px;font-size:12px;display:flex;justify-content:space-between;align-items:center}
#aih .tag{font-size:10px;padding:2px 8px;border-radius:99px;color:#fff}
#aih .tag.work{background:var(--brand)}#aih .tag.wait{background:#6b4cf0}#aih .tag.check{background:#ff9500}#aih .tag.done{background:#34c759}
#aih .tk{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin-top:6px;cursor:pointer;background:#fff;font-size:13px}
#aih .tk b{display:block}#aih .tk .m2{font-size:11px;color:var(--mut);margin-top:2px}
#aih .tk .st{margin-top:5px;border:0;border-radius:99px;padding:3px 10px;font:inherit;font-size:11px;font-weight:700;background:var(--brand);color:#fff;cursor:pointer}
#aih .log{grid-column:1/-1}#aih .log div{font-size:12px;color:var(--mut);padding:3px 0}#aih .log b{color:var(--tx)}
@keyframes aihwk{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-4px) rotate(3deg)}}
@keyframes aihtp{0%{transform:translateY(0)}100%{transform:translateY(-2px)}}
@keyframes aihp{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.1)}}
@keyframes aihz{0%{opacity:0;transform:translateY(6px)}30%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@keyframes aihf{0%{transform:translate(0,0) scale(.8);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1.1);opacity:0}}
@media(max-width:1150px){#aih{grid-template-columns:1fr}#aih .office{order:1}#aih .pn.l{order:2}#aih .pn.r{order:3}}
@media(max-width:620px){#aih .office{aspect-ratio:4/5}#aih .ch{width:50px;margin-left:-25px}#aih .ch svg{width:36px;height:42px}#aih .ch .task{display:none}}
`;
  document.head.appendChild(s);
}

function face(a,i){
  const id=a.agent,sk=SKIN[i%4],hr=HAIR[i%5],cl=CLO[id]||"#888",st=state(a)[0];
  const eye=st==="rest"?'<path d="M21 26q3 2 6 0M33 26q3 2 6 0" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>':'<circle cx="24" cy="26" r="2.2" fill="#333"/><circle cx="36" cy="26" r="2.2" fill="#333"/>';
  const mouth=st==="check"?'<ellipse cx="30" cy="34" rx="3" ry="3.4" fill="#c0392b"/>':'<path d="M25 33q5 4 10 0" stroke="#c0392b" stroke-width="2" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 60 66"><rect x="12" y="44" width="36" height="22" rx="11" fill="${cl}"/><circle cx="30" cy="27" r="19" fill="${sk}"/><path d="M11 25a19 19 0 0 1 38 0q-10-9-19-6-9-3-19 6z" fill="${hr}"/>${eye}${mouth}<circle cx="19" cy="31" r="3" fill="#ff9aa2" opacity=".5"/><circle cx="41" cy="31" r="3" fill="#ff9aa2" opacity=".5"/></svg>`;
}

/* 직원이 갈 곳 정하기 */
function target(a,idx){
  const s=state(a)[0],d=DESK[a.agent]||[50,50];
  if(s==="work"||s==="wait")return d;
  if(s==="check"){const b=DESK.younghwan;return [b[0]+8+(idx%4)*5,b[1]+18+(idx>3?6:0)]}
  const cur=TGT[a.agent],stay=cur&&LOUNGE.some(p=>p[0]===cur[0]&&p[1]===cur[1])&&Math.random()<.45;
  return stay?cur:LOUNGE[Math.floor(Math.random()*LOUNGE.length)];
}
function place(el,a,idx,instant){
  const s=state(a)[0],t=target(a,idx),p=POS[a.agent]||(POS[a.agent]=[...(DESK[a.agent]||[50,50])]);
  TGT[a.agent]=t;
  const dist=Math.hypot(t[0]-p[0],t[1]-p[1]);
  if(dist<.5){el.classList.remove("walk");return}
  const dur=instant?0:Math.max(.6,dist*.085);
  el.style.setProperty("--dur",dur+"s");
  el.classList.toggle("face-l",t[0]<p[0]);
  el.classList.add("walk");el.style.left=t[0]+"%";el.style.top=t[1]+"%";
  POS[a.agent]=[...t];
  clearTimeout(LASTMOVE[a.agent]);LASTMOVE[a.agent]=setTimeout(()=>{el.classList.remove("walk")},dur*1000+80);
}
function chHtml(a,i){
  const s=state(a),p=POS[a.agent]||(POS[a.agent]=[...(DESK[a.agent]||[50,50])]),ct=s[0]!=="rest"?curTitle(a):"";
  return `<div class="ch ${s[0]} ${a.agent===SEL?"sel":""}" id="ch-${a.agent}" style="left:${p[0]}%;top:${p[1]}%" onclick="aihPick('${a.agent}')"><span class="bub">${s[1]}</span>${s[0]==="rest"?'<span class="zz">z z</span>':""}${face(a,i)}<div class="nn">${esc(a.name)}</div>${ct?`<div class="task">${esc(ct)}</div>`:""}</div>`;
}

function office(){
  const zones=ZONES.map(z=>z[0]==="완성 보관함"
   ?`<div class="zone vaultbox" style="left:${z[1]}%;top:${z[2]}%;width:${z[3]}%;height:${z[4]}%;background:${z[5]}" onclick="go('contents')"><span>${z[0]}</span><big>🗂️</big><em>${(D.contents||[]).length}개 · 누르면 컨텐츠</em></div>`
   :`<div class="zone" style="left:${z[1]}%;top:${z[2]}%;width:${z[3]}%;height:${z[4]}%;background:${z[5]}"><span>${z[0]}</span></div>`).join("");
  const desks=Object.values(DESK).map(d=>`<div class="prop" style="left:${d[0]}%;top:${d[1]+4}%">🖥️</div>`).join("");
  const props=[["🛋️",14,51],["☕",50,50],["🪴",84,51],["📚",8,10],["🪴",95,45]].map(p=>`<div class="prop" style="left:${p[1]}%;top:${p[2]}%">${p[0]}</div>`).join("");
  return `<section class="office" id="aihOffice">${zones}<div class="lounge"><span>🛋️ 라운지 · 휴게</span><span>결재 줄은 영환 책상 앞</span></div>${desks}${props}${A().map((a,i)=>chHtml(a,i)).join("")}</section>`;
}

function header(){
  const all=vtasks().filter(t=>byName(t.who)),c={work:0,wait:0,check:0,done:0};
  all.forEach(t=>c[tState(t)[0]]++);
  const on=A().filter(a=>state(a)[0]!=="rest").length;
  return `<div class="hdr"><div><h1>LINUS COMPANY · AI 스튜디오</h1><div class="sb">${new Date().toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"short"})} · 직원 ${A().length}명 · 마지막 갱신 ${stampHM(Date.now())}</div></div>
   <div class="kpi"><div><b>${on}/${A().length}</b><span>근무 중</span></div><div><b>${c.wait+c.work}</b><span>진행</span></div><div class="${c.check?"hot":""}"><b>${c.check}</b><span>확인 필요</span></div><div><b>${c.done}</b><span>완료</span></div></div></div>`;
}

function commander(){
  const cur=byId(SEL)||A()[0],lead=byId("younghwan");
  const chips=["오늘 할 일 정리해줘","[트립] 카드뉴스 한 편 만들어줘","[슬립] 블로그 초고 써줘","이번 주 인스타 성과 분석해줘"];
  return `<aside class="pn l"><div class="who"><div class="av">${esc((lead&&lead.name)||"영환")}</div><div><b>팀장 ${esc((lead&&lead.name)||"영환")}</b><div class="m sub" style="margin:0">지시 데스크</div></div></div>
  <div class="say">대표님, 맡기실 일을 적어 주세요. 사무실의 직원을 누르면 그 직원에게 바로 지시해요. 발행·결제·가격은 대표님이 직접 확인해요.</div>
  <div class="m sub" style="margin:12px 0 4px">받는 사람</div>
  <select onchange="aihPick(this.value)">${A().map(a=>`<option value="${a.agent}" ${a.agent===SEL?"selected":""}>${esc(a.name)} · ${esc(a.dept)}</option>`).join("")}</select>
  <div style="margin-top:8px">${chips.map(x=>`<span class="chip" onclick="aihChip(this)">${esc(x)}</span>`).join("")}</div>
  <textarea id="aihMsg" rows="5" placeholder="${esc(cur?cur.name:"")}에게 지시할 내용 (Ctrl+Enter 로 보내기)" oninput="aihDraft(this.value)" onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();aihSend(1)}">${esc(DRAFT)}</textarea>
  <div class="row" style="gap:6px;align-items:center;margin-bottom:8px"><span class="m sub" style="margin:0;white-space:nowrap">마감</span><input id="aihDue" type="date" value="${esc(DUE)}" onchange="aihDueSet(this.value)"></div>
  <button class="go" ${BUSY?"disabled":""} onclick="aihSend(1)">${BUSY?"보내는 중…":(mCan()?"▶ 보내고 바로 시작":"보내기")}</button>
  ${mCan()?`<button class="go sub2" ${BUSY?"disabled":""} onclick="aihSend(0)">보내기만 (시작은 나중에)</button>`:""}
  <div class="m sub" style="margin-top:8px"><a href="javascript:void(0)" onclick="aihChatPage()">고급 지시(첨부·모드) ›</a> · <a href="javascript:void(0)" onclick="aihClassic()">기존 홈 보기</a></div></aside>`;
}

function board(){
  const all=vtasks().filter(t=>byName(t.who)),can=!!(CFG.repoWToken&&instrRepo());
  const cols=[["check","확인 필요"],["work","진행 중"],["wait","시작 대기"],["done","완료"]];
  return `<aside class="pn r"><h2>업무 보드</h2>`+cols.map(([k,l])=>{
    const L=all.filter(t=>tState(t)[0]===k).slice(0,k==="done"?3:6);
    return `<div class="col"><h3><span>${l}</span><span class="tag ${k}">${all.filter(t=>tState(t)[0]===k).length}</span></h3>`+(L.map(t=>`<div class="tk" onclick="aihPickName('${encodeURIComponent(t.who)}')"><b>${esc((t.title||"").slice(0,26))}</b><div class="m2">${esc(t.who)} · ${ago(t.u||t.at||Date.now())}</div>${k==="wait"&&can?`<button class="st" onclick="event.stopPropagation();aihStart('${t.id}')">▶ 지금 시작</button>`:""}${t.res&&!t.done?`<button class="st" style="background:#ff9500" onclick="event.stopPropagation();openDoc('${sid(t.res)}')">📄 결과 보기</button>`:""}</div>`).join("")||'<div class="m sub" style="margin:4px 0 0">없음</div>')+`</div>`;
  }).join("")+`</aside>`;
}

function logbox(){
  const logs=vtasks().filter(t=>byName(t.who)).slice().sort((a,b)=>(b.u||b.at||0)-(a.u||a.at||0)).slice(0,6);
  return `<div class="pn log"><h2>📋 활동 기록</h2>${logs.map(t=>{const s=tState(t);return `<div><b>${esc(t.who)}</b> ${s[0]==="done"?"작업 완료":s[0]==="check"?"결과 도착 · 확인 대기":s[0]==="work"?"작업 시작":"지시 받음"} — ${esc((t.title||"").slice(0,30))} · ${ago(t.u||t.at||Date.now())}</div>`}).join("")||"<div>아직 기록이 없어요</div>"}</div>`;
}

function studioHome(){
  css();
  return `<div id="aih">${header()}${commander()}<div>${office()}</div>${board()}${logbox()}</div>`;
}

/* 렌더 뒤: 직원 이동 시작 + 주기적으로 다시 배치 */
function after(){
  if(!$("#aihOffice"))return;
  A().forEach((a,i)=>{const el=$("#ch-"+a.agent);if(el)requestAnimationFrame(()=>place(el,a,i,false))});
}
const _render=window.render;
window.render=function(k){_render.call(this,k);if(page==="home")after()};
setInterval(()=>{
  if(document.hidden||page!=="home"||!$("#aihOffice"))return;
  A().forEach((a,i)=>{const el=$("#ch-"+a.agent);if(!el)return;
    const s=state(a)[0];if(s==="rest")place(el,a,i,false); else if((POS[a.agent]||[])[0]!==(target(a,i))[0])place(el,a,i,false)});
},4000);

/* 전역 핸들러 */
window.aihPick=id=>{SEL=id;render()};
window.aihPickName=n=>{const a=byName(decodeURIComponent(n));if(a){SEL=a.agent;render()}};
window.aihDraft=v=>{DRAFT=v};
window.aihDueSet=v=>{DUE=v};
window.aihChip=el=>{DRAFT=el.textContent;render();const t=$("#aihMsg");if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}};
window.aihClassic=()=>{CFG.aiHome=0;saveCfg();render()};
window.aihOn=()=>{CFG.aiHome=1;saveCfg();render()};
window.aihChatPage=()=>{const a=byId(SEL);if(a)chatWho=a.name;if(DRAFT)chatDraft=DRAFT;go("chat")};
function fly(id){
  const h=$("#aihOffice"),a=$("#ch-younghwan"),b=$("#ch-"+id);if(!h||!a||!b)return;
  const hr=h.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
  const e=document.createElement("div");e.className="env";e.textContent="📨";
  e.style.left=(ar.left-hr.left+ar.width/2-10)+"px";e.style.top=(ar.top-hr.top)+"px";
  e.style.setProperty("--dx",(br.left-ar.left)+"px");e.style.setProperty("--dy",(br.top-ar.top)+"px");
  h.appendChild(e);setTimeout(()=>e.remove(),1200);
}
window.aihStart=async id=>{await startNow(id);render()};
window.aihSend=async go=>{
  if(BUSY)return;
  const a=byId(SEL),txt=(($("#aihMsg")||{}).value||"").trim();
  if(!a)return;if(!txt){alert("지시 내용을 써 주세요");return}
  fly(a.agent);BUSY=1;
  try{
    await dispatchTask(a.name,txt,DUE||"","",1,1,[]);DRAFT="";DUE="";
    const nt=D.tasks[0];if(go&&mCan()&&nt&&nt.who===a.name&&!nt.startAt)await startNow(nt.id);
  }catch(e){alert("보내지 못했어요: "+(e&&e.message||e))}
  BUSY=0;render();
};

/* 홈 연결: 관리자 + AI 직원이 있을 때만. 아래 계정·동기화·자료실 카드는 그대로 */
const _home=views.home;
views.home=function(){
  if(typeof isAdmin==="function"&&isAdmin()&&A().length&&CFG.aiHome!==0)
    return studioHome()+`${acctHomeCard()}${syncCard()}${cloudHomeCard()}`;
  return _home.apply(this,arguments);
};
/* 홈을 보는 동안 30초마다 지시함 결과 확인 */
setInterval(()=>{if(document.hidden||page!=="home"||!isAdmin())return;if(typeof pollResults==="function")pollResults(true)},30000);
})();
