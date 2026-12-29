/* AI auto chat 앱(/chat/) 연결부. 홈페이지 메뉴에서도 열리지만 따로 도는 앱이라 홈페이지의 로그인·설정·데이터를 읽지 않아요.
   - AI: 앱 설정에서 넣은 Gemini 무료 키로 Google Gemini API를 직접 불러요. 키는 이 기기의 이 앱에만 저장돼요.
     다른 AI(클로드·챗지피티·뮤즈·피클)는 구독을 외부 앱에서 쓸 수 없어서, 화면에서 그 앱을 열고 답변을 붙여넣어요.
   - 저장: 대화·사진·일정·톡보드는 이 기기의 브라우저(IndexedDB)에만 저장해요. 서버로 동기화하지 않아요. */
(function(){
"use strict";
const get=k=>{try{return localStorage.getItem(k)||""}catch{return""}},put=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k);return true}catch{return false}};
const cfg=()=>({aiKey:get("rino-chat-gemini")});
const API="https://generativelanguage.googleapis.com/v1beta/models/";
window.RINO_CHAT={cfg,saveKey:k=>put("rino-chat-gemini",k),
  /* 저장 전에 키가 맞는지 확인해요. 답변을 만들지 않아서 무료 한도를 쓰지 않아요 */
  checkKey:async k=>{const r=await fetch(API+window.RINO_CHAT.model(),{headers:{"x-goog-api-key":k}});return r.ok||r.status===429||r.status>=500},
  models:[["gemini-flash-latest","기본 (Gemini Flash)"],["gemini-3.5-flash-lite","가볍고 빠른 답변 (Gemini Flash-Lite)"]],
  model(v){if(v)put("rino-chat-model",v);const m=get("rino-chat-model");return this.models.some(x=>x[0]===m)?m:this.models[0][0]},
  notifyOn:()=>"Notification"in window&&Notification.permission==="granted",
  notify:async t=>{if(!window.RINO_CHAT.notifyOn())return false;try{const r=await navigator.serviceWorker.ready;await r.showNotification("AI auto chat",{body:t,icon:"icon-192.png",badge:"icon-192.png"});return true}catch{return false}}};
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

/* ---------- AI (Gemini API, 스트리밍) ---------- */
const b64=async b=>{const u=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>rej({code:"image_rejected"});f.readAsDataURL(b)});return u.slice(u.indexOf(",")+1)};
const fail=(st,msg)=>{msg=String(msg||"");
  if(st===401||st===403||/api key/i.test(msg))return{code:"not_granted"};
  if(st===429)return{code:"rate_limited"};
  if(st===503)return{code:"busy"};
  if(st===413||/token count|too large/i.test(msg))return{code:"prompt_too_large"};
  if(/image/i.test(msg))return{code:"image_rejected"};
  return{code:"api",detail:msg.slice(0,200)}};
async function turn(body,signal,on){
  const r=await fetch(API+window.RINO_CHAT.model()+":streamGenerateContent?alt=sse",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":cfg().aiKey},body:JSON.stringify(body),signal});
  if(!r.ok){let j={};try{j=await r.json()}catch{}throw fail(r.status,j.error&&j.error.message)}
  const rd=r.body.getReader(),dec=new TextDecoder();let buf="";
  for(;;){const{done,value}=await rd.read();buf+=done?dec.decode()+"\n":dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf("\n"))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l.startsWith("data:"))continue;let j;try{j=JSON.parse(l.slice(5))}catch{continue}if(j.error)throw fail(j.error.code,j.error.message);on(j)}
    if(done)break}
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
  let text="",stop=null;
  try{
    const contents=(typeof input==="string"?[{role:"user",content:input}]:input).map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
    while(contents.length&&contents[0].role!=="user")contents.shift();
    const extra=[];
    for(let i=0;i<(o.images||[]).length;i++)extra.push({text:"첨부 사진 "+(i+1)},{inlineData:{mimeType:o.images[i].type,data:await b64(o.images[i])}});
    for(const f of o.files||[])extra.push({text:"첨부 파일: "+f.name},f.blob.type==="application/pdf"?{inlineData:{mimeType:"application/pdf",data:await b64(f.blob)}}:{text:(await f.blob.text()).slice(0,200000)});
    contents[contents.length-1].parts.unshift(...extra);
    const body={contents};
    if(o.system)body.systemInstruction={parts:o.system.map(t=>({text:t}))};
    await turn(body,o.signal,j=>{
      if(j.promptFeedback&&j.promptFeedback.blockReason)stop="SAFETY";
      const c=j.candidates&&j.candidates[0];if(!c)return;
      for(const p of c.content&&c.content.parts||[])if(p.text&&!p.thought){text+=p.text;if(o.onText)o.onText({text})}
      if(c.finishReason)stop=c.finishReason});
    if(/SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(stop||""))throw{code:"refused"};
    if(!stop)throw{code:"cut"};
    if(!text.trim())throw{code:"empty_completion"};
    return{text,truncated:stop==="MAX_TOKENS"};
  }catch(e){
    if(e&&e.name==="AbortError")throw{code:"cancelled",text};
    throw{code:e&&e.code||"network",detail:e&&e.detail,text};
  }
}
sample.limits=async()=>({webSearch:false,images:{maxCount:5}});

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
