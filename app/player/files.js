// Opening MIDI files: the button and drag and drop.
async function loadFile(f){
  if(!f)return;try{if(typeof Midi==='undefined')throw new Error(t('midiNotLoaded'));
    songs.push(fromMidi(new Midi(await f.arrayBuffer()),f.name.replace(/\.midi?$/i,'')));switchTo(songs.length-1)}
  catch(err){$('#sub').innerHTML=`<span class="err">${t('readErr')} ${esc(err.message||err)}</span>`}
}
$('#file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
let dc=0;addEventListener('dragenter',e=>{e.preventDefault();dc++;$('#drop').hidden=false});
addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('#drop').hidden=true}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;$('#drop').hidden=true;loadFile(e.dataTransfer.files[0])});
const ro=new ResizeObserver(()=>draw());ro.observe($('#rollbox'));
// the floating voices button sits above the edit panel, not on it
new ResizeObserver(()=>{const h=$('#editp').offsetHeight;document.body.style.setProperty('--edit-h',h?h+10+'px':'0px')}).observe($('#editp'));
