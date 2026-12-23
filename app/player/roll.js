// Drawing the piano roll and the position display.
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
