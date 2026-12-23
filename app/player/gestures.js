// Mouse and touch on the roll: scrub, glide, pinch, drag a box.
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
