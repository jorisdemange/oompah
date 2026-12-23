// Comments on selected notes, and the list of what is waiting to be sent (comments and edits).
const beatAt=t=>{const B=song.beats;const k=Math.max(0,lb(B,t+1e-4)-1),b=B[k],nx=B[k+1];return{b,len:nx?nx.t-b.t:60/song.bpm}};
const posOf=t=>{const{b,len}=beatAt(t);const beat=Math.round((b.b+(t-b.t)/len)*4)/4;return `${b.bar}.${+beat.toFixed(2)}`};
const barOf=t=>beatAt(t).b.bar;
const durOf=n=>{const r=Math.round(n.d/beatAt(n.t).len*4)/4||.25;return r+(r===1?' beat':' beats')};
function selText(){if(!esel.size&&!selBox)return '';const by={};let tmin=Infinity,tmax=-Infinity;
  song.tracks.forEach((tr,i)=>{const ns=tr.notes.filter(n=>esel.has(n));if(ns.length)by[i]=ns});
  const lines=Object.keys(by).map(Number).sort((a,b)=>a-b).map(i=>{const ns=by[i].sort((a,b)=>a.t-b.t);ns.forEach(n=>{tmin=Math.min(tmin,n.t);tmax=Math.max(tmax,n.t)});
    return `  ${song.tracks[i].name}: `+ns.map(n=>`${posOf(n.t)} ${nn(n.p)} (${durOf(n)})`).join(', ')});
  if(!esel.size){tmin=selBox.ta;tmax=selBox.tb;lines.push(`  (no notes selected; empty area ${nn(selBox.qa)}–${nn(selBox.qb)})`)}
  if(song.lyr){const a=beatIdx(tmin),b=beatIdx(tmax);lines.push('  Lyrics: '+lyrRuns(a,b).map(([k,x,y])=>`${LYR[k].name} ${bb(x)}${y>x?'–'+bb(y):''}`).join(', '))}
  const b1=barOf(tmin),b2=barOf(tmax);const p1=posOf(tmin),p2=posOf(tmax);let head=`${song.title||'Demo'}, ${b1===b2?'bar '+b1:'bars '+b1+'–'+b2}${p1===p2?'':` (${p1} to ${p2})`}`;
  if(song.map){const ent=[];for(let b=b1;b<=b2;b++)if(song.map.B[b-1])ent.push(song.map.B[b-1]);
    if(ent.length){const secs=[...new Set(ent.map(e=>song.map.L[e[0]]))];const o1=ent[0][1],o2=ent[ent.length-1][1];head+=` · section: ${secs.join(' / ')}`+(o1!=null?` · original file ${o1===o2?'bar '+o1:'bars '+o1+'–'+o2}`:'')}}
  if(transpose||song.tracks.some(t=>t.oct))head+=' · note names as written in the file, not transposed';
  return head+'\n'+lines.join('\n')}
const whereOf=text=>text.split('\n')[0].replace(/^.*?, (?=bars? \d)/,'').replace(/ · (section|original file|note names).*$/,'');
const whereWords=text=>whereOf(text).replace(/^bar(s?) /,(_,s)=>t(s?'barsAt':'barAt')+' ').replace(' to ',' '+t('to')+' ');
const markSub=m=>[whereWords(m.text),...m.text.split('\n').slice(1).map(l=>(l.match(/^  (.+?): /)||[])[1]).filter(v=>v&&v!=='Lyrics')].join(' · ');
function showSel(){const t=selText(),el=$('#selTxt');el.title=t;
  el.textContent=t?[whereOf(t),...t.split('\n').slice(1).filter(l=>!/^  Lyrics:/.test(l)).map(l=>l.trim())].join(' · '):tt('selHint')+(song&&song.lyr&&innerWidth>=900?' '+tt('lyrSel'):'');$('#madd').disabled=!t}
function saveMarks(){try{localStorage.setItem('marks',JSON.stringify(marks))}catch(_){}if(window.OOMPAH)OOMPAH.changed()}
// what is waiting to be sent: each comment, and the notes the singer changed (one row, reset together)
function renderMarks(){const ol=$('#mlist');ol.innerHTML='';
  const row=(head,sub,full,off)=>{const li=document.createElement('li'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span'),x=document.createElement('button');
    b.textContent=head;s.textContent=sub;d.append(b,s);d.title=full;x.textContent='×';x.setAttribute('aria-label',t('removeItem')+' : '+(head||sub));x.onclick=off;li.append(d,x);ol.append(li)};
  marks.forEach((m,i)=>row(m.com,markSub(m),m.text,()=>{marks.splice(i,1);saveMarks();renderMarks()}));
  const c=song?changes():[];if(c.length)row(t('editsN',{n:c.length}),c.slice(0,6).map(x=>x.trim()).join(' · ')+(c.length>6?' …':''),c.join('\n'),resetEdits)}
const markText=(m,i)=>`#${i+1} ${m.text}${m.com?'\n  Comment: '+m.com:''}`;
function copyText(t,done=()=>emsg(tt('copied'))){const o=$('#eout');o.value=t;const ok=()=>{o.hidden=true;done()};const fail=()=>{if(!editOn)$('#editBtn').click();o.hidden=false;o.focus();o.select();emsg(tt('copyBlocked'))};
  try{navigator.clipboard.writeText(t).then(ok,fail)}catch(_){fail()}}
function clearSel(){esel=new Set();selBox=null;showSel()}
function addMark(){const t=selText();if(!t)return;marks.push({text:t,com:$('#mcom').value.trim()});$('#mcom').value='';clearSel();if(window.OOMPAH)OOMPAH.commented();saveMarks();renderMarks();draw()}
$('#madd').onclick=addMark;
$('#mcom').addEventListener('keydown',e=>{if(e.key==='Escape'){e.target.blur();return}if(e.key!=='Enter')return;e.preventDefault();
  if((e.metaKey||e.ctrlKey)&&window.OOMPAH&&OOMPAH.linked)$('#sendBtn').click();else if(!$('#madd').disabled){addMark();e.target.blur()}});
$('#ecopy').onclick=()=>{const c=changes();if(!marks.length&&!c.length){emsg(t('noChanges'));return}
  copyText([marks.length&&'Marks on the rehearsal player:\n\n'+marks.map(markText).join('\n\n'),c.length&&`Edits to ${song.title||'Demo'} (${c.length}):\n`+c.join('\n')].filter(Boolean).join('\n\n'))};
$('#eclear').onclick=e=>{const b=e.currentTarget;if(!marks.length&&!changes().length)return;
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent=t('clearSure');setTimeout(()=>{delete b.dataset.sure;b.textContent=t('clearAll')},3000);return}
  delete b.dataset.sure;b.textContent=t('clearAll');marks=[];saveMarks();if(changes().length)resetEdits();else renderMarks()};
try{marks=JSON.parse(localStorage.getItem('marks')||'[]')||[]}catch(_){marks=[]}
