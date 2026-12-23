const fs=require('fs');const {Midi}=require('./node_modules/@tonejs/midi/build/Midi.js');
const m=new Midi(fs.readFileSync('midi_in/w.mid'));const Q=384,BAR=Q*3,E=192;
// analysis bar a  <->  player bar a+3 (file has 3 empty bars). Work in absolute ticks of the original.
const T={};m.tracks.forEach((t,i)=>{if(t.notes.length&&t.channel!==9)T[i]=t.notes.map(n=>({p:n.midi,s:n.ticks,e:n.ticks+n.durationTicks}))});
const pc=p=>((p%12)+12)%12;const NM=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];const nn=p=>NM[pc(p)]+(Math.floor(p/12)-1);
const P=b=>(b+2)*BAR; // start tick of analysis bar b (b=1 -> tick 3456)
const rng=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// sections: [label, analysis bars, melody source tracks]
const SEC=[['Intro',[1,2,3,4,1,2,3,4],[]],['Melody 1',rng(5,27),[12,10]],['Chorus 1',rng(28,40),[4,2,10]],['Vamp',[41,42],[]],
 ['Melody 2',rng(43,65),[26]],['Chorus 2',rng(66,77),[4,2,10]],['Lead-in',rng(78,80),[26,2,6]],['Bridge A',rng(97,108),[14]],['Bridge B',rng(109,126),[12]],['Transition',[142,143],[]],
 ['Lead-in',rng(180,183),[]],['Melody 3',rng(184,206),[12,26,14]],['Chorus 3 + ending',rng(207,219),[4,2,10]]];
const V={m1:[],m2:[],m3:[],ph:[],pl:[],oom:[]};const map=[];let out=0;
let prevB=48,prevP=[60,63],prevM1=67;
for(const [label,bars,src] of SEC){map.push([label,out/BAR+1,out/BAR+bars.length]);
 // melody onsets for whole section to compute octave shift
 const secOn=[];
 for(const b of bars){const a=P(b);const at={};
  src.forEach((i,si)=>(T[i]||[]).forEach(x=>{if(x.s>=a-60&&x.s<a+BAR-60&&x.e-x.s>=(label.startsWith('Bridge')?300:60)){const q=Math.max(0,Math.round((x.s-a)/E))*E;if(q>=BAR)return;(at[q]=at[q]||[]).push({...x,si})}}));
  Object.keys(at).map(Number).sort((x,y)=>x-y).forEach(q=>{const xs=at[q];const ps=[...new Set(xs.slice().sort((x,y)=>x.si-y.si||y.p-x.p).map(x=>x.p))];
   const endOf=p=>{const x=xs.find(y=>y.p===p);return Math.max(E,Math.round((x.e-(a+q))/E)*E)};secOn.push({t:out+(bars.indexOf(b)>=0?0:0)+0,abs:q,bar:b,ps,endOf,o:out})});
  // bass
  let lo=null;[30,8,20,28,16,0].forEach(i=>(T[i]||[]).forEach(x=>{if(Math.abs(x.s-a)<80&&(lo===null||x.p<lo))lo=x.p}));
  if(lo!==null){let best=null;for(let p=41;p<=53;p++)if(pc(p)===pc(lo)&&(best===null||Math.abs(p-prevB)<Math.abs(best-prevB)))best=p;V.oom.push({p:best,s:out,d:Q*.8});prevB=best}
  // pah: 2 chord tones from beats 2-3
  const w={};[0,8,10,14,16,28,30].forEach(i=>(T[i]||[]).forEach(x=>{if(x.s>=a+Q-80&&x.s<a+BAR-80&&x.p>=45&&x.p<=80)w[pc(x.p)]=(w[pc(x.p)]||0)+1}));
  let ch=Object.entries(w).sort((q,r)=>r[1]-q[1]).map(e=>+e[0]);const bp=lo===null?null:pc(lo);
  const rhythm=(label==='Intro'||label==='Vamp');
  if(rhythm){const top3=ch.slice(0,3);if(top3.includes(pc(prevP[0]))&&top3.includes(pc(prevP[1]))){[1,2].forEach(k=>{V.pl.push({p:prevP[0],s:out+k*Q,d:Q*.6});V.ph.push({p:prevP[1],s:out+k*Q,d:Q*.6})});out+=BAR;continue}}
  let two=(rhythm?ch:ch.filter(x=>x!==bp)).slice(0,2);if(two.length<2)two=two.concat(ch.filter(x=>!two.includes(x))).slice(0,2);
  if(two.length===2){let best=null,bc=1e9;for(const [x,y] of [[two[0],two[1]],[two[1],two[0]]])for(let p1=50;p1<=60;p1++)if(pc(p1)===x)for(let p2=p1+1;p2<=66;p2++)if(pc(p2)===y){const c=Math.abs(p1-prevP[0])+Math.abs(p2-prevP[1])+(p2-p1>9?3:0);if(c<bc){bc=c;best=[p1,p2]}}
   if(best){prevP=best;[1,2].forEach(k=>{V.pl.push({p:best[0],s:out+k*Q,d:Q*.6});V.ph.push({p:best[1],s:out+k*Q,d:Q*.6})})}}
  out+=BAR;
 }
 if(!secOn.length)continue;
 const tuneSec=label.startsWith('Melody');
 const near=(c,prev,lo,hi)=>{let best=null;for(let p=lo;p<=hi;p++)if(pc(p)===c&&(best===null||Math.abs(p-prev)<Math.abs(best-prev)))best=p;return best};
 const below=(ref,c,min)=>{for(let p=ref-1;p>=Math.max(min,ref-12);p--)if(pc(p)===c)return p;return null};
 if(tuneSec){
  // tune = sax line of melody 1 (bars 5-27), aligned bar by bar; harmony pcs from this section's sources
  bars.forEach((b,bi)=>{const a=P(b),ta=P(5+bi),o0=(out-bars.length*BAR)+bi*BAR;
   const tn=(T[12]).filter(x=>x.s>=ta-60&&x.s<ta+BAR-60&&x.e-x.s>=90).map(x=>({p:x.p,q:Math.max(0,Math.round((x.s-ta)/E))*E,d:Math.max(E,Math.round((x.e-x.s)/E)*E)})).filter(x=>x.q<BAR);
   tn.forEach(x=>{let M1=x.p;while(M1<55)M1+=12;while(M1>79)M1-=12;if(bi===20&&x.q===0&&pc(M1)===10)M1=74;prevM1=M1;V.m1.push({p:M1,s:o0+x.q,d:x.d});
    const t=a+x.q;const snd=[];src.forEach(i=>(T[i]||[]).forEach(y=>{if(y.s<=t+90&&y.e>t+90&&y.p>=48)snd.push(y.p)}));
    const cnt={};snd.forEach(p=>{if(pc(p)!==pc(M1))cnt[pc(p)]=(cnt[pc(p)]||0)+1});const hp=Object.entries(cnt).sort((q,r)=>r[1]-q[1]).map(e=>+e[0]);
    const octave=snd.filter(p=>pc(p)===pc(M1)).length>=2;
    let M2=null;if(hp.length){M2=below(M1,hp[0],48)}else if(octave&&label!=='Melody 1'){M2=M1-12}
    if(M2!==null){V.m2.push({p:M2,s:o0+x.q,d:x.d});if(hp.length>=2){const M3=below(M2,hp[1],45);if(M3!==null)V.m3.push({p:M3,s:o0+x.q,d:x.d})}}})});
 }else{
  const firsts=secOn.map(o=>o.ps[0]).sort((x,y)=>x-y);const sh2=label.startsWith("Chorus")?-12:Math.round((66-firsts[firsts.length>>1])/12)*12;
  secOn.forEach(o=>{const s=o.o+o.abs;const top=o.ps[0];const pcs=[];o.ps.forEach(p=>{if(!pcs.includes(pc(p)))pcs.push(pc(p))});let M1;
   if(label.startsWith('Chorus')){if(pcs.length>=2&&[8,9].includes(((pcs[0]-pcs[1])%12+12)%12))[pcs[0],pcs[1]]=[pcs[1],pcs[0]];M1=near(pcs[0],prevM1,58,72)}
   else{M1=top+sh2;while(M1<55)M1+=12;while(M1>79)M1-=12}
   prevM1=M1;V.m1.push({p:M1,s,d:o.endOf(top)});
   let M2=null;if(pcs.length>=2){M2=below(M1,pcs[1],48);const srcp=o.ps.find(p=>pc(p)===pcs[1]);if(M2!==null)V.m2.push({p:M2,s,d:o.endOf(srcp)})}
   if(M2!==null){if(pcs.length>=3){const M3=below(M2,pcs[2],45);const srcp=o.ps.find(p=>pc(p)===pcs[2]);if(M3!==null)V.m3.push({p:M3,s,d:o.endOf(srcp)})}
    else if(label.startsWith('Chorus')&&M2-12>=45)V.m3.push({p:M2-12,s,d:o.endOf(top)})
    else if(label==='Bridge A'&&M1-12>=45)V.m3.push({p:M1-12,s,d:o.endOf(top)})}});
 }
}
// fill silent melody voices with a copy of melody 1
for(const k of ['m2','m3']){const add=[];V.m1.forEach(x=>{const bar=Math.floor(x.s/BAR)+1,sec=map.find(([l,a,b])=>bar>=a&&bar<=b);if(!sec||!sec[0].startsWith('Melody'))return;if(!V[k].some(y=>y.s<=x.s&&x.s<y.s+y.d))add.push({p:x.p,s:x.s,d:x.d})});V[k]=V[k].concat(add)}
// monophonic cleanup: cut at next onset, merge nothing
for(const k of ['m1','m2','m3']){const a=V[k].sort((x,y)=>x.s-y.s);const r=[];a.forEach(x=>{const l=r[r.length-1];if(l&&l.s===x.s){if(x.p>l.p)r[r.length-1]=x;return}r.push(x)});
 r.forEach((x,j)=>{const nx=r[j+1];if(nx&&x.s+x.d>nx.s)x.d=nx.s-x.s});V[k]=r.filter(x=>x.d>0&&x.p>=45)}
// Joris's edits from the player (v5 bar.beat, old pitch -> new pitch)
const EDITS=[[99,3,68,63],[100,2,68,62],[100,3,68,63],[107,3,68,63],[108,2,68,62],[108,3,68,63]];
EDITS.forEach(([bar,beat,from,to])=>{const t=(bar-1)*BAR+(beat-1)*Q;const n=V.m1.find(x=>Math.abs(x.s-t)<2&&x.p===from);if(!n)throw new Error('edit not found '+bar+'.'+beat);n.p=to});
// transition after the bridge: Eb chord held again, then a dark G7 with Eb falling to D (orig bars 145-146)
const secOf=l=>map.filter(x=>x[0]===l);
{const a=secOf('Transition')[0][1],t1=(a-1)*BAR,t2=a*BAR;
 for(const k of Object.keys(V))V[k]=V[k].filter(x=>!(['m1','m2','m3'].includes(k)&&x.s>=t1&&x.s<t2+BAR));
 V.m1.push({p:75,s:t1,d:3*Q},{p:75,s:t2,d:2*Q},{p:74,s:t2+2*Q,d:Q});
 V.m2.push({p:67,s:t1,d:3*Q},{p:71,s:t2,d:3*Q});
 V.m3.push({p:63,s:t1,d:3*Q},{p:65,s:t2,d:3*Q});
 for(const k of ['ph','pl','oom'])V[k]=V[k].filter(x=>!(x.s>=t2&&x.s<t2+BAR));
 V.oom.push({p:43,s:t2,d:3*Q});V.pl.push({p:55,s:t2,d:3*Q});V.ph.push({p:62,s:t2,d:3*Q});
 // resolution on the next downbeat, with the oom: C minor (B->C, F->Eb, D->Eb)
 V.m1.push({p:72,s:t2+BAR,d:Q});V.m2.push({p:67,s:t2+BAR,d:Q});V.m3.push({p:63,s:t2+BAR,d:Q})}
// third repetition of every chorus: Melody 3 jumps from an octave below to the top line (a sixth above Melody 1)
secOf('Chorus 1').concat(secOf('Chorus 2'),secOf('Chorus 3 + ending')).forEach(([l,S])=>{const a=(S+8-1)*BAR+Q,b=(S+10)*BAR+1;
 V.m3=V.m3.filter(x=>!(x.s>=a&&x.s<b));V.m2.filter(x=>x.s>=a&&x.s<b).forEach(x=>V.m3.push({p:x.p+12,s:x.s,d:x.d}))});
// final bar: full C minor chord held for two bars
const LAST=out/BAR;{const t=(LAST-1)*BAR;for(const k of Object.keys(V)){V[k]=V[k].filter(x=>x.s<t);V[k].forEach(x=>{if(x.s+x.d>t)x.d=t-x.s})}
 [['oom',48],['pl',55],['ph',60],['m3',63],['m2',67],['m1',72]].forEach(([k,p])=>V[k].push({p,s:t,d:2*BAR}))}
// Joris's v7 edits: delete the stray downbeat at bar 32 in Melody 1-3
for(const k of ['m1','m2','m3'])V[k]=V[k].filter(x=>!(Math.abs(x.s-31*BAR)<Q/4));
for(const k of Object.keys(V))V[k].sort((a,b)=>a.s-b.s);
// lead-in to the bridge + Bridge A: close harmony right under the lead, built from the chord the pahs and bass sing in that bar
{const secs=[map.find(x=>x[0]==='Lead-in'),map.find(x=>x[0]==='Bridge A')];
 secs.forEach(([l,a,b])=>{const t0=(a-1)*BAR,t1=b*BAR;
  V.m2=V.m2.filter(x=>!(x.s>=t0&&x.s<t1));V.m3=V.m3.filter(x=>!(x.s>=t0&&x.s<t1));
  V.m1.filter(x=>x.s>=t0&&x.s<t1).forEach(x=>{const bs=Math.floor(x.s/BAR)*BAR,ch=new Set();
   ['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=bs&&y.s<bs+BAR)ch.add(pc(y.p))}));
   const pick=(ref,ex)=>{for(let q=ref-1;q>=ref-7;q--)if(ch.has(pc(q))&&!ex.includes(pc(q)))return q;for(let q=ref-1;q>=ref-9;q--)if(ch.has(pc(q)))return q;return null};
   const M2=pick(x.p,[pc(x.p)]);if(M2===null)return;V.m2.push({p:M2,s:x.s,d:x.d});
   const M3=pick(M2,[pc(x.p),pc(M2)]);if(M3!==null)V.m3.push({p:M3,s:x.s,d:x.d})})});
 V.m2.sort((a,b)=>a.s-b.s);V.m3.sort((a,b)=>a.s-b.s)}
// start of Bridge B: bar 1 repeats bar 2's held E-flat chord, and bar 2 becomes E-flat 7 (B-flat -> D-flat in Melody 2) to lead into A-flat
{const bB=map.find(x=>x[0]==='Bridge B')[1],t1=(bB-1)*BAR,t2=bB*BAR;
 for(const k of ['m1','m2','m3']){V[k]=V[k].filter(x=>!(x.s>=t1&&x.s<t2));V[k].filter(x=>x.s>=t2&&x.s<t2+BAR).forEach(x=>V[k].push({p:x.p,s:x.s-BAR,d:x.d}));V[k].sort((a,b)=>a.s-b.s)}
 V.m2.filter(x=>x.s>=t2&&x.s<t2+BAR&&pc(x.p)===10).forEach(x=>x.p+=3)}
// Melody 3 doubles the lead (an octave lower when that stays in range) wherever it is silent
{const add=[];V.m1.forEach(x=>{if(!V.m3.some(y=>y.s<=x.s&&x.s<y.s+y.d))add.push({p:x.p-12>=45?x.p-12:x.p,s:x.s,d:x.d})});V.m3=V.m3.concat(add).sort((a,b)=>a.s-b.s);
 V.m3.forEach((x,j)=>{const nx=V.m3[j+1];if(nx&&x.s+x.d>nx.s)x.d=nx.s-x.s});V.m3=V.m3.filter(x=>x.d>0)}
// keep the voices in order: where melody voices start together, the highest note goes to Melody 1, the lowest to Melody 3
{const ks=['m1','m2','m3'],byS={};ks.forEach(k=>V[k].forEach((x,j)=>{(byS[x.s]=byS[x.s]||[]).push({k,x})}));
 Object.values(byS).forEach(g=>{if(g.length<2)return;const order=ks.filter(k=>g.some(e=>e.k===k));const xs=g.map(e=>e.x).sort((a,b)=>b.p-a.p);
  order.forEach((k,i)=>{const e=g.find(e=>e.k===k);const j=V[k].indexOf(e.x);e.nx=xs[i];e.j=j});g.forEach(e=>{V[e.k][e.j]=e.nx})});
 ks.forEach(k=>{V[k].sort((a,b)=>a.s-b.s);V[k].forEach((x,j)=>{const nx=V[k][j+1];if(nx&&x.s+x.d>nx.s)x.d=nx.s-x.s})})}
// Melody 3: wherever it is just an octave below Melody 1 or 2, give it a real harmony note instead (nearest chord tone under Melody 2), or double Melody 2
{const at=(k,t)=>V[k].find(y=>y.s<=t&&t<y.s+y.d);let changed=0,doubled=0;
 V.m3.forEach(x=>{const a=at('m1',x.s),b=at('m2',x.s);if(!((a&&x.p===a.p-12)||(b&&x.p===b.p-12)))return;
  const bs=Math.floor(x.s/BAR)*BAR,ch=new Set();['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=bs&&y.s<bs+BAR)ch.add(pc(y.p))}));
  const ref=b?b.p:a.p,ex=[a&&pc(a.p),b&&pc(b.p)].filter(v=>v!==undefined&&v!==null);let p=null;
  for(let q=ref-3;q>=ref-7;q--)if(ch.has(pc(q))&&!ex.includes(pc(q))){p=q;break}
  if(p===null)for(let q=ref-3;q>=ref-7;q--)if(ch.has(pc(q))){p=q;break}
  if(p===null){p=ref;doubled++}else changed++;x.p=p});
 console.log('melody 3 reharmonised:',changed,'doubled:',doubled);
 // and nothing below G3: move low notes to a chord tone under Melody 2, else an octave up, else double Melody 2
 let raised=0;V.m3.forEach(x=>{if(x.p>=55)return;const b=at('m2',x.s)||at('m1',x.s);if(!b)return;const bs=Math.floor(x.s/BAR)*BAR,ch=new Set();['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=bs&&y.s<bs+BAR)ch.add(pc(y.p))}));ch.add(pc(x.p));
  let p=null;for(let q=b.p-3;q>=Math.max(55,b.p-7);q--)if(ch.has(pc(q))){p=q;break}if(p===null&&x.p+12<b.p&&x.p+12>=55)p=x.p+12;if(p===null)p=b.p;x.p=p;raised++});console.log('melody 3 raised:',raised)}
// Melody 3 section (the last verse): Melody 2 sings the theme with the lead (close harmony under it when the lead is high);
// Melody 3 takes a harmony note in Joris's strong range (C4-D5): above the lead when the lead is low, under it when it is high, always the closest to its previous note
{const [,a,b]=map.find(x=>x[0]==='Melody 3'),t0=(a-1)*BAR,t1=b*BAR;let prev3=64;
 V.m2=V.m2.filter(x=>!(x.s>=t0&&x.s<t1));V.m3=V.m3.filter(x=>!(x.s>=t0&&x.s<t1));
 V.m1.filter(x=>x.s>=t0&&x.s<t1).forEach(x=>{const bs=Math.floor(x.s/BAR)*BAR,ch=new Set();
  ['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=bs&&y.s<bs+BAR)ch.add(pc(y.p))}));
  let M2=x.p;if(x.p>=67){for(let q=x.p-3;q>=Math.max(60,x.p-7);q--)if(ch.has(pc(q))&&pc(q)!==pc(x.p)){M2=q;break}}
  let best=null,bc=1e9;for(let q=60;q<=74;q++){if(!ch.has(pc(q))||q===x.p||q===M2)continue;const d1=Math.abs(q-x.p),d2=Math.abs(q-M2);if(d1<=2||d2<=2||d1%12===1||d1%12===2||d1%12===11||d1%12===10)continue;
   const c=Math.abs(q-prev3)+([3,4,8,9].includes(d1%12)?0:2);if(c<bc){bc=c;best=q}}
  const M3=best??M2;prev3=M3;V.m2.push({p:M2,s:x.s,d:x.d});V.m3.push({p:M3,s:x.s,d:x.d})});
 V.m2.sort((a,b)=>a.s-b.s);V.m3.sort((a,b)=>a.s-b.s)}
// Joris's range: bass up an octave, each pah up to the next note of its chord (C4/Eb4 -> Eb4/G4 in the intro)
{V.oom.forEach(x=>x.p+=12);
 const bars={};V.pl.concat(V.ph).forEach(x=>{const b=Math.floor(x.s/BAR);(bars[b]=bars[b]||[]).push(x)});
 const ob=SEC.flatMap(x=>x[1]);
 Object.entries(bars).forEach(([b,xs])=>{const bs=b*BAR,ch=new Set(xs.map(x=>pc(x.p)));V.oom.forEach(y=>{if(y.s>=bs&&y.s<bs+BAR)ch.add(pc(y.p))});
  {const a=P(ob[b]),w={};if(ob[b])[0,8,10,14,16,28,30].forEach(i=>(T[i]||[]).forEach(y=>{if(y.s>=a+Q-80&&y.s<a+BAR-80&&y.p>=45&&y.p<=80)w[pc(y.p)]=(w[pc(y.p)]||0)+1}));Object.entries(w).sort((q,r)=>r[1]-q[1]).slice(0,3).forEach(e=>ch.add(+e[0]))}
  xs.forEach(x=>{for(let q=x.p+1;q<=x.p+12;q++)if(ch.has(pc(q))&&pc(q)!==pc(x.p)){x.p=q;break}})});
// re-voice the pahs ONE voicing per bar (same notes on beats 2 and 3): close chord (third/fourth apart) from the original chord,
 // in Joris's range, avoiding clashes with the melody and bass, under the lead; bars without melody sit on the intro voicing (around Eb4/G4)
 {const at=(k,t,len)=>V[k].filter(y=>y.s<t+len&&t<y.s+y.d);let prev=[63,67];
  const byBar={};V.pl.forEach(x=>{const b=Math.floor(x.s/BAR);((byBar[b]=byBar[b]||{}).pl=byBar[b].pl||[]).push(x)});V.ph.forEach(x=>{const b=Math.floor(x.s/BAR);((byBar[b]=byBar[b]||{}).ph=byBar[b].ph||[]).push(x)});
  Object.keys(byBar).map(Number).sort((a,b)=>a-b).forEach(b=>{const e=byBar[b];if(!e.pl||!e.ph)return;const xs=e.pl.concat(e.ph),ch=new Set(xs.map(x=>pc(x.p)));
   if(ob[b]){const a=P(ob[b]),w={};[0,8,10,14,16,28,30].forEach(i=>(T[i]||[]).forEach(y=>{if(y.s>=a+Q-80&&y.s<a+BAR-80&&y.p>=45&&y.p<=80)w[pc(y.p)]=(w[pc(y.p)]||0)+1}));Object.entries(w).sort((q,r)=>r[1]-q[1]).slice(0,3).forEach(x=>ch.add(+x[0]))}
   const times=[...new Set(xs.map(x=>x.s))];const mels=times.map(t=>['m1','m2','m3'].flatMap(k=>at(k,t,Q*.6).map(y=>y.p)));const allMel=mels.flat();
   const bass=V.oom.filter(y=>y.s>=b*BAR&&y.s<(b+1)*BAR).map(y=>y.p);
   const clash=p=>{let c=0;mels.forEach(ms=>ms.forEach(m=>{const d=Math.abs(p-m);if([1,2,10,11].includes(d%12)&&d<=14)c+=d<=2?3:1}));bass.forEach(m=>{const d=Math.abs(p-m);if(d<=2&&d>0)c+=2});return c};
   const quiet=!allMel.length;let best=null,bc=1e9;
   const bmax=bass.length?Math.max(...bass):0;for(let l=55;l<=69;l++){if(!ch.has(pc(l)))continue;for(let h=l+3;h<=Math.min(74,l+7);h++){if(!ch.has(pc(h))||pc(h)===pc(l))continue;const sp=h-l;
     const cost=6*(clash(l)+clash(h))+3*(Math.abs(l-prev[0])+Math.abs(h-prev[1]))+(quiet?5:.4)*(Math.abs(l-63)+Math.abs(h-67))+(sp<=4?0:sp===5?2:6)+(allMel.length?2*Math.max(0,h-Math.max(...allMel)):0);
     const c2=cost+(l<=bmax?40:0);if(c2<bc){bc=c2;best=[l,h]}}}
   if(best){e.pl.forEach(x=>x.p=best[0]);e.ph.forEach(x=>x.p=best[1]);prev=best}})}
 // a breath before each Yves: no pah on beat 2 of those bars
 [35,39,73,77,147,151].forEach(b=>{const t=(b-1)*BAR+Q;V.pl=V.pl.filter(x=>x.s!==t);V.ph=V.ph.filter(x=>x.s!==t)})}
// Joris's bar-35 fix, applied to every repeat of that chorus bar: pahs C5/Ab4 (above the lead) -> F4/D4, doubling the melody chord
{const bars=new Set(V.ph.filter(x=>x.p===72).map(x=>Math.floor(x.s/BAR)).filter(b=>[35,39,73,77,147,151].includes(b+2)&&V.pl.some(y=>Math.floor(y.s/BAR)===b&&y.p===68)));
 V.ph.forEach(x=>{if(bars.has(Math.floor(x.s/BAR))&&x.p===72)x.p=65});V.pl.forEach(x=>{if(bars.has(Math.floor(x.s/BAR))&&x.p===68)x.p=62});console.error('fixed bars',[...bars].map(b=>b+2).join(','))}
// Joris's floor is G3 (sol2): bass F3 -> Ab3 (third of the F minor chord, still under the pahs); low melody 2/3 notes -> nearest chord tone
// between G3 and the lead (never a second against it), else the lead's own note
{const FL=55;V.oom.forEach(x=>{if(x.p<FL&&pc(x.p)===5)x.p=56;else while(x.p<FL)x.p+=12});
 ['m2','m3'].forEach(k=>V[k].forEach(x=>{if(x.p>=FL)return;const b=Math.floor(x.s/BAR);const tones=new Set(Object.values(V).flat().filter(y=>Math.floor(y.s/BAR)===b).map(y=>pc(y.p)));
  const ld=V.m1.filter(y=>y.s<=x.s&&y.s+y.d>x.s).map(y=>y.p)[0]??(x.p+12);let best=null;for(let p=ld;p>=FL;p--){if(!tones.has(pc(p)))continue;const d=ld-p;if(d===1||d===2)continue;if(best===null||Math.abs(p-(x.p+12))<Math.abs(best-(x.p+12)))best=p}
  console.error('low',k,b+2,x.p,'->',best??ld);x.p=best??ld}))}
// oom must sit under the pahs: where it was level with or above pah low, drop it to G3 (the original's G pedal / a chord tone, and Joris's lowest note)
{const bars=[];V.oom.forEach(x=>{const b=Math.floor(x.s/BAR);const pl=V.pl.filter(y=>Math.floor(y.s/BAR)===b).map(y=>y.p);if(pl.length&&Math.min(...pl)<=x.p&&x.p>55){bars.push(b+2+':'+x.p);x.p=55}});console.error('oom->G3',bars.join(' '))}
// transition bar 1 (player bar 116): pahs and bass held with the melody chord from the downbeat, like the bar after it
{const t=(116-2)*BAR,d=V.m1.find(x=>x.s===t).d;['ph','pl'].forEach(k=>{const p=V[k].find(x=>x.s>=t&&x.s<t+BAR).p;V[k]=V[k].filter(x=>!(x.s>=t&&x.s<t+BAR));V[k].push({p,s:t,d});V[k].sort((a,b)=>a.s-b.s)});
 V.oom.filter(x=>x.s===t).forEach(x=>x.d=d)}
// Melody 3 in player bars 27-32 (end of verse 1) was G3-Bb3: move it up into the gap between Melody 2 and the lead (C4-C5),
// on a note of the bar's chord, no second against Melody 1 or 2, as smooth as possible
[[27,32],[65,70]].forEach(([A,Z])=>{const lo=(A-2)*BAR,hi=(Z-1)*BAR,at=(k,t)=>V[k].find(y=>y.s<=t&&y.s+y.d>t);let prev=67;const log=[];
 V.m3.filter(x=>x.s>=lo&&x.s<hi).forEach(x=>{const b=Math.floor(x.s/BAR)*BAR,ch=new Set();['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=b&&y.s<b+BAR)ch.add(pc(y.p))}));
  const m1=at('m1',x.s),m2=at('m2',x.s);let best=null,bc=1e9;
  for(let q=60;q<=72;q++){if(!ch.has(pc(q)))continue;let bad=false,c=Math.abs(q-prev);[m1,m2].forEach(m=>{if(!m)return;const d=Math.abs(q-m.p)%12;if(q===m.p)c+=6;if([1,2,10,11].includes(d))bad=true});
   if(m1&&q>m1.p)c+=4;if(!bad&&c<bc){bc=c;best=q}}
  const fix={'28.3':65,'29.1':60,'30.1':70,'65.1':67,'67.1':60,'68.1':70,'69.1':68}[(Math.floor(x.s/BAR)+2)+'.'+(1+(x.s%BAR)/Q)];if(fix)best=fix;if(best!==null){log.push((Math.floor(x.s/BAR)+2)+'.'+(1+(x.s%BAR)/Q)+':'+x.p+'->'+best);x.p=best;prev=best}});console.error('m3 '+A+'-'+Z,log.join(' '))})
// grand final: no pahs on beat 2 of the last bar before it, a short G7 on beat 3, a breath, then one big C minor chord held 3 bars,
// every voice moving by step: M1 G4->C5, M2 F4->Eb4, M3 B3->C4, pah high F4->G4, pah low D4->Eb4, bass ->C4
{const tF=(LAST-1)*BAR,tG=(LAST-2)*BAR;V.pl=V.pl.filter(x=>x.s!==tG+Q);V.ph=V.ph.filter(x=>x.s!==tG+Q);
 for(const k of Object.keys(V)){V[k].forEach(x=>{if(x.s>=tG+2*Q&&x.s<tF)x.d=Math.min(x.d,Q*.35)});V[k]=V[k].filter(x=>x.s<tF)}
 [['m1',72],['m2',63],['m3',60],['ph',67],['pl',63],['oom',60]].forEach(([k,p])=>V[k].push({p,s:tF,d:3*BAR}))}
// Melody 3 up in choruses 1-2 (heavier) and the lead-in + Bridge A (brighter): every note under C4 goes to the lowest chord note from C4 up,
// never above the lead (it may join the lead's note), never a second against Melody 1 or 2
[[33,44],[71,82],[84,99],[48,60],[145,152]].forEach(([A,Z])=>{const lo=(A-2)*BAR,hi=(Z-1)*BAR,at=(k,t)=>V[k].find(y=>y.s<=t&&y.s+y.d>t);const log=[];
 V.m3.filter(x=>x.s>=lo&&x.s<hi&&x.p<60).forEach(x=>{const b=Math.floor(x.s/BAR)*BAR,ch=new Set();['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=b&&y.s<b+BAR)ch.add(pc(y.p))}));
  const m1=at('m1',x.s),m2=at('m2',x.s);if(!m1)return;[m1,m2].forEach(m=>m&&ch.add(pc(m.p)));
  const ok=q=>ch.has(pc(q))&&[m1,m2].every(m=>!m||![1,2,10,11].includes(Math.abs(q-m.p)%12));
  let best=null;for(let q=Math.max(60,x.p+1);q<=m1.p;q++)if(ok(q)){best=q;break}
  if(best===null)for(let q=x.p+1;q<=m1.p;q++)if(ok(q)){best=q;break}
  if(best!==null&&m2&&best===m2.p&&m1.p>=60)best=m1.p;
  if([34,38,72,76,146,150].includes(Math.floor(x.s/BAR)+2)&&x.s%BAR===Math.round(1.5*Q))best=62;
  if(best!==null){log.push((Math.floor(x.s/BAR)+2)+'.'+(1+(x.s%BAR)/Q)+':'+x.p+'->'+best);x.p=best}});console.error('m3 up '+A+'-'+Z,log.join(' '))});
// bars 48-60: where Melody 3 just doubles the lead, give it a harmony note in reach (C4-D5, a chord note, a third or sixth from the lead
// when possible, no second against Melody 1/2, closest to its previous note); notes with no such option stay as they are
{const lo=(48-2)*BAR,hi=(61-2)*BAR,at=(k,t)=>V[k].find(y=>y.s<=t&&y.s+y.d>t);let prev=63;const log=[];
 V.m3.filter(x=>x.s>=lo&&x.s<hi).forEach(x=>{const m1=at('m1',x.s),m2=at('m2',x.s);if(!m1||x.p!==m1.p){prev=x.p;return}
  const b=Math.floor(x.s/BAR)*BAR,ch=new Set();['oom','pl','ph'].forEach(k=>V[k].forEach(y=>{if(y.s>=b&&y.s<b+BAR)ch.add(pc(y.p))}));
  let best=null,bc=1e9;for(let q=60;q<=74;q++){if(!ch.has(pc(q))||q===m1.p||(m2&&q===m2.p))continue;if([m1,m2].some(m=>m&&[1,2,10,11].includes(Math.abs(q-m.p)%12)))continue;
   const iv=Math.abs(q-m1.p)%12,c=Math.abs(q-prev)+([3,4,8,9].includes(iv)?0:3);if(c<bc){bc=c;best=q}}
  if(best!==null){log.push((Math.floor(x.s/BAR)+2)+'.'+(1+(x.s%BAR)/Q)+':'+x.p+'->'+best);x.p=best}prev=x.p});console.error('m3 harm 48-60',log.join(' '))}
// Joris's edits in the player (v25): [voice, player bar, beat, from, to]
[['m1',156,3,67,71],['m3',129,1,72,71],['m3',130,1,72,71],['m3',157,1,60,55],['ph',129,2,72,71],['ph',129,3,72,71],['ph',130,2,72,71],['ph',130,3,72,71]].forEach(([k,b,bt,f,t])=>{
 const s0=(b-2)*BAR+(bt-1)*Q,x=V[k].find(y=>Math.abs(y.s-s0)<Q*.1&&y.p===f);if(!x)throw new Error('edit not found '+k+' '+b+'.'+bt+' '+f);x.p=t});
fs.writeFileSync('map.json',JSON.stringify({L:['Clap'].concat(SEC.map(x=>x[0])),B:[[0,3]].concat(SEC.flatMap((x,i)=>x[1].map(b=>[i+1,b+3])))}));
// clap bar: shift everything one bar later, one short note per voice on beat 1, clustered so it sounds like a clap
for(const k of Object.keys(V))V[k].forEach(x=>x.s+=BAR);
// big C minor chord, 3 notes per voice
[['m1',[67,72,75]],['m2',[60,63,67]],['m3',[55,60,63]],['ph',[63,67,72]],['pl',[55,60,63]],['oom',[55,60,63]]].forEach(([k,ps])=>ps.slice().reverse().forEach(p=>V[k].unshift({p,s:0,d:Q*0.5,clap:1})));
// write
const o=new Midi();o.header.setTempo(170);o.header.timeSignatures.push({ticks:0,timeSignature:[3,4]});o.header.update();const R=o.header.ppq/Q;[[LAST-2,160],[LAST-1,148],[LAST,136]].forEach(([b,bpm])=>o.header.tempos.push({ticks:Math.round(b*BAR*R),bpm}));o.header.tempos.push({ticks:Math.round(((LAST-1)*BAR+2*Q)*R),bpm:105});o.header.tempos.sort((a,b)=>a.ticks-b.ticks);o.header.update();
[['1. Melody 1 (lead)','m1'],['2. Melody 2','m2'],['3. Melody 3','m3'],['4. Pah high','ph'],['5. Pah low','pl'],['6. Oom bass','oom']].forEach(([n,k])=>{const t=o.addTrack();t.name=n;
 V[k].forEach(x=>t.addNote({midi:x.p,ticks:Math.round(x.s*R),durationTicks:Math.max(1,Math.round(x.d*R*(x.clap?1:.95))),velocity:x.clap?1:.8}));
 const ps=V[k].map(x=>x.p);console.log(n.padEnd(16),String(V[k].length).padStart(4),'notes',nn(Math.min(...ps))+'–'+nn(Math.max(...ps)))});
fs.writeFileSync('out/Shostakovich Waltz n°2 v29.mid',Buffer.from(o.toArray()));
console.log('total bars',out/BAR,'≈',Math.round(out/BAR*3*60/175),'s');map.forEach(([l,a,b])=>console.log(`${l}: bars ${a}–${b}`));
// show m1/m2/m3 for new bars of chorus1 and melody2 harmonies
const show=(k,b0,b1)=>V[k].filter(x=>x.s>=(b0-1)*BAR&&x.s<b1*BAR).map(x=>`${Math.floor(x.s/BAR)+1}.${(x.s%BAR)/Q+1}${nn(x.p)}`).join(' ');
['m1','m2','m3'].forEach(k=>console.log(k,'ch1:',show(k,32,36)));['m1','m2','m3'].forEach(k=>console.log(k,'mel2 harm:',show(k,61,64)));
