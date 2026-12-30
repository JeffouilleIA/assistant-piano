/* La salle de concert : le pianiste est sur scène, face au public. Même repère que les musiciens : z négatif vers la salle, sol de scène à y = 0.
   Presque tout est peint d'avance dans les textures, pour rester fluide dans le casque. */
import * as T from './vendor/three.min.mjs';
const TAU=Math.PI*2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;return((seed^seed>>>13)>>>0)/4294967296};
const paint=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
const B=o=>new T.MeshBasicMaterial(o);

export async function loadHall(CX){
  const root=new T.Group(),O=V(CX,0,2),add=(g,m,x=0,y=0,z=0,ord,rx)=>{if(m.house)return addH(g,m,x,y,z,rx);const o=new T.Mesh(g,m);o.position.set(x,y,z);if(ord!=null)o.renderOrder=ord;root.add(o);return o};
  const tint=[];/* matières de salle : elles s'assombrissent quand la musique commence */
  const shared=new Map(),batch=new Map();
  /* o.map donne la famille ; la nuance et la répétition sont gravées dans la géométrie, pour tout fusionner */
  const house=(o,k=1,rep=1)=>{const key=o.map||'uni';if(!shared.has(key)){const m=B({map:o.map||null,vertexColors:true,side:T.DoubleSide});m.userData={c:m.color.clone(),k:1};tint.push(m);shared.set(key,m)}return{house:shared.get(key),c:new T.Color(o.color||'#fff').multiplyScalar(k),rep}};
  const addH=(g,h,x,y,z,rx)=>{const o=new T.Object3D();o.position.set(x,y,z);o.rotation.x=rx||0;o.updateMatrix();g=g.index?g.toNonIndexed():g;for(const a of Object.keys(g.attributes))if(!['position','uv'].includes(a))g.deleteAttribute(a);g.applyMatrix4(o.matrix);const n=g.attributes.position.count,c=new Float32Array(n*3),u=g.attributes.uv;for(let i=0;i<n;i++){h.c.toArray(c,i*3);u.setX(i,u.getX(i)*h.rep)}g.setAttribute('color',new T.BufferAttribute(c,3));if(!batch.has(h.house))batch.set(h.house,[]);batch.get(h.house).push(g)};
  add(new T.SphereGeometry(60,24,16),B({color:'#050203',side:T.BackSide}),CX,0,0);

  /* plancher de scène, éclairé au centre */
  const floor=paint(1024,1024,(g,w)=>{g.fillStyle='#5a3318';g.fillRect(0,0,w,w);const n=36;for(let i=0;i<n;i++){const x=i*w/n;let y=-rnd()*300;while(y<w){const h=260+rnd()*240,l=.72+rnd()*.5;g.fillStyle=`rgb(${98*l|0},${56*l|0},${27*l|0})`;g.fillRect(x+1,y+1,w/n-1.5,h-2);g.globalAlpha=.12;g.fillStyle='#1d0c04';for(let k=0;k<5;k++)g.fillRect(x+rnd()*w/n,y,1,h);g.globalAlpha=1;y+=h}}
    const r=g.createRadialGradient(w*.5,w*.46,w*.05,w*.5,w*.46,w*.56);r.addColorStop(0,'rgba(255,214,150,.42)');r.addColorStop(.3,'rgba(150,80,40,.12)');r.addColorStop(.6,'rgba(20,6,6,.5)');r.addColorStop(1,'rgba(5,1,2,.9)');g.fillStyle=r;g.fillRect(0,0,w,w)});
  const fs=new T.Shape();fs.moveTo(-8.5,-6.5);fs.lineTo(8.5,-6.5);fs.lineTo(8.5,4.2);fs.quadraticCurveTo(0,5.6,-8.5,4.2);const fg=new T.ShapeGeometry(fs,24),fu=fg.attributes.uv,fp=fg.attributes.position;for(let i=0;i<fu.count;i++)fu.setXY(i,(fp.getX(i)+8.5)/17,(fp.getY(i)+6.5)/12.1);
  add(fg,B({map:floor}),CX,-.012,0).rotation.x=-Math.PI/2;
  /* rebord et rampe lumineuse */
  const edge=x=>-(4.2+1.4*2*((x+8.5)/17)*(1-(x+8.5)/17)),lamps=[];for(let i=0;i<=28;i++){const x=-8.3+i*16.6/28;lamps.push([CX+x,.03,edge(x)+.12,.035])}

  /* gradins : dossiers rouges et marches */
  const ring=(R,y0,y1,a,m,n=48,rep=1,R2=R)=>{const p=[],u=[],ix=[];for(let i=0;i<=n;i++){const t=-a+2*a*i/n,s=Math.sin(t),c=-Math.cos(t);p.push(O.x+s*R,y0,O.z+c*R,O.x+s*R2,y1,O.z+c*R2);u.push(i/n*rep,0,i/n*rep,1);if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return add(g,m)};
  const backs=paint(128,128,(g,w,h)=>{g.fillStyle='#16050a';g.fillRect(0,0,w,h);const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#8f1a2c');r.addColorStop(.5,'#560d19');r.addColorStop(1,'#1c0409');g.fillStyle=r;g.beginPath();g.roundRect(9,6,w-18,h,26);g.fill();g.strokeStyle='#b8863f';g.lineWidth=2;g.stroke()},[1,1]);
  const people=[],put=(R,t,y,l)=>people.push({x:O.x+Math.sin(t)*R,y,z:O.z-Math.cos(t)*R,a:-t,l});
  for(let k=0;k<14;k++){const R=9+k*.98,y=-.95+k*.42+k*k*.007,a=.84,n=Math.floor(2*a*R/.6),m=house({map:backs},1-.03*k,n);ring(R-.42,y-.75,y+.78,a+.02,m,40);
    for(let i=0;i<n;i++)if(rnd()<.93)put(R+(rnd()-.5)*.05,-a+(i+.5)*2*a/n,y+.42,1.15-.035*k)}
  ring(8.1,-1.7,-1.7,1.5,house({color:'#1a070b',side:T.DoubleSide}),40,1,24);

  /* murs, balcons en fer à cheval, dorures */
  const damask=paint(256,512,(g,w,h)=>{g.fillStyle='#4a0f1a';g.fillRect(0,0,w,h);g.fillStyle='#5f1624';for(let j=0;j<4;j++)for(let i=0;i<2;i++){const x=(i+.5+(j%2)*.5)*w/2%w,y=(j+.5)*h/4;for(const d of [-w,0,w]){g.beginPath();g.ellipse(x+d,y,26,46,0,0,TAU);g.fill();g.beginPath();g.ellipse(x+d,y-50,9,18,0,0,TAU);g.fill()}}const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#000a');r.addColorStop(.4,'#0000');r.addColorStop(1,'#0008');g.fillStyle=r;g.fillRect(0,0,w,h)});
  for(const [y0,y1] of [[-1.7,3],[3,6.9],[6.9,9.9],[9.9,12.9],[12.9,16.6]]){const m=house({map:damask},.8,34);ring(24.6,y0,y1,1.62,m,64)}
  const gold=paint(512,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#f1d79a');r.addColorStop(.12,'#8a5c22');r.addColorStop(.2,'#efe0bd');r.addColorStop(.75,'#cdb486');r.addColorStop(.86,'#f0cf83');r.addColorStop(1,'#5c3a14');g.fillStyle=r;g.fillRect(0,0,w,h);g.strokeStyle='#a8742c';g.lineWidth=5;for(let i=0;i<4;i++){const x=(i+.5)*w/4;g.strokeRect(x-52,h*.27,104,h*.44);g.beginPath();g.arc(x,h*.49,24,0,TAU);g.stroke();g.lineWidth=3;for(const s of [-1,1]){g.beginPath();g.moveTo(x+s*24,h*.49);g.bezierCurveTo(x+s*50,h*.3,x+s*20,h*.33,x+s*40,h*.6);g.stroke()}g.lineWidth=5}});
  for(const [j,y] of [6.9,9.9,12.9].entries()){const R=22.1-j*.3,a=1.5,mk=(k,rep)=>house({map:gold},k,rep);
    ring(R-.12,y-.05,y+.5,a,mk(.62-j*.08,15),72,1,R-.2);ring(R-.2,y+.5,y+.95,a,house({color:'#7d5526',side:T.DoubleSide},.7),72,1,R);ring(R-.12,y-.05,y-.05,a,house({color:'#2a1410',side:T.DoubleSide}),72,1,24.6);ring(R-.25,y+.95,y+1.0,a,house({color:'#8f1a2c',side:T.DoubleSide}),72,1,R+.1);
    for(const [q,dy] of [[.55,.1],[1.45,.55]]){const n=Math.floor(2*a*(R+q)/.72);for(let i=0;i<n;i++)if(rnd()<.86)put(R+q,-a+(i+.5)*2*a/n,y+dy+.55,.85-j*.12-q*.08)}
    for(let i=0;i<=22;i++){const t=-a+2*a*i/22;for(const s of [-.014,.014])lamps.push([O.x+Math.sin(t+s)*(R-.42),y+.42,O.z-Math.cos(t+s)*(R-.42),.085])}}
  /* plafond peint et lustre */
  const dome=paint(1024,1024,(g,w)=>{const c=w/2;g.fillStyle='#1b0a10';g.fillRect(0,0,w,w);const r=g.createRadialGradient(c,c,20,c,c,c);r.addColorStop(0,'#c98f4a');r.addColorStop(.22,'#6b3a24');r.addColorStop(.6,'#3a1620');r.addColorStop(1,'#14060a');g.fillStyle=r;g.beginPath();g.arc(c,c,c,0,TAU);g.fill();g.strokeStyle='#c99a50';for(const [q,l] of [[.98,8],[.8,3],[.5,7],[.46,2],[.2,5]]){g.lineWidth=l;g.beginPath();g.arc(c,c,c*q,0,TAU);g.stroke()}g.lineWidth=3;for(let i=0;i<24;i++){const a=i/24*TAU;g.beginPath();g.moveTo(c+Math.cos(a)*c*.5,c+Math.sin(a)*c*.5);g.lineTo(c+Math.cos(a)*c*.98,c+Math.sin(a)*c*.98);g.stroke();g.beginPath();g.ellipse(c+Math.cos(a+.13)*c*.66,c+Math.sin(a+.13)*c*.66,c*.09,c*.05,a+.13,0,TAU);g.stroke()}});
  add(new T.CircleGeometry(25,64),house({map:dome},.7),O.x,16.6,O.z-3,null,Math.PI/2);
  for(const [R,n,y] of [[2.1,34,11.6],[1.55,24,12.2],[.95,14,12.8],[.4,6,11.2]])for(let i=0;i<n;i++){const a=i/n*TAU;lamps.push([CX+Math.cos(a)*R,y+(i%2)*.09,-11+Math.sin(a)*R,.075])}
  add(new T.CylinderGeometry(.04,.04,4,8),B({color:'#6b4a20'}),CX,14.6,-11);for(const [R,y] of [[2.1,11.5],[1.55,12.1],[.95,12.7]])add(new T.TorusGeometry(R,.045,8,48),house({color:'#c08a3c'}),CX,y,-11,null,Math.PI/2);

  /* cadre de scène, draperies */
  const folds=(w,h,n,depth,m,tw=0)=>{const g=new T.PlaneGeometry(w,h,n*8,6),p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5,v=p.getY(i)/h+.5,f=Math.sin(u*n*TAU+Math.sin(u*9)*.9+(v-.5)*tw),l=(.28+.72*((f+1)/2)**1.4)*(.35+.65*(1-v)**1.5+.12*v);p.setZ(i,f*depth);c[i*3]=c[i*3+1]=c[i*3+2]=l}g.setAttribute('color',new T.BufferAttribute(c,3));return new T.Mesh(g,m)};
  const velvet=B({color:'#a3142a',vertexColors:true,side:T.DoubleSide}),wing=B({color:'#5a0c1a',vertexColors:true,side:T.DoubleSide});
  const put3=(o,x,y,z,ry)=>{o.position.set(x,y,z);o.rotation.y=ry;root.add(o)};
  put3(folds(17,8.4,26,.16,velvet,.5),CX,4.2,6.3,Math.PI);for(const s of [-1,1])put3(folds(10.4,8.4,15,.15,wing,.4),CX+s*8.1,4.2,1.2,-s*Math.PI/2);
  for(const s of [-1,1]){put3(folds(1.9,8.6,5,.12,velvet,.6),CX+s*7.5,4.3,-4.1,0);add(new T.BoxGeometry(.75,9.6,.6),house({map:gold},.6,.25),CX+s*8.75,4.4,-4.35)}
  const val=new T.Shape();val.moveTo(-8.6,0);val.lineTo(8.6,0);val.lineTo(8.6,-1.1);for(let i=5;i>=0;i--){const x1=-8.6+i*17.2/6,x0=x1+17.2/6;val.quadraticCurveTo((x0+x1)/2,-2.5,x1,-1.1)}
  const vt=paint(512,128,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#2c0610');r.addColorStop(.75,'#8a1226');r.addColorStop(1,'#c99a50');g.fillStyle=r;g.fillRect(0,0,w,h);g.globalAlpha=.3;g.fillStyle='#14020a';for(let i=0;i<24;i++)g.fillRect(i*w/24,0,w/60,h);g.globalAlpha=1}),vg=new T.ShapeGeometry(val,10),vu=vg.attributes.uv,vp=vg.attributes.position;for(let i=0;i<vu.count;i++)vu.setXY(i,(vp.getX(i)+8.6)/17.2,1+vp.getY(i)/1.85);
  add(vg,B({map:vt,side:T.DoubleSide}),CX,8.6,-4.25);add(new T.PlaneGeometry(19,1.6),house({map:gold},.6,4),CX,9.4,-4.3);add(new T.PlaneGeometry(17.2,11),B({color:'#070304',side:T.DoubleSide}),CX,8.5,1).rotation.x=Math.PI/2;

  for(const k of [backs,damask,gold])k.wrapS=T.RepeatWrapping;for(const [m,g] of batch)root.add(new T.Mesh(T.mergeGeometries(g),m));

  /* lampes : petites sphères et halos */
  const M=new T.Matrix4(),Q=new T.Quaternion(),S=V(1,1,1),bulbs=new T.InstancedMesh(new T.SphereGeometry(1,8,6),B({color:'#ffe2ad'}),lamps.length);lamps.forEach((l,i)=>bulbs.setMatrixAt(i,M.compose(V(l[0],l[1],l[2]),Q,S.setScalar(l[3]))));bulbs.frustumCulled=false;root.add(bulbs);
  const glowT=paint(128,128,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.42)');r.addColorStop(.5,'rgba(255,255,255,.09)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
  const lp=new T.BufferGeometry();lp.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(l=>l.slice(0,3)),3));const halo=new T.PointsMaterial({map:glowT,color:'#ffb765',size:.95,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55});const hp=new T.Points(lp,halo);hp.frustumCulled=false;hp.renderOrder=1;root.add(hp);

  /* public : une image par personne, quatre poses, animées dans la carte graphique */
  const tex=await new T.TextureLoader().loadAsync('./salle/public.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const U={uM:{value:tex},uT:{value:0},uClap:{value:0},uWave:{value:0},uBeat:{value:0},uL:{value:new T.Color(1,1,1)},uG:{value:glowT}},quad=new T.PlaneGeometry(1,1),nP=people.length;
  const at=()=>{const g=new T.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv);g.instanceCount=nP;return g},pos=new Float32Array(nP*4),inf=new Float32Array(nP*4);
  people.forEach((p,i)=>{pos.set([p.x,p.y+.5,p.z,p.a],i*4);inf.set([Math.floor(rnd()*16),rnd(),p.l,rnd()],i*4)});
  const VS=`attribute vec4 aP;attribute vec4 aI;varying vec2 vU;varying float vL;varying float vK;uniform float uT,uClap,uWave,uBeat;
    void main(){float on=step(aI.y,uClap*1.02-.01),w=(1.-on)*step(aI.w,uWave*.34);float f=on>.5?(fract(uT*(3.3+aI.w*1.3)+aI.y*7.)<.45?2.:1.):w>.5?3.:0.;
    float s=sin(uT*1.25+aI.y*.9)*(.02+.10*w)+sin(uT*.6+aI.y*40.)*.012;vec2 q=position.xy*.98;float h=q.y+.5;q.x+=s*h;q.y+=on*abs(sin(uT*9.+aI.y*20.))*.012+uBeat*.008*(1.-on);
    vec2 pt=q;
    #ifdef PHONE
      pt=vec2(-.27+s*.9,.42)+position.xy*(w>.5?.5+.06*sin(uT*3.+aI.y*30.):0.);vU=uv;
    #else
      float c=aI.x*4.+f;vec2 ce=vec2(mod(c,8.),7.-floor(c/8.));vU=(ce+vec2(.004)+uv*.992)/8.;
    #endif
    float a=aP.w;vec3 p=aP.xyz+vec3(cos(a)*pt.x,pt.y,-sin(a)*pt.x);vL=aI.z;vK=.75+.5*fract(aI.w*9.);
    #ifdef PHONE
      p+=vec3(sin(a),0.,cos(a))*.1;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
  const crowd=new T.ShaderMaterial({uniforms:U,vertexShader:VS,side:T.DoubleSide,fragmentShader:`uniform sampler2D uM;uniform vec3 uL;varying vec2 vU;varying float vL;varying float vK;void main(){vec4 t=texture2D(uM,vU);if(t.a<.5)discard;gl_FragColor=vec4(t.rgb*uL*vL*vK,1.);
    #include <colorspace_fragment>
    }`});
  const phone=new T.ShaderMaterial({uniforms:U,vertexShader:VS,defines:{PHONE:1},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fragmentShader:`uniform sampler2D uG;varying vec2 vU;void main(){float a=texture2D(uG,vU).a;gl_FragColor=vec4(vec3(.86,.93,1.),a);}`});
  for(const [m,o] of [[crowd,0],[phone,1]]){const g=at();g.setAttribute('aP',new T.InstancedBufferAttribute(pos,4));g.setAttribute('aI',new T.InstancedBufferAttribute(inf,4));const c=new T.Mesh(g,m);c.frustumCulled=false;c.renderOrder=o;root.add(c)}

  /* projecteurs : corps, faisceaux et taches au sol */
  const metal=B({color:'#17171b'}),beamT=paint(64,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(.25,'rgba(255,255,255,.34)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
  for(const z of [-3.2,3.9])for(const dy of [0,.3]){const t=add(new T.CylinderGeometry(.03,.03,16,6),metal,CX,6.6+dy,z);t.rotation.z=Math.PI/2}
  const spots=[],cone=new T.ConeGeometry(1,1,22,1,true);cone.translate(0,-.5,0);const pool=new T.PlaneGeometry(1,1);
  /* un faisceau vu de biais s'efface sur les bords */
  const beamM=new T.ShaderMaterial({uniforms:{m:{value:beamT}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`attribute vec3 aC;varying vec2 vU;varying vec3 vN,vP,vC;void main(){vU=uv;vC=aC;mat3 im=mat3(instanceMatrix);vec3 n=normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalMatrix*(im*n);vP=-p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform sampler2D m;varying vec2 vU;varying vec3 vN,vP,vC;void main(){float e=pow(abs(dot(normalize(vN),normalize(vP))),1.8);gl_FragColor=vec4(vC,texture2D(m,vU).a*e);}`});
  const spot=(from,to,r,kind)=>{const q={from,to,r,kind,cur:to.clone(),k:0,c:new T.Color('#fff')};spots.push(q);return q};
  for(let i=0;i<6;i++)spot(V(CX-6+i*2.4,6.4,3.9),V(CX-6+i*2.4,0,-1),.75,'back');for(const x of [-4.5,-1.5,1.5,4.5])spot(V(CX+x,6.4,-3.2),V(CX+x*.55,0,1.2),.8,'front');
  for(let i=0;i<6;i++)spot(V(CX-6.5+i*2.6,6.7,-4.7),V(CX-9+i*3.6,3,-17),1.5,'salle');
  const me=spot(V(CX-3.5,9.4,-18),V(CX,0,.5),1.15,'me');
  const nS=spots.length,inst=(g,m,o)=>{const x=new T.InstancedMesh(g,m,nS);x.frustumCulled=false;x.renderOrder=o;root.add(x);return x},bC=new T.InstancedBufferAttribute(new Float32Array(nS*3),3);cone.setAttribute('aC',bC);
  const beams=inst(cone,beamM,1),pools=inst(pool,B({map:glowT,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),1),cans=inst(new T.CylinderGeometry(.11,.15,.34,14),metal,0);for(let i=0;i<nS;i++)pools.setColorAt(i,new T.Color(0,0,0));
  const eyeG=new T.BufferGeometry(),eP=new T.BufferAttribute(new Float32Array(nS*3),3),eC=new T.BufferAttribute(new Float32Array(nS*3),3);eyeG.setAttribute('position',eP);eyeG.setAttribute('color',eC);const eyes=new T.Points(eyeG,new T.PointsMaterial({map:glowT,size:1.5,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));eyes.frustumCulled=false;eyes.renderOrder=1;root.add(eyes);const flat=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2),bq=new T.Quaternion(),tc=new T.Color();
  /* poussière dans la lumière */
  const dn=170,dp=new Float32Array(dn*3);for(let i=0;i<dn;i++)dp.set([CX+(rnd()-.5)*11,rnd()*5+.3,(rnd()-.5)*8],i*3);const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));const dust=new T.Points(dg,new T.PointsMaterial({map:glowT,color:'#ffdcb0',size:.028,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.4}));dust.renderOrder=1;dust.frustumCulled=false;root.add(dust);

  /* lumières colorées reçues par les musiciens */
  const rimA=new T.DirectionalLight('#ff7a4a',1.6),rimB=new T.DirectionalLight('#5a7dff',1.4);rimA.position.set(-3,2.5,3);rimB.position.set(3,2.5,3);root.add(rimA,rimB);
  const PAL={calme:['#ffb46b','#5f7dff'],couplet:['#ff9a52','#4f63ff'],refrain:['#ff3d6e','#ffb23d'],fin:['#ffd08a','#ff7a4a']},cA=new T.Color(),cB=new T.Color(),wA=new T.Color('#ffb46b'),wB=new T.Color('#5f7dff');
  let evR=null,kick=[],hs=1,pw=.5,cl=0,wv=0,Y=V(0,-1,0),d=V(0,0,0);
  return{root,
    /* m : musique ; s : { sec, over, clap } */
    update(dt,t,m,s){
      const k=r=>1-Math.exp(-dt*r),big=/refrain|chorus|milieu|pont|bridge|solo|final/i.test(s.sec),calm=/intro|outro|fin|end|interlude/i.test(s.sec),on=m.playing;
      if(m.ev!==evR){evR=m.ev;kick=(m.ev||[]).filter(e=>e.drum&&(e.n===35||e.n===36)).map(e=>e.t)}
      let l=0,h=kick.length;while(l<h){const q=l+h>>1;kick[q]<=m.pos?l=q+1:h=q}const since=l?(m.pos-kick[l-1])*60/m.bpm:9,pulse=on&&!m.held?Math.exp(-Math.max(0,since)*5):0;
      hs+=((s.over?1.05:on?.3:.78)-hs)*k(1.1);pw+=((s.over?1:m.held?.32:on?big?1:calm?.5:.72:.42)-pw)*k(m.held?3:2);cl+=((s.over||s.clap?1:0)-cl)*k(s.over||s.clap?3:1.2);wv+=((on&&big&&m.bpm<175?1:0)-wv)*k(.7);
      for(const q of tint)q.color.copy(q.userData.c).multiplyScalar(q.userData.k*hs);
      U.uT.value=t;U.uClap.value=cl;U.uWave.value=wv;U.uBeat.value=pulse;const p=s.over?PAL.fin:!on||calm?PAL.calme:big?PAL.refrain:PAL.couplet;wA.lerp(cA.set(p[0]),k(1.6));wB.lerp(cB.set(p[1]),k(1.6));
      U.uL.value.setRGB(.95,.86,.78).multiplyScalar(.62*hs+.2).add(cA.copy(wA).multiplyScalar(.22*pw*(1+pulse*.6)));
      velvet.color.set('#a3142a').lerp(wA,.18).multiplyScalar(.42+.4*pw+.1*pulse);wing.color.set('#5a0c1a').lerp(wB,.15).multiplyScalar(.45+.4*pw);
      rimA.color.copy(wA);rimB.color.copy(wB);rimA.intensity=1.1+2.1*pw+pulse*.7;rimB.intensity=.9+1.8*pw+pulse*.5;halo.opacity=.3+.35*hs;bulbs.material.color.set('#ffe2ad').multiplyScalar(.45+.55*hs);
      const b=on?m.pos:t*.35;spots.forEach((q,i)=>{let a=q.to,kk=pw;if(q.kind==='back'){const sp=big?1:.35,ph=b*Math.PI/(big?4:8)+i*1.05;d.set(q.to.x+Math.sin(ph)*2.6*sp,0,q.to.z+Math.cos(ph*.7+i)*1.7*sp-(big?2.6*Math.max(0,Math.sin(ph*.5)):0));a=d;kk*=.75+.6*pulse;q.c.copy(i%2?wB:wA)}else if(q.kind==='salle'){const ph=b*Math.PI/8;d.set(q.to.x+Math.sin(ph+i*.6)*(big?6:2.5),q.to.y+Math.sin(ph*1.5+i)*(big?4:1.2)+(big?1.5:0),q.to.z);a=d;kk*=(big||s.over?.95:on?.38:.16)*(.8+.5*pulse);q.c.copy(i%2?wA:wB)}else if(q.kind==='front'){kk*=.55;q.c.copy(i%2?wA:wB).lerp(cA.set('#fff1dc'),.35)}else{kk=m.held?1.25:on?.9:.7;q.c.set('#fff0d6')}
        q.cur.lerp(a,k(2.5));q.k+=(kk-q.k)*k(q.kind==='back'?14:4);const dir=q.cur.clone().sub(q.from),L=dir.length();dir.normalize();bq.setFromUnitVectors(Y,dir);
        beams.setMatrixAt(i,M.compose(q.from,bq,S.set(q.r,L,q.r)));cans.setMatrixAt(i,M.compose(q.from,bq,S.set(1,1,1)));tc.copy(q.c).multiplyScalar(q.k*(q.kind==='me'?.07:q.kind==='salle'?.42:.36)).toArray(bC.array,i*3);
        pools.setMatrixAt(i,M.compose(d.set(q.cur.x,.006,q.cur.z),flat,S.setScalar(q.kind==='salle'?0.0001:q.r*3.4)));pools.setColorAt(i,tc.copy(q.c).multiplyScalar(q.k*.42));d.copy(q.from).addScaledVector(dir,.2).toArray(eP.array,i*3);tc.copy(q.c).multiplyScalar(q.k*.8).toArray(eC.array,i*3)});
      for(const x of [beams,cans,pools])x.instanceMatrix.needsUpdate=true;bC.needsUpdate=pools.instanceColor.needsUpdate=eP.needsUpdate=eC.needsUpdate=true;
      for(let i=0;i<dn;i++){dp[i*3]+=Math.sin(t*.2+i)*dt*.03;dp[i*3+1]+=dt*.018;if(dp[i*3+1]>5.4)dp[i*3+1]=.2}dg.attributes.position.needsUpdate=true}}
}
