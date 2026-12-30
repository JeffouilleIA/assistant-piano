/* Relais entre le téléphone, relié au piano, et le casque. Liaison directe WebRTC ; le serveur public PeerJS sert seulement à la mise en relation. */
const PRE='assistant-piano-jf-';
let lib;const peerjs=()=>lib??=new Promise((y,n)=>{if(window.Peer)return y(window.Peer);const s=document.createElement('script');s.src='./vendor/peerjs.min.js';s.onload=()=>y(window.Peer);s.onerror=()=>{lib=null;n(Error('chargement'))};document.head.append(s)});
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
export class Link{
  constructor(o){Object.assign(this,o);this.conns=new Set();this.piano=false;this.role=null;this.saved=mem('ap-casque')||'';this.code=mem('ap-code')||'';
    if(!/^\d{6}$/.test(this.code)){this.code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);mem('ap-code',this.code)}}
  send(m){for(const c of this.conns)if(c.open)try{c.send(m)}catch{}}
  tell(){if(this.role==='host')this.send({p:this.state()})}
  song(p){if(this.role==='host')this.send({s:{songs:{},packs:[p]}})}
  async peer(id){const P=await peerjs(),o={debug:0,...(window.PEER_OPTS||{})};return id?new P(id,o):new P(o)}
  async host(){
    if(this.role==='host'&&this.pr&&!this.pr.destroyed){this.onstatus(this.conns.size?'Casque relié.':'En attente du casque.');return}
    this.role='host';this.onstatus('Préparation du code…');
    try{const p=this.pr=await this.peer(PRE+this.code);
      p.on('open',()=>this.onstatus('En attente du casque.'));
      p.on('connection',c=>this.wire(c));
      p.on('disconnected',()=>{setTimeout(()=>{if(!p.destroyed)p.reconnect()},1500)});
      p.on('error',e=>{if(e.type==='unavailable-id'){this.onstatus('Ce code est déjà ouvert ailleurs. Ferme les autres pages, je réessaie…');p.destroy();setTimeout(()=>this.role==='host'&&this.host(),5000)}else if(e.type!=='peer-unavailable')this.onstatus('Liaison impossible pour le moment. Vérifie le Wi-Fi. ('+e.type+')')});
    }catch{this.role=null;this.onstatus('Liaison impossible. Vérifie la connexion internet.')}
  }
  async join(code){
    this.role='casque';this.saved=code;mem('ap-casque',code);clearTimeout(this.tm);this.pr?.destroy();for(const c of this.conns)c.close();this.conns.clear();this.onstatus('Recherche du téléphone…');
    const again=(t,ms=4000)=>{this.onstatus(t);clearTimeout(this.tm);this.tm=setTimeout(()=>this.role==='casque'&&this.saved===code&&![...this.conns].some(c=>c.open)&&this.join(code),ms)};
    try{const p=this.pr=await this.peer();
      p.on('open',()=>{const c=p.connect(PRE+code,{reliable:true});this.wire(c,()=>again('Liaison perdue avec le téléphone. Je réessaie…',1500))});
      p.on('error',e=>again(e.type==='peer-unavailable'?"Téléphone introuvable. Ouvre la page sur le téléphone et affiche le code. Je réessaie…":'Liaison impossible pour le moment. Je réessaie… ('+e.type+')'));
    }catch{again('Liaison impossible. Vérifie la connexion internet. Je réessaie…')}
  }
  wire(c,lost){
    const up=()=>{this.conns.add(c);if(this.role==='host'){c.send({p:this.state()});c.send({s:this.songs()});this.onstatus('Casque relié.')}else this.onstatus('Relié au téléphone.')};
    c.open?up():c.on('open',up);
    c.on('data',d=>{if(!d||typeof d!=='object')return;
      if(this.role==='host'){if(Array.isArray(d.m)&&d.m.length<4&&d.m.every(Number.isInteger))this.onmidi(d.m)}
      else{if('p' in d){this.piano=!!d.p;this.onstatus(this.piano?'Relié au téléphone, piano connecté.':"Relié au téléphone. Le piano n'est pas encore connecté au téléphone.")}
        if(Array.isArray(d.n))this.onnote(d.n);if(d.s)this.onsongs(d.s)}});
    const down=()=>{if(!this.conns.delete(c)&&!lost)return;this.piano=false;this.role==='host'?this.onstatus('Casque déconnecté. En attente…'):lost?.()};
    c.on('close',down);c.on('iceStateChanged',s=>{if(s==='failed'||s==='disconnected'&&this.role==='casque'){setTimeout(()=>{if(['failed','disconnected'].includes(c.peerConnection?.iceConnectionState))c.close()},2500)}});
  }
}
