// Small helpers: elements, escaping, colours, note names.
const _probe={};function cssCol(v){let el=_probe[v];if(!el){el=_probe[v]=document.createElement('i');el.style.cssText='position:absolute;width:0;height:0;overflow:hidden;color:var('+v+')';document.body.appendChild(el)}return getComputedStyle(el).color}
const COLORS=['#D97757','#E0AE3A','#55B07A','#4E92D8','#A27DE0','#E06D9A','#8FA3A8','#C2BD52'];
const NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const nn=p=>NAMES[((p%12)+12)%12]+(Math.floor(p/12)-1);
const FRN=['do','do♯','ré','mi♭','mi','fa','fa♯','sol','la♭','la','si♭','si'];
const nnD=p=>LANG==='fr'?FRN[((p%12)+12)%12]+(Math.floor(p/12)-2):nn(p);
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
