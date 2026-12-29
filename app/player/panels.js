// Voices panel, settings, shortcut sheet: placing, opening, swiping away.
// voice panel: a sidebar beside the roll when there is room (default), otherwise a sheet opened from the floating button
let vcollapsed=false;try{vcollapsed=localStorage.getItem('vpin')==='0'}catch(e){}
let vsheet=false;
const vWide=()=>innerWidth>=900;
function pinLabel(){const b=$('#pinBtn');if(!b)return;const st=document.body.classList.contains('vstatic');const k=st?'vHide':(vWide()?'vPin':'close');b.setAttribute('aria-label',t(k));b.title=t(k);b.dataset.mode=st?'hide':(vWide()?'pin':'close');b.setAttribute('aria-pressed',st)}
// shared backdrop and open/close animation for panels (sheet, popover, dialog)
const _owners=new Set();
function backdrop(owner,on){const el=$('#scrim');on?_owners.add(owner):_owners.delete(owner);el.classList.toggle('plain',!['help','recap','#agentinfo','#sharing','#pasting','#installing'].some(x=>_owners.has(x)));
  if(_owners.size){if(el.hidden){el.hidden=false;void el.offsetWidth}el.classList.add('in')}
  else{el.classList.remove('in');setTimeout(()=>{if(!_owners.size)el.hidden=true},220)}}
const isOpen=el=>el.classList.contains('in');
function animShow(el){el.hidden=false;void el.offsetWidth;el.classList.add('in')}
function animHide(el){el.classList.remove('in');setTimeout(()=>{if(!el.classList.contains('in'))el.hidden=true},200)}
function setSheet2(open){vsheet=open;$('#vside').classList.toggle('open',open);backdrop('voices',open);$('#vfab').setAttribute('aria-expanded',open);if(!open)closeVol();if(open)$('#pinBtn').focus({preventScroll:true})}
let spinned=false;try{spinned=localStorage.getItem('spin')==='1'}catch(e){}
let sFits=true;const sTall=()=>innerHeight>=600;
function spLabel(){const b=$('#spPin');if(!b)return;const d=document.body.classList.contains('sdocked'),can=vWide()&&sTall()&&(sFits||!spinned);b.hidden=!can&&!d;const k=d?'sUnpin':'sPin';b.setAttribute('aria-label',t(k));b.title=t(k);b.dataset.mode=d?'hide':'pin';b.setAttribute('aria-pressed',d)}
function placeVoices(){const side=$('#side'),vs=$('#vside'),mp=$('#morePanel');const vd=vWide()&&!vcollapsed,sd=vWide()&&sTall()&&spinned&&!document.body.classList.contains('empty');
  document.body.classList.add('vpinned');
  if(vd){if(vs.parentNode!==side)side.prepend(vs);vs.classList.add('docked');vs.classList.remove('open');if(vsheet)setSheet2(false)}
  else if(vs.classList.contains('docked')||vs.parentNode===side||vs.closest('.stage')){document.body.appendChild(vs);vs.classList.remove('docked')}
  if(sd){if(mp.parentNode!==side)side.appendChild(mp);mp.classList.add('docked');mp.classList.remove('in');mp.hidden=false;if(typeof backdrop==='function')backdrop('more',false);$('#moreBtn').setAttribute('aria-expanded','false')}
  else if(mp.classList.contains('docked')){document.body.appendChild(mp);mp.classList.remove('docked');mp.hidden=true}
  side.hidden=!(vd||sd);document.body.classList.toggle('vstatic',vd);document.body.classList.toggle('sdocked',sd);
  if(sd){const room=side.clientHeight-mp.offsetHeight-(vd?10:0);if((vd&&room<150)||(!vd&&room<0)){document.body.appendChild(mp);mp.classList.remove('docked');mp.hidden=true;document.body.classList.remove('sdocked');sFits=false;side.hidden=!vd}else sFits=true}
  closeVol();pinLabel();spLabel();if(song)requestAnimationFrame(()=>draw())}
$('#pinBtn').onclick=()=>{const m=$('#pinBtn').dataset.mode;
  if(m==='hide'){vcollapsed=true}else if(m==='pin'){vcollapsed=false;setSheet2(false)}else{setSheet2(false);$('#vfab').focus();return}
  try{localStorage.setItem('vpin',vcollapsed?'0':'1')}catch(e){}placeVoices();if(typeof zoomUI==='function'&&!zoomBars)setTimeout(zoomUI,0)};
$('#vfab').onclick=()=>setSheet2(!vsheet);$('#scrim').onclick=()=>{if(vsheet)setSheet2(false);if(isOpen(_mp))setMore(false);if(isOpen($('#keysheet')))setSheet(false)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vsheet&&!vOpen){e.stopImmediatePropagation();setSheet2(false);$('#vfab').focus()}},true);
let vOpen=null;
function closeVol(){if(!vOpen)return;vOpen.classList.remove('vopen');vOpen.querySelector('.vbtn').setAttribute('aria-expanded','false');vOpen=null}
function openVol(r){closeVol();vOpen=r;r.classList.add('vopen');const b=r.querySelector('.vbtn');b.setAttribute('aria-expanded','true');
  const pop=r.querySelector('.vpop'),bb=b.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=Math.max(8,bb.left-w-8)+'px';pop.style.top=Math.round(bb.top+bb.height/2-h/2)+'px';pop.querySelector('input').focus({preventScroll:true})}
$('#tracks').addEventListener('click',e=>{const b=e.target.closest('.vbtn');if(!b)return;e.stopImmediatePropagation();const r=b.closest('.trk');vOpen===r?closeVol():openVol(r)},true);
document.addEventListener('pointerdown',e=>{if(vOpen&&!e.target.closest('.vopen'))closeVol()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vOpen){e.stopImmediatePropagation();const b=vOpen.querySelector('.vbtn');closeVol();b.focus()}},true);
$('#vside').addEventListener('scroll',closeVol);addEventListener('resize',placeVoices);placeVoices();
// the roll and lyrics redraw whenever their space changes (window, sidebar, edit panels)
if(window.ResizeObserver){const ro=new ResizeObserver(()=>{if(song)draw()});ro.observe($('#rollbox'));ro.observe($('#lyrbox'))}
// settings popover (F3)
const _mp=$('#morePanel');document.body.appendChild(_mp);
// the home page has the same buttons and panel: Info and Settings move to its corner, the panel keeps only what
// needs no song (styles.css, "settings on the home page"), without the language, which has its own switch in that corner; with room it drops down under the button, on phones it stays a sheet
const noSong=()=>document.body.classList.contains('empty');
function placeMore(){if(noSong())$('#hTools').append($('#helpBtn'),$('#moreBtn'));placeVoices();
  const b=$('#moreBtn').getBoundingClientRect();_mp.style.setProperty('--under',b.bottom+8+'px');_mp.style.setProperty('--edge',innerWidth-b.right+'px')}
function setMore(open){if(_mp.classList.contains('docked'))return;if(open){placeMore();animShow(_mp)}else animHide(_mp);backdrop('more',open);$('#moreBtn').setAttribute('aria-expanded',open)}

$('#moreBtn').onclick=()=>setMore(!isOpen(_mp));
document.addEventListener('pointerdown',e=>{if(isOpen(_mp)&&!e.target.closest('#moreBtn,#morePanel,#scrim'))setMore(false)});
$('#spPin').onclick=()=>{spinned=!document.body.classList.contains('sdocked');try{localStorage.setItem('spin',spinned?'1':'0')}catch(e){}if(spinned&&typeof setMore==='function'&&isOpen($('#morePanel'))){$('#morePanel').classList.remove('in');backdrop('more',false)}placeVoices();if(typeof zoomUI==='function'&&!zoomBars)setTimeout(zoomUI,0)};
placeVoices();
// drawers: swipe to close (down on phones, right on wider screens), like vaul
const sideDrawer=()=>matchMedia('(min-width:768px)').matches;
function dragClose(el,close){let d=null;
  const begin=(x,y,t)=>{if(el.classList.contains('docked')||(noSong()&&sideDrawer()))return;const b=el.getBoundingClientRect();
    d={x0:x,y0:y,t0:performance.now(),dx:0,dy:0,side:sideDrawer(),size:sideDrawer()?b.width:b.height,on:false,dead:false,
       scrolled:(()=>{for(let n=t;n&&n!==el.parentNode;n=n.parentNode)if(n.scrollTop>0)return true;return false})()};};
  const move=(x,y,e)=>{if(!d||d.dead)return;d.dx=x-d.x0;d.dy=y-d.y0;
    if(!d.on){if(Math.hypot(d.dx,d.dy)<8)return;
      const main=d.side?d.dx:d.dy,cross=d.side?d.dy:d.dx;
      if(main>0&&Math.abs(main)>Math.abs(cross)&&(d.side||!d.scrolled)){d.on=true;el.style.setProperty('transition','none','important')}
      else{d.dead=true;return}}
    if(e.cancelable)e.preventDefault();
    const v=Math.max(0,d.side?d.dx:d.dy);el.style.setProperty('transform',d.side?`translateX(${v}px)`:`translateY(${v}px)`,'important')};
  const end=()=>{if(!d)return;const on=d.on,dist=Math.max(0,d.side?d.dx:d.dy),vel=dist/Math.max(1,performance.now()-d.t0);
    const size=d.size;d=null;if(!on)return;el.style.removeProperty('transition');el.style.removeProperty('transform');
    if(dist>size*.25||vel>.5)close()};
  const skip=t=>t.closest('select,textarea');
  el.addEventListener('touchstart',e=>{if(e.touches.length!==1||skip(e.target)){d=null;return}const p=e.touches[0];begin(p.clientX,p.clientY,e.target)},{passive:true});
  el.addEventListener('touchmove',e=>{const p=e.touches[0];move(p.clientX,p.clientY,e)},{passive:false});
  el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  // mouse: grab the handle strip or the header
  el.addEventListener('mousedown',e=>{if(el.classList.contains('docked')||e.button||e.target.closest('button,input,select,textarea,a'))return;
    const b=el.getBoundingClientRect();if(!(e.target.closest('.vhead,.mphead,.morep>:first-child')||e.clientY-b.top<28))return;begin(e.clientX,e.clientY,e.target);
    const mm=ev=>move(ev.clientX,ev.clientY,ev),mu=()=>{removeEventListener('mousemove',mm);removeEventListener('mouseup',mu);end()};
    addEventListener('mousemove',mm);addEventListener('mouseup',mu)});
}
dragClose($('#vside'),()=>setSheet2(false));dragClose(_mp,()=>setMore(false));
// quick toggles in the play bar (wide screens) mirror Click, Count-in and Loop
document.querySelectorAll('.quick [data-for]').forEach(q=>{const real=$('#'+q.dataset.for);q.onclick=()=>real.click();
  const sync=()=>q.setAttribute('aria-pressed',real.getAttribute('aria-pressed'));sync();new MutationObserver(sync).observe(real,{attributes:true,attributeFilter:['aria-pressed']})});
// keyboard shortcut sheet (F5)
const KS={fr:[['Espace','Lecture / pause'],['Entrée','Revenir au début'],['← →','Mesure précédente / suivante'],['P','Modifier : changer des notes, commenter'],['C','Écrire un commentaire'],['⌘ + Entrée','Vérifier et envoyer à l’agent (dans le commentaire)'],['D','Comparer avec la version précédente'],['N  ⇧N','Changement suivant, précédent'],['Échap','Fermer, ou quitter le mode en cours'],['Espace maintenu','Faire défiler les notes (Modifier)'],['Maj / ⌘ + clic','Ajouter à la sélection'],['Suppr','Supprimer les notes choisies (Modifier)'],['J E Y','Paroles de la sélection (Modifier)'],['⌘Z  ⇧⌘Z','Annuler, rétablir'],['?','Afficher ce panneau']],
  en:[['Space','Play / pause'],['Return','Back to the start'],['← →','Previous / next bar'],['P','Edit: change notes, comment'],['C','Write a comment'],['⌘ + Return','Review and send to agent (in the comment)'],['D','Compare with the previous version'],['N  ⇧N','Next, previous change'],['Esc','Leave a mode, close'],['Hold Space','Drag the roll (Edit)'],['Shift / ⌘ + click','Add to the selection'],['Delete','Delete the selected notes (Edit)'],['J E Y','Lyrics for the selected range (Edit)'],['⌘Z  ⇧⌘Z','Undo, redo'],['?','Show this panel']]};
function renderKS(){$('#ksList').innerHTML=(KS[LANG]||KS.en).filter((_,i)=>!document.body.classList.contains('website')||![3,4,5,9,10,11,12,13].includes(i)).map(([k,d])=>`<dt>${k.split('  ').map(x=>`<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(d)}</dd>`).join('')}
let ksScene;function setSheet(open){const k=$('#keysheet');ksScene=ksScene||SPLASH.scene($('#ksTitle'),paceStep);ksScene.walk(open);if(open)k.scrollTop=0;if(open){renderKS();animShow(k)}else animHide(k);backdrop('help',open);$('#helpBtn').setAttribute('aria-expanded',open);if(open)$('#ksClose').focus({preventScroll:true})}
$('.ksbody').append($('.credit').cloneNode(true)); // who made it, here too, and the brand page (only on the website)
$('.ksbody .credit').insertAdjacentHTML('beforeend',`<i aria-hidden="true">·</i><a class="brandlink" href="${WHERE.site}brand/" target="_blank" rel="noopener" data-i18n="brandPage"></a>`);
$('#helpBtn').onclick=()=>setSheet(!isOpen($('#keysheet')));$('#ksClose').onclick=()=>{setSheet(false);$('#helpBtn').focus()};

document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(isOpen($('#keysheet'))){e.stopImmediatePropagation();setSheet(false);$('#helpBtn').focus();return}if(isOpen(_mp)){e.stopImmediatePropagation();setMore(false);$('#moreBtn').focus();return}}
  if(e.key==='?'&&!typing(e.target)&&!e.metaKey&&!e.ctrlKey){e.preventDefault();setSheet(!isOpen($('#keysheet')))}},true);
/* a phone's keyboard lies over the page without resizing it: what is still visible is in visualViewport (iPhone and Android). Its
   height only counts with a clear difference: after closing, some iPhones keep a small offset; and zooming in changes it too */
{const V=window.visualViewport,fit=()=>{const on=V.scale<1.05&&document.documentElement.clientHeight-V.height>120,b=document.body;b.classList.toggle('typing',on);
  if(on){b.style.setProperty('--mid',V.offsetTop+V.height/2+'px');b.style.setProperty('--room',V.height-16+'px')}};
if(V)for(const k of['resize','scroll'])V.addEventListener(k,fit)}
