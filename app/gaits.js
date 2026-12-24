/* The three characters, moving like the music. Loads after splash.js and uses its parts.
   SPLASH.troop({beat, bpm, time, still, who}) returns [the speed lines, the three]; player/pace.js feeds it. It keeps no memory: the same numbers always give the same picture.
     beat   counts beats; a foot lands exactly on every whole number (one step = one beat)
     bpm    chooses the style: stroll, march, trot, run, blended in between. Ease it when the tempo jumps
     time   seconds, for what doesn't follow the music: breathing, blinking, looking around, getting impatient
     still  0 = moving, 1 = standing and waiting. Ease it too
     who    'together' = all three on the beat; 'oompah' = the small ones follow at thirds of a beat */
(()=>{
const{INK,TAU,G,MOUTH,mix,cl,n,fr,smooth,limb,shoe,dot}=SPLASH.parts,{sin,cos,abs,max,min,PI}=Math;
const PACES=[
  // duty: part of the cycle a foot is down (over .5 = always one down, under = moments in the air). step, lift: size of the steps. kick: heel thrown up behind
  // bounce, squash, sway (side to side), lean (forward), run (0: highest over the straight leg; 1: highest in the air), jig: mouth and eyes shaking in the head, wind, low: bent knees
  {bpm:50, name:'Stroll',duty:.62,step:48,lift:20,kick:4, off:20,bounce:13,squash:.025,sway:9,lean:-4,run:0,  jig:.25,wind:0,low:7},
  {bpm:110,name:'March', duty:.52,step:84,lift:66,kick:18,off:34,bounce:34,squash:.08, sway:8,lean:1, run:0,  jig:.7, wind:.12,low:21},
  {bpm:155,name:'Trot',  duty:.43,step:82,lift:66,kick:34,off:38,bounce:56,squash:.11, sway:5,lean:7, run:.75,jig:1.15,wind:.6,low:23},
  {bpm:205,name:'Run',   duty:.34,step:104,lift:66,kick:66,off:44,bounce:46,squash:.10,sway:3,lean:16,run:1,  jig:1.35,wind:1,low:23}];
const style=bpm=>{let i=0;while(i<PACES.length-2&&bpm>PACES[i+1].bpm)i++;const a=PACES[i],b=PACES[i+1],u=smooth(cl((bpm-a.bpm)/(b.bpm-a.bpm))),o={};for(const k in a)if(k!=='name')o[k]=mix(a[k],b[k],u);return o};
const rnd=(a,b=0)=>fr(sin(a*127.1+b*311.7+7.3)*43758.5453); // always the same "random" number for the same a and b
const lift=r=>r>0?45*(1-Math.exp(-r/25)):-r*.35; // how high the ankle must be when the shoe is turned by r degrees
function tread(ph,P){ph=fr(ph);const D=P.duty,S=P.step;
  if(ph<D){const u=ph/D,l=.04/D,r=u<l?mix(-22,0,u/l):P.off*smooth(cl((u-.58)/.42));return[mix(S,-S,u),-lift(r),r]}
  const u=(ph-D)/(1-D),r=mix(P.off,-22,smooth(u))+P.kick*sin(PI*u**.75);return[mix(-S,S,smooth(u)),-P.lift*sin(PI*u)-lift(r),r]}
/* waiting: where the eyes go, when they blink, who taps a foot */
function gaze(time,id){const T=1.7+.35*id,q=time/T+id*.37,k=Math.floor(q),to=j=>{const v=rnd(j,id);
    if(id===0)return v<.35?[-11,7]:v<.6?[12,-3]:v<.8?[2,-10]:[9,1]; // the big one: back at the small ones, ahead, up
    return v<.45?[11,-8]:v<.65?[-11,2]:v<.8?[0,9]:[10,1]},a=to(k-1),b=to(k),u=smooth(cl(fr(q)*T/.16));return[mix(a[0],b[0],u),mix(a[1],b[1],u)]}
function blink(time,id){const T=2.9+.5*id,q=time/T+id*.41,k=Math.floor(q),d=(fr(q)-.15-.6*rnd(k,id+9))*T;return d>0&&d<.17?1-sin(PI*d/.17):1}
/* the small ones get impatient: 3 to 7 quick taps of a foot, or three little hops to settle into a better position.
   Each has a turn every TURN seconds, not at the same moment, and sometimes lets it pass */
const TURN=7.5,HOP=.36,TAP=.25,turnAt=(k,id)=>(k+id*.5)*TURN+.5*rnd(k,id+40);
const mood=(k,id)=>{const v=rnd(k,id+30);return id===0?'':v<.42?'tap':v<.8?'hop':''};
function fidget(time,id){const o={foot:0,up:0,dx:0,sq:0,tilt:0,lag:0};if(!id)return o;const k=Math.floor(time/TURN-id*.5),what=mood(k,id),t=time-turnAt(k,id);if(t<0||!what)return o;
  if(what==='tap'){const N=3+Math.floor(5*rnd(k,id+50));let j=0,s=t,d; // 3 to 7 taps; no two take exactly as long, or go as high
    for(;j<N;j++){d=TAP*mix(.78,1.35,rnd(k*9+j,id+60));if(s<d)break;s-=d}
    if(j<N){const u=s/d;o.foot=-mix(19,28,rnd(k*9+j,id+70))*(u<.6?sin(PI*u/1.2):1-((u-.6)/.4)**2);o.lag=u>.85?2.5*sin(PI*(u-.85)/.15):0}return o}
  const dir=rnd(k,id+50)<.5?-1:1,spots=[0,-20*dir,15*dir,0],high=[27,31,23],q=(t-.16)/HOP; // where each hop lands, how high it goes
  const land=(x,w)=>max(0,1-abs(x)/w); // a squash around each take-off and landing
  if(q<3.6)for(let j=0;j<=3;j++)o.sq+=.12*land((q-j)*HOP,.1)*(j===0||j===3?.8:1);
  if(q>=0&&q<3){const j=Math.floor(q),u=q-j;o.up=high[j]*4*u*(1-u);o.dx=mix(spots[j],spots[j+1],smooth(u));o.tilt=(spots[j+1]-spots[j])*.22*sin(PI*u);o.lag=(u-.5)*-9;o.sq-=.05*sin(PI*u)}
  return o}
function walker(x,s,beat,P,{time,still,id}){
  const b=fr(beat),alt=Math.floor(beat)%2?-1:1,w=1-still;
  const up=mix(sin(PI*b),(1-cos(TAU*(b-.13)))/2,P.run),hit=mix((1-sin(PI*b))**3,max(0,cos(TAU*(b-.13)))**2,P.run);
  const z=fidget(time,id),breath=sin(TAU*time/2.9+id*1.3),y=mix(P.low-P.bounce*up,-3+2.5*breath-z.up*1.12+z.sq*95,still),sq=mix(hit*P.squash-.035*up*P.jig,-.012*breath+z.sq,still),
    tilt=mix(P.lean+P.sway*sin(PI*beat),2.2*sin(TAU*time/6.1+id*2)+z.tilt,still),a=tilt*PI/180*.8;
  let h='';for(const i of[0,1]){const f=tread(beat/2+i/2,P),st=[i?26:-22,0,i?z.foot:0];st[1]=-lift(st[2])-z.up;
    const fx=mix(f[0]*.95-P.lean*.6,st[0],still)+mix(i?12:-20,i?8:-14,still),fy=mix(f[1],st[1],still),fr_=mix(f[2],st[2],still),hx=i?34:-34;
    h+=limb([hx*cos(a)-90*sin(a),y+90*cos(a)+hx*sin(a)],[fx,G-42+fy],126,-1,40)+shoe(fx-4,G-24+fy,fr_,1.35)}
  // the mouth and the eyes arrive a little after the head: that's the bounce inside it
  const b2=fr(beat-.1),late=mix((1-sin(PI*b2))**2-.4*sin(PI*b2),cos(TAU*(b2-.13)),P.run)*P.jig*w,g=gaze(time,id),look=[mix(9+P.lean*.3,g[0],still),mix(1,g[1],still)],lid=blink(time,id),lag=late*11-z.lag*still;
  const eye=(ex,ey,r)=>dot(ex,ey,r)+`<ellipse cx="${n(ex)}" cy="${n(ey)}" rx="${n(r*.72)}" ry="${n(r*.72*max(.02,lid))}" fill="#fff"/>`+(lid>.45?dot(ex+r*look[0]/40,ey+r*look[1]/40,r*.34*min(1,lid*1.1)):'');
  return`<g transform="translate(${n(x+z.dx*still*s)} ${n(G*(1-s))}) scale(${s})">${h}<g transform="translate(0 ${n(y)}) rotate(${n(tilt)}) scale(${(1+sq).toFixed(3)} ${(1-sq).toFixed(3)})">${eye(-43,-126+lag,48)}${eye(53,-131+lag*1.25,51)}${dot(0,0,118)}<path transform="translate(0 ${n(late*7)})" d="${MOUTH}" fill="#fff"/></g></g>`}
/* ---- the wind: one thickness, only the length changes, from a dot to a dot. [x, y, length, moment, wind needed] */
const WIND=[[-58,-92,150,0,.3],[-66,-48,205,.55,.02],[-70,-4,165,.27,.55],[-334,108,130,.72,.12],[-326,152,170,.12,.45],[-338,196,120,.45,.75]];
/* a line may also do a loop, in three zones that never touch: high behind the big one, over the small ones, and behind the last one.
   Inside its zone everything changes each time: where it starts, how high, how big, how far along the loop is.
   [top, bottom, start x from, to, radius from, to, before the loop from, to, after it from, to, moment in beats] */
const ZONES=[[-212,-112,-78,-215,23,37,35,120,60,130,0],[-92,-10,-66,-200,21,31,30,140,50,130,2.3],[78,204,-338,-366,16,25,18,46,34,60,1.2]];
const LOOP=4,LASTS=2.9; // beats: each zone gets one chance per LOOP
const CHANCE=[[126,0],[134,.22],[155,.3],[205,.48],[240,.85]]; // that chance: none before trot, then more and more
const chance=bpm=>{let v=0;for(let i=1;i<CHANCE.length;i++){const[a,p]=CHANCE[i-1],[b,q]=CHANCE[i];if(bpm>a)v=mix(p,q,cl((bpm-a)/(b-a)))}return v};
const loops=(k,z,c)=>smooth(cl((c-rnd(k,z*20+3))/.03)); // 0 = no loop, 1 = a loop; in between only while the tempo is changing
function loopAt(k,z){const[top,bot,xa,xb,ra,rb,aa,ab,za,zb,m]=ZONES[z],v=j=>rnd(k,z*20+j),dn=v(15)<.25,R=mix(ra,rb,v(11)); // one in four goes under the line
  return{dn,R,from:k*LOOP+m,y:dn?mix(top,bot-2*R,v(12)):mix(top+2*R,bot,v(12)),x:mix(xa,xb,v(10)),a:mix(aa,ab,v(13)),z:mix(za,zb,v(14))}}
const stroke=d=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
function wind(beat,w,c){let h='';
  const busy=(y,from,to)=>c>0&&ZONES.some((Z,z)=>[from,to].some(b=>{const k=Math.floor((b-Z[10])/LOOP);if(loops(k,z,c)<=0)return false;const o=loopAt(k,z);
    return from<o.from+LASTS&&to>o.from&&y>o.y-(o.dn?0:2*o.R)-32&&y<o.y+(o.dn?2*o.R:0)+32}));
  for(const[x,y,L0,p,need]of WIND){const q=beat/1.5+p,m=Math.floor(q),u=fr(q)/.86,L=L0*mix(.55,1.2,w)*smooth(cl((w-need)/.12));if(u>=1||L<14)continue;
    if(busy(y,(m-p)*1.5,(m-p+1)*1.5))continue; // a loop is passing there
    const near=x-L*smooth(cl((u-.4)/.6)),far=x-L*smooth(cl(u/.6));h+=stroke(`M${n(near)} ${y}H${n(far)}`)}
  ZONES.forEach((Z,z)=>{const k=Math.floor((beat-Z[10])/LOOP),on=loops(k,z,c);if(!on)return;const o=loopAt(k,z),{R,a}=o,u=(beat-o.from)/LASTS,turn=TAU*R,all=a+turn+o.z,side=o.dn?1:-1;if(u>=1)return;
    const at=s=>{if(s<a)return[o.x-s,o.y+7*cos(PI*s/a/2)];s-=a;const X=o.x-a;if(s<turn){const t=s/R;return[X-R*sin(t)-R*.5*t/TAU,o.y+side*(R-R*cos(t))]}s-=turn;return[X-R*.5-s,o.y+7*(1-cos(PI*s/o.z/2))]};
    const s0=all*smooth(cl((u-.38)/.62)),s1=mix(s0,all*smooth(cl(u/.66)),on);{const N=48;h+=stroke('M'+Array.from({length:N+1},(_,i)=>at(mix(s0,s1,i/N)).map(n).join(' ')).join('L'))}});
  return h}
const AFTER={together:[1,0],oompah:[1/3,2/3]}; // the small ones land this much after the big one, in beats (1 = same moment, other foot)
function troop({beat,bpm,time=0,still=0,who='together'}){const P=style(bpm),[a,b]=AFTER[who],o=id=>({time,still,id});
  return[wind(beat,P.wind*(1-still),chance(bpm)*(1-still)),walker(-250-P.lean*.6*(1-still),.44,beat-b,P,o(2))+walker(-112,.44,beat-a,P,o(1))+walker(92+P.lean*1.6*(1-still),.98,beat,P,o(0))]}
SPLASH.troop=troop;
})();
