/* Lecture des partitions : Guitar Pro, MusicXML, MIDI et PDF de tablature (gravure MuseScore, celle d'Ultimate Guitar).
   Chaque lecteur rend un « pack » : { t, artist, bpm:[[temps,bpm]], sig, end, bars:[temps], secs:[[temps,nom]], chords:[[temps,durée,nom]], tracks:[{name,drum,prog,ev:[[temps,durée,note,force]]}], mel } — tout est en temps (noires). */
const mod=n=>((n%12)+12)%12, r3=x=>Math.round(x*1000)/1000;
const N=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];

export async function readScore(name,buf){
  const u=new Uint8Array(buf),ext=name.split('.').pop().toLowerCase(),base=name.replace(/\.[^.]+$/,'');
  if(u[0]===0x25&&u[1]===0x50&&u[2]===0x44&&u[3]===0x46)return readPdf(u,base);
  if(u[0]===0x4d&&u[1]===0x54&&u[2]===0x68&&u[3]===0x64)return finish(readMidi(u,base));
  if(/^(gp|gp3|gp4|gp5|gpx|gtp|musicxml|mxl|xml|cap|capx)$/.test(ext)||ext==='zip')return readTab(u,base);
  throw Error("Ce format n'est pas reconnu. Donne un fichier Guitar Pro, MusicXML, MIDI ou le PDF d'une tablature.");
}

/* ---------- accords déduits des notes ---------- */
const TPL=[['',[0,4,7],.06],['m',[0,3,7],.06],['7',[0,4,7,10],0],['m7',[0,3,7,10],0],['maj7',[0,4,7,11],0],['sus4',[0,5,7],-.03],['sus2',[0,2,7],-.03],['dim',[0,3,6],-.02],['m7b5',[0,3,6,10],-.03],['add9',[0,2,4,7],-.03]];
function guess(h,bass){
  const sum=h.reduce((a,b)=>a+b,0);if(sum<.4)return null;let best=null;
  /* quinte à vide : la tierce sera choisie d'après la tonalité du passage */
  {const on=h.map((x,i)=>[x/sum,i]).filter(x=>x[0]>.04);if(on.length===2){const [a,b]=on.map(x=>x[1]);if(mod(b-a)===7)return N[a]+'5';if(mod(a-b)===7)return N[b]+'5'}else if(on.length===1)return N[on[0][1]]+'5'}
  for(let r=0;r<12;r++)for(const [q,iv,b] of TPL){if(q.startsWith('sus')&&bass!=null&&bass!==r)continue;let inn=0,min=1;for(const i of iv){const x=h[mod(r+i)]/sum;inn+=x;min=Math.min(min,x)}
    const s=inn-(1-inn)*.6+b+(bass===r?.14:0)+(min<.015?-.22:0)+(h[r]/sum<.03?-.15:0);if(!best||s>best.s)best={s,r,q,iv}}
  return N[best.r]+best.q+(bass!=null&&bass!==best.r&&best.iv.some(i=>mod(best.r+i)===bass)?'/'+N[bass]:'');
}
const hist=(tracks,a,b,ant=0)=>{const h=Array(12).fill(0);let low=null,lt=1e9;
  /* ant : une attaque juste avant la fin du passage appartient déjà à l'accord suivant */
  for(const k of tracks)if(!k.drum)for(const [t,d,n] of k.ev){if(ant&&t>=b-ant-.01&&t<b&&t+d>b+.2)continue;const o=Math.min(t+d,b)-Math.max(t,a);if(o<=.02)continue;h[mod(n)]+=o;if(n<lt-.5&&(t<a+.6)){lt=n;low=n}}
  return {h,bass:low!=null&&low<60?mod(low):null}};
function infer(p){
  const out=[];for(let i=0;i<p.bars.length;i++){const a=p.bars[i],b=p.bars[i+1]??p.end,cut=b-a>=4?[[a,(a+b)/2],[(a+b)/2,b]]:[[a,b]];
    for(const [x,y] of cut){const {h,bass}=hist(p.tracks,x,y,.5),c=guess(h,bass)||out.at(-1)?.[2];if(!c)continue;const l=out.at(-1);
      if(l&&l[2]===c&&x-l[0]<4)l[1]=r3(y-l[0]);else out.push([r3(x),r3(y-x),c])}}
  /* quintes à vide : tierce de la gamme majeure la plus proche des notes alentour */
  const fin=[];for(const o of out){if(/^[A-G][#b]?5$/.test(o[2])){const r=N.indexOf(o[2].slice(0,-1)),h=hist(p.tracks,o[0]-32,o[0]+32).h;let bk=0,bs=-1;for(let k=0;k<12;k++){const s=[0,2,4,5,7,9,11].reduce((a,i)=>a+h[mod(k+i)],0)+h[k]*.2;if(s>bs+1e-6){bs=s;bk=k}}const sc=[0,2,4,5,7,9,11].map(i=>mod(i+bk));o[2]=N[r]+(sc.includes(mod(r+3))&&!sc.includes(mod(r+4))?(sc.includes(mod(r+7))?'m':''):'')}
    const l=fin.at(-1);if(l&&l[2]===o[2]&&l[1]+o[1]<=4.01)l[1]=r3(l[1]+o[1]);else fin.push(o)}
  return fin;
}

/* ---------- choix de la mélodie ---------- */
export function melodyTrack(tracks){
  let best=-1,bs=0;tracks.forEach((k,i)=>{if(k.drum||k.ev.length<8)return;const e=k.ev;let over=0;for(let j=1;j<e.length;j++)if(e[j][0]-e[j-1][0]<.02)over++;
    const mean=e.reduce((a,x)=>a+x[2],0)/e.length,mono=1-over/e.length;
    const s=(/vo[ci]|vox|chant|sing|m[eé]lod|lead v|lyric/i.test(k.name)?6:0)+(/lead|solo|flute|violin|sax/i.test(k.name)?.6:0)+mono*2+Math.min(1,(mean-45)/30)-(mean<52?3:0)-(mono<.7?2:0)+Math.min(.6,e.length/500);
    if(s>bs){bs=s;best=i}});
  return best;
}
/* une seule note à la fois : la plus haute */
export function mono(ev){const o=[];for(const e of [...ev].sort((a,b)=>a[0]-b[0]||b[2]-a[2])){const l=o.at(-1);if(l&&e[0]-l[0]<.06)continue;if(l&&l[0]+l[1]>e[0])l[1]=r3(e[0]-l[0]);o.push([...e])}return o}
function finish(p){
  p.tracks=p.tracks.filter(k=>k.ev.length);if(!p.tracks.length)throw Error('Aucune note trouvée dans ce fichier.');
  p.tracks.forEach(k=>k.ev.sort((a,b)=>a[0]-b[0]));
  p.mel=melodyTrack(p.tracks);if(!p.chords?.length){p.chords=infer(p);p.guessed=true}
  if(!p.chords.length)throw Error('Aucun accord trouvé dans ce fichier.');
  return p;
}

/* ---------- Guitar Pro et MusicXML ---------- */
export async function readTab(u,base){
  const A=await import('./vendor/alphatab.min.mjs');let s;
  try{s=A.importer.ScoreLoader.loadScoreFromBytes(u)}catch{throw Error("Ce fichier n'a pas pu être lu. S'il vient d'Ultimate Guitar, télécharge-le à nouveau.")}
  return fromScore(A,s,base);
}
export function fromScore(A,s,base){
  const f=new A.midi.MidiFile(),g=new A.midi.MidiFileGenerator(s,new A.Settings(),new A.midi.AlphaSynthMidiFileHandler(f));g.generate();
  const Q=960,mb=g.tickLookup.masterBars,bars=mb.map(b=>r3(b.start/Q)),end=r3(mb.at(-1).end/Q);
  const tracks=s.tracks.map(k=>({name:k.name||'Piste',drum:k.staves.some(x=>x.isPercussion)||k.playbackInfo.primaryChannel===9,prog:k.playbackInfo.program,ev:[]}));
  for(const e of f.events)if(e.noteKey!=null&&e.noteLength==null&&e.noteVelocity!=null&&tracks[e.track]){
    if(e.type===0x90&&e.noteVelocity>0)tracks[e.track].ev.push([r3((e.tick-(f.tickShift||0))/Q),null,e.noteKey,r3(e.noteVelocity/127)]);
    else for(let i=tracks[e.track].ev.length-1;i>=0;i--){const x=tracks[e.track].ev[i];if(x[2]===e.noteKey&&x[1]==null){x[1]=Math.max(.05,r3((e.tick-(f.tickShift||0))/Q-x[0]));break}}}
  tracks.forEach(k=>k.ev.forEach(x=>x[1]??=.5));
  const bpm=[];let cur=0;mb.forEach(b=>{for(const c of b.tempoChanges||[])if(c.tempo!==cur)bpm.push([r3(c.tick/Q),cur=c.tempo])});if(!bpm.length)bpm.push([0,s.tempo||100]);
  const secs=[];mb.forEach((b,i)=>{const x=b.masterBar.section;if(x)secs.push([bars[i],x.text||x.marker])});
  /* noms d'accords écrits, avec correction du capodastre s'il y en a un */
  let names=[];for(const k of s.tracks)for(const st of k.staves){const o=[];
    mb.forEach((b,i)=>{const bar=st.bars[b.masterBar.index];for(const v of bar?.voices||[])for(const z of v.beats)if(z.chord?.name)o.push([r3(bars[i]+z.playbackStart/Q),z.chord.name,st.capo||0])});
    if(o.length>names.length)names=o}
  names.sort((a,b)=>a[0]-b[0]);
  const p={t:s.title||base,artist:s.artist||'',bpm,sig:mb[0].masterBar.timeSignatureNumerator*4/mb[0].masterBar.timeSignatureDenominator,end,bars,secs,tracks};
  if(names.length>=Math.max(4,mb.length/3)){
    const root=x=>{const m=x.match(/^([A-G])([#b]?)/);return m?mod({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]==='#'?1:m[2]?-1:0)):null};
    let sh=0;if(names[0][2]){const sc=k=>names.slice(0,60).reduce((a,[t,n])=>{const r=root(n);return r==null?a:a+hist(tracks,t,t+2).h[mod(r+k)]},0);if(sc(names[0][2])>sc(0))sh=names[0][2]}
    const tr=n=>n.replace(/(^|\/)([A-G][#b]?)/g,(m,a,b)=>a+(sh?N[mod(root(b)+sh)]:b));
    const c=[];for(const [t,n] of names){const l=c.at(-1);if(l&&(l[2]===tr(n)&&t-l[0]<4||t-l[0]<.01))continue;c.push([t,0,tr(n)])}
    c.forEach((x,i)=>x[1]=r3((c[i+1]?.[0]??end)-x[0]));p.chords=c;
  }
  return finish(p);
}

/* ---------- MIDI ---------- */
export function readMidi(u,base){
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength),Q=v.getUint16(12);if(Q&0x8000)throw Error('Ce fichier MIDI utilise un minutage non musical.');
  let o=14;const tracks=[],bpm=[],sig=[],secs=[];let end=0,t0='';
  while(o+8<=u.length){const id=String.fromCharCode(...u.slice(o,o+4)),len=v.getUint32(o+4);o+=8;const stop=Math.min(u.length,o+len);
    if(id==='MTrk'){let t=0,st=0,nm='';const ch={},prog={},open={};
      const vl=()=>{let x=0,b;do{b=u[o++];x=x<<7|b&127}while(b&128&&o<stop);return x};
      while(o<stop){t+=vl();let b=u[o];if(b&128)o++;else b=st;
        if(b===0xff){const y=u[o++],l=vl(),d=u.slice(o,o+l);o+=l;const s=()=>new TextDecoder().decode(d);
          if(y===3){nm||=s();if(!tracks.length&&!t0)t0=s()}else if(y===0x51)bpm.push([r3(t/Q),Math.round(6e7/(d[0]<<16|d[1]<<8|d[2]))]);else if(y===0x58)sig.push([t/Q,d[0]*4/2**d[1]]);else if(y===6)secs.push([r3(t/Q),s()]);continue}
        if(b===0xf0||b===0xf7){const l=vl();o+=l;continue}
        st=b;const c=b&15,k=b&0xf0,x=u[o++],y=k===0xc0||k===0xd0?0:u[o++];
        if(k===0xc0)prog[c]=x;
        else if(k===0x90&&y){(open[c<<8|x]??=[]).push(t);(ch[c]??=[]).push([t/Q,null,x,r3(y/127)])}
        else if(k===0x80||k===0x90){const a=open[c<<8|x]?.shift();if(a!=null){const e=ch[c].find(e=>e[2]===x&&e[1]==null&&e[0]===a/Q);if(e)e[1]=r3(Math.max(.05,(t-a)/Q));end=Math.max(end,t/Q)}}}
      for(const c in ch)tracks.push({name:nm.trim()||'Piste '+(tracks.length+1),drum:+c===9,prog:prog[c]||0,ev:ch[c].map(e=>[r3(e[0]),e[1]??.5,e[2],e[3]])});}
    o=stop}
  const s=sig[0]?.[1]||4,bars=[];sig.push([Infinity,0]);let q=0,cur=s;for(let t=0;t<end-.01;t+=cur){while(sig[q+1]&&sig[q][0]<=t+.01&&sig[q][0]!==Infinity)cur=sig[q++][1]||cur;bars.push(r3(t))}
  return {t:base||t0,artist:'',bpm:bpm.length?bpm:[[0,120]],sig:s,end:r3((bars.at(-1)||0)+cur),bars,secs,tracks};
}

/* ---------- PDF de tablature ---------- */
export async function readPdf(u,base){
  const P=await import('./vendor/pdf.min.mjs');
  if(typeof window!=='undefined')P.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
  const doc=await P.getDocument({data:u,verbosity:0}).promise,pages=[];
  for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),ol=await p.getOperatorList(),H=[],V=[],B=[],C=[],G=[],O=P.OPS;let lw=0,fs=1,L=[1,0,0,1,0,0],M=L,cs=0,ws=0,hs=1,ld=0;
    const mv=(x,y)=>{L=[L[0],L[1],L[2],L[3],L[0]*x+L[2]*y+L[4],L[1]*x+L[3]*y+L[5]];M=[...L]};
    const show=g=>{for(const q of g){let w;if(typeof q==='number')w=-q/1000*fs*hs;else if(!q)continue;else{w=((q.width||0)/1000*fs+cs+(q.isSpace?ws:0))*hs;if(q.unicode?.trim())G.push({s:q.unicode,x:M[4],y:M[5],z:Math.abs(M[3]*fs),w:w*Math.abs(M[0])})}M[4]+=w*M[0];M[5]+=w*M[1]}};
    ol.fnArray.forEach((f,j)=>{const a=ol.argsArray[j];
      if(f===O.setLineWidth)lw=a[0];else if(f===O.setFont)fs=a[1];else if(f===O.beginText){L=[1,0,0,1,0,0];M=[...L]}
      else if(f===O.setTextMatrix){L=[...(a.length===1?a[0]:a)];M=[...L]}else if(f===O.moveText)mv(a[0],a[1]);else if(f===O.setLeadingMoveText){ld=-a[1];mv(a[0],a[1])}else if(f===O.setLeading)ld=-a[0];else if(f===O.nextLine)mv(0,-Math.abs(ld));
      else if(f===O.setCharSpacing)cs=a[0];else if(f===O.setWordSpacing)ws=a[0];else if(f===O.setHScale)hs=a[0]/100;else if(f===O.showText||f===O.showSpacedText)show(a[0]);
      else if(f===O.constructPath){const [x0,y0,x1,y1]=a[2],w=x1-x0,h=y1-y0,o={x0,x1,y0,y1,w,h,lw,raw:a[1][0]};
        if(a[0]===O.stroke&&a[1][0]?.length===6)(h<w?H:V).push(o);else if(a[0]===O.stroke)C.push(o);else if(a[0]!==O.endPath)B.push(o)}});
    /* mots, puis lignes de texte */
    G.sort((a,b)=>Math.abs(a.y-b.y)>.5?b.y-a.y:a.x-b.x);const join=(q,k,sep)=>{const o=[];for(const g of q){const l=o.at(-1);if(l&&Math.abs(l.y-g.y)<=.5&&Math.abs(l.z-g.z)<1&&g.x-l.x-l.w<k*g.z&&g.x-l.x-l.w>-.3*g.z&&(/[\ue000-\uf8ff]/.test(l.s)===/[\ue000-\uf8ff]/.test(g.s))){l.s+=(sep&&g.x-l.x-l.w>.12*g.z?' ':'')+g.s;l.w=g.x+g.w-l.x}else o.push({...g})}return o};
    pages.push({T:join(G,.06),L:join(G,.7,1),H,V,B,C})}
  return tab(pages,base);
}
function tab(pages,base){
  const bad=()=>Error("Je ne trouve pas de tablature lisible dans ce PDF. Il faut le PDF d'une tablature exporté par Ultimate Guitar ou MuseScore, pas une photo ni une partition classique. Le fichier Guitar Pro marche dans tous les cas.");
  let title='',artist='',tempo=[],sig=4,tuning=null;const M=[];
  const all=pages[0].L.filter(x=>/[\p{L}\d]{2}/u.test(x.s)).sort((a,b)=>b.z-a.z);title=all[0]?.s||base;artist=all.find(x=>x.z<all[0].z&&x.y<all[0].y&&!/©|Tuning/.test(x.s))?.s||'';
  pages.forEach((g,pi)=>{
    /* portées : lignes horizontales de même étendue, à espacement régulier */
    const by={};for(const l of g.H)(by[Math.round(l.x0/8)+'_'+Math.round(l.x1/8)]??=[]).push(l);
    for(const k in by){const ls=by[k].sort((a,b)=>b.y0-a.y0);let run=[ls[0]];const flush=()=>{if(run.length>=4&&run.length<=7)M.push({pi,g,x0:run[0].x0,x1:run[0].x1,ys:run.map(l=>l.y0),sp:(run[0].y0-run.at(-1).y0)/(run.length-1)});run=[]};
      for(let i=1;i<ls.length;i++){const d=ls[i-1].y0-ls[i].y0,e=run.length>1?run[0].y0-run[1].y0:d;if(Math.abs(d-e)<e*.12&&run.length<7)run.push(ls[i]);else{flush();run=[ls[i]]}}flush()}
    const tu=g.L.find(x=>/^Tuning/i.test(x.s));if(tu)tuning??=tu.s.split(':')[1].trim().split(/\s+/);
  });
  if(!M.length)throw bad();
  M.sort((a,b)=>a.pi-b.pi||(Math.abs(a.ys[0]-b.ys[0])>a.sp?b.ys[0]-a.ys[0]:a.x0-b.x0));
  const sp=M[0].sp,ns=M[0].ys.length;
  let open=ns===4?[43,38,33,28]:ns===5?[43,38,33,28,23]:ns===7?[64,59,55,50,45,40,35]:[64,59,55,50,45,40];
  if(tuning?.length===ns){const pc=x=>mod({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[x[0].toUpperCase()]+(x[1]==='#'?1:x[1]==='b'?-1:0));open=open.map((n,i)=>{let d=mod(pc(tuning[ns-1-i])-n);return n+(d>6?d-12:d)})}
  const cp=x=>x.s.codePointAt(0);
  /* numéros de mesure */
  let num=0;const used=new Set();
  for(const m of M){const c=m.g.T.filter(x=>/^\d+$/.test(x.s)&&!used.has(x)&&x.y>m.ys[0]&&x.y<m.ys[0]+4*sp&&Math.abs(x.x+x.w/2-m.x0)<1.3*sp&&+x.s>num&&+x.s<num+60&&x.z<sp*.95).sort((a,b)=>a.s-b.s)[0];
    if(c){used.add(c);m.n=+c.s}else m.n=num+1;num=m.n}
  const m0=M[0],ts=m0.g.T.filter(x=>cp(x)>=0xe080&&cp(x)<=0xe089&&x.x<m0.x0+6*sp&&x.y<=m0.ys[0]&&x.y>=m0.ys.at(-1)-sp).sort((a,b)=>b.y-a.y);
  const dg=x=>+[...x.s].map(c=>c.codePointAt(0)-0xe080).join('');if(ts.length>=2)sig=dg(ts[0])*4/dg(ts.at(-1));else if(ts.length===1&&ts[0].s.length===1)sig=4;
  const secs=[],raw=[],warn=[];
  /* chiffrage : il peut changer en cours de route ; celui annoncé en fin de ligne est répété à la ligne suivante */
  {let cur=sig,at=0,ln=1;for(const m of M){at+=(m.n-ln)*cur;const g=m.g.T.filter(x=>cp(x)>=0xe080&&cp(x)<=0xe089&&x.x>=m.x0-2&&x.x<m.x0+6*m.sp&&x.x<m.x1-3*m.sp&&x.y<=m.ys[0]&&x.y>=m.ys.at(-1)-m.sp).sort((a,b)=>b.y-a.y);if(g.length>=2)cur=dg(g[0])*4/dg(g.at(-1));m.t0=at;m.sig=cur;ln=m.n}}
  M.forEach((m,mi)=>{
    const {g,x0,x1,ys}=m,top=ys[0],bot=ys.at(-1),t0=m.t0,sig=m.sig,inx=x=>x>=x0-2&&x<x1-2;
    for(const x of g.L){const near=()=>{const c=x.x+x.w/2;return !M.some(o=>o!==m&&o.pi===m.pi&&Math.abs(o.ys[0]-top)<sp&&Math.abs(o.x0-c)<Math.abs(x0-c))};
      if(x.y>top&&x.y<top+7*sp&&x.z>sp){const q=x.s.match(/=\s*(\d+)/);if(q){if(inx(x.x)&&!tempo.some(y=>y[0]===t0))tempo.push([t0,+q[1]])}
        else if(/^[A-Za-zÀ-ÿ][\w À-ÿ\-'.()]{3,}$/.test(x.s)&&x.z>sp*1.15&&near())secs.push([t0,x.s])}}
    /* silences et notes */
    const it=[];
    const dots=g.T.filter(x=>cp(x)===0xe1e7&&inx(x.x));
    const dotR=(x,y,h)=>dots.filter(d=>d.x>x&&d.x<x+1.7*sp&&Math.abs(d.y-y)<h).length;
    for(const x of g.T)if(inx(x.x)&&x.y<=top&&x.y>=bot-sp*.3){const d={0xe4e3:4,0xe4e4:2,0xe4e5:1,0xe4e6:.5,0xe4e7:.25,0xe4e8:.125}[cp(x)];if(d)it.push({x:x.x,r:1,d:d===4?sig:d*(dotR(x.x,x.y,sp)?1.5:1)})}
    const fr=g.T.filter(x=>inx(x.x+x.w/2)&&x.z>sp&&x.z<sp*1.6&&/^\(?\d{1,2}\)?$/.test(x.s)).map(x=>{const y=x.y+x.z*.36,i=Math.round((top-y)/sp);return {x:x.x+x.w/2,i,f:+x.s.replace(/\D/g,''),tie:/\(/.test(x.s),ok:i>=0&&i<ns&&Math.abs(top-i*sp-y)<sp*.35}}).filter(x=>x.ok);
    for(const f of fr)if(!f.tie)f.tie=g.T.some(x=>/^[(\ue0f5]$/.test(x.s)&&x.x<f.x&&x.x>f.x-sp*1.1&&Math.abs(x.y-(top-f.i*sp))<sp*.9);
    const stems=g.V.filter(v=>v.lw<sp*.1&&v.y1<bot&&v.y1>bot-2.5*sp&&v.h>sp*.5&&v.h<sp*4&&inx(v.x0)).sort((a,b)=>a.x0-b.x0);
    const full=Math.max(...g.V.filter(v=>v.lw<sp*.1&&v.h>sp*.5&&v.h<sp*4&&v.w<1).map(v=>v.h),sp*1.6);
    const beams=g.B.filter(b=>b.w>sp*.22&&b.h<sp*.6&&b.y1<bot-sp*.6&&b.y0>bot-5*sp);
    for(const s of stems){const n=beams.filter(b=>s.x0>=b.x0-sp*.12&&s.x0<=b.x1+sp*.12).length;
      const fl=g.T.find(x=>cp(x)>=0xe240&&cp(x)<=0xe249&&Math.abs(x.x-s.x0)<sp*.25&&x.y<bot&&x.y>bot-5*sp),k=fl?(cp(fl)-0xe240>>1)+1:n;
      const d=s.h<full*.65?2:1/2**k;it.push({x:s.x0,d:d*(dotR(s.x0,s.y0+s.h/2,sp*1.6)?1.5:1),s,f:fr.filter(f=>Math.abs(f.x-s.x0)<sp*.45)})}
    const loose=fr.filter(f=>!stems.some(s=>Math.abs(f.x-s.x0)<sp*.45));for(const f of loose){const e=it.find(q=>!q.s&&!q.r&&Math.abs(q.x-f.x)<sp*.45);e?e.f.push(f):it.push({x:f.x,d:sig,f:[f]})}
    /* triolets et autres */
    for(const x of g.T)if((cp(x)>=0xe880&&cp(x)<=0xe889||/^[3567]$/.test(x.s))&&inx(x.x)&&x.y<bot-sp*.8&&x.y>bot-6*sp){const n=/\d/.test(x.s)?+x.s:cp(x)-0xe880;
      const br=g.H.filter(h=>h.lw<sp*.1&&h.w<20*sp&&h.w>sp*.4&&Math.abs(h.y0-x.y-x.z*.3)<sp*.7&&h.x0<x.x+4*sp&&h.x1>x.x-4*sp);
      let a,b;if(br.length){a=Math.min(...br.map(h=>h.x0));b=Math.max(...br.map(h=>h.x1))}else{const q=beams.find(b=>b.x0<x.x&&b.x1>x.x&&Math.abs((b.x0+b.x1)/2-x.x-x.w/2)<sp*.8);if(!q)continue;a=q.x0;b=q.x1}
      const m2=n===3?2/3:n===6?4/6:n===5?4/5:n===7?4/7:1;it.filter(e=>e.x>=a-sp*.4&&e.x<=b+sp*.4).forEach(e=>e.d*=m2)}
    it.sort((a,b)=>a.x-b.x);let t=0;for(const e of it){e.t=t0+t;t+=e.d}
    if(it.length&&Math.abs(t-sig)>.03)warn.push(m.n);
    for(const e of it)if(!e.r)raw.push({...e,m});
  });
  if(!raw.length)throw bad();
  /* tirés de corde : la note chantée est celle d'arrivée, sauf si elle redescend aussitôt */
  for(const {g,pi} of pages.map((g,pi)=>({g,pi})))for(const c of g.C){if(c.lw>sp*.12||c.raw.length<10)continue;const q=c.raw,xa=q[1],ya=q[2],yb=q.at(-1),xb=q.at(-2);if(yb<ya+sp*.4)continue;
    const cand=raw.filter(e=>e.m.pi===pi&&e.m.ys[0]+sp*.6>ya&&e.m.ys.at(-1)<ya&&e.x<xa+sp*.3&&e.f?.length).at(-1);if(!cand)continue;
    const f=cand.f.reduce((a,b)=>Math.abs(cand.m.ys[a.i]-ya)<=Math.abs(cand.m.ys[b.i]-ya)?a:b);
    const tx=g.T.filter(x=>/^(\d?[½¼¾]?|full)$/i.test(x.s)&&Math.abs(x.x+x.w/2-xb)<sp*.8&&x.y>yb-sp*.2&&x.y<yb+2.4*sp)[0];if(!tx)continue;
    const down=[...g.C,...g.V].some(d=>d!==c&&d.h<sp*2.6&&(d.w<sp*.3||tx.s==='½')&&d.lw<sp*.12&&d.raw.length>=6&&Math.abs(d.raw[1]-xb)<sp*.5&&Math.abs(d.raw[2]-yb)<sp*1.6&&d.raw.at(-1)<d.raw[2]-sp*.2);
    if(!down)f.b=/full/i.test(tx.s)?2:Math.round(2*(parseInt(tx.s)||0)+(tx.s.includes('½')?1:0))}
  const ev=[];let last=[];
  for(const e of raw){
    if(!e.f.length){last.forEach(o=>o[1]=r3(e.t+e.d-o[0]));continue}
    const now=[];for(const f of e.f){const n=open[f.i]+f.f+(f.b||0),l=f.tie&&last.find(o=>Math.abs(o[2]-n)<=2&&e.t-o[0]-o[1]<.05);
      if(l){l[1]=r3(e.t+e.d-l[0]);now.push(l)}else{const o=[r3(e.t),r3(e.d*.98),n,.75];ev.push(o);now.push(o)}}
    last=now}
  /* le nombre de mesures final compte les silences groupés */
  const lm=M.at(-1),big=lm.g.T.filter(x=>cp(x)>=0xe080&&cp(x)<=0xe089&&x.x>lm.x0&&x.x<lm.x1&&x.y>lm.ys[0])[0],nb=lm.n-1+(big?dg(big):1);
  let bars=[],lens=[];M.forEach((m,i)=>{const c=(M[i+1]?.n??nb+1)-m.n;for(let k=0;k<c;k++){bars.push(m.t0+k*m.sig);lens.push(m.sig)}});
  /* reprises : les mesures entre les deux doubles barres pointées sont recopiées */
  const rep=(m,end)=>m.g.T.some(x=>(cp(x)===0xe043||cp(x)===0xe044)&&x.y<m.ys[0]+m.sp&&x.y>m.ys.at(-1)-m.sp&&(end?x.x>m.x1-2.2*m.sp&&x.x<m.x1+.3*m.sp:x.x>m.x0-.3*m.sp&&x.x<m.x0+2.2*m.sp));
  /* fins multiples : crochet « 1 », « 2 »… au-dessus de la portée */
  const volta={};M.forEach((m,i)=>{for(const h of m.g.H){if(h.lw>m.sp*.2||h.w<m.sp*3||h.y0<m.ys[0]+m.sp*.8||h.y0>m.ys[0]+m.sp*5||Math.abs(h.x0-m.x0)>m.sp*1.5)continue;const n=m.g.T.find(x=>/^[1-9]\.?$/.test(x.s)&&x.x>=h.x0-m.sp*.3&&x.x<h.x0+m.sp*1.6&&x.y<h.y0&&x.y>h.y0-m.sp*2.2);if(!n)continue;for(const q of M)if(q.pi===m.pi&&Math.abs(q.ys[0]-m.ys[0])<m.sp&&q.x0>=m.x0-2&&q.x0<h.x1-m.sp)volta[q.n-1]=parseInt(n.s)}});
  /* le crochet s'étend jusqu'à la barre de reprise, même s'il n'est dessiné que sur la première mesure */
  {let v=0;M.forEach((m,i)=>{const k=m.n-1;if(volta[k])v=volta[k];else if(v)volta[k]=v;if(rep(m,true))v=0;else if(v&&!M.slice(i).some(q=>rep(q,true)))v=0})}
  const order=[];let st=0;M.forEach((m,i)=>{const a=m.n-1,b=(M[i+1]?.n??nb+1)-1;if(rep(m,false))st=a;for(let k=a;k<b;k++)order.push(k);if(rep(m,true)){const c=m.g.T.concat(m.g.L).map(x=>Math.abs(x.x+x.w/2-m.x1)<4*m.sp&&x.y>m.ys[0]&&x.y<m.ys[0]+5*m.sp&&x.s.match(/^[x×]\s?(\d+)$/i)).find(Boolean),n=c?+c[1]:2;for(let r=1;r<n;r++)for(let k=st;k<b;k++)if(!volta[k]||volta[k]===r+1)order.push(k);st=b}});
  let evs=ev,sx=secs,tp=tempo;
  if(order.length>bars.length){const nbars=[],nl=[];evs=[];sx=[];tp=[];let at=0,seen=new Set();for(const k of order){const a=bars[k],z=a+lens[k],d=at-a;for(const e of ev)if(e[0]>=a-.001&&e[0]<z-.001)evs.push([r3(e[0]+d),e[1],e[2],e[3]]);for(const q of tempo)if(q[0]>=a-.001&&q[0]<z-.001)tp.push([q[0]+d,q[1]]);if(!seen.has(k))for(const q of secs)if(q[0]>=a-.001&&q[0]<z-.001)sx.push([q[0]+d,q[1]]);seen.add(k);nbars.push(at);nl.push(lens[k]);at+=lens[k]}bars=nbars;lens=nl}
  const end=bars.at(-1)+lens.at(-1);evs.sort((a,b)=>a[0]-b[0]);
  /* de quoi s'agit-il : accords de guitare, basse, pulsation sur une note, ou mélodie ? */
  let poly=0,same=0,at=0;for(let i=1;i<evs.length;i++){if(evs[i][0]-evs[i-1][0]<.01)poly++;else{at++;if(evs[i][2]===evs[i-1][2])same++}}
  const kind=ns<=5?'Basse':poly>evs.length*.2?'Guitare':same>at*.72?'Rythmique':'Voix';
  const p={t:title,artist,bpm:tp.length?tp.sort((a,b)=>a[0]-b[0]):[[0,100]],noTempo:!tp.length,sig,end,bars,secs:sx.filter((x,i)=>!sx.slice(0,i).some(y=>y[0]===x[0])).sort((a,b)=>a[0]-b[0]),
    tracks:[{name:kind,drum:false,prog:{Basse:33,Guitare:25,Rythmique:28,Voix:53}[kind],ev:evs}],mel:kind==='Voix'?0:-1,chords:[],pdf:true,solo:kind!=='Guitare',warn};
  if(kind==='Guitare'){p.chords=infer(p);p.guessed=true}
  return p;
}
