// Highlighting what changed since the previous version (the comparison itself is in ../compare.js).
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
