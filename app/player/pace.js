// Info panel: the three characters march to the song, one step per beat, on the same clock as the lights. The slider under them is
// their pace, in steps a minute, down to 0: they stop and wait. While the music plays, the singer's own pace holds until 3 seconds
// after letting go, then eases back to the song's. With the music stopped, it stays where it was put. The drawing is in ../gaits.js.
let paceFree; // the same for the first screen: no song there, so only the singer's pace, 170 to begin with, and it stays where it is put
let paceStep; // (seconds since the last picture) => the drawing; called by SPLASH.scene in splash.js, only while the panel is open
(()=>{
const HOLD=3,BACK=1.8,REST=12; // REST: under this, standing still
const out=u=>1-(1-u)**3,ss=u=>u*u*(3-2*u),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* the wave, drawn over a real slider: dark up to the knob, pale after it */
const wave=(a,b)=>{let s='';for(let i=0,N=Math.max(1,Math.ceil((b-a)/3));i<=N;i++){const x=a+(b-a)*i/N;s+=`${i?'L':'M'}${x.toFixed(1)} ${(22-4*Math.sin(x/28*2*Math.PI)).toFixed(1)}`}return s};
function slider(box){
  const inp=box.querySelector('input'),[rail,done,knob]=box.querySelector('svg').children;let W=0,shown=-1;
  inp.onkeydown=e=>{if(/^(Arrow|Page|Home|End)/.test(e.key))e.stopPropagation()}; // these move the slider, not the song
  return{inp,show(p){const w=inp.clientWidth;if(!w||(w===W&&Math.abs(p-shown)<.05))return;
    if(w!==W){W=w;rail.setAttribute('d',wave(11,w-11))}shown=p;
    const x=11+(w-22)*p/inp.max;done.setAttribute('d',wave(11,x));knob.setAttribute('cx',x);knob.setAttribute('cy',22-4*Math.sin(x/28*2*Math.PI));
    const t=Math.round(p)+' BPM';if(inp.getAttribute('aria-valuetext')!==t)inp.setAttribute('aria-valuetext',t)}}}
/* ---- the first screen ---- */
{const s=slider($('#emPaceBox'));let bpm=170,beat=.4,still=0,time=0;
paceFree=d=>{const v=+s.inp.value;time+=d;beat+=v/60*d;bpm+=(v-bpm)*(1-Math.exp(-d/.15));still=clamp(still+(v<REST?d/.4:-d/.3),0,1);s.show(v);
  return SPLASH.troop({beat,bpm,time,still:ss(still),who:'oompah'})}} // one after the other, oom-pah-pah: never in step here
/* ---- the info panel ---- */
const{inp,show}=slider($('#ksPaceBox'));
let v=0,beat=0,off=0,raw=0,bpm=0,still=1,time=0,held=false,touched=0,mine=false,back=null,was=false;
/* where the music is, in steps: a whole number on every beat that is heard */
function heard(){
  const B=song.beats,wait=segs[0].c-ctx.currentTime,p=curPos();
  const i=Math.max(0,lb(B,p+1e-4)-1),b=B[i],nx=B[i+1],d=(nx?nx.t-b.t:i?b.t-B[i-1].t:60/song.bpm)||.5,speed=60/d*rate;
  const g=speed<=240?1:b.num%3?2:3; // fast little beats (6/8, 3/8): a step every two or three
  const at=(wait>0&&lit&&lit.count?0:(p-b.t)/d)-Math.max(0,wait)*rate/d; // before the first note: back from it, on the clicks of the count-in
  return{speed:speed/g,raw:b.bar*Math.ceil(b.num/g)+(b.b-1+at)/g}}
/* ease back to the song (or to 0 when it stops); lands on its beat, on whichever foot is nearer */
function goBack(h){mine=false;back={from:v,t:time,free:beat};
  if(h)off=Math.round(beat+(h.speed-(h.speed-v)/4)/60*BACK-(h.raw+h.speed/60*BACK))}
paceStep=d=>{
  time+=d;const h=song&&playing?heard():null;
  if(h){if(was&&Math.abs(h.raw-raw-h.speed/60*d)>.5)off+=Math.round(raw+h.speed/60*d-h.raw);raw=h.raw} // a loop or a jump: the next step is still with the other foot
  if(h&&!was&&!held){if(d)goBack(h);else{mine=false;back=null;v=h.speed;beat=raw+off;still=0}}
  else if(!h&&was&&!mine)goBack(null);
  else if(h&&mine&&!held&&time-touched>=HOLD)goBack(h);
  was=!!h;
  const u=back?clamp((time-back.t)/BACK,0,1):1;
  if(mine)beat+=v/60*d;
  else if(h){v=back?back.from+(h.speed-back.from)*out(u):h.speed;
    if(back){back.free+=v/60*d;beat=Math.max(beat,back.free+(raw+off-back.free)*ss(u))}else beat=raw+off}
  else if(back)v=back.from*(1-out(u));
  if(u===1)back=null;
  still=clamp(still+(v<REST||(!h&&!mine)?d/.4:-d/.3),0,1);bpm+=(v-bpm)*(1-Math.exp(-d/.15));
  show(mine?+inp.value:v);if(!mine)inp.value=Math.round(v);return SPLASH.troop({beat,bpm,time,still:ss(still)})};
const mineNow=()=>{mine=true;back=null;touched=time};
inp.onpointerdown=()=>{held=true;inp.value=Math.round(v);mineNow()};
for(const e of['pointerup','pointercancel'])addEventListener(e,()=>{if(held){held=false;touched=time}});
inp.oninput=()=>{mineNow();v=+inp.value};
})();
