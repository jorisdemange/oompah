// Playing: start, stop, seek, loop, scheduling notes ahead.
/* transport */
const lb=(a,p)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].t<p)lo=m+1;else hi=m}return lo};
const ctxOf=p=>{const s=segs[segs.length-1];return s.c+(p-s.p)/rate};
function curPos(){if(!playing)return pos;const n=ctx.currentTime;let s=segs[0];for(const x of segs)if(x.c<=n)s=x;return n<s.c?s.p:s.p+(n-s.c)*rate}
const loopRange=()=>{const A=song.bars[Math.min(loopA,song.bars.length)-1]||0,B=loopB<song.bars.length?song.bars[loopB]:song.dur;return[A,B]};
let unlocked=false;
function unlockIOS(){ // makes the sound ignore the iPhone's silent switch; it also pauses other apps' music, so only when sound is wanted
  if(unlocked)return;unlocked=true;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
    w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
    const el=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));el.loop=true;el.setAttribute('playsinline','');const pr=el.play();if(pr&&pr.catch)pr.catch(()=>{unlocked=false});}catch(e){}
  try{const s=ctx.createBufferSource();s.buffer=ctx.createBuffer(1,1,22050);s.connect(ctx.destination);s.start(0)}catch(e){}
}
// Phones allow sound only from a finished touch (not while a finger moves), and forget it when the page starts again, as it does for
// each song. So every touch, click or key wakes the sound, not just Play: dragging the notes must be heard without having found Play.
for(const k of['touchstart','pointerdown','touchend','pointerup','click','keydown'])addEventListener(k,e=>{
  if(document.body.classList.contains('empty'))return;ensureCtx();if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(/^(touchend|pointerup|click)$/.test(k)&&e.target.closest&&e.target.closest('#rollbox,.seekwrap')){unlockIOS();
    // some iPhones accept a tap only, not the end of a drag: then say so, until the sound is there
    if(k==='touchend')setTimeout(()=>{if(ctx.state==='running')return;OOMPAH.toast(t('soundTap'),12000);ctx.addEventListener('statechange',()=>OOMPAH.toast.hide?.(),{once:true})},350)}},{capture:true,passive:true});
function start(withCount){
  ensureCtx();unlockIOS();ctx.resume();if(tg.length!==song.tracks.length)buildGains();hush();beatQ=[];
  const now=ctx.currentTime;let lead=.08;
  if(withCount&&countIn){const bi=Math.min(lb(song.beats,pos-1e-6),song.beats.length-1),b=song.beats[bi],nx=song.beats[bi+1],spb=(nx?nx.t-b.t:60/song.bpm)/rate;
    const tot=countIn*b.num;for(let k=0;k<tot;k++){click(now+lead+k*spb,k%b.num===0,true);beatQ.push({c:now+lead+k*spb,b:k%b.num+1,num:b.num,count:true,left:tot-k})}lead+=tot*spb}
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
