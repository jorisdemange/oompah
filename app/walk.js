/* The three on the home page, walking on the notes of the tune (tune.js). Every footstep is chosen beforehand: where it lands, on
   which note. While a foot is down it belongs to its note, so it moves exactly as fast as the music. All three land on every beat;
   the small ones add a light step in between. home.js draws it. `jump`: how high they bounce, 0 to 2 (Joris: .85, at 170). */
window.WALK=(()=>{
const{INK,MOUTH,mix,cl,n,smooth,limb,shoe,dot}=SPLASH.parts,{sin,cos,abs,max,min,PI,floor}=Math;
const SH=1.35,HALF=47*SH*.62,SOLE=[-21*SH,-18*SH],TOE=[27*SH,0],HEEL=[-29*SH,0]; // shoe, in the drawing's units, from the middle of the sole
const OFF=38,ON=-16;
// x: place in the group; s: size; cad: steps per beat (short legs: twice as many); ph: when the first lands
const CAST=[{id:2,x:-272,s:.44,cad:2,ph:0,duty:.54,bounce:24,low:20,lift:62},{id:1,x:-140,s:.44,cad:2,ph:0,duty:.54,bounce:24,low:20,lift:62},{id:0,x:92,s:.98,cad:1,ph:0,duty:.54,bounce:32,low:24,lift:58}];
const STRIDE=176; // the big one's step, in units: one beat of the song is this wide
/* the path: for each step the note that keeps the step even and the climb small (best whole route, not best next step) */
function route(w,notes,END,U,row,{over:OV=.1,climb:CL=3.2,flat:FL=0,same:SV=0}={}){const P=STRIDE*U,D=w.duty*2/w.cad,foot=HALF*2*w.s*U/P,N=3*END*w.cad,L=1/w.cad,lay=[];
  const all=[];for(let r=-1;r<4;r++)for(const o of notes)all.push({a:o.a+r*END,b:o.b+r*END,m:o.m,v:o.v,i:o.i});all.sort((p,q)=>p.a-q.a);
  let lo=0;for(let k=0;k<N;k++){const at=(k+w.ph)/w.cad+w.x/STRIDE+D/2;while(lo<all.length&&all[lo].a<at-12)lo++;let c=[];
    for(let r=.6*L;!c.length&&r<12;r*=1.6)for(let j=lo;j<all.length&&all[j].a<at+r;j++){const o=all[j];if(o.b<at-r)continue;const mg=min(foot/2,(o.b-o.a)/2),x=max(o.a+mg,min(o.b-mg,at));if(abs(x-at)>r)continue;
      let over=0;for(let q=lo;q<all.length&&all[q].a<x+foot/2;q++){const z=all[q];if(z.b>x-foot/2&&z.m>o.m)over+=1}
      const dev=(x-at)/L,hang=max(0,foot-(o.b-o.a))/foot;c.push({x,dev:x-at,m:o.m,i:o.i,vo:o.v,st:2.2*dev*dev+.35*hang+OV*min(over,3)})}
    lay.push(c)}
  let prev=lay[0].map(c=>c.st);const back=[null];
  for(let k=1;k<N;k++){const A=lay[k-1],B=lay[k],now=[],bk=[];for(const c of B){let best=1e9,bi=0;A.forEach((p,i)=>{const gap=(c.x-p.x)/L,dh=(c.m-p.m)*row/(U*w.s*100),v=prev[i]+CL*dh*dh+(c.vo===p.vo&&c.i!==p.i?SV:0)+(c.m===p.m?FL*(c.i===p.i?1:1.5):0)+1.6*(gap-1)**2+(gap<.35?40:0);if(v<best){best=v;bi=i}});now.push(best+c.st);bk.push(bi)}prev=now;back.push(bk)}
  let i=prev.indexOf(min(...prev));const out=[];for(let k=N-1;k>=0;k--){out[k]=lay[k][i];if(k)i=back[k][i]}
  return out}
const on=(w,k)=>w.cad===1||!(k%2); // does this step land on the beat?
const turn=([x,y],r)=>{const a=r*PI/180;return[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]};
const rest=(r,pv)=>{const v=turn([SOLE[0]-pv[0],SOLE[1]-pv[1]],r);return[pv[0]+v[0],pv[1]+v[1]]}; // the shoe turned around its toe or heel, that point staying where it is
function make(song,size){const{U,row,X,base,jump:J=0}=size,P=STRIDE*U,END=song.end,top=m=>base-(m-song.low)*row,walk=CAST.map(w=>({...w,duty:w.duty-.11*min(J,1.5)})).map(w=>({...w,r:route(w,song.notes,END,U,row,size.taste)}));
  function frame(t){t=(t%END)+END;const press=new Map(),info=[];let h='',sum=0;
    const push=(w,age,D)=>5*w.s*(U/.42)*smooth(cl(age/.09))*smooth(cl((D-age)/.12));
    for(const w of walk){const k0=floor(t*w.cad-w.ph),D=w.duty*2/w.cad;for(const k of[k0-1,k0]){const age=t-(k+w.ph)/w.cad,i=w.r[k].i;if(age<D)press.set(i,max(press.get(i)||0,push(w,age,D)*(on(w,k)?1.25:.45)))}}
    for(const w of walk){const u=w.s*U,q=t*w.cad-w.ph,k0=floor(q),f=q-k0,D=w.duty*2/w.cad,C=2/w.cad,R=k=>w.r[k];
      // the body goes half-way before a foot lands; for a big gap it leaps, and is nearly there when the foot is
      const far=(i,j)=>smooth(cl((Math.hypot(top(R(j).m)-top(R(i).m),(R(j).dev-R(i).dev)*P)/u-50)/90)),wa=mix(.5,.93,far(k0-1,k0)),wb=mix(.5,.93,far(k0,k0+1)),leap=far(k0,k0+1);
      const ga=mix(top(R(k0-1).m),top(R(k0).m),wa),gm=top(R(k0).m),gb=mix(gm,top(R(k0+1).m),wb),gy=(f<.5?mix(ga,gm,smooth(f*2)):mix(gm,gb,smooth(f*2-1)))-(f>.5?leap*34*u*sin(PI*(f*2-1)):0);
      const da=mix(R(k0-1).dev,R(k0).dev,wa),dm=R(k0).dev,db=mix(dm,R(k0+1).dev,wb),ox=X+w.x*U+(f<.5?mix(da,dm,smooth(f*2)):mix(dm,db,smooth(f*2-1)))*P*.85;
      const slope=cl((top(R(k0+1).m)-gm)/(u*160)*.5+.5)*2-1,up=sin(PI*f**(1+.45*min(J,1.6))),hit=(1-up)**3*(on(w,f<.5?k0:k0+1)?1.25:.3)*(1+.45*J),tilt=5+6*sin(PI*q),a=tilt*PI/180*.8,y=w.low-w.bounce*(1+1.05*J)*(w.cad===1?1:on(w,k0)?.55:1.45)*up-250;let legs='';
      for(const k of[k0-1,k0]){const tk=(k+w.ph)/w.cad,age=t-tk,s=R(k),side=k&1,px=c=>X+(c.x-t)*P;let r,o,fx,fy,down=age<D;
        if(down){const v=age/D;r=v<.12?mix(ON,0,v/.12):v>.62?OFF*smooth((v-.62)/.38):0;o=rest(r,r>0?TOE:HEEL);const e=press.get(s.i);fx=px(s);fy=top(s.m)+e}
        else{const nx=R(k+2),v=(age-D)/(C-D),e=smooth(v),A=rest(OFF,TOE),B=rest(ON,HEEL),ya=top(s.m),yb=top(nx.m),climb=yb<ya;r=mix(OFF,ON,e)+26*sin(PI*v**.75);o=[mix(A[0],B[0],e),mix(A[1],B[1],e)];
          fx=X+(mix(s.x,nx.x,e)-t)*P;fy=mix(ya,yb,climb?1-(1-v)**2.6:v**2.2)-w.lift*(1+.3*J)*(w.cad===1?1:on(w,k)?1.3:.5)*u*sin(PI*v)}
        let ex=(fx-ox)/u+o[0],ey=(fy-gy)/u+o[1];const an=turn([4,-18],r),hx=side?34:-34;
        // too far for the leg: the foot leaves its note (a jump) or waits for the body before landing
        const hX=hx*cos(a)-90*sin(a),hY=y+90*cos(a)+hx*sin(a),lx=ex+an[0]-hX,ly=ey+an[1]-hY,far_=Math.hypot(lx,ly),MAX=w.cad===1?172:172+70*cl(abs(lx)/150-.35);let pulled=false;if(far_>MAX){const z=1-(MAX+(1-Math.exp(-(far_-MAX)/60))*12)/far_;ex-=lx*z;ey-=ly*z;pulled=far_*u*z>1.5;}
        legs+=limb([hx*cos(a)-90*sin(a),y+90*cos(a)+hx*sin(a)-0],[ex+an[0],ey+an[1]],126,-1,40)+shoe(ex,ey,r,SH);
        info.push({id:w.id,k,down:down&&!pulled,early:down&&pulled,age,D,flat:down&&r===0,x:fx,y:fy,top:top(s.m)+(down?press.get(s.i):0),note:s.i,leg:Math.hypot(ex+an[0]-hX,ey+an[1]-hY)})}
      // the body is measured from the ground: 250 in the old drawing
      const lag=(9+7*J)*(1-abs(sin(PI*(q-.1))))**2-3,look=[11,2+9*slope];const eye=(x,yy,r)=>dot(x,yy,r)+dot(x,yy,r*.72,'#fff')+dot(x+r*look[0]/40,yy+r*look[1]/40,r*.34),sq=hit*.09-.03*up;
      const body=`<g transform="translate(0 ${n(y)}) rotate(${n(tilt)}) scale(${(1+sq).toFixed(3)} ${(1-sq).toFixed(3)})">${eye(-43,-126+lag,48)}${eye(53,-131+lag*1.25,51)}${dot(0,0,118)}<path transform="translate(0 ${n(lag*.6)})" d="${MOUTH}" fill="#fff"/></g>`;
      h+=`<g transform="translate(${n(ox)} ${n(gy)}) scale(${u.toFixed(4)})">${legs}<g transform="translate(0 0)">${body}</g></g>`;sum=gy}
    return{h:h.replaceAll(INK,'currentColor'),press,info,gy:sum}}
  return{frame,P,top}}
return{make}})();
