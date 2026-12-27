/* ════════ AI 스튜디오 3D 사무실 (Three.js) ════════
   aihome.js 가 aihome3d-sync 로 직원 상태·목표를 넘기면, 3D 캐릭터가 걸어가고 앉아서 일해요.
   · 앞이 트인 4층 건물. 층마다 팀이 나뉘고, 층을 고르면 그 층만 크게 보여요
   · 드래그: 회전 · 휠: 확대 · 직원 클릭: 그 직원 채팅
   WebGL 이 안 되면 window.AIH3D 가 만들어지지 않아 안내 문구가 나오고, 채팅은 그대로 쓸 수 있어요. */
import * as THREE from "./three.module.min.js";
let RO=null,R,S,CAM,host=null,raf=0,key="",yaw=-.28,pitch=.17,zoom=1,FL=0,camY=14,camD=62,drag=0,moved=0,onPick=null;
const chars={},clock=new THREE.Clock(),ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
/* 자리: x 0~100(왼→오), y 0~100(안쪽→앞쪽), 층 1~4 */
const BW=31,BD=10.5,FH=7.5,SL=1.5; /* 건물 폭·깊이·층 높이·층 간판 두께 */
const W=(x,y)=>[(x-50)/100*BW,(y-50)/100*BD],FY=f=>((f||1)-1)*FH;
const floors={};let NF=4;
try{
  R=new THREE.WebGLRenderer({antialias:true,alpha:false});R.setPixelRatio(Math.min(devicePixelRatio,2));R.setClearColor(0xf3f1ec);
  S=new THREE.Scene();S.fog=new THREE.Fog(0xf3f1ec,150,300);
  CAM=new THREE.PerspectiveCamera(32,1.45,.1,320);
  S.add(new THREE.HemisphereLight(0xffffff,0xffffff,2.1));
  const sun=new THREE.DirectionalLight(0xffffff,.55);sun.position.set(-20,40,25);S.add(sun);
}catch(e){R=null}
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0,...o});
function box(w,h,d,c,x,y,z,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,o));m.position.set(x,y,z);return m}
function label(text,color="#1f2430",bg="rgba(255,255,255,.92)",w=256,h=64,fs=30){
  const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
  g.fillStyle=bg;const r=h/2;g.beginPath();g.moveTo(r,0);g.arcTo(w,0,w,h,r);g.arcTo(w,h,0,h,r);g.arcTo(0,h,0,0,r);g.arcTo(0,0,w,0,r);g.fill();
  g.fillStyle=color;g.font=`800 ${fs}px sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2+2);
  const t=new THREE.CanvasTexture(c);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));sp.renderOrder=10;sp.userData.text=text;return sp;
}
const hex=s=>new THREE.Color(s);

/* 층 간판: 바닥판 앞면에 팀 이름을 적어요 */
function sign(text,w,h,bg,fg="#3a3346"){
  const k=64,c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext("2d");
  g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);let fs=c.height*.64;g.textAlign="center";g.textBaseline="middle";g.fillStyle=fg;
  do{g.font=`800 ${fs}px sans-serif`;fs-=2}while(g.measureText(text).width>c.width*.92&&fs>14);
  g.fillText(text,c.width/2,c.height/2+2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
}
function blob(w,d,x,z){const m=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.09,depthWrite:false}));m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.set(x,.05,z);return m}
function plant(G,x,y){const [X,Z]=W(x,y),pl=new THREE.Group();pl.position.set(X,0,Z);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.5,.38,.8,12),mat(0xc8553d));pot.position.y=.4;pl.add(pot);
  for(let i=0;i<5;i++){const lf=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),mat(0x4caf6e));lf.scale.set(1,1.6,1);lf.position.set(Math.cos(i*1.3)*.3,1.2+i*.12,Math.sin(i*1.3)*.3);pl.add(lf)}G.add(pl)}
const wipe=o=>o.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose()}});
function build(cfg){
  /* 정적 장면 다시 만들기 */
  [...S.children].filter(o=>o.userData.stat).forEach(o=>{S.remove(o);wipe(o)});
  const out=new THREE.Group();out.userData.stat=1;S.add(out);floors[0]=out;
  const N=cfg.floors.length,top=FY(N)+FH-SL;
  const gr=new THREE.Mesh(new THREE.CircleGeometry(34,48),mat(0xe4e9dd));gr.rotation.x=-Math.PI/2;gr.position.y=-SL-.02;out.add(gr);
  out.add(box(BW+1.2,.5,BD+1.2,0xd8cfc0,0,top+.25,0));
  [-1,1].forEach(q=>out.add(box(.4,top,.4,0xd8cfc0,q*(BW/2-.05),top/2,-BD/2+.2)));
  cfg.floors.forEach(fl=>{
    const G=new THREE.Group();G.userData.stat=1;G.position.y=FY(fl.f);S.add(G);floors[fl.f]=G;
    G.add(box(BW,SL-.05,BD,0xe9e2d6,0,-SL/2-.025,0));
    G.add(box(BW,FH-SL,.25,0xf7f3ea,0,(FH-SL)/2,-BD/2+.1));
    const tagW=2.6,fw=BW-tagW,t=sign(fl.f+"F",tagW,SL,"#1f2430","#ffffff");t.position.set(-BW/2+tagW/2,-SL/2,BD/2+.02);G.add(t);
    fl.zones.forEach(([n,a,b,c])=>{
      const x0=W(a,0)[0],x1=W(b,0)[0],w=x1-x0,cx=(x0+x1)/2;
      G.add(box(w-.16,.1,BD-.5,hex(c),cx,0,.1));
      G.add(box(w-.16,.5,.06,hex(c),cx,.4,-BD/2+.26));
      const L=Math.max(x0,-BW/2+tagW),sg=sign(n,x1-L,SL,c);sg.position.set((L+x1)/2,-SL/2,BD/2+.02);G.add(sg);
      if(a>0)G.add(box(.14,2.4,BD*.45,0xffffff,x0,1.2,-BD*.27,{transparent:true,opacity:.75}));
      const k=Math.max(1,Math.floor(w/5.6));for(let i=0;i<k;i++){const wx=x0+w*(i+.5)/k;G.add(box(2.9,2.1,.06,0xffffff,wx,3.75,-BD/2+.25));G.add(box(2.6,1.8,.08,0xcfe6f5,wx,3.75,-BD/2+.27))}
    });
    (fl.items||[]).forEach(([k,x,y])=>{const [X,Z]=W(x,y);
      if(k==="plant")plant(G,x,y);
      else if(k==="box"){G.add(blob(2.4,1.6,X,Z),box(3.4,2.4,2.4,0x9bb8e8,X,1.25,Z),box(3.6,.3,2.6,0x7f9fd4,X,2.55,Z))}
      else if(k==="sofa"){const q=new THREE.Group();q.position.set(X,0,Z);q.add(blob(3.2,1.5,0,0),box(5,.9,2,0xe8805f,0,.65,0),box(5,1.3,.6,0xd96e4d,0,1.2,-.8),box(.6,1.1,2,0xd96e4d,-2.5,.9,0),box(.6,1.1,2,0xd96e4d,2.5,.9,0));G.add(q)}
      else if(k==="coffee")G.add(blob(1.1,1,X,Z),box(1.4,1.1,1.4,0xffffff,X,.55,Z),box(.9,.2,.9,0x7a4b2a,X,1.2,Z));
    });
    cfg.desks.filter(d=>d.f===fl.f).forEach(d=>{
      const [X,Z]=W(d.x,d.y),g=new THREE.Group();g.position.set(X,0,Z+1.6);g.add(blob(3,1.5,0,0));
      g.add(box(4.8,.24,1.9,0xcdb48a,0,1.3,0));[[-2.1,-.7],[2.1,-.7],[-2.1,.7],[2.1,.7]].forEach(p=>g.add(box(.22,1.2,.22,0xb39a70,p[0],.6,p[1])));
      /* 화면은 옆으로 비켜 놓아서 직원 얼굴이 보여요 */
      g.add(box(1.7,1.15,.12,0x2b2f3a,1.45,2.2,-.1),box(1.5,.95,.06,d.on?0x7fd6ff:0x4a5060,1.45,2.2,-.02,d.on?{emissive:0x4aa8d8,emissiveIntensity:.8}:{}),box(.25,.4,.25,0x2b2f3a,1.45,1.55,-.1));
      g.add(box(.7,.1,.9,0xffffff,-1.5,1.48,.1));
      G.add(g);
    });
  });
}

const GRAD=(()=>{const t=new THREE.DataTexture(new Uint8Array([120,190,255]),3,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const toon=c=>new THREE.MeshToonMaterial({color:c,gradientMap:GRAD});
const OLM=new THREE.MeshBasicMaterial({color:0x3a2e2a,side:THREE.BackSide});
/* 툰 셰이딩 + 외곽선(뒤집은 껍질) 메시 */
function part(geo,c,x,y,z,o={}){const m=new THREE.Mesh(geo,toon(c));m.position.set(x,y,z);
  if(o.sx||o.sy||o.sz)m.scale.set(o.sx||1,o.sy||1,o.sz||1);
  if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;
  if(o.ol!==0){const k=new THREE.Mesh(geo,OLM);k.scale.setScalar(1+(o.ol||.07));m.add(k)}return m}
const sph=(r)=>new THREE.SphereGeometry(r,24,18),cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,16);
function hairFor(style,hc){
  const h=new THREE.Group(),C=hex(hc);
  const capm=part(new THREE.SphereGeometry(1.03,24,16,0,Math.PI*2,0,Math.PI*.56),C,0,.06,-.04,{rx:-.28});h.add(capm);
  const fringe=(n)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.42;h.add(part(sph(.26),C,x,.66,.74,{sy:1.1,sz:.7}))}};
  if(style==="short"){fringe(4)}
  else if(style==="spiky"){for(let i=0;i<6;i++){const a=i/6*Math.PI*2;h.add(part(new THREE.ConeGeometry(.2,.55,8),C,Math.cos(a)*.62,.98,Math.sin(a)*.55-.05,{rz:-Math.cos(a)*.5,rx:Math.sin(a)*.5}))}h.add(part(new THREE.ConeGeometry(.22,.6,8),C,0,1.12,0))}
  else if(style==="side"){fringe(3);h.add(part(sph(.34),C,.55,.62,.62,{sy:.8}))}
  else if(style==="bob"||style==="wavy"){fringe(5);h.add(part(cap(.3,.7),C,-.86,-.28,-.05));h.add(part(cap(.3,.7),C,.86,-.28,-.05));h.add(part(sph(.95),C,0,-.1,-.45,{sy:.95}));if(style==="wavy"){h.add(part(sph(.34),C,-.9,-.78,-.05));h.add(part(sph(.34),C,.9,-.78,-.05))}}
  else if(style==="pony"){fringe(4);h.add(part(sph(.3),C,0,.5,-.98));h.add(part(cap(.26,.7),C,0,-.2,-1.12,{rx:.25}))}
  else if(style==="bun"){fringe(4);h.add(part(sph(.42),C,0,1.1,-.2))}
  else if(style==="cap"){h.remove(capm);h.add(part(new THREE.SphereGeometry(1.06,24,16,0,Math.PI*2,0,Math.PI*.5),0x3b4a6b,0,.1,-.02,{rx:-.1}));h.add(part(new THREE.BoxGeometry(1.4,.12,.8),0x3b4a6b,0,.14,.95,{rx:.15}))}
  return h;
}
function propFor(id){
  const g=new THREE.Group();const B=(w,h,d,c,x=0,y=0,z=0,o)=>g.add(part(new THREE.BoxGeometry(w,h,d),c,x,y,z,{ol:.06,...o}));
  if(id==="younghwan"){B(.8,1,.1,0xffffff);B(.6,.1,.02,0xc8553d,0,.25,.07);B(.6,.08,.02,0x9aa3b2,0,.05,.07);B(.6,.08,.02,0x9aa3b2,0,-.15,.07)}
  else if(id==="naru"){g.add(part(cap(.2,.3),0x5fd0c0,0,0,0));g.add(part(sph(.34),0x5fd0c0,0,-.3,0))}
  else if(id==="giho"){B(.7,.9,.12,0xf6e7a8);B(.7,.1,.14,0xc8553d,0,.4,0)}
  else if(id==="harin"){B(.8,.95,.2,0x8a5a3a);B(.7,.85,.05,0xfff6e0,0,0,.11)}
  else if(id==="jisu"){B(.5,.9,.1,0xff8fb0);g.add(part(sph(.14),0xff4d7a,0,.15,.08,{sz:.4}))}
  else if(id==="daon"){B(.5,.9,.1,0x6aa5ff);B(.34,.18,.04,0xffffff,0,.15,.07);B(.26,.14,.04,0xdbe9ff,.04,-.12,.07)}
  else if(id==="yujin"){g.add(part(new THREE.CylinderGeometry(.42,.42,.1,24),0xffc533,0,0,0,{rx:Math.PI/2}))}
  else if(id==="mina"){B(.65,.9,.12,0x9aa3b2);B(.5,.22,.04,0xcfe8d8,0,.25,.07);for(let i=0;i<6;i++)B(.12,.1,.04,0xffffff,(i%3-1)*.17,-.05-Math.floor(i/3)*.2,.07,{ol:0})}
  else if(id==="bizsetup"){B(1,.07,.07,0xd9a441,0,.4,0);B(.07,.9,.07,0xd9a441,0,0,0);g.add(part(new THREE.CylinderGeometry(.3,.3,.06,16),0xd9a441,-.45,.12,0),part(new THREE.CylinderGeometry(.3,.3,.06,16),0xd9a441,.45,.12,0))}
  return g;
}
function makeChar(a){
  const g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(.82);g.add(m);
  const SK=hex(a.skin),CL=hex(a.color);
  /* children[0]=몸, [1]=머리(frame 에서 사용) */
  const body=new THREE.Group();m.add(body);
  body.add(part(cap(.58,.5),CL,0,1.08,0));
  body.add(part(new THREE.BoxGeometry(.5,.12,.04),0xffffff,0,1.55,.5,{ol:0}));
  const legL=part(cap(.2,.2),0x3a3f52,-.3,.38,0),legR=part(cap(.2,.2),0x3a3f52,.3,.38,0);body.add(legL,legR);
  body.add(part(sph(.26),0x2b2b33,-.3,.16,.12,{sz:1.4,sy:.7}),part(sph(.26),0x2b2b33,.3,.16,.12,{sz:1.4,sy:.7}));
  const head=new THREE.Group();head.position.y=2.72;m.add(head);
  head.add(part(sph(.97),SK,0,0,0));
  [-1,1].forEach(sx=>{
    head.add(part(sph(.15),0x2b2230,sx*.36,-.02,.88,{sy:1.45,sz:.55,ol:0}));
    head.add(part(sph(.05),0xffffff,sx*.36+.04,.08,.96,{ol:0}));
    head.add(part(sph(.16),0xff9a9a,sx*.62,-.3,.74,{sy:.55,sz:.4,ol:0}));
    head.add(part(sph(.15),SK,sx*.98,-.05,0,{sx:.5,ol:.06}));
  });
  const sm=part(new THREE.TorusGeometry(.14,.03,6,14,Math.PI),0x9a4a3a,0,-.36,.93,{rx:0,ol:0});sm.rotation.z=Math.PI;head.add(sm);
  if(a.glasses){[-1,1].forEach(sx=>head.add(part(new THREE.TorusGeometry(.27,.04,8,20),0x2b2b33,sx*.36,-.02,.96,{ol:0})));head.add(part(new THREE.BoxGeometry(.2,.04,.04),0x2b2b33,0,.0,.98,{ol:0}))}
  head.add(hairFor(a.style||"short",a.hair));
  if(a.agent==="siyeon"){head.add(part(new THREE.TorusGeometry(.98,.06,8,24,Math.PI),0x2b2b33,0,0,0,{ol:0,rz:0}));head.add(part(cap(.05,.35),0x2b2b33,.55,-.5,.8,{rz:1.2,ol:0}))}
  const mkArm=sx=>{const p=new THREE.Group();p.position.set(sx*.76,1.55,0);p.add(part(cap(.17,.45),CL,0,-.4,0));p.add(part(sph(.19),SK,0,-.88,0));m.add(p);return p};
  const armL=mkArm(-1),armR=mkArm(1);
  const prop=propFor(a.agent);prop.position.set(0,1.1,.78);prop.rotation.x=-.1;m.add(prop);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.14}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
  const nb=label(a.name);nb.position.y=4.25;g.add(nb);
  g.traverse(o=>{if(o.isMesh)o.userData.agent=a.agent});
  g.userData={agent:a.agent,armL,armR,nb,body,head,legL,legR,t:null,moving:false,ph:Math.random()*6,state:a.state};
  S.add(g);return g;
}

/* 이름표(배경색=상태). 층을 고르면 상태 글자까지 보여요 */
function big(sp,text,color,bg){if(sp.userData.k===text+bg)return;const n=label(text,color,bg,Math.max(120,44+[...text].reduce((w,c)=>w+(c===" "?11:c==="·"?14:38),0)),60,40);if(sp.material.map)sp.material.map.dispose();sp.material.map=n.material.map;n.material.map.colorSpace=THREE.SRGBColorSpace;const im=n.material.map.image;const q=FL?1.15:1.5;sp.scale.set(q*im.width/im.height,q,1);sp.userData.k=text+bg}
function sync(cfg){
  if(!R)return;
  onPick=cfg.onPick;
  FL=cfg.floor||0;NF=cfg.floors.length;
  const k=JSON.stringify([cfg.floors,cfg.desks]);
  if(k!==key){key=k;build(cfg)}
  cfg.agents.forEach(a=>{
    let g=chars[a.agent];
    if(!g){g=chars[a.agent]=makeChar(a);const [x,z]=W(a.x,a.y);g.position.set(x,FY(a.f),z)}
    const [tx,tz]=W(a.x,a.y);g.userData.t=[tx,tz];g.userData.f=a.f;g.userData.state=a.state;
    const col={work:["#c8553d","#fff"],wait:["#6b4cf0","#fff"],check:["#ff9500","#fff"],rest:["#8a8f9c","#fff"]}[a.state]||["#888","#fff"];
    big(g.userData.nb,FL?a.name+" · "+a.label:a.name,col[1],col[0]);
  });
}

function frame(){
  raf=requestAnimationFrame(frame);
  if(!host||!document.body.contains(host)){cancelAnimationFrame(raf);raf=0;return}
  const dt=Math.min(clock.getDelta(),.1),t=clock.elapsedTime;
  /* 화면 비율에 맞춰 건물(또는 고른 층)이 꽉 차게 */
  const T=.2867,hh=FL?4.6:(NF*FH+4.6)/2,wd=(BW/2+1)/(T*CAM.aspect),want=(Math.max(hh/T,wd)+BD/2)*zoom,wy=FL?FY(FL)+1.9:(NF*FH-SL)/2-.5,e=Math.min(1,dt*7);
  camD+=(want-camD)*e;camY+=(wy-camY)*e;
  CAM.position.set(Math.sin(yaw)*Math.cos(pitch)*camD,camY+Math.sin(pitch)*camD,Math.cos(yaw)*Math.cos(pitch)*camD);CAM.lookAt(0,camY,0);
  for(const f in floors)floors[f].visible=!FL||+f===FL;
  Object.values(chars).forEach(g=>{
    const u=g.userData,Y=FY(u.f);if(!u.t)return;
    g.visible=!FL||u.f===FL;if(!g.visible)return;
    const dx=u.t[0]-g.position.x,dz=u.t[1]-g.position.z,d=Math.hypot(dx,dz);
    if(d>.08){const sp=Math.min(d,5.5*dt);g.position.x+=dx/d*sp;g.position.z+=dz/d*sp;
      const want=Math.atan2(dx,dz);let diff=want-g.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));g.rotation.y+=diff*Math.min(1,dt*10);
      u.moving=true;g.position.y=Y+Math.abs(Math.sin(t*10+u.ph))*.18;u.armL.rotation.x=Math.sin(t*10+u.ph)*.8;u.armR.rotation.x=-Math.sin(t*10+u.ph)*.8;u.legL.rotation.x=-Math.sin(t*10+u.ph)*.5;u.legR.rotation.x=Math.sin(t*10+u.ph)*.5;
    }else{
      u.moving=false;g.position.y=Y;u.legL.rotation.x=u.legR.rotation.x=0;
      let diff=0-g.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));g.rotation.y+=diff*Math.min(1,dt*6);
      if(u.state==="work"){u.armL.rotation.x=-.9+Math.sin(t*14+u.ph)*.25;u.armR.rotation.x=-.9+Math.cos(t*14+u.ph)*.25;u.head.rotation.x=.12}
      else{u.armL.rotation.x*=.9;u.armR.rotation.x*=.9;u.head.rotation.x=0;g.position.y=Y+(u.state==="rest"?Math.sin(t*1.6+u.ph)*.04:0)}
    }
  });
  R.render(S,CAM);
}

function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight||w/1.45;R.setSize(w,h,false);R.domElement.style.width="100%";R.domElement.style.height="100%";CAM.aspect=w/h;CAM.updateProjectionMatrix()}
function mount(el){
  if(!R||!el)return;host=el;if(R.domElement.parentNode!==el){el.innerHTML="";el.appendChild(R.domElement)}
  size();if(!raf)frame();
  if(!el._b){el._b=1;if(RO)RO.disconnect();RO=new ResizeObserver(size);RO.observe(el)}
  if(!R.domElement._b){R.domElement._b=1; /* 캔버스는 하나를 계속 쓰니 누르기·끌기는 한 번만 달아요 */
    const cv=R.domElement;let lx=0,ly=0,pinch=0;
    cv.addEventListener("pointerdown",e=>{drag=1;moved=0;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(e.pointerId)});
    cv.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);yaw=Math.max(-.95,Math.min(.95,yaw-dx*.005));pitch=Math.max(.02,Math.min(FL?1.1:.42,pitch+dy*.004))});
    cv.addEventListener("pointerup",e=>{drag=0;if(moved<6&&onPick){const r=cv.getBoundingClientRect();mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,CAM);const h=ray.intersectObjects(Object.values(chars).filter(c=>c.visible),true).find(x=>x.object.userData.agent);if(h)onPick(h.object.userData.agent)}});
    cv.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.45,Math.min(1.3,zoom+e.deltaY*.0006))},{passive:false});
    cv.addEventListener("pointercancel",()=>{drag=0});cv.style.touchAction="pan-y";cv.style.cursor="grab";cv.style.borderRadius="inherit";
  }
}
if(R)window.AIH3D={sync,mount,focus(f){FL=f||0;zoom=1;yaw=FL?-.2:-.28;pitch=FL?.5:.17}};
window.dispatchEvent(new Event("aih3d-ready"));
