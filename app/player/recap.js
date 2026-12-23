// The recap before sending: everything the agent is about to get, in plain words, each line removable.
// Nothing changes until Send: then what was removed is undone in the song, and the rest goes.
let recap=null; // { base, older, items, off:Set, agent(), send() }
const posWords=p=>{const [b,bt]=String(p).split(/\.(.*)/);return t('barBeat',{b,t:bt})};
function recapItems(skip){const c=changeList(),keep=x=>!skip(x.key);
  return [['rcComments',marks.map(m=>({key:m.text+'\n'+(m.com||''),head:m.com||t('rcNoText'),sub:markSub(m),mark:m}))],
    ['rcDeleted',c.filter(x=>x.kind==='del').map(x=>({key:x.text+'\n',head:nnD(x.o.p),sub:posWords(x.at)+' · '+x.voice,change:x}))],
    ['rcChanged',c.filter(x=>x.kind==='note').map(x=>({key:x.text+'\n',head:nnD(x.o.p)+(x.n.p!==x.o.p?' → '+nnD(x.n.p):''),sub:posWords(x.at)+(x.toAt!==x.at?' → '+posWords(x.toAt):'')+' · '+x.voice,change:x}))],
    ['rcLyrics',c.filter(x=>x.kind==='lyr').map(x=>({key:x.text+'\n',head:x.name,sub:x.at+(x.toAt!==x.at?'–'+x.toAt:''),change:x}))]
  ].map(([title,L])=>[title,L.filter(keep)]).filter(([,L])=>L.length)}
function openRecap(o){recap={...o,groups:recapItems(o.skip),off:new Set()};drawRecap();$('#rcBody').scrollTop=0;animShow($('#recap'));backdrop('recap',true);$('#recap').focus({preventScroll:true})}
function closeRecap(){if(!recap)return;recap=null;animHide($('#recap'));backdrop('recap',false);$('#sendBtn').focus({preventScroll:true})}
function drawRecap(){if(!recap)return;const {groups,off}=recap,box=$('#rcBody'),all=groups.flatMap(g=>g[1]),n=all.length-off.size,agent=recap.agent();box.innerHTML='';
  const again=(L,add)=>{L.forEach(x=>add?off.add(x):off.delete(x));const i=[...box.querySelectorAll('button')].indexOf(document.activeElement);drawRecap();const b=box.querySelectorAll('button')[i];if(b)b.focus()};
  const btn=(txt,aria,run)=>{const b=document.createElement('button');b.textContent=txt;b.setAttribute('aria-label',aria);b.onclick=run;return b};
  groups.forEach(([title,L])=>{const h=document.createElement('div'),h3=document.createElement('h3'),ul=document.createElement('ul');h.className='rchead';h3.textContent=t(title)+(L.length>1?` (${L.length})`:'');h.append(h3);
    if(L.length>1){const allOff=L.every(x=>off.has(x));h.append(btn(t(allOff?'rcBackAll':'rcRemoveAll'),t(allOff?'rcBackAll':'rcRemoveAll')+' : '+t(title),()=>again(L,!allOff)))}
    L.forEach(x=>{const li=document.createElement('li'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span'),gone=off.has(x);li.classList.toggle('off',gone);b.textContent=x.head;s.textContent=x.sub;d.append(b,s);
      const r=btn(gone?t('rcBack'):'×',t(gone?'rcBack':'removeItem')+' : '+x.head+', '+x.sub,()=>again([x],!gone));if(!gone)r.className='x';li.append(d,r);ul.append(li)});
    box.append(h,ul)});
  $('#rcBase').textContent=t(recap.older?'rcOlder':'rcBase',{v:recap.base});$('#rcBase').classList.toggle('older',!!recap.older);
  $('#rcNote').textContent=[off.size?t('rcUndone'):'',agent?(agent==='working'?t('rcBusy'):''):t('rcNoAgent')].filter(Boolean).join(' ');
  $('#rcSend').textContent=agent?t('rcSend',{n}):t('rcCopy');$('#rcSend').disabled=!n;rcMore()}
// more below: the list fades out at the bottom, so nothing goes unseen
function rcMore(){const b=$('#rcBody');b.classList.toggle('more',b.scrollHeight-b.scrollTop-b.clientHeight>4)}
$('#rcBody').addEventListener('scroll',rcMore,{passive:true});new ResizeObserver(rcMore).observe($('#rcBody'));
function sendRecap(){if(!recap||$('#rcSend').disabled)return;const {off,send}=recap,L=[...off];closeRecap();
  const gone=new Set(L.map(x=>x.mark).filter(Boolean));if(gone.size)marks=marks.filter(m=>!gone.has(m));
  const ch=L.map(x=>x.change).filter(Boolean);if(ch.length)revertChanges(ch);
  if(gone.size){saveMarks();renderMarks()}
  send()}
$('#rcSend').onclick=sendRecap;$('#rcCancel').onclick=$('#rcClose').onclick=closeRecap;$('#scrim').addEventListener('click',closeRecap);
// while it is open, the player's shortcuts are off: Esc closes, Cmd+Return sends, Tab stays inside
window.addEventListener('keydown',e=>{if(!recap)return;e.stopImmediatePropagation();
  if(e.key==='Escape'){e.preventDefault();closeRecap()}
  else if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(!e.repeat)sendRecap()}
  else if(e.key==='Tab'){const f=[...$('#recap').querySelectorAll('button:not(:disabled)')],i=f.indexOf(document.activeElement);
    if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
  else if(e.key===' '&&document.activeElement.tagName!=='BUTTON')e.preventDefault()},true);
