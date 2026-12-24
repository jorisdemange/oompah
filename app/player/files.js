// Opening MIDI files: the button and drag and drop.
const loadFile=f=>SONGS.importFile(f); // each file is a song of its own
// A file in a tab beside the open song: switching keeps the bar, to compare two arrangements (say, the full score and yours).
// Not in the interface for now (see the roadmap): comments and versions don't know about tabs yet.
async function openBeside(f){songs.push(fromMidi(new Midi(await f.arrayBuffer()),f.name.replace(/\.midi?$/i,'')));switchTo(songs.length-1)}
let dc=0;addEventListener('dragenter',e=>{e.preventDefault();dc++;$('#drop').hidden=false});
addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('#drop').hidden=true}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;$('#drop').hidden=true;loadFile(e.dataTransfer.files[0])});
const ro=new ResizeObserver(()=>draw());ro.observe($('#rollbox'));
// the floating voices button sits above the edit panel, not on it
new ResizeObserver(()=>{const h=$('#editp').offsetHeight;document.body.style.setProperty('--edit-h',h?h+10+'px':'0px')}).observe($('#editp'));
