// Edit mode: selecting, moving and deleting notes, undo, edits kept between versions.
/* editing */
const snap=()=>({n:song.tracks.map(t=>t.notes.map(n=>({...n}))),l:song.lyr?song.lyr.slice():null});
function pushUndo(){(song.undo=song.undo||[]).push(snap());if(song.undo.length>200)song.undo.shift();song.redo=[]}
function restore(st){song.tracks.forEach((t,i)=>{t.notes=st.n[i].map(n=>({...n}))});song.lyr=st.l?st.l.slice():null;saveLyr();esel=new Set()}
function refit(){song.tracks.forEach(t=>{t.notes.sort((a,b)=>a.t-b.t);if(t.notes.length){t.lo=Math.min(...t.notes.map(n=>n.p));t.hi=Math.max(...t.notes.map(n=>n.p))}})}
function commit(){refit();selBox=null;showSel();saveEdits();restartIfPlaying();renderStates();editInfo();update()}
const emsg=t=>{$('#emsg').textContent=t};
function undo(){if(!song.undo||!song.undo.length){emsg(t('nothingUndo'));return}(song.redo=song.redo||[]).push(snap());restore(song.undo.pop());commit();emsg(t('undone'))}
function redo(){if(!song.redo||!song.redo.length){emsg(t('nothingRedo'));return}(song.undo=song.undo||[]).push(snap());restore(song.redo.pop());commit();emsg(t('redone'))}
// every difference with the file as saved, and the same as text lines (what the agent reads)
function changeList(){const out=[];song.tracks.forEach(tr=>{const cur=new Map(tr.notes.map(n=>[n.id,n]));
  tr.orig.forEach(o=>{const n=cur.get(o.id),at=posOf(o.t),x={tr,o,n,at,voice:tr.name};if(!n)out.push({...x,kind:'del',text:`${tr.src}: deleted ${at} ${nn(o.p)}`});else if(n.p!==o.p||Math.abs(n.t-o.t)>1e-6)out.push({...x,kind:'note',toAt:posOf(n.t),text:`${tr.src}: ${at} ${nn(o.p)} → ${posOf(n.t)} ${nn(n.p)}`})})});
  if(song.lyr){const B=song.beats,d=song.lyrDef;let i=0;while(i<B.length){if(song.lyr[i]===d[i]){i++;continue}let j=i;while(j+1<B.length&&song.lyr[j+1]!==d[j+1]&&song.lyr[j+1]===song.lyr[i])j++;out.push({kind:'lyr',i,j,at:bb(i),toAt:bb(j),name:LYR[song.lyr[i]].name,text:`Lyrics: ${bb(i)}${j>i?'–'+bb(j):''} → ${LYR[song.lyr[i]].name}`});i=j+1}}return out}
const changes=()=>changeList().map(c=>'  '+c.text);
function revertChanges(L){pushUndo();L.forEach(c=>{if(c.kind==='lyr'){for(let i=c.i;i<=c.j;i++)song.lyr[i]=song.lyrDef[i]}else{c.tr.notes=c.tr.notes.filter(n=>n.id!==c.o.id);c.tr.notes.push({...c.o})}});
  if(L.some(c=>c.kind==='lyr'))saveLyr();esel=new Set();commit()}
function editInfo(){renderMarks()}
function refitT(tr){tr.notes.sort((a,b)=>a.t-b.t);if(tr.notes.length){tr.lo=Math.min(...tr.notes.map(n=>n.p));tr.hi=Math.max(...tr.notes.map(n=>n.p))}}
const ek=(s={title:''})=>'edits:'+(window.OOMPAH&&OOMPAH.ns||'')+s.title; // kept per song: two songs can both have a "v2"
/* edits are saved with each note's original pitch and time, so a new version of the arrangement can pick up the ones not baked in yet */
function saveEdits(){if(window.OOMPAH)OOMPAH.changed();if(!song.title)return;const tr=song.tracks.map(t=>{const cur=new Map(t.notes.map(n=>[n.id,n]));const o={};t.orig.forEach(x=>{const n=cur.get(x.id);if(!n)o[x.id]={f:[x.p,x.t],to:0};else if(n.p!==x.p||n.t!==x.t)o[x.id]={f:[x.p,x.t],to:[n.p,n.t]}});return o});
  const any=tr.some(o=>Object.keys(o).length);
  try{if(any||localStorage.getItem(ek(song)))localStorage.setItem(ek(song),JSON.stringify({v:2,at:Date.now(),names:song.tracks.map(t=>t.src),tr}))}catch(_){}}
function restoreEdits(s){if(!s.title)return;let e=null;
  try{const old='edits:'+s.title,v=localStorage.getItem(old);if(ek(s)!==old&&v){if(!localStorage.getItem(ek(s)))localStorage.setItem(ek(s),v);localStorage.removeItem(old)}}catch(_){} // saved before songs had their own keys
  try{e=JSON.parse(localStorage.getItem(ek(s))||'null')}catch(_){}
  if(e&&e.v===2){s.tracks.forEach((tr,i)=>{const o=(e.tr||[])[i];if(!o)return;tr.notes=tr.notes.filter(n=>!(o[n.id]&&o[n.id].to===0));tr.notes.forEach(n=>{const v=o[n.id];if(v&&Array.isArray(v.to)){n.p=v.to[0];n.t=v.to[1]}});refitT(tr)});return}
  if(Array.isArray(e)){s.tracks.forEach((tr,i)=>{const o=e[i];if(!o)return;tr.notes=tr.notes.filter(n=>o[n.id]!==0);tr.notes.forEach(n=>{const v=o[n.id];if(Array.isArray(v)){n.p=v[0];n.t=v[1]}});refitT(tr)});return}
  carryEdits(s)}
function carryEdits(s){if(s.older)return;let best=null;
  try{for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);if(!key||!key.startsWith(ek())||key===ek(s))continue;let e;try{e=JSON.parse(localStorage.getItem(key))}catch(_){continue}
    if(!e||e.v!==2||!Array.isArray(e.tr)||!e.tr.some(o=>o&&Object.keys(o).length))continue;if(!best||e.at>best.e.at)best={key,e}}}catch(_){}
  if(!best)return;const from=best.key.slice(ek().length),E=best.e,lost=[],near=(a,b)=>Math.abs(a-b)<.02;let n=0;
  E.tr.forEach((o,i)=>{if(!o)return;const name=(E.names||[])[i];const tr=s.tracks.find(t=>t.src===name)||s.tracks[i];
    Object.values(o).forEach(v=>{if(!v||!v.f)return;const[fp,ft]=v.f;if(!tr){lost.push({name:name||'?',...v});return}
      const hit=tr.notes.find(x=>x.p===fp&&near(x.t,ft)&&!x._c);
      if(hit){if(v.to===0)tr.notes=tr.notes.filter(x=>x!==hit);else{hit.p=v.to[0];hit.t=v.to[1];hit._c=1}n++;return}
      const baked=v.to===0||tr.notes.some(x=>x.p===v.to[0]&&near(x.t,v.to[1]));if(!baked)lost.push({name:tr.src,...v})})});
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
rb.addEventListener('pointermove',e=>{if(!editOn){if(hoverQ!==null){hoverQ=null;draw()}return}const b=rb.getBoundingClientRect(),q=ptQ(e.clientY-b.top);if(q!==hoverQ){hoverQ=q;if(!playing)draw()}});
rb.addEventListener('pointerleave',()=>{if(hoverQ!==null){hoverQ=null;if(!playing)draw()}});
const trackOf=n=>song.tracks.findIndex(t=>t.notes.includes(n));
// while the sound is still asleep, a note waits a moment for it, then is dropped: else all of them would sound together once it wakes
function preview(i,p,v=1){try{ensureCtx();if(ctx.state!=='running'){const at=performance.now();ctx.resume().then(()=>{if(performance.now()-at<120)previewNow(p,v)}).catch(()=>{});return}previewNow(p,v)}catch(_){}}
function previewNow(p,v){try{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type=timbre==='pure'?'sine':'triangle';o.frequency.value=440*2**((p-69)/12);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22*v,t+.01);g.gain.setTargetAtTime(0,t+.28,.05);o.connect(g);g.connect(master);o.start(t);o.stop(t+.7)}catch(_){}}
function editDown(e,x,y){const h=hitNote(x,y),cyc=!!h&&!(e.shiftKey||e.metaKey||e.ctrlKey)&&esel.size===1&&esel.has(h.n)&&h.stack.length>1;
  if(typing(document.activeElement))document.activeElement.blur();selBox=null;
  if(h){if(e.shiftKey||e.metaKey||e.ctrlKey){esel.has(h.n)?esel.delete(h.n):esel.add(h.n)}else if(!esel.has(h.n))esel=new Set([h.n]);
    preview(h.i,h.n.p+transpose+song.tracks[h.i].oct*12);
    edrag={mode:'move',cyc,x0:x,y0:y,hit:h,start:new Map([...esel].map(n=>[n,{p:n.p,t:n.t}])),before:snap(),dq:0,dt:0,axis:null,g:beatAt(h.n.t).len/2}}
  else{if(!(e.shiftKey||e.metaKey||e.ctrlKey))esel=new Set();edrag={mode:'box',x0:x,y0:y,x1:x,y1:y,moved:false}}
  try{rb.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();showSel();draw()}
rb.addEventListener('pointermove',e=>{if(!edrag)return;const b=rb.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  if(edrag.mode==='box'){edrag.x1=x;edrag.y1=y;if(Math.abs(x-edrag.x0)+Math.abs(y-edrag.y0)>6)edrag.moved=true;draw();return}
  const dx=x-edrag.x0,dy=y-edrag.y0;if(!edrag.axis&&!e.shiftKey&&Math.abs(dx)+Math.abs(dy)>8)edrag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  let dq=Math.round(-dy/view.rh),dt=Math.round(dx/view.W*view.win/edrag.g)*edrag.g;if(edrag.axis==='x')dq=0;if(edrag.axis==='y')dt=0;
  if(dq===edrag.dq&&Math.abs(dt-edrag.dt)<1e-9)return;const qc=dq!==edrag.dq;edrag.dq=dq;edrag.dt=dt;
  edrag.start.forEach((s,n)=>{n.p=Math.max(21,Math.min(108,s.p+dq));n.t=Math.max(0,s.t+dt)});song.tracks.forEach(t=>t.notes.sort((a,b)=>a.t-b.t));
  if(qc){const h=edrag.hit;preview(h.i,h.n.p+transpose+song.tracks[h.i].oct*12)}draw()});
rb.addEventListener('pointerup',()=>{if(!edrag)return;const d=edrag;edrag=null;
  if(d.mode==='box'){if(d.moved){const ta=ptT(Math.min(d.x0,d.x1)),tb=ptT(Math.max(d.x0,d.x1)),qa=ptQ(Math.max(d.y0,d.y1)),qb=ptQ(Math.min(d.y0,d.y1));
    song.tracks.forEach(tr=>{if(tr.on===false)return;const sh=transpose+tr.oct*12;tr.notes.forEach(n=>{const q=n.p+sh;if(n.t<tb&&n.t+n.d>ta&&q>=qa&&q<=qb)esel.add(n)})});selBox={ta,tb,qa,qb}}showSel();draw();return}
  if(!d.dq&&!d.dt&&d.cyc){const nx=nextInStack(d.hit);esel=new Set([nx.n]);preview(nx.i,nx.n.p+transpose+song.tracks[nx.i].oct*12);showSel();draw();return}
  if(d.dq||d.dt){(song.undo=song.undo||[]).push(d.before);if(song.undo.length>200)song.undo.shift();song.redo=[];
    const ids=new Set([...d.start.keys()].map(n=>n.id));commit();emsg(t('moved',{n:d.start.size}))}});
function cancelEdit(){if(edrag&&edrag.mode==='move'&&(edrag.dq||edrag.dt))restore(edrag.before);edrag=null;showSel();draw()}
rb.addEventListener('pointercancel',()=>{if(edrag)cancelEdit()});
function nudge(dq,dt){if(!esel.size)return;pushUndo();esel.forEach(n=>{n.p=Math.max(21,Math.min(108,n.p+dq));n.t=Math.max(0,n.t+dt*beatAt(n.t).len/2)});
  const n=[...esel][0],i=trackOf(n);refit();showSel();saveEdits();restartIfPlaying();renderStates();editInfo();update();if(dq&&i>=0)preview(i,n.p+transpose+song.tracks[i].oct*12)}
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
  else if(e.key==='Escape'&&(esel.size||selBox||lsel)){e.stopImmediatePropagation();clearSel();lsel=null;lyrBtns();draw()}}); // first Esc: the selection; the next one leaves the mode
$('#eundo').onclick=undo;$('#eredo').onclick=redo;
function resetEdits(){pushUndo();song.tracks.forEach(t=>{t.notes=t.orig.map(n=>({...n}))});if(song.lyr)song.lyr=song.lyrDef.split('');saveLyr();esel=new Set();commit();emsg(t('resetDone'))}
$('#editBtn').onclick=()=>{if(editOn&&$('#mcom').value.trim())addMark(); // a comment typed but not added yet is kept
  editOn=!editOn;$('#lyrbox').classList.toggle('editing',editOn);if(!editOn){lsel=null;lyrBtns();clearSel()}else showSel();
  $('#editBtn').setAttribute('aria-pressed',editOn);rb.classList.toggle('marking',editOn);$('#editp').hidden=!editOn;emsg('');editInfo();draw()};
// carried-over edits banner (F1)
$('#carryOk').onclick=()=>{if(song&&song.carry)song.carry.done=true;showCarry()};
$('#carryCopy').onclick=()=>{const tx=carryText();(navigator.clipboard?navigator.clipboard.writeText(tx):Promise.reject()).then(()=>{$('#carryCopy').textContent=t('copied')},()=>{window.prompt('',tx)})};
