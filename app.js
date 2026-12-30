import {readScore,mono} from './score.js';
import {Synth,Follower,arrange} from './band.js';
import {Link} from './link.js';
import {partOf} from './pupitres.js';
const $=i=>document.getElementById(i), mod=n=>((n%12)+12)%12;
/* Mélodies du domaine public : note:temps, écrites en do puis placées à droite du clavier */
const BASE=[
{id:'nuit',t:'Douce nuit',bpm:84,up:7,m:`G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6`,g:`[Première phrase]
G:3 G:3 G:3 G:3
D7:3 D7:3 G:3 G:3
[Milieu]
C:3 C:3 G:3 G:3
C:3 C:3 G:3 G:3
[Fin]
D7:3 D7:3 G:3 G:3
G:3 D7:3 G:6`},
{id:'joie',t:'Ode à la joie',bpm:100,up:12,m:`E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2 D4:1 D4:1 E4:1 C4:1 D4:1 E4:.5 F4:.5 E4:1 C4:1 D4:1 E4:.5 F4:.5 E4:1 D4:1 C4:1 D4:1 G3:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2`,g:`[Thème]
C:4 G:4
C:4 C:2 G:2
C:4 G:4
C:4 G:2 C:2
[Milieu]
G:2 C:2 G:2 C:2
G:2 E:2 Am:2 G:2
[Thème, dernière fois]
C:4 G:4
C:4 G:2 C:2`},
{id:'your-song',t:'Your Song',bpm:128,g:`[Intro]
Eb Ab/Eb Bb/Eb Ab/Eb
[Couplet 1]
Eb Abmaj7 Bb/D Gm
Cm Cm/Bb Cm/A Ab
Eb/Bb Bb G/B Cm
Eb Fm7 Ab Bb:8
[Couplet 2]
Eb Abmaj7 Bb/D Gm
Cm Cm/Bb Cm/A Ab
Eb/Bb Bb G/B Cm
Eb Fm7 Ab Eb:8
[Refrain 1]
Bb/D Cm Fm7 Ab
Bb/D Cm Fm7 Ab
Cm Cm/Bb Cm/A Ab:8
Eb/G Fm7 Ab Bb:8
[Interlude]
Eb Ab/Eb Bb/Eb Ab/Eb
[Couplet 3]
Eb Abmaj7 Bb/D Gm
Cm Cm/Bb Cm/A Ab
Eb/Bb Bb G/B Cm
Eb Fm7 Ab Bb:8
[Couplet 4]
Eb Abmaj7 Bb/D Gm
Cm Cm/Bb Cm/A Ab
Eb/Bb Bb G/B Cm
Eb Fm7 Ab Eb:8
[Refrain 2]
Bb/D Cm Fm7 Ab
Bb/D Cm Fm7 Ab
Cm Cm/Bb Cm/A Ab:8
Eb/G Fm7 Ab Bb:8
[Refrain final]
Cm Cm/Bb Cm/A Ab:8
Eb/G Fm7 Ab
[Fin]
Eb Ab/Eb Bb/Eb Ab/Eb Eb:8`},
{id:'changeait-vie',t:'Il changeait la vie',bpm:136,g:`[Intro]
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
[Couplet 1]
D A Em7 A
D A Em7 A
Em7 A D G
Em7 A Bb Cadd9:12
[Refrain 1]
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
[Couplet 2]
D A Em7 A
D A Em7 A
Em7 A D G
Em7 A Bb Cadd9:12
[Refrain 2]
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
[Pont]
F C7 Gm7 Dm7:2 C7:2
F C7 Gm7 Dm7
A7 Asus4 A7
[Couplet 3]
D A Em7 A
D A Em7 A
Em7 A Em7 A
D G Em7 A
Bb Cadd9:16
[Refrain final]
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm Bb Gm7 Asus4:2 A7:2
Dm`},
{id:'marche-seul',t:'Je marche seul',bpm:135,g:`[Intro]
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm Ab:2 Bb:2
[Couplet 1]
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm:1 Bb:1 Cm:2 Ab:2 Bb:2
Cm:1 Bb:1 Cm:2 Ab:2 Bb:2
[Pont 1]
C G/B Am F
C G/B Am F
C/G:2 G:2 A
[Refrain 1]
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2 G A
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2
G:1 A:3 D Dsus4
[Couplet 2]
Cm Ab:2 Bb:2
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm Ab:2 Bb:2 Cm Ab:2 Bb:2
Cm:1 Bb:1 Cm:2 Ab:2 Bb:2
Cm:1 Bb:1 Cm:2 Ab:2 Bb:2
[Pont 2]
C G/B Am F
C G/B Am F
C/G:2 G:2 A
[Refrain 2]
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2
G:1 A:3
Dm Bb:2 C:2
Dm Bb:1 C:1 A:2
[Refrain 3]
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2 G A
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2
G:1 A:3 D:2 A:2
[Refrain final]
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 G:1 A:1
D:2 A:2 Bm:2 A:2
G A D`},
{id:'envole-moi',t:'Envole-moi',bpm:113,g:`[Intro]
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 Bm
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 Bm
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 Bm
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 Bm
Bm
[Couplet 1]
Bm:3 A:1 Bm:3 A:1 G:2 A:2 Bm
Bm:3 A:1 Bm:3 A:1 G:2 A:2 Bm:3 A:1
Bm:3 A:1 Bm G:2 A:2 Bm:3 A:1
Bm:3 A:1 Bm G:2 A:2 B
A G F#
[Refrain 1]
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B Bm:3 A:1
[Couplet 2]
Bm:3 A:1 Bm:3 A:1 G:2 A:2 Bm
Bm:3 A:1 Bm:3 A:1 G:2 A:2 Bm:3 A:1
Bm:3 A:1 Bm G:2 A:2 Bm:3 A:1
Bm:3 A:1 Bm G:2 A:2 B
A G F#
[Refrain 2]
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B Bm
[Instrumental]
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 Bm
Bm:2 Bm/A:2 Bm:2 Bm/A:2 G:2 A:2 B
A G F#
[Refrain de fin]
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B
[Fin]
Em C Am C:2 D:2
Em C Am C:2 D:2
A Em B Em:8`},
{id:'kaas',t:'Il me dit que je suis belle',g:`[Intro]
Db Dbmaj7 Bbm7 Ebsus4
[Couplet 1]
Ab Dbadd9 Cm7
Db Bbm7 Eb
Ab Dbadd9 Cm7
Db Bbm7 Eb
[Pont 1]
Db Fmmaj7 Fm
Db Bbm7 Eb Eb7sus4
[Refrain 1]
Eb/G Ab Cm Fm
Ab Dbadd9 Bbm Eb7sus4
Eb/G Ab Cm7 Fm
Ab Db Bbm Eb
[Couplet 2]
Ab Dbadd9 Cm7
Db Bbm7 Eb
Ab Dbadd9 Cm7
Db Bbm7 Eb
[Pont 2]
Db Fmmaj7 Fm
Db Bbm7 Eb
[Refrain 2]
Eb/G Ab Cm Fm
Ab Dbadd9 Bbm Ebsus4
Eb Csus4 C7 Fm
Bbm7 Ab Eb Dbadd9
[Instrumental]
Ab Cm Fm Ab
Db Bbm Db Eb
[Dernier refrain]
Eb/G Ab Cm7 Fm
Ab Dbadd9 Bbm7 Eb
Eb Csus4 C7 Fm
Bbm7 Ab Eb Dbadd9
Db Ab
[Fin instrumentale]
Cm Fm Ab Db
Bbm7 Ebsus4 Eb Ab`},
{id:'vivo',t:'Vivo per lei',g:`[Couplet 1]
E C#m A
E C#m A
F#m C#m C#m7
A B7
E C#m A
E C#m A
F#m C#m C#m7
A B7 E
[Refrain 1]
G# C#m A B
E
G# C#m C#m7 A
F#m B7
[Couplet 2, un ton plus haut]
F# D#m B
F# D#m B
G#m D#m D#m7
B C#7 F#
[Refrain 2]
B D#m D#m7
B C#7 F#
B D#m D#m7
B B7
[Couplet 3, nouvelle tonalité]
Em Bm
G A F#sus4 F#
Bm A D
[Refrain 3]
B Em
C D G
B Em Em7
C A D
[Dernier couplet]
G Em C
G Em C
Am Em Em7
C D
[Final]
B Em
C D G
B Em
G D G`}];
const Q={'':[0,4,7],5:[0,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],mmaj7:[0,3,7,11],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],aug:[0,4,8],sus4:[0,5,7],sus2:[0,2,7],'7sus4':[0,5,7,10],6:[0,4,7,9],m6:[0,3,7,9],add9:[0,4,7,2],9:[0,4,7,10,2],m9:[0,3,7,10,2],maj9:[0,4,7,11,2]};
const ALIAS={13:'7','7b9':'7','7#9':'7',11:'9',m11:'m9',maj13:'maj7',add2:'add9',2:'sus2',4:'sus4','7#5':'aug','7+':'aug','6add9':'6',madd9:'m',M7:'maj7','Δ':'maj7',maj:'',M:'',min:'m','-':'m',min7:'m7','-7':'m7','°':'dim','°7':'dim7','+':'aug','ø':'m7b5',sus:'sus4','m7♭5':'m7b5'};
const FR=['Do','Do♯','Ré','Ré♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'],FF=['Do','Ré♭','Ré','Mi♭','Mi','Fa','Sol♭','Sol','La♭','La','Si♭','Si'];
const EN=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],EF=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const PC={do:0,ré:2,re:2,mi:4,fa:5,sol:7,la:9,si:11,c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const LO=29,HI=96,MAJ=[0,2,4,5,7,9,11];
const NR='(sol|do|ré|re|mi|fa|la|si|[A-G])([#♯b♭]?)';
function parse(s){
  const m=s.match(new RegExp('^'+NR+'(.*?)(?:/'+NR+')?$','i')); if(!m)return null;
  const pc=(n,a)=>mod(PC[n.toLowerCase()]+(/[#♯]/.test(a)?1:a?-1:0));
  let q=m[3]; if(q in ALIAS)q=ALIAS[q]; if(!(q in Q))return null;
  return {r:pc(m[1],m[2]),q,b:m[4]?pc(m[4],m[5]):null};
}
function parseGrid(g){
  const secs=[];let bad=[];
  for(const l of g.split('\n').map(x=>x.trim()).filter(Boolean)){
    const h=l.match(/^\[(.*)\]$/); if(h){secs.push({n:h[1],l:[]});continue}
    const tk=l.split(/[\s|]+/).map(x=>x.replace(/^[(*]+|[)*,]+$/g,'')).filter(x=>x&&!/^(n\.?c\.?|x\d+|\d+x|-+|%|:)$/i.test(x));if(!tk.length)continue;
    const got=tk.map(x=>{const [a,d]=x.split(':'),c=parse(a);return c&&{...c,d:+d||4}}),ko=tk.filter((x,i)=>!got[i]);
    /* une ligne de paroles, un titre ou un réglage n'est pas une ligne d'accords */
    if(ko.length&&ko.length*2>=tk.length&&(tk.length>2||ko.some(x=>x.length>6||!/^[A-Ga-g]/.test(x))))continue;
    bad.push(...ko);if(!secs.length)secs.push({n:'Morceau',l:[]});
    const cs=got.filter(Boolean);for(let i=0;i<cs.length;i+=8)secs.at(-1).l.push(cs.slice(i,i+8));
  }
  return {secs:secs.filter(s=>s.l.length),bad};
}
const pcs=c=>Q[c.q].map(i=>mod(c.r+i));
function keyOf(cs){let best=0,bs=-1e9;for(let k=0;k<12;k++){const sc=MAJ.map(i=>mod(i+k));let s=0;for(const c of cs){for(const p of pcs(c))s+=sc.includes(p)?1:-2;if(c.r===k&&Q[c.q][1]===4)s+=.3}if(s>bs){bs=s;best=k}}return best}

let store={};try{store=JSON.parse(localStorage.getItem('assistant-piano')||'{}')}catch{}
store.songs??={};store.opt??={};
const save=()=>{try{localStorage.setItem('assistant-piano',JSON.stringify(store))}catch{}};
const packs={};
const list=()=>[...BASE.map(b=>({...b,...store.songs[b.id]})),...Object.entries(store.songs).filter(([i])=>!BASE.some(b=>b.id===i)).map(([id,s])=>({id,...s})),...Object.values(packs).filter(p=>p.own).map(p=>({id:p.id,t:p.t}))];
const opt={part:'b',son:'piano',vit:'1',lang:'fr',pos:'oct',zone:'left',att:'chord',droite:'mel',vol:'0.7',mute:{},...(store.opt?.v===2?store.opt:{...store.opt,pos:'oct',part:'b'}),v:2};
/* limite entre les deux mains, et première note de la zone mélodie */
let SPLIT=65,R0=67;const hands=()=>{SPLIT=opt.pos==='oct'?57:65;R0=opt.pos==='oct'?60:67};hands();
let song=null,flat=[],at=0,tr=0,free=false,over=false;
let mel=[],mi=0,demo=null,okL=false,seg=[];const auto=new Map();
let last=null;const held=new Map();let struck=[],advAt=0,lum=.3;

const useFlat=k=>[5,10,3,8,1].includes(k);
const nm=(p,k)=>(opt.lang==='fr'?(useFlat(k)?FF:FR):(useFlat(k)?EF:EN))[mod(p)];
const cname=(c,k)=>nm(c.r,k)+(opt.lang==='fr'&&/^m(?!aj)/.test(c.q)?' ':'')+c.q.replace('b5','♭5')+(c.b!=null?'/'+nm(c.b,k):'');
const shift=(c,n)=>({d:c.d,r:mod(c.r+n),q:c.q,b:c.b==null?null:mod(c.b+n)});

const bassOf=c=>c.b??c.r;
function voice(c,prev){
  const p=pcs(c);let v;
  if(opt.pos==='oct'){const b=bassOf(c),lo=33+mod(b-33),f=[7,6,8].find(i=>p.includes(mod(b+i))&&(i===7||b===c.r));v=[lo,lo+12];v.opt=f?lo+f:null;return v}
  let root=43+mod(c.r-43);
  v=Q[c.q].map(i=>root+i).sort((a,b)=>a-b);
  if(opt.pos==='near'&&prev){
    const mean=prev.reduce((a,b)=>a+b)/prev.length;let bd=1e9;
    for(let b=43;b<=56;b++)if(p.includes(mod(b))){const u=[b];for(let n=b+1;n<b+12;n++)if(p.includes(mod(n)))u.push(n);
      if(u.at(-1)>SPLIT)continue;const d=Math.abs(u.reduce((a,x)=>a+x)/u.length-mean);if(d<bd){bd=d;v=u}}
  }
  if(c.b!=null){const low=v[0];let b=low-mod(low-c.b);if(b<low)v=[b,...v];else v=[...v]}
  return v;
}
function build(){
  const pk=song.pack,o=[];let pv=null,t=0;hands();
  if(song.own)song.secs=packSecs(pk);
  song.secs.forEach((s,si)=>{const cs=s.l.flat().map(c=>shift(c,tr)),k=keyOf(cs);
    s.l.forEach((l,li)=>l.forEach(c0=>{const c=shift(c0,tr),v=voice(c,pv);pv=opt.pos==='oct'?null:v.length>pcs(c).length?v.slice(1):v;if(c0.t!=null)t=c0.t;o.push({c,k,v,si,li,s:s.n,t});t+=c.d}))});
  flat=o;song.end=t;song.sig=pk?.sig||(song.m&&o.every(x=>x.c.d%3===0)?3:4);
  let q=[];
  if(pk&&pk.mel>=0&&pk.tracks[pk.mel])q=mono(pk.tracks[pk.mel].ev).map(e=>({n:e[2]+tr,t:e[0],d:e[1]}));
  else if(song.m){t=0;for(const w of song.m.trim().split(/\s+/)){const [,l,o8,d]=w.match(/([A-G])(\d):([\d.]+)/);q.push({n:12*(+o8+1)+PC[l.toLowerCase()]+song.up+tr,t,d:+d});t+=+d}}
  /* la mélodie est placée à droite du clavier, par octaves entières */
  if(q.length){const z=q.map(m=>m.n).sort((a,b)=>a-b),lo=z[z.length*.06|0],hi=z.at(-1);let u=0;while(lo+u<R0-1)u+=12;while(lo+u>=R0+14&&hi+u>93)u-=12;q.forEach(m=>m.n+=u)}
  mel=q.map(m=>({...m,ci:Math.max(0,flat.findLastIndex(x=>x.t<=m.t+.001))}));
  if(mi>=mel.length)mi=0;
}
/* sections et lignes d'un morceau importé */
function packSecs(p){
  const secs=[];const S=p.secs.length?p.secs:[[0,'Morceau']];if(S[0][0]>.01)S.unshift([0,'Début']);let line=null,lb=-1;
  for(const [t,d,n] of p.chords){let c=parse(n);if(!c){const m=n.match(new RegExp('^'+NR,'i'));if(!m)continue;c=parse(m[0]+(/^.[#b]?(m|min)(?!aj)/.test(n)?'m':''))}
    const i=Math.max(0,S.findLastIndex(s=>s[0]<=t+.01)),bi=x=>p.bars?p.bars.findLastIndex(b=>b<=x+.01):Math.floor(x/p.sig+.001),b=Math.floor((bi(t)-bi(S[i][0]))/4);if(!secs[i]){secs[i]={n:S[i][1],l:[]};lb=-1}
    if(b!==lb||line.length>=8){line=[];secs[i].l.push(line);lb=b}line.push({...c,t,d})}
  return secs.filter(Boolean);
}
/* gamme de la section, ajustée aux notes de l'accord */
function scale(x){const t=pcs(x.c),sc=MAJ.map(i=>mod(i+x.k)),odd=t.filter(p=>!sc.includes(p));return [...sc.filter(p=>t.includes(p)||!odd.some(o=>mod(o-p)===1||mod(p-o)===1)),...odd]}

/* reconnaissance libre */
function detect(ns){
  if(ns.length<3)return null;const s=[...ns].sort((a,b)=>a-b),set=new Set(s.map(mod)),low=mod(s[0]);if(set.size<3)return null;
  let best=null;
  for(const r of set)for(const q in Q){const a=new Set(Q[q].map(i=>mod(r+i)));if(a.size!==set.size||[...a].some(p=>!set.has(p)))continue;
    const sc=(r===low?3:0)-Object.keys(Q).indexOf(q)*.01-(['6','m6','sus2'].includes(q)?1:0);if(!best||sc>best.sc)best={r,q,b:r===low?null:low,sc}}
  return best;
}

/* son, pour l'écran seulement */
let ac;const ctx=()=>{ac??=new (window.AudioContext||webkitAudioContext)();ac.resume();return ac};
/* piano de synthèse : cordes légèrement désaccordées, harmoniques qui s'éteignent, marteau, petite salle */
const wavs={};let bus;
function wav(n){
  if(wavs[n])return wavs[n];const a=ctx(),R=a.sampleRate,f=440*2**((n-69)/12),T=Math.min(4,2.2+(80-n)*.04),N=T*R|0,b=a.createBuffer(1,N,R),x=b.getChannelData(0);
  for(let h=1;h<=12;h++){const fh=f*h*Math.sqrt(1+.0004*h*h);if(fh>9000)break;const amp=.5/h**1.35*(h%7?1:.3),dec=(1.1+f/500)*(1+.35*h);
    for(const de of [.9997,1.0004]){const w=2*Math.PI*fh*de/R,c=2*Math.cos(w);let y1=Math.sin(-w),y2=Math.sin(-2*w),e=amp/2,k=Math.exp(-dec/R);for(let i=0;i<N;i++){const y=c*y1-y2;y2=y1;y1=y;x[i]+=y*e;e*=k}}}
  for(let i=0;i<R*.02;i++)x[i]+=(Math.random()*2-1)*.05*Math.exp(-i/(R*.004));
  for(let i=0;i<R*.003;i++)x[i]*=i/(R*.003);const q=R*.05|0;for(let i=0;i<q;i++)x[N-1-i]*=i/q;
  return wavs[n]=b}
function room(){if(bus)return bus;const a=ctx(),R=a.sampleRate,v=a.createConvolver(),ir=a.createBuffer(2,R*1.8|0,R),w=a.createGain();bus=a.createGain();
  for(let c=0;c<2;c++){const x=ir.getChannelData(c);let l=0;for(let i=0;i<x.length;i++){l+=.35*((Math.random()*2-1)-l);x[i]=l*Math.exp(-i/(R*.45))}}
  v.buffer=ir;w.gain.value=.3;const k=a.createDynamicsCompressor();bus.connect(k);bus.connect(v).connect(w).connect(k);k.connect(a.destination);return bus}
function tone(n,d=0,vel=.6,dur=1.6){const a=ctx(),t=a.currentTime+d,s=a.createBufferSource(),g=a.createGain(),l=a.createBiquadFilter();s.buffer=wav(n);l.type='lowpass';l.frequency.value=900+vel*6500;
  g.gain.setValueAtTime(.55*vel,t);g.gain.setValueAtTime(.55*vel,t+dur);g.gain.exponentialRampToValueAtTime(.0008,t+dur+.35);s.connect(l).connect(g).connect(room());s.start(t);s.stop(t+dur+.4)}

/* envoi des notes vers le piano */
let chOut=null,midiOut=null,q=Promise.resolve();const on=new Set();
const toPiano=()=>opt.son==='piano'&&(chOut||midiOut||link.piano);
function send(...m){
  if(midiOut)return midiOut.send(m);
  if(!chOut&&link.piano)return link.send({m});
  if(!chOut)return;const c=chOut;
  q=q.then(()=>{const t=performance.now()&8191,b=new Uint8Array([0x80|t>>7,0x80|t&127,...m]);return c.writeValueWithoutResponse&&c.properties?.writeWithoutResponse!==false?c.writeValueWithoutResponse(b):c.writeValue(b)}).catch(()=>{if(chOut===c&&demo){say("Le piano n'accepte pas les notes envoyées en Bluetooth. Choisis « De cet appareil » dans « Le piano joué par la page sort », ou essaie par câble USB.")}});
}
function sound(n,vel,ms){
  auto.set(n,(auto.get(n)||0)+1);
  if(toPiano()){if(on.has(n))send(0x80,n,0);on.add(n);send(0x90,n,Math.round(20+vel*95))}else tone(n,0,vel,ms/1000);
  return later(()=>{const c=auto.get(n)-1;if(c>0)auto.set(n,c);else{auto.delete(n);if(on.delete(n))send(0x80,n,0)}paintKeys()},ms);
}
const later=(f,ms)=>{const i=setTimeout(f,ms);seg.push(i);return i};
function hush(){seg.forEach(clearTimeout);seg=[];on.forEach(n=>send(0x80,n,0));on.clear();auto.clear()}

/* la page joue */
const beat=()=>60000/(bpmAt(flat[at]?.t||0)*+opt.vit);
function hand(x){ /* accompagnement simple : basse, puis les autres notes de l'accord */
  const b=x.c.d,o=[];let v=x.v;if(opt.pos==='oct'){const lo=v[0];for(let i=0;i<b;i+=2){const d=Math.min(2,b-i);if(i%4===0)o.push({n:lo,t:x.t+i,d:Math.min(4,b-i),v:.42},{n:lo+12,t:x.t+i,d:Math.min(4,b-i),v:.34});else if(v.opt)o.push({n:v.opt,t:x.t+i,d,v:.3})}return o}
  const seq=[v[0],v[2]??v[1],v[1],v[2]??v[1]];
  for(let i=0;i<b;i++)o.push({n:b%3===0?[v[0],v[1],v[2]??v[1]][i%3]:seq[i%4],t:x.t+i,d:Math.min(b-i,b%3===0?3-i%3:4-i%4),v:i?.3:.42});
  if(x===flat.at(-1))return v.map((n,i)=>({n,t:x.t+i*.08,d:b,v:.36}));
  return o}
/* ---------- le groupe ---------- */
let band=null,synth=null,fol=null,mode=null,runs=0,cue=null;const gains={};
const hasKeys=()=>!!(linked||midiOut||midiIn||link.piano||touched);
async function sounds(){
  const a=ctx();if(!band){band=a.createGain();band.gain.value=+opt.vol;band.connect(room())}
  synth??=await Synth.load(a,band,'./vendor/sonivox.sf2');return synth}
const PAN={Voix:0,'Mélodie':0,Batterie:-.15,Basse:.1,Guitare:-.55,Cordes:.5};
/* en réalité augmentée, chaque pupitre sonne là où se tient son musicien */
let space=null;
function chan(w,pt){
  if(!gains[w]){const a=ctx(),g=a.createGain();let p;if(space&&space[pt]){p=a.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.8;p.rolloffFactor=.7;gains[w]={g,p,pt};aimPan(gains[w])}else{p=a.createStereoPanner();p.pan.value=PAN[w]??((w.length*37%11)/10-.5)*.9;gains[w]={g,p}}g.connect(p).connect(band)}
  gains[w].g.gain.value=muted(w)?0:1;return gains[w].g}
const aimPan=x=>{const v=space?.[x.pt];if(v&&x.p.positionX){x.p.positionX.value=v[0];x.p.positionY.value=v[1];x.p.positionZ.value=v[2]}};
function setSpace(m){const was=!!space;space=m;if(was!==!!m){for(const w in gains){gains[w].g.disconnect();delete gains[w]}}else for(const w in gains)aimPan(gains[w])}
const mkey=w=>(song.pack?song.id:'*')+'|'+w,isPiano=k=>!k.drum&&(k.prog<8||/piano|keys|clavier/i.test(k.name));
const muted=w=>{const m=opt.mute[mkey(w)];if(m!=null)return m;const k=song.pack?.tracks.find(k=>k.name===w);return !!k&&isPiano(k)&&opt.part!=='l'};
const bpmAt=t=>{const b=song.pack?.bpm||[[0,song.bpm||(song.m?90:100)]];let v=b[0][1];for(const x of b)if(x[0]<=t+.01)v=x[1];return v};
/* pupitres du morceau : ceux de la partition, complétés par l'arrangeur */
function players(){
  /* main gauche seule : le groupe prend aussi la mélodie et la main droite du piano écrit */
  const L=opt.part==='l',have=new Set(),real=(song.pack?.tracks||[]).filter((k,i)=>L||i!==song.pack.mel);
  if(L&&mel.length&&!song.pack?.tracks[song.pack.mel])real.push({name:'Mélodie',drum:false,prog:53,ev:mel.map(q=>[q.t,q.d*.97,q.n-tr,.9])});
  for(const k of real){if(k.drum)have.add('Batterie');else if(k.prog>=32&&k.prog<40||/bass/i.test(k.name))have.add('Basse');else if(k.prog>=40&&k.prog<56)have.add('Cordes');else if(k.prog>=24&&k.prog<32)have.add('Guitare')}
  if(real.length>=3){have.add('Cordes');have.add('Guitare')}
  if(!opt.auto)for(const w of ['Batterie','Basse','Guitare','Cordes'])have.add(w); /* rien n'est ajouté à la partition sans demande */
  return {real,have,gen:['Batterie','Basse','Guitare','Cordes'].filter(w=>!have.has(w))}}
function score(){
  const {real,have}=players(),S=[];flat.forEach(x=>{if(S.at(-1)?.i!==x.si)S.push({i:x.si,t:x.t,n:x.s})});
  const ev=arrange({chords:flat.map(x=>({t:x.t,d:x.c.d,pcs:pcs(x.c),bass:bassOf(x.c)})),secs:S,sig:song.sig,bpm:bpmAt(flat[0].t),end:song.end,have,bars:song.pack?.bars});
  for(const k of real)for(const e of k.ev)if(opt.part!=='l'||!isPiano(k)||e[2]>=60)ev.push({t:e[0],d:e[1],n:k.drum?e[2]:e[2]+tr,v:e[3]*.72,prog:k.prog,drum:k.drum,who:k.name});
  return ev}
/* play : 'demo' la page joue tout, 'band' le groupe accompagne */
async function start(m='band'){
  if(over)go(0);stop();awake();const me=++runs;ctx();const live=m==='band';
  if(live&&!synth)say('Le groupe s\'installe…');
  try{if(live)await sounds()}catch{say("Les sons du groupe n'ont pas pu être chargés. Vérifie la connexion internet, puis réessaie.");return}
  if(me!==runs)return;if(live&&!$('help').hidden)say('');
  const from=flat[at].t,ev=live?score():[],mute0=live&&!ev.some(e=>!muted(e.who)),wait=live&&opt.att!=='fixe'&&hasKeys();
  if(live&&opt.att!=='fixe'&&!wait)say("Aucun piano n'est relié : le groupe garde son tempo. Relie le piano, ou joue sur le clavier à l'écran, pour qu'il t'attende."),setTimeout(()=>{if($('helpt').textContent.startsWith('Aucun piano'))say('')},6000);
  if(mute0)say("Aucun instrument à jouer : ce morceau n'a pas encore de partition pour le groupe. Ajoute le PDF d'un instrument, ou active l'accompagnement automatique dans « Le groupe ».");
  const byMe=live?opt.part:'';
  if(byMe!=='l'&&byMe!=='b')flat.forEach(x=>hand(x).forEach(e=>ev.push({...e,pno:1})));
  if(!live)mel.forEach((q,i)=>ev.push({n:q.n,t:q.t,d:q.d*.97,v:.72,mi:i,pno:1}));
  ev.sort((a,b)=>a.t-b.t);
  if(!toPiano())new Set(ev.filter(e=>e.pno).map(e=>e.n)).forEach(wav);
  /* ce que le groupe attend du pianiste */
  const ck=new Map(),need=(t,k)=>{const c=[...ck.values()].find(c=>Math.abs(c.t-t)<.02)||{t};ck.set(c.t,Object.assign(c,k))};
  if(opt.part!=='r')flat.forEach((x,i)=>need(x.t,{ch:i,same:i>0&&bassOf(flat[i-1].c)===bassOf(x.c)}));
  if(opt.part==='r'||opt.part==='b'&&opt.att==='note')mel.forEach((q,i)=>{if(opt.att==='note'||q.ci!==mel[i-1]?.ci)need(q.t,{m:i,same:mel[i-1]&&mod(mel[i-1].n)===mod(q.n)})});
  if(!ck.size)flat.forEach((x,i)=>need(x.t,{ch:i}));
  mode=m;demo=true;cue=null;$('play').textContent=live?'Arrêter':'Jouer avec le groupe';$('listenall').textContent=live?'Écouter':'Arrêter';
  fol=new Follower({ev,checks:[...ck.values()].sort((a,b)=>a.t-b.t),from,end:song.end,bpm:bpmAt,rate:+opt.vit,wait,count:live?4:0,
    fire:(e,dl,d)=>{if(e.pno){later(()=>{if(e.mi!=null)mi=e.mi;sound(e.n,e.v,d*1000);lum=Math.min(1,lum+e.v*.12);paintKeys()},dl*1000)}else if(!muted(e.who)){synth.play(e.prog,e.drum,e.n,e.v,ctx().currentTime+dl,Math.min(8,d),chan(e.who,partOf(e)));if(e.drum&&e.n===36)lum=Math.min(1,lum+.08)}},
    onclick:dl=>live&&synth.play(0,true,37,.7,ctx().currentTime+dl,.1,band),
    onhold:()=>live&&!muted('Batterie')&&(opt.auto||song.pack?.tracks.some(k=>k.drum&&!muted(k.name)))&&synth.play(0,true,42,.2,ctx().currentTime,.1,chan('Batterie','Batterie')),
    ontick:p=>tick(p),
    onend:()=>{const l=live;stop();over=true;at=flat.length-1;lum=1;clap();paint()}});
  const F=fol;F.timer=setInterval(()=>F.step(performance.now()),12);paint();
  if(m==='demo'&&toPiano())say("C'est le piano qui joue. Si tu n'entends rien, vérifie qu'il est en mode TransAcoustic ou casque, et monte le volume."),setTimeout(()=>{if($('helpt').textContent.startsWith("C'est le piano"))say('')},6000);
}
/* position d'affichage : l'accord à venir quand on joue, l'accord en cours quand on écoute */
function tick(p){
  if(!fol)return;let a=at;
  if(mode==='demo')a=Math.max(0,flat.findLastIndex(x=>x.t<=p+.02));
  else if(!fol.wait||opt.part==='r'){a=flat.findIndex(x=>x.t>p-.3);if(a<0)a=flat.length-1}
  else{const c=fol.checks.slice(fol.ci).find(c=>c.ch!=null);if(c)a=c.ch}
  let ks=false;if(mode==='band'){const w=fol.wait&&fol.check?.m;while(mi<mel.length-1&&mel[mi].t<p-.45&&mi!==w){mi++;ks=true}}
  const d=mode==='band'&&!over?Math.max(0,Math.ceil(flat[a].t-p-.05)):null,q=d==null?null:fol.held&&fol.hold>.6?'wait':d;
  if(a!==at){at=a;struck=[];cue=q;paint()}else{if(ks)paintKeys();if(q!==cue){cue=q;beatUI()}}
}
function beatUI(){const e=$('cue');e.hidden=cue==null;if(cue==null)return;e.dataset.w=cue==='wait'?1:'';$('cuet').textContent=cue==='wait'?"Le groupe t'attend":cue===0?'Maintenant':cue>8?'Laisse sonner':'Dans '+cue+(cue>1?' temps':' temps');[...$('dots').children].forEach((d,i)=>d.className=cue==='wait'||cue===0||i>=cue?'lit':'')}
/* une note du pianiste pendant que le groupe joue */
let got={};
function bandNote(n,t){
  const c=fol.check,p=fol.pos,left=n<=SPLIT;
  if(!left||opt.part==='r'){for(let j=mi;j<Math.min(mel.length,mi+4);j++)if(mel[j].t-p<1.3&&mod(mel[j].n)===mod(n)){if(c?.m!=null&&j>=c.m)got.m=1;mi=Math.min(j+1,mel.length-1);break}}
  if(!c||!fol.wait)return;
  if(c.ch!=null&&(left||opt.zone==='all')&&t-advAt>160){struck.push({n,t});if(leftOk(flat[c.ch],t))got.ch=1}
  if((c.ch==null||got.ch)&&(c.m==null||got.m)){if(fol.play(performance.now())){advAt=t;struck=[];got={}}else got={}}
}
function leftOk(x,t){
  if(opt.pos==='oct')return struck.some(s=>t-s.t<1500&&mod(s.n)===bassOf(x.c));
  const have=new Set([...struck.filter(s=>t-s.t<4000).map(s=>s.n),...held.keys()].filter(n=>opt.zone==='all'||n<=SPLIT).map(mod));
  return Q[x.c.q].slice(0,3).every(i=>have.has(mod(x.c.r+i)))&&(x.c.b==null||have.has(x.c.b))}
function stop(){runs++;if(fol){clearInterval(fol.timer);fol=null}demo=null;mode=null;cue=null;got={};beatUI();synth?.hush();hush();$('play').textContent='Jouer avec le groupe';$('listenall').textContent='Écouter';mi=mel.findIndex(m=>m.ci>=at);if(mi<0)mi=Math.max(0,mel.length-1);okL=false}
/* résonance de la salle de concert */
let hallV=null;function setHall(on){try{const a=ctx(),b=room();if(!hallV){if(!on)return;const R=a.sampleRate,L=R*2.8|0,ir=a.createBuffer(2,L,R);for(let c=0;c<2;c++){const x=ir.getChannelData(c);let y=0;for(let i=R*.018|0;i<L;i++){const t=i/R;y+=((Math.random()*2-1)-y)*(.55-.4*Math.min(1,t/2));x[i]=y*Math.exp(-t*2.3)}}const v=a.createConvolver();v.buffer=ir;hallV=a.createGain();hallV.gain.value=0;b.connect(v).connect(hallV).connect(a.destination)}hallV.gain.setTargetAtTime(on?.55:0,a.currentTime,.4)}catch{}}
function clap(){try{const a=ctx(),D=4.5,b=a.createBuffer(1,a.sampleRate*D,a.sampleRate),x=b.getChannelData(0);
  for(let i=0;i<900;i++){const p=Math.random()**.8*(D-.1),s=p*a.sampleRate|0,am=.35*Math.sin(Math.PI*Math.min(1,(p+.4)/D))*Math.random();for(let j=0;j<500;j++)x[s+j]+=(Math.random()*2-1)*am*Math.exp(-j/90)}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();f.type='bandpass';f.frequency.value=1500;f.Q.value=.6;g.gain.value=.5;s.buffer=b;s.connect(f).connect(g).connect(a.destination);s.start()}catch{}}

/* clavier */
let touched=false;const keys={},isB=n=>[1,3,6,8,10].includes(mod(n));
for(let n=LO;n<=HI;n++){const e=document.createElement('div'),off=()=>noteOff(n);
  e.onpointerdown=v=>{v.preventDefault();e.releasePointerCapture?.(v.pointerId);touched=true;tone(n);noteOn(n,.6)};
  e.onpointerup=e.onpointerleave=e.onpointercancel=off;$('keys').append(e);keys[n]=e}
/* sur un téléphone tenu droit, deux rangées : main droite en haut, main gauche en bas */
let narrow=null;
function layout(){
  const nr=innerWidth<700&&innerHeight>innerWidth,k=nr+'_'+R0;if(k===narrow)return;narrow=k;document.body.classList.toggle('narrow',nr);
  const row=(a,z,top)=>{let i=0,c=0;for(let n=a;n<=z;n++)if(!isB(n))c++;const W=100/c;for(let n=a;n<=z;n++){const e=keys[n];e.style.display='';e.style.top=top;if(isB(n)){e.style.left=i*W-W*.31+'%';e.style.width=W*.62+'%'}else{e.style.left=i*W+'%';e.style.width=W+'%';i++}}};
  if(!nr)return row(LO,HI,'0');
  for(let n=LO;n<=HI;n++)keys[n].style.display='none';let m=R0===60?60:65;row(m,m+28-(isB(m+28)?1:0),'0');const a=R0===60?31:36;row(a,m-1,'calc(50% + 4px)')}
/* couleur de chaque touche : main gauche en orange, gamme en vert clair, mélodie du bleu foncé au bleu ciel */
const solo=()=>opt.part==='l'&&mode!=='demo'; /* main gauche seule : rien à montrer à droite */
function colors(lo=LO,hi=HI){
  const m=new Map(),x=!free&&!over?flat[at]:null;let d=null,k=0;
  if(free){d=detect([...held.keys()]);if(!d)return{m,k,d};k=[3,4].includes(Q[d.q][1])&&Q[d.q][1]===3?mod(d.r+3):d.r;const sc=scale({c:d,k});for(let n=60;n<=Math.min(hi,89);n++)if(sc.includes(mod(n)))m.set(n,{c:'gam'});return{m,k,d}}
  if(!x)return{m,k,d};k=x.k;
  const y=mode==='band'&&mel[mi]?flat[mel[mi].ci]:x,sc=scale(y);if(!solo())for(let n=R0;n<=Math.min(hi,R0+29);n++)if(sc.includes(mod(n)))m.set(n,{c:'gam'});
  for(const n of x.v)m.set(n,{c:'chord'});if(x.v.opt)m.set(x.v.opt,{c:'opt'});
  if(opt.droite==='mel'&&!solo()){let r=0,i=mi;for(;i<mel.length&&r<4;i++){const q=mel[i],a=m.get(q.n);if(a?.r!=null){if(i===mi+1&&a.r===0)a.x=2;continue}if(fol&&q.t-fol.pos>16)break;m.set(q.n,{c:'m'+r,r:r++})}}
  return{m,k,d}}
function paintKeys(){
  layout();
  const {m,k,d}=colors();
  for(let n=LO;n<=HI;n++){const e=keys[n],q=m.get(n),h=held.has(n)||auto.has(n);
    e.className='k '+(isB(n)?'bl':'wh')+(q?' '+q.c:'')+(h?' held':'');
    e.textContent=q&&q.c!=='gam'||h?nm(n,k)+(q?.x?' ×2':''):''}
  bump();return d&&{d,fk:k}}
let rev=0;const bump=()=>{rev++};

function noteOn(n,v){
  if(held.has(n))return;const t=performance.now();held.set(n,t);last={n,t};
  lum=Math.min(1,lum+v*.22);
  if(fol&&mode==='band'&&!over)bandNote(n,t);
  if(!free&&!over&&!demo){
    if(mel.length&&opt.part!=='l'&&opt.droite==='mel')turn(n,t);
    else{if(n>SPLIT)for(let j=mi;j<Math.min(mel.length,mi+3);j++)if(mel[j].ci<=at&&mod(mel[j].n)===mod(n)){mi=Math.min(j+1,mel.length-1);break}
      if(opt.zone==='all'||n<=SPLIT){struck.push({n,t});check(t)}}
  }
  heard();paintKeys();
}
function noteOff(n){if(held.delete(n))paintKeys(),free&&heard()}
let okM=false;
function turn(n,t){ /* mélodie attendue note par note, avec l'accord si on joue à deux mains */
  const m=mel[mi];if(!m)return;const x=flat[m.ci],first=Math.abs(m.t-x.t)<.01,both=opt.part==='b'&&first;
  if(n>SPLIT-3&&mod(n)===mod(m.n))okM=true;
  if(both&&n<=SPLIT){struck.push({n,t});if(leftOk(x,t))okL=true}
  if(!okM||both&&!okL)return;
  if(opt.part==='r'&&first){hush();hand(x).forEach(e=>later(()=>{sound(e.n,e.v,e.d*beat());paintKeys()},(e.t-x.t)*beat()))}
  okM=okL=false;struck=[];mi++;
  if(mi>=mel.length)go(flat.length,true);else if(mel[mi].ci!==at){at=mel[mi].ci;paint()}
}
function follows(x){hush();mel.filter(m=>flat[m.ci]===x).forEach(m=>later(()=>{sound(m.n,.72,m.d*beat()*.97);paintKeys()},(m.t-x.t)*beat()))}
function check(t){
  const x=flat[at];if(!x)return;
  if(opt.pos==='oct'){if(t-advAt>180&&leftOk(x,t)){go(at+1,true);follows(x)}return}
  struck=struck.filter(s=>t-s.t<4000);
  const ok=n=>opt.zone==='all'||n<=SPLIT;
  const have=new Set([...struck.map(s=>s.n),...held.keys()].filter(ok).map(mod));
  let need=Q[x.c.q].slice(0,3).map(i=>mod(x.c.r+i));if(x.c.b!=null)need=[...new Set([...need,x.c.b])];
  if(!need.every(p=>have.has(p)))return;
  const pv=flat[at-1];
  if(pv){const old=[...pcs(pv.c),pv.c.b];
    /* accord déjà contenu dans le précédent : il faut vraiment le rejouer */
    if(need.every(p=>old.includes(p))&&new Set(struck.filter(s=>s.t-advAt>250&&need.includes(mod(s.n))).map(s=>s.n)).size<2)return}
  go(at+1,true);if(mel.length)follows(x);
}
function go(i,hit){
  struck=[];advAt=performance.now();
  if(i>=flat.length){over=true;at=flat.length-1;lum=1;if(hit)clap()}else{over=false;at=Math.max(0,i)}
  mi=mel.findIndex(m=>m.ci>=at);if(mi<0)mi=Math.max(0,mel.length-1);okM=okL=false;
  if(hit){$('now').classList.add('hit');setTimeout(()=>$('now').classList.remove('hit'),160)}
  paint(hit);
}
function heard(){
  const r=detect([...held.keys()]);
  if(free){const k=r?(Q[r.q][1]===3?mod(r.r+3):r.r):0;if(r){$('now').textContent=cname(r,k);$('notes').textContent=pcs(r).map(p=>nm(p,k)).join('  ')}return}
  if(r)$('heard').textContent='Tu joues : '+cname(r,flat[at]?.k??0);
}
function paint(sc){
  $('act').hidden=free;$('grid').hidden=free;if(free)$('ed').hidden=true;$('groupe').hidden=free;
  if(free){$('where').textContent='Jeu libre';$('now').textContent='Joue';$('notes').textContent="Trois notes ou plus, et je te dis l'accord";$('next').textContent='';$('heard').textContent='';paintKeys();return}
  const x=flat[at],y=flat[at+1];
  if(over){$('where').textContent=song.t;$('now').textContent='Bravo';$('notes').textContent='La salle est debout.';$('next').textContent=''}
  else{$('where').textContent=`${x.s}, accord ${at+1} sur ${flat.length}`;$('now').textContent=cname(x.c,x.k);
    const ns=[...new Set(x.v.map(mod))];$('notes').textContent=opt.pos==='oct'?nm(x.v[0],x.k)+' en octave'+(x.v.opt?', '+nm(x.v.opt,x.k)+' si tu veux':''):ns.map(p=>nm(p,x.k)).join('  ');
    $('next').innerHTML=y?'Ensuite : <b></b>':'Dernier accord';if(y)$('next').lastChild.textContent=cname(y.c,y.k)}
  document.querySelectorAll('#grid button').forEach((b,i)=>{b.className=!over&&i===at?'cur':i<at||over?'done':'';b.setAttribute('aria-current',i===at&&!over)});
  beatUI();paintKeys();follow();
}
function follow(){const w=$('kwrap'),x=flat[at];if(!x||w.scrollWidth<=w.clientWidth+4)return;const e=keys[x.v[0]];w.scrollTo({left:(opt.pos==='oct'?keys[Math.max(LO,x.v[0]-1)]:e).offsetLeft-24,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function grid(){
  $('grid').replaceChildren();let i=0;
  song.secs.forEach(s=>{const h=document.createElement('h2');h.textContent=s.n;$('grid').append(h);
    s.l.forEach(l=>{const d=document.createElement('div');d.className='ln';l.forEach(()=>{const j=i++;if(!flat[j])return;const b=document.createElement('button');b.textContent=cname(flat[j].c,flat[j].k);b.onclick=()=>jump(j);d.append(b)});$('grid').append(d)})});
}
function refresh(){
  $('partl').hidden=free;if(!free){build();at=Math.min(at,flat.length-1);mi=Math.max(0,mel.findIndex(m=>m.ci>=at));grid();musicians()}
  $('l1').textContent='Mélodie : la prochaine note est la plus foncée';$('lm').hidden=free||opt.droite!=='mel'||!mel.length||opt.part==='l';$('lg').hidden=!free&&opt.part==='l';$('nomel').hidden=free||!!mel.length;
  $('nomel').textContent=opt.part==='l'?"Pas de mélodie pour ce morceau : ajoute le PDF de la voix pour que le groupe la joue.":"Pas de mélodie pour ce morceau : ajoute le PDF de la voix pour la voir en bleu. En attendant, seule la gamme est montrée.";
  $('me').hidden=free;$('part').value=opt.part;document.querySelectorAll('#me button').forEach(b=>{const o=b.value===opt.part;b.className=o?'on':'';b.setAttribute('aria-pressed',o)});
  $('tr').textContent=(tr>0?'+':'')+tr;paint()}
/* musiciens du morceau */
/* un PDF ne dit pas quel instrument il contient : on peut le corriger ici */
const INS={Voix:53,Piano:0,Guitare:25,'Guitare électrique':27,Rythmique:28,Basse:33,Cordes:48,Violon:40,Cuivres:61,Saxophone:65,Synthé:81,Orgue:16};
const free1=(ts,n,me)=>{let k=n,i=2;while(ts.some(x=>x!==me&&x.name===k))k=n+' '+i++;return k};
function musicians(){
  const {real,gen}=players(),pk=song.pack,box=$('mus');box.replaceChildren();$('kinds').replaceChildren();
  const kind=k=>{if(!k.pdf)return;const l=document.createElement('label'),e=document.createElement('select');l.append(k.name+(pk.tracks[pk.mel]===k?' (mélodie)':''),e);for(const n in INS){const o=document.createElement('option');o.textContent=n;e.append(o)}e.value=Object.keys(INS).filter(n=>k.name===n||k.name.startsWith(n+' ')).sort((a,b)=>b.length-a.length)[0]||'Voix';
    e.onchange=async()=>{stop();k.prog=INS[e.value];k.name=free1(pk.tracks,e.value,k);const i=pk.tracks.indexOf(k);if(e.value==='Voix')pk.mel=i;else if(pk.mel===i)pk.mel=-1;await keep(pk);refresh();link.song(pk)};$('kinds').append(l)};
  for(const w of [...real.map(k=>k.name),...gen]){const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!muted(w);c.onchange=()=>{opt.mute[mkey(w)]=!c.checked;store.opt=opt;save();if(gains[w])chan(w)};l.append(c,' '+w);box.append(l);const tk=real.find(k=>k.name===w);if(tk)kind(tk)}
  if(opt.part!=='l'&&pk&&pk.mel>=0&&pk.tracks[pk.mel])kind(pk.tracks[pk.mel]);
  $('auto').checked=!!opt.auto;$('nomus').hidden=!!(real.length||gen.length);
  $('mell').hidden=!pk;$('mels').replaceChildren(...(pk?[[-1,song.m?'Mélodie de la page':'Aucune'],...pk.tracks.map((k,i)=>[i,k.name]).filter(([i])=>!pk.tracks[i].drum)]:[]).map(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o}));if(pk)$('mels').value=pk.mel;
  $('kindb').hidden=!$('kinds').children.length;$('rmpack').hidden=!pk;$('ed').hidden=!!song.own;
}
function pick(id){
  stop();
  free=id==='libre';over=false;at=0;tr=0;struck=[];
  if(!free){const s=list().find(x=>x.id===id)||list()[0];const pk=packs[s.id];song=pk?.own?{id:s.id,t:pk.t,pack:pk,own:true,secs:[]}:{...s,...parseGrid(s.g),pack:pk};if(!song.own){if(song.m&&store.songs[id]?.g&&store.songs[id].g!==BASE.find(b=>b.id===id)?.g)song.m=null;$('en').value=s.t;$('eg').value=s.g;$('err').textContent=''}}
  store.last=id;save();tabs(id);refresh();
}
function tabs(id){$('songs').replaceChildren(...[...list(),{id:'libre',t:'Jeu libre'}].map(s=>{const b=document.createElement('button');b.textContent=s.t;b.className=s.id===id?'on':'';b.setAttribute('aria-pressed',s.id===id);if(s.id===id)requestAnimationFrame(()=>{const p=$('songs');p.scrollLeft=b.offsetLeft-p.offsetLeft-40});b.onclick=()=>pick(s.id);return b}))}
function commit(id){
  const g=$('eg').value,t=$('en').value.trim()||'Sans titre',r=parseGrid(g);
  if(r.bad.length){$('err').textContent='Accords non compris : '+r.bad.join(', ');return}
  if(!r.secs.length){$('err').textContent='Écris au moins un accord.';return}
  store.songs[id]={t,g};save();pick(id);$('err').textContent='Enregistré sur cet appareil.';
}
$('save').onclick=()=>commit(song.id);
$('add').onclick=()=>commit('perso-'+Date.now());
$('del').onclick=()=>{const id=song.id;delete store.songs[id];save();pick(BASE.some(b=>b.id===id)?id:BASE[0].id)};
const jump=i=>{const p=mode;stop();go(i);if(p&&!over)start(p)};
$('prev').onclick=()=>jump(over?at:at-1);$('skip').onclick=()=>jump(at+1);$('again').onclick=()=>jump(0);
$('listen').onclick=()=>{if(over)return;stop();flat[at].v.forEach((n,i)=>later(()=>{sound(n,.5,1500);paintKeys()},i*50))};
const toggle=m=>{const was=mode;if(was){stop();paint()}if(was!==m)start(m)};$('play').onclick=()=>toggle('band');$('listenall').onclick=()=>toggle('demo');
$('up').onclick=()=>{stop();if(tr<6){tr++;refresh()}};$('dn').onclick=()=>{stop();if(tr>-6){tr--;refresh()}};
$('vol').value=opt.vol;$('vol').oninput=()=>{opt.vol=$('vol').value;if(band)band.gain.value=+opt.vol;store.opt=opt;save()};
for(const o of ['lang','pos','zone','part','son','vit','att','droite']){$(o).value=opt[o];$(o).onchange=()=>{stop();opt[o]=$(o).value;store.opt=opt;save();refresh()}}
addEventListener('keydown',e=>{if(free||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight')jump(at+1);if(e.key==='ArrowLeft')jump(over?at:at-1)});

/* MIDI */
let linked=false,midiIn=false;
const say=t=>{$('help').hidden=!t;$('helpt').textContent=t||''};
/* s'entendre jouer : l'application sonne chaque touche du piano, avec la pédale. Si le casque est relié, c'est lui qui sonne. */
let me=null,pedal=false;const mine=new Map(),kept=new Set();
async function myReady(){if(opt.moi===false)return;try{await sounds();if(!me){me=ctx().createGain();me.connect(room())}me.gain.value=+(opt.volmoi??1)*1.5}catch{}}
function myNote(n,v){if(opt.moi===false||link.role==='host'&&link.conns.size)return;myOff(n,true);if(!me||!synth){myReady();tone(n,0,v,.9);return}mine.set(n,synth.hold(0,n,.12+v*.88,me))}
function myOff(n,now){if(pedal&&!now){if(mine.has(n))kept.add(n);return}kept.delete(n);mine.get(n)?.();mine.delete(n)}
function myPedal(on){pedal=on;if(!on)for(const n of [...kept])if(held.has(n))kept.delete(n);else myOff(n,true)}
function msg(s,n,v,far){const c=s&0xf0;if(!far&&(c===0x90||c===0x80||c===0xb0&&n===64))link.send({n:[s,n,v]});if(c===0xb0){if(n===64)myPedal(v>=64);return}if(c===0x90&&v)myNote(n,v/127);else if(c===0x80||c===0x90)myOff(n);if(c===0x90&&v){if(!$("help").hidden)say("");noteOn(n,v/127)}else if(c===0x80||c===0x90)noteOff(n)}
function hook(a){
  midiOut=[...(a.outputs?.values()||[])].find(o=>o.state==='connected'&&!/through/i.test(o.name))||null;
  const ins=[...a.inputs.values()].filter(i=>i.state==='connected');
  ins.forEach(i=>i.onmidimessage=m=>msg(...m.data));midiIn=ins.length>0;tellLink();
  if(ins.length){$('state').textContent='Piano branché : '+ins[0].name;$('midi').hidden=$('bt').hidden=true;say('')}
  else{held.clear();paintKeys();if(linked)return;$('state').textContent='Aucun piano détecté';$('midi').hidden=$('bt').hidden=false;say("Chrome est prêt, mais ne voit pas de piano branché par câble. Vérifie que le piano est allumé et que le câble va de sa prise USB TO HOST au PC. Sous Windows, il faut parfois installer le pilote Yamaha Steinberg USB. La page le détectera toute seule.")}
}
async function wire(){
  if(!navigator.requestMIDIAccess){say("Cette page ne peut pas accéder au piano ici. Ouvre-la dans Chrome ou Edge, sur ordinateur ou Android. En attendant, tu peux toucher le clavier à l'écran.");return}
  try{const a=await navigator.requestMIDIAccess();a.onstatechange=()=>hook(a);hook(a)}
  catch{say("L'accès au piano a été refusé. Autorise les appareils MIDI quand Chrome le demande.")}
}
$('midi').onclick=wire;

/* Bluetooth MIDI, lu directement par la page */
const SV='03b80e5a-ede8-4b33-a751-6ce34ec4c700',CH='7772e5db-3868-4112-a1a9-f2669d106bf3';
let tries=0,sysex=false;
function packet(d){
  let i=1,st=0;
  while(i<d.length){
    if(sysex){if(d[i++]===0xf7)sysex=false;continue}
    if(d[i]&0x80){i++;if(i>=d.length)break;if(d[i]&0x80){const b=d[i++];if(b===0xf0){sysex=true;continue}if(b>=0xf8)continue;st=b}}
    if(!st){i++;continue}
    const t=st&0xf0,n=st>=0xf0?(st===0xf2?2:st===0xf1||st===0xf3?1:0):t===0xc0||t===0xd0?1:2;
    if(i+n>d.length)break;
    msg(st,d[i],d[i+1]);i+=n;if(st>=0xf0)st=0;
  }
}
async function blue(){
  if(!navigator.bluetooth){say("Le Bluetooth n'est pas accessible ici. Ouvre l'adresse en ligne de la page (en https) dans Chrome, sur Android ou sur ordinateur.");return}
  let step='choix';
  try{
    say(tries?"Tous les appareils Bluetooth s'affichent maintenant. Choisis celui du piano.":"Choisis le piano dans la fenêtre de Chrome, puis « Associer ». S'il n'y est pas, annule et clique à nouveau : la liste sera plus large.");
    const dev=await navigator.bluetooth.requestDevice(tries++?{acceptAllDevices:true,optionalServices:[SV]}:{filters:[{services:[SV]}]});
    step='lien';$('state').textContent='Connexion en cours…';
    const c=await (await (await dev.gatt.connect()).getPrimaryService(SV)).getCharacteristic(CH);
    try{await c.readValue()}catch{}
    c.addEventListener('characteristicvaluechanged',e=>{const v=e.target.value;packet(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))});
    await c.startNotifications();
    chOut=c;linked=true;tellLink();document.body.classList.add("linked");$('state').textContent='Piano connecté : '+(dev.name||'Bluetooth');$('bt').hidden=$('midi').hidden=true;say('Joue une note : sa touche doit devenir violette.');
    dev.addEventListener('gattserverdisconnected',()=>{stop();chOut=null;linked=false;tellLink();document.body.classList.remove("linked");sysex=false;held.clear();paintKeys();$('state').textContent='Piano déconnecté';$('bt').hidden=$('midi').hidden=false},{once:true});
  }catch(e){
    $('state').textContent='Piano non branché';
    if(step==='lien')say("Appareil trouvé, mais la connexion MIDI a échoué. Ferme l'application Smart Pianist et coupe le Bluetooth des téléphones déjà reliés au piano, puis réessaie. ("+e.name+')');
    else say(e.name==='NotFoundError'?"Aucun piano choisi. Clique à nouveau pour voir tous les appareils. Vérifie aussi que le Bluetooth de l'appareil est activé.":"Le Bluetooth n'a pas pu démarrer. ("+e.name+')');
  }
}
$('bt').onclick=()=>{awake();blue()};
/* garder l'écran allumé */
let lock=null;
async function awake(){try{if(!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch{}}
document.addEventListener('pointerdown',awake);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake()});
navigator.permissions?.query({name:'midi'}).then(p=>p.state==='granted'&&wire()).catch(()=>{});

/* salle */
{let h='<rect width="1200" height="520" fill="#5a1524"/>';
 for(let r=0;r<4;r++){const y=60+r*95,c=70-r*8;h+=`<path d="M0 ${y} Q600 ${y+c} 1200 ${y} V${y+34} Q600 ${y+34+c} 0 ${y+34}Z" fill="#8c2337"/><path d="M0 ${y} Q600 ${y+c} 1200 ${y}" fill="none" stroke="#f3cfa4" stroke-width="3"/>`;
  for(let i=0;i<=24;i++){const u=i/24,q=y+2*u*(1-u)*c;h+=`<circle cx="${u*1200}" cy="${q+17}" r="5" fill="#ffe9c4"/><circle cx="${u*1200}" cy="${q+17}" r="15" fill="#ffe9c4" opacity=".16"/>`;
   if(i<24){const w=(i+.5)/24;h+=`<path d="M${w*1200-13} ${y+2*w*(1-w)*c} v-12 a13 13 0 0 1 26 0 v12z" fill="#2a0810"/><circle cx="${w*1200}" cy="${y+2*w*(1-w)*c-31}" r="8" fill="#2a0810"/>`}}}
 $('hall').innerHTML=h}
setInterval(()=>{lum=over?1:Math.max(.12,lum*.94);$('stage').style.setProperty('--lum',lum.toFixed(2))},150);

/* ---------- partitions ---------- */
const idb=()=>new Promise((y,n)=>{const r=indexedDB.open('assistant-piano',1);r.onupgradeneeded=()=>r.result.createObjectStore('packs',{keyPath:'id'});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const dbDo=async(m,f)=>{const d=await idb();return new Promise((y,n)=>{const q=f(d.transaction('packs',m).objectStore('packs'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)})};
const keep=async p=>{packs[p.id]=p;try{await dbDo('readwrite',s=>s.put(p))}catch{note("La partition marche maintenant, mais n'a pas pu être gardée sur cet appareil.")}};
const drop=async id=>{delete packs[id];try{await dbDo('readwrite',s=>s.delete(id))}catch{}};
const flatName=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const note=t=>{$('imp').textContent=t};
async function bring(files){
  const done=[],dup=[];
  for(const f of files){note('Lecture de '+f.name+'…');
    try{const p=await readScore(f.name,await f.arrayBuffer());if(p.pdf)p.tracks[0].pdf=true;const nmz=flatName(p.t+' '+f.name),all=list(),twin=all.find(s=>flatName(s.t).length>3&&nmz.includes(flatName(s.t)));
      let id,msg;
      const own1=twin&&packs[twin.id]?.own&&packs[twin.id].tracks.length===1&&JSON.stringify(packs[twin.id].tracks[0].ev)===JSON.stringify(p.tracks[0].ev);
      if(p.solo||p.pdf&&twin&&!own1){ /* une seule voix, sans accords : on la pose sur un morceau existant */
        const tg=twin||(song&&!free&&!song.own&&confirm('Ce PDF contient une seule partie, sans les accords. La poser sur « '+song.t+' » ?')?song:null);
        if(!tg){done.push("« "+p.t+" » ne contient qu'une partie, sans les accords. Ajoute d'abord le morceau avec ses accords, plus bas, sous le même titre. Puis redonne ce PDF.");continue}
        let gap='';
        const old=packs[tg.id],k=p.tracks[0];id=tg.id;let q;
        if(old){const sig=x=>JSON.stringify(x.ev);if(old.tracks.some(x=>sig(x)===sig(k))){pick(id);dup.push(f.name);continue}if(Math.abs((old.end||p.end)-p.end)>p.sig*1.5)gap=' Attention : ce PDF fait '+p.bars.length+' mesures, contre '+(old.bars?.length||Math.round(old.end/p.sig))+' pour les autres pistes. Il vient peut-être d\'une autre version du morceau.';k.name=free1(old.tracks,k.name);old.tracks.push(k);q=old;if(q.mel<0&&/^Voix/.test(k.name))q.mel=q.tracks.indexOf(k)}
        else q={id,t:tg.t,bpm:p.noTempo&&list().find(s=>s.id===id)?.bpm?[[0,list().find(s=>s.id===id).bpm]]:p.bpm,sig:p.sig,bars:p.bars,tracks:p.tracks,mel:p.mel,chords:[],secs:p.secs,end:p.end};
        await keep(q);msg=({Basse:'Ligne de basse',Rythmique:'Guitare rythmique',Guitare:'Guitare'}[k.name]||k.name)+' ajoutée à « '+tg.t+' » : '+k.ev.length+' notes sur '+p.bars.length+' mesures.'+gap;
        const ge=list().find(s=>s.id===id);if(ge?.g){const g=parseGrid(ge.g),len=g.secs.flatMap(s=>s.l.flat()).reduce((a,c)=>a+c.d,0);if(Math.abs(len-p.end)>p.sig*1.5)msg+=' Attention : la grille d\'accords fait '+Math.round(len/p.sig)+' mesures. Corrige-la plus bas pour que tout tombe ensemble.'}
        if(p.warn?.length)msg+=' Rythme incertain aux mesures '+p.warn.slice(0,8).join(', ')+'.'}
      else{id='part-'+flatName(p.t).replace(/ /g,'-');const q=p;q.id=id;q.own=true;if(twin&&twin.id!==id&&!packs[twin.id]?.own)q.t=p.t+' (partition)';
        const c={};q.tracks.forEach(k=>{const b=k.name;c[b]=(c[b]||0)+1;if(c[b]>1)k.name=b+' '+c[b]});
        await keep(q);msg='« '+q.t+' » ajouté : '+q.tracks.length+(q.tracks.length>1?' instruments':' instrument')+', '+q.chords.length+' accords.'+(q.guessed?' Les accords ont été déduits des notes.':'')+(q.mel<0?(q.tracks.length>1?" Aucune mélodie reconnue : choisis la piste plus bas.":" Pour avoir la vraie mélodie, ajoute aussi le PDF de la voix."):' Mélodie prise sur « '+q.tracks[q.mel].name+' ».')}
      done.push(msg);note(done.join('\n'));pick(id);link.song(packs[id])
    }catch(e){console.warn(e);done.push(f.name+' : '+(e.message&&/[a-zé]/.test(e.message)&&!/undefined|null|read prop/i.test(e.message)?e.message:"Ce fichier n'a pas pu être lu."))}}
  if(dup.length)done.push(dup.length>1?dup.length+' fichiers contiennent une piste déjà présente : '+dup.join(', ')+'.':'« '+dup[0]+' » contient une piste déjà présente. Pour une autre piste, change d\'instrument sur Ultimate Guitar avant de télécharger.');
  note(done.join('\n'));
}
$('file').onchange=()=>{const f=[...$('file').files];$('file').value='';bring(f)};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files.length)bring([...e.dataTransfer.files])});
$('auto').onchange=()=>{stop();opt.auto=$('auto').checked;store.opt=opt;save();refresh()};
$('mels').onchange=async()=>{stop();song.pack.mel=+$('mels').value;await keep(song.pack);refresh()};
$('rmpack').onclick=async()=>{if(!confirm('Retirer la partition de « '+song.t+' » de cet appareil ?'))return;const id=song.id,own=song.own;stop();await drop(id);pick(own?BASE[0].id:id);note('Partition retirée.')};

/* ---------- casque ---------- */
const link=new Link({
  songs:()=>({songs:store.songs,packs:Object.values(packs)}),
  state:()=>!!(linked||midiOut||midiIn),
  onmidi:a=>{if(linked||midiOut)send(...a)},
  onnote:a=>msg(...a,true),
  onsongs:async d=>{let n=0;for(const p of d.packs||[]){if(JSON.stringify(packs[p.id])!==JSON.stringify(p)){await keep(p);n++}}for(const k in d.songs||{})store.songs[k]=d.songs[k];save();if(!mode){const i=song?.id;pick(i&&list().some(s=>s.id===i)?i:BASE[0].id)}},
  onstatus:t=>{$('lks').textContent=t;$('state').textContent=linked||midiIn?$('state').textContent:link.piano?'Piano relié par le téléphone':'Piano non branché';bump()}});
const tellLink=()=>{link.tell();if(linked||midiIn)myReady()};
$('moi').checked=opt.moi!==false;$('volmoi').value=opt.volmoi??1;$('moi').onchange=()=>{opt.moi=$('moi').checked;store.opt=opt;save();if(opt.moi)myReady();else for(const n of [...mine.keys()])myOff(n,true)};$('volmoi').oninput=()=>{opt.volmoi=$('volmoi').value;if(me)me.gain.value=opt.volmoi*1.5;store.opt=opt;save()};
$('share').onclick=()=>{awake();link.host();$('code').textContent=link.code.replace(/(...)(...)/,'$1 $2');$('codeb').hidden=false};
$('join').onclick=()=>{const c=$('codei').value.replace(/\D/g,'');if(c.length!==6){$('lks').textContent='Le code comporte six chiffres.';return}link.join(c)};
if(link.saved)$('codei').value=link.saved;
const setPart=v=>{stop();opt.part=v;store.opt=opt;save();refresh();bump()};
document.querySelectorAll('#me button').forEach(b=>b.onclick=()=>setPart(b.value));
/* pour le casque : tout ce dont l'affichage 3D a besoin */
const NOEV=[];
const api={colors:()=>colors(21,108).m,rev:()=>rev,isB,held:n=>held.has(n)||auto.has(n),name:n=>nm(n,flat[at]?.k||0),lastNote:()=>last,ctx,
  view:()=>({title:free?'Jeu libre':song.t,sec:free?'':over?'':flat[at].s,now:free?$('now').textContent:over?'Bravo':cname(flat[at].c,flat[at].k),hint:$('notes').textContent,next:!free&&!over&&flat[at+1]?[1,2,3].map(i=>flat[at+i]).filter(Boolean).map(y=>cname(y.c,y.k)):[],cue:cue==='wait'?"Le groupe t'attend":cue==null?'':$('cuet').textContent,dots:cue,mode,over,tempo:fol?Math.round(fol.speed):null,keys:hasKeys(),nomel:!free&&!mel.length,part:free?null:opt.part,frac:free||!flat.length?0:at/flat.length}),
  part:()=>setPart(opt.part==='l'?'b':'l'),band:()=>toggle('band'),demo:()=>toggle('demo'),again:()=>jump(0),back:()=>jump(over?at:at-1),fwd:()=>jump(at+1),
  /* pour les musiciens : notes, position dans le morceau, pupitres présents */
  music:()=>fol?{playing:true,ev:fol.ev,from:fol.from,pos:fol.pos,held:fol.held&&fol.hold>.25,bpm:fol.speed}:{playing:false,ev:NOEV,from:0,pos:0,held:false,bpm:90},
  cast:()=>{const c={Batterie:false,Basse:false,Guitare:false,Cordes:false};if(free)return c;const {real,gen}=players();for(const w of gen)c[w]=!muted(w);for(const k of real){const p=partOf({drum:k.drum,prog:k.prog,who:k.name});if(p&&!muted(k.name))c[p]=true}return c},
  space:setSpace,clap,hall:setHall,
  song:d=>{const l=[...list().map(s=>s.id),'libre'],i=l.indexOf(free?'libre':song.id);pick(l[(i+d+l.length)%l.length])},stop:()=>{stop();paint()}};
$('ar').onclick=async()=>{myReady();$('ar').disabled=true;$('lks').textContent='Ouverture de la réalité augmentée…';try{const {enter}=await import('./xr.js');await enter(api);$('lks').textContent=''}catch(e){console.warn(e);$('lks').textContent="La réalité augmentée n'a pas pu s'ouvrir. ("+(e.message||e.name)+')'}$('ar').disabled=false};
navigator.xr?.isSessionSupported('immersive-ar').then(ok=>{if(ok){$('ar').hidden=false;$('onq').hidden=false;$('casque').open=true}}).catch(()=>{});
if(link.saved&&navigator.xr)navigator.xr.isSessionSupported('immersive-ar').then(ok=>ok&&link.join(link.saved)).catch(()=>{});

try{for(const p of await dbDo('readonly',s=>s.getAll())){if(p.pdf||!p.own)p.tracks.forEach(k=>k.pdf=true);packs[p.id]=p}}catch{}
pick(store.last&&(store.last==='libre'||list().some(s=>s.id===store.last))?store.last:BASE[0].id);
addEventListener('resize',()=>{layout();follow()});follow();
