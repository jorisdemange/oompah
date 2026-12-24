// The player's shared state, and songs: from a MIDI file, or the silent one behind the first screen.
let song=null,rate=1,transpose=0,countIn=2,lastCount=2,metroOn=true,loopOn=false,loopA=1,loopB=4,timbre='soft',metroVol=0.6;
let pos=0,playing=false,ctx=null,master,metroGain,tg=[],segs=[],schedPos=0,idx=[],bIdx=0,timer=null,beatQ=[],lit=null,view={x0:0,win:6};
const voices=new Set();let focus=new Set(),savedVols=null;let selBox=null,marks=[];let editOn=false,esel=new Set(),edrag=null,hoverQ=null;

// one silent note: what is behind the first screen, before a song is opened
function blank(){return mk({title:null,bpm:120,dur:2,beats:[0,1,2,3].map(i=>({t:i/2,down:!i,bar:1,b:i+1,num:4})),bars:[0],tracks:[{name:' ',notes:[{p:60,t:0,d:1,v:0}]}]})}
function mk(s){
  s.tracks.forEach((t,i)=>{t.notes.sort((a,b)=>a.t-b.t);t.notes.forEach((n,k)=>n.id=k);t.orig=t.notes.map(n=>({...n}));t.color=COLORS[i%COLORS.length];t.mute=!!t.drum;t.solo=false;t.vol=.8;t.oct=0;
    t.lo=Math.min(...t.notes.map(n=>n.p));t.hi=Math.max(...t.notes.map(n=>n.p))});
  return s;
}
function fromMidi(m,title){
  const h=m.header,ppq=h.ppq,ts=(h.timeSignatures||[]).slice().sort((a,b)=>a.ticks-b.ticks);
  const tsAt=t=>{let r=ts.length?ts[0].timeSignature:[3,4];for(const x of ts){if(x.ticks<=t)r=x.timeSignature;else break}return r};
  const end=Math.max(m.durationTicks,ppq),beats=[],bars=[];let t=0,bar=0,b=0,cur=null,guard=0;
  while(t<=end&&guard++<40000){const s=tsAt(t);if(s!==cur){b=0;cur=s}const num=s[0]||3,den=s[1]||4;
    if(b===0){bar++;bars.push(h.ticksToSeconds(t))}beats.push({t:h.ticksToSeconds(t),down:b===0,bar,b:b+1,num});b=(b+1)%num;t+=ppq*4/den}
  const tracks=m.tracks.filter(tr=>tr.notes.length).map((tr,i)=>({name:(tr.name||'').trim()||(tr.instrument&&tr.instrument.name)||'Track '+(i+1),drum:tr.channel===9,
    notes:tr.notes.map(n=>({p:n.midi,t:n.time,d:n.duration,v:n.velocity,q:n.ticks/ppq,len:n.durationTicks/ppq}))}));
  // src: the name in the MIDI file, which the agent and the commands use. name: what the singer calls the voice. key: src, told apart when two are the same
  const met={};tracks.forEach(x=>{x.src=x.name;const n=met[x.src]=(met[x.src]||0)+1;x.key=n>1?x.src+' #'+n:x.src});
  if(!tracks.length)throw new Error(tt('noNotes'));
  return mk({title,bpm:Math.round((h.tempos[0]&&h.tempos[0].bpm)||120),dur:m.duration,beats,bars,tracks,secAt:q=>h.ticksToSeconds(q*ppq)});
}
