// Starts the player. Its code is in player/, one file per part, loaded in order by index.html.
// They are plain scripts that share one scope (no build step, and the page also works opened as a file),
// so a name declared at the top of one file is visible in all of them: don't declare the same name twice.
/* bridge for app/link.js (project folder, live versions, feedback): the player's state, read through getters */
window.P={get song(){return song},get songs(){return songs},get cur(){return cur},get playing(){return playing},get marks(){return marks},set marks(v){marks=v},
  get LYR(){return LYR},set LYR(v){LYR=v},set LYR_DEFAULT(v){LYR_DEFAULT=v},get editOn(){return editOn},
  switchTo,showTitle,renderTracks,putSong,fromMidi,blank,lyrInit,renderMarks,saveMarks,changes,posOf,nn,draw,update,renderTabs,t,tt,esc,emsg,editInfo,restartIfPlaying,setDiff,setCompare,cmpGo,copyText,addMark,openRecap,closeRecap,drawRecap,isOpen,sheet(sel,on){on?animShow($(sel)):animHide($(sel));backdrop(sel,on)}};
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{LANG=b.dataset.lang;try{localStorage.setItem('lang',LANG)}catch(_){}applyLang()});
const palUI=()=>{document.querySelectorAll('[data-pal]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pal===PALETTE.now));const n=$('#palName');n.dataset.i18n=PALETTE.now;n.textContent=t(PALETTE.now)};
document.querySelectorAll('[data-pal]').forEach(b=>b.onclick=()=>{PALETTE.set(b.dataset.pal);palUI();draw()});palUI();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>draw());document.fonts.ready.then(()=>draw()); // the notes are drawn by hand: again in the new colours, and once the font is there
applyLang();
Promise.resolve(OOMPAH.boot()).finally(()=>SPLASH.ready());
