'use strict';
const {sin,cos,tan,acos,asin,atan2,PI,hypot,sqrt,abs,min,max,exp,pow,floor,round}=Math;
const DEG=PI/180,TAU=2*PI,DAY=86400000,AU=149597870.7,MER=384400;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mod=(n,m)=>((n%m)+m)%m;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/hypot(...a));
const latlon=(l,b=0)=>[cos(b)*cos(l),cos(b)*sin(l),sin(b)];
function solve(e,m){
 let E=m+e*sin(m)*(1+e*cos(m));
 for(let n=0;n<4;n++) E-=(E-e*sin(E)-m)/(1-e*cos(E));
 return [atan2(sqrt(1-e*e)*sin(E),cos(E)-e),1-e*cos(E)];
}
// Ecliptic of date, +Z north. Low-precision geocentric solar and lunar elements,
// including principal lunar perturbations, following Paul Schlyter.
function stateAt(ms){
 let d=(ms-Date.UTC(1999,11,31))/DAY,ws=(282.9404+4.70935e-5*d)*DEG,es=.016709-1.151e-9*d,msun=mod((356.0470+.9856002585*d)*DEG,TAU);
 let [vs,rs]=solve(es,msun),L=mod(vs+ws+PI,TAU),S=latlon(L);
 let N=(125.1228-.0529538083*d)*DEG,i=5.1454*DEG,w=(318.0634+.1643573223*d)*DEG,M=mod((115.3654+13.0649929509*d)*DEG,TAU),em=.0549;
 let [v,r]=solve(em,M),u=v+w,D=M+w+N-msun-ws,F=M+w;
 let dl=-1.274*sin(M-2*D)+.658*sin(2*D)-.186*sin(msun)-.059*sin(2*M-2*D)-.057*sin(M-2*D+msun)+.053*sin(M+2*D)+.046*sin(2*D-msun)+.041*sin(M-msun)-.035*sin(D)-.031*sin(M+msun)-.015*sin(2*F-2*D)+.011*sin(M-4*D);
 let db=-.173*sin(F-2*D)-.055*sin(M-F-2*D)-.046*sin(M+F-2*D)+.033*sin(F+2*D)+.017*sin(2*M+F);
 let lon=N+atan2(sin(u)*cos(i),cos(u))+dl*DEG,lat=asin(sin(u)*sin(i))+db*DEG;
 let md=(60.2666*r-.58*cos(M-2*D)-.46*cos(2*D))*6378.137,ed=rs*AU,U=latlon(lon,lat);
 let age=mod(lon-L-PI,TAU),illum=(1+dot(U,unit(add(mul(S,ed),mul(U,md)))))/2;
 let phase=['新月','娥眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'][round(age*4/PI)%8];
 let ob=(23.4393-3.563e-7*d)*DEG,gst=mod((280.46061837+360.98564736629*(d-1.5))*DEG,TAU);
 let earthPole=[0,sin(ob),cos(ob)],moonPole=[sin(i)*sin(N),-sin(i)*cos(N),cos(i)];
 return {d,S,U,ed,md,L,lon,lat,age,illum,phase,es,ws,N,i,w,em,earthPole,moonPole,gst};
}
function camera(az,el,roll){
 let x=latlon(az),eye=latlon(az-PI/2,el),y=cross(eye,x);
 let R=add(mul(x,cos(roll)),mul(y,-sin(roll))),T=add(mul(y,cos(roll)),mul(x,sin(roll)));
 return {R,T,eye,screen:p=>[dot(p,R),-dot(p,T),dot(p,eye)]};
}
function system(s,real){
 const d=real?AU:1,m=real?MER:.49;
 const E=mul(s.S,d*s.ed/AU),M=add(E,mul(s.U,m*s.md/MER));
 return {r:real?[695700,6371,1737.4]:[.282,.162,.051],p:[[0,0,0],E,M],d,m}
}
function orbitPoint(s,sys,id,a){
 if(id===1)return mul(latlon(a),sys.d*(1-s.es*s.es)/(1+s.es*cos(a-s.ws-PI)));
 // Instantaneous ellipse in the inclined lunar plane, adjusted through the current position.
 let t0=atan2(sin(s.lon-s.N)/cos(s.i),cos(s.lon-s.N)),t=t0+a;
 let b=asin(sin(t)*sin(s.i))+(s.lat-asin(sin(t0)*sin(s.i)))*cos(a);
 let l=s.N+atan2(sin(t)*cos(s.i),cos(t)),r=(s.md/MER)*(1+s.em*cos(t0-s.w))/(1+s.em*cos(t-s.w));
 return add(sys.p[1],mul(latlon(l,b),sys.m*r))
}
function basis(id,s,cam){
 let pole=id===1?s.earthPole:id===2?s.moonPole:[0,0,1],angle=id===0?s.d*TAU/25.38:s.gst;
 let front=id===2?unit(mul(add(s.U,mul(pole,-dot(pole,s.U))),-1)):add(mul([1,0,0],cos(angle)),mul(cross(pole,[1,0,0]),sin(angle)));
 let side=cross(pole,front);
 return [cam.screen(front),cam.screen(side),cam.screen(pole)]
}
function initialCamera(s,mobile=false){
 return {az:s.L-19*DEG,el:25*DEG,roll:(mobile?-71:-17)*DEG};
}
