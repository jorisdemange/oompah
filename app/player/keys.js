// Keyboard shortcuts that work everywhere.
const typing=el=>el.tagName==='TEXTAREA'||el.tagName==='SELECT'||(el.tagName==='INPUT'&&/^(text|search|email|url|tel|password|number)$/.test(el.type));
let spaceHeld=false,spaceUsed=false;
document.addEventListener('keydown',e=>{if(e.code!=='Space'||typing(e.target))return;e.preventDefault();if(e.repeat)return;
  if(editOn){spaceHeld=true;spaceUsed=false;$('#rollbox').classList.add('panning');return}
  playing?stop():start(true)});
document.addEventListener('keyup',e=>{if(e.code!=='Space')return;if(!typing(e.target))e.preventDefault();
  if(spaceHeld){spaceHeld=false;$('#rollbox').classList.remove('panning');if(!spaceUsed)playing?stop():start(true)}});
document.addEventListener('keydown',e=>{if(typing(e.target)||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='p'){e.preventDefault();$('#editBtn').click()}else if(editOn&&lsel)return;else if(k==='c'){e.preventDefault();if(!editOn)$('#editBtn').click();$('#mcom').focus()}else if(k==='d'){e.preventDefault();$('#cmp').click()}else if(k==='n'){e.preventDefault();cmpGo(e.shiftKey?-1:1)}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||typing(e.target))return;if(editOn)$('#editBtn').click()});
addEventListener('blur',()=>{if(spaceHeld){spaceHeld=false;$('#rollbox').classList.remove('panning')}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key==='Home')&&!typing(e.target)&&e.target.tagName!=='BUTTON'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();$('#home').click()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail>0&&!b.closest('[role=menu]'))b.blur()});
