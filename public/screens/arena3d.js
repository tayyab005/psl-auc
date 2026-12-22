/* The 3D auction room for screen 5. Display only: it is given a snapshot and draws it.
   Uses the THREE library the game already loads. Returns null where 3D is not available. */
window.createArena=function(){
if(typeof THREE==='undefined')return null;
const T3=THREE,lite=matchMedia('(pointer: coarse), (max-width: 700px)').matches,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let r;
try{r=new T3.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){return null}
r.setPixelRatio(Math.min(devicePixelRatio,lite?1.5:2));
r.outputEncoding=T3.sRGBEncoding;r.toneMapping=T3.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
if(!lite){r.shadowMap.enabled=true;r.shadowMap.type=T3.PCFSoftShadowMap}
const cv=r.domElement;cv.className='s5-canvas';cv.setAttribute('aria-label','3D auction room. Drag to look around.');
const scene=new T3.Scene();scene.background=new T3.Color(0x030605);scene.fog=new T3.Fog(0x030605,30,62);
const cam=new T3.PerspectiveCamera(50,1,.1,100);
const slug=n=>n.toLowerCase().replace(/ /g,'-');
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; // never Math.random: the auction AI uses it

/* ---------- helpers ---------- */
const C=h=>new T3.Color(h).convertSRGBToLinear();
const mat=(color,o)=>new T3.MeshStandardMaterial(Object.assign({color:C(color),roughness:.7,metalness:.05},o));
const lit=(color)=>new T3.MeshBasicMaterial({color:C(color),toneMapped:false});
const add=(geo,m,x=0,y=0,z=0,p=scene)=>{const me=new T3.Mesh(geo,m);me.position.set(x,y,z);me.receiveShadow=true;p.add(me);return me};
const solid=me=>{me.castShadow=true;return me};
const box=(w,h,d,m,x,y,z,p)=>add(new T3.BoxGeometry(w,h,d),m,x,y,z,p);
const cyl=(a,b,h,m,x,y,z,p,s=24)=>add(new T3.CylinderGeometry(a,b,h,s),m,x,y,z,p);
const ball=(rad,m,x,y,z,p,s=20)=>add(new T3.SphereGeometry(rad,s,Math.max(10,s*.7|0)),m,x,y,z,p);
function canvasTex(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const t=new T3.CanvasTexture(c);t.encoding=T3.sRGBEncoding;t.anisotropy=8;t.redraw=(...a)=>{g.clearRect(0,0,w,h);paint(g,w,h,...a);t.needsUpdate=true};t.redraw();return t}
const show=(tex,o)=>new T3.MeshBasicMaterial(Object.assign({map:tex,toneMapped:false,fog:false},o));
const font=(px,weight=700)=>`${weight} ${px}px 'Space Grotesk', Arial, sans-serif`;
const fit=(g,text,max,px,weight)=>{g.font=font(px,weight);while(g.measureText(text).width>max&&px>12){px-=2;g.font=font(px,weight)}};
const glowTex=canvasTex(128,128,g=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,255,255,1)');a.addColorStop(.22,'rgba(255,245,215,.45)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,128,128)});
const glow=(x,y,z,s,color=0xffffff,opacity=1,p=scene)=>{const sp=new T3.Sprite(new T3.SpriteMaterial({map:glowTex,color,opacity,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,fog:false}));sp.scale.set(s,s,1);sp.position.set(x,y,z);p.add(sp);return sp};

/* soft studio reflections for polished surfaces */
(()=>{const env=new T3.Scene();env.add(new T3.Mesh(new T3.SphereGeometry(30,24,12),new T3.MeshBasicMaterial({color:0x07120d,side:T3.BackSide})));
 [[0xfff1d6,3,-8,9,6,5,3],[0xfff1d6,2,8,9,4,5,3],[0x22e584,1.2,0,5,-12,12,4],[0xffffff,1.4,0,12,0,8,8],[0x89a8ff,.6,12,3,-4,3,8]].forEach(([c,i,x,y,z,w,h])=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({color:new T3.Color(c).multiplyScalar(i),side:T3.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)});
 const pm=new T3.PMREMGenerator(r);scene.environment=pm.fromScene(env,.03).texture;pm.dispose()})();

/* ---------- light ---------- */
scene.add(new T3.HemisphereLight(0xcfe8ff,0x1a0f08,.45));
const key=new T3.DirectionalLight(0xfff0d8,1.1);key.position.set(-6,14,9);scene.add(key);
if(!lite){key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:40});key.shadow.bias=-.0004;key.shadow.radius=4}
const fill=new T3.DirectionalLight(0x6dffc0,.35);fill.position.set(9,6,-6);scene.add(fill);
const wash=new T3.DirectionalLight(0xffe2b8,.4);wash.position.set(3,5,12);scene.add(wash);

/* ---------- the ballroom ---------- */
const carpet=canvasTex(1024,1024,(g,W)=>{g.fillStyle='#2a0d14';g.fillRect(0,0,W,W);
 for(let y=0;y<W;y+=64)for(let x=(y/64%2)*32;x<W;x+=64){g.strokeStyle='rgba(214,170,90,.2)';g.lineWidth=2;g.beginPath();g.moveTo(x,y-26);g.lineTo(x+26,y);g.lineTo(x,y+26);g.lineTo(x-26,y);g.closePath();g.stroke();g.fillStyle='rgba(214,170,90,.16)';g.beginPath();g.arc(x,y,4,0,7);g.fill()}
 for(let i=0;i<30000;i++){g.fillStyle=rnd()>.5?'rgba(255,200,180,.05)':'rgba(0,0,0,.25)';g.fillRect(rnd()*W,rnd()*W,2,2)}});
carpet.wrapS=carpet.wrapT=T3.RepeatWrapping;carpet.repeat.set(5,5);
add(new T3.PlaneGeometry(34,34),mat(0xffffff,{map:carpet,roughness:.95}),0,0,0).rotation.x=-Math.PI/2;
// polished centre floor with the emblem
const emblem=canvasTex(1024,1024,(g,W)=>{g.clearRect(0,0,W,W);g.fillStyle='rgba(3,14,9,.92)';g.beginPath();g.arc(W/2,W/2,W*.48,0,7);g.fill();[[.47,10,'#d6aa5a'],[.43,3,'#d6aa5a'],[.2,6,'#22E584']].forEach(([rr,lw,c])=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.arc(W/2,W/2,rr*W,0,7);g.stroke()});g.textAlign='center';g.fillStyle='rgba(255,255,255,.55)';g.font=font(118,900);g.fillText('PSL 12',W/2,W/2+20);g.fillStyle='rgba(34,229,132,.7)';g.font=font(44);g.fillText('PLAYER AUCTION',W/2,W/2+90)});
add(new T3.CircleGeometry(3.3,64),mat(0xffffff,{map:emblem,roughness:.18,metalness:.35,transparent:true}),0,.012,1.2).rotation.x=-Math.PI/2;
// wood panelled walls, columns, velvet drapes and lamps
const panel=canvasTex(512,512,(g,W,H)=>{g.fillStyle='#2b1509';g.fillRect(0,0,W,H);for(let i=0;i<160;i++){g.strokeStyle=rnd()>.5?'rgba(10,4,0,.45)':'rgba(150,90,40,.25)';g.lineWidth=1+rnd()*4;let x=rnd()*W;g.beginPath();g.moveTo(x,0);for(let y=0;y<=H;y+=32){x+=(rnd()-.5)*9;g.lineTo(x,y)}g.stroke()}g.strokeStyle='#8a6a2e';g.lineWidth=7;g.strokeRect(40,50,W-80,H-100);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=12;g.strokeRect(56,66,W-112,H-132)});
panel.wrapS=T3.RepeatWrapping;panel.repeat.x=7;
const wallM=mat(0xffffff,{map:panel,roughness:.5});
// the whole wall behind the stage is one video screen
const wallLed=canvasTex(2048,664,(g,W,H)=>{const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#020a12');bg.addColorStop(.55,'#063a2a');bg.addColorStop(1,'#021009');g.fillStyle=bg;g.fillRect(0,0,W,H);
 // light sweeps from the centre
 g.save();g.translate(W/2,H*1.15);for(let i=-9;i<=9;i++){g.rotate(0);g.fillStyle=i%2?'rgba(34,229,132,.10)':'rgba(214,170,90,.08)';g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(i*.15-.05)*W,-Math.cos(i*.15-.05)*W);g.lineTo(Math.sin(i*.15+.05)*W,-Math.cos(i*.15+.05)*W);g.fill()}g.restore();
 for(let y=10;y<H;y+=14)for(let x=10;x<W;x+=14){g.fillStyle=rnd()>.93?'rgba(190,255,225,.45)':'rgba(255,255,255,.05)';g.fillRect(x,y,4,4)}
 g.fillStyle='rgba(214,170,90,.9)';g.fillRect(0,H-8,W,8);g.fillRect(0,0,W,6)});
add(new T3.PlaneGeometry(31,10.4),show(wallLed),0,5.2,-13.55);
[-1,1].forEach(d=>{const w=add(new T3.PlaneGeometry(30,11),wallM,d*15.5,5.5,1);w.rotation.y=-d*Math.PI/2});
add(new T3.PlaneGeometry(34,11),wallM,0,5.5,16).rotation.y=Math.PI;
function drape(x,z,w,h,rot){const geo=new T3.PlaneGeometry(w,h,Math.round(w*14),6),p=geo.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i);p.setZ(i,Math.sin(u*9)*.16+Math.sin(u*3.1)*.08*(1-v/h))}geo.computeVertexNormals();const m=add(geo,mat(0x0b4a30,{roughness:.62,side:T3.DoubleSide}),x,h/2,z);m.rotation.y=rot}
const gold=mat(0xd6aa5a,{metalness:.9,roughness:.25});
[-1,1].forEach(d=>[-9,-3,3,9].forEach(z=>{cyl(.34,.38,9.4,mat(0x14100c,{roughness:.3,metalness:.4}),d*15,4.7,z);cyl(.46,.46,.28,gold,d*15,9.4,z);cyl(.46,.5,.34,gold,d*15,.17,z);
 ball(.13,lit(0xffe7b0),d*14.55,3.6,z,scene,10);glow(d*14.5,3.6,z,2.2,0xffd58a,.8);drape(d*15.25,z+3,3.2,8.2,-d*Math.PI/2)}));
// chandeliers
[[-10,1.5],[10,1.5]].forEach(([x,z])=>{[[1.25,8.6,26],[.75,8.25,16],[.35,7.95,8]].forEach(([rad,y,n])=>{const t=add(new T3.TorusGeometry(rad,.035,8,48),gold,x,y,z);t.rotation.x=Math.PI/2;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;ball(.055,lit(0xfff0c8),x+Math.cos(a)*rad,y-.14,z+Math.sin(a)*rad,scene,6)}});cyl(.02,.02,2.2,gold,x,9.8,z);glow(x,8.3,z,4.2,0xffdfa0,.5)});

/* ---------- stage and screens ---------- */
const black=mat(0x07090a,{roughness:.25,metalness:.5}),silver=mat(0xe9f0f3,{metalness:.95,roughness:.14}),wood=mat(0x5a2d10,{roughness:.22,metalness:.15}),green=lit(0x22e584);
solid(box(13,.9,4.4,black,0,.45,-10.8));box(13.02,.07,.06,green,0,.86,-8.58);box(13.02,.05,.06,gold,0,.08,-8.58);
[0,1].forEach(i=>solid(box(3.4-i*.3,.3,.45,black,0,.15+i*.3,-8.15-i*.34)));
const big=canvasTex(1536,704,(g,W,H,s)=>{
 const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0b3322');bg.addColorStop(.55,'#04140d');bg.addColorStop(1,'#000');g.fillStyle=bg;g.fillRect(0,0,W,H);
 g.fillStyle='#22E584';g.fillRect(0,0,W,12);g.fillStyle='#d6aa5a';g.fillRect(0,H-12,W,12);g.textAlign='left';
 if(!s){g.fillStyle='#fff';g.textAlign='center';g.font=font(120,900);g.fillText('PSL 12 AUCTION',W/2,H/2+40);return}
 if(s.soldText){g.textAlign='center';g.fillStyle=s.soldColor;g.fillRect(0,110,W,490);g.fillStyle='#fff';g.font=font(220,900);g.fillText(s.soldTitle,W/2,340);fit(g,s.soldText,W-140,76);g.fillText(s.soldText,W/2,460);g.font=font(48);g.fillText(s.soldSub,W/2,550);return}
 g.fillStyle='#d6aa5a';g.font=font(40);g.fillText(s.category.toUpperCase()+'  ·  '+s.role.toUpperCase(),60,90);
 g.fillStyle='#fff';fit(g,s.name,W-120,120,800);g.fillText(s.name,60,220);
 g.fillStyle='#b8c7d4';g.font=font(38,500);g.fillText('Base '+s.base+'   ·   Previous fee '+s.prev,62,286);
 g.strokeStyle='rgba(214,170,90,.5)';g.lineWidth=3;g.beginPath();g.moveTo(60,330);g.lineTo(W-60,330);g.stroke();
 g.fillStyle='#94a3b8';g.font=font(36);g.fillText(s.who==null?'OPENING PRICE':'CURRENT BID',60,400);
 g.fillStyle='#fff';fit(g,s.price,W*.6,200,900);g.fillText(s.price,52,600);
 g.textAlign='center';
 if(s.who!=null){const t=s.teams[s.who];g.fillStyle=t.color;g.fillRect(1010,370,470,260);g.fillStyle='#fff';g.font=font(130,900);g.fillText(t.code,1245,505);const l=s.who===s.me?'YOU ARE LEADING':t.name;fit(g,l,430,42);g.fillText(l,1245,590)}
 else{g.fillStyle='#22E584';g.font=font(52);g.fillText('Waiting for a bid',1245,520)}
});
solid(box(13.6,6.5,.3,black,0,4.9,-13.3));box(13.7,.1,.34,gold,0,1.68,-13.25);box(13.7,.1,.34,gold,0,8.14,-13.25);
add(new T3.PlaneGeometry(13.1,6),show(big),0,4.9,-13.1);
const banner=canvasTex(192,768,(g,W,H)=>{const a=g.createLinearGradient(0,0,0,H);a.addColorStop(0,'#0a5c38');a.addColorStop(1,'#020b07');g.fillStyle=a;g.fillRect(0,0,W,H);g.strokeStyle='#d6aa5a';g.lineWidth=8;g.strokeRect(6,6,W-12,H-12);g.save();g.translate(W/2,H/2);g.rotate(-Math.PI/2);g.textAlign='center';g.fillStyle='#fff';g.font=font(74,900);g.fillText('PSL FAN ZONE',0,26);g.restore()});
// side screens: purse on one side, sold and next on the other
const purseTex=canvasTex(640,800,(g,W,H,list)=>{g.fillStyle='#03100a';g.fillRect(0,0,W,H);g.fillStyle='#22E584';g.fillRect(0,0,W,90);g.fillStyle='#03120C';g.textAlign='left';g.font=font(48,900);g.fillText('PURSE LEFT',28,62);
 (list||[]).forEach((t,i)=>{const y=158+i*82;g.fillStyle=t.color;g.fillRect(22,y-44,14,60);g.fillStyle='#fff';g.font=font(42);g.textAlign='left';g.fillText(t.code,56,y);g.textAlign='right';g.fillText(t.purse,W-28,y);g.fillStyle='#94a3b8';g.font=font(24,500);g.textAlign='left';g.fillText(t.squad+' players',170,y-2);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(22,y+22,W-44,2)})});
const feedTex=canvasTex(640,800,(g,W,H,s)=>{g.fillStyle='#03100a';g.fillRect(0,0,W,H);
 const head=(t,y,c)=>{g.fillStyle=c;g.fillRect(0,y,W,66);g.fillStyle='#03120C';g.textAlign='left';g.font=font(40,900);g.fillText(t,28,y+47)};
 head('SOLD',0,'#d6aa5a');(s?.sold||[]).slice(0,4).forEach((x,i)=>{const y=118+i*66;g.textAlign='left';g.fillStyle='#fff';fit(g,x.name,330,34);g.fillText(x.name,28,y);g.textAlign='right';g.fillStyle=x.color;g.font=font(30);g.fillText(x.code+'  '+x.price,W-24,y)});
 if(!s?.sold.length){g.fillStyle='#94a3b8';g.font=font(30,500);g.textAlign='left';g.fillText('No player sold yet',28,128)}
 head('NEXT UP',400,'#22E584');(s?.next||[]).slice(0,5).forEach((x,i)=>{const y=520+i*60;g.textAlign='left';g.fillStyle='#fff';fit(g,x.name,420,32);g.fillText(x.name,28,y);g.textAlign='right';g.fillStyle='#94a3b8';g.font=font(28);g.fillText(x.base,W-24,y)})});
[[-1,purseTex],[1,feedTex]].forEach(([d,tex])=>{const g=new T3.Group();g.position.set(d*10.4,4.6,-10.6);g.rotation.y=-d*.5;scene.add(g);box(4.3,5.3,.18,black,0,0,-.11,g);box(4.36,.07,.22,gold,0,2.68,-.1,g);box(4.36,.07,.22,gold,0,-2.68,-.1,g);add(new T3.PlaneGeometry(4,5),show(tex),0,0,.01,g);box(.14,2,.14,silver,0,-3.6,-.2,g)});

/* ---------- people ---------- */
const SKIN=['#e8b98a','#c68a55','#9a6236','#d9a271'],HAIR=[0x0d0907,0x1b100a,0x2a1a10,0x55524f];
const limb=(p,a,b,rad,m)=>{const va=new T3.Vector3(...a),vb=new T3.Vector3(...b),d=vb.clone().sub(va),len=d.length();const me=cyl(rad*.8,rad,len,m,0,0,0,p,14);me.position.copy(va).addScaledVector(d,.5);me.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize());solid(me);ball(rad*.82,m,...b,p,12);return me};
const mats={},M=(c,rough=.7)=>mats[c+'/'+rough]||(mats[c+'/'+rough]=mat(c,{roughness:rough,envMapIntensity:.45}));
const heads=[];
// a painted face for each skin tone: eyes, brows, lips, and a beard or stubble for some
const faces={};
function face(tone,beard){return faces[tone+beard]||(faces[tone+beard]=mat(0xffffff,{roughness:.55,map:canvasTex(512,256,g=>{
 g.fillStyle=tone;g.fillRect(0,0,512,256);const cx=128;
 const blush=(x,y,r,c)=>{const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)};
 [-1,1].forEach(d=>{blush(cx+d*36,150,24,'rgba(190,70,50,.22)');blush(cx+d*22,121,17,'rgba(70,30,10,.28)')});
 if(beard){g.fillStyle=beard===2?'rgba(20,12,8,.95)':'rgba(30,18,10,.4)';g.beginPath();g.moveTo(cx-56,128);g.quadraticCurveTo(cx-48,214,cx,222);g.quadraticCurveTo(cx+48,214,cx+56,128);g.quadraticCurveTo(cx+30,172,cx,158);g.quadraticCurveTo(cx-30,172,cx-56,128);g.fill()}
 [-1,1].forEach(d=>{const x=cx+d*22;g.fillStyle='#f4efe8';g.beginPath();g.ellipse(x,121,10,5.5,0,0,7);g.fill();g.fillStyle='#2b170c';g.beginPath();g.arc(x,121,4.8,0,7);g.fill();g.fillStyle='#fff';g.fillRect(x+1,118,2,2);
  g.strokeStyle='rgba(50,25,12,.85)';g.lineWidth=2.5;g.beginPath();g.ellipse(x,120,11,6.5,0,Math.PI,0);g.stroke();g.strokeStyle='#1d110a';g.lineWidth=5.5;g.beginPath();g.moveTo(x-d*12,105);g.quadraticCurveTo(x,100,x+d*13,106);g.stroke()});
 g.strokeStyle='rgba(90,40,20,.35)';g.lineWidth=3;[-1,1].forEach(d=>{g.beginPath();g.moveTo(cx+d*5,122);g.lineTo(cx+d*9,148);g.stroke()});
 g.fillStyle='#8e4238';g.beginPath();g.moveTo(cx-17,172);g.quadraticCurveTo(cx-6,165,cx,169);g.quadraticCurveTo(cx+6,165,cx+17,172);g.quadraticCurveTo(cx,184,cx-17,172);g.fill();g.strokeStyle='#4a1c14';g.lineWidth=2;g.beginPath();g.moveTo(cx-17,172);g.quadraticCurveTo(cx,175,cx+17,172);g.stroke()})}))}
// one sculpted head: eye sockets, brow, nose, lips, cheeks and chin in a single surface
const headGeo=(()=>{const R=.124,g=new T3.SphereGeometry(R,lite?40:64,lite?32:48),q=g.attributes.position,v=new T3.Vector3();
 const G=(a,e,a0,sa,e0,se)=>Math.exp(-(((a-a0)/sa)**2)-(((e-e0)/se)**2));
 for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i);const az=Math.atan2(v.x,v.z),el=Math.asin(Math.max(-1,Math.min(1,v.y/R)));
  let d=0;
  d+=.03*G(az,el,0,.13,-.19,.13)+.012*G(az,el,0,.09,0,.2);              // nose and bridge
  d-=.013*(G(az,el,.32,.17,.05,.11)+G(az,el,-.32,.17,.05,.11));          // eye sockets
  d+=.008*(G(az,el,.3,.3,.25,.08)+G(az,el,-.3,.3,.25,.08));              // brow
  d+=.007*G(az,el,0,.24,-.45,.055)+.005*G(az,el,0,.2,-.56,.05)-.004*G(az,el,0,.22,-.505,.022); // lips
  d+=.013*G(az,el,0,.3,-.82,.15);                                        // chin
  d+=.006*(G(az,el,.75,.3,-.12,.22)+G(az,el,-.75,.3,-.12,.22));          // cheekbones
  v.multiplyScalar(1+d/R);const low=Math.max(0,-v.y/R);v.x*=.9*(1-low*low*.3);v.y*=1.2;v.z*=1-low*.1;q.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();return g})();
// body with broad shoulders and a flatter chest
const torsoGeo=(()=>{const g=new T3.LatheGeometry([[0,-.02],[.16,0],[.15,.1],[.15,.18],[.17,.3],[.2,.42],[.215,.5],[.21,.56],[.165,.62],[.085,.665],[.055,.69],[0,.7]].map(([x,y])=>new T3.Vector2(x,y)),48),q=g.attributes.position;
 for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),sh=Math.max(0,Math.min(1,(y-.3)/.22))*Math.max(0,Math.min(1,(.68-y)/.1));q.setXYZ(i,x*(1+sh*.34),y,z*(.62+(z>0?.05*G0(y,.45):0)))}
 g.computeVertexNormals();return g})();
function G0(y,c){return Math.exp(-(((y-c)/.12)**2))}
const strands=canvasTex(256,256,g=>{g.fillStyle='#cfcfcf';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){g.strokeStyle=rnd()>.5?'rgba(255,255,255,.55)':'rgba(40,40,40,.55)';g.lineWidth=1;const x=rnd()*256,y=rnd()*256;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y+9,x+2+rnd()*8,y+16+rnd()*10);g.stroke()}});
const hairMats={},hairMat=c=>hairMats[c]||(hairMats[c]=mat(c,{map:strands,roughness:.5,side:T3.DoubleSide}));
// a smooth sleeve or trouser leg: one tube that tapers along its path, so there are no joint beads
function sweep(p,pts,radii,m){const curve=new T3.CatmullRomCurve3(pts.map(v=>new T3.Vector3(...v))),n=24,sides=lite?10:16,g=new T3.TubeGeometry(curve,n,1,sides),q=g.attributes.position,c=new T3.Vector3(),v=new T3.Vector3();
 for(let i=0;i<=n;i++){const u=i/n;curve.getPointAt(u,c);const k=u*(radii.length-1),a=Math.floor(k),r=radii[a]+((radii[a+1]??radii[a])-radii[a])*(k-a);
  for(let j=0;j<=sides;j++){const at=i*(sides+1)+j;v.fromBufferAttribute(q,at).sub(c).multiplyScalar(r).add(c);q.setXYZ(at,v.x,v.y,v.z)}}
 g.computeVertexNormals();const me=solid(add(g,m,0,0,0,p));ball(radii[0],m,...pts[0],p,14);ball(radii[radii.length-1],m,...pts[pts.length-1],p,10);return me}
function hand(p,x,y,z,d,skin){const h=new T3.Group();h.position.set(x,y,z);h.rotation.y=-d*.35;p.add(h);
 ball(.036,skin,0,0,0,h,14).scale.set(1,.5,1.15);
 for(let f=0;f<4;f++){const fx=(f-1.5)*.0165;limb(h,[fx,0,.025],[fx*1.08,-.006,.082-Math.abs(f-1.4)*.008],.0092,skin)}
 limb(h,[-d*.028,-.002,-.005],[-d*.05,-.008,.042],.011,skin)}
function person(p,x,z,{suit,shirt,tie,tone,hair,y=.62,arms=true,legs=true,style=0,beard=0,glasses=false}){const g=new T3.Group();g.position.set(x,y,z);p.add(g);
 const cloth=M(suit,.92),skin=M(new T3.Color(tone).getHex(),.52),hm=hairMat(hair),inner=M(shirt,.62);
 solid(add(torsoGeo,cloth,0,0,0,g));
 const v=add(new T3.CircleGeometry(.092,3,-Math.PI/2),inner,0,.55,.143,g);v.scale.set(.8,1.55,1);v.rotation.x=-.14;
 [-1,1].forEach(d=>{const l=box(.034,.24,.012,M(suit,.5),d*.064,.53,.145,g);l.rotation.set(-.12,0,-d*.34);const c=box(.064,.024,.018,inner,d*.038,.682,.07,g);c.rotation.set(.4,0,-d*.45)});
 if(tie){const t=box(.03,.2,.01,M(tie,.35),0,.525,.158,g);t.rotation.x=-.14;box(.042,.034,.018,M(tie,.35),0,.636,.128,g)}
 sweep(g,[[0,.66,0],[0,.73,.006],[0,.8,.012]],[.066,.052,.056],skin);
 const head=new T3.Group();head.position.set(0,.885,.014);g.add(head);
 solid(add(headGeo,face(tone,beard),0,0,0,head));
 [-1,1].forEach(d=>{const ear=add(new T3.TorusGeometry(.017,.009,8,16),skin,d*.111,-.004,-.006,head);ear.rotation.y=d*Math.PI/2;ear.scale.set(.85,1.3,1)});
 const cap=(theta,sy=1.24,tilt=-.38,r=.131)=>{const geo=new T3.SphereGeometry(r,40,24,0,Math.PI*2,0,Math.PI*theta),q=geo.attributes.position;for(let i=0;i<q.count;i++){const k=1+(rnd()-.5)*.05;q.setXYZ(i,q.getX(i)*k,q.getY(i)*k,q.getZ(i)*k)}geo.computeVertexNormals();const c=add(geo,hm,0,.012,-.008,head);c.scale.set(.93,sy,1.02);c.rotation.x=tilt;return c};
 if(style===0)cap(.45);else if(style===1){cap(.43,1.3);const q=ball(.062,hm,.018,.13,.05,head,20);q.scale.set(1.45,.55,.95);q.rotation.z=-.2}else if(style===2){cap(.58,1.22,-.6);ball(.095,hm,0,-.03,-.062,head,20).scale.set(1.08,1.25,.7)}else cap(.3,1.22,-.95,.128);
 if(glasses){const frame=M(0x14161a,.2);[-1,1].forEach(d=>{add(new T3.TorusGeometry(.027,.0033,8,24),frame,d*.04,.007,.126,head);box(.0035,.005,.13,frame,d*.072,.014,.062,head)});box(.026,.0045,.0045,frame,0,.012,.129,head)}
 heads.push({head,phase:heads.length*1.7});
 if(legs){const dark=M(0x14171d,.85),shoe=M(0x0a0807,.22);[-1,1].forEach(d=>{sweep(g,[[d*.08,.05,0],[d*.11,.03,.2],[d*.13,.02,.38]],[.095,.078,.066],dark);sweep(g,[[d*.13,.02,.38],[d*.13,-.25,.41],[d*.13,-.53,.4]],[.066,.055,.042],dark);const sh=ball(.062,shoe,d*.13,-.565,.455,g,16);sh.scale.set(.85,.6,1.7)})}
 if(arms)[-1,1].forEach(d=>{sweep(g,[[d*.215,.565,0],[d*.3,.45,.02],[d*.325,.315,.12],[d*.25,.318,.29],[d*.15,.325,.44]],[.082,.068,.056,.048,.037],cloth);
  cyl(.038,.038,.028,inner,d*.147,.326,.453,g,14).rotation.x=Math.PI/2;hand(g,d*.135,.32,.492,d,skin)});
 return g}
function chair(p,x,z,color){const leather=mat(color,{roughness:.45,metalness:.1});solid(box(.56,.09,.52,leather,x,.55,z,p));const back=solid(box(.56,.62,.09,leather,x,.9,z-.29,p));back.rotation.x=-.08;
 [[-.24,-.22],[.24,-.22],[-.24,.22],[.24,.22]].forEach(([dx,dz])=>cyl(.022,.022,.52,gold,x+dx,.27,z+dz,p,8))}

/* ---------- eight team tables ---------- */
// your table first, then the seven rivals in a horseshoe in front of you
const SEATS=[[0,6.9],[-3.55,4],[3.55,4],[-5,.5],[5,.5],[-4.1,-3],[4.1,-3],[0,-3.9]];
let tables=[],me=0;
function skirt(p,color){const w=2.3,d=.9,h=.86,geo=new T3.BoxGeometry(w,h,d,64,6,24),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),low=(h/2-y)/h,f=Math.sin((Math.abs(z)>d/2-.001?x:z)*22)*.035*low+low*.04;
  if(Math.abs(z)>d/2-.001)pos.setZ(i,z+Math.sign(z)*f);if(Math.abs(x)>w/2-.001)pos.setX(i,x+Math.sign(x)*f)}
 geo.computeVertexNormals();return solid(add(geo,mat(color,{roughness:.68}),0,h/2,0,p))}
function makeTable(info,i,at,mine){
 const g=new T3.Group();g.position.set(at[0],0,at[1]);g.lookAt(0,0,-12);/* everyone faces the big screen */scene.add(g);g.userData.base=mine?.84:.9;g.scale.setScalar(g.userData.base);
 const colr=info.color;
 add(new T3.CircleGeometry(1.9,40),mat(colr,{roughness:.95,transparent:true,opacity:.42}),0,.02+i*.0005,-.25,g).rotation.x=-Math.PI/2;
 const cloth=skirt(g,colr);
 solid(box(2.42,.06,1.02,black,0,.9,0,g));box(2.44,.02,1.04,gold,0,.87,0,g);box(.62,.008,1.04,mat(colr,{roughness:.5}),0,.935,0,g);
 const art={};
 const badge=canvasTex(256,256,x=>{x.clearRect(0,0,256,256);if(art.crest)x.drawImage(art.crest,28,8,200,240)});
 const front=canvasTex(1024,384,(x,W,H)=>{x.clearRect(0,0,W,H);if(art.crest)x.drawImage(art.crest,70,30,270,324);x.fillStyle='#fff';x.textAlign='left';const words=info.name.split(' ');fit(x,words[0].toUpperCase(),600,110,900);x.fillText(words[0].toUpperCase(),390,words[1]?170:220);if(words[1]){fit(x,words[1].toUpperCase(),600,96,800);x.fillText(words[1].toUpperCase(),390,290)}});
 if(!mine)add(new T3.PlaneGeometry(1.7,.64),show(front,{transparent:true}),0,.45,.545,g);
 // name card with the purse
 const sign=canvasTex(512,192,(x,W,H,s)=>{x.fillStyle='#f6f1e4';x.fillRect(0,0,W,H);x.fillStyle=colr;x.fillRect(0,0,26,H);x.fillStyle='#111';x.textAlign='center';x.font=font(72,900);x.fillText(info.code,W/2,84);x.fillStyle='#0a5c38';x.font=font(56,800);x.fillText(s?s.purse:'',W/2,158)});
 const card=add(new T3.PlaneGeometry(.56,.21),show(sign),mine?0:.0,1.05,.42,g);card.rotation.x=-.18;
 // tall banner behind the table: crest and name
 const flag=canvasTex(384,768,(x,W,H)=>{const a=x.createLinearGradient(0,0,0,H);a.addColorStop(0,colr);a.addColorStop(1,'#050505');x.fillStyle=a;x.fillRect(0,0,W,H);x.strokeStyle='#d6aa5a';x.lineWidth=12;x.strokeRect(8,8,W-16,H-16);if(art.crest)x.drawImage(art.crest,62,70,260,312);x.fillStyle='#fff';x.textAlign='center';info.name.toUpperCase().split(' ').forEach((w,k)=>{fit(x,w,330,70,900);x.fillText(w,W/2,480+k*82)});x.font=font(34);x.fillStyle='#d6aa5a';x.fillText('PSL 12',W/2,H-60)});
 if(!mine){const bn=new T3.Group();bn.position.set(1.62,0,-.7);bn.rotation.y=-.18;g.add(bn);add(new T3.PlaneGeometry(.82,1.66),show(flag),0,1.3,.004,bn);add(new T3.PlaneGeometry(.82,1.66),show(flag),0,1.3,-.004,bn).rotation.y=Math.PI;cyl(.02,.02,2.2,silver,0,1.1,-.02,bn,8);cyl(.24,.27,.05,silver,0,.03,0,bn,20)}
 const img=new Image();img.onload=()=>{art.crest=img;front.redraw();flag.redraw();badge.redraw();dirty=true};img.src='/home/'+slug(info.name)+'.svg';
 // on the table: laptops, water, papers, a helmet in team colours
 [-.72,.72].forEach(x=>{box(.4,.022,.28,silver,x,.945,-.16,g);const lid=box(.4,.26,.016,black,x,1.07,-.01,g);lid.rotation.x=.22;if(!mine){add(new T3.PlaneGeometry(.1,.1),lit(colr),x,1.07,.012,g).rotation.x=.22;add(new T3.PlaneGeometry(.36,.22),lit(0x1b6b4a),x,1.07,-.02,g).rotation.set(.22,Math.PI,0)}else add(new T3.PlaneGeometry(.36,.22),lit(0x1b6b4a),x,1.07,-.02,g).rotation.set(.22,Math.PI,0)});
 [-.38,.36,1.04,-1.04].forEach((x,k)=>{if(k<2){cyl(.035,.035,.17,mat(0xbfe8ff,{roughness:.1,metalness:.2,transparent:true,opacity:.75}),x,1.02,.14,g,10);cyl(.017,.017,.03,lit(colr),x,1.12,.14,g,8)}else box(.2,.006,.28,mat(0xf2efe6),x,.936,.16,g).rotation.y=k*.3});
 const helmet=new T3.Group();helmet.position.set(.95,1.04,.24);g.add(helmet);
 const shell=mat(colr,{roughness:.2,metalness:.35});add(new T3.SphereGeometry(.13,24,14,0,Math.PI*2,0,Math.PI*.6),shell,0,0,0,helmet).castShadow=true;box(.2,.022,.09,black,0,-.02,.13,helmet);for(let k=-1;k<=1;k++)cyl(.006,.006,.17,silver,0,-.06+k*.025,.16,helmet,6).rotation.z=Math.PI/2;
 // the people: an owner in a suit with two analysts in team colours
 const seats=mine?[-.82,.82]:[-.74,0,.74];const crew=new T3.Group();g.add(crew);
 seats.forEach((x,j)=>{chair(g,x,-.98,mine?0x17100c:new T3.Color(colr).multiplyScalar(.6).getHex());const owner=!mine&&j===1;
  const tag=add(new T3.PlaneGeometry(.5,owner?.3:.5),owner?show(sign):show(badge,{transparent:true}),x,.93,-1.335,g);tag.rotation.y=Math.PI;tag.rotation.x=.08;
  {const k=i*3+j;person(crew,x,-.84,{suit:owner?0x10131a:colr,shirt:owner?0xf4f4f4:0x14161a,tie:owner?colr:null,tone:SKIN[(i+j)%4],hair:HAIR[(i*2+j)%4],style:(k*5+i)%4,beard:[0,1,2,1,0][k%5],glasses:k%4===1})}});
 if(!mine){const back=add(new T3.PlaneGeometry(1.7,.64),show(front,{transparent:true}),0,.45,-.545,g);back.rotation.y=Math.PI}
 // the paddle
 const paddle=new T3.Group();paddle.position.set(.3,1.02,-.3);g.add(paddle);
 cyl(.022,.022,.5,wood,0,.25,0,paddle,8);ball(.055,mat(SKIN[(i+1)%4]),0,.06,0,paddle,10);
 const face=canvasTex(256,256,x=>{x.fillStyle=colr;x.beginPath();x.arc(128,128,124,0,7);x.fill();x.lineWidth=16;x.strokeStyle='#fff';x.stroke();x.fillStyle='#fff';x.textAlign='center';x.font=font(104,900);x.fillText(info.code,128,166)});
 const fm=show(face,{transparent:true});add(new T3.CircleGeometry(.24,40),fm,0,.68,.014,paddle);add(new T3.CircleGeometry(.24,40),fm,0,.68,-.014,paddle).rotation.y=Math.PI;cyl(.245,.245,.024,gold,0,.68,0,paddle,40).rotation.x=Math.PI/2;
 paddle.scale.setScalar(.55);
 const halo=add(new T3.RingGeometry(1.75,2.05,56),new T3.MeshBasicMaterial({color:C(colr),transparent:true,opacity:0,depthWrite:false,blending:T3.AdditiveBlending,side:T3.DoubleSide,toneMapped:false}),0,.035,-.25,g);halo.rotation.x=-Math.PI/2;
 return{g,crew,mine,sign,front,flag,paddle,halo,cloth,lift:0,target:0,last:null};
}
function seatTables(s){me=s.me;const order=[s.me,...s.teams.map((_,i)=>i).filter(i=>i!==s.me)];tables=new Array(8);order.forEach((team,k)=>{tables[team]=makeTable(s.teams[team],team,SEATS[k],k===0)})}

/* ---------- auctioneer, trophy, broadcast cameras ---------- */
const rostrum=new T3.Group();rostrum.position.set(0,.9,-9.7);scene.add(rostrum);
const lectern=new T3.CylinderGeometry(1.02,.8,1.2,4,1);lectern.rotateY(Math.PI/4);const lm=solid(add(lectern,wood,0,.6,0,rostrum));lm.scale.z=.55;
box(1.66,.09,.9,black,0,1.25,0,rostrum);box(1.68,.03,.92,gold,0,1.31,0,rostrum);
const plate=canvasTex(512,256,(g,W,H)=>{g.fillStyle='#04130c';g.fillRect(0,0,W,H);g.strokeStyle='#d6aa5a';g.lineWidth=12;g.strokeRect(9,9,W-18,H-18);g.textAlign='center';g.fillStyle='#fff';g.font=font(100,900);g.fillText('PSL 12',W/2,128);g.fillStyle='#22E584';g.font=font(40);g.fillText('AUCTIONEER',W/2,196)});
add(new T3.PlaneGeometry(1,.5),show(plate),0,.72,.43,rostrum).rotation.x=.09;
const host=person(rostrum,0,-.55,{suit:0x10131a,shirt:0xf6f6f6,tie:0x8c1d2c,tone:SKIN[1],hair:HAIR[0],y:.86,arms:false,legs:false});
const suitM=mat(0x10131a,{roughness:.75});limb(host,[-.29,.6,0],[-.36,.45,.2],.072,suitM);limb(host,[-.36,.45,.2],[-.24,.5,.48],.058,suitM);
const arm=new T3.Group();arm.position.set(.29,.6,0);host.add(arm);
limb(arm,[0,0,0],[.1,-.08,.24],.072,suitM);limb(arm,[.1,-.08,.24],[.04,.08,.46],.058,suitM);
const gavel=new T3.Group();gavel.position.set(.04,.1,.5);arm.add(gavel);
cyl(.022,.022,.34,wood,0,.02,.02,gavel,10).rotation.x=Math.PI/2;solid(cyl(.085,.085,.26,wood,0,.02,.2,gavel,20));
[-.09,.09].forEach(y=>add(new T3.TorusGeometry(.088,.012,8,24),gold,0,.02+y,.2,gavel).rotation.x=Math.PI/2);
cyl(.14,.16,.08,wood,.42,1.37,.02,rostrum,20);
limb(rostrum,[-.5,1.34,.1],[-.2,1.86,-.06],.014,silver);ball(.045,black,-.19,1.9,-.06,rostrum,10);
const trophy=new T3.Group();trophy.position.set(-4.7,.9,-10);scene.add(trophy);
solid(cyl(.55,.62,1.1,black,0,.55,0,trophy));cyl(.6,.6,.06,gold,0,1.12,0,trophy);
const lathe=pts=>solid(add(new T3.LatheGeometry(pts.map(([x,y])=>new T3.Vector2(x,y)),48),silver,0,1.16,0,trophy));
lathe([[0,0],[.34,0],[.31,.08],[.11,.16],[.07,.4],[.14,.5],[.32,.62],[.44,.9],[.48,1.2],[.52,1.23],[.46,1.25]]);
[-1,1].forEach(d=>{const h=add(new T3.TorusGeometry(.23,.03,10,32,Math.PI),silver,d*.45,2.08,0,trophy);h.rotation.z=-d*Math.PI/2});
glow(-4.7,2.6,-9.7,2.4,0xfff1c8,.5);
function tvCamera(x,z,look){const g=new T3.Group();g.position.set(x,0,z);g.lookAt(...look);scene.add(g);[[-.4,-.3],[.4,-.3],[0,.45]].forEach(([dx,dz])=>limb(g,[dx,0,dz],[0,1.45,0],.03,black));solid(box(.42,.34,.72,black,0,1.68,0,g));cyl(.14,.16,.34,black,0,1.68,.5,g,20).rotation.x=Math.PI/2;cyl(.11,.11,.02,mat(0x335577,{metalness:.9,roughness:.05}),0,1.68,.68,g,20).rotation.x=Math.PI/2;box(.06,.06,.06,lit(0xff3b30),.16,1.9,.2,g);
 person(g,0,-.75,{suit:0x1a1f22,shirt:0x1a1f22,tone:SKIN[2],hair:HAIR[0],y:.95,arms:false,legs:false})}
tvCamera(-9.6,3.5,[0,0,-2]);tvCamera(9.6,3.5,[0,0,-2]);
// invited audience along the side walls
// (built after the people geometry below)
const N=lite?70:170;
function audience(){
 const part=(geo,rough)=>new T3.InstancedMesh(geo,new T3.MeshStandardMaterial({roughness:rough,envMapIntensity:.4}),N);
 const bodies=part(torsoGeo,.9),neck=part(new T3.CylinderGeometry(.052,.06,.12,8),.7),face=part(new T3.SphereGeometry(.115,14,12),.6),hair=part(new T3.SphereGeometry(.124,14,8,0,Math.PI*2,0,Math.PI*.5),.6),o=new T3.Object3D();
 const set=(m,i,x,y,z,sx,sy,sz,c,rx=0)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,C(c))};
 for(let i=0;i<N;i++){const side=i%2?1:-1,row=Math.floor(rnd()*3),x=side*(11.2+row*1.05),z=-6+rnd()*19,y=.45+row*.32,k=.92+rnd()*.2,tone=SKIN[i%4];
  set(bodies,i,x,y+.2,z,k,k,k,['#1d2736','#35222a','#12301f','#2b2b2e','#4a3820','#d8d8d4'][Math.floor(rnd()*6)]);
  set(neck,i,x,y+.2+.73*k,z,k,k,k,tone);set(face,i,x,y+.2+.87*k,z,.88*k,1.14*k,.92*k,tone);set(hair,i,x,y+.2+.885*k,z-.012,.92*k,1.2*k,1*k,HAIR[Math.floor(rnd()*4)],-.35)}
 scene.add(bodies,neck,face,hair)}
audience();
[-1,1].forEach(d=>[0,1,2].forEach(row=>box(1.05,.3+row*.32,20,mat(0x140d0a),d*(11.2+row*1.05),(.3+row*.32)/2+.3,3.5)));

/* ---------- camera ---------- */
const eye=new T3.Vector3(0,10,17),look=new T3.Vector3(0,3,-8),goalEye=eye.clone(),goalLook=look.clone();
let yaw=0,pitch=0,zoom=0,view='tv',dirty=true,speed=.045;
function setView(v){view=v;shot=null;tables.forEach(t=>{if(t&&t.mine)t.crew.visible=v!=='seat'});yaw=0;pitch=0;zoom=0;hold=0;next=0;speed=.07;
 if(v==='seat'){goalEye.set(0,4.5,11.4);goalLook.set(0,1.7,-6)}
 if(v==='stage'){goalEye.set(0,4.2,2.4);goalLook.set(0,3.9,-13)}
 if(v==='top'){goalEye.set(0,14.5,6.5);goalLook.set(0,0,-.5)}
 dirty=true}
/* Auto mode is a small TV director: moving shots with hard cuts between them.
   A sale, a new player and a bid each call their own shot; otherwise it runs a sequence. */
let shot=null,next=0,hold=0,angle=0,zoomShot=0;
const V=(x,y,z)=>new T3.Vector3(x,y,z),ease=u=>u*u*(3-2*u);
const move=(dur,e0,e1,l0,l1,f0=0,f1=0,kind='idle')=>({dur,kind,at:(u,e,l)=>{e.lerpVectors(e0,e1,u);l.lerpVectors(l0,l1,u);return f0+(f1-f0)*u}});
const orbit=(dur,c,l,radius,height,a0,a1,f0=0,f1=0,kind='idle')=>({dur,kind,at:(u,e,lk)=>{const a=a0+(a1-a0)*u;e.set(c.x+Math.sin(a)*radius,height,c.z+Math.cos(a)*radius);lk.copy(l);return f0+(f1-f0)*u}});
const sequence=[
 ()=>move(7000,V(0,11,18),V(0,5.4,11),V(0,0,-1),V(0,2,-8)),                     // crane down into the room
 ()=>move(6500,V(-1.1,2.5,-5),V(-1.1,2.3,1.8),V(-4.6,1.3,-2),V(-4.6,1.3,4.4),-4,-4), // track along the left tables
 ()=>orbit(5500,V(0,0,-9.7),V(0,2.55,-9.7),3.3,3.1,-.75,.55,-8,-12),             // the auctioneer
 ()=>move(6500,V(1.1,2.5,-5),V(1.1,2.3,1.8),V(4.6,1.3,-2),V(4.6,1.3,4.4),-4,-4),   // track along the right tables
 ()=>orbit(5000,V(-4.7,0,-10),V(-4.7,2.5,-10),5.6,3.4,-.55,.75,-4,-10),            // the trophy
 ()=>orbit(7000,V(0,0,.5),V(0,.4,-.6),8,11,-.6,.6),                              // high over the floor
 ()=>move(5500,V(-6.5,2.2,9.5),V(6.5,2.6,9.5),V(-1,1.6,-4),V(1,1.8,-5))];          // low dolly behind the room
const screenShot=()=>move(2800,V(-1.2,4.4,7.5),V(0,4.7,3.2),V(0,4.5,-13),V(0,4.7,-13),2,-2,'lot');
function teamShot(i){const p=tables[i].g.position,facing=Math.atan2(-p.x,-12-p.z),side=(angle++%3-1)*.55,a=facing+side;
 return orbit(3600,V(p.x,0,p.z),V(p.x,1.45,p.z),3.3,angle%2?2.2:2.9,a-.18,a+.18,-2,-8,'bid')}
function saleShot(i){const p=tables[i].g.position,a=Math.atan2(-p.x,-12-p.z);return orbit(3400,V(p.x,0,p.z),V(p.x,1.5,p.z),3.8,3,a-1,a+1,4,-4,'sale')}
function cue(s){const t=performance.now();if(view!=='tv'||calm||t<hold)return;shot=s;shot.start=t}
function direct(t){
 if(calm){goalEye.set(0,6.6,13.2);goalLook.set(0,.9,-4);zoomShot=0;return false}
 if(t<hold)return false;                                   // you are looking around: leave the camera alone
 if(!shot||t-shot.start>shot.dur){shot=sequence[next++%sequence.length]();shot.start=t}
 zoomShot=shot.at(ease(Math.min(1,(t-shot.start)/shot.dur)),eye,look);goalEye.copy(eye);goalLook.copy(look);
 return true}
function aim(){const d=look.clone().sub(eye),len=d.length();let a=Math.atan2(d.x,d.z)+yaw,b=Math.asin(d.y/len)+pitch;b=Math.max(-1.3,Math.min(1.2,b));cam.position.copy(eye);cam.lookAt(eye.x+Math.sin(a)*Math.cos(b),eye.y+Math.sin(b),eye.z+Math.cos(a)*Math.cos(b))}
let pointers=new Map(),pinch=0;
cv.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);hold=performance.now()+6000});
cv.addEventListener('pointermove',e=>{const last=pointers.get(e.pointerId);if(!last)return;
 if(pointers.size===2){pointers.set(e.pointerId,[e.clientX,e.clientY]);const [p,q]=[...pointers.values()],dist=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)zoom=Math.max(-24,Math.min(16,zoom-(dist-pinch)*.12));pinch=dist}
 else{yaw+=(e.clientX-last[0])*.0042;pitch=Math.max(-.8,Math.min(.8,pitch+(e.clientY-last[1])*.0032));pointers.set(e.pointerId,[e.clientX,e.clientY])}
 hold=performance.now()+6000;dirty=true});
const lift=e=>{pointers.delete(e.pointerId);pinch=0};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.shiftKey)return;e.preventDefault();zoom=Math.max(-24,Math.min(16,zoom+e.deltaY*.04));dirty=true},{passive:false});
let gyro=null;
function onTurn(e){if(e.alpha==null)return;if(!gyro.base)gyro.base=[e.alpha,e.beta];let a=e.alpha-gyro.base[0];a=((a+540)%360)-180;yaw=a*Math.PI/180;pitch=Math.max(-.8,Math.min(.8,(e.beta-gyro.base[1])*Math.PI/180))}
async function toggleGyro(){
 if(gyro){removeEventListener('deviceorientation',onTurn);gyro=null;yaw=0;pitch=0;return false}
 const D=window.DeviceOrientationEvent;if(!D)return false;
 if(typeof D.requestPermission==='function'){try{if(await D.requestPermission()!=='granted')return false}catch(e){return false}}
 gyro={};addEventListener('deviceorientation',onTurn);return true}

/* ---------- state, animation, rendering ---------- */
let strike=0,current=null,flash=null,flashTimer=0,leader=null;
const bits=[],bitGeo=new T3.PlaneGeometry(.09,.16);
function burst(table,color){if(calm)return;const p=table.g.position;
 for(let i=0;i<(lite?50:130);i++){const m=add(bitGeo,new T3.MeshBasicMaterial({color:C([color,'#ffffff','#22E584','#d6aa5a'][i%4]),side:T3.DoubleSide,toneMapped:false}),p.x,2,p.z);bits.push({m,v:new T3.Vector3((rnd()-.5)*.09,.09+rnd()*.1,(rnd()-.5)*.09),life:120+rnd()*40})}}
function update(s){
 if(!tables.length||me!==s.me){tables.forEach(t=>t&&scene.remove(t.g));seatTables(s)}
 const newLot=!current||current.name!==s.name,newBid=!newLot&&s.bids>current.bids;
 if(newBid){strike=Math.max(strike,.4);if(s.who!=null&&!(shot&&(shot.kind==='sale'||(shot.kind==='bid'&&performance.now()-shot.start<1500))))cue(teamShot(s.who))}
 else if(newLot&&current&&!(shot&&shot.kind==='sale'))cue(screenShot());
 current=s;leader=s.who;
 s.teams.forEach((t,i)=>{const tb=tables[i];tb.target=s.who===i?1:s.bidders.includes(i)?.22:0;
  if(!tb.last||tb.last.purse!==t.purse){tb.last={purse:t.purse};tb.sign.redraw(tb.last)}});
 purseTex.redraw(s.teams);feedTex.redraw(s);
 if(!flash)big.redraw(s);
 dirty=true}
function result(res){
 flash=res;strike=1;big.redraw(res);
 if(res.team!=null&&tables[res.team]){burst(tables[res.team],res.soldColor);cue(saleShot(res.team))}
 clearTimeout(flashTimer);flashTimer=setTimeout(()=>{flash=null;big.redraw(current);dirty=true},2200)}
const face_light=new T3.PointLight(0xffedd8,0,9,1.6);scene.add(face_light);
const spot=new T3.SpotLight(0xffffff,0,16,.42,.6,1.2);spot.position.set(0,8.5,1);scene.add(spot,spot.target);
let width=0,height=0,visible=true,last=0,xrSession=null;
new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(cv);
function size(){const w=cv.parentElement?.clientWidth||0,h=cv.parentElement?.clientHeight||0;if(!w||!h||(w===width&&h===height))return;width=w;height=h;r.setSize(w,h,false);cam.aspect=w/h}
function step(t){
 const directed=view==='tv'&&direct(t);
 if(!directed){eye.lerp(goalEye,speed);look.lerp(goalLook,speed)}
 size();cam.fov=(cam.aspect<.75?70:cam.aspect<1.2?56:44)+zoom+(directed?zoomShot:0);cam.updateProjectionMatrix();
 if(!xrSession)aim();
 // a soft light on whatever the camera is framing
 face_light.position.lerpVectors(look,eye,.55);face_light.position.y+=.9;face_light.intensity=directed&&shot&&eye.distanceTo(look)<6?.55:0;
 tables.forEach((tb,i)=>{tb.lift+=(tb.target-tb.lift)*.11;const k=tb.lift;tb.paddle.position.y=1.02+k*.72;tb.paddle.scale.setScalar(.55+k*.3);tb.paddle.rotation.z=k>.6?Math.sin(t*.006)*.13:0;
  tb.halo.material.opacity=Math.max(0,k-.3)*(.7+Math.sin(t*.005)*.25)});
 if(leader!=null&&tables[leader]){const p=tables[leader].g.position;spot.target.position.lerp(p,.12);spot.color.copy(C(current.teams[leader].color));spot.intensity=3.2}else spot.intensity=0;
 if(strike>0){const k=strike>.5?(1-strike)*2:strike*2;arm.rotation.x=-k*1.15;strike=Math.max(0,strike-.035)}else arm.rotation.x=calm?0:Math.sin(t*.0016)*.05;
 host.rotation.y=calm?0:Math.sin(t*.0006)*.2;
 for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.v.y-=.0042;b.m.position.add(b.v);b.m.rotation.x+=.2;b.m.rotation.z+=.14;if(--b.life<0||b.m.position.y<0){scene.remove(b.m);b.m.material.dispose();bits.splice(i,1)}}
 if(!calm)heads.forEach(({head,phase})=>{head.rotation.y=Math.sin(t*.00045+phase)*.2;head.rotation.x=Math.sin(t*.0007+phase*2)*.05});
 r.render(scene,cam);
}
function loop(t){requestAnimationFrame(loop);
 if(xrSession||document.hidden||!visible||!cv.isConnected)return;
 if(lite&&t-last<32)return;last=t;step(t)}
requestAnimationFrame(loop);
document.fonts?.ready.then(()=>{[emblem,wallLed,plate].forEach(t=>t.redraw());purseTex.redraw(current?.teams);feedTex.redraw(current);big.redraw(current);tables.forEach(t=>{if(t){t.sign.redraw(t.last);t.front.redraw();t.flag.redraw()}})});
async function enterVR(){
 try{const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});xrSession=session;r.xr.enabled=true;r.xr.setReferenceSpaceType('local-floor');
  const seat=new T3.Group();seat.position.set(0,.8,9.4);scene.add(seat);seat.add(cam);cam.position.set(0,0,0);cam.rotation.set(0,0,0);await r.xr.setSession(session);
  r.setAnimationLoop(step);session.addEventListener('end',()=>{r.setAnimationLoop(null);r.xr.enabled=false;xrSession=null;scene.add(cam);scene.remove(seat);width=0});return true}catch(e){xrSession=null;return false}}
const vrReady=navigator.xr?.isSessionSupported?navigator.xr.isSessionSupported('immersive-vr').catch(()=>false):Promise.resolve(false);
return{canvas:cv,update,result,view:setView,gyro:toggleGyro,enterVR,vrReady};
};
