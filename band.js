/* Le groupe : lecteur de banque de sons, arrangeur et suiveur qui attend le pianiste. */
const mod=n=>((n%12)+12)%12;

/* ---------- banque de sons SoundFont 2 ---------- */
export function parseSF2(buf){
  const v=new DataView(buf),str=(o,n)=>{let s='';for(let i=0;i<n;i++){const c=v.getUint8(o+i);if(!c)break;s+=String.fromCharCode(c)}return s};
  const ck={};const walk=(o,e)=>{while(o+8<=e){const id=str(o,4),n=v.getUint32(o+4,true);if(id==='RIFF'||id==='LIST')walk(o+12,Math.min(e,o+8+n));else ck[id]=[o+8,n];o+=8+n+(n&1)}};walk(0,buf.byteLength);
  const rows=(id,z,f)=>{const [o,n]=ck[id],r=[];for(let i=0;i<n/z;i++)r.push(f(o+i*z));return r},u16=o=>v.getUint16(o,true);
  const gen=id=>rows(id,4,o=>[u16(o),v.getInt16(o+2,true),v.getUint8(o+2),v.getUint8(o+3)]),bag=id=>rows(id,4,o=>u16(o));
  const ph=rows('phdr',38,o=>({prog:u16(o+20),bank:u16(o+22),b:u16(o+24)})),pb=bag('pbag'),pg=gen('pgen'),ih=rows('inst',22,o=>({b:u16(o+20)})),ib=bag('ibag'),ig=gen('igen');
  const sh=rows('shdr',46,o=>({a:v.getUint32(o+20,true),e:v.getUint32(o+24,true),l0:v.getUint32(o+28,true),l1:v.getUint32(o+32,true),rate:v.getUint32(o+36,true),key:v.getUint8(o+40),corr:v.getInt8(o+41)}));
  const zones=(b0,b1,bags,gens,last)=>{const out=[];let glob={};for(let b=b0;b<b1;b++){const z={};for(let g=bags[b];g<bags[b+1];g++){const [op,amt,lo,hi]=gens[g];z[op]=op===43||op===44?[lo,hi]:amt}
    if(z[last]==null){if(b===b0)glob=z;continue}out.push({...glob,...z})}return out};
  const insts=ih.slice(0,-1).map((h,i)=>zones(h.b,ih[i+1].b,ib,ig,53)),P={};
  ph.slice(0,-1).forEach((h,i)=>{P[h.bank+':'+h.prog]=zones(h.b,ph[i+1].b,pb,pg,41)});
  return {P,insts,sh,pcm:new Int16Array(buf.slice(ck.smpl[0],ck.smpl[0]+(ck.smpl[1]&~1)))};
}
const hit=(r,x)=>!r||x>=r[0]&&x<=r[1],tc=x=>x==null?0.001:2**(x/1200);
export class Synth{
  constructor(ac,out,sf){this.ac=ac;this.out=out;this.sf=sf;this.bufs={};this.live=new Set()}
  static async load(ac,out,url){return new Synth(ac,out,parseSF2(await (await fetch(url)).arrayBuffer()))}
  zones(prog,drum,n,vel){
    const {P,insts}=this.sf,p=drum?P['128:'+prog]||P['128:0']:P['0:'+prog]||P['0:0'],o=[];
    for(const z of p||[])if(hit(z[43],n)&&hit(z[44],vel))for(const y of insts[z[41]])if(hit(y[43],n)&&hit(y[44],vel)){const m={...y};for(const k in z)if(k!=41&&k!=43&&k!=44)m[k]=k in ADD?(m[k]??ADD[k])+z[k]:m[k]??z[k];o.push(m)}
    return o}
  buf(i){const s=this.sf.sh[i];return this.bufs[i]??=(()=>{const n=Math.max(1,s.e-s.a),b=this.ac.createBuffer(1,n,Math.max(8000,s.rate)),x=b.getChannelData(0),p=this.sf.pcm;for(let k=0;k<n;k++)x[k]=p[s.a+k]/32768;return b})()}
  play(prog,drum,n,vel,when,dur,dest){
    const V=Math.max(1,Math.min(127,Math.round(vel*127))),a=this.ac;
    for(const z of this.zones(prog,drum,n,V)){const s=this.sf.sh[z[53]],b=this.buf(z[53]),src=a.createBufferSource(),g=a.createGain();src.buffer=b;
      const root=z[58]!=null&&z[58]>=0?z[58]:s.key,sc=(z[56]??100)/100;src.playbackRate.value=2**(((n-root)*sc+(z[51]||0)+((z[52]||0)+s.corr)/100)/12);
      const loop=(z[54]||0)&1;if(loop){src.loop=true;src.loopStart=(s.l0-s.a+(z[2]||0))/s.rate;src.loopEnd=(s.l1-s.a+(z[3]||0))/s.rate}
      const lvl=10**(-(Math.max(0,z[48]||0)*.4)/200)*(V/127)**1.6*.5,at=Math.max(.002,tc(z[34])),ho=tc(z[35]),de=Math.max(.01,tc(z[36])),su=lvl*10**(-Math.min(1000,Math.max(0,z[37]||0))/200),re=Math.min(1.6,Math.max(.05,tc(z[38])));
      const t=Math.max(a.currentTime,when),e=drum?Math.max(dur,loop?dur:b.duration/src.playbackRate.value):dur,G=g.gain;
      G.setValueAtTime(0,t);G.linearRampToValueAtTime(lvl,t+at);G.setValueAtTime(lvl,t+at+ho);G.setTargetAtTime(su,t+at+ho,de/5);G.setTargetAtTime(0,t+Math.max(at,e),re/4);
      let node=src;if(z[8]!=null&&z[8]<13000){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.min(18000,8.176*2**(z[8]/1200));node.connect(f);node=f}
      node.connect(g).connect(dest||this.out);src.start(t);src.stop(t+Math.max(at,e)+re*1.4);
      const h={g,src};this.live.add(h);src.onended=()=>{this.live.delete(h);g.disconnect()}}
  }
  /* note tenue tant que la touche est enfoncée : renvoie la fonction qui la relâche */
  hold(prog,n,vel,dest){const k=[...this.live];this.play(prog,false,n,vel,0,14,dest);const mine=[...this.live].filter(h=>!k.includes(h));mine.forEach(h=>this.live.delete(h));return()=>{const t=this.ac.currentTime;for(const h of mine)try{h.g.gain.cancelScheduledValues(t);h.g.gain.setTargetAtTime(0,t,.09);h.src.stop(t+.7)}catch{}}}
  hush(){const t=this.ac.currentTime;for(const h of this.live){try{h.g.gain.cancelScheduledValues(t);h.g.gain.setTargetAtTime(0,t,.04);h.src.stop(t+.25)}catch{}}}
}
const ADD={8:13500,48:0,51:0,52:0,34:-12000,35:-12000,36:-12000,37:0,38:-12000};

/* ---------- arrangement quand la partition ne donne pas les musiciens ---------- */
const K=36,RIM=37,SN=38,HH=42,HO=46,CR=49,RD=51,T1=47,T2=43;
export function arrange({chords,secs,sig:sig0,bpm,end,have,bars:BT}){ /* chords:[{t,d,pcs,bass,root}] ; have : pupitres déjà fournis */
  const ev=[],put=(who,t,d,n,v,prog,drum)=>ev.push({t,d,n,v,prog,drum:!!drum,who});
  const S=t=>{let s=secs[0];for(const x of secs)if(x.t<=t+.01)s=x;return s},calm=n=>/intro|outro|fin|end|interlude/i.test(n),big=n=>/refrain|chorus|milieu|final|solo|pont|bridge/i.test(n);
  const half=bpm>=112&&sig0===4,bars=BT?.length||Math.ceil(end/sig0);
  if(!have.has('Batterie'))for(let b=0;b<bars;b++){const t=BT?BT[b]:b*sig0,sig=BT?(BT[b+1]??end)-t:sig0,s=S(t),nx=S(t+sig),last=nx!==s||b===bars-1,B=big(s.n),C=calm(s.n);
    if(s.t===t&&b&&!C)put('Batterie',t,2,CR,.5,0,1);
    if(sig===3){if(!C)put('Batterie',t,1,K,.6,0,1);for(const i of [1,2])put('Batterie',t+i,1,B?SN:HH,B?.24:.34,0,1);if(!C)put('Batterie',t,1,HH,.42,0,1);continue}
    if(C){for(let i=0;i<sig;i+=2)put('Batterie',t+i,1,HH,.26,0,1);continue}
    const st=half?1:.5;for(let i=0;i<sig;i+=st)put('Batterie',t+i,.5,B?RD:HH,i%2===0?.42:.3,0,1);
    put('Batterie',t,1,K,.7,0,1);
    if(half){put('Batterie',t+2,1,B?SN:RIM,B?.6:.5,0,1);if(b%2)put('Batterie',t+3.5,.5,K,.42,0,1)}
    else{for(let i=1;i<sig;i+=2)put('Batterie',t+i,1,B?SN:RIM,.55,0,1);if(sig>=4)put('Batterie',t+2.5,.5,K,.5,0,1)}
    if(last&&sig>=4){put('Batterie',t+sig-1,.5,T1,.5,0,1);put('Batterie',t+sig-.5,.5,T2,.55,0,1)}}
  let pv=60;
  chords.forEach((c,i)=>{const s=S(c.t),C=calm(s.n),B=big(s.n),lo=28+mod(c.bass-28),nx=chords[i+1];
    if(!have.has('Basse')){if(c.d<3||C)put('Basse',c.t,c.d*.94,lo,.62,33);
      else for(let k=0;k<c.d-.01;k+=4){const L=Math.min(4,c.d-k),f=c.pcs.includes(mod(c.bass+7))?lo+7:lo;if(L<3){put('Basse',c.t+k,L*.9,lo,.6,33);continue}
        put('Basse',c.t+k,half?2.4:1.4,lo,.66,33);put('Basse',c.t+k+(half?2.5:2),half?1.4:1.8,k+4>=c.d&&nx&&B?f:lo,.5,33)}}
    if(!have.has('Cordes')){const vs=c.pcs.slice(0,4).map(p=>{let n=pv-6+mod(p-(pv-6));return n}).sort((a,b)=>a-b);pv=Math.max(56,Math.min(64,Math.round(vs.reduce((a,b)=>a+b,0)/vs.length)));
      for(const n of vs)put('Cordes',c.t,c.d*1.02,n,B?.42:C?.26:.32,48)}
    if(!have.has('Guitare')&&!C){const a=[...c.pcs.slice(0,3)].map(p=>52+mod(p-52)).sort((x,y)=>x-y),q=[a[0],a[1],a[2],a[0]+12,a[2],a[1]],st=half?1:.5;let j=0;for(let k=0;k<c.d-.01;k+=st,j++)put('Guitare',c.t+k,st*1.6,q[j%q.length],j%2?.26:.34,25)}
  });
  return ev;
}

/* ---------- le suiveur ---------- */
/* Le temps musical avance tout seul, mais ne dépasse jamais la prochaine note attendue du pianiste.
   Chaque note jouée recale la position et ajuste la vitesse du groupe. */
export class Follower{
  constructor(o){Object.assign(this,{ev:[],checks:[],from:0,end:0,bpm:()=>100,rate:1,wait:true,count:4,look:.09},o);
    this.pos=this.from-this.count;this.i=this.ev.findIndex(e=>e.t>=this.from-.001);if(this.i<0)this.i=this.ev.length;
    this.ci=this.checks.findIndex(c=>c.t>=this.from-.001);if(this.ci<0)this.ci=this.checks.length;this.f=1;this.n=0;this.sure=0;this.last=null;this.lm=null;this.held=false;this.hold=0;this.clicks=Math.ceil(this.pos);this.done=false}
  get speed(){return this.bpm(Math.max(this.from,this.pos))*this.rate*(this.wait?this.f:1)}
  get check(){return this.checks[this.ci]}
  step(ms){
    if(this.done)return;const dt=this.lm==null?0:Math.min(250,ms-this.lm);this.lm=ms;const T=this.speed/60000,c=this.wait?this.check:null;let np=this.pos+dt*T;
    const slack=this.sure>=2?.3:0,lim=c?c.t+slack:Infinity;this.held=np>=lim;if(this.held){const h0=this.hold;this.hold+=dt*T;np=Math.max(this.pos,Math.min(np,lim));if(Math.floor(this.hold+slack)>Math.floor(h0+slack)&&this.hold>.9)this.onhold?.()}else this.hold=0;
    this.pos=np;
    while(this.clicks<this.from&&this.clicks<=np+this.look*T*1000){this.onclick?.(Math.max(0,(this.clicks-np)/T/1000));this.clicks++}
    const to=np+this.look*T*1000;
    while(this.i<this.ev.length){const e=this.ev[this.i];if(e.t>to)break;if(c&&(slack?e.t>lim:e.t>c.t-.001))break;this.fire?.(e,Math.max(0,(e.t-np)/T/1000),e.d/T/1000);this.i++}
    this.ontick?.(np);
    if(np>=this.end&&!c){this.done=true;this.onend?.()}
  }
  /* le pianiste a joué ce qui était attendu ; renvoie faux si c'est bien trop tôt */
  play(ms){
    const c=this.check;if(!c||this.done)return false;const gap=c.t-this.pos,p=this.checks[this.ci-1],span=p?c.t-p.t:4,win=Math.min(c.same?.45:1.2,span*.6);if(gap>Math.max(.3,win))return false;let steady=true;
    if(this.last){const db=c.t-this.last.t,est=db/((ms-this.last.ms)/60000)/(this.bpm(c.t)*this.rate);if(db>=.9&&est>.25){const e=Math.max(.45,Math.min(1.5,est));steady=Math.abs(e/this.f-1)<.15;this.f+=(e-this.f)*(e<this.f*.6?.12:this.n++<2?.8:.4)}}
    this.sure=Math.abs(gap)<.35&&this.hold<.3&&steady?this.sure+1:0;this.last={t:c.t,ms};
    while(this.i<this.ev.length&&this.ev[this.i].t<c.t-.001)this.i++;
    this.pos=c.t;this.lm=ms;this.ci++;this.hold=0;this.held=false;this.step(ms);return true}
}
