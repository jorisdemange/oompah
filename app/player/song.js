// The player's shared state, and songs: from a MIDI file, or the built-in demo.
let song=null,rate=1,transpose=0,countIn=true,metroOn=true,loopOn=false,loopA=1,loopB=4,timbre='soft',metroVol=0.6;
let pos=0,playing=false,ctx=null,master,metroGain,tg=[],segs=[],schedPos=0,idx=[],bIdx=0,timer=null,beatQ=[],lit=null,view={x0:0,win:6};
const voices=new Set();let focus=new Set(),savedVols=null;let markOn=false,sel=new Set(),selBox=null,drag=null,marks=[];let editOn=false,esel=new Set(),edrag=null,hoverQ=null;

function demo(){
  const bt=60/144,CH={Dm:{r:50,pah:[57,62,65],pc:[2,5,9]},A7:{r:45,pah:[55,61,64],pc:[9,1,4,7]},Gm:{r:43,pah:[55,58,62],pc:[7,10,2]}};
  const prog=['Dm','Dm','A7','A7','A7','A7','Dm','Dm','Dm','Dm','Gm','Gm','Dm','A7','Dm','Dm'];
  const mel=[69,74,73,76,79,76,74,69,69,77,79,74,77,73,74,74];
  const below=(p,pc,g)=>{for(let m=p-g;m>p-14;m--)if(pc.includes(((m%12)+12)%12))return m;return p-g};
  const T=[[],[],[],[],[],[]];
  prog.forEach((k,i)=>{const c=CH[k],t0=i*3*bt,m=mel[i];
    if(i%2){T[0].push({p:m,t:t0,d:2*bt*.95,v:.8},{p:below(m,c.pc,1),t:t0+2*bt,d:bt*.9,v:.7})}else T[0].push({p:m,t:t0,d:3*bt*.95,v:.8});
    T[1].push({p:below(m,c.pc,3),t:t0,d:3*bt*.95,v:.6});
    [1,2].forEach(b=>c.pah.forEach((p,j)=>T[4-j].push({p,t:t0+b*bt,d:bt*.6,v:.55})));
    T[5].push({p:c.r,t:t0,d:bt*.9,v:.8});
  });
  const names=['Lead melody','Countermelody','Pah high','Pah middle','Pah low','Oom bass'];
  const beats=[],bars=[];for(let i=0;i<16;i++){bars.push(i*3*bt);for(let k=0;k<3;k++)beats.push({t:(i*3+k)*bt,down:!k,bar:i+1,b:k+1,num:3})}
  return mk({title:null,bpm:144,dur:48*bt,beats,bars,tracks:T.map((n,i)=>({name:names[i],notes:n}))});
}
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
  tracks.forEach(x=>x.src=x.name);
  if(!tracks.length)throw new Error(tt('noNotes'));
  return mk({title,bpm:Math.round((h.tempos[0]&&h.tempos[0].bpm)||120),dur:m.duration,beats,bars,tracks,secAt:q=>h.ticksToSeconds(q*ppq)});
}
