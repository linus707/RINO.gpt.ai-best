/* ════════ AI 스튜디오 홈 v2 (기업형 사무실) ════════
   설계: docs/AI스튜디오_기획서.md
   · 오른쪽: 직원 채팅 — 메신저와 같은 대화방. 직원을 고르고 글을 보내면 지시가 돼요
   · 왼쪽: 하얀 3D 사무실(aihome3d.js) — 근무 현황·층 고르기·아래 지시창이 사무실 위에 떠 있어요
       일하는 중·지시 도착=자기 자리 / 확인 필요=앞으로 나와 손 흔들기 / 쉬는 중=자리·책장·소파
   · 사무실 아래: 업무 보드(확인 필요 → 진행 → 시작 대기 → 완료)
   index.html 의 전역(D, save, render, esc, go, vtasks, dispatchTask, startNow, mCan, isAdmin, CFG …)을 그대로 써요. */
(function(){
"use strict";
const $=s=>document.querySelector(s);
let SEL="younghwan"; /* 지금 채팅 중인 직원(호출 ID) 또는 대화방 id */

/* 층마다 앉는 팀. 가구와 자리는 aihome3d.js 의 ROOMS 에 있어요 */
const TEAMS={4:"기획총괄팀 · 경영지원팀",3:"콘텐츠팀 · 마케팅팀",2:"수익사업팀 · 신사업·법규팀",1:"고객응대팀 · 라운지"};
const FLOOR={younghwan:4,naru:4,mina:4,giho:3,harin:3,jisu:3,daon:3,yujin:2,bizsetup:2,siyeon:1},floorOf=a=>FLOOR[a.agent]||1;
/* 직원 색(클레이 캐릭터·채팅 얼굴) */
const CLO={younghwan:"#cf6a4c",naru:"#3565c4",mina:"#e6bb45",giho:"#6aa883",harin:"#e6d6b8",jisu:"#a98fd0",daon:"#86bcd4",yujin:"#e8965a",bizsetup:"#5f6d8a",siyeon:"#e9939f"},GLASS=["giho","mina"];

const A=()=>D.set.agents||[];
const byId=id=>A().find(a=>a.agent===id);
const byName=n=>A().find(a=>a.name===n);
/* 채팅으로 보낸 지시는 업무 목록(vtasks)에서는 숨기지만, 스튜디오에서는 최근 7일치를 함께 보여 줘요 */
const stTasks=()=>D.tasks.filter(t=>!tkHid(t)||(t.room&&t.doneBy!=="자동 정리"&&(t.at||0)>Date.now()-6048e5));
const myTasks=n=>stTasks().filter(t=>t.who===n);
function state(a){
  if(typeof aiRun==="object"&&Object.keys(aiRun).some(k=>k.startsWith(a.name+"|")))return ["work","답변 쓰는 중"];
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
#aih{--ink:#1b2333;--brand:var(--brand-l,#2f4a7d);display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:14px;align-items:start}
#aih>div{min-width:0}#aih .pn{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:none}
#aih h2{font-size:16px;margin:0 0 8px}
#aih .who{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#aih .who .av{width:42px;height:42px;border-radius:50%;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800}
#aih .say{background:var(--fill2);border-radius:14px;padding:11px;font-size:13px;line-height:1.6;color:var(--mut)}
#aih select,#aih textarea,#aih input[type=date]{width:100%;border:1px solid var(--line);border-radius:12px;padding:9px;font:inherit;background:var(--card);color:var(--tx);box-sizing:border-box}
#aih textarea{resize:vertical;margin:8px 0}#aih select,#aih textarea,#aih input[type=date]{background:#fff;color:#1b2333}#aih textarea::placeholder{color:#677184}#aih a{color:var(--brand-l,#2f4a7d)}
#aih .chip{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:12px;margin:0 4px 4px 0;cursor:pointer;background:#fff;color:var(--mut)}
#aih .go{width:100%;border:0;border-radius:12px;padding:11px;background:var(--brand);color:#fff;font:inherit;font-weight:800;cursor:pointer}
#aih .go.sub2{margin-top:6px;background:var(--fill);color:var(--tx);font-weight:600}#aih .go:disabled{opacity:.5}
/* 깔끔한 밝은 화면: 홈이 보이는 동안 배경 사진·눈 효과를 끄고 밝은 색으로 */
body:has(#aih){--bg:#f5f7fa;--tx:#1b2333;--mut:#5d6779;--card:#fff;--mat:#fff;--mat-nav:#fff;--mat-side:#fff;--mat-sheet:#fff;--sep:#dde2ea;--line:#dde2ea;--g-soft:#e6ecf6;--fill:#e8ecf2;--fill2:#eff2f7;--accent:var(--brand-l,#2f4a7d);--g:var(--brand-l,#2f4a7d);--acc2:var(--brand-l,#2f4a7d);--make:var(--brand-l,#2f4a7d);background:#f5f7fa;color:#1b2333;text-shadow:none}
body:has(#aih) #bgph{display:none}
body:has(#aih) .card,body:has(#aih) .stat,body:has(#aih) .item{border:1px solid #dde2ea!important;box-shadow:none!important;-webkit-backdrop-filter:none;backdrop-filter:none;background:#fff}
/* 사무실 */
#aih .office{position:relative;width:100%;height:max(520px,min(780px,calc(100vh - 150px)));height:max(520px,min(780px,calc(100dvh - 150px)));background:linear-gradient(180deg,#e3e5e9,#d2d6dc);border-radius:24px;overflow:hidden;color:#1b2333}
#aih #aih3d{position:absolute;inset:0}#aih .fc svg{display:block;width:100%;height:100%}
#aih .oft{position:absolute;left:20px;right:16px;top:18px;display:flex;justify-content:space-between;gap:10px;z-index:6;pointer-events:none}#aih .oft h1{margin:0;font-size:30px;line-height:1.1;font-weight:800;letter-spacing:-.9px;color:#1b2333}#aih .oft>div:first-child{min-width:0}#aih .ofs{font-size:14px;color:#565e6d;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#aih .ofp{position:relative;pointer-events:auto;flex:none}#aih .pil{display:flex;align-items:center;gap:7px;height:44px;border:0;border-radius:99px;padding:0 16px;background:rgba(255,255,255,.86);box-shadow:0 4px 16px rgba(24,40,72,.1);font:inherit;font-size:14px;font-weight:700;color:#1b2333;cursor:pointer;white-space:nowrap}#aih .pil i{width:9px;height:9px;border-radius:50%;background:#99a1af}#aih .pil i.on{background:#4f7f62}#aih .pil em{font-style:normal;font-size:12px;color:#a35200;background:#ffeacc;border-radius:99px;padding:2px 8px}
#aih .crw{position:absolute;right:0;top:52px;width:290px;max-height:380px;overflow:auto;background:#fff;border-radius:20px;padding:8px;box-shadow:0 14px 40px rgba(24,40,72,.2)}#aih .crw[hidden]{display:none}#aih .crw button{display:grid;grid-template-columns:34px auto minmax(0,1fr) auto;align-items:center;gap:8px;width:100%;min-height:46px;border:0;background:none;border-radius:13px;padding:5px 8px;font:inherit;font-size:14px;color:#1b2333;text-align:left;cursor:pointer}#aih .crw button:hover{background:#eff1f4}#aih .crw .fc{width:32px;height:32px;border-radius:50%;background:#e7eaef;overflow:hidden}#aih .crw small{font-size:12px;color:#677182;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#aih .cs{font-size:12px;font-weight:600;color:#5c6574}#aih .cs.work{color:#2c7445}#aih .cs.check{color:#a35200}#aih .cs.wait{color:#5a3fd6}
#aih .flr{position:absolute;left:20px;top:82px;display:flex;gap:2px;background:rgba(255,255,255,.6);border-radius:99px;padding:3px;z-index:5}#aih .flr button{min-width:44px;height:36px;border:0;background:none;border-radius:99px;padding:0 11px;font:inherit;font-size:13px;font-weight:600;color:#565e6d;cursor:pointer}#aih .flr button.on{background:#1b2333;color:#fff}
#aih .tgs{position:absolute;inset:0;pointer-events:none;overflow:hidden}#aih .tg3{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;height:28px;border:0;border-radius:10px;padding:0 10px;background:rgba(255,255,255,.95);box-shadow:0 3px 10px rgba(24,40,72,.13);font:inherit;font-size:12.5px;color:#1b2333;white-space:nowrap;cursor:pointer;pointer-events:auto;will-change:transform}#aih .tg3:after{content:"";position:absolute;left:50%;bottom:-4px;width:9px;height:9px;margin-left:-4.5px;background:inherit;transform:rotate(45deg);border-radius:2px;z-index:-1}
#aih .tg3 b{font-weight:700}#aih .tg3 i{width:8px;height:8px;border-radius:50%;background:#a5acb9}#aih .tg3.work i{background:#4f7f62}#aih .tg3.check i{background:#f08c00}#aih .tg3.wait i{background:#6b6f7d}#aih .tg3 span{color:#677182;border-left:1px solid #cfd3d9;padding-left:7px}#aih .tg3 span:empty,#aih .office:not(.one) .tg3:not(:hover) span{display:none}#aih .tg3.on{background:#1b2333;color:#fff}#aih .tg3.on span{color:#bdc2cb;border-color:#474e5a}
#aih .ofb{position:absolute;left:16px;right:16px;bottom:16px;max-width:640px;margin:0 auto;height:56px;display:flex;align-items:center;gap:8px;padding:0 6px 0 8px;background:rgba(255,255,255,.93);border-radius:99px;box-shadow:0 8px 28px rgba(24,40,72,.16);box-sizing:border-box;z-index:5}
#aih .owh{display:flex;align-items:center;gap:4px;flex:none;border-right:1px solid #d6dae0;padding-right:4px}#aih .owh .fc{width:36px;height:36px;border-radius:50%;background:#e7eaef;overflow:hidden}#aih .owh select{width:auto;height:44px;max-width:112px;border:0;background:none;padding:0 2px;font-size:16px;font-weight:700}
#aih .ofb input{flex:1;min-width:0;height:44px;border:0!important;background:none!important;box-shadow:none!important;padding:0 6px;margin:0;font:inherit;font-size:16px;color:#1b2333!important}#aih .ofb input::placeholder{color:#646e7f}#aih .ofb input:focus{outline:0}#aih .ofb:focus-within{box-shadow:0 0 0 2px #1b2333,0 8px 28px rgba(24,40,72,.16)}
#aih .snd{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;cursor:pointer}
#aih .no3{position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center;font-size:13px;color:var(--mut)}
/* 스튜디오: 사무실+보드 왼쪽, 채팅 오른쪽 */
#aih.stu{grid-template-columns:minmax(0,1fr) minmax(330px,400px)}#aih.stu>.lft{grid-column:1;min-width:0}#aih.stu .r{margin-top:14px}#aih .bubble.me a,#aih .bubble.me .mtime a{color:#fff}body:has(#aih.stu) #fab,body:has(#aih.stu) #chatfab{display:none!important}
#aih .tlf{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}#aih .tlf button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:8px 13px;font:inherit;font-size:13px;color:var(--mut);cursor:pointer}#aih .tlf button.on{background:var(--ink);border-color:var(--ink);color:#fff}
#aih .tl{list-style:none;margin:0;padding:0}#aih .tld{font-size:13px;font-weight:700;color:var(--ink);padding:16px 0 4px}#aih .tld small{font-weight:400;color:var(--mut);margin-left:4px;font-size:12px}
#aih .tli{display:grid;grid-template-columns:42px 11px minmax(0,1fr);column-gap:12px;position:relative;padding:9px 0}
#aih .tli time{font-size:12px;color:var(--mut);line-height:22px;font-variant-numeric:tabular-nums;text-align:right}
#aih .tli>i{width:11px;height:11px;border-radius:50%;margin-top:6px;background:#5d6779;position:relative;z-index:1;box-shadow:0 0 0 3px #fff}#aih .tli.check>i{background:#a8660c}#aih .tli.work>i{background:#4f7f62}#aih .tli.wait>i{background:#6b6f7d}#aih .tli.done>i{background:#62724d}
#aih .tli:before{content:"";position:absolute;left:58.5px;top:0;bottom:0;width:2px;background:#e6e7ea}#aih .tld+.tli:before{top:14px}#aih .tli:last-child:before{bottom:auto;height:16px}
#aih .tlb{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-width:0}#aih .tlt{flex:1 1 200px;min-width:0;border:0;background:none;padding:0;text-align:left;font:inherit;color:var(--ink);cursor:pointer}#aih .tlt b{display:block;font-size:14px;line-height:22px;font-weight:600;overflow-wrap:anywhere}#aih .tlt span{display:block;font-size:12px;color:var(--mut);margin-top:3px}#aih .tlt em{font-style:normal;margin-right:7px;text-decoration:none}
#aih .tli.done{text-decoration:none}#aih .tli.done .tlt b{color:var(--mut);font-weight:500}#aih .tlx{display:flex;gap:6px;flex:none}#aih .st{border:0;border-radius:99px;padding:8px 13px;font:inherit;font-size:12px;font-weight:700;background:var(--brand);color:#fff;cursor:pointer}#aih .st.ck{background:#a8660c}#aih .st.ok{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
#aih .tlh{display:flex;align-items:center;justify-content:space-between;gap:10px}#aih .tlh h2{margin:0}#aih .tle{border:1px solid var(--line);background:#fff;border-radius:99px;padding:9px 16px;font:inherit;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer}
#aih .tlk{position:sticky;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:3;background:#fff;border:1px solid var(--line);border-radius:14px;padding:4px 12px 12px;margin:12px 0 6px;box-shadow:0 6px 18px rgba(31,36,48,.08)}#aih .tlg{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;color:var(--ink);margin-top:8px}#aih .tlk .st{flex:none;padding:10px 16px;font-size:13px}#aih .tlk button:disabled{opacity:.4;cursor:default}
#aih .tlc{flex-wrap:nowrap;align-items:flex-start;cursor:pointer;padding-right:2px}#aih .tlc .tlt{order:1}#aih .tlc input{order:2;flex:none;width:26px!important;height:26px!important;min-width:26px;box-sizing:border-box;padding:0;margin:4px 0;border-radius:50%}#aih .tlc input:not(:checked){border:2px solid #a9adb7!important;background:#fff!important}
#aih .tlg{flex-wrap:wrap}#aih .tl0.sm{padding:8px 0 4px;font-size:12px}#aih .bn{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:12px 0;border-top:1px solid var(--line)}#aih .bn>div:first-child{flex:1 1 200px;min-width:0}#aih .bn b{display:block;font-size:14px;font-weight:600;overflow-wrap:anywhere;color:var(--ink)}#aih .bn small{font-size:12px;color:var(--mut)}
#aih .tlu{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--fill2);border-radius:12px;padding:8px 8px 8px 14px;margin-top:12px;font-size:13px;color:var(--ink)}#aih .tlu button{border:0;background:var(--ink);color:#fff;border-radius:99px;padding:9px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
#aih .tl0{padding:22px 0 8px;font-size:13px;color:var(--mut)}#aih .tlm{width:100%;border:0;background:var(--fill2);border-radius:12px;padding:12px;margin-top:10px;font:inherit;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer}
#aih .cht{position:sticky;top:12px;padding:0;overflow:hidden;display:flex;flex-direction:column;height:max(440px,min(780px,calc(100vh - 150px)));height:max(440px,min(780px,calc(100dvh - 150px)));min-width:0;box-sizing:border-box}
#aih .cps{display:flex;gap:2px;overflow-x:auto;padding:10px 10px 8px;border-bottom:1px solid var(--line);scrollbar-width:none;flex:none;position:relative}#aih .cps::-webkit-scrollbar{display:none}
#aih .cp{flex:0 0 58px;min-width:0;border:0;background:none;padding:4px 0;border-radius:12px;font:inherit;color:var(--mut);cursor:pointer;text-align:center}#aih .cp.on{background:var(--fill)}#aih .cp.on small{color:var(--ink);font-weight:700}
#aih .cp .pc{position:relative;display:block;width:42px;height:42px;margin:0 auto;border-radius:50%;background:#e6eaf0}#aih .cp .pc svg{width:42px;height:42px;display:block;border-radius:50%}#aih .cp .pc>b{line-height:42px;color:var(--ink)}
#aih .cp small{display:block;font-size:11px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 2px}#aih .cp.gr{flex-basis:78px}#aih .cp.gr small{white-space:normal;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.3}
#aih .cp .dt{position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;border:2px solid #fff;box-sizing:content-box;background:#bcc5d2}#aih .dt.work{background:#4f7f62}#aih .dt.wait{background:#6b6f7d}#aih .dt.check{background:#a8660c}
#aih .cp em{position:absolute;right:-6px;top:-4px;min-width:18px;height:18px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px/18px inherit;font-style:normal;font-size:11px;line-height:18px;padding:0 4px;box-sizing:border-box}
#aih .chd{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line);flex:none}#aih .chd>div{min-width:0}#aih .chd small{display:block;font-size:12px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#aih .tag.rest{background:#5d6779}
#aih .dsw{flex:none;border:1px solid var(--line);background:#fff;border-radius:99px;padding:8px 12px;font:inherit;font-size:12px;font-weight:600;color:var(--mut);cursor:pointer}#aih .dsw.on{background:var(--ink);border-color:var(--ink);color:#fff}
#aih .cht .chatlog{flex:1;min-height:0;max-height:none;overflow:auto;padding:12px 14px;margin:0}#aih .cht .chatlog .none{margin:auto;text-align:center;font-size:13px;line-height:1.7;color:var(--mut)}
#aih .cht .bubble{max-width:88%;overflow-wrap:anywhere;font-size:14px;line-height:1.55}
#aih .cmp{border-top:1px solid var(--line);padding:10px 14px 12px;flex:none;display:grid;gap:8px}#aih .cmp textarea{margin:0;font-size:16px;line-height:1.45;min-height:54px;max-height:160px}
#aih .cht2{display:flex;gap:6px;flex:none}#aih .rtl{display:flex;flex-wrap:wrap;gap:6px;padding:8px 14px;border-bottom:1px solid var(--line);flex:none}#aih .rtl button{border:1px solid var(--line);background:none;border-radius:99px;min-height:40px;padding:0 12px;font:inherit;font-size:13px;color:var(--ink);cursor:pointer}
#aih .how{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;font-size:12px;color:var(--mut)}
/* 보드 */
#aih .tag{font-size:10px;padding:2px 8px;border-radius:99px;color:#fff}
#aih .tag.work{background:#4f7f62}#aih .tag.wait{background:#6b6f7d}#aih .tag.check{background:#a8660c}#aih .tag.done{background:#62724d}
#aih .tag.done{text-decoration:none;color:#fff}
#aih .log{grid-column:1/-1}#aih .log div{font-size:12px;color:var(--mut);padding:3px 0}#aih .log b{color:var(--tx)}
@media(max-width:1000px){#aih,#aih.stu{grid-template-columns:minmax(0,1fr);}#aih.stu>.lft{display:contents}#aih.stu>*,#aih.stu .r{grid-column:1;margin-top:0}#aih.stu .office{order:1}#aih.stu .cht{order:2}#aih.stu .r{order:3}#aih .cht{position:static;height:min(680px,82vh);height:min(680px,82dvh);scroll-margin-top:12px}}
@media(max-width:620px){#aih .office{height:max(500px,min(680px,calc(100vh - 170px)));height:max(500px,min(680px,calc(100dvh - 170px)))}#aih .oft{left:16px;right:12px;top:14px}#aih .oft h1{font-size:26px}#aih .ofs{font-size:13px}#aih .flr{left:14px;top:74px}#aih .flr button{padding:0 9px}#aih .pil{padding:0 13px;font-size:13px}#aih .ofb{left:10px;right:10px;bottom:10px}#aih .tg3{font-size:12px;height:26px;padding:0 8px;gap:5px}}
`;
  document.head.appendChild(s);
}

/* ── 채팅 얼굴: 사무실 캐릭터와 같은 색의 둥근 클레이 ── */
function face(a){
  const id=a.agent,c=CLO[id]||"#677184",st=state(a)[0];
  const eye=st==="rest"?'<path d="M22 31q3 2.6 6 0M36 31q3 2.6 6 0" stroke="#26222a" stroke-width="2.2" fill="none" stroke-linecap="round"/>':'<ellipse cx="25" cy="31" rx="2.5" ry="3.3" fill="#26222a"/><ellipse cx="39" cy="31" rx="2.5" ry="3.3" fill="#26222a"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 70C8 40 14 12 32 12s24 28 22 58z" fill="${c}"/><path d="M15 40c0-13 5-23 13-25-5 6-8 15-8 27z" fill="#fff" opacity=".22"/>${eye}${GLASS.includes(id)?'<g fill="none" stroke="#26222a" stroke-width="1.7"><circle cx="25" cy="31" r="6"/><circle cx="39" cy="31" r="6"/><path d="M31 31h2"/></g>':""}${id==="siyeon"?'<path d="M14 32C13 5 51 5 50 32" fill="none" stroke="#4a4c52" stroke-width="3"/><rect x="11" y="28" width="6" height="11" rx="3" fill="#4a4c52"/><rect x="47" y="28" width="6" height="11" rx="3" fill="#4a4c52"/>':""}</svg>`;
}
let FLR=0; /* 0=전체, 1~4=그 층만 */
const flSub=f=>f?TEAMS[f]:"AI 크루가 일하는 공간";
window.aihFloor=f=>{FLR=f;document.querySelectorAll("#aih .flr button").forEach(b=>{const on=+b.dataset.f===f;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});const h=$("#aih .ofs");if(h)h.textContent=flSub(f);const o=$("#aihOffice");if(o)o.classList.toggle("one",!!f);if(window.AIH3D)window.AIH3D.focus();sync3d()};
const use3d=()=>!!window.AIH3D;
let OFD="",CREW=0; /* 아래 지시창에 쓰던 글, 근무 현황 펼침 */
function office(){
  const c=chatNow(),W=A().map(a=>[a,state(a)]),on=W.filter(x=>x[1][0]!=="rest").length,ck=W.filter(x=>x[1][0]==="check").length;
  return `<section class="office${FLR?" one":""}" id="aihOffice">
  ${use3d()?'<div id="aih3d"></div>':`<div class="no3">${window.AIH3D_OFF?"이 기기에서는 3D 사무실을 띄울 수 없어요. 채팅 지시는 그대로 쓸 수 있어요.":"3D 사무실을 불러오는 중이에요"}</div>`}
  <div class="oft"><div><h1>AI Office</h1><div class="ofs">${flSub(FLR)}</div></div>
  <div class="ofp"><button class="pil" onclick="aihCrew()" aria-expanded="${!!CREW}" aria-controls="aihCrew"><i class="${on?"on":""}"></i>${on?on+"명 근무 중":"모두 쉬는 중"}${ck?` <em>확인 ${ck}</em>`:""}<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <div class="crw" id="aihCrew" ${CREW?"":"hidden"}>${W.map(([a,s])=>`<button onclick="aihCrewPick('${a.agent}')"><span class="fc">${face(a)}</span><b>${esc(a.name)}</b><small>${esc(a.dept||"")}</small><span class="cs ${s[0]}">${s[1]}</span></button>`).join("")}</div></div></div>
  ${use3d()?'<div class="flr" role="group" aria-label="층 고르기">'+[0,4,3,2,1].map(f=>`<button data-f="${f}" class="${FLR===f?"on":""}" aria-pressed="${FLR===f}" ${f?`title="${TEAMS[f]}"`:""} onclick="aihFloor(${f})">${f?f+"층":"전체"}</button>`).join("")+"</div>":""}
  <form class="ofb" onsubmit="aihOfSay();return false"><label class="owh"><span class="fc">${c.a?face(c.a):""}</span><select aria-label="지시할 직원" onchange="aihOfWho(this.value)">${A().map(a=>`<option value="${esc(a.agent)}" ${c.a===a?"selected":""}>${esc(a.name)}</option>`).join("")}${c.a?"":`<option value="" selected>${esc(c.name)}</option>`}</select></label><input id="ofmsg" value="${esc(OFD)}" oninput="aihOfd(this.value)" placeholder="${c.ai.length?"무엇을 만들까요?":c.room.sys?"알림 방에는 글을 쓸 수 없어요":"메시지를 입력하세요"}" ${c.room&&c.room.sys?"disabled":""} aria-label="${c.ai.length?"지시 내용":"메시지"}" autocomplete="off" enterkeyhint="send"><button class="snd" aria-label="지시 보내기"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form></section>`;
}
window.aihCrew=()=>{CREW=CREW?0:1;const e=$("#aihCrew"),b=$("#aih .pil");if(e)e.hidden=!CREW;if(b)b.setAttribute("aria-expanded",!!CREW)};
window.aihCrewPick=id=>{CREW=0;aihPick(id)};
document.addEventListener("click",e=>{if(CREW&&!e.target.closest("#aih .ofp"))aihCrew()});
document.addEventListener("keydown",e=>{if(CREW&&e.key==="Escape")aihCrew()});
window.aihOfd=v=>{OFD=v};
window.aihOfWho=id=>{if(!id)return;const t=$("#mmsg");if(t)mDraft=t.value;SEL=id;const a=byId(id);if(FLR&&a&&floorOf(a)!==FLR)FLR=floorOf(a);mForce=true;render();const i=$("#ofmsg");if(i)i.focus()};
/* 사무실 아래 지시창: 고른 직원의 채팅으로 그대로 보내요. 채팅창에 쓰던 글은 남겨 둬요 */
window.aihOfSay=async()=>{
  const v=OFD.trim(),t=$("#mmsg");if(!v){const i=$("#ofmsg");if(i)i.focus();return}if(mBusy||!t)return;
  const keep=t.value;t.value=v;mDraft=v;OFD="";const i=$("#ofmsg");if(i)i.value="";
  aihShow();try{await aihSay()}finally{if(keep.trim()){mDraft=keep;const q=$("#mmsg");if(q&&!q.value)q.value=keep}}
};

/* ── 직원 채팅: 메신저와 같은 대화방을 써요. 직원마다 1:1 방 하나(없으면 첫 글을 보낼 때 만들어요) ── */
const soloRoom=a=>mrooms().find(r=>r.ai.length===1&&r.ai[0]===a.name&&Array.isArray(r.members)&&!r.members.length);
const roomIdOf=a=>(soloRoom(a)||{id:"ai-"+a.agent}).id;
/* 직원 1:1 방을 뺀 나머지 방 모두: 사람 대화방·공지·알림·팀방. 메신저를 여기로 합쳤어요 */
const teamRooms=()=>mrooms().filter(r=>!A().some(a=>roomIdOf(a)===r.id));
const selOf=rid=>{const a=A().find(a=>roomIdOf(a)===rid);return a?a.agent:rid};
let LR=null,TOOL=0; /* LR=마지막으로 그린 방(방 만들기처럼 밖에서 방을 바꾸면 따라가요), TOOL=대화 설정 펼침 */
/* 메신저로 가는 모든 길(홈·알림·검색)이 여기로 와요. 정해진 방이 있으면 그 방, 없으면 가장 최근에 안 읽은 글이 온 방 */
window.aihMsg=()=>{
  if(!A().length)return;const R=mrooms();let id=mJump;mJump="";
  if(!id){const u=R.filter(r=>mUnread(r.id)).map(r=>[r.id,Math.max(...D.msgs.filter(m=>m.room===r.id).map(m=>m.t))]).sort((a,b)=>b[1]-a[1])[0];if(u)id=u[0]}
  if(R.some(r=>r.id===id)){SEL=selOf(id);mForce=true}LR=null;page="office";setTimeout(()=>{if(page==="office")aihShow()},80);
};
window.aihTool=()=>{const t=$("#mmsg");if(t)mDraft=t.value;TOOL=TOOL?0:1;render()};
function toolRow(c){
  const r=mrooms().find(r=>r.id===c.id),own=r&&!c.a&&roomCustom(r),on=MS.notif&&"Notification"in window&&Notification.permission==="granted";
  return `<div class="rtl"><button onclick="mMute()">${MS.mute[mRoom]?"이 방 알림 꺼짐":"이 방 알림 켜짐"}</button>${own?`<button onclick="mRoomForm('${sid(r.id)}')">초대·관리</button><button onclick="mRoomDel('${sid(r.id)}')">방 지우기</button>`:""}<button onclick="mAddRoom()">방 만들기</button><button onclick="mNotifOn()">${MS.push?"푸시 켜짐":on?"기기 알림 켜짐":"이 기기 알림 켜기"}</button>${MS.push?'<button onclick="pushOff()">푸시 끄기</button>':""}</div>`;
}
function chatNow(){ /* 지금 열린 대화: {id,name,ai[],a} */
  const g=teamRooms().find(r=>r.id===SEL);if(g)return{id:g.id,name:g.name,ai:g.ai.filter(byName),room:g};
  const a=byId(SEL)||A()[0];return{id:roomIdOf(a),name:a.name,ai:[a.name],a};
}
function chatPanel(){
  if(LR!==null&&mRoom!==LR&&mrooms().some(r=>r.id===mRoom))SEL=selOf(mRoom);
  const c=chatNow();mRoom=LR=c.id;if(!document.hidden){MS.read[mRoom]=Date.now();msSave()}
  const solo=!!c.a||(c.ai.length===1&&!(c.room.members||[]).length),direct=!!CFG.aiKey&&MS.direct!==0,box=!!(CFG.repoWToken&&instrRepo());
  const chip=(id,label,pic,room,st)=>{const n=room===mRoom?0:mUnread(room);return `<button class="cp ${room===mRoom?"on":""} ${st?"":"gr"}" onclick="aihPick('${id}')" aria-pressed="${room===mRoom}"><span class="pc">${pic}${st?`<i class="dt ${st[0]}" title="${st[1]}"></i>`:""}${n?`<em>${n>99?"99+":n}</em>`:""}</span><small>${esc(label)}</small></button>`};
  const st=c.a?state(c.a):null,has=D.msgs.some(m=>m.room===mRoom);
  const ro=c.room&&c.room.sys;const how=!c.ai.length?"이 방에 있는 사람들에게 전달돼요":direct?"보내면 앱에서 바로 답해요":box?"보내면 지시함으로 전달돼요":"지시함 연결 전이라 업무로 저장만 돼요 (설정 > 연결·동기화)";
  return `<section class="pn cht" id="aihChat"><div class="cps" id="aihCps">${A().map((a,i)=>chip(a.agent,a.name,face(a),roomIdOf(a),state(a))).join("")}${teamRooms().map(r=>chip(r.id,r.name,"<b>"+esc([...r.name][0]||"방")+"</b>",r.id)).join("")}</div>
  <div class="chd"><div><b>${esc(c.name)}</b>${st?` <span class="tag ${st[0]}">${st[1]}</span>`:""}<small>${esc(c.a?[...new Set([c.a.dept,c.a.title])].filter(Boolean).join(" · "):c.room.sys?"자동으로 쌓이는 알림":c.room.ro?"관리자만 글을 올려요":c.ai.length?c.ai.map(n=>"@"+n).join(" "):roomWho(c.room).join(" · "))}</small></div><div class="cht2">${c.ai.length?`<button class="dsw ${direct?"on":""}" onclick="aihDirect()" aria-pressed="${direct}">바로 처리 ${CFG.aiKey?(direct?"켜짐":"꺼짐"):"설정 필요"}</button>`:""}<button class="dsw" onclick="aihTool()" aria-expanded="${!!TOOL}">설정</button></div></div>${TOOL?toolRow(c):""}
  <div class="chatlog" id="mlog">${has?mLogHtml():`<div class="none">${c.ai.length?esc(c.name)+"에게 첫 지시를 보내 보세요.<br>첫 줄이 업무 제목이 돼요.":"아직 메시지가 없어요."}</div>`}</div>
  <div class="cmp">${ro?`<div class="none">물품 요청, 재고 부족, 일정 알림이 여기에 자동으로 쌓여요</div>`:`${mComposeHtml(c.ai,solo,"aihSay()","aihKey(event)")}
  <div class="how"><span>${how}</span>${c.a?`<a href="#" onclick="aihMore();return false">마감·브랜드까지 자세히 지시 ›</a>`:""}</div>`}</div></section>`;
}
/* 고른 직원의 1:1 방이 아직 없으면 만들고, 메신저와 똑같이 보내요 */
window.aihSay=()=>{
  if(mBusy)return;const c=chatNow(),t=$("#mmsg");if(!((t?t.value:mDraft).trim()||mFiles.length))return;
  if(c.a&&!mrooms().some(r=>r.id===c.id)){D.set.rooms=[...(D.set.rooms||[]),{id:c.id,name:c.a.name,members:[],ai:[c.a.name]}];D.set.u=Date.now()}
  mRoom=c.id;return mSend();
};
window.aihKey=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();aihSay()}};
window.aihDirect=()=>{if(!CFG.aiKey){toast("설정에서 AI 키를 넣으면 앱에서 바로 답을 받을 수 있어요");return}mDirectToggle()};
window.aihMore=()=>{const c=chatNow(),t=$("#mmsg");chatWho=c.name;if(t&&t.value.trim()){chatDraft=t.value;mDraft=""}go("chat")};

/* 할 일 타임라인: 날짜별로 묶고 최근 것부터. 위 버튼으로 상태만 골라 볼 수 있어요 */
let TLF="",TLN=8,TLE=0,TLS=new Set(),TLU=[],TLB=0;
const tlAt=t=>t.at||t.u||Date.now(); /* 지시한 날. 앱을 고칠 때 바뀌는 u 는 at 이 없을 때만 써요 */
/* 정리: 골라 주는 것은 '시작 대기'와 '완료'뿐이에요. 진행 중·확인 필요는 직접 체크할 때만 지워요 */
const tlOld=(L,d)=>L.filter(t=>["wait","done"].includes(tState(t)[0])&&Date.now()-tlAt(t)>d*864e5);
const tlKey=t=>(t.title||"").toLowerCase().replace(/^\s*\[[^\]]*\]/,"").replace(/[^0-9a-z가-힣]/g,"");
function tlSame(a,b){ /* 담당이 같고 제목이 같거나 거의 같으면 중복(숫자가 다르면 다른 일) */
  if(a.who!==b.who)return false;const x=tlKey(a),y=tlKey(b);if(!x||!y)return false;if(x===y)return true;
  if(x.replace(/\D/g,"")!==y.replace(/\D/g,"")||Math.min(x.length,y.length)<6)return false;
  const g=s=>{const m={};for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m[k]=(m[k]||0)+1}return m},p=g(x),q=g(y);let c=0;Object.keys(p).forEach(k=>c+=Math.min(p[k],q[k]||0));
  return 2*c/(x.length+y.length-2)>=.88;
}
function tlDup(L){ /* 묶음마다 가장 많이 진행된(같으면 최근) 하나만 남기고 나머지 */
  const w={check:3,work:2,done:1,wait:0},keep=[],dup=[];
  [...L].sort((a,b)=>w[tState(b)[0]]-w[tState(a)[0]]||tlAt(b)-tlAt(a)).forEach(t=>{if(!keep.some(k=>tlSame(k,t)))keep.push(t);else if(["wait","done"].includes(tState(t)[0]))dup.push(t)});
  return dup;
}
function board(){
  const can=!!(CFG.repoWToken&&instrRepo()),all=stTasks().filter(t=>byName(t.who)).sort((a,b)=>tlAt(b)-tlAt(a));
  const cnt=k=>k?all.filter(t=>tState(t)[0]===k).length:all.length,L=TLF?all.filter(t=>tState(t)[0]===TLF):all;
  const d0=x=>{const d=new Date(x);d.setHours(0,0,0,0);return +d},day=x=>{const n=Math.round((d0(Date.now())-d0(x))/864e5);return(n<=0?"오늘":n===1?"어제":new Date(x).toLocaleDateString("ko-KR",{month:"long",day:"numeric"}))+(n>1?` <small>${n}일 전</small>`:"")};
  if(TLB)return binView();
  let last=null;
  const dup=TLE?tlDup(all):[],max=TLE?L.length:TLN;
  const rows=L.slice(0,max).map(t=>{
    const s=tState(t),at=tlAt(t),d=d0(at),head=d!==last?`<li class="tld">${day(at)}</li>`:"";last=d;
    const tm=new Date(at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false});
    const btn=(s[0]==="wait"&&can?`<button class="st" onclick="aihStart('${t.id}')">지금 시작</button>`:"")+(t.res&&!t.done?`<button class="st ck" onclick="openDoc('${sid(t.res)}')">결과 보기</button><button class="st ok" onclick="toggleTask('${t.id}')">확인 완료</button>`:"");
    if(TLE)return head+`<li class="tli ${s[0]}"><time>${tm}</time><i></i><label class="tlb tlc"><input type="checkbox" value="${esc(t.id)}" ${TLS.has(t.id)?"checked":""} onchange="aihCk(this)"><span class="tlt"><b>${esc(t.title||"(제목 없음)")}</b><span><em class="tag ${s[0]}">${s[1]}</em>${esc(t.who)}${dup.includes(t)?" · 중복":""}</span></span></label></li>`;
    return head+`<li class="tli ${s[0]}"><time>${tm}</time><i></i><div class="tlb"><button class="tlt" onclick="aihPickName('${encodeURIComponent(t.who)}')"><b>${esc(t.title||"(제목 없음)")}</b><span><em class="tag ${s[0]}">${s[1]}</em>${esc(t.who)}</span></button>${btn?`<div class="tlx">${btn}</div>`:""}</div></li>`}).join("");
  return `<section class="pn r"><div class="tlh"><h2>할 일 타임라인</h2><div class="tlx"><button class="tle" onclick="go('todo')">오늘 할 일</button>${!TLE&&tlBin().length?`<button class="tle" onclick="aihBin()">휴지통 ${tlBin().length}</button>`:""}${all.length?`<button class="tle" onclick="aihEdit()">${TLE?"닫기":"정리"}</button>`:""}</div></div>${TLE?tlBar(all,dup):""}${TLU.length&&!TLE?`<div class="tlu"><span>${TLU.length}건을 휴지통으로 옮겼어요</span><button onclick="aihUndo()">되돌리기</button></div>`:""}<div class="tlf" role="group" aria-label="상태로 보기">${[["","전체"],["check","확인 필요"],["work","진행 중"],["wait","시작 대기"],["done","완료"]].map(([k,n])=>`<button class="${TLF===k?"on":""}" aria-pressed="${TLF===k}" onclick="aihTl('${k}')">${n} <b>${cnt(k)}</b></button>`).join("")}</div>
  ${rows?`<ol class="tl">${rows}</ol>`:`<div class="tl0">${TLF?"이 상태의 할 일이 없어요":"아직 할 일이 없어요. 채팅으로 첫 지시를 보내 보세요."}</div>`}${L.length>max?`<button class="tlm" onclick="aihTlMore()">${L.length-TLN}건 더 보기</button>`:""}</section>`;
}
const tlBar=(all,dup)=>{const o7=tlOld(all,7).length,o30=tlOld(all,30).length,dn=all.filter(t=>t.done).length,b=(k,n,c)=>`<button onclick="aihPre('${k}')" ${c?"":"disabled"}>${n} <b>${c}</b></button>`;
  return `<div class="tlk"><div class="tlf">${b("7","7일 지난 것",o7)}${b("30","30일 지난 것",o30)}${b("dup","중복",dup.length)}${b("done","완료",dn)}${b("none","선택 해제",TLS.size)}</div><div class="tlg"><span id="tlc">${tlCnt()}</span><div class="tlx"><button id="tldel2" class="st ok" onclick="aihPurge()" ${TLS.size?"":"disabled"}>완전 삭제</button><button id="tldel" class="st" onclick="aihDel()" ${TLS.size?"":"disabled"}>휴지통으로</button></div></div></div>`};
const tlCnt=()=>TLS.size?`${TLS.size}건 선택`:"지울 할 일을 체크하거나 위 버튼으로 한 번에 고르세요";
const tlKeep=()=>{const t=$("#mmsg");if(t)mDraft=t.value};
window.aihEdit=()=>{tlKeep();TLE=TLE?0:1;TLS.clear();TLU=[];TLN=8;render()};
window.aihCk=e=>{TLS[e.checked?"add":"delete"](e.value);$("#tlc").textContent=tlCnt();$("#tldel").disabled=$("#tldel2").disabled=!TLS.size;const n=document.querySelector(".tlk .tlf button:last-child");n.disabled=!TLS.size;n.querySelector("b").textContent=TLS.size};
window.aihPre=k=>{tlKeep();const all=stTasks().filter(t=>byName(t.who));TLS=new Set((k==="none"?[]:k==="dup"?tlDup(all):k==="done"?all.filter(t=>t.done):tlOld(all,+k)).map(t=>t.id));TLF="";render()};
window.aihDel=()=>{
  const all=stTasks().filter(t=>TLS.has(t.id)),n=all.length;if(!n)return;const run=all.filter(t=>["work","check"].includes(tState(t)[0])).length;
  if(!confirm(`할 일 ${n}건을 삭제할까요?${run?`\n이 중 ${run}건은 진행 중이거나 결과 확인 전이에요.`:""}\n휴지통에 30일 보관돼서 되살릴 수 있어요.`))return;
  tlKeep();const ids=tasksToTrash(all.map(t=>t.id));if(!ids.length)return;TLU=ids;TLS.clear();TLE=0;TLN=8;render();
};
/* 완전 삭제: 휴지통을 거치지 않아요 */
const tlGone="되살릴 수 없어요. 정말 완전히 삭제할까요?";
window.aihPurge=()=>{
  const all=stTasks().filter(t=>TLS.has(t.id)),n=all.length;if(!n)return;const run=all.filter(t=>["work","check"].includes(tState(t)[0])).length;
  if(!confirm(`할 일 ${n}건을 완전히 삭제해요.${run?`\n이 중 ${run}건은 진행 중이거나 결과 확인 전이에요.`:""}\n${tlGone}`))return;
  tlKeep();const k=tasksPurge(all.map(t=>t.id));if(!k)return;TLS.clear();TLE=0;TLN=8;render();toast(k+"건을 완전히 삭제했어요");
};
/* 휴지통 보기 */
const tlBin=()=>D.ledtrash.filter(x=>x.kind==="tasks"&&x.at>Date.now()-trashDays("tasks")*864e5).sort((a,b)=>b.at-a.at);
function binView(){
  const L=tlBin();
  return `<section class="pn r"><div class="tlh"><h2>할 일 휴지통</h2><div class="tlx">${L.length?`<button class="tle" onclick="aihBinAll()">모두 완전 삭제</button>`:""}<button class="tle" onclick="aihBin()">닫기</button></div></div><div class="tl0 sm">30일이 지나면 자동으로 사라져요.</div>
  ${L.map(x=>`<div class="bn"><div><b>${esc(x.rec.title||"(제목 없음)")}</b><small>${esc(x.rec.who||"")} · ${Math.max(1,Math.ceil((x.at+trashDays("tasks")*864e5-Date.now())/864e5))}일 남음</small></div><div class="tlx"><button class="st ok" onclick="aihBack('${sid(x.id)}')">되살리기</button><button class="st" onclick="aihGone('${sid(x.id)}')">완전 삭제</button></div></div>`).join("")||'<div class="tl0">비어 있어요</div>'}</section>`;
}
window.aihBin=()=>{tlKeep();TLB=TLB?0:1;TLU=[];if(TLB&&trashPrune())save();render()};
window.aihBack=id=>{tlKeep();const n=tasksFromTrash([id]);render();toast(n?"할 일을 되살렸어요":"이미 있어요")};
window.aihGone=id=>{const x=D.ledtrash.find(t=>t.id===id);if(!x||!confirm(`"${x.rec.title||"할 일"}"\n${tlGone}`))return;tlKeep();tasksPurge([],[id]);render()};
window.aihBinAll=()=>{const L=tlBin();if(!L.length||!confirm(`휴지통의 할 일 ${L.length}건을 모두 비워요.\n${tlGone}`))return;tlKeep();const n=tasksPurge([],L.map(x=>x.id));if(n)TLB=0;render();if(n)toast(n+"건을 완전히 삭제했어요")};
window.aihUndo=()=>{tlKeep();const n=tasksFromTrash(TLU);TLU=[];render();toast(n?n+"건을 되돌렸어요":"되돌릴 할 일이 없어요")};
window.aihTl=k=>{TLS.clear();const t=$("#mmsg");if(t)mDraft=t.value;TLF=k;TLN=8;render()};
window.aihTlMore=()=>{const t=$("#mmsg");if(t)mDraft=t.value;TLN+=12;render()};

function logbox(){
  const logs=vtasks().filter(t=>byName(t.who)).slice().sort((a,b)=>(b.u||b.at||0)-(a.u||a.at||0)).slice(0,6);
  return `<div class="pn log"><h2>📋 활동 기록</h2>${logs.map(t=>{const s=tState(t);return `<div><b>${esc(t.who)}</b> ${s[0]==="done"?"작업 완료":s[0]==="check"?"결과 도착 · 확인 대기":s[0]==="work"?"작업 시작":"지시 받음"} — ${esc((t.title||"").slice(0,30))} · ${ago(t.u||t.at||Date.now())}</div>`}).join("")||"<div>아직 기록이 없어요</div>"}</div>`;
}

/* ════════ ERP 대시보드 (1단계): 기존 데이터를 한 화면에 모아 보여줘요 (읽기 전용 집계) ════════ */
function erpCss(){
  if($("#erpCss"))return;
  const e=document.createElement("style");e.id="erpCss";
  e.textContent=`
#aih .erpk{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
#aih .kc{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 16px;cursor:pointer;min-width:0}
#aih .kc:hover{border-color:var(--brand-l,#2f4a7d)}#aih .kc small{display:block;font-size:12px;color:var(--mut)}
#aih .kc b{display:block;font-size:22px;margin:4px 0 2px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#aih .kc em{font-style:normal;font-size:11px;color:var(--mut)}#aih .kc.hot{background:#fff1e0}#aih .kc.hot b{color:#e07b00}
#aih .kc.bad b{color:#b3202c}#aih .up{color:#1f9d55!important}#aih .dn{color:#b3202c!important}
#aih .bar{height:7px;background:var(--fill2);border-radius:9px;margin-top:7px;overflow:hidden}#aih .bar i{display:block;height:100%;background:var(--brand)}
#aih .mods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#aih .md{border:1px solid var(--line);border-radius:14px;padding:11px 12px;cursor:pointer;background:#fff}
#aih .md:hover{border-color:var(--brand-l,#2f4a7d);background:#f3f6fb}#aih .md b{display:block;font-size:14px;color:var(--ink)}#aih .md span{font-size:11px;color:var(--mut)}
#aih .chart{display:flex;align-items:flex-end;gap:10px;height:120px;margin-top:8px}
#aih .chart div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px;color:var(--mut)}
#aih .chart i{display:block;width:100%;max-width:46px;background:#c3d0e8;border-radius:8px 8px 3px 3px;min-height:3px}#aih .chart .cur i{background:var(--brand)}
#aih .chart u{text-decoration:none;font-size:10px;margin-bottom:3px;white-space:nowrap}
#aih .lst>div{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:13px;color:var(--ink)}
#aih .lst>div:last-child{border:0}#aih .lst span{color:var(--mut);font-size:12px;white-space:nowrap}
#aih .lst .none{color:var(--mut);justify-content:flex-start}
#aih .ofh{display:flex;align-items:center;gap:8px}#aih .ofh h2{margin:0}
#aih .ofh .tg{margin-left:auto;border:1px solid var(--line);background:#fff;border-radius:99px;padding:4px 12px;font:inherit;font-size:12px;cursor:pointer;color:var(--mut)}
@media(max-width:1100px){#aih .erpk{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:640px){#aih .erpk{grid-template-columns:repeat(2,minmax(0,1fr))}#aih .mods{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  document.head.appendChild(e);
}
const _w=n=>typeof won==="function"?won(n):Number(n||0).toLocaleString("ko-KR")+"원";
const _man=n=>n>=1e8?(n/1e8).toFixed(1)+"억":n>=1e4?Math.round(n/1e4).toLocaleString("ko-KR")+"만":String(n);
function erpData(){
  const now=new Date(),mk=(y,m)=>{const d=new Date(y,m,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
  const hide=typeof REV_HIDE!=="undefined"?REV_HIDE:new Set(),goalCo=typeof REV_GOAL!=="undefined"?REV_GOAL:"슬립";
  const rev=(D.revenue||[]).filter(r=>!hide.has(r.co)),sum=a=>a.reduce((x,r)=>x+(+r.amount||0),0);
  const cur=mk(now.getFullYear(),now.getMonth()),prev=mk(now.getFullYear(),now.getMonth()-1);
  const m=sum(rev.filter(r=>(r.date||"").startsWith(cur))),pm=sum(rev.filter(r=>(r.date||"").startsWith(prev)));
  const gm=sum(rev.filter(r=>r.co===goalCo&&(r.date||"").startsWith(cur))),goal=+D.set.goal||0;
  const months=[...Array(6)].map((_,i)=>{const k=mk(now.getFullYear(),now.getMonth()-(5-i));return[(+k.slice(5))+"월",sum(rev.filter(r=>(r.date||"").startsWith(k))),k===cur]});
  const low=(D.inv||[]).filter(x=>x.qty<=x.min),td=(typeof today==="function"?today():new Date().toISOString().slice(0,10));
  const evs=(D.events||[]).filter(e=>e.date===td).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
  const led=[...(D.ledger||[])].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,5);
  const tk=vtasks().filter(t=>byName(t.who)),chk=tk.filter(t=>tState(t)[0]==="check").length,prog=tk.filter(t=>["work","wait"].includes(tState(t)[0])).length;
  const _pl=pnlCalc(cur,"");return{pl:_pl.p,m,pm,gm,goal,months,low,evs,led,chk,prog,pct:goal>0?Math.min(100,Math.round(gm/goal*100)):0,diff:pm>0?Math.round((m-pm)/pm*100):null,on:A().filter(a=>state(a)[0]!=="rest").length};
}
function erpDash(){
  css();erpCss();
  const d=erpData(),kc=(pg,l,v,sub,cls="")=>`<div class="kc ${cls}" onclick="${pg==='erp'?"erpTab('pnl')":pg==='schedule'?"erpTab('cal')":`go('${pg}')`}"><small>${l}</small><b>${v}</b><em>${sub}</em></div>`;
  const mx=Math.max(1,...d.months.map(x=>x[1]));
  const kpi=`<div class="erpk">
   ${kc("revenue","이번 달 매출",_man(d.m)+"원",d.diff===null?"지난달 기록 없음":`<span class="${d.diff>=0?"up":"dn"}">${d.diff>=0?"▲":"▼"} ${Math.abs(d.diff)}%</span> 지난달 대비`)}
   <div class="kc" onclick="go('revenue')"><small>목표 달성률 (매장)</small><b>${d.goal>0?d.pct+"%":"미설정"}</b><em>${d.goal>0?_man(d.gm)+" / "+_man(d.goal)+"원":"수익에서 목표 설정"}</em><div class="bar"><i style="width:${d.pct}%"></i></div></div>
   ${kc("inventory","재고 부족",d.low.length+"개",d.low.length?"발주 확인 필요":"모두 충분해요",d.low.length?"bad":"")}
   ${kc("todo","확인 필요 업무",d.chk+"건","진행 중 "+d.prog+"건",d.chk?"hot":"")}
   ${kc("schedule","오늘 일정",d.evs.length+"건",d.evs[0]?esc((d.evs[0].title||"").slice(0,14)):"일정 없음")}
   ${kc("erp","이번 달 손익",(d.pl>=0?"+":"−")+_man(Math.abs(d.pl))+"원","매출 − 비용 · 눌러서 보기",d.pl<0?"bad":"")}
  </div>`;
  const mods=[["pos","영업·판매","매장 POS"],["inventory","재고·구매","품목 "+(D.inv||[]).length],["revenue","회계·수익","장부 "+(D.ledger||[]).length+"건"],["todo","프로젝트·업무","진행 "+d.prog],["schedule","일정","오늘 "+d.evs.length],["contents","컨텐츠","자료 "+(D.contents||[]).length],["chat","인사(AI 직원)",A().length+"명"],["messenger","소통","메신저"]];
  const left=`<div>
   <div class="pn"><h2>📈 월별 매출 (최근 6개월)</h2><div class="chart">${d.months.map(x=>`<div class="${x[2]?"cur":""}"><u>${x[1]?_man(x[1]):""}</u><i style="height:${Math.max(3,Math.round(x[1]/mx*88))}%"></i><span>${x[0]}</span></div>`).join("")}</div></div>
   <div class="pn" style="margin-top:14px"><h2>🧭 모듈 바로가기</h2><div class="mods">${mods.map(m=>`<div class="md" onclick="${m[0]==='schedule'?"erpTab('cal')":`go('${m[0]}')`}"><b>${m[1]}</b><span>${m[2]}</span></div>`).join("")}</div></div>
   <div class="pn" style="margin-top:14px"><h2>🧾 최근 판매</h2><div class="lst">${d.led.map(e=>`<div><b style="font-weight:600">${esc((e.item||"판매").slice(0,24))}</b><span>${esc((e.date||"").slice(5))} · ${_w(e.total||e.price||0)}</span></div>`).join("")||'<div class="none">장부에 기록이 없어요</div>'}</div></div>

  </div>`;
  const right=`<div style="display:flex;flex-direction:column;gap:14px;min-width:0">
   <div class="pn"><h2>📅 오늘 일정</h2><div class="lst">${d.evs.slice(0,6).map(e=>`<div><span style="color:var(--ink)">${esc((e.title||"").slice(0,22))}</span><span>${esc(e.time||"종일")}</span></div>`).join("")||'<div class="none">오늘 일정이 없어요</div>'}</div></div>
   <div class="pn"><h2>📦 재고 부족</h2><div class="lst">${d.low.slice(0,6).map(x=>`<div><span style="color:var(--ink)">${esc((x.name||"").slice(0,20))}</span><span>${x.qty}/${x.min}${esc(x.unit||"")}</span></div>`).join("")||'<div class="none">부족한 품목이 없어요</div>'}</div></div>
  </div>`;
  return `${kpi}${left}${right}${logbox()}`;
}

/* ── 2단계: 영업·재고 표 화면 (공통 틀: 요약 카드 → 필터 → 표 → 상세 서랍) ── */
let ERPTAB="dash",ERPQ="",ERPM="",ERPCAT="",ERPLOW=false;
const ERPTABS=[["dash","대시보드"],["cal","일정"],["pos","매장 POS"],["sales","영업·판매"],["rev","수익"],["pnl","월 손익"],["stock","재고·구매"]];
const ledAmt=e=>+e.total||+e.price||0;
function erpTable(cols,rows,onrow){
  return `<div class="tbw"><table class="tb"><thead><tr>${cols.map(c=>`<th class="${c[2]||""}">${c[0]}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr onclick="${onrow(r)}">${cols.map(c=>`<td class="${c[2]||""}">${c[1](r)}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${cols.length}" class="none">조건에 맞는 기록이 없어요</td></tr>`}</tbody></table></div>`;
}
function erpSales(){
  const all=[...(D.ledger||[])].sort((a,b)=>(b.date||"").localeCompare(a.date||"")),ms=[...new Set(all.map(e=>(e.date||"").slice(0,7)).filter(Boolean))];
  const q=ERPQ.trim().toLowerCase(),rows=all.filter(e=>(!ERPM||(e.date||"").startsWith(ERPM))&&(!q||[e.item,e.cname,e.seller,e.memo].join(" ").toLowerCase().includes(q)));
  const tot=rows.reduce((s,e)=>s+ledAmt(e),0),sc=(l,v)=>`<div class="kc" style="cursor:default"><small>${l}</small><b>${v}</b></div>`;
  return `<div class="erpk" style="grid-template-columns:repeat(3,minmax(0,1fr))">${sc("판매 건수",rows.length+"건")}${sc("판매 합계",_man(tot)+"원")}${sc("건당 평균",rows.length?_man(Math.round(tot/rows.length))+"원":"-")}</div>
  <div class="pn" style="grid-column:1/-1"><div class="flt"><input id="erpq" type="search" placeholder="품목·메모 검색" value="${esc(ERPQ)}" oninput="erpQset(this.value)"><select onchange="ERPM=this.value;render()"><option value="">전체 기간</option>${ms.map(m=>`<option ${m===ERPM?"selected":""}>${m}</option>`).join("")}</select><button class="tg" onclick="go('revenue')">장부에서 입력·수정 ›</button></div>
  ${erpTable([["날짜",e=>esc((e.date||"").slice(5))],["품목",e=>esc((e.item||"판매").slice(0,30))],["금액",e=>_w(ledAmt(e)),"r"],["배송일",e=>esc((e.shipDate||"-").slice(5))]],rows.slice(0,200),e=>`erpOpen('led','${e.id}')`)}</div>`;
}
function erpStock(){
  const all=D.inv||[],cats=[...new Set(all.map(x=>invCatOf(x)))],q=ERPQ.trim().toLowerCase();
  const rows=all.filter(x=>(!ERPCAT||invCatOf(x)===ERPCAT)&&(!ERPLOW||x.qty<=x.min)&&(!q||[x.name,x.loc,x.memo].join(" ").toLowerCase().includes(q))).sort((a,b)=>(a.qty<=a.min?0:1)-(b.qty<=b.min?0:1)||String(a.name).localeCompare(String(b.name),"ko"));
  const low=all.filter(x=>x.qty<=x.min).length,sc=(l,v,c="")=>`<div class="kc ${c}" style="cursor:default"><small>${l}</small><b>${v}</b></div>`;
  return `<div class="erpk" style="grid-template-columns:repeat(3,minmax(0,1fr))">${sc("전체 품목",all.length+"개")}${sc("부족 품목",low+"개",low?"bad":"")}${sc("발주 필요",low?"확인하세요":"없음")}</div>
  <div class="pn" style="grid-column:1/-1"><div class="flt"><input id="erpq" type="search" placeholder="품목·위치 검색" value="${esc(ERPQ)}" oninput="erpQset(this.value)"><select onchange="ERPCAT=this.value;render()"><option value="">전체 분류</option>${cats.map(c=>`<option ${c===ERPCAT?"selected":""}>${esc(c)}</option>`).join("")}</select><button class="chp ${ERPLOW?"on":""}" onclick="ERPLOW=!ERPLOW;render()">${ERPLOW?"✓ ":""}부족만 보기</button><button class="tg" onclick="go('inventory')">재고에서 입출고 ›</button></div>
  ${erpTable([["품목",x=>esc((x.name||"").slice(0,28))],["분류",x=>esc(invCatOf(x))],["현재고",x=>x.qty+esc(x.unit||""),"r"],["안전재고",x=>x.min+esc(x.unit||""),"r"],["상태",x=>x.qty<=x.min?'<b class="dn">부족</b>':'<span class="up">충분</span>'],["위치",x=>esc(x.loc||"-")]],rows.slice(0,300),x=>`erpOpen('inv','${x.id}')`)}</div>`;
}

/* ── 3단계: 비용 입력 + 월 손익 (매출 − 비용) ── */
let ERPPM="",ERPPCO="";
const EXP_CATS=["상품 매입·원가","광고·마케팅","배송·운송","임대료·관리비","인건비","도구·구독","세금·수수료","기타"];
const ymKey=(y,m)=>{const d=new Date(y,m,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
const pnlCos=()=>{try{return coList()}catch{return[{tag:"슬립",name:"에이스침대 정림동점"},{tag:"트립",name:"얼뚱트립"}]}};
function pnlCalc(k,co){
  const hide=typeof REV_HIDE!=="undefined"?REV_HIDE:new Set(),sum=a=>a.reduce((x,r)=>x+(+r.amount||0),0);
  const rv=(D.revenue||[]).filter(r=>!hide.has(r.co)&&(!co||r.co===co)&&(r.date||"").startsWith(k)),ex=(D.expenses||[]).filter(e=>(!co||e.co===co)&&(e.date||"").startsWith(k));
  const r=sum(rv),e=sum(ex);return{rv,ex,r,e,p:r-e,rate:r>0?Math.round((r-e)/r*100):null};
}
function erpPnl(){
  const now=new Date(),cur=ymKey(now.getFullYear(),now.getMonth());if(!ERPPM)ERPPM=cur;
  const [Y,M]=ERPPM.split("-").map(Number),pk=ymKey(Y,M-2),nk=ymKey(Y,M);
  const d=pnlCalc(ERPPM,ERPPCO),pv=pnlCalc(pk,ERPPCO),cos=pnlCos();
  const series=[...Array(6)].map((_,i)=>{const k=ymKey(Y,M-1-(5-i));const c=pnlCalc(k,ERPPCO);return{l:(+k.slice(5))+"월",r:c.r,e:c.e,p:c.p,on:k===ERPPM}});
  const mx=Math.max(1,...series.map(x=>Math.max(x.r,x.e)));
  const byCat={};d.ex.forEach(e=>{const c=e.cat||"기타";byCat[c]=(byCat[c]||0)+(+e.amount||0)});
  const cats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const sc=(l,v,sub,c="")=>`<div class="kc ${c}" style="cursor:default"><small>${l}</small><b>${v}</b><em>${sub}</em></div>`;
  const pDiff=pv.p!==0?null:null,sign=n=>(n>0?"+":n<0?"−":"")+_man(Math.abs(n))+"원";
  const rows=[...d.ex].sort((a,b)=>(b.date||"").localeCompare(a.date||"")||0);
  const coName=t=>(cos.find(c=>c.tag===t)||{name:t||"-"}).name;
  return `<div class="flt" style="grid-column:1/-1;margin:0"><button class="chp" onclick="erpPm(-1)">‹</button><b style="font-size:16px;min-width:110px;text-align:center">${Y}년 ${M}월</b><button class="chp" onclick="erpPm(1)">›</button>
   <select onchange="ERPPCO=this.value;render()"><option value="">전체 사업부</option>${cos.map(c=>`<option value="${esc(c.tag)}" ${c.tag===ERPPCO?"selected":""}>${esc(c.name)}</option>`).join("")}</select>
   <button class="tg" style="background:var(--brand-l,#2f4a7d);color:#fff;border-color:var(--brand-l,#2f4a7d)" onclick="erpExpOpen()">＋ 비용 기록</button></div>
  <div class="erpk" style="grid-template-columns:repeat(4,minmax(0,1fr))">${sc("매출",_man(d.r)+"원",d.rv.length+"건")}${sc("비용",_man(d.e)+"원",d.ex.length+"건")}
   ${sc("손익",`<span class="${d.p>=0?"up":"dn"}">${sign(d.p)}</span>`,d.p>=0?"흑자":"적자",d.p<0?"bad":"")}${sc("이익률",d.rate===null?"-":d.rate+"%","(매출−비용) ÷ 매출")}</div>
  <div class="pn"><h2>📊 월별 매출 · 비용 · 손익</h2><div class="chart" style="height:150px">${series.map(x=>`<div class="${x.on?"cur":""}" style="gap:2px"><div style="flex-direction:row;align-items:flex-end;gap:4px;height:100%;width:100%;justify-content:center"><i style="height:${Math.max(2,Math.round(x.r/mx*80))}%;max-width:22px;background:var(--brand-l,#2f4a7d)"></i><i style="height:${Math.max(2,Math.round(x.e/mx*80))}%;max-width:22px;background:#677184"></i></div><span style="color:${x.p>=0?"#1f9d55":"#b3202c"}">${x.p?sign(x.p):"0"}</span><span>${x.l}</span></div>`).join("")}</div>
   <div class="m sub" style="margin-top:6px"><span style="color:var(--brand-l,#2f4a7d)">■</span> 매출 &nbsp;<span style="color:#677184">■</span> 비용 &nbsp;숫자는 그 달의 손익이에요</div></div>
  <div class="pn"><h2>🧮 비용 분류 (${M}월)</h2>${cats.map(([c,v])=>`<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${esc(c)}</span><span style="color:var(--mut)">${_w(v)} · ${d.e?Math.round(v/d.e*100):0}%</span></div><div class="bar"><i style="width:${d.e?Math.round(v/d.e*100):0}%;background:#677184"></i></div></div>`).join("")||'<div class="m sub">이 달에 기록된 비용이 없어요</div>'}</div>
  <div class="pn" style="grid-column:1/-1"><h2>🧾 ${M}월 비용 내역</h2>${erpTable([["날짜",e=>esc((e.date||"").slice(5))],["사업부",e=>esc(coName(e.co))],["분류",e=>esc(e.cat||"기타")],["메모",e=>esc((e.memo||"").slice(0,30))],["금액",e=>_w(e.amount),"r"]],rows,e=>`erpExpOpen('${e.id}')`)}
   <div class="m sub" style="margin-top:8px">※ 매출은 수익 탭 기록 기준이에요(공통·포토 제외). 장부의 원가는 자동으로 넣지 않으니, 상품 매입은 비용으로 직접 기록해 주세요. 세무 신고용 확정 금액은 세무사 확인이 필요해요.</div></div>`;
}
window.erpPm=n=>{const [Y,M]=(ERPPM||"").split("-").map(Number);ERPPM=ymKey(Y,M-1+n);render()};
window.erpExpOpen=id=>{
  erpClose();const e=id?(D.expenses||[]).find(x=>x.id===id):null,cos=pnlCos();if(id&&!e)return;
  const v=e||{date:(typeof today==="function"?today():new Date().toISOString().slice(0,10)),co:ERPPCO||(cos[0]||{}).tag||"",cat:EXP_CATS[0],amount:"",memo:""};
  const d=document.createElement("div");d.id="erpDr";d.onclick=ev=>{if(ev.target===d)erpClose()};
  d.innerHTML=`<div><h3>${e?"비용 수정":"＋ 비용 기록"}</h3><div class="m sub">월 손익 계산에 반영돼요</div>
   <div class="r2"><span>날짜</span><input id="xd" type="date" value="${esc(v.date)}" style="border:1px solid #ddd;border-radius:8px;padding:6px"></div>
   <div class="r2"><span>사업부</span><select id="xc" style="border:1px solid #ddd;border-radius:8px;padding:6px">${cos.map(c=>`<option value="${esc(c.tag)}" ${c.tag===v.co?"selected":""}>${esc(c.name)}</option>`).join("")}</select></div>
   <div class="r2"><span>분류</span><select id="xk" style="border:1px solid #ddd;border-radius:8px;padding:6px">${EXP_CATS.map(c=>`<option ${c===v.cat?"selected":""}>${c}</option>`).join("")}</select></div>
   <div class="r2"><span>금액(원)</span><input id="xa" type="number" min="0" value="${esc(String(v.amount))}" placeholder="0" style="border:1px solid #ddd;border-radius:8px;padding:6px;width:150px;text-align:right"></div>
   <div class="r2"><span>메모</span><input id="xm" value="${esc(v.memo||"")}" placeholder="예: 매트리스 매입, 인스타 광고" style="border:1px solid #ddd;border-radius:8px;padding:6px;width:200px"></div>
   <button onclick="erpExpSave('${e?e.id:""}')">저장</button>${e?`<button class="g" style="color:#b3202c" onclick="erpExpDel('${e.id}')">삭제</button>`:""}<button class="g" onclick="erpClose()">닫기</button></div>`;
  document.body.appendChild(d);const a=$("#xa");if(a)a.focus();
};
window.erpExpSave=id=>{
  const amount=Math.round(+$("#xa").value||0);if(amount<=0){toast("금액을 입력해 주세요");return}
  const rec={date:$("#xd").value||(typeof today==="function"?today():""),co:$("#xc").value,cat:$("#xk").value,amount,memo:$("#xm").value.trim().slice(0,80)};
  if(!D.expenses)D.expenses=[];
  if(id){const e=D.expenses.find(x=>x.id===id);if(e)Object.assign(e,rec)}else D.expenses.push({id:uid(),...rec});
  const k=rec.date.slice(0,7);if(k)ERPPM=k;
  erpClose();save();render();toast("비용을 기록했어요");
};
window.erpExpDel=id=>{if(!confirm("이 비용 기록을 지울까요?"))return;D.expenses=(D.expenses||[]).filter(x=>x.id!==id);erpClose();save();render();toast("지웠어요")};
function erpHome(){
  css();erpCss();erpCss2();
  const tabs=`<div class="erptabs">${ERPTABS.map(([k,n])=>`<button class="${ERPTAB===k?"on":""}" onclick="erpTab('${k}')">${n}</button>`).join("")}</div>`;
  if(ERPTAB==="pos")return `<div id="aih" style="display:block"><div id="posbar">${tabs}</div></div>`;
  if(ERPTAB==="cal")return `<div id="aih" style="display:block">${tabs}</div><div style="margin-top:14px">${views.schedule()}</div>`;
  if(ERPTAB==="rev")return `<div id="aih" style="display:block">${tabs}</div><div style="margin-top:14px">${views.revenue()}</div>`;
  const body=ERPTAB==="pnl"?erpPnl():ERPTAB==="sales"?erpSales():ERPTAB==="stock"?erpStock():erpDash();
  return `<div id="aih"><div class="hdr"><div><h1>LINUS COMPANY · ERP</h1><div class="sb">${new Date().toLocaleDateString("ko-KR",{year:"numeric",month:"long",day:"numeric",weekday:"short"})} · 마지막 갱신 ${stampHM(Date.now())}</div></div></div>${tabs}${body}</div>`;
}
function erpCss2(){
  if($("#erpCss2"))return;const e=document.createElement("style");e.id="erpCss2";
  e.textContent=`#aih .erptabs{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}#aih .erptabs button{white-space:nowrap;border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 16px;font:inherit;font-size:13px;cursor:pointer;color:var(--mut)}#aih .erptabs .on{background:var(--brand-l,#2f4a7d);color:#fff;border-color:transparent}
#aih .flt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}#aih .flt input[type=search],#aih .flt select{width:auto;min-width:150px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;background:#fff;color:#1b2333}#aih .flt .tg{margin-left:auto;border:1px solid var(--line);background:#fff;border-radius:99px;padding:6px 14px;font:inherit;font-size:12px;cursor:pointer;color:var(--brand)}
#aih .flt input[type=search]::placeholder{color:#677184;opacity:1}#aih .flt input[type=checkbox]{appearance:auto;-webkit-appearance:checkbox;width:16px;height:16px;padding:0;margin:0 4px 0 0;accent-color:var(--brand-l,#2f4a7d);vertical-align:middle}#aih .flt label{display:flex;align-items:center;color:#465064}html:has(#aih){background:#f5f7fa}body:has(#aih) .stat:not(.hl){background:#fff!important;border:1px solid #dde2ea;box-shadow:none!important;color:#1b2333}body:has(#aih) .stat small{color:#5d6779!important}body:has(#aih) .stats .stat.hl{background:var(--accent)!important}body:has(#aih) .stats .stat.hl b{color:#fff!important}body:has(#aih) .stats .stat.hl b *{color:inherit!important}body:has(#aih) .stats .stat.hl small{color:rgba(255,255,255,.88)!important}body.gskin:has(#aih) input::placeholder,body.gskin:has(#aih) textarea::placeholder{color:#5d6779;opacity:1}body:has(#aih) .tabs{background:rgba(0,0,0,.05)!important;border:0}body:has(#aih) .tabs button{color:#465064!important;background:transparent}body:has(#aih) .tabs button.on{background:#fff!important;color:#1b2333!important;box-shadow:0 1px 3px rgba(0,0,0,.1)}#aih .flt .chp{border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 14px;font:inherit;font-size:13px;cursor:pointer;color:#465064}#aih .flt .chp.on{background:#b3202c;border-color:#b3202c;color:#fff}
#aih .tbw{overflow-x:auto}#aih .tb{width:100%;border-collapse:collapse;font-size:13px}#aih .tb th{text-align:left;color:var(--mut);font-weight:600;font-size:12px;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
#aih .tb td{padding:10px;border-bottom:1px solid var(--line);color:#1b2333;white-space:nowrap}#aih .tb tbody tr{cursor:pointer}#aih .tb tbody tr:hover{background:#f3f6fb}#aih .tb .r{text-align:right}#aih .tb .none{text-align:center;color:var(--mut);padding:26px;cursor:default}
#erpDr{position:fixed;inset:0;z-index:9000;background:rgba(20,24,32,.35);display:flex;justify-content:flex-end}#erpDr>div{width:min(400px,100%);background:#fff;color:#1b2333;height:100%;overflow:auto;padding:22px;box-sizing:border-box;box-shadow:-8px 0 30px rgba(0,0,0,.15)}
#erpDr h3{margin:0 0 4px;font-size:18px}#erpDr .r2{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #eee;font-size:13px}#erpDr .r2 span{color:#5d6779}#erpDr button{margin-top:14px;width:100%;border:0;border-radius:12px;padding:11px;background:var(--brand-l,#2f4a7d);color:#fff;font:inherit;font-weight:700;cursor:pointer}#erpDr button.g{background:#f0f1f4;color:#1b2333;margin-top:8px}`;
  document.head.appendChild(e);
}
window.erpTab=k=>{ERPTAB=k;ERPQ="";render();if(k==="cal"&&typeof calAuto==="function")calAuto()};
window.erpTabNow=()=>ERPTAB;
window.erpGo=k=>{ERPTAB=k;ERPQ="";go("erp");if(k==="cal"&&typeof calAuto==="function")calAuto()};
window.erpQset=v=>{ERPQ=v;render();setTimeout(()=>{const i=$("#erpq");if(i){i.focus();try{i.setSelectionRange(v.length,v.length)}catch{}}},0)};
window.erpClose=()=>{const d=$("#erpDr");if(d)d.remove()};
window.erpOpen=(kind,id)=>{
  erpClose();let h="";
  if(kind==="led"){const e=(D.ledger||[]).find(x=>x.id===id);if(!e)return;
    const R=(l,v)=>`<div class="r2"><span>${l}</span><b>${v}</b></div>`;
    h=`<h3>${esc(e.item||"판매")}</h3><div class="m sub">${esc(e.date||"")}</div>${R("판매 금액",_w(ledAmt(e)))}${R("고객",esc(e.cname||"-"))}${R("담당",esc(e.seller||"-"))}${R("배송일",esc(e.shipDate||"-"))}${(e.lines||[]).map(l=>R(esc(l.item||"품목"),l.qty?l.qty+"개":"")).join("")}${(e.pays||[]).map(p=>R(esc(p.kind+" · "+p.method),_w(p.amount))).join("")}${e.memo?R("메모",esc(e.memo)):""}<button onclick="erpClose();try{revCo='슬립';revTab='led'}catch{};go('revenue')">장부에서 수정하기</button><button class="g" onclick="erpClose()">닫기</button>`}
  else{const x=(D.inv||[]).find(v=>v.id===id);if(!x)return;
    const R=(l,v)=>`<div class="r2"><span>${l}</span><b>${v}</b></div>`;
    h=`<h3>${esc(x.name||"")}</h3><div class="m sub">${esc(invCatOf(x))}</div>${R("현재고",x.qty+esc(x.unit||""))}${R("안전재고",x.min+esc(x.unit||""))}${R("상태",x.qty<=x.min?"부족 — 발주 확인":"충분")}${R("위치",esc(x.loc||"-"))}${x.memo?R("메모",esc(x.memo)):""}<button onclick="erpClose();go('inventory')">재고에서 입출고하기</button><button class="g" onclick="erpClose()">닫기</button>`}
  const d=document.createElement("div");d.id="erpDr";d.onclick=ev=>{if(ev.target===d)erpClose()};d.innerHTML=`<div>${h}</div>`;document.body.appendChild(d);
};
window.erpOfficeToggle=()=>{CFG.erpOffice=CFG.erpOffice===0?1:0;saveCfg();render()};

function studioHome(){
  css();
  return `<div id="aih" class="stu"><div class="lft">${office()}${board()}</div>${chatPanel()}</div>`;
}

/* 렌더 뒤: 직원 이동 시작 + 주기적으로 다시 배치 */
function sync3d(){
  if(!use3d()||!window.AIH3D||!$("#aih3d"))return;
  const c=chatNow(),agents=A().map(a=>{const [st,label]=state(a);return {agent:a.agent,name:a.name,role:(a.dept||"").replace(/팀$/,""),color:CLO[a.agent]||"#677184",glasses:GLASS.includes(a.agent),headset:a.agent==="siyeon",f:floorOf(a),state:st,label,on:c.a===a}});
  window.AIH3D.sync({floor:FLR,agents,onPick:id=>aihPick(id)});
  window.AIH3D.mount($("#aih3d"));
}
function after(){
  sync3d();
  const w=$("#aihCps"),on=w&&w.querySelector(".cp.on");if(on)w.scrollLeft=Math.max(0,on.offsetLeft-w.clientWidth/2+on.offsetWidth/2);
}
const _render=window.render;
window.render=function(k){_render.call(this,k);if(page==="office")after()};
setInterval(()=>{if(!document.hidden&&page==="office")sync3d()},4000);

/* 캐릭터 시트(전체 직원 한눈에) — 개발자 도구에서 aihSheet() 로 확인 */
window.aihSheet=()=>`<div style="display:flex;flex-wrap:wrap;gap:14px;padding:20px;background:#fff;font:600 13px sans-serif">${A().map((a,i)=>`<div style="width:110px;text-align:center"><div style="width:96px;margin:auto">${face(a)}</div>${esc(a.name)}<div style="color:#888;font-weight:400;font-size:11px">${esc(a.dept)}</div></div>`).join("")}</div>`;
/* 전역 핸들러 */
/* 3D 직원·업무 보드·직원 줄을 누르면 그 직원과의 채팅이 열려요. 쓰던 글은 그대로 남아요 */
window.aihPick=id=>{
  const t=$("#mmsg");if(t)mDraft=t.value;SEL=id;mForce=true;const pa=byId(id);if(FLR&&pa&&floorOf(pa)!==FLR)FLR=floorOf(pa);render();aihShow();
};
window.aihShow=()=>{
  const p=$("#aihChat"),r=p&&p.getBoundingClientRect();if(r&&(r.top>innerHeight*.6||r.top<-40))p.scrollIntoView({block:"start",behavior:"smooth"});
};
window.addEventListener("aih3d-ready",()=>{if(!window.AIH3D)window.AIH3D_OFF=1;if(page==="office")render()});
window.aihPickName=n=>{const a=byName(decodeURIComponent(n));if(a)aihPick(a.agent)};
window.aihStart=async id=>{await startNow(id);render()};
/* AI 스튜디오 페이지(사이드 메뉴): 사무실 + 업무 보드. 홈 화면은 homemap.js 가 그려요 */
window.aihCss=css;window.aihErpData=erpData;
views.office=function(){return A().length?studioHome():'<h1>AI 스튜디오</h1><div class="card"><div class="body">아직 등록된 AI 직원이 없어요.</div></div>'};
views.erp=function(){return erpHome()+(ERPTAB==="dash"&&isAdmin()?`${acctHomeCard()}${syncCard()}${cloudHomeCard()}`:"")};
/* 홈을 보는 동안 30초마다 지시함 결과 확인 */
setInterval(()=>{if(document.hidden||page!=="office"||!isAdmin())return;if(typeof pollResults==="function")pollResults(true)},30000);
/* 알림을 눌러 앱을 열면 이 파일보다 먼저 옛 메신저 화면이 그려져요. 준비가 끝났으니 스튜디오로 바꿔요 */
if(page==="messenger"&&me()&&isAdmin())setTimeout(()=>{if(page==="messenger")render()},0);
})();
