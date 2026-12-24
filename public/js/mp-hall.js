/* The 3D auction hall for multiplayer rooms: a copy of the single player hall, so that one is left alone. */
(()=>{
const money=v=>v>=100?'Rs '+(v/100).toFixed(2).replace(/\.?0+$/,'')+' cr':'Rs '+v+' lakh';
function build(el,T){const r=new THREE.WebGLRenderer({antialias:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,100);
r.setPixelRatio(Math.min(devicePixelRatio,2));el.appendChild(r.domElement);sc.background=new THREE.Color(0x0b1512);sc.add(new THREE.HemisphereLight(0xffffff,0x335544,.95));const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(5,10,6);sc.add(dl);
const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),M=(c,g,x,y,z,p)=>{const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:c}));m.position.set(x,y,z);(p||sc).add(m);return m},
person=(p,x,z,sh,sk,st)=>{M(sh,bx(.5,.65,.3),x,st?1.2:1.3,z,p);M(sk,new THREE.SphereGeometry(.2,16,12),x,st?1.75:1.85,z,p);if(!st)M(0x222233,bx(.4,.9,.25),x,.45,z,p)},
tag=(t,c,w)=>{const k=document.createElement('canvas');k.width=512;k.height=96;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,512,96);g.fillStyle='#fff';g.font='bold 48px sans-serif';g.textAlign='center';g.fillText(t,256,66);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(k)}));s.scale.set(w,w*.1875,1);return s};
const fl=M(0x1b3a30,new THREE.PlaneGeometry(40,40),0,0,-2);fl.rotation.x=-Math.PI/2;M(0x16302a,bx(30,10,.3),0,5,-11.2);M(0x111111,bx(10.4,5.4,.2),0,4.1,-11);
const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const tx=new THREE.CanvasTexture(cv),sm=new THREE.Mesh(new THREE.PlaneGeometry(10,5),new THREE.MeshBasicMaterial({map:tx}));sm.position.set(0,4.1,-10.88);sc.add(sm);
M(0x6b4a2b,bx(4,1.1,1.2),0,.55,-8);person(sc,0,-9,0xe8c14a,0xd9a066,0);const at=tag('AUCTIONEER','#444',1.8);at.position.set(0,2.7,-9);sc.add(at);
const pad=[],sk=[0xf1c27d,0xc68642,0x8d5524,0xe0ac69];
T.forEach((t,i)=>{const a=(i-3.5)*.325,g=new THREE.Group();g.position.set(8*Math.sin(a),0,-8+8*Math.cos(a));g.lookAt(0,0,-8);sc.add(g);M(t[1],bx(2.3,.9,.8),0,.45,0,g);M(0xffffff,bx(2.3,.06,.85),0,.93,0,g);[-.7,0,.7].forEach((x,j)=>{person(g,x,-.95,t[1],sk[(i+j)%4],1);M(0x222222,bx(.55,.12,.5),x,.5,-.95,g)});pad.push(M(0xffffff,bx(.45,.3,.03),0,1.2,-.55,g));const l=tag(t[0],t[1],2.6);l.position.set(0,2.8,-.3);g.add(l)});
const o={az:0,el:.55,d:18,auto:0},tg=new THREE.Vector3(0,1.8,-4),cd=r.domElement;let dr=null;
cd.onpointerdown=e=>{dr=[e.clientX,e.clientY];cd.setPointerCapture(e.pointerId)};cd.onpointermove=e=>{if(!dr)return;o.az-=(e.clientX-dr[0])*.006;o.el=Math.max(.05,Math.min(1.45,o.el+(e.clientY-dr[1])*.006));dr=[e.clientX,e.clientY]};cd.onpointerup=cd.onpointercancel=()=>dr=null;cd.onwheel=e=>{e.preventDefault();o.d=Math.max(6,Math.min(32,o.d+e.deltaY*.02))};
H={cv,tx,pad,o,w:0,h:0};
let frame;const loop=()=>{frame=requestAnimationFrame(loop);const a=el.clientWidth,b=el.clientHeight;if(a&&b&&(H.w!=a||H.h!=b)){H.w=a;H.h=b;r.setSize(a,b,false);cam.aspect=a/b;cam.updateProjectionMatrix()}if(o.auto)o.az+=.004;cam.position.set(tg.x+o.d*Math.cos(o.el)*Math.sin(o.az),tg.y+o.d*Math.sin(o.el),tg.z+o.d*Math.cos(o.el)*Math.cos(o.az));cam.lookAt(tg);r.render(sc,cam)};loop();
H.end=()=>{cancelAnimationFrame(frame);r.dispose();r.forceContextLoss();cd.remove()};return H}
function screen(H,T,s){
  const g=H.cv.getContext('2d'),l=s.lot,w=(f,c,t,x,y)=>{g.font=f+'px Barlow Condensed,Impact,sans-serif';g.fillStyle=c;g.fillText(t,x,y)};
  g.fillStyle='#07140f';g.fillRect(0,0,1024,512);w('bold 26','#e8c14a','PSL 12 MULTIPLAYER',30,40);
  if(l){w('bold 64','#fff',l.n+(l.o?' \u2708':''),30,115);w('28','#9fd8b8','Base '+money(l.base)+'  |  '+s.queued+' players to come',30,155);
    w('bold 84',l.who==null?'#888':T[l.who][1],l.bid?money(l.bid):'No bids yet',30,250);
    w('bold 34','#fff',l.over?(l.who==null?'UNSOLD':'SOLD to '+T[l.who][0]):l.who==null?'Waiting for bids':T[l.who][0],30,295);
    w('bold 26','#e8c14a','BID HISTORY',640,80);[...l.hist].reverse().forEach((x,i)=>w('28',T[x[0]][1],T[x[0]][0]+'  '+money(x[1]),640,118+i*36))}
  w('bold 26','#e8c14a','RECENT SALES',30,345);s.sold.slice(-4).reverse().forEach((x,i)=>w('28',x[1]==null?'#999':T[x[1]][1],x[0]+' - '+(x[1]==null?'UNSOLD':T[x[1]][0]+'  '+money(x[2])),30,385+i*34));
  H.tx.needsUpdate=true;H.pad.forEach((p,i)=>p.position.y=l&&l.who===i?2.2:1.2);
}
const three=()=>window.THREE?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='/vendor/three.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
window.mpHall=async(el,teams)=>{const T=teams;await three();const H=build(el,T);return{show:s=>screen(H,T,s),end:H.end}};
})();
