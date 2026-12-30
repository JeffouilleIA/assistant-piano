/* Réalité augmentée : les couleurs se posent sur les vraies touches du piano.
   Repère du clavier : origine au centre du La le plus grave, x vers les aigus, y vers le haut, z vers le pianiste. */
import * as T from './vendor/three.min.mjs';
const W=.0235,FRONT=.03,mod=n=>((n%12)+12)%12,isB=n=>[1,3,6,8,10].includes(mod(n));
const WI={};{let i=0;for(let n=21;n<=108;n++)if(!isB(n))WI[n]=i++}
const OFF={1:-.0035,3:.0035,6:-.0045,8:0,10:.0045},keyX=n=>isB(n)?WI[n-1]*W+W/2+OFF[mod(n)]:WI[n]*W;
const COL={chord:'#ff5a30',opt:'#ffc3ad',gam:'#8df0a0',m0:'#0b2fd0',m1:'#2f74f2',m2:'#6fb0ff',m3:'#b3e2ff',held:'#a02be0'};
const mem=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch{return null}};

export async function enter(api){
  api.ctx();
  const ses=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','anchors']});
  const rd=new T.WebGLRenderer({antialias:true,alpha:true});rd.xr.enabled=true;rd.xr.setReferenceSpaceType('local-floor');rd.setClearColor(0,0);
  await rd.xr.setSession(ses);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(),kb=new T.Group(),nud=new T.Group();sc.add(kb);kb.add(nud);kb.visible=false;kb.matrixAutoUpdate=false;

  /* plaques colorées sur les touches et étiquettes au fond du clavier */
  const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return new T.ShapeGeometry(s,4)};
  const gW=rr(.0205,.046,.003),gB=rr(.0092,.058,.002),mats={};for(const c in COL)mats[c]=new T.MeshBasicMaterial({color:COL[c],transparent:true,opacity:c==='gam'?.5:c==='opt'?.65:.88,depthWrite:false});
  const plates={};for(let n=21;n<=108;n++){const b=isB(n),m=new T.Mesh(b?gB:gW,mats.gam);m.rotation.x=-Math.PI/2;m.position.set(keyX(n),b?.0135:.0015,b?FRONT-.052-.031:FRONT-.026);m.visible=false;m.renderOrder=2;nud.add(m);plates[n]=m}
  const tags=new Map(),gT=new T.PlaneGeometry(.026,.03);
  const tagMat=(txt,c)=>{const k=txt+c;if(tags.has(k))return tags.get(k);const e=document.createElement('canvas');e.width=104;e.height=120;const g=e.getContext('2d');g.fillStyle=COL[c];g.beginPath();g.roundRect(2,2,100,96,16);g.fill();g.beginPath();g.moveTo(38,96);g.lineTo(66,96);g.lineTo(52,118);g.fill();
    g.fillStyle=['m0','m1','held'].includes(c)?'#fff':'#14060a';g.textAlign='center';g.textBaseline='middle';const x2=txt.includes('×2'),s=txt.replace(' ×2','');g.font='700 '+(s.length>3?38:46)+'px system-ui,sans-serif';g.fillText(s,52,x2?38:52);if(x2){g.font='700 26px system-ui';g.fillText('×2',52,76)}
    const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});tags.set(k,m);return m};
  const pool=[];for(let i=0;i<10;i++){const m=new T.Mesh(gT,mats.gam);m.visible=false;m.renderOrder=3;m.rotation.x=-.25;nud.add(m);pool.push(m)}

  /* les mains cachent les couleurs, comme de vraies mains */
  const HOLE=new T.MeshBasicMaterial({color:0,opacity:0,transparent:true,blending:T.NoBlending});
  const occ=new T.InstancedMesh(new T.SphereGeometry(1,10,8),HOLE,170);occ.frustumCulled=false;occ.renderOrder=0;occ.count=0;sc.add(occ);

  /* les musiciens, posés au sol autour du piano ; le meuble du piano les cache s'ils passent derrière */
  rd.xr.setFoveation?.(.6);const CX=25.5*W,stage=new T.Group(),fur=new T.Mesh(new T.BoxGeometry(1.52,1,.46),HOLE),key=new T.Mesh(new T.BoxGeometry(1.52,.16,.24),HOLE);stage.matrixAutoUpdate=false;stage.visible=false;sc.add(stage);fur.renderOrder=-3;occ.renderOrder=-2;stage.add(fur);key.renderOrder=-3;key.position.set(CX,-.083,FRONT-.07);nud.add(key);
  const furSet=()=>{const h=svm.h||1.31;fur.scale.y=h;fur.position.set(CX,h/2,FRONT-.17-.23)};
  const SPOT={Guitare:[CX-1.45,-.25],Basse:[CX-1.95,.75],Cordes:[CX+1.35,-.15],Batterie:[CX+2.2,1]},svm=mem('ap-mus')||{},spot=k=>svm.pos?.[k]||SPOT[k];let hall=null,hallMsg='',hallOn=!!svm.hall,hallT=0,clapT=0,far=false;
  /* salle de concert */
  const hallLoad=async()=>{if(hall||hallMsg==='La salle arrive…')return;hallMsg='La salle arrive…';try{const {loadHall}=await import('./salle.js');hall=await loadHall(CX);hall.root.visible=false;stage.add(hall.root);hallMsg=''}catch(e){console.warn(e);hallMsg="La salle n'a pas pu être chargée. Vérifie le Wi-Fi."}};
  const lights=on=>{if(!crew)return;sc.environmentIntensity=on?.22:.55;crew.hemi.intensity=on?.3:.9;crew.sun.intensity=on?1.3:1.35;on?crew.sun.position.set(CX,3,-3):crew.sun.position.set(1.2,3,2.2)};
  let crewOn=svm.show!==false,crew=null,crewMsg='',edit=false,drag=null;
  furSet();
  const place=()=>{if(!crew)return;const m={};stage.updateMatrixWorld(true);for(const k in SPOT){const [x,z]=spot(k),o=crew.F[k].g;o.position.set(x,0,z);o.rotation.y=Math.atan2(CX-x,.55-z);const p=new T.Vector3(x,1.1,z).applyMatrix4(stage.matrix);m[k]=[p.x,p.y,p.z]}if(crewOn&&step==='go')api.space(m)};
  const crewLoad=async()=>{if(crew||crewMsg==='Les musiciens arrivent…')return;crewMsg='Les musiciens arrivent…';try{const {loadBand}=await import('./musiciens.js');crew=await loadBand(rd);sc.environment=crew.env;stage.add(crew.root);lights(!!hall?.root.visible);crewMsg='';place()}catch(e){console.warn(e);crewMsg="Les musiciens n'ont pas pu être chargés. Vérifie le Wi-Fi."}};
  const crewSave=()=>{svm.show=crewOn;svm.hall=hallOn;mem('ap-mus',svm);if(crewOn){crewLoad();place()}else api.space(null)};

  /* tableau */
  const PW=1240,PH=620,cv=document.createElement('canvas');cv.width=PW;cv.height=PH;const g=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const pan=new T.Mesh(new T.PlaneGeometry(.66,.33),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));pan.renderOrder=4;sc.add(pan);
  const dot=new T.Mesh(new T.CircleGeometry(.006,20),new T.MeshBasicMaterial({color:'#ffffff',depthTest:false,transparent:true}));dot.renderOrder=6;dot.visible=false;sc.add(dot);
  let regs=[],hot=null,step='a',pts=[],fine=false,sig='',msg='',placed=false;
  const btn=(x,y,w,h,t,f,main)=>{const id=t+x;regs.push({x,y,w,h,f,id});g.fillStyle=main?'#fbf1e4':hot===id?'#8a3a4c':'#5a1a2a';g.beginPath();g.roundRect(x,y,w,h,18);g.fill();g.fillStyle=main?'#2a0810':'#fbf1e4';g.font='600 32px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+w/2,y+h/2+1,w-16)};
  const text=(t,x,y,s,c='#fbf1e4',al='left',w=600,f='system-ui,sans-serif',mw)=>{g.fillStyle=c;g.font=w+' '+s+'px '+f;g.textAlign=al;g.textBaseline='alphabetic';g.fillText(t,x,y,mw)};
  function draw(){
    const v=api.view();regs=[];g.clearRect(0,0,PW,PH);g.fillStyle='#2a0810ee';g.beginPath();g.roundRect(0,0,PW,PH,36);g.fill();
    if(step!=='go'){
      text('Caler les couleurs sur ton clavier',PW/2,84,46,'#fbf1e4','center');
      const A=step==='a',end=A?'la touche blanche tout à gauche':'la touche blanche tout à droite';
      text(A?'1 sur 2':'2 sur 2',PW/2,150,34,'#e2bfb9','center',600);
      text(v.keys?'Joue '+end:'Pose l\'index droit sur '+end,PW/2,240,44,'#fbf1e4','center');
      text(v.keys?'avec un seul index, au bord de la touche.':'puis pince les doigts de la main gauche.',PW/2,300,36,'#e2bfb9','center',400);
      if(!v.keys)text('Avec une manette : pose sa pointe sur la touche, puis gâchette.',PW/2,356,32,'#e2bfb9','center',400);
      if(msg)text(msg,PW/2,430,34,'#ffc2ae','center',600);
      if(!A)btn(330,500,270,84,'Recommencer',()=>{step='a';pts=[];msg=''});btn(A?485:640,500,270,84,'Quitter',()=>ses.end());
    }else if(edit){
      text('La scène',PW/2,78,44,'#fbf1e4','center');text(hallMsg||crewMsg||(crewOn?'Pour déplacer un musicien : vise-le, pince, garde les doigts serrés et bouge la main.':'Les musiciens sont cachés. Le son du groupe continue.'),PW/2,134,30,'#e2bfb9','center',400,undefined,1140);
      btn(60,176,1120,96,hallOn?'Revenir dans ma pièce':'Aller dans la salle de concert',()=>{hallOn=!hallOn;if(hallOn)hallLoad();crewSave()},1);
      btn(60,292,550,88,crewOn?'Cacher les musiciens':'Montrer les musiciens',()=>{crewOn=!crewOn;crewSave()});btn(630,292,550,88,'Musiciens à leur place',()=>{delete svm.pos;crewSave()});
      text('Découpe du piano : '+Math.round((svm.h||1.31)*100)+' cm',60,452,30,'#e2bfb9','left',400);for(const [x,t,d] of [[630,'Plus bas',-.02],[910,'Plus haut',.02]])btn(x,400,270,84,t,()=>{svm.h=Math.max(.9,Math.min(1.6,(svm.h||1.31)+d));furSet();crewSave()});
      btn(345,508,550,88,'C\'est bon',()=>{edit=false;drag=null},1);
    }else if(fine){
      text('Ajuster le calage',PW/2,84,46,'#fbf1e4','center');text('Chaque appui déplace les couleurs de 2 millimètres.',PW/2,146,32,'#e2bfb9','center',400);
      const mv=(x,y,z)=>()=>{nud.position.x+=x;nud.position.y+=y;nud.position.z+=z;savePose()};
      [['Gauche',-.002,0,0],['Droite',.002,0,0],['Plus haut',0,.002,0],['Plus bas',0,-.002,0],['Vers moi',0,0,.002],['Vers le fond',0,0,-.002]].forEach(([t,x,y,z],i)=>btn(60+(i%3)*380,200+(i/3|0)*120,360,96,t,mv(x,y,z)));
      btn(60,490,550,96,'Refaire le calage',()=>{fine=false;step='a';pts=[];msg='';kb.visible=false});btn(630,490,550,96,'C\'est bon',()=>{fine=false},1);
    }else{
      btn(36,30,84,76,'‹',()=>api.song(-1));text(v.title,PW/2,84,44,'#fbf1e4','center',600,undefined,900);btn(PW-120,30,84,76,'›',()=>api.song(1));
      text(v.sec,PW/2,140,30,'#e2bfb9','center',400);
      text(v.now,60,320,v.now.length>7?96:150,'#fbf1e4','left',600,'Bodoni Moda,Georgia,serif',640);text(v.hint,64,392,34,'#ffc3ad','left',600,undefined,640);
      if(v.next.length){text('Ensuite',760,210,28,'#e2bfb9','left',400);v.next.forEach((n,i)=>text(n,760,268+i*(i?52:0)+(i?8:0),i?38:58,i?'#e2bfb9':'#fbf1e4','left',600,undefined,420))}
      if(v.cue){for(let i=0;i<4;i++){g.beginPath();g.arc(76+i*46,444,15,0,7);g.strokeStyle='#fbf1e4';g.lineWidth=4;g.stroke();const w=v.dots==='wait';if(w||v.dots===0||i>=v.dots){g.fillStyle=w?'#ff6a45':'#fbf1e4';g.fill()}}text(v.cue,272,456,34,'#fbf1e4','left',600)}
      else if(v.nomel)text('Pas de mélodie : ajoute le PDF de la voix sur le téléphone.',64,456,28,'#b3deff','left',400,undefined,780);
      if(v.part&&!v.mode)btn(870,416,334,72,v.part==='l'?'Main gauche seule':v.part==='r'?'Main droite seule':'Deux mains',()=>api.part());
      const on=v.mode;btn(36,506,300,84,on?'Arrêter':'Avec le groupe',on?()=>api.stop():()=>api.band(),1);let x=346;for(const [t,f,w] of [['Écouter',()=>api.demo(),180],['Début',()=>api.again(),134],['Scène',()=>{edit=true;if(crewOn)crewLoad()},206],['Calage',()=>{fine=true},156],['Quitter',()=>ses.end(),152]]){btn(x,506,w,84,t,f);x+=w+6}
      g.fillStyle='#ffffff22';g.fillRect(36,602,PW-72,6);g.fillStyle='#ff6a45';g.fillRect(36,602,(PW-72)*v.frac,6);
    }
    tex.needsUpdate=true}

  /* calage */
  const ref=()=>rd.xr.getReferenceSpace();let anchor=null,wantAnchor=false;
  function solve(){
    let [a,b]=pts;if(keyX(a.n)>keyX(b.n))[a,b]=[b,a];const dx=keyX(b.n)-keyX(a.n),d=b.p.clone().sub(a.p);d.y=0;const L=d.length();
    if(Math.abs(L-dx)>Math.max(.05,dx*.05)){msg='Mesure incohérente ('+Math.round(L*100)+' cm au lieu de '+Math.round(dx*100)+'). On recommence.';step='a';pts=[];return}
    const X=d.normalize(),Y=new T.Vector3(0,1,0),Z=new T.Vector3().crossVectors(X,Y),mid=a.p.clone().add(b.p).multiplyScalar(.5),o=mid.addScaledVector(X,-(keyX(a.n)+keyX(b.n))/2);
    kb.matrix.makeBasis(X,Y,Z).setPosition(o);kb.matrixWorldNeedsUpdate=true;nud.position.set(0,0,0);step='go';msg='';fine=true;anchor=null;wantAnchor=true;setPanel()}
  function savePose(){mem('ap-cale',{nud:nud.position.toArray(),uuid:anchor?.uuid||null})}
  function setPanel(){kb.visible=true;nud.add(pan);pan.position.set(25.5*W,.33,FRONT-.14);pan.rotation.set(-.18,0,0)}
  async function mkAnchor(fr){wantAnchor=false;if(!fr.createAnchor)return;const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();kb.matrix.decompose(p,q,s);
    try{const a=await fr.createAnchor(new XRRigidTransform({x:p.x,y:p.y,z:p.z},{x:q.x,y:q.y,z:q.z,w:q.w}),ref());const old=mem('ap-cale')?.uuid;let uuid=null;try{uuid=await a.requestPersistentHandle()}catch{}anchor={a,uuid};if(old&&old!==uuid)ses.deletePersistentAnchor?.(old).catch(()=>{});savePose()}catch{}}
  const sv=mem('ap-cale');if(sv?.uuid&&ses.restorePersistentAnchor)ses.restorePersistentAnchor(sv.uuid).then(a=>{if(step==='a'&&!pts.length){anchor={a,uuid:sv.uuid};nud.position.fromArray(sv.nud||[0,0,0]);step='go'}}).catch(()=>{});
  const capture=(p,n)=>{if(step==='a'){pts=[{p:p.clone(),n:n??21}];step='b';msg=''}else if(step==='b'){const m=n??108;if(Math.abs(keyX(m)-keyX(pts[0].n))<.4){msg='Joue une touche bien plus loin, tout à droite.';return}pts.push({p:p.clone(),n:m});solve()}};

  /* entrées : rayon et pincement, manettes, ou doigt posé sur le tableau */
  const ray=new T.Raycaster(),tip={left:null,right:null},poke={left:false,right:false},v3=new T.Vector3(),M=new T.Matrix4(),S=new T.Vector3(),Q0=new T.Quaternion();
  const uvReg=uv=>regs.find(r=>{const x=uv.x*PW,y=(1-uv.y)*PH;return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h});
  const press=r=>{if(!r)return;r.f();sig=''};
  const aim=(fr,src)=>{const p=src.targetRaySpace&&fr.getPose(src.targetRaySpace,ref());if(!p)return null;M.fromArray(p.transform.matrix);ray.ray.origin.setFromMatrixPosition(M);ray.ray.direction.set(0,0,-1).transformDirection(M);return ray.intersectObject(pan,false)[0]||null};
  const overKeys=h=>{if(!tip[h]||!kb.visible)return false;v3.copy(tip[h]).applyMatrix4(M.copy(kb.matrix).invert());return v3.y<.13&&v3.z>-.2&&v3.z<.25&&v3.x>-.1&&v3.x<1.35};
  /* attraper un musicien : le plus proche du rayon */
  const rayOf=(fr,src)=>{const p=src.targetRaySpace&&fr.getPose(src.targetRaySpace,ref());if(!p)return null;const m=new T.Matrix4().fromArray(p.transform.matrix);return{o:new T.Vector3().setFromMatrixPosition(m),d:new T.Vector3(0,0,-1).transformDirection(m)}};
  ses.addEventListener('selectstart',e=>{if(!edit||!crewOn||!crew)return;const r=rayOf(e.frame,e.inputSource);if(!r||aim(e.frame,e.inputSource))return;let b=null;const c=new T.Vector3();for(const k in crew.F){const g=crew.F[k].g;if(!g.visible)continue;g.getWorldPosition(c);for(let y=.2;y<1.8;y+=.2){c.y=y;const s=c.clone().sub(r.o).dot(r.d);if(s<.3)continue;const q=r.o.clone().addScaledVector(r.d,s).distanceTo(c);if(q<.5&&(!b||q<b.q))b={k,q,s,off:null,src:e.inputSource,o0:r.o.clone(),d0:r.d.clone()}}}
    if(b){crew.F[b.k].g.getWorldPosition(c);b.off=c.sub(r.o.clone().addScaledVector(r.d,b.s)).setY(0);drag=b}});
  ses.addEventListener('selectend',e=>{if(drag&&drag.src===e.inputSource){drag=null;crewSave()}});
  ses.addEventListener('select',e=>{if(e.inputSource.hand&&step==='go'&&overKeys(e.inputSource.handedness))return;const h=aim(e.frame,e.inputSource),r=h&&uvReg(h.uv);if(r)return press(r);
    if(step==='go'||api.view().keys&&e.inputSource.hand)return;
    if(e.inputSource.hand){if(e.inputSource.handedness==='left'&&tip.right)capture(tip.right)}else{const p=e.frame.getPose(e.inputSource.targetRaySpace,ref());if(p)capture(v3.copy(p.transform.position))}});
  let seen=api.lastNote(),r0=-1,tk=0,t0=0,placed2=false;
  rd.setAnimationLoop((t,fr)=>{
    if(!fr)return;const vp=fr.getViewerPose(ref());
    if(!placed&&vp){placed=true;M.fromArray(vp.transform.matrix);const p=new T.Vector3().setFromMatrixPosition(M),f=new T.Vector3(0,0,-1).transformDirection(M);f.y=0;f.normalize();if(step!=='go'){pan.position.copy(p).addScaledVector(f,.75);pan.position.y=p.y-.05;pan.lookAt(p.x,pan.position.y,p.z)}}
    if(step!=='go'&&pan.parent!==sc){pan.getWorldPosition(v3);pan.getWorldQuaternion(Q0);sc.add(pan);pan.position.copy(v3);pan.quaternion.copy(Q0)}
    /* mains */
    let c=0;tip.left=tip.right=null;
    for(const s of ses.inputSources){if(!s.hand)continue;let prev=null,pr=0,i=0;for(const j of s.hand.values()){const p=fr.getJointPose?.(j,ref());if(!p){prev=null;i++;continue}const q=p.transform.position,r=Math.max(.007,(p.radius||.008)*1.08);if(c<140){occ.setMatrixAt(c++,M.compose(v3.set(q.x,q.y,q.z),Q0.identity(),S.setScalar(r)));if(prev&&![5,10,15,20].includes(i)&&c<140)occ.setMatrixAt(c++,M.compose(v3.set((q.x+prev.x)/2,(q.y+prev.y)/2,(q.z+prev.z)/2),Q0,S.setScalar((r+pr)/2)))}prev=q;pr=r;i++}
      /* avant-bras : il prolonge le poignet, à l'opposé des doigts */
      const wr=fr.getJointPose?.(s.hand.get('wrist'),ref());if(wr){const q=wr.transform,z=new T.Vector3(0,0,1).applyQuaternion(new T.Quaternion().copy(q.orientation));for(let n=1;n<=13&&c<169;n++)occ.setMatrixAt(c++,M.compose(v3.copy(q.position).addScaledVector(z,n*.024),Q0.identity(),S.setScalar(.034+n*.0016)))}
      const it=fr.getJointPose?.(s.hand.get('index-finger-tip'),ref());if(it&&s.handedness!=='none')tip[s.handedness]=new T.Vector3().copy(it.transform.position)}
    occ.count=c;occ.instanceMatrix.needsUpdate=true;
    if(anchor&&step==='go'){const p=fr.getPose(anchor.a.anchorSpace,ref());if(p){kb.matrix.fromArray(p.transform.matrix);kb.matrixWorldNeedsUpdate=true;if(pan.parent!==nud||!kb.visible)setPanel()}}
    if(wantAnchor)mkAnchor(fr);
    /* musiciens */
    stage.visible=step==='go'&&kb.visible;if(stage.visible){stage.matrix.copy(kb.matrix);stage.matrix.elements[13]=0;stage.matrixWorldNeedsUpdate=true;if(crewOn&&!crew&&!crewMsg)crewLoad();
      /* la salle : elle s'efface si le pianiste s'éloigne du clavier, pour qu'il voie sa vraie pièce */
      if(hallOn&&!hall&&!hallMsg)hallLoad();if(hall){const hp=vp&&new T.Vector3().copy(vp.transform.position).applyMatrix4(stage.matrix.clone().invert()),q=hp?Math.hypot(hp.x-CX,hp.z-.55):0;far=q>(far?1:1.25);const vis=hallOn&&!far;if(vis!==hall.root.visible){hall.root.visible=vis;lights(vis);api.hall(vis);if(vis&&!hallT){hallT=1;clapT=t+3800;api.clap()}}
        if(vis){const v=api.view();hall.update(Math.min(.05,(t-t0)/1000),t/1000,api.music(),{sec:v.sec,over:v.over,clap:t<clapT})}}
      if(crew){if(!placed2||tk%90===0){place();placed2=true}const c=api.cast();crew.root.visible=crewOn;for(const k in c)crew.F[k].g.visible=crewOn&&c[k];
        if(drag){const r=rayOf(fr,drag.src);if(r){const s=Math.max(.6,Math.min(7,drag.s+r.o.clone().sub(drag.o0).dot(drag.d0)*5)),p=r.o.clone().addScaledVector(r.d,s).add(drag.off).setY(0).applyMatrix4(stage.matrix.clone().invert());(svm.pos??={})[drag.k]=[p.x,p.z];place()}}
        if(crewOn){const dt=Math.min(.05,(t-t0)/1000);let hd=null;if(vp){hd=new T.Vector3().copy(vp.transform.position);const L=api.ctx().listener,f=new T.Vector3(0,0,-1).transformDirection(new T.Matrix4().fromArray(vp.transform.matrix));if(L.positionX){L.positionX.value=hd.x;L.positionY.value=hd.y;L.positionZ.value=hd.z;L.forwardX.value=f.x;L.forwardY.value=f.y;L.forwardZ.value=f.z}hd.applyMatrix4(stage.matrix.clone().invert())}crew.update(dt,t/1000,api.music(),hd)}}}
    t0=t;
    /* calage : la note jouée donne la touche, l'index donne l'endroit */
    const ln=api.lastNote();if(ln&&ln!==seen){seen=ln;if(step!=='go'){const X=new T.Vector3(1,0,0);if(vp)X.transformDirection(new T.Matrix4().fromArray(vp.transform.matrix));const p=['right','left'].map(h=>tip[h]).filter(Boolean).sort((a,b)=>(a.dot(X)-b.dot(X))*(ln.n<64?1:-1))[0];if(p)capture(p,ln.n);else msg='Je ne vois pas ta main. Pose les manettes et regarde ta main.'}}
    /* doigt sur le tableau, curseur */
    dot.visible=false;hot=null;pan.updateWorldMatrix(true,false);const inv=M.copy(pan.matrixWorld).invert().clone();
    for(const h of ['left','right'])if(tip[h]){v3.copy(tip[h]).applyMatrix4(inv);const uv={x:v3.x/.66+.5,y:v3.y/.33+.5},r=uvReg(uv);if(Math.abs(v3.z)<.035&&r)hot=r.id;if(!poke[h]&&v3.z<.008&&v3.z>-.04&&r){poke[h]=true;press(r)}else if(v3.z>.03||v3.z<-.08)poke[h]=false}
    for(const s of ses.inputSources){if(s.hand&&step==='go'&&overKeys(s.handedness))continue;const h=aim(fr,s);if(h){const r=uvReg(h.uv);if(r){hot=r.id;dot.visible=true;dot.position.copy(h.point);dot.quaternion.copy(pan.getWorldQuaternion(new T.Quaternion()))}}}
    /* couleurs */
    if(api.rev()!==r0||step!=='go'&&tk%30===0||fine&&tk%30===0){r0=api.rev();const m=step==='go'?api.colors():new Map();let k=0;
      for(let n=21;n<=108;n++){const q=m.get(n),h=api.held(n),p=plates[n];p.visible=!!(q||h);if(p.visible)p.material=mats[h?'held':q.c];
        if(q&&q.c!=='gam'&&k<pool.length){const g2=pool[k++];g2.visible=true;g2.material=tagMat(api.name(n)+(q.x?' ×2':''),q.c);const first=q.c==='m0'||q.c==='chord';g2.scale.setScalar(first?1.2:q.c==='opt'?.85:.95);g2.position.set(keyX(n),isB(n)?.072:.036,FRONT-.15);g2.renderOrder=first?4:3}}
      for(;k<pool.length;k++)pool[k].visible=false}
    if(tk++%4===0){const v=JSON.stringify([api.view(),step,fine,msg,hot,edit,crewOn,crewMsg,hallOn,hallMsg,svm.h]);if(v!==sig){sig=v;draw()}}
    rd.render(sc,cam)});
  const dbg=globalThis.__xr={kb,nud,pan,plates,pool,regs:()=>regs,step:()=>step,press:t=>press(regs.find(r=>r.id.startsWith(t))),scene:sc,rd,capture,stage,crew:()=>crew,hall:()=>hall,cam};
  await new Promise(y=>ses.addEventListener('end',()=>{api.space(null);api.hall(false);rd.setAnimationLoop(null);rd.dispose();globalThis.__xr=null;y()},{once:true}));
}
