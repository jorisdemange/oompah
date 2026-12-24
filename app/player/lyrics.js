// The lyrics strip.
/* lyrics */
let LYR={J:{name:'Jean',c:'#5E86C2'},E:{name:'Elodie',c:'#4E9E78'},Y:{name:'Yves',c:'#C8604B'},C:{name:'CLAP',c:'#6B655C',pick:false}},LYR_DEFAULT='J';
let lsel=null,ldrag=null;
const beatIdx=t=>Math.max(0,lb(song.beats,t+1e-4)-1);
const bb=i=>{const x=song.beats[i];return x?`${x.bar}.${x.b}`:'?'};
function lyrRuns(a,b){const r=[];for(let i=a;i<=b;i++){const k=song.lyr[i];if(r.length&&r[r.length-1][0]===k)r[r.length-1][2]=i;else r.push([k,i,i])}return r}
function lyrDefault(s){const a=Array(s.beats.length).fill(s.lyrDefaultKey||LYR_DEFAULT);(s.lyrSpec||[]).forEach(([k,b1,t1,b2,t2])=>s.beats.forEach((x,i)=>{const v=x.bar*10+x.b;if(v>=b1*10+t1&&v<=b2*10+t2)a[i]=k}));return a.join('')}
function lyrInit(s){if(!s.lyrSpec){s.lyr=null;s.lyrDef='';return}s.lyrDef=lyrDefault(s);s.lyr=s.lyrDef.split('');let v=null;if(s.title&&!(window.OOMPAH&&OOMPAH.linked))try{v=JSON.parse(localStorage.getItem('lyrd:'+s.title)||'null')}catch(_){}if(v&&typeof v==='object')for(const i in v)if(s.lyr[i]&&LYR[v[i]])s.lyr[i]=v[i]}
function saveLyr(){if(window.OOMPAH)OOMPAH.lyricsChanged();if(!song||!song.title||!song.lyr||(window.OOMPAH&&OOMPAH.linked))return;const d={};song.lyr.forEach((k,i)=>{if(k!==song.lyrDef[i])d[i]=k});try{localStorage.setItem('lyrd:'+song.title,JSON.stringify(d))}catch(_){}}
function lyrBtns(){document.querySelectorAll('.lyrrow button').forEach(b=>b.disabled=!lsel);const r=$('.lyrrow');if(r)r.hidden=!lsel}
function setLyr(k){if(!lsel||!LYR[k])return;pushUndo();for(let i=lsel.a;i<=lsel.b;i++)song.lyr[i]=k;saveLyr();editInfo();emsg(t('lyrSet',{name:LYR[k].name,r:bb(lsel.a)+(lsel.b>lsel.a?'–'+bb(lsel.b):'')}));update()}
function drawLyr(p){const cv=$('#lyr'),W=cv.clientWidth,H=cv.clientHeight,r=devicePixelRatio||1;if(!W||!song.lyr)return;
  if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
  const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H);const {x0,win}=view,X=t=>(t-x0)/win*W,B=song.beats;
  c.font='600 13px "Special Gothic",sans-serif';c.textBaseline='middle';
  for(let i=Math.max(0,lb(B,x0)-1);i<B.length&&B[i].t<x0+win;){const k=song.lyr[i];let j=i;while(j+1<B.length&&song.lyr[j+1]===k&&!B[j+1].down)j++;
    const ta=B[i].t,tb=j+1<B.length?B[j+1].t:song.dur,on=ta<=p&&p<tb,xa=X(ta)+1,xb=X(tb)-1,w=xb-xa;c.fillStyle=LYR[k].c;c.globalAlpha=on?1:.78;c.beginPath();c.roundRect?c.roundRect(xa,3,w,H-6,5):c.rect(xa,3,w,H-6);c.fill();if(on){c.strokeStyle=getComputedStyle(document.body).color;c.lineWidth=1.5;c.stroke()}c.globalAlpha=1;
    let t=LYR[k].name;const mw=w-10;if(mw>6){if(c.measureText(t).width>mw){let n=t.length-1;while(n>0&&c.measureText(t.slice(0,n)+'…').width>mw)n--;t=n>0?t.slice(0,n)+'…':''}if(t){c.fillStyle='#fff';c.fillText(t,xa+5,H/2)}}
    i=j+1}
  if(lsel){const xa=X(B[lsel.a].t),xb=X(lsel.b+1<B.length?B[lsel.b+1].t:song.dur);c.strokeStyle=getComputedStyle(document.body).color;c.lineWidth=2.5;c.strokeRect(xa+1,2,xb-xa-2,H-4)}
  const px=X(p);c.fillStyle=cssCol('--acc-line');c.fillRect(px-1,0,2,H)}
{const lb2=$('#lyrbox'),idxAt=e=>{const b=lb2.getBoundingClientRect();return beatIdx(view.x0+(e.clientX-b.left)/b.width*view.win)};
  lb2.addEventListener('pointerdown',e=>{if(!song.lyr)return;const i=idxAt(e);if(!editOn){seekTo(song.beats[i].t);return}ldrag={a:i};lsel={a:i,b:i};try{lb2.setPointerCapture(e.pointerId)}catch(_){}lyrBtns();draw()});
  lb2.addEventListener('pointermove',e=>{if(!ldrag)return;const i=idxAt(e);lsel={a:Math.min(ldrag.a,i),b:Math.max(ldrag.a,i)};draw()});
  lb2.addEventListener('pointerup',()=>{ldrag=null});lb2.addEventListener('pointercancel',()=>{ldrag=null})}
document.querySelectorAll('.lyrrow button').forEach(b=>b.onclick=()=>setLyr(b.dataset.l));
