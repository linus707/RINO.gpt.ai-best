/* ════════ AI 스튜디오 홈 ════════
   관리자 홈을 '직원들이 일하는 건물' 단면도로 보여줘요.
   · 왼쪽: 작업 현황(전체·진행·확인 필요·완료) + 최근 작업
   · 가운데: 팀별 방 + 직원 캐릭터 (일하는 중 / 쉬는 중 / 확인 필요 말풍선, 누르면 그 직원 선택)
   · 오른쪽: 팀장 영환에게 새 작업 맡기기 (선택한 직원에게 바로 지시 → 업무 저장 + 지시함)
   index.html 의 전역(D, save, render, esc, go, vtasks, openCnt, dispatchTask, isAdmin, CFG …)을 그대로 써요. */
(function(){
"use strict";
const $=s=>document.querySelector(s);
let SEL="younghwan",DRAFT="",DUE="",BUSY=0,STA="all";

/* 건물 배치: [층, 방 이름, 직원 agent id 목록, 가로 칸수(전체 12칸), 방 색] */
const FLOORS=[
 [["기획총괄실",["younghwan","naru"],8,"#ffe3ec"],["완성 보관함",[],4,"#e6f0ff","vault"]],
 [["콘텐츠실",["giho","harin"],4,"#fff0d6"],["마케팅실",["jisu","daon"],4,"#e9e3ff"],["고객응대실",["siyeon"],4,"#dff5ea"]],
 [["수익사업실",["yujin"],4,"#fde4d4"],["경영지원실",["mina"],4,"#e4eefb"],["신사업·법규실",["bizsetup"],4,"#f1e6f7"]]
];
const SKIN=["#f2c9a5","#e8b48f","#f6d5b8","#d9a07c"],HAIR=["#3b2a20","#1f1a2e","#5a3a28","#2b2b2b","#7a4b2a"],CLO={younghwan:"#c8553d",naru:"#5856d6",giho:"#ff9500",harin:"#e8a46a",jisu:"#af52de",daon:"#8e7cf0",siyeon:"#34c759",yujin:"#e5762f",mina:"#3b82c4",bizsetup:"#a05cc0"};

const A=()=>D.set.agents||[];
const byId=id=>A().find(a=>a.agent===id);
const myTasks=n=>vtasks().filter(t=>t.who===n);
function state(a){
  const T=myTasks(a.name),open=T.filter(t=>!t.done);
  if(open.some(t=>t.res))return ["check","확인 필요"];
  if(open.some(t=>t.startAt))return ["work","일하는 중"];
  if(open.length)return ["wait","지시 도착 "+open.length];
  return ["rest","쉬는 중"];
}
function taskState(t){if(t.done)return["done","완료"];if(t.res)return["check","확인 필요"];if(t.startAt)return["work","진행 중"];return["wait","시작 대기"]}
const curTitle=a=>{const t=myTasks(a.name).find(x=>!x.done);return t?(t.title||"").slice(0,9):""};
const ago=ts=>{const m=Math.max(0,Math.round((Date.now()-ts)/60000));return m<1?"방금":m<60?m+"분 전":m<1440?Math.round(m/60)+"시간 전":Math.round(m/1440)+"일 전"};

function css(){
  if($("#aihCss"))return;
  const s=document.createElement("style");s.id="aihCss";
  s.textContent=`
#aih{display:grid;grid-template-columns:270px minmax(0,1fr) 320px;gap:16px;align-items:start}
#aih .pn{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:16px;box-shadow:0 6px 24px rgba(0,0,0,.05)}
#aih h2{font-size:18px;margin:0 0 2px}
#aih .dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:3px}
#aih .stt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0}
#aih .stt button{border:0;border-radius:12px;padding:8px 2px;background:var(--fill2);color:var(--tx);cursor:pointer;font:inherit}
#aih .stt button b{display:block;font-size:20px}#aih .stt button span{font-size:11px;color:var(--mut)}
#aih .stt button.on{background:#2b2230;color:#fff}#aih .stt button.on span{color:#d8cfe0}
#aih .newb{width:100%;border:2px dashed var(--make);background:transparent;color:var(--make);border-radius:14px;padding:10px;font:inherit;font-weight:700;cursor:pointer;margin-bottom:10px}
#aih .tk{border:1px solid var(--line);border-radius:14px;padding:10px;margin-top:8px;cursor:pointer;background:var(--card)}
#aih .tk .t1{display:flex;justify-content:space-between;gap:6px;font-weight:700;font-size:14px}
#aih .tk .t2{font-size:12px;color:var(--mut);margin-top:4px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#aih .tag{font-size:11px;padding:2px 8px;border-radius:99px;color:#fff;white-space:nowrap;align-self:flex-start}
#aih .tag.work{background:var(--make)}#aih .tag.check{background:#ff9500}#aih .tag.done{background:var(--done)}
#aih .bar{display:flex;gap:4px;margin-top:6px}#aih .bar i{height:5px;flex:1;border-radius:3px;background:var(--fill)}
#aih .house{background:linear-gradient(#cfe6ff,#f6e6f5 55%,#cfe9c9 56%);border-radius:26px;padding:14px 14px 0;overflow:hidden;position:relative}
#aih .roof{height:46px;margin:0 8% -2px;background:#e8658f;clip-path:polygon(0 100%,8% 0,92% 0,100% 100%);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;letter-spacing:1px;font-size:14px}
#aih .fl{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;margin-bottom:6px}
#aih .rm{color:#2b2230;border-radius:14px;padding:8px 8px 6px;position:relative;border:2px solid rgba(255,255,255,.7);min-height:128px;display:flex;flex-direction:column}
#aih .rm .nm{font-weight:800;font-size:13px;display:flex;justify-content:space-between;gap:4px;align-items:center}
#aih .rm .nm em{font-style:normal;font-size:11px;font-weight:600;background:rgba(255,255,255,.85);border-radius:99px;padding:1px 8px;color:#444}
#aih .ppl{display:flex;gap:6px;justify-content:space-around;align-items:flex-end;flex:1;padding-top:6px}
#aih .ch{text-align:center;cursor:pointer;position:relative;flex:1;max-width:96px}
#aih .ch svg{width:56px;height:62px;display:block;margin:0 auto;transition:transform .15s}
#aih .ch:hover svg{transform:scale(1.08)}
#aih .ch .nn{font-size:12px;font-weight:700;margin-top:1px;color:#2b2230}
#aih .ch.sel .nn{background:#2b2230;color:#fff;border-radius:99px;padding:0 8px;display:inline-block}
#aih .ch.work svg{animation:aihb .7s ease-in-out infinite}
#aih .ch.rest svg{opacity:.75;filter:saturate(.6)}
#aih .ch .bub{position:absolute;top:-6px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;font-weight:700;border-radius:99px;padding:2px 9px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.15)}
#aih .ch.check .bub{background:#ff9500;color:#fff;animation:aihp 1s ease-in-out infinite}
#aih .ch.work .bub{color:var(--make)}
#aih .ch.rest .bub{color:#888}
#aih .vault{align-items:center;justify-content:center;text-align:center;cursor:pointer}
#aih .vault .m{color:#5b5163}#aih .vault big{font-size:34px}
#aih .ground{height:18px;margin:0 -14px}
#aih .ch .desk{font-size:18px;line-height:1;margin-top:-6px;position:relative;z-index:2}
#aih .ch .task{font-size:10px;color:#6b5a78;max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0 auto}
#aih .ch.rest{animation:aihw 9s ease-in-out infinite alternate;animation-delay:var(--d,0s)}
#aih .ch.wait svg{animation:aihn 2.4s ease-in-out infinite}
#aih .ch.wait .bub{color:#6b4cf0}
#aih .ch.work .desk{animation:aihk .35s steps(2) infinite}
#aih .ch .zz{position:absolute;right:6px;top:8px;font-size:11px;font-weight:800;color:#8a7a9a;animation:aihz 2.4s ease-in infinite}
#aih .env{position:absolute;z-index:9;font-size:22px;pointer-events:none;animation:aihf 1.1s ease-in forwards}
#aih .log{margin-top:14px;border-top:1px solid var(--line);padding-top:10px}
#aih .log h4{margin:0 0 6px;font-size:13px}
#aih .log div{font-size:12px;color:var(--mut);padding:3px 0;display:flex;gap:6px}
#aih .log b{color:var(--tx);font-weight:700}
#aih .tk .st{margin-top:6px;border:0;border-radius:99px;padding:3px 10px;font:inherit;font-size:12px;font-weight:700;background:#6b4cf0;color:#fff;cursor:pointer}
@keyframes aihw{0%{transform:translateX(-16px)}100%{transform:translateX(16px)}}
@keyframes aihn{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes aihk{0%{transform:translateY(0)}100%{transform:translateY(-2px)}}
@keyframes aihz{0%{opacity:0;transform:translateY(6px)}30%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@keyframes aihf{0%{transform:translate(0,0) scale(.8);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1.1);opacity:0}}
@keyframes aihb{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes aihp{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.08)}}
#aih .who{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#aih .who .av{width:40px;height:40px;border-radius:50%;background:#e9d8f2;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}
#aih .say{background:var(--fill2);border-radius:16px;padding:12px;font-size:13px;line-height:1.6}
#aih .say ul{margin:6px 0 0;padding-left:18px}
#aih select,#aih textarea,#aih input[type=date]{width:100%;border:1px solid var(--line);border-radius:12px;padding:9px;font:inherit;background:var(--card);color:var(--tx);box-sizing:border-box}
#aih textarea{resize:vertical;margin:8px 0}
#aih .chip{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:12px;margin:0 4px 4px 0;cursor:pointer;background:var(--card)}
#aih .go{width:100%;border:0;border-radius:12px;padding:11px;background:#6b4cf0;color:#fff;font:inherit;font-weight:800;cursor:pointer}
#aih .go:disabled{opacity:.5}
@media(max-width:1100px){#aih{grid-template-columns:1fr}#aih .pn.l{order:2}#aih .pn.r{order:1}#aih .rm{min-height:112px}}
@media(max-width:620px){#aih .fl{grid-template-columns:repeat(2,1fr)}#aih .fl>*{grid-column:auto!important}}
`;
  document.head.appendChild(s);
}

function face(a,i){
  const id=a.agent,sk=SKIN[i%4],hr=HAIR[i%5],cl=CLO[id]||"#888",st=state(a)[0];
  const eye=st==="rest"?'<path d="M21 26q3 2 6 0M33 26q3 2 6 0" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>':'<circle cx="24" cy="26" r="2.2" fill="#333"/><circle cx="36" cy="26" r="2.2" fill="#333"/>';
  const mouth=st==="check"?'<ellipse cx="30" cy="34" rx="3" ry="3.4" fill="#c0392b"/>':'<path d="M25 33q5 4 10 0" stroke="#c0392b" stroke-width="2" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 60 66"><rect x="12" y="44" width="36" height="22" rx="11" fill="${cl}"/><circle cx="30" cy="27" r="19" fill="${sk}"/><path d="M11 25a19 19 0 0 1 38 0q-10-9-19-6-9-3-19 6z" fill="${hr}"/>${eye}${mouth}<circle cx="19" cy="31" r="3" fill="#ff9aa2" opacity=".5"/><circle cx="41" cy="31" r="3" fill="#ff9aa2" opacity=".5"/></svg>`;
}

function room(r,i0){
  const [nm,ids,w,col,kind]=r;
  if(kind==="vault"){
    const n=(D.contents||[]).length;
    return `<div class="rm vault" style="grid-column:span ${w};background:${col}" onclick="go('contents')"><big>🗂️</big><div class="nm" style="justify-content:center">완성 보관함</div><div class="m sub" style="margin:2px 0 0">${n}개 · 누르면 컨텐츠</div></div>`;
  }
  const ags=ids.map(byId).filter(Boolean);
  const wk=ags.filter(a=>["work","check"].includes(state(a)[0])).length;
  return `<div class="rm" style="grid-column:span ${w};background:${col}"><div class="nm"><span>${esc(nm)}</span><em>${wk?"일하는 중 "+wk:"쉬는 중"}</em></div><div class="ppl">${ags.map((a,i)=>{const s=state(a);const ct=s[0]==="work"||s[0]==="wait"||s[0]==="check"?curTitle(a):"";return `<div class="ch ${s[0]} ${a.agent===SEL?"sel":""}" id="ch-${a.agent}" style="--d:-${(i0+i)*1.7}s" onclick="aihPick('${a.agent}')"><span class="bub">${s[1]}</span>${s[0]==="rest"?'<span class="zz">z z</span>':""}${face(a,i0+i)}${s[0]==="work"?'<div class="desk">💻</div>':""}<div class="nn">${esc(a.name)}</div>${ct?`<div class="task">${esc(ct)}</div>`:""}</div>`}).join("")||'<div class="m sub">직원 없음</div>'}</div></div>`;
}

function left(){
  const all=vtasks().filter(t=>byName(t.who)),c={all:all.length,work:0,check:0,done:0};
  all.forEach(t=>c[taskState(t)[0]==="wait"?"work":taskState(t)[0]]++);
  const can=!!(CFG.repoWToken&&instrRepo());const list=all.filter(t=>STA==="all"||taskState(t)[0]===STA).slice(0,12);
  const logs=vtasks().filter(t=>byName(t.who)).slice().sort((a,b)=>(b.u||b.at||0)-(a.u||a.at||0)).slice(0,6);
  const bt=(k,l)=>`<button class="${STA===k?"on":""}" onclick="aihSta('${k}')"><b>${c[k]}</b><span>${l}</span></button>`;
  return `<aside class="pn l"><h2>${esc((D.set.brands&&D.set.brands[0]&&"Linus Company")||"Linus Company")} AI 스튜디오</h2><div class="m sub" style="margin:0"><span class="dot" style="background:var(--done)"></span>지시 가능</div>
  <div class="stt">${bt("all","전체")}${bt("work","진행")}${bt("check","확인 필요")}${bt("done","완료")}</div>
  <button class="newb" onclick="aihFocus()">＋ 새 작업 맡기기</button>
  <button class="pill" style="background:var(--g,#eee);color:var(--tx);border:0;width:100%;padding:8px;border-radius:12px;cursor:pointer" onclick="go('tasks')">작업 현황판 보기</button>
  ${list.map(t=>{const s=taskState(t);return `<div class="tk" onclick="aihPickName('${encodeURIComponent(t.who)}')"><div class="t1"><span>${esc(t.who)} · ${esc((t.title||"").slice(0,22))}</span><span class="tag ${s[0]}">${s[1]}</span></div>
   ${s[0]==="wait"&&can?`<button class="st" onclick="event.stopPropagation();aihStart('${t.id}')">▶ 지금 시작</button>`:""}<div class="bar"><i style="background:var(--done)"></i><i style="background:${s[0]==="done"?"var(--done)":"var(--fill)"}"></i><i style="background:${s[0]==="done"||s[0]==="check"?"#ff9500":"var(--fill)"}"></i></div>${t.memo?`<div class="t2">${esc(t.memo)}</div>`:""}</div>`}).join("")||'<div class="m sub" style="margin-top:10px">아직 맡긴 작업이 없어요</div>'}<div class="log"><h4>📋 활동 기록</h4>${logs.map(t=>{const s=taskState(t);return `<div><b>${esc(t.who)}</b> ${s[0]==="done"?"작업 완료":s[0]==="check"?"결과 도착":s[0]==="work"?"작업 시작":"지시 받음"} · ${ago(t.u||t.at||Date.now())}</div>`}).join("")||'<div>아직 기록이 없어요</div>'}</div></aside>`;
}
const byName=n=>A().find(a=>a.name===n);

function right(){
  const cur=byId(SEL)||A()[0],lead=byId("younghwan");
  const chips=["오늘 할 일 정리해줘","[트립] 카드뉴스 한 편 만들어줘","[슬립] 블로그 초고 써줘","이번 주 인스타 성과 분석해줘"];
  return `<aside class="pn r"><div class="who"><div class="av">${esc((lead&&lead.name)||"팀장")}</div><div><b>팀장 ${esc((lead&&lead.name)||"영환")}</b><div class="m sub" style="margin:0">새 작업 맡기기</div></div></div>
  <div class="say">안녕하세요, 대표님. 맡기실 일을 적어 주세요.<ul><li>방 안의 직원을 누르면 그 직원에게 바로 지시해요</li><li>보내면 업무로 저장되고 지시함에 올라가요</li><li>발행·결제·가격은 대표님이 직접 확인해요</li></ul></div>
  <div class="m sub" style="margin:12px 0 4px">받는 사람</div>
  <select onchange="aihPick(this.value)">${A().map(a=>`<option value="${a.agent}" ${a.agent===SEL?"selected":""}>${esc(a.name)} · ${esc(a.dept)}</option>`).join("")}</select>
  <div style="margin-top:8px">${chips.map(x=>`<span class="chip" onclick="aihChip(this)">${esc(x)}</span>`).join("")}</div>
  <textarea id="aihMsg" rows="5" placeholder="${esc(cur?cur.name:"")}에게 지시할 내용 (Ctrl+Enter 로 보내기)" oninput="aihDraft(this.value)" onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();aihSend()}">${esc(DRAFT)}</textarea>
  <div class="row" style="gap:6px;align-items:center;margin-bottom:8px"><span class="m sub" style="margin:0;white-space:nowrap">마감</span><input id="aihDue" type="date" value="${esc(DUE)}" onchange="aihDueSet(this.value)"></div>
  <button class="go" ${BUSY?"disabled":""} onclick="aihSend(1)">${BUSY?"보내는 중…":(mCan()?"▶ 보내고 바로 시작":"보내기")}</button>
  ${mCan()?`<button class="go" style="margin-top:6px;background:var(--fill);color:var(--tx)" ${BUSY?"disabled":""} onclick="aihSend(0)">보내기만 (시작은 나중에)</button>`:""}
  <div class="m sub" style="margin-top:8px"><a href="javascript:void(0)" onclick="aihChatPage()">고급 지시(첨부·모드) 열기 ›</a> · <a href="javascript:void(0)" onclick="aihClassic()">기존 홈 보기</a></div></aside>`;
}

function studioHome(){
  css();
  let i0=0;
  const fl=FLOORS.map(f=>`<div class="fl">${f.map(r=>{const h=room(r,i0);i0+=(r[1]||[]).length;return h}).join("")}</div>`).join("");
  return `<div id="aih">${left()}<section class="house"><div class="roof">LINUS COMPANY</div>${fl}<div class="ground"></div></section>${right()}</div>`;
}

/* 전역 핸들러 */
window.aihPick=id=>{SEL=id;render()};
window.aihPickName=n=>{const a=byName(decodeURIComponent(n));if(a){SEL=a.agent;render()}};
window.aihSta=k=>{STA=k;render()};
window.aihDraft=v=>{DRAFT=v};
window.aihDueSet=v=>{DUE=v};
window.aihChip=el=>{DRAFT=el.textContent;render();const t=$("#aihMsg");if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}};
window.aihFocus=()=>{const t=$("#aihMsg");if(t){t.focus();t.scrollIntoView({block:"center",behavior:"smooth"})}};
window.aihClassic=()=>{CFG.aiHome=0;saveCfg();render()};
window.aihChatPage=()=>{const a=byId(SEL);if(a)chatWho=a.name;if(DRAFT)chatDraft=DRAFT;go("chat")};
function fly(id){
  const h=$("#aih .house"),a=$("#ch-younghwan"),b=$("#ch-"+id);if(!h||!a||!b)return;
  const hr=h.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
  const e=document.createElement("div");e.className="env";e.textContent="📨";
  e.style.left=(ar.left-hr.left+ar.width/2-10)+"px";e.style.top=(ar.top-hr.top)+"px";
  e.style.setProperty("--dx",(br.left-ar.left)+"px");e.style.setProperty("--dy",(br.top-ar.top)+"px");
  h.appendChild(e);setTimeout(()=>e.remove(),1200);
}
window.aihStart=async id=>{await startNow(id);render()};
window.aihSend=async(go)=>{
  if(BUSY)return;
  const a=byId(SEL),txt=(($("#aihMsg")||{}).value||"").trim();
  if(!a)return;if(!txt){alert("지시 내용을 써 주세요");return}
  BUSY=1;render();fly(a.agent);
  try{
    await dispatchTask(a.name,txt,DUE||"","",1,1,[]);DRAFT="";DUE="";
    const nt=D.tasks[0];if(go&&mCan()&&nt&&nt.who===a.name&&!nt.startAt)await startNow(nt.id);
  }catch(e){alert("보내지 못했어요: "+(e&&e.message||e))}
  BUSY=0;render();
};

/* 홈 연결: 관리자 + AI 직원이 있을 때만 스튜디오 홈. 아래 계정·동기화·자료실 카드는 그대로 */
const _home=views.home;
views.home=function(){
  if(typeof isAdmin==="function"&&isAdmin()&&A().length&&CFG.aiHome!==0){
    return studioHome()+`${acctHomeCard()}${syncCard()}${cloudHomeCard()}`;
  }
  return _home.apply(this,arguments);
};
/* 실시간처럼: 홈을 보고 있는 동안 30초마다 지시함 결과를 확인(바뀌면 자동으로 다시 그려져요) + 시간 표기 갱신 */
setInterval(()=>{if(document.hidden||page!=="home"||!isAdmin())return;if(typeof pollResults==="function")pollResults(true)},30000);
/* 기존 홈에서 스튜디오 홈으로 돌아오는 버튼 */
window.aihOn=()=>{CFG.aiHome=1;saveCfg();render()};
})();
