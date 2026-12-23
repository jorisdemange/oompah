const {Midi}=require('./node_modules/@tonejs/midi/build/Midi.js');const NM=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];const nm=p=>NM[p%12]+(Math.floor(p/12)-1);
const m=new Midi(require('fs').readFileSync(process.argv[2]));const B=m.header.ppq*3;const [a,b]=process.argv[3].split('-').map(Number);
for(let bar=a;bar<=b;bar++){console.log('--',bar);m.tracks.forEach(t=>console.log(' ',t.name.slice(0,12).padEnd(12),t.notes.filter(n=>Math.floor(n.ticks/B)+1===bar).map(n=>(+((n.ticks%B)/m.header.ppq+1).toFixed(2))+nm(n.midi)).join(' ')))}
