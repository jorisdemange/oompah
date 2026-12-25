// The opening: oom, pah and pah walk over the name while the line under them fills, then the line becomes a wave that
// uncovers the player. In full when the app is opened; a short one when the page starts again: a refresh, or another song
// (opening a song, a file, a folder or a link always restarts the page). They walk on until the song is there.
// A tap or a key goes straight to the wave. Always the brand's yellow. It covers the page from the head on, so the player loads behind it.
// SPLASH.ready() is called by main.js once the song is there; SPLASH.over is a promise. sessionStorage.splash: none yet = the full one,
// '1' = the short one, 'in 1.23' = the page before is already covered (and how far they had walked), 'next' = not this time (after an update), 'off' = never (tests).
// SPLASH.away(go): from a page already on screen: the wave rises and covers it, then go() restarts the page, which carries on from there.
// SPLASH.scene(el): the same three over the name, walking in place, in the info panel.
window.SPLASH = { ready() {}, over: Promise.resolve(), away: (go) => go() };
(() => {
let seen; try { seen = sessionStorage.getItem('splash'); if (seen !== 'off') sessionStorage.setItem('splash', '1'); } catch (_) { /* private window: the full one */ }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// the letters of the name, on two lines and on one, and the mouth
const NAME="M88.5 567.38Q72.96 567.38 62.08 561.91Q51.2 556.44 45.44 546.89Q39.68 537.33 39.68 525.24Q39.68 513.04 45.38 503.48Q51.08 493.93 62.02 488.4Q72.96 482.87 88.5 482.87Q104.16 482.87 115.04 488.34Q125.92 493.81 131.62 503.37Q137.32 512.92 137.32 525.24Q137.32 537.33 131.62 546.89Q125.92 556.44 115.04 561.91Q104.16 567.38 88.5 567.38ZM88.5 549.88Q100.24 549.88 107.15 543.72Q114.06 537.56 114.06 526.62L114.06 523.63Q114.06 512.69 107.15 506.53Q100.24 500.37 88.5 500.37Q76.76 500.37 69.85 506.53Q62.94 512.69 62.94 523.63L62.94 526.62Q62.94 537.56 69.85 543.72Q76.76 549.88 88.5 549.88ZM186.02 567.38Q178.08 567.38 170.82 565.37Q163.57 563.35 157.87 559.44Q152.17 555.52 148.89 549.77Q145.61 544.01 145.61 536.41Q145.61 526.28 150.96 519.37Q156.31 512.46 165.53 508.95Q174.74 505.44 186.02 505.44Q197.3 505.44 206.46 508.95Q215.61 512.46 220.96 519.37Q226.32 526.28 226.32 536.41Q226.32 544.01 223.04 549.77Q219.75 555.52 214.05 559.44Q208.36 563.35 201.1 565.37Q193.85 567.38 186.02 567.38ZM186.02 552.18Q194.08 552.18 198.97 547.98Q203.87 543.78 203.87 536.99L203.87 535.83Q203.87 528.93 198.97 524.78Q194.08 520.64 186.02 520.64Q177.96 520.64 173.01 524.78Q168.06 528.93 168.06 535.83L168.06 536.99Q168.06 543.78 173.01 547.98Q177.96 552.18 186.02 552.18ZM236.91 566L236.91 506.82L258.9 506.82L258.9 512.92Q262.35 509.35 267.42 507.4Q272.49 505.44 279.16 505.44Q282.27 505.44 286.13 506.07Q289.99 506.71 293.73 508.38Q297.47 510.04 300.23 513.15Q304.15 509.35 309.33 507.4Q314.51 505.44 321.42 505.44Q326.02 505.44 330.8 506.48Q335.58 507.51 339.61 510.1Q343.64 512.69 346.11 517.24Q348.59 521.79 348.59 528.7L348.59 566L326.25 566L326.25 530.42Q326.25 525.36 323.09 523.17Q319.92 520.98 315.08 520.98Q310.36 520.98 307.14 523.17Q303.92 525.36 303.92 530.42L303.92 566L281.58 566L281.58 530.42Q281.58 525.36 278.41 523.17Q275.25 520.98 270.41 520.98Q265.69 520.98 262.53 523.17Q259.36 525.36 259.24 530.42L259.24 566L236.91 566ZM43.45 735.64L43.45 638.37L70.81 638.37L70.81 645.82Q76.39 641.38 83.99 639.02Q91.58 636.65 99.74 636.65Q107.34 636.65 115.14 638.8Q122.95 640.95 129.39 645.54Q135.84 650.12 139.78 657.5Q143.72 664.87 143.72 675.19Q143.72 685.5 139.64 692.81Q135.55 700.11 129.04 704.77Q122.52 709.42 114.78 711.57Q107.05 713.72 99.74 713.72Q92.01 713.72 84.56 711.71Q77.11 709.71 71.24 705.41L71.24 735.64L43.45 735.64ZM71.24 676.33Q71.24 682.92 74.6 687Q77.97 691.09 83.2 692.95Q88.43 694.81 93.73 694.81Q99.89 694.81 104.83 692.59Q109.77 690.37 112.78 686.14Q115.79 681.92 115.79 675.9L115.79 674.47Q115.79 665.3 109.34 660.43Q102.89 655.56 93.73 655.56Q88.43 655.56 83.2 657.35Q77.97 659.14 74.6 663.23Q71.24 667.31 71.24 674.04L71.24 676.33ZM187.41 713.43Q172.37 713.43 163.06 707.63Q153.75 701.83 153.75 690.94Q153.75 682.06 160.62 675.97Q167.5 669.89 183.54 668.31L214.34 665.3L214.34 664.59Q214.34 654.56 199.01 654.56Q191.99 654.56 188.05 656.64Q184.11 658.71 182.68 663.3L154.75 661.29Q156.47 654.7 161.48 649.12Q166.49 643.53 175.81 640.09Q185.12 636.65 199.44 636.65Q220.21 636.65 231.17 643.96Q242.13 651.26 242.13 665.3L242.13 689.8Q242.13 695.1 242.2 698.68Q242.27 702.26 242.49 705.34Q242.7 708.42 243.13 712L216.63 712L216.06 705.7Q211.04 709.85 203.59 711.64Q196.15 713.43 187.41 713.43ZM181.96 690.37Q181.96 693.24 184.61 695.03Q187.26 696.82 193.42 696.82Q198.58 696.82 203.38 695.81Q208.18 694.81 211.26 692.38Q214.34 689.94 214.34 685.79L214.34 680.77L190.56 683.78Q186.55 684.35 184.26 685.79Q181.96 687.22 181.96 690.37ZM258.03 712L258.03 610.3L285.82 610.3L285.82 644.96Q294.98 636.65 312.32 636.65Q318.19 636.65 324.35 637.94Q330.51 639.23 335.66 642.46Q340.82 645.68 344.04 651.34Q347.27 656.99 347.27 665.59L347.27 712L319.48 712L319.48 668.45Q319.48 661.86 314.89 658.93Q310.31 655.99 302.72 655.99Q295.13 655.99 290.54 658.93Q285.96 661.86 285.82 668.45L285.82 712L258.03 712Z",NAME1="M206.79 622.55Q178.13 622.55 158.08 612.46Q138.02 602.38 127.4 584.77Q116.79 567.15 116.79 544.86Q116.79 522.36 127.3 504.75Q137.81 487.13 157.97 476.94Q178.13 466.75 206.79 466.75Q235.65 466.75 255.71 476.83Q275.77 486.92 286.28 504.53Q296.78 522.15 296.78 544.86Q296.78 567.15 286.28 584.77Q275.77 602.38 255.71 612.46Q235.65 622.55 206.79 622.55ZM206.79 590.28Q228.44 590.28 241.17 578.93Q253.91 567.57 253.91 547.41L253.91 541.89Q253.91 521.73 241.17 510.37Q228.44 499.01 206.79 499.01Q185.14 499.01 172.4 510.37Q159.67 521.73 159.67 541.89L159.67 547.41Q159.67 567.57 172.4 578.93Q185.14 590.28 206.79 590.28ZM386.57 622.55Q371.92 622.55 358.55 618.83Q345.18 615.12 334.67 607.9Q324.16 600.68 318.12 590.07Q312.07 579.46 312.07 565.45Q312.07 546.77 321.94 534.04Q331.81 521.3 348.79 514.83Q365.77 508.35 386.57 508.35Q407.37 508.35 424.24 514.83Q441.12 521.3 450.99 534.04Q460.86 546.77 460.86 565.45Q460.86 579.46 454.81 590.07Q448.76 600.68 438.25 607.9Q427.75 615.12 414.37 618.83Q401 622.55 386.57 622.55ZM386.57 594.53Q401.43 594.53 410.45 586.78Q419.47 579.03 419.47 566.51L419.47 564.39Q419.47 551.65 410.45 544.01Q401.43 536.37 386.57 536.37Q371.71 536.37 362.58 544.01Q353.46 551.65 353.46 564.39L353.46 566.51Q353.46 579.03 362.58 586.78Q371.71 594.53 386.57 594.53ZM480.38 620L480.38 510.9L520.93 510.9L520.93 522.15Q527.29 515.57 536.63 511.96Q545.97 508.35 558.28 508.35Q564.01 508.35 571.12 509.52Q578.23 510.69 585.13 513.77Q592.03 516.84 597.12 522.58Q604.34 515.57 613.89 511.96Q623.44 508.35 636.18 508.35Q644.67 508.35 653.48 510.26Q662.29 512.17 669.72 516.95Q677.14 521.73 681.71 530.11Q686.27 538.49 686.27 551.23L686.27 620L645.09 620L645.09 554.41Q645.09 545.07 639.26 541.04Q633.42 537.01 624.51 537.01Q615.8 537.01 609.86 541.04Q603.92 545.07 603.92 554.41L603.92 620L562.74 620L562.74 554.41Q562.74 545.07 556.9 541.04Q551.07 537.01 542.15 537.01Q533.45 537.01 527.61 541.04Q521.77 545.07 521.56 554.41L521.56 620L480.38 620ZM709.83 655.02L709.83 510.9L750.37 510.9L750.37 521.94Q758.65 515.36 769.9 511.86Q781.15 508.35 793.25 508.35Q804.5 508.35 816.07 511.54Q827.63 514.72 837.18 521.51Q846.74 528.31 852.57 539.24Q858.41 550.17 858.41 565.45Q858.41 580.73 852.36 591.56Q846.31 602.38 836.65 609.28Q827 616.18 815.53 619.36Q804.07 622.55 793.25 622.55Q781.79 622.55 770.75 619.58Q759.71 616.6 751.01 610.24L751.01 655.02L709.83 655.02ZM751.01 567.15Q751.01 576.91 756 582.96Q760.99 589.01 768.73 591.77Q776.48 594.53 784.33 594.53Q793.46 594.53 800.78 591.24Q808.11 587.95 812.56 581.69Q817.02 575.43 817.02 566.51L817.02 564.39Q817.02 550.8 807.47 543.59Q797.92 536.37 784.33 536.37Q776.48 536.37 768.73 539.02Q760.99 541.68 756 547.73Q751.01 553.78 751.01 563.75L751.01 567.15ZM923.15 622.12Q900.86 622.12 887.06 613.53Q873.27 604.93 873.27 588.8Q873.27 575.64 883.46 566.62Q893.64 557.6 917.42 555.26L963.05 550.8L963.05 549.74Q963.05 534.89 940.34 534.89Q929.94 534.89 924.1 537.96Q918.27 541.04 916.14 547.83L874.75 544.86Q877.3 535.1 884.73 526.82Q892.16 518.54 905.96 513.45Q919.75 508.35 940.98 508.35Q971.75 508.35 987.99 519.18Q1004.23 530 1004.23 550.8L1004.23 587.1Q1004.23 594.95 1004.34 600.26Q1004.44 605.57 1004.76 610.13Q1005.08 614.69 1005.71 620L966.45 620L965.6 610.66Q958.17 616.82 947.13 619.47Q936.1 622.12 923.15 622.12ZM915.08 587.95Q915.08 592.19 919.01 594.85Q922.94 597.5 932.06 597.5Q939.7 597.5 946.81 596.02Q953.92 594.53 958.49 590.92Q963.05 587.31 963.05 581.16L963.05 573.73L927.82 578.19Q921.87 579.03 918.48 581.16Q915.08 583.28 915.08 587.95ZM1027.79 620L1027.79 469.3L1068.97 469.3L1068.97 520.66Q1082.55 508.35 1108.23 508.35Q1116.94 508.35 1126.06 510.26Q1135.19 512.17 1142.83 516.95Q1150.47 521.73 1155.25 530.11Q1160.02 538.49 1160.02 551.23L1160.02 620L1118.85 620L1118.85 555.47Q1118.85 545.71 1112.05 541.36Q1105.26 537.01 1094.01 537.01Q1082.76 537.01 1075.97 541.36Q1069.18 545.71 1068.97 555.47L1068.97 620L1027.79 620Z",MOUTH="M-81.35 -47.1A94 94 0 0 1 -22.91 -91.17L-11.16 -7.52A15 15 0 0 1 -23.92 9.42L-57.59 14.15A15 15 0 0 1 -74.53 1.39ZM-11.1 -93.34A94 94 0 0 1 22.52 -91.26L28.95 -45.47A15 15 0 0 1 16.19 -28.53L13.22 -28.11A15 15 0 0 1 -3.73 -40.88ZM35.21 -87.16A94 94 0 0 1 69.94 -62.8L71.53 -51.46A15 15 0 0 1 58.77 -34.51L57.78 -34.38A15 15 0 0 1 40.84 -47.14ZM-55.73 75.7A42 42 0 0 1 26.82 63.77A6 6 0 0 0 38.41 60.66A54 54 0 0 0 18.87 31.6A42 42 0 0 1 79.94 49.45A94 94 0 0 1 -55.73 75.7Z";
const INK='#141414',YEL='#FFC71F',TAU=Math.PI*2,{sin,cos,abs,max,min,sqrt,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t,cl=t=>max(0,min(1,t)),n=v=>v.toFixed(1),fr=t=>t-Math.floor(t),smooth=t=>t*t*(3-2*t);
function bezier(x1,y1,x2,y2){const f=(a,b,t)=>3*a*t*(1-t)**2+3*b*t*t*(1-t)+t**3;return x=>{let l=0,h=1;for(let i=0;i<22;i++){const m=(l+h)/2;f(x1,x2,m)<x?l=m:h=m}return f(y1,y2,l)}}
/* ---- parts ---- */
const curve=p=>{let d=`M${n(p[0][0])} ${n(p[0][1])}`;for(let i=1;i<p.length-1;i++){const q=p[i],r=p[i+1];d+=`Q${n(q[0])} ${n(q[1])} ${n((q[0]+r[0])/2)} ${n((q[1]+r[1])/2)}`}const e=p.at(-1);return d+`L${n(e[0])} ${n(e[1])}`};
const line=(p,w)=>`<path d="${curve(p)}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot=(x,y,r,c=INK)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`;
const shoe=(x,y,rot,s=1)=>`<path transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${s})" fill="${INK}" d="M-26 -4C-26 -32 6 -38 20 -22C44 -24 68 -14 68 4C68 14 60 18 48 18H-12C-22 18 -26 8 -26 -4Z"/>`;
/* a leg or arm of fixed length: the middle bends out when the ends come closer */
function limb(a,b,L,side,w){const dx=b[0]-a[0],dy=b[1]-a[1],d=sqrt(dx*dx+dy*dy)||1,s=sqrt(max(0,L*L-d*d))*.62*side,p=[];
  for(let i=0;i<=10;i++){const u=i/10,k=sin(PI*u)*s;p.push([a[0]+dx*u+dy/d*k,a[1]+dy*u-dx/d*k])}return line(p,w)}
/* one foot of a walk: on the ground for half the cycle, then a quick swing forward */
function foot(ph,S,H){ph=fr(ph);if(ph<.5){const u=ph/.5,r=u<.2?mix(-24,0,u/.2):u>.65?mix(0,34,(u-.65)/.35):0;return[mix(S,-S,u),-(r>0?r*.95:-r*.35),r]}
  const u=(ph-.5)/.5;const r=mix(34,-24,smooth(u))+22*sin(PI*u);return[mix(-S,S,smooth(u)),-H*sin(PI*u)-max(r*.6,-r*.35),r]}
function face(o){const{eye=1,look=[9,1],lag=0,gap=49}=o;
  const e=(x,y,r)=>dot(x,y,r)+dot(x,y,r*.72,'#fff')+dot(x+r*look[0]/40,y+r*look[1]/40,r*.34);
  return e(-gap+6,-126+lag,48*eye)+e(gap+4,-131+lag*1.25,51*eye)+dot(0,0,118)+`<path d="${MOUTH}" fill="#fff"/>`}
const body=(y,sq,tilt,o={})=>`<g transform="translate(0 ${n(y)}) rotate(${n(tilt)}) scale(${(1+sq).toFixed(3)} ${(1-sq).toFixed(3)})">${face(o)}</g>`;
const G=250; /* the ground */
/* ---- the band. ph = walk cycle, 1 = two steps ---- */
const step=ph=>{const b=abs(sin(TAU*ph));return{up:b,hit:(1-b)**3}};
const CYC=.6;
function one(x,s,p){const{up,hit}=step(p),y=-34*up+22,feet=[foot(p,86,80),foot(p+.5,86,80)];let h='';
  for(const[i,f]of feet.entries()){const fx=f[0]*.95+(i?12:-20);h+=limb([i?34:-34,y+90],[fx,G-42+f[1]],126,-1,40)+shoe(fx-4,G-24+f[1],f[2],1.35)}
  return`<g transform="translate(${x} ${n(G*(1-s))}) scale(${s})">${h}${body(y,hit*.09-.03*up,8*sin(TAU*p),{lag:hit*14-5*up})}</g>`}
const band=ph=>one(-214,.44,ph+.34)+one(-96,.44,ph+.17)+one(92,.98,ph);
/* speed lines: one thickness. The front end shoots back first, the near end follows: only the length changes */
const LINES=[[-52,-92,150,0],[-62,-48,205,.55],[-66,-4,165,.27],[-300,108,130,.72],[-292,152,170,.12],[-304,196,120,.45]];
function speed(t){let h='';for(const[x,y,L,p]of LINES){const u=fr(t/.46+p)/.86;if(u>=1)continue;
  const near=x-L*smooth(cl((u-.4)/.6)),far=x-L*smooth(cl(u/.6));h+=`<path d="M${n(near)} ${y}H${n(far)}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`}return h}
/* ---- the line ---- */
const LOAD=/^in/.test(seen)?.7:seen?1:2.4,RISE=.7,WAVE=1.4,ease=bezier(.42,0,.5,1);
const poly=p=>p.map(q=>n(q[0])+' '+n(q[1])).join('L');
/* w,h: the window. k: size of the drawing. a tall window stacks the name, a wide one keeps it on one line */
function layout(w,h){const wide=w>h*1.05,k=wide?min(w/1280,h/800):min(w/390,h/760);
  return wide?{w,h,k,wide,x:w/2-640*k,y:h/2-400*k,band:[640,492,1.02],lx:110,lw:1060,ly:h-max(34,72*k),lk:max(.8,k*1.25)}
            :{w,h,k,wide,x:w/2-195*k,y:min((h-844*k)/2,h-836*k),band:[219,438,.58],lx:36,lw:318,ly:h-54*k,lk:k}}
function wave(t,o){const a=smooth(cl(t/.34)),e=ease(cl((t-.2)/(WAVE-.2))),v=sin(PI*cl((t-.2)/(WAVE-.2)*1.05)),{w,h,k,lk}=o;
  const crest=o.wide?w*.6:w*1.12,big=o.wide?min(46,h*.045):20*k,L0=o.x+o.lx*k,y=mix(mix(o.ly,h+big*1.7,a),-big*5.5,e),A=mix(4.5*lk,big,a)+big*.65*v,
    len=mix(o.lw*k/Math.round(o.lw*k/(32*lk)),crest,a**.6),x0=mix(L0,-20,a),x1=mix(L0+o.lw*k,w+20,a),drift=t*2.6*a,p=[];
  for(let i=0;i<=240;i++){const x=mix(x0,x1,i/240),th=TAU*(x-L0)/len+drift;p.push([x,y-A*sin(th)-A*.22*a*sin(th*.5+1+drift)])}
  return{p,w:mix(6*lk,11*(o.wide?1.1:k),a)}}
/* the same wave coming in: from under the window to over it, what is below it is covered */
const inEase=bezier(.35,0,.35,1);
function rise(u,o){const e=inEase(u),{w,h,k,lk}=o,L0=o.x+o.lx*k,len=o.wide?w*.6:w*1.12,big=o.wide?min(46,h*.045):20*k,A=big*(1+.65*sin(PI*u)),y=mix(h+big*2.6,-big*2.6,e),drift=1.6*u,p=[];
  for(let i=0;i<=120;i++){const x=mix(-20,w+20,i/120),th=TAU*(x-L0)/len+drift;p.push([x,y-A*sin(th)-A*.22*sin(th*.5+1+drift)])}
  return{p,w:11*(o.wide?1.1:k)}}
let uid=0;
const goo=(id,ink='0 0 0 0 .078 0 0 0 0 .078 0 0 0 0 .078')=>`<filter id="${id}" x="-5%" y="-8%" width="110%" height="116%" color-interpolation-filters="sRGB"><feGaussianBlur class="b" stdDeviation="5.6"/><feColorMatrix values="${ink} 0 0 0 16 -7.4"/></filter>`;
const troupe=(walk,[x,y,k])=>`<g transform="translate(${x} ${n(y-G*k)}) scale(${k})">${speed(walk)}${band(walk/CYC)}</g>`;
SPLASH.parts={INK,TAU,G,MOUTH,mix,cl,n,fr,smooth,limb,shoe,dot}; // for gaits.js
/* the name as in the opening, in the text's colour: letters like wet ink, for the home page */
SPLASH.name=()=>{const id='c'+uid++;return`<svg viewBox="116.8 466.7 1043.2 188.3" aria-hidden="true"><defs>${goo(id,'1 0 0 0 0 0 1 0 0 0 0 0 1 0 0')}</defs><path d="${NAME1}" filter="url(#${id})"/></svg>`};
/* returns { walk(on) }: nothing runs while it is off. No movement asked for: a still picture. own(seconds) draws the three */
SPLASH.scene=(el,own)=>{const id='c'+uid++;let on=false,last=0;
  el.innerHTML=`<svg viewBox="96 -14 1084 684" aria-hidden="true"><defs>${goo(id,'1 0 0 0 0 0 1 0 0 0 0 0 1 0 0')}</defs><path d="${NAME1}" filter="url(#${id})"/><g></g></svg>`;const g=el.querySelector('g');
  const walkers=d=>{const[lines,b]=own(d).map(x=>x.replaceAll(INK,'currentColor'));return`<g transform="translate(640 237) scale(1.02)"><g class="zip">${lines}</g>${b}</g>`};
  const draw=(d=0)=>{g.innerHTML=walkers(d)},frame=now=>{if(!on)return;const d=min(.05,(now-(last||now))/1000);last=now;draw(d);requestAnimationFrame(frame)};draw();
  return{walk(v){if(v===on||calm)return;on=v;last=0;if(on)requestAnimationFrame(frame)}}};
class Splash{
  constructor(el){this.el=el;const c='c'+uid++;
    el.innerHTML=`<svg style="display:block;width:100%;height:100%"><defs>${goo(c+'f')}<clipPath id="${c}"><path/></clipPath></defs><g clip-path="url(#${c})"><rect width="100%" height="100%" fill="${YEL}"/><g class="s"><path class="n" filter="url(#${c}f)"/><g class="m"></g></g><path class="t" fill="none" stroke="${INK}" stroke-linecap="round" opacity=".16"/></g><path class="l" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    this.svg=el.firstChild;this.clip=el.querySelector('clipPath path');for(const k of'smntlb')this[k]=el.querySelector('.'+k);this.size()}
  size(){const o=this.o=layout(this.el.clientWidth||innerWidth,this.el.clientHeight||innerHeight);this.svg.setAttribute('viewBox',`0 0 ${o.w} ${o.h}`);
    this.s.setAttribute('transform',`translate(${n(o.x)} ${n(o.y)}) scale(${o.k.toFixed(4)})`);this.n.setAttribute('d',o.wide?NAME1:NAME);this.b.setAttribute('stdDeviation',o.wide?5.6:4.4)}
  cover(u,walk){const{o}=this,q=rise(u,o),b=wave(0,o),d=poly(q.p);this.m.innerHTML=troupe(walk,o.band);
    this.t.setAttribute('stroke-width',n(b.w));this.t.setAttribute('d','M'+poly(b.p));this.l.style.display=u<1?'':'none';this.l.setAttribute('stroke-width',n(q.w));this.l.setAttribute('d','M'+d);
    this.clip.setAttribute('d',u<1?`M${d}V${o.h+30}H-20Z`:`M0 0H${o.w}V${o.h}H0Z`)}
  draw(t,walk=t){const{o}=this,{w,h}=o,u=t-LOAD,q=wave(max(0,min(u,WAVE)),o),d='M'+poly(q.p),full=`M0 0H${w}V${h}H0Z`;
    if(u<WAVE)this.m.innerHTML=troupe(walk,o.band);
    this.l.setAttribute('stroke-width',n(q.w));this.t.setAttribute('stroke-width',n(q.w));
    if(u<0){const g=smooth(cl(t/LOAD));this.t.style.display='';this.t.setAttribute('d',d);this.clip.setAttribute('d',full);this.l.style.display=g>.005?'':'none';this.l.setAttribute('d','M'+poly(q.p.slice(0,max(2,Math.round(241*g)))))}
    else{this.t.style.display='none';this.l.style.display=u>=WAVE?'none':'';this.l.setAttribute('d',d);this.clip.setAttribute('d',u<.2?full:`M-30 -400H${w+30}V${n(q.p.at(-1)[1])}L${poly([...q.p].reverse())}H-30Z`)}}}
/* ---- playing it ---- */
const root = document.documentElement, metas = [...document.querySelectorAll('meta[name=theme-color]')].map(m => [m, m.content]);
const cloth = () => { const el = document.createElement('div'); el.id = 'splash'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;inset:0;z-index:1000;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none'; return el; };
// On a phone, the strips behind the clock and behind the browser's bar are outside the page. They take the colour of what is fixed at
// that edge, else the page's own. The wave reaches the bottom first and the top last, so each edge has its own colour: two invisible bands.
const bands = el => { const [top, bottom] = ['top', 'bottom'].map(side => { const b = document.createElement('div'); b.style.cssText = `position:fixed;left:0;right:0;${side}:0;height:12px;pointer-events:none;-webkit-background-clip:text;background-clip:text`; el.append(b); return b; });
  return (a, b) => { top.style.backgroundColor = a; bottom.style.backgroundColor = b; }; };
const page = () => getComputedStyle(document.body).backgroundColor;
const yellow = el => { el.style.backgroundColor = root.style.backgroundColor = YEL; metas.forEach(([m]) => { m.content = YEL; }); };
let leaving = false;
SPLASH.away = go => {
  let off; try { off = sessionStorage.getItem('splash') === 'off'; } catch (_) { /* private window */ }
  if (leaving) return; if (off || calm || document.hidden || document.querySelector('#splash')) { go(); return; }
  leaving = true; const el = cloth(); root.append(el); const s = new Splash(el), edges = bands(el), hush = e => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); } };
  let t = 0, last = 0, went = false; addEventListener('keydown', hush, true); s.cover(0, 0); edges(page(), YEL);
  const keep = () => { try { sessionStorage.setItem('splash', 'in ' + t.toFixed(2)); } catch (_) { /* the full one, then */ } };
  const leave = () => { if (went) return; went = true; yellow(el); edges(YEL, YEL); keep(); addEventListener('pagehide', keep); go(); setTimeout(back, 8000); };
  const back = () => { leaving = false; removeEventListener('pagehide', keep); removeEventListener('keydown', hush, true); root.style.backgroundColor = ''; metas.forEach(([m, c]) => { m.content = c; }); el.remove(); }; // the page did not restart: give it back
  setTimeout(leave, RISE * 1000 + 1500); // whatever happens to the animation
  requestAnimationFrame(function frame(now) {
    if (!el.isConnected) return; t += min(.05, (now - (last || now)) / 1000); last = now; s.cover(min(1, t / RISE), t);
    if (t >= RISE && !went) setTimeout(leave, 20); requestAnimationFrame(frame); });
};
if (seen === 'off' || seen === 'next' || (seen && calm)) return;
const el = cloth(); yellow(el); root.append(el);
const splash = new Splash(el), edges = bands(el), HOLD = LOAD * .85; // where the line waits for the song
edges(YEL, YEL);
let t = 0, walk = +(/^in (.+)/.exec(seen) || [0, 0])[1] || 0, last = 0, gone = false, ready = false, open = false, over;
SPLASH.over = new Promise(ok => { over = ok; }); SPLASH.ready = () => { ready = true; };
const plain = () => { metas.forEach(([m, c]) => { m.content = c; }); el.style.pointerEvents = 'none'; removeEventListener('keydown', key, true); };
const end = () => { if (gone) return; gone = true; plain(); watch.disconnect(); root.style.backgroundColor = ''; el.remove(); over(); };
const skip = () => { ready = true; if (!calm) t = max(t, LOAD); else end(); };
const key = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); skip(); };
const size = () => { splash.size(); if (calm) splash.draw(LOAD - .01); };
// the size of the splash itself: on an iPhone it changes just after the start, without a 'resize'
const watch = new ResizeObserver(size); watch.observe(el);
addEventListener('keydown', key, true); el.addEventListener('click', skip);
if (calm) { // no movement: the picture, then a fade
  size(); requestAnimationFrame(() => { size(); setTimeout(() => { plain(); el.style.transition = 'opacity .4s'; el.style.opacity = 0; setTimeout(end, 420); }, 900); });
} else {
  splash.draw(0, walk);
  requestAnimationFrame(function frame(now) {
    if (gone) return;
    if (!last) { size(); setTimeout(SPLASH.ready, 6000); setTimeout(end, 9000); } // the window's real size; and never in the way for long, however slow the phone or the network
    const d = min(.05, (now - (last || now)) / 1000); last = now; walk += d; t = ready || t + d < HOLD ? t + d : max(t, HOLD);
    if (t >= LOAD && !open) { open = true; plain(); el.style.backgroundColor = root.style.backgroundColor = ''; edges(YEL, page()); } // see-through for the wave: yellow is left at the top only
    if (t > LOAD + WAVE) return end();
    splash.draw(t, walk); requestAnimationFrame(frame);
  });
}
})();
