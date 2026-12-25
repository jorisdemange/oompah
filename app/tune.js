/* The tune the three walk on at home. Written to be walked on, not heard: an oom-pah-pah like Symphonie en Jean majeur.
   Four voices that sing nearly all the time and never touch; notes of a beat and a half at most.
   Once in a while everybody is silent for one beat (HOLES): the three have to stretch across. 3/4, 24 bars, in C. */
window.TUNE=(()=>{
const CH={C:[0,4,7],Am:[9,0,4],F:[5,9,0],G:[7,11,2],Em:[4,7,11],Dm:[2,5,9]},HOLES=[8,19,31,40,52,65],o=[];
// per bar: chord, low note, rhythm of the three lower voices, melody as pitch:length (0 = rest)
const BARS=`C 48 a 72:1 79:.5 76:.5 69:1|Am 45 b 76:1.5 81:.5 72:1|F 53 c 69:1 77:1 81:1|G 50 d 74:.5 79:.5 71:1 79:1|C 48 a 84:1 76:1 72:.5 67:.5|Am 52 c 0:1 72:1 81:1|F 45 b 77:1.5 72:.5 69:1|G 47 d 67:1 74:.5 79:.5 83:1|C 52 b 79:1 72:1 0:1|F 48 a 69:.5 77:.5 84:1 77:1|Dm 50 c 69:1 77:1 81:1|G 55 d 74:1 71:.5 74:.5 83:1|Em 52 a 79:1.5 76:.5 71:1|C 48 b 67:1 76:1 72:1|Am 45 d 81:1 76:.5 72:.5 69:1|F 48 c 77:1 69:1 81:1|C 52 a 84:1 79:.5 76:.5 72:1|G 47 b 67:1 74:1 83:1|Am 45 c 76:1.5 72:.5 81:1|F 53 d 77:1 69:1 0:1|Dm 50 b 74:.5 77:.5 81:1 69:1|G 43 a 79:1 71:1 67:1|C 48 d 72:1 79:.5 84:.5 76:1|G 47 c 83:1 74:1 67:1`.split('|');
// when each lower voice sings in the bar: [start, length]. The third is the pah-pah, the last the oom
const PAT={a:[[[0,1.4],[1.5,1.4]],[[1,.6],[2,.6]],[[0,.9],[2,.9]]],b:[[[0,.9],[1,.9],[2,.9]],[[.5,.45],[1.5,.45],[2.5,.45]],[[0,1.4],[2,.9]]],c:[[[.5,1.4],[2,.9]],[[0,.6],[1,.6],[2,.6]],[[0,.9],[1.5,1.4]]],d:[[[0,.5],[.5,.9],[1.5,1.4]],[[1,.6],[2,.6]],[[0,.9],[1,.9],[2,.9]]]};
const near=(a,b)=>o.filter(x=>x.a<b&&x.b>a),pick=(c,m,floor)=>{while(m>=floor&&!CH[c].includes(m%12))m--;return m>=floor?m:0};
const bars=BARS.map((x,b)=>{const[c,bass,p,...n]=x.split(' ');let t=b*3;for(const q of n){const[m,l]=q.split(':').map(Number);if(m)o.push({a:t,b:t+l,m,v:0});t+=l}
  PAT[p][2].forEach(([s,l],k)=>o.push({a:b*3+s,b:b*3+s+l,m:+bass+(k%2?(+bass>50?-3:4):k?-1:0),v:3}));return[c,p]});
for(const v of[1,2])bars.forEach(([c,p],b)=>PAT[p][v-1].forEach(([s,l],k)=>{const a=b*3+s,e=a+l,n=near(a,e),wave=[0,2,-2][(k+b)%3];
  const m=pick(c,Math.min((v===1?71:62)+wave*(v===1?1.5:1),...n.filter(x=>x.v<v).map(x=>x.m-4)),Math.max(v===1?59:53,...n.filter(x=>x.v>v).map(x=>x.m+4)));if(m)o.push({a,b:e,m,v})}));
// the silences: notes stop before them or start after
const cut=[];for(const x of o){let q=[x];for(const h of HOLES)q=q.flatMap(y=>y.b<=h||y.a>=h+1?[y]:[{...y,b:Math.min(y.b,h)},{...y,a:Math.max(y.a,h+1)}].filter(z=>z.b-z.a>.35));cut.push(...q)}
// the lead goes round: after each silence another voice sings on top (colour of the lines, from the top one down)
const LEAD=[[0,1,2,3],[2,0,1,3],[1,2,0,3],[0,3,1,2],[3,0,2,1],[1,0,2,3],[2,1,3,0]];for(const x of cut)x.v=LEAD[HOLES.filter(h=>x.a>h).length][x.v];
cut.sort((p,q)=>p.a-q.a).forEach((x,i)=>x.i=i);
return{notes:cut,holes:HOLES,end:BARS.length*3,low:Math.min(...cut.map(x=>x.m)),high:Math.max(...cut.map(x=>x.m))}})();
