/* Les musiciens : quatre personnages articulés, leurs instruments, et des gestes calculés à partir des notes que le groupe joue.
   Repère d'un musicien : pieds à l'origine, y vers le haut, z vers le pianiste, x vers sa main gauche. */
import * as T from './vendor/three.min.mjs';
import {partOf} from './pupitres.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x)},mod=(n,m)=>((n%m)+m)%m;
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),TAU=Math.PI*2;
const basis=(d,n)=>{const a=d.clone().normalize(),b=n.clone().addScaledVector(a,-n.dot(a)).normalize(),c=a.clone().cross(b);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))};
const rot=(ax,a)=>new T.Quaternion().setFromAxisAngle(ax,a),eul=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));

/* ---------- squelette ---------- */
export class Rig{
  constructor(scene){
    this.scene=scene;scene.updateMatrixWorld(true);this.b={};this.order=[];const q=new T.Quaternion(),s=V(0,0,0);
    scene.traverse(o=>{if(o.isBone){const k=o.name.replace(/^Bip\d\d_?/,'').replace(/_/g,''),p=V(0,0,0),r=new T.Quaternion();o.matrixWorld.decompose(p,r,s);const pr=o.parent?.isBone?o.parent.name.replace(/^Bip\d\d_?/,'').replace(/_/g,''):null;this.b[k]={o,k,p,r,pr,p0:o.position.clone()};this.order.push(this.b[k])}});
    this.b.Pelvis.pr=null;this.order=this.order.filter(b=>{for(let o=b.o;o;o=o.parent)if(o===this.b.Pelvis.o)return true});const c=this.b.Pelvis.o.parent;c.matrixWorld.decompose(this.cp=V(0,0,0),this.cq=new T.Quaternion(),s);this.D={};this.P={};this.off={};
    for(const sd of ['L','R']){const h=this.b[sd+'Hand'].p,f1=this.b[sd+'Finger1'].p.clone().sub(h),f4=this.b[sd+'Finger4'].p.clone().sub(h),d=this.b[sd+'Finger2'].p.clone().sub(h).normalize(),n=f1.clone().cross(f4).normalize().multiplyScalar(sd==='L'?-1:1);this[sd]={d,n,ax:d.clone().cross(n).normalize(),inv:basis(d,n).invert()}}
  }
  begin(p,D){this.D={Pelvis:D};this.P={Pelvis:p};this.off={}}
  d(k){return this.D[k]??=this.d(this.b[k].pr)}
  p(k){const b=this.b[k];return this.P[k]??=b.p.clone().sub(this.b[b.pr].p).applyQuaternion(this.d(b.pr)).add(this.p(b.pr))}
  set(k,D){this.D[k]=D;return D}
  turn(k,q){return this.set(k,this.d(this.b[k].pr).clone().multiply(q))}
  limb(a,b,c,goal,hint,cD){
    const S=this.p(a),u0=this.b[b].p.clone().sub(this.b[a].p),f0=this.b[c].p.clone().sub(this.b[b].p),la=u0.length(),lb=f0.length(),to=goal.clone().sub(S),L=Math.min(to.length(),(la+lb)*.997);to.normalize();
    const ca=clamp((la*la+L*L-lb*lb)/(2*la*L),-1,1),h=hint.clone().addScaledVector(to,-hint.dot(to)).normalize(),u=to.clone().multiplyScalar(ca*la).addScaledVector(h,Math.sqrt(1-ca*ca)*la),W=S.clone().addScaledVector(to,L),f=W.clone().sub(S).sub(u);
    const n0=u0.clone().cross(f0),n=u.clone().cross(f);if(n.lengthSq()<1e-9)n.copy(n0);
    this.set(a,basis(u,n).multiply(basis(u0,n0).invert()));const F=basis(f,n).multiply(basis(f0,n0).invert());
    if(cD){const r=F.clone().invert().multiply(cD),ax=f0.clone().normalize(),k=r.x*ax.x+r.y*ax.y+r.z*ax.z,t=new T.Quaternion(ax.x*k,ax.y*k,ax.z*k,r.w).normalize();if(t.w<0)t.set(-t.x,-t.y,-t.z,-t.w);F.multiply(new T.Quaternion().slerp(t,.6));this.D[c]=cD}
    this.set(b,F);this.P[b]=S.clone().add(u);this.P[c]=W;return W}
  handD(s,dir,palm){return basis(dir,palm).multiply(this[s].inv)}
  fingers(s,curl,thumb=.3){for(let k=1;k<=4;k++){const c=Array.isArray(curl)?curl[k-1]:curl;['','1','2'].forEach((j,i)=>this.turn(s+'Finger'+k+j,rot(this[s].ax,c*[.95,1.25,.8][i])))}
    const b=this.b,t0=b[s+'Finger02'].p.clone().sub(b[s+'Finger0'].p).normalize(),g=this[s].n.clone().multiplyScalar(.8).add(b[s+'Finger4'].p.clone().sub(b[s+'Finger1'].p).normalize().multiplyScalar(.7)),ax=t0.cross(g).normalize();this.turn(s+'Finger0',rot(ax,thumb));this.turn(s+'Finger01',rot(ax,thumb*.7));this.turn(s+'Finger02',rot(ax,thumb*.5))}
  end(){
    const W={},q=new T.Quaternion();for(const b of this.order){const w=W[b.k]=this.d(b.k).clone().multiply(b.r),pq=b.pr?W[b.pr]:this.cq;b.o.quaternion.copy(q.copy(pq).invert().multiply(w));
      if(!b.pr)b.o.position.copy(this.p(b.k)).sub(this.cp).applyQuaternion(this.cq.clone().invert());else if(this.off[b.k])b.o.position.copy(b.p0).add(this.off[b.k].clone().applyQuaternion(this.b[b.pr].r.clone().invert()))}}
}

/* ---------- matières et formes ---------- */
const cvT=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const grain=(g,w,h,a,b,n=260,al=.16)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle=b;for(let i=0;i<n;i++){g.globalAlpha=al*Math.random();g.lineWidth=.6+Math.random()*1.8;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+Math.random()*10-5,w*.6,y+Math.random()*10-5,w,y+Math.random()*6-3);g.stroke()}g.globalAlpha=1};
let mats;
function materials(){
  if(mats)return mats;const S=o=>new T.MeshStandardMaterial(o),top=(a,b,c)=>cvT(512,512,(g,w,h)=>{grain(g,w,h,a,'#5a2c0c');const r=g.createRadialGradient(w*.5,h*.5,w*.16,w*.5,h*.5,w*.56);r.addColorStop(0,'#00000000');r.addColorStop(.62,b);r.addColorStop(1,c);g.fillStyle=r;g.fillRect(0,0,w,h)});
  return mats={
    spruce:S({map:top('#d9a45c','#9a4a1488','#2a0d05'),roughness:.28}),bass:S({map:top('#d8892f','#8a2c0faa','#140603'),roughness:.2}),cello:S({map:top('#7d3310','#4a180866','#1f0803dd'),roughness:.62,envMapIntensity:.45}),
    side:S({color:'#4a1f0e',roughness:.35}),neck:S({color:'#8a5a30',roughness:.5}),board:S({color:'#1d120d',roughness:.55}),black:S({color:'#0d0d0f',roughness:.35}),matte:S({color:'#141416',roughness:.85}),
    chrome:S({color:'#dfe3e8',metalness:1,roughness:.16}),brass:S({color:'#d6a340',metalness:1,roughness:.3,side:T.DoubleSide}),shell:S({map:cvT(256,64,(g,w,h)=>{grain(g,w,h,'#5c0f1c','#16020a',200,.35)}),roughness:.18}),
    skin:S({color:'#d9d3c5',roughness:.7}),front:S({map:cvT(512,512,(g,w)=>{g.fillStyle='#17090d';g.fillRect(0,0,w,w);g.strokeStyle='#e8c98a';g.lineWidth=10;g.beginPath();g.arc(w/2,w/2,w*.4,0,7);g.stroke()}),roughness:.45}),
    wood:S({color:'#e0b87c',roughness:.55}),pick:S({color:'#efe6d6',roughness:.4}),leather:S({color:'#3a2115',roughness:.8}),steel:S({color:'#c9c9c9',metalness:.9,roughness:.3}),hair:S({color:'#eee6d2',roughness:.9})}}
const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const cyl=(r,h,m,x,y,z,rx,ry,rz,r2=r,n=20)=>mesh(new T.CylinderGeometry(r,r2,h,n),m,x,y,z,rx,ry,rz),box=(w,h,d,m,x,y,z,rx,ry,rz)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const rod=(a,b,r,m,n=10)=>{const d=b.clone().sub(a),o=cyl(r,d.length(),m,0,0,0,0,0,0,r,n);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(Y,d.normalize());return o};
/* contour symétrique : [x, demi-largeur], lissé */
const outline=pts=>{const c=new T.CatmullRomCurve3([...pts.map(([x,w])=>V(x,w,0)),...[...pts].reverse().filter(p=>p[1]>0).map(([x,w])=>V(x,-w,0))],true,'centripetal');return new T.Shape(c.getPoints(90).map(p=>new T.Vector2(p.x,p.y)))};
const slab=(sh,d,mFace,mSide,z,bev=.006)=>{const g=new T.ExtrudeGeometry(sh,{depth:d-2*bev,bevelEnabled:true,bevelSize:bev*.8,bevelThickness:bev,bevelSegments:3,curveSegments:24});g.computeBoundingBox();const b=g.boundingBox,uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)-b.min.x)/(b.max.x-b.min.x),(p.getY(i)-b.min.y)/(b.max.y-b.min.y));g.translate(0,0,z-d+bev);return new T.Mesh(g,[mFace,mSide])};
const strings=(n,L0,L1,w0,w1,z0,z1,m)=>{const g=[];for(let i=0;i<n;i++){const k=n>1?i/(n-1)-.5:0;g.push(rod(V(L0,k*w0,z0),V(L1,k*w1,z1),.0007+.0005*(n-i)/n,m,5))}return g};
/* fusion par matière : très peu d'objets à dessiner */
function bake(group){group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),by=new Map(),out=new T.Group();group.traverse(o=>{if(!o.isMesh)return;const add=(g,m)=>{if(!by.has(m))by.set(m,[]);by.get(m).push(g)};let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if(Array.isArray(o.material)){for(const gr of o.geometry.groups){const s=new T.BufferGeometry();for(const k of ['position','normal','uv']){const a=g.attributes[k];s.setAttribute(k,new T.BufferAttribute(a.array.slice(gr.start*a.itemSize,(gr.start+gr.count)*a.itemSize),a.itemSize))}add(s,o.material[gr.materialIndex])}}else{for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.clearGroups();add(g,o.material)}});
  for(const [m,gs] of by)out.add(new T.Mesh(T.mergeGeometries(gs),m));return out}

/* instruments à cordes : x vers le sillet, y vers le haut du manche, z vers l'avant ; origine au chevalet */
function guitar(){
  const M=materials(),g=new T.Group(),sh=outline([[-.17,0],[-.165,.09],[-.12,.175],[-.04,.2],[.04,.165],[.1,.122],[.16,.125],[.22,.143],[.27,.12],[.29,.05],[.292,0]]);
  g.add(slab(sh,.105,M.spruce,M.side,-.012),mesh(new T.CircleGeometry(.05,40),M.matte,.155,0,-.0105),mesh(new T.RingGeometry(.053,.062,40),M.pick,.155,0,-.0103),box(.03,.16,.008,M.board,0,0,-.007),box(.006,.075,.006,M.pick,.004,0,-.001));
  g.add(box(.44,.052,.02,M.neck,.43,0,-.02),box(.47,.05,.006,M.board,.415,0,-.007),box(.17,.066,.014,M.side,.735,0,-.022,0,.16));for(let f=1;f<=16;f++)g.add(box(.0015,.049,.002,M.steel,.65*2**(-f/12),0,-.0035));for(const f of [3,5,7,9,12])g.add(mesh(new T.CircleGeometry(.0035,12),M.pick,.65*2**(-(f-.5)/12),0,-.0035));
  for(let i=0;i<6;i++){const s=i<3?1:-1,x=.69+(i%3)*.04;g.add(cyl(.004,.016,M.chrome,x,s*.022,-.014,Math.PI/2),box(.012,.014,.006,M.chrome,x,s*.045,-.024))}g.add(...strings(6,0,.65,.055,.036,.002,.0005,M.steel));return bake(g)}
function bassGuitar(){
  const M=materials(),g=new T.Group(),c=new T.CatmullRomCurve3([[-.1,0],[-.09,.11],[-.02,.165],[.07,.15],[.15,.118],[.24,.145],[.33,.165],[.38,.13],[.33,.075],[.28,.05],[.27,0],[.28,-.05],[.3,-.09],[.27,-.14],[.2,-.14],[.12,-.115],[.04,-.15],[-.04,-.16],[-.1,-.09]].map(p=>V(p[0],p[1],0)),true,'centripetal'),sh=new T.Shape(c.getPoints(110).map(p=>new T.Vector2(p.x,p.y)));
  g.add(slab(sh,.042,M.bass,M.bass,-.012,.009),box(.03,.07,.01,M.chrome,-.01,0,-.007),box(.024,.085,.012,M.black,.075,0,-.006),box(.024,.085,.012,M.black,.17,0,-.006));for(let i=0;i<3;i++)g.add(cyl(.011,.014,M.chrome,.0+i*.036,-.105-.005*i,-.004,Math.PI/2));
  g.add(box(.62,.05,.022,M.neck,.555,0,-.021),box(.65,.048,.006,M.board,.54,0,-.008));const hs=new T.Shape([[.86,-.026],[.9,-.04],[1.04,-.028],[1.08,.02],[1.05,.055],[.93,.05],[.88,.026]].map(p=>new T.Vector2(...p)));g.add(slab(hs,.016,M.neck,M.neck,-.016,.003));
  for(let f=1;f<=20;f++)g.add(box(.0018,.047,.002,M.steel,.864*2**(-f/12),0,-.0045));for(const f of [3,5,7,9,12,15])g.add(mesh(new T.CircleGeometry(.004,12),M.pick,.864*2**(-(f-.5)/12),0,-.0045));for(let i=0;i<4;i++)g.add(cyl(.006,.02,M.chrome,.915+i*.036,.012+i*.006,-.008,Math.PI/2),box(.02,.022,.004,M.chrome,.915+i*.036,.07+i*.002,-.02),rod(V(.915+i*.036,.04,-.02),V(.915+i*.036,.065,-.02),.003,M.chrome));
  g.add(...strings(4,0,.864,.057,.036,.003,0,M.steel));return bake(g)}
function cello(){
  const M=materials(),g=new T.Group(),sh=outline([[-.35,0],[-.345,.09],[-.3,.185],[-.2,.215],[-.1,.175],[-.055,.15],[0,.118],[.06,.12],[.1,.148],[.2,.17],[.3,.15],[.37,.08],[.39,.03],[.391,0]]);
  g.add(slab(sh,.115,M.cello,M.cello,-.05,.012),box(.03,.085,.045,M.neck,0,0,-.025),box(.34,.036,.018,M.neck,.52,0,-.03),box(.56,.045,.012,M.board,.44,0,-.012,0,-.03),box(.19,.05,.014,M.board,-.2,0,-.022));
  for(const s of [1,-1]){const c=new T.CatmullRomCurve3([V(-.075,s*.07,-.05),V(-.06,s*.09,-.049),V(0,s*.078,-.049),V(.055,s*.062,-.049),V(.07,s*.08,-.05)]);g.add(new T.Mesh(new T.TubeGeometry(c,24,.0035,5),M.black))}
  g.add(box(.12,.034,.04,M.cello,.745,0,-.035));const sp=new T.CatmullRomCurve3(Array.from({length:40},(_,i)=>{const a=i/39*TAU*1.6,r=.034-.022*i/39;return V(.83+Math.sin(a)*r,0,-.05+Math.cos(a)*r)}));g.add(new T.Mesh(new T.TubeGeometry(sp,60,.013,8),M.cello));for(let i=0;i<4;i++)g.add(rod(V(.71+i*.022,(i%2?1:-1)*.016,-.035),V(.71+i*.022,(i%2?1:-1)*.07,-.035),.0055,M.board));
  g.add(rod(V(-.35,0,-.1),V(-.62,0,-.1),.0045,M.steel),cyl(.014,.04,M.board,-.355,0,-.1,0,0,Math.PI/2));g.add(...strings(4,-.12,0,.03,.045,-.012,.002,M.steel),...strings(4,0,.69,.045,.024,.002,-.003,M.steel));return bake(g)}
function bow(){const M=materials(),g=new T.Group();g.add(rod(V(-.03,0,.018),V(.69,0,.012),.0042,M.side),box(.66,.009,.0012,M.hair,.34,0,-.002),box(.045,.013,.022,M.board,.0,0,.008),box(.012,.01,.02,M.pick,.685,0,.006));return bake(g)}
const KIT={kick:V(-.07,.28,.86),snare:V(.15,.64,.4),hat:V(.43,.84,.52),ride:V(-.52,.97,.66),crash:V(.42,1.2,.86),tomH:V(.12,.83,.7),tomL:V(-.52,.56,.4)};
function drums(){
  const M=materials(),g=new T.Group(),cy={},leg=(a,b,r=.008)=>g.add(rod(a,b,r,M.chrome));
  const drum=(p,r,h,t=0)=>{const d=new T.Group();d.add(mesh(new T.CylinderGeometry(r,r,h,40,1,true),M.shell,0,-h/2,0),mesh(new T.CircleGeometry(r*.985,40),M.skin,0,.002,0,-Math.PI/2),mesh(new T.TorusGeometry(r+.004,.006,8,44),M.chrome,0,.003,0,Math.PI/2),mesh(new T.TorusGeometry(r+.004,.006,8,44),M.chrome,0,-h,0,Math.PI/2));for(let i=0;i<8;i++){const a=i/8*TAU;d.add(cyl(.0045,h*.9,M.chrome,Math.cos(a)*(r+.008),-h/2,Math.sin(a)*(r+.008)))}d.position.copy(p);d.rotation.x=t;g.add(d)};
  drum(KIT.snare,.178,.14,-.06);drum(KIT.tomH,.15,.2,-.25);drum(V(-.2,.83,.72),.165,.22,-.25);drum(KIT.tomL,.2,.38,-.04);
  const k=new T.Group();k.add(mesh(new T.CylinderGeometry(.28,.28,.4,48,1,true),M.shell,0,0,0,Math.PI/2),mesh(new T.CircleGeometry(.276,48),M.front,0,0,.198),mesh(new T.CircleGeometry(.276,48),M.skin,0,0,-.198,0,Math.PI));for(const z of [-.2,.2])k.add(mesh(new T.TorusGeometry(.285,.013,10,52),M.side,0,0,z));k.position.copy(KIT.kick);g.add(k);
  leg(V(-.04,.56,.86),V(-.04,.78,.8),.012);leg(V(-.33,.2,.95),V(-.42,.01,1.02));leg(V(.19,.2,.95),V(.28,.01,1.02));for(const a of [0,2.1,4.2]){leg(V(.15,.32,.4),V(.15+Math.cos(a)*.22,.01,.4+Math.sin(a)*.22));leg(V(.15,.4,.4),V(.15+Math.cos(a)*.17,.5,.4+Math.sin(a)*.17));leg(V(-.52+Math.cos(a)*.21,.5,.4+Math.sin(a)*.21),V(-.52+Math.cos(a)*.22,.01,.4+Math.sin(a)*.22))}leg(V(.15,.3,.4),V(.15,.46,.4),.011);
  const stand=(p,tilt)=>{leg(V(p.x,.3,p.z),V(p.x,p.y-.01,p.z),.009);for(const a of [.5,2.6,4.7])leg(V(p.x,.36,p.z),V(p.x+Math.cos(a)*.24,.01,p.z+Math.sin(a)*.24))};stand(KIT.hat);stand(KIT.ride);stand(KIT.crash);
  g.add(box(.09,.012,.27,M.steel,-.08,.045,.5,.16),box(.09,.012,.27,M.steel,.4,.045,.42,.16));
  const out=new T.Group();out.add(bake(g));const cym=(r,n)=>{const pts=[];for(let i=0;i<=14;i++){const u=i/14;pts.push(new T.Vector2(.006+u*(r-.006),.022*(1-ease(u/.28))+.016*(1-u)))}const q=new T.Mesh(new T.LatheGeometry(pts,44),M.brass);q.name=n;return q};
  for(const [n,r,t] of [['hat',.178,0],['ride',.255,-.18],['crash',.205,-.28]]){const c=new T.Group();c.add(cym(r,n));if(n==='hat'){const l=cym(r,n);l.rotation.x=Math.PI;l.position.y=-.012;c.add(l)}c.add(cyl(.012,.02,M.matte,0,.03,0));c.position.copy(KIT[n]);c.rotation.x=t;c.userData.t=t;cy[n]=c;out.add(c)}
  const st=()=>{const s=new T.Group();s.add(cyl(.0068,.3,M.wood,0,0,.09,Math.PI/2,0,0,.0072),cyl(.0035,.1,M.wood,0,0,.29,Math.PI/2,0,0,.0068),mesh(new T.SphereGeometry(.0062,10,8),M.wood,0,0,.342));return bake(s)};
  return{g:out,cy,sR:st(),sL:st()}}
function stool(h,m){const M=materials(),g=new T.Group();g.add(cyl(.17,.07,M.black,0,h-.035,0,0,0,0,.165,32),cyl(.016,h-.2,M.chrome,0,h/2,0));for(const a of [.5,2.6,4.7])g.add(rod(V(0,h*.5,0),V(Math.cos(a)*.24,.01,Math.sin(a)*.24),.011,M.chrome));return bake(g)}
const shadowMat=()=>new T.MeshBasicMaterial({map:cvT(128,128,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,2,w/2,w/2,w/2);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.55,'rgba(0,0,0,.3)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,w,w)}),transparent:true,depthWrite:false});

/* ---------- lecture des notes à venir ---------- */
const after=(a,p)=>{let l=0,h=a.length;while(l<h){const m=l+h>>1;a[m].t<=p?l=m+1:h=m}return l};

/* ---------- un musicien ---------- */
class Player{
  constructor(rig,seed){this.rig=rig;this.seed=seed;this.g=new T.Group();this.g.add(rig.scene);this.play=0;this.look=1;this.hold=0;this.gl=0;this.ev=[];this.pt=V(0,1.2,2);this.yaw=0;this.pit=0;
    rig.scene.traverse(o=>{if(o.isMesh){o.frustumCulled=false;const m=o.material;m.envMapIntensity=.8;if(m.transparent||m.alphaTest){m.transparent=false;m.alphaTest=.45;m.side=T.DoubleSide}}});
    const s=new T.Mesh(new T.PlaneGeometry(1,1),shadowMat());s.rotation.x=-Math.PI/2;s.position.y=.004;s.renderOrder=-1;this.sh=s;this.g.add(s)}
  /* état commun : jeu, attente, regard */
  common(dt,t,m){this.dt=dt;
    const k=r=>1-Math.exp(-dt*r),on=m.playing&&this.ev.length?1:0;this.play+=(on-this.play)*k(5);this.hold+=((m.held?1:0)-this.hold)*k(m.held?5:16);
    const g=Math.sin(t*.43+this.seed*2.1)+Math.sin(t*.29+this.seed*4.7),want=m.held||!m.playing?1:g>1.05?1:0;this.look+=(want-this.look)*k(4);this.p=m.pos-this.hold*.42;
    this.nod=m.playing?Math.max(0,Math.cos(this.p*Math.PI*(m.bpm>105?1:2)))**3*(1-this.hold):0;this.sway=Math.sin(this.p*Math.PI/4+this.seed)*this.play;this.br=Math.sin(t*1.7+this.seed);
  }
  head(dt,focus){
    const r=this.rig,C=r.d('Spine2'),h=r.p('Head').clone().add(V(0,.08,0)),to=focus.clone().lerp(this.pt,ease(this.look)).sub(h).applyQuaternion(C.clone().invert()).normalize();
    const y=clamp(Math.atan2(to.x,to.z),-1.15,1.15),x=clamp(-Math.asin(clamp(to.y,-1,1)),-.45,.75),k=1-Math.exp(-dt*5);this.yaw+=(y-this.yaw)*k;this.pit+=(x-this.pit)*k;const n=this.nod*.11;
    r.set('Neck',C.clone().multiply(eul(this.pit*.4+n*.5,this.yaw*.42,0)));r.set('Head',C.clone().multiply(eul(this.pit+n,this.yaw,this.sway*.04)));
    /* clignements et léger sourire quand il te regarde */
    const bt=mod(performance.now()/1000+this.seed*1.7,3.7+this.seed*.6),bl=bt<.16?Math.sin(bt/.16*Math.PI):0,sm=this.look*.0035;for(const s of ['L','R']){r.off[s+'EyeBlinkTop']=V(0,-.0105*bl,.001*bl);r.off[s+'EyeBlinkBottom']=V(0,.002*bl,0);r.off[s+'MouthCorner']=V((s==='L'?1:-1)*sm*.7,sm,-sm*.5);r.off[s+'Cheek']=V(0,sm*.5,0)}}
  feet(L,R,tap=0,hint=V(0,.1,1)){const r=this.rig,f=(s,p,a)=>{const D=eul(-a,(s==='L'?1:-1)*.22,0);r.limb(s+'Thigh',s+'Calf',s+'Foot',p,hint.clone().add(V((s==='L'?1:-1)*.25,0,0)),D);r.turn(s+'Toe0',eul(a*.8,0,0))};f('L',L,0);f('R',R,tap)}
  torso(P,D,s1,s2){const r=this.rig;r.begin(P,D);r.turn('Spine',eul(0,0,0));r.turn('Spine1',s1);r.turn('Spine2',s2)}
  attach(o,O,q){const r=this.rig,D=r.d('Spine1'),P=r.p('Spine1');o.quaternion.copy(D).multiply(q);o.position.copy(O).sub(r.b.Spine1.p).applyQuaternion(D).add(P);o.updateMatrix();return (x,y,z)=>V(x,y,z).applyQuaternion(o.quaternion).add(o.position)}
}
class Strummer extends Player{ /* guitare et basse, debout */
  constructor(rig,seed,kind){super(rig,seed);this.kind=kind;const B=kind==='Basse';this.L=B?.864:.65;this.ins=B?bassGuitar():guitar();this.g.add(this.ins);this.h=rig.b.Pelvis.p.y-.895;
    this.O=B?V(-.2,.97+this.h,.215):V(-.16,1.05+this.h,.262);const n=(B?V(.9,.4,-.06):V(.92,.34,-.14)).normalize(),m=V(.04,.1,1);this.q=basis(n,m.clone().cross(n));this.fr=3;this.sg=0;this.sh.scale.set(.75,.55,1);
    /* sangle */
    const h=this.h,k=rig.b.LUpperArm.p.y-1.428,w=x=>V(...x).applyQuaternion(this.q).add(this.O),c=new T.CatmullRomCurve3([w(B?[-.1,0,-.03]:[-.17,0,-.06]),V(-.21,1.06+h,.02),V(-.13,1.2+h,-.13),V(.02,1.385+k,-.15),V(.095,1.465+k-(B?0:.012),-.085),V(.118,1.497+k-(B?0:.026),-.008),V(.125,1.44+k-(B?0:.02),.082),V(.135,1.32+k,B?.135:.125),w(B?[.36,.12,-.03]:[.28,.03,-.09])]);
    const N=60,pos=[],ix=[];for(let i=0;i<=N;i++){const p=c.getPoint(i/N),d=c.getTangent(i/N),o=V(p.x*.6,0,p.z+.01).normalize(),s=d.cross(o).normalize().multiplyScalar(.024);pos.push(p.x+s.x,p.y+s.y,p.z+s.z,p.x-s.x,p.y-s.y,p.z-s.z);if(i<N){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const M=materials().leather.clone();M.side=T.DoubleSide;this.strap=new T.Mesh(g,M);this.g.add(this.strap)}
  update(dt,t,m){
    this.common(dt,t,m);const r=this.rig,B=this.kind==='Basse',p=this.p,ev=this.ev,i=after(ev,p),nx=ev[i],pv=ev[i-1],pl=this.play;
    r_: {const s=this.sway;this.torso(V(s*.028,r.b.Pelvis.p.y-.028-this.nod*.012,-.01),eul(0,s*.05,s*.02),eul(.05+this.br*.006,-s*.04,-s*.03),eul(.03+this.nod*.02,s*.03,0))}
    const w=this.attach(this.ins,this.O,this.q);{const D=r.d('Spine1'),P=r.p('Spine1');this.strap.quaternion.copy(D);this.strap.position.copy(r.b.Spine1.p).negate().applyQuaternion(D).add(P)}
    const Q=this.ins.quaternion,n=X.clone().applyQuaternion(Q),u=Y.clone().applyQuaternion(Q),f=Z.clone().applyQuaternion(Q);
    /* main gauche : case de la note, ou position de l'accord */
    const goal=nx&&nx.t-p<.35?nx:pv||nx;if(goal){if(goal!==this.gg){this.gg=goal;if(B){let b=null;[28,33,38,43].forEach((o,s)=>{const c=goal.n-o;if(c>=0&&(b==null||c<b.c))b={c,s}});b??={c:0,s:0};this.tf=clamp(b.c<1?this.tf??2:b.c,1,12);this.ts=b.s}else{let lo=goal.n;for(let j=Math.max(0,ev.indexOf(goal)-3);j<ev.length&&ev[j].t<goal.t+1.6;j++)if(ev[j].t>goal.t-.02)lo=Math.min(lo,ev[j].n);this.tf=clamp(mod(lo-40,12)>7?mod(lo-45,12):mod(lo-40,12),1,7);this.ts=mod(lo,3)}}}
    this.fr+=((this.tf??3)-this.fr)*(1-Math.exp(-dt*11));const fx=this.L*2**(-(this.fr+.9)/12),vib=B?0:Math.sin(t*5)*.0006*pl;
    const lp=w(fx+vib,-.04,.04),ld=u.clone().multiplyScalar(.93).addScaledVector(f,.16).addScaledVector(n,-.1),lD=r.handD('L',ld,f.clone().negate().addScaledVector(u,-.1));r.turn('LClavicle',eul(0,-.08,.05));r.limb('LUpperArm','LForearm','LHand',lp.addScaledVector(ld.clone().normalize(),-.088),V(.75,-1,.1),lD);
    const pr=k=>{const a=pl*(k===mod((this.ts||0)+Math.round(this.fr),4)?.16:0)+Math.sin(p*Math.PI+k*1.7)*.04*pl;return .6+a+(k*.03)};r.fingers('L',[pr(0),pr(1),pr(2),pr(3)],.5);
    /* main droite : pincé juste sur la note */
    const g1=nx?nx.t-(pv?pv.t:nx.t-1):1,u1=nx?clamp((p-(nx.t-Math.min(g1,1)))/Math.min(g1,1)):0,s1=pv?p-pv.t:9;let sx,sy,lift,crl;
    if(B){sx=.13;sy=.01-(this.ts||0)*.006;const z=pl*Math.exp(-s1*7);lift=.004+.008*pl*Math.sin(u1*Math.PI);const alt=i%2;crl=[.42+(alt?z*.5:-.06*pl),.46+(alt?-.06*pl:z*.5),.62,.7]}
    else{const dir=i%2?1:-1;sx=.14;sy=dir*lerp(.034,-.034,ease(u1))*pl;lift=.006+.012*pl*Math.sin(u1*Math.PI);crl=[.62,.72,.8,.85]}
    const rd=n.clone().multiplyScalar(B?.62:.8).addScaledVector(u,B?-.72:-.5).addScaledVector(f,-.16),palm=f.clone().negate().addScaledVector(u,B?.15:.05),rD=r.handD('R',rd,palm),tip=w(sx,sy+(B?.02:.012),.022+lift);
    r.turn('RClavicle',eul(0,.06,-.03));r.limb('RUpperArm','RForearm','RHand',tip.addScaledVector(rd.clone().normalize(),B?-.125:-.105).addScaledVector(f,B?.032:.04),B?V(-1,-.3,-.35):V(-1,.25,-.05),rD);r.fingers('R',crl,B?.1:.55);
    const lk=w(fx,0,0);this.head(dt,lk.add(V(0,-.05,.1)));const h=this.h;this.feet(V(.17,.1,.07),V(-.17,.1,.0),this.nod*.2);r.end()}
}
class Drummer extends Player{
  constructor(rig,seed){super(rig,seed);const d=drums();this.kit=d;this.g.add(d.g,d.sR,d.sL,stool(.5));this.sh.scale.set(2.1,2,1);this.sh.position.z=.45;this.H={R:{at:KIT.hat.clone()},L:{at:KIT.snare.clone()}}}
  setEv(ev,from){this.ev=ev;const R=[],L=[],K=[],C={hat:[],ride:[],crash:[]};const put=(a,t,v,n)=>{const l=a.at(-1);if(l&&t-l.t<.11){if(n==='crash')Object.assign(l,{v,n});return}a.push({t,v,n})};
    for(let i=4;i>0;i--){R.push({t:from-i,v:.4,n:'click'});L.push({t:from-i,v:.4,n:'click'})}
    for(const e of ev){const n=e.n;if(n===35||n===36)K.push({t:e.t,v:e.v});else if([37,38,39,40].includes(n))put(L,e.t,e.v,'snare');else if([42,44,46,54,69,70,82].includes(n)){put(R,e.t,e.v,'hat');C.hat.push(e)}else if([49,52,55,57].includes(n)){put(R,e.t,e.v,'crash');C.crash.push(e)}else if([51,53,59].includes(n)){put(R,e.t,e.v,'ride');C.ride.push(e)}else if([41,43,45].includes(n))put(R,e.t,e.v,'tomL');else if([47,48,50].includes(n))put(L,e.t,e.v,'tomH')}
    this.R=R;this.L=L;this.K=K;this.C=C}
  spot(n,s){if(n==='click')return V(s==='R'?-.012:.012,1.0,.44);const k=KIT[n],o={snare:V(.0,.008,-.02),hat:V(-.07,.02,-.09),ride:V(.06,.025,-.13),crash:V(-.03,.012,-.17),tomH:V(0,.0,-.05),tomL:V(.03,.008,-.02)}[n];return k.clone().add(o)}
  arm(s,p,bs){
    const a=this[s]||[],i=after(a,p),nx=a[i],pv=a[i-1],sg=s==='R'?-1:1,rest=V(sg*.13,.7,.5),pl=this.play;let tip,h=0,v=.4,ck=0;
    if(!nx&&!pv||pl<.02){tip=rest.clone()}else{const win=2,st=nx?Math.max(pv?pv.t:-99,nx.t-win):p,A=pv&&(!nx||nx.t-pv.t<=4)?this.spot(pv.n,s):rest.clone().add(V(0,.1,.06)),B=nx&&nx.t-p<win*2?this.spot(nx.n,s):A,gap=nx?nx.t-st:1,u=nx?clamp((p-st)/gap):1,sec=gap*bs;
      tip=A.lerp(B,ease(clamp(u*1.12)));v=nx?nx.v:.3;ck=nx?.n==='click'||pv?.n==='click'&&p-pv.t<.2?1:0;h=(nx?(.07+.24*v)*clamp(sec/.38,.12,1):.03)*(u<.6?Math.sin(u/.6*Math.PI/2):Math.cos((u-.6)/.4*Math.PI/2)**.85);if(pv&&!nx)h=.04}
    tip.lerp(rest,1-ease(pl));h*=pl;
    const S=this.rig.p(s+'UpperArm'),d=tip.clone().sub(S);d.y=0;d.normalize().lerp(V(sg*-.25,0,1),.45).normalize();
    const T1=tip.clone().addScaledVector(Y,h),g=tip.clone().addScaledVector(d,-.31).addScaledVector(Y,.055+h*.42),D=T1.sub(g).normalize(),H=this.H[s];H.c=lerp(H.c||0,ck*pl,1-Math.exp(-this.dt*11));if(H.c>.002){g.lerp(V(sg*(.15+h*.35),1.0,.3),H.c);D.lerp(V(-sg*(.5-h*.8),.45+h*.2,.6).normalize(),H.c).normalize()}this.grip(s,g,D)}
  grip(s,g,D){const r=this.rig,sg=s==='R'?-1:1,k=this.kit[s==='R'?'sR':'sL'];k.position.copy(g);k.quaternion.setFromUnitVectors(Z,D);const hd=D.clone().applyQuaternion(rot(Y,sg*.42)).addScaledVector(Y,-.08).normalize(),pm=V(-sg*.32,-1,0),hD=r.handD(s,hd,pm),side=pm.clone().addScaledVector(hd,-pm.dot(hd)).normalize();
    r.turn(s+'Clavicle',eul(0,0,0));r.limb(s+'UpperArm',s+'Forearm',s+'Hand',g.clone().addScaledVector(hd,-.088).addScaledVector(side,-.026),V(sg*.45,-1,-.4).lerp(V(sg*.45,-.55,.9),ease((g.x*-sg+.12)/.3)),hD);r.fingers(s,[.78,.86,.92,.95],.55)}
  update(dt,t,m){
    this.common(dt,t,m);const r=this.rig,p=this.p,bs=60/m.bpm,nx=this.R?.[after(this.R,p)],tw=nx&&this.play>.1?{hat:.24,ride:-.16,crash:.12,tomL:-.2}[nx.n]||0:0;this.tw=lerp(this.tw||0,tw,1-Math.exp(-dt*6));const K=this.K||[],i=after(K,p),n=K[i],pv=K[i-1],kf=(n&&n.t-p<.5?Math.sin(clamp(1-(n.t-p)/.5)*Math.PI*.98)*.32:0)*this.play;
    this.torso(V(0,.575-this.nod*.006,-.02),eul(-.02,this.tw*.3,0),eul(.1+this.br*.006,this.tw*.5,this.sway*.02),eul(.09+this.nod*.03,this.tw*.6,0));this.arm('R',p,bs);this.arm('L',p,bs);
    this.head(dt,(nx&&KIT[nx.n]||KIT.snare).clone().add(V(0,0,.25)));this.feet(V(.38,.115,.36),V(-.1,.115,.4),kf*.6);r.end();
    for(const k in this.kit.cy){const c=this.kit.cy[k],e=this.C?.[k]||[],q=e[after(e,m.pos)-1],s=q?(m.pos-q.t)*bs:9,a=s<3?Math.exp(-s*(k==='hat'?9:2.2))*Math.sin(s*(k==='hat'?30:13))*(k==='hat'?.03:.16)*(.4+q.v):0;c.rotation.x=c.userData.t+a;c.rotation.z=a*.4}}
}
class Cellist extends Player{
  constructor(rig,seed){super(rig,seed);this.ins=cello();this.bow=bow();this.g.add(this.ins,this.bow,stool(.47));this.O=V(.03,.585,.43);const n=V(.13,.9,-.37).normalize(),m=V(0,.35,1);this.q=basis(n,m.clone().cross(n));this.sh.scale.set(1.15,1.2,1);this.sh.position.z=.2;this.lx=.5}
  setEv(ev){this.ev=ev;const s=[];for(const e of ev){const l=s.at(-1);if(l&&e.t-l.t<.05){l.d=Math.max(l.d,e.d);l.n=Math.max(l.n,e.n)}else s.push({t:e.t,d:e.d,n:e.n,v:e.v})}this.st=s}
  update(dt,t,m){
    this.common(dt,t,m);const r=this.rig,p=this.p,a=this.st||[],i=after(a,p),c=a[i-1],nx=a[i],pl=this.play,s=this.sway;
    this.torso(V(0,.565,-.05),eul(0,0,0),eul(.06+this.br*.008,s*.05,s*.03),eul(.05+this.nod*.015,s*.05,s*.02));this.ins.position.copy(this.O);this.ins.quaternion.copy(rot(Y,s*.02).multiply(this.q));
    const Q=this.ins.quaternion,n=X.clone().applyQuaternion(Q),u=Y.clone().applyQuaternion(Q),f=Z.clone().applyQuaternion(Q),w=(x,y,z)=>V(x,y,z).applyQuaternion(Q).add(this.O);
    /* main gauche sur la touche, vibrato */
    const g=nx&&nx.t-p<.3?nx:c;if(g)this.lt=clamp(.64-mod(g.n-57,12)*.021,.4,.64);this.lx+=((this.lt||.55)-this.lx)*(1-Math.exp(-dt*8));const vib=Math.sin(t*34)*.0035*pl*(c&&p<c.t+c.d&&p>c.t+.3?1:0);
    const side=u.clone().negate(),ld=side.clone().multiplyScalar(-.0).addScaledVector(X,-.8).addScaledVector(f,.55).addScaledVector(n,-.1).normalize(),lp=w(this.lx+vib,0,.03).addScaledVector(X,.055),lD=r.handD('L',ld,X.clone().multiplyScalar(-.5).addScaledVector(f,-.85));
    r.turn('LClavicle',eul(0,-.1,.12));r.limb('LUpperArm','LForearm','LHand',lp.addScaledVector(ld,-.055),V(1,-.25,.1),lD);const k=g?mod(g.n,4):0;r.fingers('L',[0,1,2,3].map(j=>.6+(j===k?.14:.02)*pl),.35);
    /* archet : tiré, poussé, un sens par accord */
    const d=i%2?1:-1,L=c?Math.min(c.d,nx?nx.t-c.t:c.d):1,uu=c?clamp((p-c.t)/L):0,e=uu*.8+ease(uu)*.2,on=c&&p<c.t+c.d+.1?1:0;let q=c?(d>0?lerp(.13,.53,e):lerp(.53,.13,e)):.3;this.bs=lerp(this.bs??q,q,1-Math.exp(-dt*22));this.up=lerp(this.up??1,on?0:1,1-Math.exp(-dt*7));
    const bd=u.clone().multiplyScalar(-1).applyQuaternion(rot(f,-.1)).normalize();if(bd.x<0)bd.negate();const ct=w(.075,0,.008+this.up*.03),fr=ct.addScaledVector(bd,-this.bs);this.bow.quaternion.copy(basis(bd,f.clone().cross(bd)));
    const rd=bd.clone().multiplyScalar(.72).addScaledVector(f,.45).addScaledVector(Y,-.45).normalize(),pm=f.clone().negate().multiplyScalar(.75).addScaledVector(Y,-.65),rD=r.handD('R',rd,pm);r.turn('RClavicle',eul(0,.08,-.04));const wg=fr.clone().addScaledVector(f,.03).addScaledVector(rd,-.095).addScaledVector(Y,.02),W=r.limb('RUpperArm','RForearm','RHand',wg,V(-1,-.1,-.2),rD);this.bow.position.copy(fr).add(W).sub(wg);r.fingers('R',[.4,.46,.5,.42],.5);
    this.head(dt,w(.35,0,.25));this.feet(V(.31,.1,.34),V(-.31,.1,.34),this.nod*.08,V(0,.6,1));r.end()}
}

/* ---------- le groupe ---------- */
const FILES={Batterie:'batteur',Basse:'bassiste',Guitare:'guitariste',Cordes:'violoncelliste'};
export async function loadBand(renderer){
  const L=new T.GLTFLoader(),K=Object.keys(FILES),gl=await Promise.all(K.map(k=>L.loadAsync('./musiciens/'+FILES[k]+'.glb'))),F={},root=new T.Group();
  K.forEach((k,i)=>{const r=new Rig(gl[i].scene);F[k]=k==='Batterie'?new Drummer(r,1.3):k==='Cordes'?new Cellist(r,2.9):new Strummer(r,k==='Basse'?.4:2.2,k);root.add(F[k].g)});
  const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose();
  const hemi=new T.HemisphereLight('#fff6ea','#6a5a50',.9),sun=new T.DirectionalLight('#fff1dc',1.35);sun.position.set(1.2,3,2.2);root.add(hemi,sun);
  let evR=null,ap=0;
  return{root,F,env,hemi,sun,
    update(dt,t,m,head){ /* head : tête du pianiste, dans le repère de root */
      if(m.ev!==evR){evR=m.ev;ap=m.pos;const by={};for(const e of m.ev||[]){if(e.pno)continue;const k=partOf(e);if(k)(by[k]??=[]).push(e)}for(const k in F)F[k].setEv?F[k].setEv(by[k]||[],m.from):F[k].ev=by[k]||[]}
      ap+=m.playing&&!m.held?dt*m.bpm/60:0;ap+=(m.pos-ap)*(Math.abs(m.pos-ap)>1.5?1:1-Math.exp(-dt*14));const mm={...m,pos:ap};
      for(const k in F){const f=F[k];if(!f.g.visible)continue;if(head)f.pt.copy(head).sub(f.g.position).applyQuaternion(f.g.quaternion.clone().invert());f.update(dt,t,mm)}}}}
