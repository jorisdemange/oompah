// The voice rows, and putting a song on screen (setSong).
function renderTracks(){
  $('#tracks').innerHTML=song.tracks.map((t,i)=>`<div class="trk" data-i="${i}" style="--c:var(${voiceVar(i)});--c-on:var(${voiceVar(i)}-on)">
    <span class="chip"></span><input class="tname" maxlength="60" autocomplete="off" spellcheck="false" value="${esc(t.name)}" aria-label="${tt('vName',{n:i+1})}">
    <span class="rng">${nnD(t.lo)}–${nnD(t.hi)}</span><b class="now">·</b>
    <span class="ms"><button data-a="m" aria-pressed="false" title="${tt('muteTitle')}">M</button><button data-a="s" aria-pressed="false" title="${tt('soloTitle')}">S</button><button data-a="f" aria-pressed="false" title="${tt('focusTitle')}" aria-label="${tt('focusAria',{n:i+1})}">F</button></span>
    <button class="vbtn" data-a="v" aria-label="${tt('vVol',{n:i+1})}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <span class="vpop"><input type="range" min="0" max="1" step="0.05" value="${t.vol}" aria-label="${tt('vVol',{n:i+1})}"><output class="vval">${Math.round(t.vol*100)}</output><span class="oct"><button data-a="od" aria-label="${tt('octDown')}">−</button><span class="ov">oct 0</span><button data-a="ou" aria-label="${tt('octUp')}">+</button></span></span></div>`).join('');
  document.querySelectorAll('.trk').forEach(r=>{r.querySelector('.tname').title=r.querySelector('.rng').textContent});
  pinLabel();
  renderStates();
}
function renderStates(){song.tracks.forEach((t,i)=>{const r=document.querySelector(`[data-i="${i}"]`);if(!r)return;r.classList.toggle('off',t.on===false);
  r.querySelector('[data-a=m]').setAttribute('aria-pressed',t.mute);r.querySelector('[data-a=s]').setAttribute('aria-pressed',t.solo);r.querySelector('[data-a=f]').setAttribute('aria-pressed',focus.has(i));r.querySelector('input[type=range]').value=t.vol;r.style.setProperty('--v',t.vol);r.querySelector('.vval').textContent=Math.round(t.vol*100);
  const s=transpose+t.oct*12;r.querySelector('.rng').textContent=nnD(t.lo+s)+'–'+nnD(t.hi+s);r.querySelector('.ov').textContent='oct '+(t.oct>0?'+':'')+t.oct})}
function ui(){$('#play').setAttribute('aria-pressed',playing);$('#play').setAttribute('aria-label',t(playing?'pause':'play'));
  $('#pi').setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4v16l13-8z')}
// the title: the song's own (project.json, can be changed here), or the file's name for one opened by hand
function showTitle(){if(!song)return;const own=song.file&&window.OOMPAH&&OOMPAH.project&&OOMPAH.project.title,b=$('#titleBtn');b.textContent=own||song.name||song.title||'';b.disabled=!own}
function setSong(s,keep){
  stop();song=s;if(!s.restored){s.restored=true;restoreEdits(s);lyrInit(s)}showCarry();selBox=null;esel=new Set();if(typeof showSel==='function')showSel();focus=s.focus??new Set();savedVols=s.savedVols??null;
  if(keep){const k=Math.min(keep.bar,s.bars.length-1),bl=(s.bars[k+1]??s.dur)-s.bars[k];pos=Math.max(0,Math.min(s.dur,s.bars[k]+keep.frac*bl))}else pos=0;
  tg.forEach(g=>g.disconnect());tg=[];if(ctx)buildGains();
  {const any=song.tracks.some(t=>t.solo);song.tracks.forEach(t=>{t.on=any?t.solo:!t.mute})}
  $('#seek').max=song.dur;$('#bpm').textContent=$('#bpmIn').value=Math.round(song.bpm*rate);
  showTitle();
  const nb=song.bars.length;$('#la').max=$('#lb').max=nb;
  if(keep){loopA=Math.min(loopA,nb);loopB=Math.max(loopA,Math.min(loopB,nb))}else{loopA=1;loopB=Math.min(8,nb)}$('#la').value=loopA;$('#lb').value=loopB;
  renderTracks();renderTabs();renderMarks();cmpUI();if(window.OOMPAH)OOMPAH.versionUI();update();
}
