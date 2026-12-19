/* ════════ AI 스튜디오 3D 사무실 (Three.js) ════════
   aihome.js 가 aihome3d-sync 로 직원 상태·목표를 넘기면, 3D 캐릭터가 걸어가고 앉아서 일해요.
   · 드래그: 회전 · 휠/핀치: 확대 · 직원 클릭: 그 직원 지시 화면
   WebGL 이 안 되면 window.AIH3D 가 만들어지지 않아 2D 사무실이 그대로 나와요. */
import * as THREE from "./three.module.min.js";
let R,S,CAM,host=null,raf=0,key="",yaw=-.45,pitch=.95,dist=62,drag=0,moved=0,onPick=null;
const chars={},clock=new THREE.Clock(),ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
const W=(x,y)=>[(x-50)*.4,(y-50)*.3];
try{
  R=new THREE.WebGLRenderer({antialias:true,alpha:false});R.setPixelRatio(Math.min(devicePixelRatio,2));R.setClearColor(0xf3f1ec);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  S=new THREE.Scene();S.fog=new THREE.Fog(0xf3f1ec,60,120);
  CAM=new THREE.PerspectiveCamera(32,1.45,.1,200);
  S.add(new THREE.HemisphereLight(0xffffff,0xffffff,2.1));
  const sun=new THREE.DirectionalLight(0xffffff,.55);sun.position.set(-20,40,25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:25,bottom:-25,near:1,far:120});S.add(sun);
}catch(e){R=null}
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0,...o});
function box(w,h,d,c,x,y,z,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,o));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m}
function label(text,color="#1f2430",bg="rgba(255,255,255,.92)",w=256,h=64,fs=30){
  const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
  g.fillStyle=bg;const r=h/2;g.beginPath();g.moveTo(r,0);g.arcTo(w,0,w,h,r);g.arcTo(w,h,0,h,r);g.arcTo(0,h,0,0,r);g.arcTo(0,0,w,0,r);g.fill();
  g.fillStyle=color;g.font=`800 ${fs}px sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2+2);
  const t=new THREE.CanvasTexture(c);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));sp.renderOrder=10;sp.userData.text=text;return sp;
}
function setLabel(sp,text,color,bg){if(sp.userData.k===text+color+bg)return;const n=label(text,color,bg);sp.material.map.dispose();sp.material.map=n.material.map;sp.userData.k=text+color+bg}
const hex=s=>new THREE.Color(s);

function build(cfg){
  /* 정적 장면 다시 만들기 */
  [...S.children].filter(o=>o.userData.stat).forEach(o=>S.remove(o));
  const G=new THREE.Group();G.userData.stat=1;S.add(G);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(64,40),mat(0xfaf9f6));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;G.add(floor);
  const base=box(41,.5,31,0xe9e5dc,0,-.3,0);G.add(base);
  cfg.zones.forEach(z=>{
    const [n,x,y,w,h,c]=z,cx=x+w/2,cy=y+h/2,[X,Z]=W(cx,cy);
    const b=box(w*.4,.16,h*.3,hex(c),X,.08,Z);G.add(b);
    const l=label(n,"#4a4256","rgba(255,255,255,.75)",256,64,28);l.scale.set(4.2,1.05,1);l.position.set(X-(w*.4)/2+2.6,.6,Z-(h*.3)/2+.8);G.add(l);
    if(n==="완성 보관함"){G.add(box(3.4,2.6,2.4,0x9bb8e8,X,1.4,Z));G.add(box(3.4,.3,2.6,0x7f9fd4,X,2.8,Z))}
  });
  const [lx,lz]=W(50,50.5);G.add(box(40*.98,.12,.15*100*.3*.98,0xefece4,lx,.09,lz));
  cfg.desks.forEach(d=>{
    const [X,Z]=W(d.x,d.y),g=new THREE.Group();g.position.set(X,0,Z+1.7);
    g.add(box(4.6,.28,2.2,0xcdb48a,0,1.55,0));[[-2,-.9],[2,-.9],[-2,.9],[2,.9]].forEach(p=>g.add(box(.25,1.5,.25,0xb39a70,p[0],.75,p[1])));
    const scr=box(2,1.3,.1,d.on?0x7fd6ff:0x4a5060,0,2.55,-.2,d.on?{emissive:0x4aa8d8,emissiveIntensity:.8}:{});g.add(scr);
    g.add(box(2.2,1.5,.14,0x2b2f3a,0,2.55,-.3));g.add(box(.3,.5,.3,0x2b2f3a,0,1.85,-.25));
    G.add(g);
  });
  /* 소파·화분·커피 */
  const [sx,sz]=W(10,51);const sofa=new THREE.Group();sofa.position.set(sx,0,sz);
  sofa.add(box(5,.9,2,0xe8805f,0,.65,0));sofa.add(box(5,1.3,.6,0xd96e4d,0,1.2,-.8));sofa.add(box(.6,1.1,2,0xd96e4d,-2.5,.9,0));sofa.add(box(.6,1.1,2,0xd96e4d,2.5,.9,0));G.add(sofa);
  [[90,51],[3.5,38],[96,38]].forEach(p=>{const [X,Z]=W(p[0],p[1]);const pl=new THREE.Group();pl.position.set(X,0,Z);
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.5,.38,.8,12),mat(0xc8553d));pot.position.y=.4;pot.castShadow=true;pl.add(pot);
    for(let i=0;i<5;i++){const lf=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),mat(0x4caf6e));lf.scale.set(1,1.6,1);lf.position.set(Math.cos(i*1.3)*.3,1.2+i*.12,Math.sin(i*1.3)*.3);lf.castShadow=true;pl.add(lf)}G.add(pl)});
  const [cx2,cz2]=W(50,50);G.add(box(1.4,1.1,1.4,0xffffff,cx2,.55,cz2));G.add(box(.9,.2,.9,0x7a4b2a,cx2,1.2,cz2));
}

function makeChar(a){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.62,.78,1.5,14),mat(hex(a.color)));body.position.y=1.15;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.7,18,14),mat(hex(a.skin),{roughness:.7}));head.position.y=2.35;head.castShadow=true;g.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.74,18,12,0,Math.PI*2,0,Math.PI*.55),mat(hex(a.hair)));hair.position.y=2.42;hair.rotation.x=-.25;g.add(hair);
  if(a.long){const back=box(1.4,1.2,.4,hex(a.hair),0,2.05,-.45);g.add(back)}
  [-.26,.26].forEach(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),mat(0x2b2230));e.position.set(x,2.38,.64);g.add(e)});
  const armL=box(.28,1,.28,hex(a.color),-.85,1.3,0),armR=box(.28,1,.28,hex(a.color),.85,1.3,0);g.add(armL,armR);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.95,20),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.12}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
  const nm=label(a.name,"#fff","rgba(31,36,48,.92)",192,56,28);nm.scale.set(2.5,.73,1);nm.position.y=3.45;g.add(nm);
  const st=label(a.label,"#888","rgba(255,255,255,.95)",256,56,26);st.scale.set(3.3,.72,1);st.userData.k='';st.position.y=4.25;g.add(st);
  g.traverse(o=>{if(o.isMesh)o.userData.agent=a.agent});
  g.userData={agent:a.agent,armL,armR,nm,st,body,head,t:null,moving:false,ph:Math.random()*6,state:a.state};
  S.add(g);return g;
}

function sync(cfg){
  if(!R)return;
  onPick=cfg.onPick;
  const k=JSON.stringify([cfg.zones,cfg.desks]);
  if(k!==key){key=k;build(cfg)}
  cfg.agents.forEach(a=>{
    let g=chars[a.agent];
    if(!g){g=chars[a.agent]=makeChar(a);const [x,z]=W(a.x,a.y);g.position.set(x,0,z)}
    const [tx,tz]=W(a.x,a.y);g.userData.t=[tx,tz];g.userData.state=a.state;
    const col={work:["#c8553d","#fff"],wait:["#6b4cf0","#fff"],check:["#ff9500","#fff"],rest:["#8a8f9c","#fff"]}[a.state]||["#888","#fff"];
    setLabel(g.userData.st,a.label,col[1],col[0]);
  });
}

function frame(){
  raf=requestAnimationFrame(frame);
  if(!host||!document.body.contains(host)){cancelAnimationFrame(raf);raf=0;return}
  const dt=Math.min(clock.getDelta(),.1),t=clock.elapsedTime;
  CAM.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);CAM.lookAt(0,1,0);
  Object.values(chars).forEach(g=>{
    const u=g.userData;if(!u.t)return;
    const dx=u.t[0]-g.position.x,dz=u.t[1]-g.position.z,d=Math.hypot(dx,dz);
    if(d>.08){const sp=Math.min(d,5.5*dt);g.position.x+=dx/d*sp;g.position.z+=dz/d*sp;
      const want=Math.atan2(dx,dz);let diff=want-g.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));g.rotation.y+=diff*Math.min(1,dt*10);
      u.moving=true;g.position.y=Math.abs(Math.sin(t*10+u.ph))*.18;u.armL.rotation.x=Math.sin(t*10+u.ph)*.8;u.armR.rotation.x=-Math.sin(t*10+u.ph)*.8;
    }else{
      u.moving=false;g.position.y=0;
      let diff=0-g.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));g.rotation.y+=diff*Math.min(1,dt*6);
      if(u.state==="work"){u.armL.rotation.x=-.9+Math.sin(t*14+u.ph)*.25;u.armR.rotation.x=-.9+Math.cos(t*14+u.ph)*.25;g.children[1].rotation.x=.12}
      else{u.armL.rotation.x*=.9;u.armR.rotation.x*=.9;g.children[1].rotation.x=0;g.position.y=u.state==="rest"?Math.sin(t*1.6+u.ph)*.04:0}
    }
    u.st.scale.x=3.3*(u.state==="check"?1+Math.sin(t*6)*.05:1);
  });
  R.render(S,CAM);
}

function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight||w/1.45;R.setSize(w,h,false);R.domElement.style.width="100%";R.domElement.style.height="100%";CAM.aspect=w/h;CAM.updateProjectionMatrix()}
function mount(el){
  if(!R||!el)return;host=el;if(R.domElement.parentNode!==el){el.innerHTML="";el.appendChild(R.domElement)}
  size();if(!raf)frame();
  if(!el._b){el._b=1;
    const cv=R.domElement;let lx=0,ly=0,pinch=0;
    cv.addEventListener("pointerdown",e=>{drag=1;moved=0;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(e.pointerId)});
    cv.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.006;pitch=Math.max(.35,Math.min(1.35,pitch+dy*.005))});
    cv.addEventListener("pointerup",e=>{drag=0;if(moved<6&&onPick){const r=cv.getBoundingClientRect();mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,CAM);const h=ray.intersectObjects(Object.values(chars),true).find(x=>x.object.userData.agent);if(h)onPick(h.object.userData.agent)}});
    cv.addEventListener("wheel",e=>{e.preventDefault();dist=Math.max(24,Math.min(90,dist+e.deltaY*.03))},{passive:false});
    cv.style.touchAction="none";cv.style.cursor="grab";cv.style.borderRadius="inherit";
    new ResizeObserver(size).observe(el);
  }
}
if(R)window.AIH3D={sync,mount,reset(){dist=62;yaw=-.45;pitch=.95}};
window.dispatchEvent(new Event("aih3d-ready"));
