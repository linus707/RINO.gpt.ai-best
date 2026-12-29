/* 리노 채팅 앱(/chat/) 연결부. 홈페이지와 따로 도는 앱이라 홈페이지의 로그인·설정·데이터를 읽지 않아요.
   - AI: 앱 설정에서 넣은 API 키로 Anthropic API를 직접 불러요. 키는 이 기기의 이 앱에만 저장돼요.
   - 저장: 대화·사진·일정·톡보드는 이 기기의 브라우저(IndexedDB)에만 저장해요. 서버로 동기화하지 않아요. */
(function(){
"use strict";
const get=k=>{try{return localStorage.getItem(k)||""}catch{return""}},put=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k);return true}catch{return false}};
const cfg=()=>({aiKey:get("rino-chat-key"),aiWs:get("rino-chat-ws")});
window.RINO_CHAT={cfg,saveKey:(k,w)=>put("rino-chat-key",k)&&put("rino-chat-ws",w),
  models:[["claude-opus-5-6","깊이 있는 답변 (Opus 5.6)"],["claude-sonnet-5-6","절반 값, 가벼운 답변 (Sonnet 5.6)"]],
  model(v){if(v)put("rino-chat-model",v);const m=get("rino-chat-model");return this.models.some(x=>x[0]===m)?m:this.models[0][0]},
  notifyOn:()=>"Notification"in window&&Notification.permission==="granted",
  notify:async t=>{if(!window.RINO_CHAT.notifyOn())return false;try{const r=await navigator.serviceWorker.ready;await r.showNotification("리노 채팅",{body:t,icon:"icon-192.png",badge:"icon-192.png"});return true}catch{return false}}};
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js",{scope:"./"}).catch(()=>{});

/* ---------- 저장소 (IndexedDB) ---------- */
const open=new Promise((res,rej)=>{const r=indexedDB.open("rino-chat",1);r.onupgradeneeded=()=>{r.result.createObjectStore("docs");r.result.createObjectStore("blobs")};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
open.catch(()=>{});
const tx=async(st,mode,f)=>{const d=await open;return new Promise((res,rej)=>{const t=d.transaction(st,mode),q=f(t.objectStore(st));t.oncomplete=()=>res(q.result);t.onerror=t.onabort=()=>rej({code:(t.error||{}).name==="QuotaExceededError"?"quota_exceeded":"storage"})})};
const subs=new Set(),bc="BroadcastChannel"in window?new BroadcastChannel("rino-chat"):null;
const fire=k=>subs.forEach(s=>{if(k===s.k||s.col&&k.startsWith(s.k+"/")&&!k.slice(s.k.length+1).includes("/"))s.f()});
if(bc)bc.onmessage=e=>fire(e.data);
const changed=k=>{fire(k);if(bc)bc.postMessage(k)};
const M={fromCache:false,hasPendingWrites:false};
const snap=(k,v)=>({id:k.split("/").pop(),exists:v!==undefined,data:()=>v,metadata:M});
const watch=(k,col,read,cb,bad)=>{let n=0;const s={k,col,f:()=>{const i=++n;read().then(v=>{if(i===n&&subs.has(s))cb(v)},e=>bad&&bad(e))}};subs.add(s);s.f();return()=>subs.delete(s)};
const doc=k=>{const get=async()=>snap(k,await tx("docs","readonly",s=>s.get(k)));return{get,
  set:async v=>{await tx("docs","readwrite",s=>s.put(JSON.parse(JSON.stringify(v)),k));changed(k)},
  delete:async()=>{await tx("docs","readwrite",s=>s.delete(k));changed(k)},
  onSnapshot:(f,bad)=>watch(k,false,get,f,bad),collection:c=>col(k+"/"+c)}};
function col(k,by,max){
  const read=async()=>{const d=await open,out=[];await new Promise((res,rej)=>{const r=d.transaction("docs").objectStore("docs").openCursor(IDBKeyRange.bound(k+"/",k+"/\uffff"));r.onerror=()=>rej(r.error);r.onsuccess=()=>{const c=r.result;if(!c)return res();if(!c.key.slice(k.length+1).includes("/"))out.push(snap(c.key,c.value));c.continue()}});
    if(by)out.sort((a,b)=>(b.data()[by]||0)-(a.data()[by]||0));return{docs:max?out.slice(0,max):out,metadata:M}};
  return{doc:i=>doc(k+"/"+i),orderBy:f=>col(k,f,max),limit:n=>col(k,by,n),get:read,onSnapshot:(f,bad)=>watch(k,true,read,f,bad)};
}
const blob=id=>tx("blobs","readonly",s=>s.get(id));
window.RINO_CHAT.blob=async id=>{const b=await blob(id);return b?new Blob([b.buf],{type:b.type}):null};
const assets={
  upload:async b=>{const id=crypto.randomUUID(),buf=await b.arrayBuffer();try{await tx("blobs","readwrite",s=>s.put({buf,type:b.type},id))}catch(e){throw e&&e.code==="quota_exceeded"?{code:"quota_or_state"}:e}return{id}},
  delete:id=>tx("blobs","readwrite",s=>s.delete(id))};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch{}

/* ---------- AI (Anthropic Messages API, 스트리밍) ---------- */
const b64=async b=>{const u=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>rej({code:"image_rejected"});f.readAsDataURL(b)});return u.slice(u.indexOf(",")+1)};
const fail=(st,msg)=>{msg=String(msg||"");
  if(st===401||st===403)return{code:"not_granted"};
  if(/credit balance|billing/i.test(msg))return{code:"credit"};
  if(st===429||st===529)return{code:"rate_limited"};
  if(st===413||/prompt is too long/i.test(msg))return{code:"prompt_too_large"};
  if(/web.?search/i.test(msg))return{code:"web_search_unavailable"};
  if(/image/i.test(msg))return{code:"image_rejected"};
  return{code:"api",detail:msg.slice(0,200)}};
async function turn(body,signal,onText){
  const c=cfg(),h={"content-type":"application/json","x-api-key":c.aiKey,"anthropic-version":"2023-06-01","anthropic-beta":"server-side-fallback-2026-07-01","anthropic-dangerous-direct-browser-access":"true"};
  if(c.aiWs)h["anthropic-workspace-id"]=c.aiWs;
  const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:h,body:JSON.stringify(body),signal});
  if(!r.ok){let j={};try{j=await r.json()}catch{}throw fail(r.status,j.error&&j.error.message)}
  const blocks=[],raw={},rd=r.body.getReader(),dec=new TextDecoder();let buf="",stop=null,box=null;
  const on=j=>{
    if(j.type==="message_start"){if(j.message.container)box=j.message.container.id}
    else if(j.type==="content_block_start")blocks[j.index]={...j.content_block};
    else if(j.type==="content_block_delta"){const b=blocks[j.index],d=j.delta;if(!b)return;
      if(d.type==="text_delta"){b.text=(b.text||"")+d.text;onText(d.text)}
      else if(d.type==="thinking_delta")b.thinking=(b.thinking||"")+d.thinking;
      else if(d.type==="signature_delta")b.signature=(b.signature||"")+d.signature;
      else if(d.type==="input_json_delta")raw[j.index]=(raw[j.index]||"")+d.partial_json;
      else if(d.type==="citations_delta")(b.citations=b.citations||[]).push(d.citation)}
    else if(j.type==="content_block_stop"){if(raw[j.index])try{blocks[j.index].input=JSON.parse(raw[j.index])}catch{}}
    else if(j.type==="message_delta"){stop=j.delta.stop_reason||stop;if(j.delta.container)box=j.delta.container.id}
    else if(j.type==="error")throw fail(j.error&&j.error.type==="overloaded_error"?529:500,j.error&&j.error.message);
  };
  for(;;){const{done,value}=await rd.read();buf+=done?dec.decode()+"\n":dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf("\n"))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l.startsWith("data:"))continue;let j;try{j=JSON.parse(l.slice(5))}catch{continue}on(j)}
    if(done)break}
  if(!stop)throw{code:"cut"};
  return{blocks:blocks.filter(Boolean),stop,box};
}
const fromB64=(s,type)=>{const x=atob(s),u=new Uint8Array(x.length);for(let i=0;i<x.length;i++)u[i]=x.charCodeAt(i);return{buf:u.buffer,type}};
/* 백업·복원: 대화·일정·친구와 사진·파일을 파일 하나로 옮겨요. API 키와 잠금 비밀번호는 넣지 않아요 */
const all=async st=>{const d=await open,out=[];await new Promise((res,rej)=>{const r=d.transaction(st).objectStore(st).openCursor();r.onerror=()=>rej(r.error);r.onsuccess=()=>{const c=r.result;if(!c)return res();out.push([c.key,c.value]);c.continue()}});return out};
window.RINO_CHAT.backup=async()=>{const blobs=[];for(const[k,v]of await all("blobs"))blobs.push([k,v.type,await b64(new Blob([v.buf],{type:v.type}))]);return JSON.stringify({app:"rino-chat",v:1,docs:await all("docs"),blobs})};
window.RINO_CHAT.restore=async text=>{let j;try{j=JSON.parse(text)}catch{}
  if(!j||j.app!=="rino-chat"||!Array.isArray(j.docs)||!Array.isArray(j.blobs)||!j.docs.every(d=>Array.isArray(d)&&/^data\/users\/me\//.test(d[0])&&d[1]&&typeof d[1]==="object"))throw{code:"bad_file"};
  const bl=j.blobs.map(([k,t,d])=>[String(k),fromB64(d,String(t))]);
  await tx("blobs","readwrite",s=>{bl.forEach(([k,v])=>s.put(v,k));return{}});await tx("docs","readwrite",s=>{j.docs.forEach(([k,v])=>s.put(v,k));return{}});return j.docs.filter(d=>/\/chats\/[^/]+$/.test(d[0])).length};
async function sample(input,o){
  o=o||{};if(!cfg().aiKey)throw{code:"none"};
  let text="";
  try{
    const messages=typeof input==="string"?[{role:"user",content:input}]:input.map(m=>({role:m.role,content:m.content}));
    while(messages.length&&messages[0].role!=="user")messages.shift();
    if(o.images&&o.images.length){const l=messages[messages.length-1],c=[];
      for(let i=0;i<o.images.length;i++)c.push({type:"text",text:"첨부 사진 "+(i+1)},{type:"image",source:{type:"base64",media_type:o.images[i].type,data:await b64(o.images[i])}});
      l.content=[...c,{type:"text",text:l.content}]}
    if(o.files&&o.files.length){const l=messages[messages.length-1],c=[];
      for(const f of o.files)c.push({type:"document",title:f.name,source:f.blob.type==="application/pdf"?{type:"base64",media_type:"application/pdf",data:await b64(f.blob)}:{type:"text",media_type:"text/plain",data:(await f.blob.text()).slice(0,200000)}});
      l.content=[...c,...(typeof l.content==="string"?[{type:"text",text:l.content}]:l.content)]}
    const body={model:window.RINO_CHAT.model(),max_tokens:32000,stream:true,fallbacks:"default",thinking:{type:"adaptive"},output_config:{effort:"medium"},messages};
    if(o.system)body.system=[{type:"text",text:o.system[0],cache_control:{type:"ephemeral"}},{type:"text",text:o.system[1]}];
    if(o.webSearch)body.tools=[{type:"web_search_20260318",name:"web_search",max_uses:5}];
    const src=new Map();let r;
    for(let n=0;n<6;n++){
      r=await turn(body,o.signal,t=>{text+=t;if(o.onText)o.onText({text})});
      r.blocks.forEach(b=>(b.citations||[]).forEach(c=>{if(c.url)src.set(c.url,{url:c.url,title:c.title||c.url})}));
      if(r.stop!=="pause_turn")break;
      body.messages=[...body.messages,{role:"assistant",content:r.blocks}];if(r.box)body.container=r.box;
    }
    if(r.stop==="refusal")throw{code:"refused"};
    if(!text.trim())throw{code:"empty_completion"};
    return{text,truncated:r.stop==="max_tokens"||r.stop==="pause_turn"||r.stop==="model_context_window_exceeded",sources:[...src.values()]};
  }catch(e){
    if(e&&e.name==="AbortError")throw{code:"cancelled",text};
    throw{code:e&&e.code||"network",detail:e&&e.detail,text};
  }
}
sample.limits=async()=>({webSearch:true,images:{maxCount:5}});

/* ---------- 파일 저장 · 읽어 주기 · 받아쓰기 ---------- */
const downloads={save:async({filename,data})=>{
  if(matchMedia("(pointer:coarse)").matches&&navigator.canShare){const f=new File([data],filename,{type:"text/plain"});if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){throw{code:e.name==="AbortError"?"declined":"share"}}return}}
  const u=URL.createObjectURL(new Blob([data],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000)}};
const tts="speechSynthesis"in window?{speak:l=>new Promise((res,rej)=>{speechSynthesis.cancel();
    const parts=l.flatMap(x=>x.text.match(/[^.!?\n]{1,180}[.!?\n]*/g)||[]);let n=parts.length;if(!n)return res();
    parts.forEach(t=>{const u=new SpeechSynthesisUtterance(t);u.lang="ko-KR";u.onend=()=>{if(!--n)res()};u.onerror=e=>/cancel|interrupt/.test(e.error)?res():rej({code:"tts"});speechSynthesis.speak(u)})}),
  stop:()=>speechSynthesis.cancel()}:null;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const dictation=SR?(()=>{let r=null,F=()=>{},P=()=>{},S=()=>{};return{onFinal:f=>F=f,onPartial:f=>P=f,onState:f=>S=f,stop:()=>r&&r.stop(),
  start:()=>new Promise((res,rej)=>{r=new SR();r.lang="ko-KR";r.interimResults=true;r.continuous=true;
    r.onstart=()=>{S({state:"listening"});res()};r.onend=()=>{r=null;S({state:"idle"})};
    r.onerror=e=>rej({code:e.error==="aborted"?"dismissed":e.error});
    r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;e.results[i].isFinal?F({text:t}):P({text:t})}};
    try{r.start()}catch{rej({code:"start"})}})}})():null;
/* 보이스톡: 한 번 듣고 글로 돌려줘요. 말이 없으면 빈 글이에요 */
window.RINO_CHAT.listen=SR?()=>{const r=new SR();let t="";r.lang="ko-KR";r.interimResults=false;r.continuous=false;return{stop:()=>r.abort(),done:new Promise((res,rej)=>{r.onresult=e=>{t+=[...e.results].slice(e.resultIndex).map(x=>x[0].transcript).join(" ")};r.onerror=e=>{if(!/no-speech|aborted/.test(e.error))rej({code:e.error})};r.onend=()=>res(t.trim());try{r.start()}catch{rej({code:"start"})}})}}:null;
const mods={sample,assets,downloads,tts,dictation,db:{doc,collection:col},user:{id:async()=>"me"}};
window.claude={use:async n=>mods[n]||null};
})();
