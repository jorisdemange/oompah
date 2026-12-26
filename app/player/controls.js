// Play bar and settings: speed, key, sound, loop, zoom, roll height, voice buttons.
/* controls */
$('#play').onclick=()=>playing?stop():start(true);
$('#home').onclick=()=>seekTo(loopOn?loopRange()[0]:0);
let seekWas=false;
$('#seek').oninput=e=>{const np=Math.max(0,Math.min(song.dur,+e.target.value));if(playing){seekWas=true;stop()}scrubSound(pos,np);pos=np;update()};
$('#seek').onchange=()=>{if(seekWas){seekWas=false;start(false)}};
const tog=(id,f)=>$(id).onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);f(v)};
tog('#metro',v=>{metroOn=v;if(ctx)applyMetro()});tog('#count',v=>setCount(v?lastCount:0));tog('#loop',v=>{loopOn=v;draw()});
// count-in: how many bars, 0 is off; switched on again, it takes the last length
function setCount(n){countIn=n;if(n)lastCount=n;$('#count').setAttribute('aria-pressed',n>0);document.querySelectorAll('#countSeg button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===n))}
$('#countSeg').onclick=e=>{const b=e.target.closest('button');if(b)setCount(+b.dataset.n)};
$('#mvol').oninput=e=>{metroVol=+e.target.value;if(ctx)applyMetro()};
const setLoop=()=>{const n=song.bars.length;loopA=Math.max(1,Math.min(n,+$('#la').value||1));loopB=Math.max(loopA,Math.min(n,+$('#lb').value||loopA));draw()};
$('#la').onchange=$('#lb').onchange=setLoop;
const setRate=r=>{const was=playing?curPos():pos;rate=Math.max(.2,Math.min(2,r));$('#rate').value=rate;$('#rateOut').textContent=$('#rateTxt').textContent=Math.round(rate*100)+'%';$('#bpm').textContent=$('#bpmIn').value=Math.round(song.bpm*rate);if(playing){pos=was;start(false)}};
$('#rate').oninput=e=>setRate(+e.target.value);
$('#bpmIn').onchange=e=>{const v=+e.target.value;if(v>0)setRate(v/song.bpm)};
function semiUI(){$('#tOut').nextElementSibling.textContent=t('semi',{n:transpose})}
const tr=d=>{transpose=Math.max(-12,Math.min(12,transpose+d));$('#tOut').textContent=(transpose>0?'+':'')+transpose;semiUI();renderStates();restartIfPlaying();update()};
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
  if(e.target.type==='range'){t.vol=+e.target.value;r.style.setProperty('--v',t.vol);r.querySelector('.vval').textContent=Math.round(t.vol*100);if(ctx&&tg.length)applyGains()}});
// a voice's name: Enter or leaving it keeps it, Escape leaves it as it was, empty goes back to the name in the file
$('#tracks').addEventListener('keydown',e=>{const f=e.target;if(!f.classList.contains('tname'))return;if(e.key==='Enter'&&!e.isComposing)f.blur();else if(e.key==='Escape'){e.stopPropagation();f.value=song.tracks[+f.closest('.trk').dataset.i].name;f.blur()}});
$('#tracks').addEventListener('change',async e=>{const f=e.target;if(!f.classList.contains('tname'))return;const i=+f.closest('.trk').dataset.i,tr=song.tracks[i],v=f.value.trim().replace(/\s+/g,' ');const shown=f.value=v||tr.src;
  try{await OOMPAH.nameVoice(i,v)}catch(x){OOMPAH.toast(String(x.message||x))}if(f.value===shown)f.value=tr.name;drawRecap()});
