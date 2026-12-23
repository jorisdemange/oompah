// Open songs, and switching between them or between versions in the same place.
/* tabs */
let songs=[],cur=-1;
function renderTabs(){$('#tabs').innerHTML=songs.length<2?'':songs.map((s,i)=>`<span class="tab${i===cur?' on':''}"><button data-t="${i}" role="tab" aria-selected="${i===cur}">${esc(s.title||'Demo')}</button>${s.file?'':`<button class="x" data-x="${i}" aria-label="${t('closeTab',{t:esc(s.title||'Demo')})}">×</button>`}</span>`).join('')}
function switchTo(i){if(i===cur&&song)return;show(i)}
// another version of the song at tab i, in the same place: same bar, and the voices keep their mute, solo, volume and octave
function putSong(i,s){const o=songs[i];if(o===s){switchTo(i);return}if(i===cur){o.focus=focus;o.savedVols=savedVols}
  const same=o.tracks.length===s.tracks.length&&o.tracks.every((t,k)=>t.src===s.tracks[k].src);
  if(same){s.tracks.forEach((t,k)=>{const f=o.tracks[k];t.mute=f.mute;t.solo=f.solo;t.vol=f.vol;t.oct=f.oct});s.focus=new Set(o.focus||[]);s.savedVols=o.savedVols}
  songs[i]=s;show(i)}
function show(i){
  const was=playing;let keep=null;
  if(song){const p=curPos();let k=0;while(k+1<song.bars.length&&song.bars[k+1]<=p+1e-4)k++;const bl=(song.bars[k+1]??song.dur)-song.bars[k];keep={bar:k,frac:bl>0?(p-song.bars[k])/bl:0};song.focus=focus;song.savedVols=savedVols}
  cur=i;setSong(songs[i],keep);if(was)start(false);
}
function closeTab(i){if(songs.length<2)return;if(i===cur){cur=-1;songs.splice(i,1);switchTo(Math.min(i,songs.length-1))}else{songs.splice(i,1);if(i<cur)cur--;renderTabs()}}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!=null)closeTab(+b.dataset.x);else if(b.dataset.t!=null)switchTo(+b.dataset.t)});
