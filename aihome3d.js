/* ════════ AI 스튜디오 3D 사무실 (Three.js) ════════
   aihome.js 가 sync() 로 직원 상태를 넘기면, 클레이 캐릭터가 걸어가고 앉아서 일해요.
   · 비스듬히 내려다본 하얀 사무실. 전체 = 모두 모인 한 사무실, 층을 고르면 그 팀의 방
   · 일하는 중·지시 도착 = 자기 자리 / 확인 필요 = 앞으로 나와 손 흔들기 / 쉬는 중 = 자리·책장·화이트보드·소파
   · 드래그: 회전 · Ctrl+휠: 확대 · 직원이나 이름표 누르기: 그 직원 채팅
   WebGL 이 안 되면 window.AIH3D 가 만들어지지 않아 안내 문구가 나오고, 채팅은 그대로 쓸 수 있어요. */
import * as THREE from "./three.module.min.js";
const PI=Math.PI,YAW=PI/4,PITCH=.56,CALM=matchMedia("(prefers-reduced-motion: reduce)").matches;
let R,S,CAM,host=null,tags=null,RO=null,raf=0,last=0,key="",room=null,stat=null,FL=0,yaw=YAW,pitch=PITCH,zoom=1,drag=0,moved=0,onPick=null,seen=true;
const chars={},ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),V=new THREE.Vector3();
try{
  R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.setClearColor(0,0);
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  S=new THREE.Scene();CAM=new THREE.OrthographicCamera(-1,1,1,-1,.1,200);
  S.add(new THREE.HemisphereLight(0xffffff,0xe6e2de,2.15));
  const sun=new THREE.DirectionalLight(0xfffaf4,1.35);sun.position.set(-5,24,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:60});S.add(sun);
}catch(e){R=null}

/* ── 모양 도구 (재질은 색마다 하나만 만들어 같이 써요) ── */
const MATS={},mat=c=>MATS[c]||(MATS[c]=new THREE.MeshStandardMaterial({color:c,roughness:.82,metalness:0}));
const mesh=(geo,c,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m};
/* 모서리가 둥근 상자 */
function box(w,h,d,c,x,y,z,r=.08){
  r=Math.min(r,w/2.01,h/2.01,d/2.01);const s=new THREE.Shape(),a=w/2-r,b=h/2-r,k=Math.min(r*1.5,a,b);
  s.moveTo(-a+k,-b);s.lineTo(a-k,-b);s.quadraticCurveTo(a,-b,a,-b+k);s.lineTo(a,b-k);s.quadraticCurveTo(a,b,a-k,b);s.lineTo(-a+k,b);s.quadraticCurveTo(-a,b,-a,b-k);s.lineTo(-a,-b+k);s.quadraticCurveTo(-a,-b,-a+k,-b);
  const g=new THREE.ExtrudeGeometry(s,{depth:d-r*2,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:3});g.translate(0,0,-(d/2-r));return mesh(g,c,x,y,z);
}
const cyl=(r1,r2,h,c,x,y,z)=>mesh(new THREE.CylinderGeometry(r1,r2,h,24),c,x,y,z);
const ball=(r,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=mesh(new THREE.SphereGeometry(r,20,14),c,x,y,z);m.scale.set(sx,sy,sz);return m};
const at=(g,x,z,ry=0)=>{g.position.set(x,0,z);g.rotation.y=ry;return g};
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const WHITE="#f4f1ec",GREEN=["#5f8f58","#79a86c","#4c7a4a"];

/* ── 가구 ── */
function plant(h=1){const g=new THREE.Group(),r=rnd(7+Math.round(h*10));g.add(cyl(.62,.46,1.05,"#f0ece5",0,.53,0),cyl(.55,.55,.06,"#7b5f4a",0,1.05,0));
  for(let i=0;i<13;i++){const a=i*2.4,t=.35+r()*.5,l=ball(.5,GREEN[i%3],Math.cos(a)*t,1.5+(i/13)*1.7*h,Math.sin(a)*t,.42,1.05,.16);l.rotation.set(Math.sin(a)*.6,-a+PI/2,-Math.cos(a)*.6);g.add(l)}return g}
function smallPlant(x,y,z){const g=new THREE.Group();g.position.set(x,y,z);g.add(cyl(.2,.15,.3,"#efe9e0",0,.15,0));for(let i=0;i<6;i++)g.add(ball(.16,GREEN[i%3],Math.cos(i*1.05)*.13,.42+(i%3)*.09,Math.sin(i*1.05)*.13,.7,1.1,.7));return g}
function ivy(){const g=new THREE.Group(),r=rnd(33);g.add(box(1.5,.6,.7,"#f3efe9",0,0,.4,.1));
  for(let s=0;s<7;s++){const x=-.7+s*.23,n=5+Math.floor(r()*7);for(let i=0;i<n;i++)g.add(ball(.17,GREEN[(s+i)%3],x+(r()-.5)*.2,.35-i*.25,.68+r()*.14,1,.8,.5))}return g}
function shelf(){const g=new THREE.Group(),r=rnd(11),C=["#8a9b8c","#c9a27e","#d8cfc0","#6f8f9a","#c96f4e","#e6ddcf","#a9b7a4"],w=5.4,h=5;
  g.add(box(.16,h,1.2,WHITE,-w/2,h/2,0,.04),box(.16,h,1.2,WHITE,w/2,h/2,0,.04),box(w,h,.1,"#e7e2da",0,h/2,-.55,.03));
  for(let i=0;i<5;i++)g.add(box(w,.14,1.2,WHITE,0,.1+i*(h-.2)/4,0,.04));
  for(let i=0;i<4;i++){let x=-w/2+.25;const y=.18+i*(h-.2)/4;while(x<w/2-.5){if(r()<.13){g.add(box(1,.62,.85,i%2?"#ddd5c8":"#e9e4db",x+.6,y+.32,.02,.06));x+=1.3;continue}const bw=.13+r()*.1,bh=.62+r()*.28;g.add(box(bw,bh,.72,C[Math.floor(r()*7)],x+bw/2,y+bh/2,.04,.02));x+=bw+.03}}
  const p=smallPlant(1.6,h,0);p.scale.setScalar(1.8);g.add(p);return g}
function board(){const g=new THREE.Group();g.add(box(6,3.3,.16,"#d5d2cc",0,3.7,0,.06),box(5.7,3,.1,"#fbfaf8",0,3.7,.08,.04),box(3,.1,.35,"#d5d2cc",0,2.05,.2,.04));
  [["#f3d984",-1.9,4.4],["#a8d8cf",-1.15,4.4],["#f1b8a0",-1.9,3.65],["#f3d984",1.6,4.1],["#c9c0ec",2.2,4.5]].forEach(([c,x,y])=>g.add(box(.58,.58,.03,c,x,y,.16,.01)));
  [[0,4.6,1.6],[.1,4.2,1.8],[-.2,3.8,1.2],[-.3,3,3]].forEach(([x,y,w])=>g.add(box(w,.05,.02,"#aeb4be",x,y,.15,.005)));
  g.add(cyl(.05,.05,.4,"#3a6ea5",-.5,2.17,.25),cyl(.05,.05,.4,"#c8553d",.1,2.17,.25));g.children.slice(-2).forEach(m=>{m.rotation.z=PI/2});return g}
function win(){const g=new THREE.Group();g.add(box(4.4,3.4,.18,"#fbfaf8",0,4,0,.05));[-1,1].forEach(q=>g.add(box(1.98,3.05,.1,"#dcebf2",q*1.05,4,.07,.02)));g.add(box(4.7,.16,.5,"#fbfaf8",0,2.25,.15,.04));return g}
function chair(){const g=new THREE.Group();g.add(box(1.7,.24,1.6,WHITE,0,1.1,0,.12),box(1.6,1.35,.2,WHITE,0,2.05,-.82,.1),cyl(.1,.1,.7,"#b9b6b1",0,.72,0));
  [-1,1].forEach(q=>g.add(box(.14,.12,1,"#d8d4ce",q*.95,1.62,-.1,.05),box(.12,.5,.12,"#d8d4ce",q*.95,1.38,-.4,.04)));
  for(let i=0;i<5;i++){const a=i*PI*.4,l=box(.85,.1,.14,"#c9c5bf",Math.cos(a)*.42,.26,-Math.sin(a)*.42,.04);l.rotation.y=a;g.add(l,ball(.11,"#8d8a86",Math.cos(a)*.82,.11,-Math.sin(a)*.82))}return g}
/* 책상+의자: 직원은 원점에 앉아 +z 쪽을 봐요 */
const SCR_ON=new THREE.MeshBasicMaterial({color:"#bfe3f3"}),SCR_OFF=new THREE.MeshBasicMaterial({color:"#8f979f"});
function desk(k){const g=new THREE.Group();g.add(chair());const d=new THREE.Group();d.position.z=2.05;g.add(d);
  d.add(box(4.3,.18,2.1,"#faf8f5",0,1.72,0,.06),box(.16,1.65,2,"#f0ede8",-2,.83,0,.05),box(.16,1.65,2,"#f0ede8",2,.83,0,.05),box(3.9,.9,.1,"#efebe5",0,1.2,.85,.03));
  const q=k%2?1:-1;d.add(box(1.75,1.12,.12,"#f1efec",q*.75,2.68,.42,.05),box(.16,.5,.12,"#d6d3ce",q*.75,2,.5,.04),box(.8,.06,.5,"#d6d3ce",q*.75,1.85,.45,.03));
  const s=new THREE.Mesh(new THREE.PlaneGeometry(1.58,.95),SCR_OFF);s.position.set(q*.75,2.69,.35);s.rotation.y=PI;d.add(s);g.userData.scr=s;
  d.add(box(1.2,.06,.4,"#ebe8e3",q*.45,1.85,-.45,.03));
  if(k%3===0)d.add(smallPlant(-q*1.6,1.81,.3));else if(k%3===1)d.add(cyl(.17,.14,.34,["#c96f4e","#6f8f9a"][k%2],-q*1.35,1.98,.1));else d.add(box(.8,.12,.6,"#6f8f9a",-q*1.4,1.87,.2,.03),box(.74,.12,.56,"#c96f4e",-q*1.4,1.99,.2,.03));
  return g}
function sofa(){const g=new THREE.Group(),c="#d9cfc2",e="#cfc4b5";g.add(box(5.2,.8,2.2,c,0,.7,0,.22),box(5.2,1.5,.7,e,0,1.35,-.95,.25),box(.7,1.15,2.3,e,-2.6,.95,0,.25),box(.7,1.15,2.3,e,2.6,.95,0,.25));
  [["#c96f4e",-1.7],["#8fb0a5",1.75]].forEach(([k,x])=>{const p=box(.95,.95,.35,k,x,1.5,-.45,.17);p.rotation.set(-.3,0,x*.12);g.add(p)});return g}
function table(){const g=new THREE.Group();g.add(cyl(1.15,1.15,.14,"#faf8f5",0,.95,0),cyl(.12,.12,.9,"#d6d3ce",0,.48,0),cyl(.6,.65,.08,"#d6d3ce",0,.05,0),smallPlant(.3,1.02,-.3),cyl(.16,.13,.28,"#c96f4e",-.4,1.16,.3));return g}
function coffee(){const g=new THREE.Group();g.add(box(3,1.9,1.4,"#faf8f5",0,.95,0,.08),box(3.1,.14,1.5,"#d9c3a5",0,1.95,0,.05),box(.95,1.15,.9,"#4a4c52",-.7,2.6,0,.12),box(.6,.3,.1,"#c9ced4",-.7,2.85,.45,.03));[.35,.75,1.15].forEach((x,i)=>g.add(cyl(.15,.12,.28,["#fff","#c96f4e","#8fb0a5"][i],x,2.16,.1)));return g}
function boxes(){const g=new THREE.Group();g.add(box(1.8,1.3,1.5,"#dcc3a0",0,.66,0,.05),box(1.4,1.1,1.3,"#e5d0b2",.1,1.87,0,.05),box(1.3,1,1.2,"#d3b892",1.7,.51,.2,.05));g.add(box(.25,1.32,1.52,"#f4ecdf",0,.66,0,.02));return g}
function rug(w,d,c){const m=box(w,.05,d,c,0,.03,0,.02);m.castShadow=false;const g=new THREE.Group();g.add(m);return g}

/* ── 방 배치. 자리 [x,z,방향], spots 는 쉬는 곳, front 는 확인받으러 나오는 곳 ── */
const pod=(x,z)=>[[x-2.25,z-3.15,0],[x+2.25,z-3.15,0],[x-2.25,z+3.15,PI],[x+2.25,z+3.15,PI]];
const ROOMS={
  0:{w:26,d:24,seats:{younghwan:[-6.6,-6.4,PI/2],naru:[-6.6,-.6,PI/2],giho:0,harin:0,jisu:0,daon:0,mina:0,yujin:0,bizsetup:0,siyeon:0},
     props:[["shelf",-12.1,-4.2,PI/2],["board",-4.6,-11.7,0],["win",3,-11.8,0],["win",9,-11.8,0],["ivy",-12.7,3.2,PI/2,5.4],["plant",-11.6,-10.6],["plant",-11.5,.6],["plant",12,-10.7],["sofa",-10.6,7.4,PI/2],["table",-7.3,7.4],["rug",-8.6,7.4,PI/2,8,5.6,"#e3dcd2"],["coffee",12,-3.4,-PI/2]],
     spots:[[-10.2,-4.8,-PI/2],[-5.6,-9.7,PI],[-3.6,-9.7,PI],[-10.4,6.4,PI/2,1],[-10.4,8.7,PI/2,1],[10,-3.2,PI/2],[3,-10,.5]],front:[[-3,10.4],[-.2,10.4],[2.6,10.6],[5.4,10.6]]}};
{const P=[...pod(3.4,-5),...pod(7,5.4)];["giho","harin","jisu","daon","mina","yujin","bizsetup","siyeon"].forEach((n,i)=>{ROOMS[0].seats[n]=P[i]})}
const small=(ids,seats,extra=[],spots=[])=>({w:17,d:15,seats:Object.fromEntries(ids.map((n,i)=>[n,seats[i]])),props:[["shelf",-7.6,-1.6,PI/2],["board",-2.4,-7.2,0],["win",4.6,-7.3,0],["plant",-7.2,-6.2],["ivy",-8.2,4.6,PI/2,5.2],...extra],spots:[[-5.8,-1.8,-PI/2],[-3,-5.4,PI],[-1,-5.4,PI],...spots],front:[[-4,6],[-1.4,6.2],[4.8,6.2]]});
ROOMS[4]=small(["younghwan","naru","mina"],[[-.8,-2.2,0],[4.6,-2.2,0],[-4.6,3.2,PI/2]],[["plant",7.3,-6.2],["table",3.6,4.2]],[[5.6,4.4,-PI/2]]);
ROOMS[3]=small(["giho","harin","jisu","daon"],pod(2.4,-.2),[["plant",7.4,6.2]]);
ROOMS[2]=small(["yujin","bizsetup"],[[-.6,-1.6,0],[4.8,-1.6,0]],[["plant",7.3,-6.2],["boxes",-6.6,5.4,0],["table",5,5]],[[3,5.2,PI/2]]);
ROOMS[1]=small(["siyeon"],[[.6,-2.4,0]],[["coffee",7.4,-2,-PI/2],["sofa",4.2,4.4,PI],["rug",4.2,3.4,0,8,5.2,"#e3dcd2"],["boxes",-6.6,5.4,0]],[[5.4,-1.8,PI/2],[3.2,4.2,PI,1]]);
const SIZE={shelf:[2.7,.6],board:[3,.1],plant:[.6,.6],sofa:[2.9,1.1],table:[1.1,1.1],coffee:[1.5,.7],boxes:[1.6,.8]};

function build(){
  if(stat){S.remove(stat);stat.traverse(m=>m.geometry&&m.geometry.dispose())}
  const c=ROOMS[FL],G=stat=new THREE.Group();S.add(G);
  const w=c.w,d=c.d,H=6.6;room={...c,H,ob:[],desks:{}};
  const fl=box(w+.6,.6,d+.6,"#e2ded9",0,-.3,0,.1);fl.castShadow=false;G.add(fl);
  const wl=box(.6,H,d+.6,"#eeeae4",-w/2,H/2-.01,0,.06),wb=box(w+.6,H,.6,"#f2eee9",0,H/2-.01,-d/2,.06);wl.castShadow=wb.castShadow=false;G.add(wl,wb);
  [[.08,.4,d,"#faf8f5",-w/2+.34,.2,0],[w,.4,.08,"#faf8f5",0,.2,-d/2+.34]].forEach(a=>{const m=box(...a,.02);m.castShadow=false;G.add(m)});
  const MK={shelf,board,win,ivy,plant,sofa,table,coffee,boxes};
  c.props.forEach(([k,x,z,ry=0,a,b,e])=>{const o=at(k==="rug"?rug(a,b,e):MK[k](),x,z,ry);if(k==="ivy")o.position.y=a;G.add(o);
    const s=SIZE[k];if(s){const t=Math.abs(Math.sin(ry))>.5;room.ob.push([x,z,s[t?1:0],s[t?0:1]])}});
  Object.entries(c.seats).forEach(([id,[x,z,ry]],i)=>{const o=at(desk(i),x,z,ry);G.add(o);room.desks[id]=o.userData.scr;const t=Math.abs(Math.sin(ry))>.5,sx=Math.sin(ry)*2.05,sz=Math.cos(ry)*2.05;room.ob.push([x+sx,z+sz,t?1.05:2.15,t?2.15:1.05])});
  G.updateMatrixWorld(true);grid();
}
/* ── 길 찾기: 가구를 피해 걸어요 ── */
const C=.6;let GX=0,GZ=0,COST=null;
function grid(){GX=Math.ceil(room.w/C);GZ=Math.ceil(room.d/C);COST=new Float32Array(GX*GZ).fill(1);
  for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const x=(i+.5)*C-room.w/2,z=(j+.5)*C-room.d/2;if(room.ob.some(o=>Math.abs(x-o[0])<o[2]+.75&&Math.abs(z-o[1])<o[3]+.75))COST[j*GX+i]=25}}
function path(x0,z0,x1,z1){
  const ix=x=>Math.max(0,Math.min(GX-1,Math.floor((x+room.w/2)/C))),iz=z=>Math.max(0,Math.min(GZ-1,Math.floor((z+room.d/2)/C)));
  const A=iz(z0)*GX+ix(x0),B=iz(z1)*GX+ix(x1),D=new Float32Array(GX*GZ).fill(1e9),P=new Int32Array(GX*GZ).fill(-1),Q=[A];D[A]=0;
  for(let h=0;h<Q.length&&h<60000;h++){const n=Q[h],i=n%GX,j=(n/GX)|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const X=i+a,Y=j+b;if(X<0||Y<0||X>=GX||Y>=GZ)continue;const m=Y*GX+X,v=D[n]+COST[m]*(a&&b?1.42:1);if(v<D[m]-1e-4){D[m]=v;P[m]=n;Q.push(m)}}}
  const L=[];for(let n=B,k=0;n>=0&&n!==A&&k<999;n=P[n],k++)L.unshift([(n%GX+.5)*C-room.w/2,(((n/GX)|0)+.5)*C-room.d/2]);
  L.pop();L.push([x1,z1]);return L;
}

/* ── 클레이 캐릭터: 둥근 몸 하나에 점 눈. 직원마다 색이 달라요 ── */
const BEAN=(()=>{const p=[[0,0],[.5,.02],[.86,.14],[1.04,.42],[1.08,.8],[1.02,1.3],[.95,1.8],[.88,2.2],[.74,2.6],[.5,2.88],[.24,3],[0,3.03]].map(a=>new THREE.Vector2(a[0],a[1]));return new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(30).map(v=>new THREE.Vector2(Math.max(0,v.x),v.y)),32)})();
const CAP=new THREE.CapsuleGeometry(.23,.72,6,14),LEG=new THREE.CapsuleGeometry(.3,.28,6,14),EYE=new THREE.SphereGeometry(.085,12,10),INK="#26222a";
function makeChar(a){
  const g=new THREE.Group(),m=new THREE.Group();g.add(m);
  const b=mesh(BEAN,a.color,0,.5,0);b.scale.z=.88;m.add(b);
  const limb=(geo,x,y,z,oy)=>{const p=new THREE.Group();p.position.set(x,y,z);p.add(mesh(geo,a.color,0,oy,0));m.add(p);return p};
  const armL=limb(CAP,-.93,1.95,.1,-.42),armR=limb(CAP,.93,1.95,.1,-.42),legL=limb(LEG,-.45,.72,0,-.3),legR=limb(LEG,.45,.72,0,-.3);
  const eyes=[-1,1].map(q=>{const e=mesh(EYE,INK,q*.26,2.62,.77);e.scale.set(.9,1.25,.6);e.castShadow=false;m.add(e);return e});
  if(a.glasses)[-1,1].forEach(q=>{const t=mesh(new THREE.TorusGeometry(.19,.03,8,24),INK,q*.26,2.62,.84);m.add(t)});
  if(a.headset){const t=mesh(new THREE.TorusGeometry(.9,.06,8,28,PI),"#4a4c52",0,2.62,0);m.add(t,ball(.2,"#4a4c52",-.88,2.6,0,.6,1,1),ball(.2,"#4a4c52",.88,2.6,0,.6,1,1))}
  g.traverse(o=>{if(o.isMesh)o.userData.agent=a.agent});
  const tag=document.createElement("button");tag.type="button";tag.className="tg3";tag.innerHTML="<i></i><b></b><span></span>";tag.onclick=()=>onPick&&onPick(a.agent);
  g.userData={agent:a.agent,m,armL,armR,legL,legR,eyes,tag,ph:Math.random()*6,state:"",path:[],goal:null,sit:0,until:0};
  S.add(g);return g;
}

/* 어디로 갈지: 상태가 바뀌거나, 쉬는 중이면 20~45초마다 자리를 옮겨요 */
function decide(u,now){
  const seat=room.seats[u.agent],home=seat?{x:seat[0],z:seat[1],ry:seat[2],sit:1,k:"seat"}:null,used=new Set(Object.values(chars).filter(c=>c.userData!==u&&c.visible&&c.userData.goal).map(c=>c.userData.goal.k));
  const free=(L,p)=>L.map((s,i)=>[p+i,s]).filter(([k])=>!used.has(k));
  if(u.state==="check"){const f=free(room.front,"f")[0];if(f)return{x:f[1][0],z:f[1][1],ry:PI/4,k:f[0],wave:1}}
  if(u.state==="rest"&&!CALM){u.until=now+20+Math.random()*25;const L=free(room.spots,"s");if(L.length&&(Math.random()<.45||!home)){const [k,s]=L[Math.floor(Math.random()*L.length)];return{x:s[0],z:s[1],ry:s[2],sit:s[3]?2:0,k}}}
  return home||{x:0,z:room.d/2-2,ry:PI/4,k:"x"};
}
function sync(cfg){
  if(!R)return;onPick=cfg.onPick;const nf=cfg.floor||0,fresh=nf!==FL||!room,now=performance.now()/1000;FL=nf;
  if(fresh)build();
  const live=new Set();
  cfg.agents.forEach(a=>{live.add(a.agent);
    const g=chars[a.agent]||(chars[a.agent]=makeChar(a)),u=g.userData;g.visible=FL?a.f===FL:true;
    if(fresh)u.goal=null;
    const ch=u.state!==a.state;u.state=a.state;
    const t=u.tag;t.className="tg3 "+a.state+(a.on?" on":"");t.children[1].textContent=a.name;t.children[2].textContent=a.role;t.setAttribute("aria-label",`${a.name} ${a.role}, ${a.label}. 채팅 열기`);t.title=a.label;if(tags&&t.parentNode!==tags)tags.appendChild(t);
    t.style.display=g.visible?"":"none";
    if(g.visible&&(ch||!u.goal)){const first=!u.goal,p=u.goal=decide(u,now);
      if(first){g.position.set(p.x,0,p.z);g.rotation.y=p.ry;u.path=[];u.sit=p.sit?1:0}else u.path=path(g.position.x,g.position.z,p.x,p.z)}
  });
  Object.keys(chars).forEach(k=>{if(!live.has(k)){S.remove(chars[k]);chars[k].userData.tag.remove();delete chars[k]}});
  for(const k in room.desks)room.desks[k].material=["work","check"].includes((chars[k]||{userData:{}}).userData.state)?SCR_ON:SCR_OFF;
}
const turn=(o,to,k)=>{const d=to-o.rotation.y;o.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*k};

function frame(ms){
  raf=requestAnimationFrame(frame);
  if(!host||!document.body.contains(host)){cancelAnimationFrame(raf);raf=0;return}
  if(!seen||ms-last<30)return; /* 화면 밖이면 쉬고, 초당 30장만 그려 배터리를 아껴요 */
  const dt=Math.min((ms-last)/1000,.1),t=ms/1000;last=ms;if(!room)return;
  Object.values(chars).forEach(g=>{if(!g.visible)return;const u=g.userData,q=u.goal;if(!q)return;
    if(u.state==="rest"&&!u.path.length&&t>u.until&&!CALM){const p=decide(u,t);if(p.k!==q.k){u.goal=p;u.path=path(g.position.x,g.position.z,p.x,p.z)}return}
    const sw=Math.sin(t*9+u.ph),ease=Math.min(1,dt*9),mv=u.path.length>0;let aL=0,aR=0,aRz=0,lg=0,tilt=0,bob=0;
    if(mv){const [px,pz]=u.path[0],dx=px-g.position.x,dz=pz-g.position.z,d=Math.hypot(dx,dz),s=3.4*dt;
      if(d<=s){g.position.x=px;g.position.z=pz;u.path.shift()}else{g.position.x+=dx/d*s;g.position.z+=dz/d*s;turn(g,Math.atan2(dx,dz),ease)}
      aL=sw*.6;aR=-sw*.6;lg=sw*.7;tilt=sw*.06;bob=Math.abs(sw)*.1}
    else{turn(g,q.ry,ease);
      if(u.state==="work"&&q.k==="seat"){aL=-1.15+Math.sin(t*13+u.ph)*.13;aR=-1.15+Math.cos(t*13+u.ph)*.13}
      else if(q.wave&&!CALM){aR=0;aRz=2.5+Math.sin(t*7)*.3}
      else if(q.k==="seat")aL=aR=-.75;
      if(!CALM)bob=Math.sin(t*1.8+u.ph)*.03}
    u.sit+=((!mv&&q.sit?1:0)-u.sit)*ease;
    u.m.position.y=u.sit*(q.sit===2?.75:.72)+bob;u.m.rotation.z=tilt;
    u.armL.rotation.x+=(aL-u.armL.rotation.x)*ease;u.armR.rotation.x+=(aR-u.armR.rotation.x)*ease;u.armR.rotation.z+=(aRz+.18-u.armR.rotation.z)*ease;u.armL.rotation.z=-.18;
    u.legL.rotation.x=lg-u.sit*1.4;u.legR.rotation.x=-lg-u.sit*1.4;
    const bl=!CALM&&(t+u.ph)%4.2<.13?.12:1.25;u.eyes.forEach(e=>{e.scale.y=bl});
  });
  camera();R.render(S,CAM);labels();
}
/* 방이 화면에 꽉 차게. 폰처럼 좁으면 양옆을 조금 잘라 직원을 크게 보여요 */
function camera(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const P=Math.min(1.05,pitch+(w<620?.16:0));
  CAM.position.set(Math.sin(yaw)*Math.cos(P)*60,Math.sin(P)*60,Math.cos(yaw)*Math.cos(P)*60);CAM.lookAt(0,0,0);CAM.updateMatrixWorld();
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const X=room.w/2+.4,Z=room.d/2+.4;
  [[-X,0,-Z],[-X,room.H,-Z],[X,0,-Z],[X,room.H,-Z],[-X,0,Z],[-X,room.H,Z],[X,0,Z]].forEach(p=>{V.set(...p).applyMatrix4(CAM.matrixWorldInverse);x0=Math.min(x0,V.x);x1=Math.max(x1,V.x);y0=Math.min(y0,V.y);y1=Math.max(y1,V.y)});
  const top=w<620?118:96,bot=74,crop=w<620?.77:FL?1:.93,u=Math.max((x1-x0)*crop/w,(y1-y0)/(h-top-bot))*zoom,cx=(x0+x1)/2,cy=(y0+y1)/2+(top-bot)/2*u;
  CAM.left=cx-w*u/2;CAM.right=cx+w*u/2;CAM.top=cy+h*u/2;CAM.bottom=cy-h*u/2;CAM.updateProjectionMatrix();
}
/* 이름표: 머리 위에 붙이고, 겹치면 위로 밀어요 */
function labels(){
  const w=host.clientWidth,h=host.clientHeight,L=[];
  Object.values(chars).forEach(g=>{if(!g.visible)return;const u=g.userData;V.set(g.position.x,u.m.position.y+3.75,g.position.z).project(CAM);u.tw=u.tag.offsetWidth||60;L.push({u,x:Math.max(u.tw/2+6,Math.min(w-u.tw/2-6,(V.x+1)/2*w)),y:(1-V.y)/2*h})});
  L.sort((a,b)=>b.y-a.y).forEach((a,i)=>{for(let k=0;k<i;k++){const b=L[k];if(Math.abs(a.x-b.x)<(a.u.tw+b.u.tw)/2+3&&Math.abs(a.y-b.y)<31)a.y=b.y-31}
    a.u.ly=a.u.ly==null||Math.abs(a.u.ly-a.y)>90?a.y:a.u.ly+(a.y-a.u.ly)*.35;a.u.tag.style.transform=`translate(${a.x.toFixed(1)}px,${a.u.ly.toFixed(1)}px) translate(-50%,-100%)`});
}
function size(){if(host&&host.clientWidth)R.setSize(host.clientWidth,host.clientHeight,false)}
function mount(el){
  if(!R||!el)return;host=el;const cv=R.domElement;
  if(cv.parentNode!==el){el.innerHTML="";el.appendChild(cv);tags=document.createElement("div");tags.className="tgs";el.appendChild(tags);Object.values(chars).forEach(g=>{tags.appendChild(g.userData.tag);g.userData.ly=null});
    if(RO)RO.disconnect();RO=new ResizeObserver(size);RO.observe(el);if(mount.io)mount.io.disconnect();mount.io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting});mount.io.observe(el);size()}
  if(!raf)raf=requestAnimationFrame(frame);
  if(cv._b)return;cv._b=1; /* 캔버스는 하나를 계속 쓰니 누르기·끌기는 한 번만 달아요 */
  let lx=0,ly=0;cv.style.cssText="width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";
  cv.addEventListener("pointerdown",e=>{drag=1;moved=0;lx=e.clientX;ly=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch{}});
  cv.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);yaw=Math.max(.2,Math.min(1.37,yaw-dx*.005));pitch=Math.max(.32,Math.min(1.05,pitch+dy*.004))});
  cv.addEventListener("pointerup",e=>{drag=0;if(moved<6&&onPick){const r=cv.getBoundingClientRect();mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,CAM);const h=ray.intersectObjects(Object.values(chars).filter(c=>c.visible),true)[0];if(h)onPick(h.object.userData.agent)}});
  cv.addEventListener("pointercancel",()=>{drag=0});
  cv.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=Math.max(.45,Math.min(1.3,zoom+e.deltaY*.002))},{passive:false});
}
if(R)window.AIH3D={sync,mount,focus(){zoom=1;yaw=YAW;pitch=PITCH}};
window.dispatchEvent(new Event("aih3d-ready"));
