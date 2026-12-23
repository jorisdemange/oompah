// Sound: voices, click, volumes.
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
