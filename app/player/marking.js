// Mark mode: selecting notes, describing them, the list of marks.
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
