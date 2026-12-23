const {Midi}=require('./node_modules/@tonejs/midi/build/Midi.js');const m=new Midi(require('fs').readFileSync(process.argv[2]));const q=m.header.ppq;
const sound=(ti,t,len)=>m.tracks[ti].notes.filter(n=>n.ticks<t+len&&t<n.ticks+n.durationTicks);
let tot=0,close=0;[3,4,5].forEach(ti=>m.tracks[ti].notes.forEach(n=>{if(n.ticks<3*q)return;[0,1,2].forEach(mi=>sound(mi,n.ticks,n.durationTicks).forEach(x=>{const d=Math.abs(n.midi-x.midi);if([1,2,10,11].includes(d%12)&&d<=14){tot++;if(d<=2)close++}}))}));
console.log(process.argv[2].split('/').pop(),'clashes (2nd/7th/9th within 14):',tot,'of which seconds:',close)
