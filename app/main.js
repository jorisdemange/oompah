{
const _probe={};function cssCol(v){let el=_probe[v];if(!el){el=_probe[v]=document.createElement('i');el.style.cssText='position:absolute;width:0;height:0;overflow:hidden;color:var('+v+')';document.body.appendChild(el)}return getComputedStyle(el).color}
const COLORS=['#D97757','#E0AE3A','#55B07A','#4E92D8','#A27DE0','#E06D9A','#8FA3A8','#C2BD52'];
const NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const nn=p=>NAMES[((p%12)+12)%12]+(Math.floor(p/12)-1);
const FRN=['do','do♯','ré','mi♭','mi','fa','fa♯','sol','la♭','la','si♭','si'];
const nnD=p=>LANG==='fr'?FRN[((p%12)+12)%12]+(Math.floor(p/12)-2):nn(p);
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const I18N={
fr:{zoomLbl:'Mesures visibles',auto:'Auto',dockAria:'Lecture',posAria:'Position',h1:'Oompah',loading:'Chargement de l’arrangement à six voix…',open:'Ouvrir MIDI',langAria:'Langue',tabsAria:'Fichiers MIDI ouverts',playerAria:'Lecteur',
bpmAt:'bpm à',lyrTitle:'Paroles : quel prénom est chanté ici',editTitle:'Déplacer et supprimer des notes (P)',editBtn:'Modifier',markTitle:'Marquer des notes à envoyer à Claude (C)',markBtn:'Marquer',
ehint:'Glissez une note vers le haut ou le bas pour changer sa hauteur, sur le côté pour la déplacer dans le temps (vous l’entendez pendant le glissement). Maintenez Maj (ou Cmd) en cliquant ou en traçant un cadre pour ajouter à la sélection, même entre des mesures éloignées (maintenez Espace pour vous déplacer). Les flèches ajustent, Suppr efface, Cmd+Z annule.',
lyrHint:'Paroles : glissez sur la bande des paroles au-dessus des notes, puis choisissez',lyrKeys:'(ou tapez sa première lettre)',demoTitle:'Démo',newVersion:'{file} ouverte · {n} changement(s) depuis {prev}',sameNotes:'{file} ouverte · mêmes notes que {prev}',versions:'Versions',verAria:'Version {v}, choisir une autre version',verOrig:'Original',cmp:'Comparer',cmpAria:'Comparer avec la version précédente',cmpWith:'Comparer avec {v}',cmpNone:'Aucune version précédente',cmpPrev:'Changement précédent',cmpNext:'Changement suivant',cmpShow:'Voir',feedbackUpdated:'Retours mis à jour par l’agent',savedAs:'Enregistrée : {file}',emptyFolder:'Aucun fichier MIDI dans ce dossier : ouvrez-en un, ou demandez-en un à votre agent.',saveVer:'Enregistrer une nouvelle version',undo:'Annuler',redo:'Rétablir',copyCh:'Copier les modifications',copyChN:'Copier les modifications ({n})',reset:'Tout réinitialiser',resetSure:'Cliquez encore pour réinitialiser',
changesAria:'Texte des modifications',selHint:'Cliquez sur une note ou tracez un cadre sur la grille pour sélectionner ; maintenez Maj (ou Cmd) pour en ajouter. Échap efface la sélection.',mcomPh:'Que faut-il changer ? ex. : devrait descendre à mi♭',mcomAria:'Commentaire pour cette marque',
madd:'Ajouter la marque',mcopy:'Copier toutes les marques',mclear:'Effacer les marques',mclearSure:'Cliquez encore pour effacer',marksAria:'Texte des marques',homeAria:'Retour au début',play:'Lecture',pause:'Pause',
metro:'Clic',count:'Décompte',tempo:'Tempo',slower:'Plus lent',faster:'Plus rapide',semi:'½ ton',zoomShort:'Zoom',loopFrom:'Boucle : première mesure',loopTo:'Boucle : dernière mesure',mvolAria:'Volume du clic',loop:'Boucle',bars:'mesures',to:'à',speed:'Vitesse',key:'Tonalité',tdn:'Transposer vers le bas',tup:'Transposer vers le haut',sound:'Son',soft:'Doux',bright:'Anche',pure:'Pur',rollH:'Hauteur de la grille',
voices:'Voix',vHide:'Masquer le panneau des voix',sUnpin:'Détacher les réglages de la colonne',sPin:'Épingler les réglages dans la colonne',vPin:'Épingler les voix à côté de la grille',secPlay:'Lecture',secView:'Affichage',secLang:'Langue',voicesHint:'M coupe, S isole, F met en avant (plusieurs voix possibles). La grande lettre est la note qui sonne.',
note:'Tapez un BPM pour régler le tempo exact. Cliquez sur la grille pour y sauter, ou faites-la glisser pour parcourir le morceau. Isoler une voix zoome la grille sur ses notes. Déposez un fichier .mid n’importe où sur la page : chaque fichier s’ouvre dans son propre onglet, et changer d’onglet vous garde à la même mesure, même pendant la lecture.',
drop:'Déposez votre fichier MIDI',countin:'décompte',barbeat:'mesure.temps',vName:'Nom de la voix {n}',octDown:'Une octave plus bas',octUp:'Une octave plus haut',focusTitle:'Mettre en avant : cette voix fort, les autres en retrait',muteTitle:'Couper cette voix',soloTitle:'Isoler : n’entendre que cette voix (plusieurs possibles)',more:'Réglages',helpAria:'Infos et raccourcis',helpTitle:'Infos et raccourcis (?)',tipsTitle:'Astuces',about:'Un lecteur pour répéter un arrangement MIDI à plusieurs voix. Chaque voix a sa couleur sur la grille : écoutez-les ensemble ou une par une, ralentissez, transposez et bouclez un passage. Ouvrez ou déposez n’importe quel fichier .mid pour l’essayer. Lancé avec oompah sur un dossier, il suit ce dossier : votre agent IA (Claude Code, Codex) lit vos repères et y enregistre les nouvelles versions, qui s’ouvrent ici d’elles-mêmes.',ksTitle:'Raccourcis clavier',close:'Fermer',carryN:'{n} modifications reprises de {v}.',carryN1:'1 modification reprise de {v}.',carryLost:'{m} ne correspondent plus à aucune note.',carryLost1:'1 ne correspond plus à aucune note.',carryNone:'Les modifications de {v} ne correspondent plus à aucune note.',carryCopy:'Copier celles-ci',carryHead:'Modifications de {v} qui ne correspondent plus ({m}) :',focusAria:'Mettre en avant la voix {n}',vVol:'Volume de la voix {n}',
sub:'{v} voix · {b} mesures',dur:'{d} · {bpm} bpm',copy:'Copier',removeMark:'Retirer la marque {n}',copied:'Copié. Collez-le dans la conversation.',copyBlocked:'Copie bloquée ici : le texte est sélectionné ci-dessous, appuyez sur Cmd+C.',noMarks:'Aucune marque pour l’instant.',
nothingUndo:'Rien à annuler',undone:'Annulé',nothingRedo:'Rien à rétablir',redone:'Rétabli',moved:n=>n>1?`${n} notes déplacées`:'1 note déplacée',deleted:n=>n>1?`${n} notes supprimées`:'1 note supprimée',lyrSet:'{name} sur {r}',noChanges:'Aucune modification pour l’instant.',
resetDone:'Retour à l’original. Annuler ramène vos modifications.',midiNotLoaded:'Le lecteur MIDI ne s’est pas chargé. Vérifiez votre connexion et rechargez.',readErr:'Impossible de lire ce fichier :',closeTab:'Fermer {t}',noNotes:'Ce fichier ne contient aucune note.'},
en:{zoomLbl:'Bars shown',auto:'Auto',dockAria:'Playback',posAria:'Position',h1:'Oompah',loading:'Loading the six-voice arrangement…',open:'Open MIDI',langAria:'Language',tabsAria:'Open MIDI files',playerAria:'Player',
bpmAt:'bpm at',lyrTitle:'Lyrics: which name is sung here',editTitle:'Move and delete notes (P)',editBtn:'Edit',markTitle:'Mark notes to send to Claude (C)',markBtn:'Mark',
ehint:'Drag a note up or down to change its pitch, sideways to move it in time (you hear it as you drag). Hold Shift (or Cmd) while clicking or dragging a box to add to the selection, even across distant bars (hold Space to move around). Arrow keys nudge, Delete removes, Cmd+Z undoes.',lyrHint:'Lyrics: drag across the lyrics strip above the notes, then pick',lyrKeys:'(or type its first letter)',demoTitle:'Demo',newVersion:'{file} opened · {n} change(s) since {prev}',sameNotes:'{file} opened · same notes as {prev}',versions:'Versions',verAria:'Version {v}, choose another version',verOrig:'Original',cmp:'Compare',cmpAria:'Compare with the previous version',cmpWith:'Compare with {v}',cmpNone:'No previous version',cmpPrev:'Previous change',cmpNext:'Next change',cmpShow:'Show',feedbackUpdated:'Feedback updated by the agent',savedAs:'Saved as {file}',emptyFolder:'No MIDI file in this folder yet: open one, or ask your agent for one.',saveVer:'Save as new version',undo:'Undo',redo:'Redo',copyCh:'Copy changes',copyChN:'Copy changes ({n})',reset:'Reset all',resetSure:'Click again to reset',
changesAria:'Changes text',selHint:'Click a note or drag a box on the roll to select; hold Shift (or Cmd) to add more. Esc clears the selection.',mcomPh:'What should change? e.g. should go down to E♭',mcomAria:'Comment for this mark',
madd:'Add mark',mcopy:'Copy all marks',mclear:'Clear marks',mclearSure:'Click again to clear',marksAria:'Marks text',homeAria:'Back to start',play:'Play',pause:'Pause',
metro:'Click',count:'Count-in',tempo:'Tempo',slower:'Slower',faster:'Faster',semi:'st',zoomShort:'Zoom',loopFrom:'Loop from bar',loopTo:'Loop to bar',mvolAria:'Click volume',loop:'Loop',bars:'bars',to:'to',speed:'Speed',key:'Key',tdn:'Transpose down',tup:'Transpose up',sound:'Sound',soft:'Soft',bright:'Reedy',pure:'Pure',rollH:'Roll height',
voices:'Voices',vHide:'Hide the voices panel',sUnpin:'Unpin the settings from the column',sPin:'Pin the settings in the column',vPin:'Pin the voices beside the roll',secPlay:'Playback',secView:'View',secLang:'Language',voicesHint:'M mutes, S solos, F focuses (several voices at once). The big letter is the note sounding now.',note:'Type a BPM to set the exact tempo. Click the roll to jump. Soloing a voice zooms the roll to that voice\'s notes. Drop a .mid file anywhere on the page. Each file opens in its own tab, and switching tabs keeps you at the same bar, even while playing.',drop:'Drop your MIDI file',countin:'count-in',barbeat:'bar.beat',vName:'Voice {n} name',octDown:'Octave down',octUp:'Octave up',focusTitle:'Focus: this voice loud, the others quiet',muteTitle:'Mute this voice',soloTitle:'Solo: hear only this voice (several allowed)',more:'Settings',helpAria:'Info and shortcuts',helpTitle:'Info and shortcuts (?)',tipsTitle:'Tips',about:'A player for rehearsing multi-voice MIDI arrangements. Each voice has its own colour on the roll: hear them together or one at a time, slow down, transpose and loop a passage. Open or drop any .mid file to try it. Started with oompah on a folder, it follows that folder: your AI agent (Claude Code, Codex) reads your marks and saves new versions there, and they open here by themselves.',ksTitle:'Keyboard shortcuts',close:'Close',carryN:'{n} edits carried over from {v}.',carryN1:'1 edit carried over from {v}.',carryLost:'{m} no longer match any note.',carryLost1:'1 no longer matches any note.',carryNone:'The edits from {v} no longer match any note.',carryCopy:'Copy those',carryHead:'Edits to {v} that no longer match ({m}):',focusAria:'Focus voice {n}',vVol:'Voice {n} volume',
sub:'{v} voices · {b} bars',dur:'{d} · {bpm} bpm',copy:'Copy',removeMark:'Remove mark {n}',copied:'Copied. Paste it into the chat.',copyBlocked:'Copy blocked here: the text is selected below, press Cmd+C.',noMarks:'No marks yet.',
nothingUndo:'Nothing to undo',undone:'Undone',nothingRedo:'Nothing to redo',redone:'Redone',moved:n=>`Moved ${n} note${n>1?'s':''}`,deleted:n=>`Deleted ${n} note${n>1?'s':''}`,lyrSet:'{name} on {r}',noChanges:'No changes yet.',
resetDone:'Back to the original. Undo brings your edits back.',midiNotLoaded:'The MIDI reader did not load. Check your connection and reload.',readErr:'Couldn’t read that file:',closeTab:'Close {t}',noNotes:'That file has no notes in it.'}};
let LANG='fr';try{const v=localStorage.getItem('lang');if(v==='en'||v==='fr')LANG=v}catch(_){}
function t(k,v={}){const x=I18N[LANG][k]??I18N.en[k]??k;if(typeof x==='function')return x(v.n);return String(x).replace(/\{(\w+)\}/g,(_,a)=>v[a]??'')}
const tt=t;
function applyLang(){document.documentElement.lang=LANG;
  document.querySelectorAll('[data-i18n]').forEach(el=>{if(el.id==='sub'&&song)return;el.textContent=t(el.dataset.i18n)});
  document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-title]').forEach(el=>el.title=t(el.dataset.i18nTitle));
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>el.placeholder=t(el.dataset.i18nPh));
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===LANG));if(typeof renderKS==='function'&&!$('#keysheet').hidden)renderKS();
  if(song)showCarry();if(song){$('#ftitle').textContent=song.name||song.title||'';$('#sub').innerHTML=song.title?`<span>${t('sub',{v:song.tracks.length,b:song.bars.length})}</span><span class="dsep"> · </span><span id="durTxt"></span>`:$('#sub').innerHTML;showDur();renderTracks();renderTabs();renderMarks();showSel();editInfo();ui();cmpUI();if(window.OOMPAH)OOMPAH.versionUI();update()}}

let song=null,rate=1,transpose=0,countIn=true,metroOn=true,loopOn=false,loopA=1,loopB=4,timbre='soft',metroVol=0.6;
let pos=0,playing=false,ctx=null,master,metroGain,tg=[],segs=[],schedPos=0,idx=[],bIdx=0,timer=null,beatQ=[],lit=null,view={x0:0,win:6};
const voices=new Set();let focus=new Set(),savedVols=null;let markOn=false,sel=new Set(),selBox=null,drag=null,marks=[];let editOn=false,esel=new Set(),edrag=null,hoverQ=null;

function demo(){
  const bt=60/144,CH={Dm:{r:50,pah:[57,62,65],pc:[2,5,9]},A7:{r:45,pah:[55,61,64],pc:[9,1,4,7]},Gm:{r:43,pah:[55,58,62],pc:[7,10,2]}};
  const prog=['Dm','Dm','A7','A7','A7','A7','Dm','Dm','Dm','Dm','Gm','Gm','Dm','A7','Dm','Dm'];
  const mel=[69,74,73,76,79,76,74,69,69,77,79,74,77,73,74,74];
  const below=(p,pc,g)=>{for(let m=p-g;m>p-14;m--)if(pc.includes(((m%12)+12)%12))return m;return p-g};
  const T=[[],[],[],[],[],[]];
  prog.forEach((k,i)=>{const c=CH[k],t0=i*3*bt,m=mel[i];
    if(i%2){T[0].push({p:m,t:t0,d:2*bt*.95,v:.8},{p:below(m,c.pc,1),t:t0+2*bt,d:bt*.9,v:.7})}else T[0].push({p:m,t:t0,d:3*bt*.95,v:.8});
    T[1].push({p:below(m,c.pc,3),t:t0,d:3*bt*.95,v:.6});
    [1,2].forEach(b=>c.pah.forEach((p,j)=>T[4-j].push({p,t:t0+b*bt,d:bt*.6,v:.55})));
    T[5].push({p:c.r,t:t0,d:bt*.9,v:.8});
  });
  const names=['Lead melody','Countermelody','Pah high','Pah middle','Pah low','Oom bass'];
  const beats=[],bars=[];for(let i=0;i<16;i++){bars.push(i*3*bt);for(let k=0;k<3;k++)beats.push({t:(i*3+k)*bt,down:!k,bar:i+1,b:k+1,num:3})}
  return mk({title:null,bpm:144,dur:48*bt,beats,bars,tracks:T.map((n,i)=>({name:names[i],notes:n}))});
}
function mk(s){
  s.tracks.forEach((t,i)=>{t.notes.sort((a,b)=>a.t-b.t);t.notes.forEach((n,k)=>n.id=k);t.orig=t.notes.map(n=>({...n}));t.color=COLORS[i%COLORS.length];t.mute=!!t.drum;t.solo=false;t.vol=.8;t.oct=0;
    t.lo=Math.min(...t.notes.map(n=>n.p));t.hi=Math.max(...t.notes.map(n=>n.p))});
  return s;
}
function fromMidi(m,title){
  const h=m.header,ppq=h.ppq,ts=(h.timeSignatures||[]).slice().sort((a,b)=>a.ticks-b.ticks);
  const tsAt=t=>{let r=ts.length?ts[0].timeSignature:[3,4];for(const x of ts){if(x.ticks<=t)r=x.timeSignature;else break}return r};
  const end=Math.max(m.durationTicks,ppq),beats=[],bars=[];let t=0,bar=0,b=0,cur=null,guard=0;
  while(t<=end&&guard++<40000){const s=tsAt(t);if(s!==cur){b=0;cur=s}const num=s[0]||3,den=s[1]||4;
    if(b===0){bar++;bars.push(h.ticksToSeconds(t))}beats.push({t:h.ticksToSeconds(t),down:b===0,bar,b:b+1,num});b=(b+1)%num;t+=ppq*4/den}
  const tracks=m.tracks.filter(tr=>tr.notes.length).map((tr,i)=>({name:(tr.name||'').trim()||(tr.instrument&&tr.instrument.name)||'Track '+(i+1),drum:tr.channel===9,
    notes:tr.notes.map(n=>({p:n.midi,t:n.time,d:n.duration,v:n.velocity,q:n.ticks/ppq,len:n.durationTicks/ppq}))}));
  tracks.forEach(x=>x.src=x.name);
  if(!tracks.length)throw new Error(tt('noNotes'));
  return mk({title,bpm:Math.round((h.tempos[0]&&h.tempos[0].bpm)||120),dur:m.duration,beats,bars,tracks,secAt:q=>h.ticksToSeconds(q*ppq)});
}

/* audio */
function ensureCtx(){if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();master=ctx.createGain();master.gain.value=.8;
  const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination);metroGain=ctx.createGain();metroGain.connect(master);applyMetro()}
function buildGains(){if(!ctx)return;tg.forEach(g=>g.disconnect());tg=song.tracks.map(()=>{const g=ctx.createGain();g.gain.value=0;g.connect(master);return g});applyGains()}
function applyGains(){const any=song.tracks.some(t=>t.solo);song.tracks.forEach((t,i)=>{t.on=any?t.solo:!t.mute;if(tg[i])tg[i].gain.setTargetAtTime(t.on?t.vol:0,ctx.currentTime,.015)});renderStates();draw()}
function applyMetro(){if(metroGain)metroGain.gain.setTargetAtTime(metroOn?metroVol:0,ctx.currentTime,.01)}
function tone(i,p,t,d,v){
  const o=ctx.createOscillator(),g=ctx.createGain(),f=440*2**((p-69)/12);o.frequency.value=f;
  if(timbre==='bright'){o.type='sawtooth';const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(5000,f*4);o.connect(lp);lp.connect(g)}
  else{o.type=timbre==='pure'?'sine':'triangle';o.connect(g)}
  const pk=(timbre==='bright'?.11:.19)*(.5+v*.5),off=t+Math.max(d,.05);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.015);g.gain.setTargetAtTime(pk*.7,t+.015,.2);g.gain.setTargetAtTime(0,off,.025);
  g.connect(tg[i]);o.start(t);o.stop(off+.2);const vc={o,g};voices.add(vc);o.onended=()=>{voices.delete(vc);g.disconnect()};
}
function click(t,down,force){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=down?1760:1100;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(down?.6:.4,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.05);
  o.connect(g);if(force){const fg=ctx.createGain();fg.gain.value=Math.max(metroVol,.4);g.connect(fg);fg.connect(master)}else g.connect(metroGain);o.start(t);o.stop(t+.07);clicks.add(o);o.onended=()=>clicks.delete(o)}
const clicks=new Set();
function hush(){const n=ctx?ctx.currentTime:0;clicks.forEach(o=>{try{o.stop(n)}catch(e){}});clicks.clear();voices.forEach(v=>{try{v.g.gain.cancelScheduledValues(n);v.g.gain.setTargetAtTime(0,n,.01);v.o.stop(n+.06)}catch(e){}});voices.clear()}

/* transport */
const lb=(a,p)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].t<p)lo=m+1;else hi=m}return lo};
const ctxOf=p=>{const s=segs[segs.length-1];return s.c+(p-s.p)/rate};
function curPos(){if(!playing)return pos;const n=ctx.currentTime;let s=segs[0];for(const x of segs)if(x.c<=n)s=x;return n<s.c?s.p:s.p+(n-s.c)*rate}
const loopRange=()=>{const A=song.bars[Math.min(loopA,song.bars.length)-1]||0,B=loopB<song.bars.length?song.bars[loopB]:song.dur;return[A,B]};
let unlocked=false;
function unlockIOS(){
  if(unlocked)return;unlocked=true;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
    w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
    const el=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));el.loop=true;el.setAttribute('playsinline','');const pr=el.play();if(pr&&pr.catch)pr.catch(()=>{});}catch(e){}
  try{const s=ctx.createBufferSource();s.buffer=ctx.createBuffer(1,1,22050);s.connect(ctx.destination);s.start(0)}catch(e){}
}
function start(withCount){
  ensureCtx();unlockIOS();ctx.resume();if(tg.length!==song.tracks.length)buildGains();hush();beatQ=[];
  const now=ctx.currentTime;let lead=.08;
  if(withCount&&countIn){const bi=Math.min(lb(song.beats,pos-1e-6),song.beats.length-1),b=song.beats[bi],nx=song.beats[bi+1],spb=(nx?nx.t-b.t:60/song.bpm)/rate;
    const CB=2,tot=CB*b.num;for(let k=0;k<tot;k++){click(now+lead+k*spb,k%b.num===0,true);beatQ.push({c:now+lead+k*spb,b:k%b.num+1,num:b.num,count:true,left:tot-k})}lead+=tot*spb}
  segs=[{c:now+lead,p:pos}];schedPos=pos;idx=song.tracks.map(t=>lb(t.notes,pos-1e-6));bIdx=lb(song.beats,pos-1e-6);
  playing=true;clearInterval(timer);timer=setInterval(tick,25);tick();ui();requestAnimationFrame(frame);
}
function stop(){if(!playing)return;pos=curPos();playing=false;clearInterval(timer);hush();beatQ=[];lit=null;ui();update()}
function sched(a,b){
  song.tracks.forEach((tr,i)=>{const N=tr.notes;while(idx[i]<N.length&&N[idx[i]].t<b){const n=N[idx[i]++];if(n.t>=a-1e-6)tone(i,n.p+transpose+tr.oct*12,ctxOf(n.t),n.d/rate,n.v)}});
  const B=song.beats;while(bIdx<B.length&&B[bIdx].t<b){const x=B[bIdx++];if(x.t>=a-1e-6){const c=ctxOf(x.t);click(c,x.down,false);beatQ.push({c,b:x.b,num:x.num})}}
}
function tick(){
  const hc=ctx.currentTime+.15;let s=segs[segs.length-1],h=s.p+(hc-s.c)*rate;if(h<schedPos)return;
  const[A,B]=loopRange();
  if(loopOn&&B>A&&s.p<B&&h>=B){sched(schedPos,B);segs.push({c:ctxOf(B),p:A});if(segs.length>4)segs.shift();schedPos=A;
    idx=song.tracks.map(t=>lb(t.notes,A-1e-6));bIdx=lb(song.beats,A-1e-6);s=segs[segs.length-1];h=s.p+(hc-s.c)*rate}
  sched(schedPos,h);schedPos=h;
  if(curPos()>song.dur+.4){stop();pos=0;update()}
}
function seekTo(p){p=Math.max(0,Math.min(song.dur,p));if(playing){hush();pos=p;start(false)}else{pos=p;update()}}
// ← / → : jump one bar back / forward (in Edit mode they still nudge selected notes)
document.addEventListener('keydown',e=>{if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||typing(e.target)||e.metaKey||e.ctrlKey||e.altKey||(editOn&&esel.size)||!song)return;
  e.preventDefault();const cur=playing?curPos():pos,B=song.bars;let p;
  if(e.key==='ArrowRight'){p=B.find(b=>b>cur+.05);if(p===undefined)p=song.dur}else{const prev=B.filter(b=>b<cur-(playing?.35:.05));p=prev.length?prev[prev.length-1]:0}
  seekTo(p)});
function restartIfPlaying(){if(playing){pos=curPos();start(false)}}

/* view */
function frame(){if(!playing)return;const n=ctx.currentTime;while(beatQ.length&&beatQ[0].c<=n)lit=beatQ.shift();update();requestAnimationFrame(frame)}
function update(){
  const p=curPos();$('#seek').value=p;{const f=x=>{x=Math.max(0,Math.round(x));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};$('#dockTime').textContent=f(p/rate)+' / '+f(song.dur/rate)}
  const bi=Math.max(0,lb(song.beats,p+1e-4)-1),b=song.beats[bi]||{bar:1,b:1,num:3};
  const L=lit&&lit.count?lit:null;
  $('#pos').innerHTML=L?`${L.left}<small>${t('countin')}</small>`:`${b.bar}.${b.b}<small>${t('barbeat')}</small>`;
  const num=L?L.num:b.num,ls=$('#lights');if(ls.children.length!==num)ls.innerHTML='<i></i>'.repeat(num);
  [...ls.children].forEach((el,k)=>{const on=playing&&lit&&lit.b===k+1;el.className=(on?'on':'')+(on&&k===0?' d':'')+(on&&L?' c':'')});
  song.tracks.forEach((tr,i)=>{const N=tr.notes;let j=lb(N,p+1e-4)-1,hit=null;for(let k=0;k<24&&j>=0;k++,j--){const n=N[j];if(n.t<=p&&n.t+n.d>p){if(!hit||n.p>hit.p)hit=n}}
    const el=document.querySelector(`[data-i="${i}"] .now`);if(el)el.textContent=hit?nnD(hit.p+transpose+tr.oct*12):'·'});
  draw(p);
}
function draw(pp){
  if(!song)return;const cv=$('#roll'),W=cv.clientWidth,H=cv.clientHeight,r=devicePixelRatio||1;
  if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
  const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H);
  const cs=getComputedStyle(document.body),ink=cs.color,line=cs.getPropertyValue('--line').trim()||'#888';
  const p=pp==null?curPos():pp,barDur=(song.bars[1]-song.bars[0])||2,win=zoomBars?barDur*zoomBars:Math.max(3,barDur*W/190),x0=p-win*.2;view={x0,win};
  const X=t=>(t-x0)/win*W;let lo=99,hi=40;const vis=song.tracks.filter(t=>t.on!==false);(vis.length?vis:song.tracks).forEach(t=>{lo=Math.min(lo,t.lo+t.oct*12);hi=Math.max(hi,t.hi+t.oct*12)});
  const D=cmpDiff();if(D)D.items.forEach(({i,ghost:g})=>{const tr=song.tracks[i];if(g&&tr.on!==false){lo=Math.min(lo,g.p+tr.oct*12);hi=Math.max(hi,g.p+tr.oct*12)}});lo+=transpose-1;hi+=transpose+1;
  const top=24,rh=(H-top-4)/(hi-lo+1),Y=q=>top+(hi-q)*rh;view={x0,win,lo,hi,top,rh,W};
  for(let q=lo;q<=hi;q++){if([1,3,6,8,10].includes(((q%12)+12)%12)){c.fillStyle=line;c.globalAlpha=.13;c.fillRect(0,Y(q),W,rh)}}
  const hov=hoverQ!=null&&(markOn||editOn)&&hoverQ>=lo&&hoverQ<=hi;if(hov){c.fillStyle=ink;c.globalAlpha=.07;c.fillRect(0,Y(hoverQ),W,rh)}
  c.globalAlpha=1;
  if(loopOn){const[A,B]=loopRange();c.fillStyle='#D97757';c.globalAlpha=.1;c.fillRect(X(A),0,X(B)-X(A),H);c.globalAlpha=1}
  c.font='600 12px Inter,sans-serif';c.textBaseline='middle';
  song.bars.forEach((t,i)=>{const x=X(t);if(x<-40||x>W+4)return;c.strokeStyle=line;c.lineWidth=1;c.beginPath();c.moveTo(x+.5,top-6);c.lineTo(x+.5,H);c.stroke();c.fillStyle=ink;c.globalAlpha=.6;c.fillText(String(i+1),x+5,12);c.globalAlpha=1});
  const order=song.tracks.map((t,i)=>i).sort((a,b)=>song.tracks[a].on-song.tracks[b].on);
  const items=[];order.forEach(i=>{const tr=song.tracks[i],N=tr.notes,sh=transpose+tr.oct*12;
    for(let j=Math.max(0,lb(N,x0-8));j<N.length&&N[j].t<x0+win;j++)items.push({i,j,n:N[j],q:N[j].p+sh,on:tr.on!==false,k:1,ix:0})});
  const byQ={};items.forEach(it=>{if(it.on)(byQ[it.q]=byQ[it.q]||[]).push(it)});
  Object.values(byQ).forEach(g=>{if(g.length<2)return;g.forEach(a=>{const ts=[...new Set(g.filter(b=>b.n.t<a.n.t+a.n.d-1e-6&&a.n.t<b.n.t+b.n.d-1e-6).map(b=>b.i))].sort((x,y)=>x-y);ts.sort((x,y)=>prio(y)-prio(x));a.k=ts.length;a.ix=ts.indexOf(a.i)})});
  const S=6,box=it=>{const n=it.n,f=it.k>1?it.ix:0;return{x:X(n.t)+f*3,w:Math.max(3,n.d/win*W-2),y:Y(it.q)+.5+Math.min(f*2,rh*.35),h:Math.max(3,rh-1)}},
    path=b=>{c.beginPath();c.roundRect?c.roundRect(b.x,b.y,b.w,b.h,Math.min(4,b.h/2)):c.rect(b.x,b.y,b.w,b.h)};
  items.sort((a,b)=>(a.on-b.on)||(prio(a.i)-prio(b.i)));const paper=cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'?cs.backgroundColor:'#fff';
  // comparing: a dashed outline where a note was, the rest quieter, a ring around what's new
  if(D){c.lineWidth=1.5;c.setLineDash([4,3]);D.items.forEach(({i,ghost:g})=>{const tr=song.tracks[i];if(!g||tr.on===false||g.t>x0+win||g.t+g.d<x0)return;
    path({x:X(g.t)+1,w:Math.max(3,g.d/win*W-4),y:Y(g.p+transpose+tr.oct*12)+1.5,h:Math.max(3,rh-3)});c.strokeStyle=tr.color;c.globalAlpha=.9;c.stroke()});c.setLineDash([]);c.globalAlpha=1}
  const isNew=it=>D&&D.ids[it.i].has(it.n.id);
  items.forEach(it=>{const n=it.n,act=n.t<=p&&n.t+n.d>p;it.b=box(it);it.act=act;if(it.on){c.globalAlpha=1;c.fillStyle=paper;path(it.b);c.fill();if(it.k>1&&it.ix<it.k-1){c.strokeStyle=paper;c.lineWidth=2;c.stroke()}}c.fillStyle=song.tracks[it.i].color;c.globalAlpha=it.on?(act||isNew(it)?1:(.3+.55*song.tracks[it.i].vol)*(D?.5:1)):.14;path(it.b);c.fill()});
  const bg=cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'?cs.backgroundColor:'#fff';
  if(D)items.forEach(it=>{if(!it.on||!isNew(it))return;const b=it.b;path({x:b.x-3,y:b.y-3,w:b.w+6,h:b.h+6});c.globalAlpha=1;c.strokeStyle=paper;c.lineWidth=5;c.stroke();c.strokeStyle=song.tracks[it.i].color;c.lineWidth=2;c.stroke();path(b);c.fillStyle=song.tracks[it.i].color;c.fill()});
  items.forEach(it=>{path(it.b);
      if(it.act&&it.on&&playing){c.globalAlpha=.9;c.strokeStyle=ink;c.lineWidth=1.5;c.stroke()}
      if(sel.has(it.i+':'+it.j)){c.globalAlpha=1;c.strokeStyle=ink;c.lineWidth=2.5;c.stroke()}
      if(esel.has(it.n)){c.globalAlpha=1;c.strokeStyle=ink;c.lineWidth=3;c.stroke()}});
  c.globalAlpha=1;c.lineWidth=3;c.strokeStyle=cs.backgroundColor||'#fff';if(rh>=10){c.font=`600 ${Math.min(13,Math.max(10,rh*.7))}px Inter,sans-serif`;for(let q=lo;q<=hi;q++){if(hov&&q===hoverQ)continue;const t=nnD(q),y=Y(q)+rh/2;c.strokeText(t,4,y);c.fillStyle=ink;c.fillText(t,4,y)}}
  if(hov){c.font='800 14px Inter,sans-serif';const t=nnD(hoverQ),y=Y(hoverQ)+rh/2;c.strokeText(t,4,y);c.fillStyle='#D97757';c.fillText(t,4,y)}
  if(selBox){const y1=Y(selBox.qb),y2=Y(selBox.qa)+rh;c.fillStyle=ink;c.globalAlpha=.07;c.fillRect(X(selBox.ta),y1,X(selBox.tb)-X(selBox.ta),y2-y1);c.globalAlpha=1}
  if(edrag&&edrag.mode==='box'&&edrag.moved){c.setLineDash([5,4]);c.strokeStyle=ink;c.lineWidth=1.5;c.strokeRect(Math.min(edrag.x0,edrag.x1),Math.min(edrag.y0,edrag.y1),Math.abs(edrag.x1-edrag.x0),Math.abs(edrag.y1-edrag.y0));c.setLineDash([])}
  if(drag&&drag.moved){c.setLineDash([5,4]);c.strokeStyle=ink;c.lineWidth=1.5;c.strokeRect(Math.min(drag.x0,drag.x1),Math.min(drag.y0,drag.y1),Math.abs(drag.x1-drag.x0),Math.abs(drag.y1-drag.y0));c.setLineDash([])}
  const px=X(p);c.fillStyle='#D97757';c.fillRect(px-1,0,2,H);
  c.beginPath();c.moveTo(px-6,0);c.lineTo(px+6,0);c.lineTo(px,8);c.fill();
  drawLyr(p);
}
function renderTracks(){
  $('#tracks').innerHTML=song.tracks.map((t,i)=>`<div class="trk" data-i="${i}" style="--c:${t.color}">
    <span class="chip"></span><input class="tname" value="${esc(t.name)}" aria-label="${tt('vName',{n:i+1})}">
    <span class="rng">${nnD(t.lo)}–${nnD(t.hi)}</span><b class="now">·</b>
    <span class="ms"><button data-a="m" aria-pressed="false" title="${tt('muteTitle')}">M</button><button data-a="s" aria-pressed="false" title="${tt('soloTitle')}">S</button><button data-a="f" aria-pressed="false" title="${tt('focusTitle')}" aria-label="${tt('focusAria',{n:i+1})}">F</button></span>
    <button class="vbtn" data-a="v" aria-label="${tt('vVol',{n:i+1})}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <span class="vpop"><input type="range" min="0" max="1" step="0.05" value="${t.vol}" aria-label="${tt('vVol',{n:i+1})}"><output class="vval">${Math.round(t.vol*100)}</output><span class="oct"><button data-a="od" aria-label="${tt('octDown')}">−</button><span class="ov">oct 0</span><button data-a="ou" aria-label="${tt('octUp')}">+</button></span></span></div>`).join('');
  document.querySelectorAll('.trk').forEach(r=>{r.querySelector('.tname').title=r.querySelector('.rng').textContent});
  pinLabel();
  renderStates();
}
function renderStates(){song.tracks.forEach((t,i)=>{const r=document.querySelector(`[data-i="${i}"]`);if(!r)return;r.classList.toggle('off',t.on===false);
  r.querySelector('[data-a=m]').setAttribute('aria-pressed',t.mute);r.querySelector('[data-a=s]').setAttribute('aria-pressed',t.solo);r.querySelector('[data-a=f]').setAttribute('aria-pressed',focus.has(i));r.querySelector('input[type=range]').value=t.vol;r.style.setProperty('--v',t.vol);r.querySelector('.vval').textContent=Math.round(t.vol*100);
  const s=transpose+t.oct*12;r.querySelector('.rng').textContent=nnD(t.lo+s)+'–'+nnD(t.hi+s);r.querySelector('.ov').textContent='oct '+(t.oct>0?'+':'')+t.oct})}
function ui(){$('#play').setAttribute('aria-pressed',playing);$('#play').setAttribute('aria-label',t(playing?'pause':'play'));
  $('#pi').setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4v16l13-8z')}
function setSong(s,keep){
  stop();song=s;if(!s.restored){s.restored=true;restoreEdits(s);lyrInit(s)}showCarry();sel=new Set();selBox=null;esel=new Set();if(typeof showSel==='function')showSel();focus=s.focus??new Set();savedVols=s.savedVols??null;
  if(keep){const k=Math.min(keep.bar,s.bars.length-1),bl=(s.bars[k+1]??s.dur)-s.bars[k];pos=Math.max(0,Math.min(s.dur,s.bars[k]+keep.frac*bl))}else pos=0;
  tg.forEach(g=>g.disconnect());tg=[];if(ctx)buildGains();
  {const any=song.tracks.some(t=>t.solo);song.tracks.forEach(t=>{t.on=any?t.solo:!t.mute})}
  $('#seek').max=song.dur;$('#bpm').textContent=$('#bpmIn').value=Math.round(song.bpm*rate);
  $('#ftitle').textContent=song.name||song.title||'';$('#sub').innerHTML=song.title?`<span>${t('sub',{v:song.tracks.length,b:song.bars.length})}</span><span class="dsep"> · </span><span id="durTxt"></span>`:$('#sub').innerHTML;showDur();
  const nb=song.bars.length;$('#la').max=$('#lb').max=nb;
  if(keep){loopA=Math.min(loopA,nb);loopB=Math.max(loopA,Math.min(loopB,nb))}else{loopA=1;loopB=Math.min(8,nb)}$('#la').value=loopA;$('#lb').value=loopB;
  renderTracks();renderTabs();cmpUI();if(window.OOMPAH)OOMPAH.versionUI();update();
}

/* compare with the previous version: song.diff is set by link.js ({prev, items:[{kind,i,id,t,ghost}], ids}) */
let cmpOn=false;try{cmpOn=localStorage.getItem('compare')==='1'}catch(_){}
const cmpDiff=()=>cmpOn&&song&&song.diff&&song.diff.items.length?song.diff:null;
function setDiff(s,prev){const items=[],ids=s.tracks.map(()=>new Set());
  const add=(i,A,B)=>compareNotes(A,B).forEach(({kind,a,b})=>{const ghost=a&&kind!=='length'?{p:a.p,t:s.secAt(a.q),d:s.secAt(a.q+a.len)-s.secAt(a.q)}:null;
    if(b)ids[i].add(b.id);items.push({kind,i,id:b?b.id:null,t:b?b.t:ghost.t,ghost})});
  s.tracks.forEach((tr,i)=>{const o=prev.tracks.find(x=>x.src===tr.src);add(i,o?o.orig:[],tr.orig)});
  // a voice that no longer exists has no row to draw on: it isn't shown
  items.sort((a,b)=>a.t-b.t);s.diff={prev:prev.title,items,ids};if(s===song){cmpUI();draw()}}
function setCompare(on){cmpOn=on;try{localStorage.setItem('compare',on?'1':'0')}catch(_){}cmpUI();draw()}
function cmpUI(){const d=song&&song.diff,n=d?d.items.length:0,b=$('#cmp');$('#cmpN').textContent=n;b.disabled=!d;b.setAttribute('aria-pressed',!!d&&cmpOn);
  $('#cmpRow').title=d?t('cmpWith',{v:d.prev}):t('cmpNone');$('#cmpPrev').disabled=$('#cmpNext').disabled=!n;
  const D=cmpDiff(),k=$('#cmpTicks');k.hidden=!D;k.innerHTML=D?cmpStops().map(x=>`<i style="left:${(x/song.dur*100).toFixed(2)}%"></i>`).join(''):''}
// one stop per bar that has a change
const cmpStops=()=>[...new Set(song.diff.items.map(x=>song.bars[Math.max(0,lb(song.bars.map(t=>({t})),x.t+1e-3)-1)]))].sort((a,b)=>a-b);
function cmpGo(dir){if(!song||!song.diff||!song.diff.items.length)return;if(!cmpOn)setCompare(true);const S=cmpStops(),p=curPos();
  const x=dir>0?S.find(s=>s>p+.05):S.filter(s=>s<p-(playing?.35:.05)).pop();seekTo(x===undefined?(dir>0?S[0]:S[S.length-1]):x)}
$('#cmp').onclick=()=>setCompare(!cmpOn);$('#cmpNext').onclick=()=>cmpGo(1);$('#cmpPrev').onclick=()=>cmpGo(-1);

/* tabs */
let songs=[],cur=-1;
function renderTabs(){$('#tabs').innerHTML=songs.length<2?'':songs.map((s,i)=>`<span class="tab${i===cur?' on':''}"><button data-t="${i}" role="tab" aria-selected="${i===cur}">${esc(s.title||'Demo')}</button>${s.file?'':`<button class="x" data-x="${i}" aria-label="${t('closeTab',{t:esc(s.title||'Demo')})}">×</button>`}</span>`).join('')}
function switchTo(i){if(i===cur&&song)return;show(i)}
// another version of the song at tab i, in the same place: same bar, and the voices keep their mute, solo, volume and octave
function putSong(i,s){const o=songs[i];if(o===s){switchTo(i);return}if(i===cur){o.focus=focus;o.savedVols=savedVols}
  const same=o.tracks.length===s.tracks.length&&o.tracks.every((t,k)=>t.src===s.tracks[k].src);
  if(same){s.tracks.forEach((t,k)=>{const f=o.tracks[k];t.mute=f.mute;t.solo=f.solo;t.vol=f.vol;t.oct=f.oct});s.focus=new Set(o.focus||[]);s.savedVols=o.savedVols}
  songs[i]=s;show(i)}
function show(i){
  const was=playing;let keep=null;
  if(song){const p=curPos();let k=0;while(k+1<song.bars.length&&song.bars[k+1]<=p+1e-4)k++;const bl=(song.bars[k+1]??song.dur)-song.bars[k];keep={bar:k,frac:bl>0?(p-song.bars[k])/bl:0};song.focus=focus;song.savedVols=savedVols}
  cur=i;setSong(songs[i],keep);if(was)start(false);
}
function closeTab(i){if(songs.length<2)return;if(i===cur){cur=-1;songs.splice(i,1);switchTo(Math.min(i,songs.length-1))}else{songs.splice(i,1);if(i<cur)cur--;renderTabs()}}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!=null)closeTab(+b.dataset.x);else if(b.dataset.t!=null)switchTo(+b.dataset.t)});

/* controls */
$('#play').onclick=()=>playing?stop():start(true);
$('#home').onclick=()=>seekTo(loopOn?loopRange()[0]:0);
let seekWas=false;
$('#seek').oninput=e=>{const np=Math.max(0,Math.min(song.dur,+e.target.value));if(playing){seekWas=true;stop()}scrubSound(pos,np);pos=np;update()};
$('#seek').onchange=()=>{if(seekWas){seekWas=false;start(false)}};
/* marking */
const rb=$('#rollbox'),ptT=x=>view.x0+x/view.W*view.win,ptQ=y=>view.hi-Math.floor((y-view.top)/view.rh);
rb.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const b=rb.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  if(spaceHeld&&(editOn||markOn)){spaceUsed=true;scrub={x0:x,p0:curPos(),t:ptT(x),moved:false,was:glideWas,stopped:glideStop,touch:e.pointerType!=='mouse'};glideWas=false;glideStop=false;try{rb.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();return}
  if(editOn){editDown(e,x,y);return}
  if(!markOn){scrub={x0:x,p0:curPos(),t:ptT(x),moved:false,was:glideWas,stopped:glideStop,touch:e.pointerType!=='mouse'};glideWas=false;glideStop=false;try{rb.setPointerCapture(e.pointerId)}catch(_){}return}drag={x0:x,y0:y,x1:x,y1:y,moved:false,add:e.shiftKey||e.metaKey||e.ctrlKey};try{rb.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
rb.addEventListener('pointermove',e=>{if(!drag)return;const b=rb.getBoundingClientRect();drag.x1=e.clientX-b.left;drag.y1=e.clientY-b.top;if(Math.abs(drag.x1-drag.x0)+Math.abs(drag.y1-drag.y0)>6)drag.moved=true;draw()});
rb.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;select(d);draw()});
rb.addEventListener('pointercancel',()=>{drag=null;draw()});
let scrub=null;
rb.addEventListener('pointermove',e=>{if(!scrub)return;const b=rb.getBoundingClientRect(),dx=e.clientX-b.left-scrub.x0;
  if(!scrub.moved){if(Math.abs(dx)<5)return;scrub.moved=true;rb.classList.add('scrubbing');if(playing){scrub.was=true;stop()}}
  const np=Math.max(0,Math.min(song.dur,scrub.p0-dx/view.W*view.win));scrubSound(pos,np);pos=np;update();
  const S=scrub.s=scrub.s||[];S.push([performance.now(),np]);while(S.length>2&&S[S.length-1][0]-S[0][0]>100)S.shift()});
const endScrub=()=>{if(!scrub)return;const s=scrub;scrub=null;rb.classList.remove('scrubbing');
  if(!s.moved){if(s.stopped){if(s.was)start(false);return}seekTo(s.t);return}
  if(s.touch&&s.s&&s.s.length>1){const a=s.s[0],b=s.s[s.s.length-1],dt=b[0]-a[0],v=dt>0?(b[1]-a[1])/dt:0;
    if(performance.now()-b[0]<80&&Math.abs(v)/view.win*view.W>.25){startGlide(v,s.was);return}}
  if(s.was)start(false)};
/* touch: momentum after a drag (same deceleration as native scrolling), pinch to change the bars shown */
let glide=null,glideWas=false,glideStop=false;
function startGlide(v,was){let last=performance.now();glide={was,raf:0};
  const step=now=>{if(!glide)return;const dt=Math.min(40,now-last);last=now;const np=Math.max(0,Math.min(song.dur,pos+v*dt));scrubSound(pos,np);pos=np;update();
    v*=Math.pow(.998,dt);if(Math.abs(v)/view.win*view.W<.02||np<=0||np>=song.dur){const w=glide.was;glide=null;if(w)start(false);return}
    glide.raf=requestAnimationFrame(step)};
  glide.raf=requestAnimationFrame(step)}
const touches=new Map();let pinch=null;
const barsShown=()=>zoomBars||Math.max(2,Math.round(view.win/((song.bars[1]-song.bars[0])||2)));
function setBars(n){n=Math.max(2,Math.min(64,Math.round(n)));if(n===zoomBars)return;zoomBars=n;try{localStorage.setItem('zoomBars',n)}catch(_){}draw();zoomUI()}
rb.addEventListener('pointerdown',e=>{
  if(glide){glideWas=glide.was;glideStop=true;cancelAnimationFrame(glide.raf);glide=null}
  if(e.pointerType!=='touch')return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2&&!editOn){if(scrub){pos=scrub.p0;glideWas=scrub.was;scrub=null;rb.classList.remove('scrubbing');update()}drag=null;
    const [a,b]=[...touches.values()];pinch={d0:Math.hypot(a.x-b.x,a.y-b.y)||1,z0:barsShown()};e.stopImmediatePropagation();e.preventDefault()}},{capture:true});
rb.addEventListener('pointermove',e=>{const t=touches.get(e.pointerId);if(!t)return;t.x=e.clientX;t.y=e.clientY;
  if(pinch){const [a,b]=[...touches.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;setBars(pinch.z0*pinch.d0/d);e.stopImmediatePropagation()}},{capture:true});
const endTouch=e=>{if(!touches.has(e.pointerId))return;touches.delete(e.pointerId);if(pinch){if(touches.size<2){pinch=null;if(glideWas){glideWas=false;start(false)}}e.stopImmediatePropagation()}};
rb.addEventListener('pointerup',endTouch,{capture:true});rb.addEventListener('pointercancel',endTouch,{capture:true});
/* trackpad pinch (arrives as ctrl + wheel) changes the bars shown too */
rb.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();setBars(barsShown()*Math.exp(e.deltaY*.01))},{passive:false});
function scrubSound(a,b){if(Math.abs(b-a)<1e-6)return;const lo=Math.min(a,b),hi=Math.max(a,b);let n=0;
  song.tracks.forEach((tr,i)=>{if(tr.on===false||!tr.vol)return;const N=tr.notes;for(let j=lb(N,lo);j<N.length&&N[j].t<hi&&n<8;j++,n++)preview(i,N[j].p+transpose+tr.oct*12,tr.vol)})}
rb.addEventListener('pointerup',endScrub);rb.addEventListener('pointercancel',endScrub);
function select(d){const prevSel=sel;sel=d.add?new Set(prevSel):new Set();selBox=null;
  if(!d.moved){let h=hitNote(d.x0,d.y0);const key=a=>a.i+':'+song.tracks[a.i].notes.indexOf(a.n);if(h&&d.add){const k=key(h);sel.has(k)?sel.delete(k):sel.add(k);showSel();return}if(h){const cur=h.stack.length>1&&h.cands.find(a=>prevSel.has(key(a)));if(cur)h=nextInStack({...cur,stack:h.stack,cands:h.cands});sel.add(key(h))}}
  else{const ta=ptT(Math.min(d.x0,d.x1)),tb=ptT(Math.max(d.x0,d.x1)),qa=ptQ(Math.max(d.y0,d.y1)),qb=ptQ(Math.min(d.y0,d.y1));
    song.tracks.forEach((tr,i)=>{if(tr.on===false)return;const sh=transpose+tr.oct*12;tr.notes.forEach((n,j)=>{const q=n.p+sh;if(n.t<tb&&n.t+n.d>ta&&q>=qa&&q<=qb)sel.add(i+':'+j)})});
    selBox={ta,tb,qa,qb}}
  showSel()}
const beatAt=t=>{const B=song.beats;const k=Math.max(0,lb(B,t+1e-4)-1),b=B[k],nx=B[k+1];return{b,len:nx?nx.t-b.t:60/song.bpm}};
const posOf=t=>{const{b,len}=beatAt(t);const beat=Math.round((b.b+(t-b.t)/len)*4)/4;return `${b.bar}.${+beat.toFixed(2)}`};
const barOf=t=>beatAt(t).b.bar;
const durOf=n=>{const r=Math.round(n.d/beatAt(n.t).len*4)/4||.25;return r+(r===1?' beat':' beats')};
function selText(){if(!sel.size&&!selBox)return '';const by={};let tmin=Infinity,tmax=-Infinity;
  [...sel].forEach(k=>{const[i,j]=k.split(':').map(Number);(by[i]=by[i]||[]).push(song.tracks[i].notes[j])});
  const lines=Object.keys(by).map(Number).sort((a,b)=>a-b).map(i=>{const ns=by[i].sort((a,b)=>a.t-b.t);ns.forEach(n=>{tmin=Math.min(tmin,n.t);tmax=Math.max(tmax,n.t)});
    return `  ${song.tracks[i].name}: `+ns.map(n=>`${posOf(n.t)} ${nn(n.p)} (${durOf(n)})`).join(', ')});
  if(!sel.size){tmin=selBox.ta;tmax=selBox.tb;lines.push(`  (no notes selected; empty area ${nn(selBox.qa)}–${nn(selBox.qb)})`)}
  if(song.lyr){const a=beatIdx(tmin),b=beatIdx(tmax);lines.push('  Lyrics: '+lyrRuns(a,b).map(([k,x,y])=>`${LYR[k].name} ${bb(x)}${y>x?'–'+bb(y):''}`).join(', '))}
  const b1=barOf(tmin),b2=barOf(tmax);const p1=posOf(tmin),p2=posOf(tmax);let head=`${song.title||'Demo'}, ${b1===b2?'bar '+b1:'bars '+b1+'–'+b2}${p1===p2?'':` (${p1} to ${p2})`}`;
  if(song.map){const ent=[];for(let b=b1;b<=b2;b++)if(song.map.B[b-1])ent.push(song.map.B[b-1]);
    if(ent.length){const secs=[...new Set(ent.map(e=>song.map.L[e[0]]))];const o1=ent[0][1],o2=ent[ent.length-1][1];head+=` · section: ${secs.join(' / ')}`+(o1!=null?` · original file ${o1===o2?'bar '+o1:'bars '+o1+'–'+o2}`:'')}}
  if(transpose||song.tracks.some(t=>t.oct))head+=' · note names as written in the file, not transposed';
  return head+'\n'+lines.join('\n')}
function showSel(){const t=selText();$('#selTxt').textContent=t||tt('selHint');$('#madd').disabled=!t}
function saveMarks(){try{localStorage.setItem('marks',JSON.stringify(marks))}catch(_){}if(window.OOMPAH)OOMPAH.changed()}
function renderMarks(){const ol=$('#mlist');ol.innerHTML='';marks.forEach((m,i)=>{const li=document.createElement('li');
  const cp=document.createElement('button');cp.textContent=t('copy');cp.onclick=()=>copyText(markText(m,i));const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label',t('removeMark',{n:i+1}));x.onclick=()=>{marks.splice(i,1);saveMarks();renderMarks()};
  li.append(cp,x,document.createTextNode(m.text+(m.com?'\n  Comment: '+m.com:'')));ol.append(li)});$('#mclear').textContent=t('mclear')}
const markText=(m,i)=>`#${i+1} ${m.text}${m.com?'\n  Comment: '+m.com:''}`;
function copyText(t,o=$('#mout'),mm=$('#mmsg')){o.value=t;const ok=()=>{o.hidden=true;mm.textContent=tt('copied')};const fail=()=>{o.hidden=false;o.focus();o.select();mm.textContent=tt('copyBlocked')};
  try{navigator.clipboard.writeText(t).then(ok,fail)}catch(_){fail()}}
$('#madd').onclick=()=>{const t=selText();if(!t)return;marks.push({text:t,com:$('#mcom').value.trim()});$('#mcom').value='';sel=new Set();selBox=null;saveMarks();renderMarks();showSel();draw()};
$('#mcom').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#madd').disabled)$('#madd').click()});
$('#mcopy').onclick=()=>{if(!marks.length){$('#mmsg').textContent=t('noMarks');return}copyText('Marks on the rehearsal player:\n\n'+marks.map(markText).join('\n\n'))};
$('#mclear').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=t('mclearSure');setTimeout(()=>{delete b.dataset.sure;b.textContent=t('mclear')},3000);return}delete b.dataset.sure;marks=[];saveMarks();renderMarks();$('#mmsg').textContent=''};
$('#markBtn').onclick=e=>{if(editOn)$('#editBtn').click();markOn=!markOn;e.currentTarget.setAttribute('aria-pressed',markOn);rb.classList.toggle('marking',markOn);$('#markp').hidden=!markOn;if(!markOn){sel=new Set();selBox=null;showSel()}draw()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(sel.size||selBox)){sel=new Set();selBox=null;showSel();draw()}});
try{marks=JSON.parse(localStorage.getItem('marks')||'[]')||[]}catch(_){marks=[]}renderMarks();
/* editing */
const snap=()=>({n:song.tracks.map(t=>t.notes.map(n=>({...n}))),l:song.lyr?song.lyr.slice():null});
function pushUndo(){(song.undo=song.undo||[]).push(snap());if(song.undo.length>200)song.undo.shift();song.redo=[]}
function restore(st){song.tracks.forEach((t,i)=>{t.notes=st.n[i].map(n=>({...n}))});song.lyr=st.l?st.l.slice():null;saveLyr();esel=new Set()}
function refit(){song.tracks.forEach(t=>{t.notes.sort((a,b)=>a.t-b.t);if(t.notes.length){t.lo=Math.min(...t.notes.map(n=>n.p));t.hi=Math.max(...t.notes.map(n=>n.p))}})}
function commit(){refit();sel=new Set();selBox=null;showSel();saveEdits();restartIfPlaying();renderStates();editInfo();update()}
const emsg=t=>{$('#emsg').textContent=t};
function undo(){if(!song.undo||!song.undo.length){emsg(t('nothingUndo'));return}(song.redo=song.redo||[]).push(snap());restore(song.undo.pop());commit();emsg(t('undone'))}
function redo(){if(!song.redo||!song.redo.length){emsg(t('nothingRedo'));return}(song.undo=song.undo||[]).push(snap());restore(song.redo.pop());commit();emsg(t('redone'))}
function changes(){const out=[];song.tracks.forEach(tr=>{const cur=new Map(tr.notes.map(n=>[n.id,n]));
  tr.orig.forEach(o=>{const n=cur.get(o.id);if(!n)out.push(`  ${tr.name}: deleted ${posOf(o.t)} ${nn(o.p)}`);else if(n.p!==o.p||Math.abs(n.t-o.t)>1e-6)out.push(`  ${tr.name}: ${posOf(o.t)} ${nn(o.p)} → ${posOf(n.t)} ${nn(n.p)}`)})});
  if(song.lyr){const B=song.beats,d=song.lyrDef;let i=0;while(i<B.length){if(song.lyr[i]===d[i]){i++;continue}let j=i;while(j+1<B.length&&song.lyr[j+1]!==d[j+1]&&song.lyr[j+1]===song.lyr[i])j++;out.push(`  Lyrics: ${bb(i)}${j>i?'–'+bb(j):''} → ${LYR[song.lyr[i]].name}`);i=j+1}}return out}
function editInfo(){const n=song?changes().length:0;$('#ecopy').textContent=n?t('copyChN',{n}):t('copyCh')}
function refitT(tr){tr.notes.sort((a,b)=>a.t-b.t);if(tr.notes.length){tr.lo=Math.min(...tr.notes.map(n=>n.p));tr.hi=Math.max(...tr.notes.map(n=>n.p))}}
/* edits are saved with each note's original pitch and time, so a new version of the arrangement can pick up the ones not baked in yet */
function saveEdits(){if(window.OOMPAH)OOMPAH.changed();if(!song.title)return;const tr=song.tracks.map(t=>{const cur=new Map(t.notes.map(n=>[n.id,n]));const o={};t.orig.forEach(x=>{const n=cur.get(x.id);if(!n)o[x.id]={f:[x.p,x.t],to:0};else if(n.p!==x.p||n.t!==x.t)o[x.id]={f:[x.p,x.t],to:[n.p,n.t]}});return o});
  const any=tr.some(o=>Object.keys(o).length);
  try{if(any||localStorage.getItem('edits:'+song.title))localStorage.setItem('edits:'+song.title,JSON.stringify({v:2,at:Date.now(),names:song.tracks.map(t=>t.name),tr}))}catch(_){}}
function restoreEdits(s){if(!s.title)return;let e=null;try{e=JSON.parse(localStorage.getItem('edits:'+s.title)||'null')}catch(_){}
  if(e&&e.v===2){s.tracks.forEach((tr,i)=>{const o=(e.tr||[])[i];if(!o)return;tr.notes=tr.notes.filter(n=>!(o[n.id]&&o[n.id].to===0));tr.notes.forEach(n=>{const v=o[n.id];if(v&&Array.isArray(v.to)){n.p=v.to[0];n.t=v.to[1]}});refitT(tr)});return}
  if(Array.isArray(e)){s.tracks.forEach((tr,i)=>{const o=e[i];if(!o)return;tr.notes=tr.notes.filter(n=>o[n.id]!==0);tr.notes.forEach(n=>{const v=o[n.id];if(Array.isArray(v)){n.p=v[0];n.t=v[1]}});refitT(tr)});return}
  carryEdits(s)}
function carryEdits(s){if(s.older)return;let best=null;
  try{for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);if(!key||!key.startsWith('edits:')||key==='edits:'+s.title)continue;let e;try{e=JSON.parse(localStorage.getItem(key))}catch(_){continue}
    if(!e||e.v!==2||!Array.isArray(e.tr)||!e.tr.some(o=>o&&Object.keys(o).length))continue;if(!best||e.at>best.e.at)best={key,e}}}catch(_){}
  if(!best)return;const from=best.key.slice(6),E=best.e,lost=[],near=(a,b)=>Math.abs(a-b)<.02;let n=0;
  E.tr.forEach((o,i)=>{if(!o)return;const name=(E.names||[])[i];const tr=s.tracks.find(t=>t.name===name)||s.tracks[i];
    Object.values(o).forEach(v=>{if(!v||!v.f)return;const[fp,ft]=v.f;if(!tr){lost.push({name:name||'?',...v});return}
      const hit=tr.notes.find(x=>x.p===fp&&near(x.t,ft)&&!x._c);
      if(hit){if(v.to===0)tr.notes=tr.notes.filter(x=>x!==hit);else{hit.p=v.to[0];hit.t=v.to[1];hit._c=1}n++;return}
      const baked=v.to===0||tr.notes.some(x=>x.p===v.to[0]&&near(x.t,v.to[1]));if(!baked)lost.push({name:tr.name,...v})})});
  s.tracks.forEach(tr=>{tr.notes.forEach(x=>delete x._c);refitT(tr)});
  s.carry={from,n,lost};const prev=song;song=s;saveEdits();song=prev}
function carryText(){const c=song.carry;return t('carryHead',{v:c.from,m:c.lost.length})+'\n'+c.lost.map(v=>v.to===0?`  ${v.name}: deleted ${posOf(v.f[1])} ${nn(v.f[0])}`:`  ${v.name}: ${posOf(v.f[1])} ${nn(v.f[0])} → ${posOf(v.to[1])} ${nn(v.to[0])}`).join('\n')}
function showCarry(){const c=song&&song.carry,box=$('#carry');if(!c||c.done||(!c.n&&!c.lost.length)){box.hidden=true;return}
  box.hidden=false;$('#carryMsg').textContent=(c.n?t(c.n===1?'carryN1':'carryN',{n:c.n,v:c.from}):t('carryNone',{v:c.from}))+(c.lost.length&&c.n?' '+t(c.lost.length===1?'carryLost1':'carryLost',{m:c.lost.length}):'');$('#carryCopy').hidden=!c.lost.length}
function prio(i){const t=song.tracks[i];return(t.on===false?0:t.vol)*10-i*.01}
function hitNote(x,y){const t=ptT(x),q=ptQ(y),tol=view.win/view.W*5,c=[];
  song.tracks.forEach((tr,i)=>{if(tr.on===false)return;const sh=transpose+tr.oct*12;tr.notes.forEach(n=>{if(n.p+sh===q&&n.t-tol<=t&&t<=n.t+n.d+tol)c.push({n,i,dd:Math.abs(t-n.t)})})});
  if(!c.length)return null;const ts=[...new Set(c.map(a=>a.i))].sort((a,b)=>prio(b)-prio(a));
  const h=c.find(a=>esel.has(a.n))||c.filter(a=>a.i===ts[0]).sort((a,b)=>a.dd-b.dd)[0];return{...h,stack:ts,cands:c}}
const nextInStack=h=>{const ts=h.stack,ni=ts[(ts.indexOf(h.i)+1)%ts.length];return h.cands.filter(a=>a.i===ni).sort((a,b)=>a.dd-b.dd)[0]};
rb.addEventListener('pointermove',e=>{if(!(markOn||editOn)){if(hoverQ!==null){hoverQ=null;draw()}return}const b=rb.getBoundingClientRect(),q=ptQ(e.clientY-b.top);if(q!==hoverQ){hoverQ=q;if(!playing)draw()}});
rb.addEventListener('pointerleave',()=>{if(hoverQ!==null){hoverQ=null;if(!playing)draw()}});
const trackOf=n=>song.tracks.findIndex(t=>t.notes.includes(n));
function preview(i,p,v=1){try{ensureCtx();ctx.resume();const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type=timbre==='pure'?'sine':'triangle';o.frequency.value=440*2**((p-69)/12);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22*v,t+.01);g.gain.setTargetAtTime(0,t+.28,.05);o.connect(g);g.connect(master);o.start(t);o.stop(t+.7)}catch(_){}}
function editDown(e,x,y){const h=hitNote(x,y),cyc=!!h&&!(e.shiftKey||e.metaKey||e.ctrlKey)&&esel.size===1&&esel.has(h.n)&&h.stack.length>1;
  if(h){if(e.shiftKey||e.metaKey||e.ctrlKey){esel.has(h.n)?esel.delete(h.n):esel.add(h.n)}else if(!esel.has(h.n))esel=new Set([h.n]);
    preview(h.i,h.n.p+transpose+song.tracks[h.i].oct*12);
    edrag={mode:'move',cyc,x0:x,y0:y,hit:h,start:new Map([...esel].map(n=>[n,{p:n.p,t:n.t}])),before:snap(),dq:0,dt:0,axis:null,g:beatAt(h.n.t).len/2}}
  else{if(!(e.shiftKey||e.metaKey||e.ctrlKey))esel=new Set();edrag={mode:'box',x0:x,y0:y,x1:x,y1:y,moved:false}}
  try{rb.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();draw()}
rb.addEventListener('pointermove',e=>{if(!edrag)return;const b=rb.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  if(edrag.mode==='box'){edrag.x1=x;edrag.y1=y;if(Math.abs(x-edrag.x0)+Math.abs(y-edrag.y0)>6)edrag.moved=true;draw();return}
  const dx=x-edrag.x0,dy=y-edrag.y0;if(!edrag.axis&&!e.shiftKey&&Math.abs(dx)+Math.abs(dy)>8)edrag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  let dq=Math.round(-dy/view.rh),dt=Math.round(dx/view.W*view.win/edrag.g)*edrag.g;if(edrag.axis==='x')dq=0;if(edrag.axis==='y')dt=0;
  if(dq===edrag.dq&&Math.abs(dt-edrag.dt)<1e-9)return;const qc=dq!==edrag.dq;edrag.dq=dq;edrag.dt=dt;
  edrag.start.forEach((s,n)=>{n.p=Math.max(21,Math.min(108,s.p+dq));n.t=Math.max(0,s.t+dt)});song.tracks.forEach(t=>t.notes.sort((a,b)=>a.t-b.t));
  if(qc){const h=edrag.hit;preview(h.i,h.n.p+transpose+song.tracks[h.i].oct*12)}draw()});
rb.addEventListener('pointerup',()=>{if(!edrag)return;const d=edrag;edrag=null;
  if(d.mode==='box'){if(d.moved){const ta=ptT(Math.min(d.x0,d.x1)),tb=ptT(Math.max(d.x0,d.x1)),qa=ptQ(Math.max(d.y0,d.y1)),qb=ptQ(Math.min(d.y0,d.y1));
    song.tracks.forEach(tr=>{if(tr.on===false)return;const sh=transpose+tr.oct*12;tr.notes.forEach(n=>{const q=n.p+sh;if(n.t<tb&&n.t+n.d>ta&&q>=qa&&q<=qb)esel.add(n)})})}draw();return}
  if(!d.dq&&!d.dt&&d.cyc){const nx=nextInStack(d.hit);esel=new Set([nx.n]);preview(nx.i,nx.n.p+transpose+song.tracks[nx.i].oct*12);draw();return}
  if(d.dq||d.dt){(song.undo=song.undo||[]).push(d.before);if(song.undo.length>200)song.undo.shift();song.redo=[];
    const ids=new Set([...d.start.keys()].map(n=>n.id));commit();emsg(t('moved',{n:d.start.size}))}});
rb.addEventListener('pointercancel',()=>{if(edrag&&edrag.mode==='move')restore(edrag.before);edrag=null;draw()});
function nudge(dq,dt){if(!esel.size)return;pushUndo();esel.forEach(n=>{n.p=Math.max(21,Math.min(108,n.p+dq));n.t=Math.max(0,n.t+dt*beatAt(n.t).len/2)});
  const n=[...esel][0],i=trackOf(n);refit();saveEdits();restartIfPlaying();renderStates();editInfo();update();if(dq&&i>=0)preview(i,n.p+transpose+song.tracks[i].oct*12)}
function delSel(){if(!esel.size)return;pushUndo();const k=esel.size;song.tracks.forEach(t=>{t.notes=t.notes.filter(n=>!esel.has(n))});esel=new Set();commit();emsg(t('deleted',{n:k}))}
document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}
  if(mod&&k==='y'){e.preventDefault();redo();return}
  if(!editOn||mod)return;
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();delSel()}
  else if(e.key==='ArrowUp'){e.preventDefault();nudge(e.shiftKey?12:1,0)}
  else if(e.key==='ArrowDown'){e.preventDefault();nudge(e.shiftKey?-12:-1,0)}
  else if(e.key==='ArrowLeft'){e.preventDefault();nudge(0,-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();nudge(0,1)}
  else if(lsel&&k.length===1&&LYR[k.toUpperCase()]&&LYR[k.toUpperCase()].pick!==false){e.preventDefault();setLyr(k.toUpperCase())}
  else if(e.key==='Escape'){esel=new Set();lsel=null;lyrBtns();draw()}});
/* lyrics */
let LYR={J:{name:'Jean',c:'#5E86C2'},E:{name:'Elodie',c:'#4E9E78'},Y:{name:'Yves',c:'#C8604B'},C:{name:'CLAP',c:'#6B655C',pick:false}},LYR_DEFAULT='J';
let lsel=null,ldrag=null;
const beatIdx=t=>Math.max(0,lb(song.beats,t+1e-4)-1);
const bb=i=>{const x=song.beats[i];return x?`${x.bar}.${x.b}`:'?'};
function lyrRuns(a,b){const r=[];for(let i=a;i<=b;i++){const k=song.lyr[i];if(r.length&&r[r.length-1][0]===k)r[r.length-1][2]=i;else r.push([k,i,i])}return r}
function lyrDefault(s){const a=Array(s.beats.length).fill(s.lyrDefaultKey||LYR_DEFAULT);(s.lyrSpec||[]).forEach(([k,b1,t1,b2,t2])=>s.beats.forEach((x,i)=>{const v=x.bar*10+x.b;if(v>=b1*10+t1&&v<=b2*10+t2)a[i]=k}));return a.join('')}
function lyrInit(s){if(!s.lyrSpec){s.lyr=null;s.lyrDef='';return}s.lyrDef=lyrDefault(s);s.lyr=s.lyrDef.split('');let v=null;if(s.title&&!(window.OOMPAH&&OOMPAH.linked))try{v=JSON.parse(localStorage.getItem('lyrd:'+s.title)||'null')}catch(_){}if(v&&typeof v==='object')for(const i in v)if(s.lyr[i]&&LYR[v[i]])s.lyr[i]=v[i]}
function saveLyr(){if(window.OOMPAH)OOMPAH.lyricsChanged();if(!song||!song.title||!song.lyr||(window.OOMPAH&&OOMPAH.linked))return;const d={};song.lyr.forEach((k,i)=>{if(k!==song.lyrDef[i])d[i]=k});try{localStorage.setItem('lyrd:'+song.title,JSON.stringify(d))}catch(_){}}
function lyrBtns(){document.querySelectorAll('.lyrrow button').forEach(b=>b.disabled=!lsel)}
function setLyr(k){if(!lsel||!LYR[k])return;pushUndo();for(let i=lsel.a;i<=lsel.b;i++)song.lyr[i]=k;saveLyr();editInfo();emsg(t('lyrSet',{name:LYR[k].name,r:bb(lsel.a)+(lsel.b>lsel.a?'–'+bb(lsel.b):'')}));update()}
function drawLyr(p){const cv=$('#lyr'),W=cv.clientWidth,H=cv.clientHeight,r=devicePixelRatio||1;if(!W||!song.lyr)return;
  if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
  const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H);const {x0,win}=view,X=t=>(t-x0)/win*W,B=song.beats;
  c.font='600 13px Inter,sans-serif';c.textBaseline='middle';
  for(let i=Math.max(0,lb(B,x0)-1);i<B.length&&B[i].t<x0+win;){const k=song.lyr[i];let j=i;while(j+1<B.length&&song.lyr[j+1]===k&&!B[j+1].down)j++;
    const ta=B[i].t,tb=j+1<B.length?B[j+1].t:song.dur,on=ta<=p&&p<tb,xa=X(ta)+1,xb=X(tb)-1,w=xb-xa;c.fillStyle=LYR[k].c;c.globalAlpha=on?1:.78;c.beginPath();c.roundRect?c.roundRect(xa,3,w,H-6,5):c.rect(xa,3,w,H-6);c.fill();if(on){c.strokeStyle=getComputedStyle(document.body).color;c.lineWidth=1.5;c.stroke()}c.globalAlpha=1;
    let t=LYR[k].name;const mw=w-10;if(mw>6){if(c.measureText(t).width>mw){let n=t.length-1;while(n>0&&c.measureText(t.slice(0,n)+'…').width>mw)n--;t=n>0?t.slice(0,n)+'…':''}if(t){c.fillStyle='#fff';c.fillText(t,xa+5,H/2)}}
    i=j+1}
  if(lsel){const xa=X(B[lsel.a].t),xb=X(lsel.b+1<B.length?B[lsel.b+1].t:song.dur);c.strokeStyle=getComputedStyle(document.body).color;c.lineWidth=2.5;c.strokeRect(xa+1,2,xb-xa-2,H-4)}
  const px=X(p);c.fillStyle='#D97757';c.fillRect(px-1,0,2,H)}
{const lb2=$('#lyrbox'),idxAt=e=>{const b=lb2.getBoundingClientRect();return beatIdx(view.x0+(e.clientX-b.left)/b.width*view.win)};
  lb2.addEventListener('pointerdown',e=>{if(!song.lyr)return;const i=idxAt(e);if(!editOn){seekTo(song.beats[i].t);return}ldrag={a:i};lsel={a:i,b:i};try{lb2.setPointerCapture(e.pointerId)}catch(_){}lyrBtns();draw()});
  lb2.addEventListener('pointermove',e=>{if(!ldrag)return;const i=idxAt(e);lsel={a:Math.min(ldrag.a,i),b:Math.max(ldrag.a,i)};draw()});
  lb2.addEventListener('pointerup',()=>{ldrag=null});lb2.addEventListener('pointercancel',()=>{ldrag=null})}
document.querySelectorAll('.lyrrow button').forEach(b=>b.onclick=()=>setLyr(b.dataset.l));
$('#eundo').onclick=undo;$('#eredo').onclick=redo;
$('#ecopy').onclick=()=>{const c=changes();if(!c.length){emsg(t('noChanges'));return}copyText(`Edits to ${song.title||'Demo'} (${c.length}):\n`+c.join('\n'),$('#eout'),$('#emsg'))};
$('#ereset').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=t('resetSure');setTimeout(()=>{delete b.dataset.sure;b.textContent=t('reset')},3000);return}
  delete b.dataset.sure;b.textContent=t('reset');pushUndo();song.tracks.forEach(t=>{t.notes=t.orig.map(n=>({...n}))});if(song.lyr)song.lyr=song.lyrDef.split('');saveLyr();esel=new Set();commit();emsg(t('resetDone'))};
$('#editBtn').onclick=e=>{if(markOn)$('#markBtn').click();editOn=!editOn;$('#lyrbox').classList.toggle('editing',editOn);if(!editOn){lsel=null;lyrBtns()}e.currentTarget.setAttribute('aria-pressed',editOn);rb.classList.toggle('marking',editOn);$('#editp').hidden=!editOn;if(!editOn)esel=new Set();editInfo();draw()};
const tog=(id,f)=>$(id).onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);f(v)};
tog('#metro',v=>{metroOn=v;if(ctx)applyMetro()});tog('#count',v=>countIn=v);tog('#loop',v=>{loopOn=v;draw()});
$('#mvol').oninput=e=>{metroVol=+e.target.value;if(ctx)applyMetro()};
const setLoop=()=>{const n=song.bars.length;loopA=Math.max(1,Math.min(n,+$('#la').value||1));loopB=Math.max(loopA,Math.min(n,+$('#lb').value||loopA));draw()};
$('#la').onchange=$('#lb').onchange=setLoop;
const showDur=()=>{const el=$('#durTxt');if(!el||!song)return;const s=Math.round(song.dur/rate);el.textContent=t('dur',{d:`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,bpm:Math.round(song.bpm*rate)})};
const setRate=r=>{const was=playing?curPos():pos;rate=Math.max(.2,Math.min(2,r));$('#rate').value=rate;$('#rateOut').textContent=$('#rateTxt').textContent=Math.round(rate*100)+'%';$('#bpm').textContent=$('#bpmIn').value=Math.round(song.bpm*rate);showDur();if(playing){pos=was;start(false)}};
$('#rate').oninput=e=>setRate(+e.target.value);
$('#bpmIn').onchange=e=>{const v=+e.target.value;if(v>0)setRate(v/song.bpm)};
const tr=d=>{transpose=Math.max(-12,Math.min(12,transpose+d));$('#tOut').textContent=(transpose>0?'+':'')+transpose;renderStates();restartIfPlaying();update()};
$('#tdn').onclick=()=>tr(-1);$('#tup').onclick=()=>tr(1);
$('#tim').onchange=e=>{timbre=e.target.value;restartIfPlaying()};
const timUI=()=>document.querySelectorAll('#timSeg [data-tim]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tim===timbre));
document.querySelectorAll('#timSeg [data-tim]').forEach(b=>b.onclick=()=>{const sel=$('#tim');sel.value=b.dataset.tim;sel.dispatchEvent(new Event('change'));timUI()});timUI();
const bpmStep=d=>{const v=Math.round(song.bpm*rate)+d;if(v>=20&&v<=400)setRate(v/song.bpm)};
$('#bpmDn').onclick=()=>bpmStep(-1);$('#bpmUp').onclick=()=>bpmStep(1);
$('#bpmIn').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
let userRH=false;
const setRH=h=>{userRH=true;$('#rhAuto').setAttribute('aria-pressed','false');$('#rollbox').style.height=h+'px';$('#rhIn').value=h;try{localStorage.setItem('rollH2',h)}catch(e){}};
const autoRH=()=>{if(userRH)return;const g=x=>{const el=$(x);return el?el.offsetHeight:0};const top=$('#rollbox').getBoundingClientRect().top+scrollY;const h=Math.max(innerWidth<640?460:300,Math.round(innerHeight-top-g('.dock')-12-20));$('#rollbox').style.height=h+'px';$('#rhIn').value=h};
addEventListener('resize',autoRH);
let zoomBars=0;try{const z=+localStorage.getItem('zoomBars');if(z>=2&&z<=64)zoomBars=z}catch(e){}
const zoomUI=()=>{if(!song)return;const auto=!zoomBars;$('#zoomAuto').setAttribute('aria-pressed',auto);const n=zoomBars||Math.round(view.win/((song.bars[1]-song.bars[0])||2));$('#zoomIn').value=n;$('#zoomOut').textContent=n};
$('#zoomIn').oninput=e=>{zoomBars=+e.target.value;try{localStorage.setItem('zoomBars',zoomBars)}catch(_){}draw();zoomUI()};
$('#zoomAuto').onclick=()=>{zoomBars=0;try{localStorage.removeItem('zoomBars')}catch(_){}draw();zoomUI()};
addEventListener('resize',()=>{if(!zoomBars)setTimeout(zoomUI,50)});setTimeout(zoomUI,0);
$('#rhAuto').onclick=()=>{userRH=false;try{localStorage.removeItem('rollH2')}catch(e){}$('#rhAuto').setAttribute('aria-pressed','true');autoRH()};
$('#rhIn').oninput=e=>setRH(+e.target.value);
try{const h=+localStorage.getItem('rollH2');if(h>=180)setRH(h)}catch(e){}if(!userRH)autoRH();
$('#tracks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.closest('.trk').dataset.i,t=song.tracks[i],a=b.dataset.a;
  if(a==='f'){if(!focus.size)savedVols=song.tracks.map(x=>x.vol);focus.has(i)?focus.delete(i):focus.add(i);if(!focus.size){song.tracks.forEach((x,j)=>x.vol=savedVols[j]);savedVols=null}else song.tracks.forEach((x,j)=>{x.vol=focus.has(j)?1:.075;x.solo=false;if(focus.has(j))x.mute=false})}
  if(a==='m')t.mute=!t.mute;if(a==='s')t.solo=!t.solo;if(a==='od'||a==='ou'){t.oct=Math.max(-2,Math.min(2,t.oct+(a==='ou'?1:-1)));renderStates();restartIfPlaying();update();return}
  if(ctx&&tg.length)applyGains();else{const any=song.tracks.some(x=>x.solo);song.tracks.forEach(x=>x.on=any?x.solo:!x.mute);renderStates();draw()}});
$('#tracks').addEventListener('input',e=>{const r=e.target.closest('.trk');if(!r)return;const t=song.tracks[+r.dataset.i];
  if(e.target.type==='range'){t.vol=+e.target.value;r.style.setProperty('--v',t.vol);r.querySelector('.vval').textContent=Math.round(t.vol*100);if(ctx&&tg.length)applyGains()}else t.name=e.target.value});
// voice panel: a sidebar beside the roll when there is room (default), otherwise a sheet opened from the floating button
let vcollapsed=false;try{vcollapsed=localStorage.getItem('vpin')==='0'}catch(e){}
let vsheet=false;
const vWide=()=>innerWidth>=900;
function pinLabel(){const b=$('#pinBtn');if(!b)return;const st=document.body.classList.contains('vstatic');const k=st?'vHide':(vWide()?'vPin':'close');b.setAttribute('aria-label',t(k));b.title=t(k);b.dataset.mode=st?'hide':(vWide()?'pin':'close');b.setAttribute('aria-pressed',st)}
// shared backdrop and open/close animation for panels (sheet, popover, dialog)
const _owners=new Set();
function backdrop(owner,on){const el=$('#scrim');on?_owners.add(owner):_owners.delete(owner);el.classList.toggle('plain',!_owners.has('help'));
  if(_owners.size){if(el.hidden){el.hidden=false;void el.offsetWidth}el.classList.add('in')}
  else{el.classList.remove('in');setTimeout(()=>{if(!_owners.size)el.hidden=true},220)}}
const isOpen=el=>el.classList.contains('in');
function animShow(el){el.hidden=false;void el.offsetWidth;el.classList.add('in')}
function animHide(el){el.classList.remove('in');setTimeout(()=>{if(!el.classList.contains('in'))el.hidden=true},200)}
function setSheet2(open){vsheet=open;$('#vside').classList.toggle('open',open);backdrop('voices',open);$('#vfab').setAttribute('aria-expanded',open);if(!open)closeVol();if(open)$('#pinBtn').focus({preventScroll:true})}
let spinned=false;try{spinned=localStorage.getItem('spin')==='1'}catch(e){}
let sFits=true;const sTall=()=>innerHeight>=600;
function spLabel(){const b=$('#spPin');if(!b)return;const d=document.body.classList.contains('sdocked'),can=vWide()&&sTall()&&(sFits||!spinned);b.hidden=!can&&!d;const k=d?'sUnpin':'sPin';b.setAttribute('aria-label',t(k));b.title=t(k);b.dataset.mode=d?'hide':'pin';b.setAttribute('aria-pressed',d)}
function placeVoices(){const side=$('#side'),vs=$('#vside'),mp=$('#morePanel');const vd=vWide()&&!vcollapsed,sd=vWide()&&sTall()&&spinned;
  document.body.classList.add('vpinned');
  if(vd){if(vs.parentNode!==side)side.prepend(vs);vs.classList.add('docked');vs.classList.remove('open');if(vsheet)setSheet2(false)}
  else if(vs.classList.contains('docked')||vs.parentNode===side||vs.closest('.stage')){document.body.appendChild(vs);vs.classList.remove('docked')}
  if(sd){if(mp.parentNode!==side)side.appendChild(mp);mp.classList.add('docked');mp.classList.remove('in');mp.hidden=false;if(typeof backdrop==='function')backdrop('more',false);$('#moreBtn').setAttribute('aria-expanded','false')}
  else if(mp.classList.contains('docked')){document.body.appendChild(mp);mp.classList.remove('docked');mp.hidden=true}
  side.hidden=!(vd||sd);document.body.classList.toggle('vstatic',vd);document.body.classList.toggle('sdocked',sd);
  if(sd){const room=side.clientHeight-mp.offsetHeight-(vd?10:0);if((vd&&room<150)||(!vd&&room<0)){document.body.appendChild(mp);mp.classList.remove('docked');mp.hidden=true;document.body.classList.remove('sdocked');sFits=false;side.hidden=!vd}else sFits=true}
  closeVol();pinLabel();spLabel();if(song)requestAnimationFrame(()=>draw())}
$('#pinBtn').onclick=()=>{const m=$('#pinBtn').dataset.mode;
  if(m==='hide'){vcollapsed=true}else if(m==='pin'){vcollapsed=false;setSheet2(false)}else{setSheet2(false);$('#vfab').focus();return}
  try{localStorage.setItem('vpin',vcollapsed?'0':'1')}catch(e){}placeVoices();if(typeof zoomUI==='function'&&!zoomBars)setTimeout(zoomUI,0)};
$('#vfab').onclick=()=>setSheet2(!vsheet);$('#scrim').onclick=()=>{if(vsheet)setSheet2(false);if(isOpen(_mp))setMore(false);if(isOpen($('#keysheet')))setSheet(false)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vsheet&&!vOpen){e.stopImmediatePropagation();setSheet2(false);$('#vfab').focus()}},true);
let vOpen=null;
function closeVol(){if(!vOpen)return;vOpen.classList.remove('vopen');vOpen.querySelector('.vbtn').setAttribute('aria-expanded','false');vOpen=null}
function openVol(r){closeVol();vOpen=r;r.classList.add('vopen');const b=r.querySelector('.vbtn');b.setAttribute('aria-expanded','true');
  const pop=r.querySelector('.vpop'),bb=b.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=Math.max(8,bb.left-w-8)+'px';pop.style.top=Math.round(bb.top+bb.height/2-h/2)+'px';pop.querySelector('input').focus({preventScroll:true})}
$('#tracks').addEventListener('click',e=>{const b=e.target.closest('.vbtn');if(!b)return;e.stopImmediatePropagation();const r=b.closest('.trk');vOpen===r?closeVol():openVol(r)},true);
document.addEventListener('pointerdown',e=>{if(vOpen&&!e.target.closest('.vopen'))closeVol()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vOpen){e.stopImmediatePropagation();const b=vOpen.querySelector('.vbtn');closeVol();b.focus()}},true);
$('#vside').addEventListener('scroll',closeVol);addEventListener('resize',placeVoices);placeVoices();
// the roll and lyrics redraw whenever their space changes (window, sidebar, edit panels)
if(window.ResizeObserver){const ro=new ResizeObserver(()=>{if(song)draw()});ro.observe($('#rollbox'));ro.observe($('#lyrbox'))}
// settings popover (F3)
const _mp=$('#morePanel');document.body.appendChild(_mp);
function placeMore(){const b=$('#moreBtn').getBoundingClientRect(),w=_mp.offsetWidth,h=_mp.offsetHeight,m=12;
  let left=Math.min(Math.max(m,b.right-w),innerWidth-w-m),top=b.top-h-10;if(top<m)top=Math.min(b.bottom+10,innerHeight-h-m);
  _mp.style.left=Math.max(m,left)+'px';_mp.style.top=Math.max(m,top)+'px'}
function setMore(open){if(_mp.classList.contains('docked'))return;if(open){_mp.style.left=_mp.style.top='';animShow(_mp)}else animHide(_mp);backdrop('more',open);$('#moreBtn').setAttribute('aria-expanded',open)}

$('#moreBtn').onclick=()=>setMore(!isOpen(_mp));
document.addEventListener('pointerdown',e=>{if(isOpen(_mp)&&!e.target.closest('#moreBtn,#morePanel,#scrim'))setMore(false)});
$('#spPin').onclick=()=>{spinned=!document.body.classList.contains('sdocked');try{localStorage.setItem('spin',spinned?'1':'0')}catch(e){}if(spinned&&typeof setMore==='function'&&isOpen($('#morePanel'))){$('#morePanel').classList.remove('in');backdrop('more',false)}placeVoices();if(typeof zoomUI==='function'&&!zoomBars)setTimeout(zoomUI,0)};
placeVoices();
// drawers: swipe to close (down on phones, right on wider screens), like vaul
const sideDrawer=()=>matchMedia('(min-width:768px)').matches;
function dragClose(el,close){let d=null;
  const begin=(x,y,t)=>{if(el.classList.contains('docked'))return;const b=el.getBoundingClientRect();
    d={x0:x,y0:y,t0:performance.now(),dx:0,dy:0,side:sideDrawer(),size:sideDrawer()?b.width:b.height,on:false,dead:false,
       scrolled:(()=>{for(let n=t;n&&n!==el.parentNode;n=n.parentNode)if(n.scrollTop>0)return true;return false})()};};
  const move=(x,y,e)=>{if(!d||d.dead)return;d.dx=x-d.x0;d.dy=y-d.y0;
    if(!d.on){if(Math.hypot(d.dx,d.dy)<8)return;
      const main=d.side?d.dx:d.dy,cross=d.side?d.dy:d.dx;
      if(main>0&&Math.abs(main)>Math.abs(cross)&&(d.side||!d.scrolled)){d.on=true;el.style.setProperty('transition','none','important')}
      else{d.dead=true;return}}
    if(e.cancelable)e.preventDefault();
    const v=Math.max(0,d.side?d.dx:d.dy);el.style.setProperty('transform',d.side?`translateX(${v}px)`:`translateY(${v}px)`,'important')};
  const end=()=>{if(!d)return;const on=d.on,dist=Math.max(0,d.side?d.dx:d.dy),vel=dist/Math.max(1,performance.now()-d.t0);
    const size=d.size;d=null;if(!on)return;el.style.removeProperty('transition');el.style.removeProperty('transform');
    if(dist>size*.25||vel>.5)close()};
  const skip=t=>t.closest('select,textarea');
  el.addEventListener('touchstart',e=>{if(e.touches.length!==1||skip(e.target)){d=null;return}const p=e.touches[0];begin(p.clientX,p.clientY,e.target)},{passive:true});
  el.addEventListener('touchmove',e=>{const p=e.touches[0];move(p.clientX,p.clientY,e)},{passive:false});
  el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  // mouse: grab the handle strip or the header
  el.addEventListener('mousedown',e=>{if(el.classList.contains('docked')||e.button||e.target.closest('button,input,select,textarea,a'))return;
    const b=el.getBoundingClientRect();if(!(e.target.closest('.vhead,.mphead,.morep>:first-child')||e.clientY-b.top<28))return;begin(e.clientX,e.clientY,e.target);
    const mm=ev=>move(ev.clientX,ev.clientY,ev),mu=()=>{removeEventListener('mousemove',mm);removeEventListener('mouseup',mu);end()};
    addEventListener('mousemove',mm);addEventListener('mouseup',mu)});
}
dragClose($('#vside'),()=>setSheet2(false));dragClose(_mp,()=>setMore(false));
// quick toggles in the play bar (wide screens) mirror Click, Count-in and Loop
document.querySelectorAll('.quick [data-for]').forEach(q=>{const real=$('#'+q.dataset.for);q.onclick=()=>real.click();
  const sync=()=>q.setAttribute('aria-pressed',real.getAttribute('aria-pressed'));sync();new MutationObserver(sync).observe(real,{attributes:true,attributeFilter:['aria-pressed']})});
// keyboard shortcut sheet (F5)
const KS={fr:[['Espace','Lecture / pause'],['Entrée','Revenir au début'],['← →','Mesure précédente / suivante'],['P','Mode Modifier'],['C','Mode Marquer'],['D','Comparer avec la version précédente'],['N  ⇧N','Changement suivant, précédent'],['Échap','Quitter un mode, fermer'],['Espace maintenu','Faire glisser la grille (Modifier, Marquer)'],['Maj / ⌘ + clic','Ajouter à la sélection'],['Suppr','Supprimer les notes choisies (Modifier)'],['J E Y','Paroles de la plage choisie (Modifier)'],['⌘Z  ⇧⌘Z','Annuler, rétablir'],['?','Afficher ce panneau']],
  en:[['Space','Play / pause'],['Return','Back to the start'],['← →','Previous / next bar'],['P','Edit mode'],['C','Mark mode'],['D','Compare with the previous version'],['N  ⇧N','Next, previous change'],['Esc','Leave a mode, close'],['Hold Space','Drag the roll (Edit, Mark)'],['Shift / ⌘ + click','Add to the selection'],['Delete','Delete the selected notes (Edit)'],['J E Y','Lyrics for the selected range (Edit)'],['⌘Z  ⇧⌘Z','Undo, redo'],['?','Show this panel']]};
function renderKS(){$('#ksList').innerHTML=(KS[LANG]||KS.en).map(([k,d])=>`<dt>${k.split('  ').map(x=>`<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(d)}</dd>`).join('')}
function setSheet(open){const k=$('#keysheet');if(open){renderKS();animShow(k)}else animHide(k);backdrop('help',open);$('#helpBtn').setAttribute('aria-expanded',open);if(open)$('#ksClose').focus({preventScroll:true})}
$('#helpBtn').onclick=()=>setSheet(!isOpen($('#keysheet')));$('#ksClose').onclick=()=>{setSheet(false);$('#helpBtn').focus()};

document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(isOpen($('#keysheet'))){e.stopImmediatePropagation();setSheet(false);$('#helpBtn').focus();return}if(isOpen(_mp)){e.stopImmediatePropagation();setMore(false);$('#moreBtn').focus();return}}
  if(e.key==='?'&&!typing(e.target)&&!e.metaKey&&!e.ctrlKey){e.preventDefault();setSheet(!isOpen($('#keysheet')))}},true);
// carried-over edits banner (F1)
$('#carryOk').onclick=()=>{if(song&&song.carry)song.carry.done=true;showCarry()};
$('#carryCopy').onclick=()=>{const tx=carryText();(navigator.clipboard?navigator.clipboard.writeText(tx):Promise.reject()).then(()=>{$('#carryCopy').textContent=t('copied')},()=>{window.prompt('',tx)})};
const typing=el=>el.tagName==='TEXTAREA'||el.tagName==='SELECT'||(el.tagName==='INPUT'&&/^(text|search|email|url|tel|password|number)$/.test(el.type));
let spaceHeld=false,spaceUsed=false;
document.addEventListener('keydown',e=>{if(e.code!=='Space'||typing(e.target))return;e.preventDefault();if(e.repeat)return;
  if(editOn||markOn){spaceHeld=true;spaceUsed=false;$('#rollbox').classList.add('panning');return}
  playing?stop():start(true)});
document.addEventListener('keyup',e=>{if(e.code!=='Space')return;if(!typing(e.target))e.preventDefault();
  if(spaceHeld){spaceHeld=false;$('#rollbox').classList.remove('panning');if(!spaceUsed)playing?stop():start(true)}});
document.addEventListener('keydown',e=>{if(typing(e.target)||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='p'){e.preventDefault();$('#editBtn').click()}else if(k==='c'){e.preventDefault();$('#markBtn').click()}else if(editOn&&lsel)return;else if(k==='d'){e.preventDefault();$('#cmp').click()}else if(k==='n'){e.preventDefault();cmpGo(e.shiftKey?-1:1)}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||typing(e.target))return;if(editOn)$('#editBtn').click();else if(markOn)$('#markBtn').click()});
addEventListener('blur',()=>{if(spaceHeld){spaceHeld=false;$('#rollbox').classList.remove('panning')}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key==='Home')&&!typing(e.target)&&e.target.tagName!=='BUTTON'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();$('#home').click()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail>0)b.blur()});

async function loadFile(f){
  if(!f)return;try{if(typeof Midi==='undefined')throw new Error(t('midiNotLoaded'));
    songs.push(fromMidi(new Midi(await f.arrayBuffer()),f.name.replace(/\.midi?$/i,'')));switchTo(songs.length-1)}
  catch(err){$('#sub').innerHTML=`<span class="err">${t('readErr')} ${esc(err.message||err)}</span>`}
}
$('#file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
let dc=0;addEventListener('dragenter',e=>{e.preventDefault();dc++;$('#drop').hidden=false});
addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('#drop').hidden=true}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;$('#drop').hidden=true;loadFile(e.dataTransfer.files[0])});
const ro=new ResizeObserver(()=>draw());ro.observe($('#rollbox'));

/* bridge for app/link.js (project folder, live versions, feedback): the player's state, read through getters */
window.P={get song(){return song},get songs(){return songs},get cur(){return cur},get marks(){return marks},set marks(v){marks=v},
  get LYR(){return LYR},set LYR(v){LYR=v},set LYR_DEFAULT(v){LYR_DEFAULT=v},get editOn(){return editOn},
  switchTo,putSong,fromMidi,demo,lyrInit,renderMarks,saveMarks,changes,posOf,nn,draw,update,renderTabs,t,tt,esc,emsg,editInfo,restartIfPlaying,setDiff,setCompare,cmpGo};
OOMPAH.boot();
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{LANG=b.dataset.lang;try{localStorage.setItem('lang',LANG)}catch(_){}applyLang()});
applyLang();
}
