const surface=(w,h=w)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function glow(ctx,x,y,r,stops){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);for(let [p,c] of stops)g.addColorStop(p,c);
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function disk(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
}
function pixels(img){
 let w=img.width,h=img.height,c=surface(w,h).getContext('2d',{willReadFrequently:true});
 c.drawImage(img,0,0);return {w,h,d:c.getImageData(0,0,w,h).data}
}
function lights(){
 const img=surface(2048,1024),c=img.getContext('2d'),rnd=rng(175);
 let cities='-74,41 -75,40 -71,42 -79,44 -87,42 -84,34 -118,34 -122,38 -123,48 -104,20 -99,19 -95,30 -90,30 -47,-24 -43,-22 -58,-35 -70,-33 -78,-12 -75,6 -3,40 2,41 -8,39 0,51 -2,53 2,49 4,51 8,50 12,52 10,46 9,45 14,42 16,48 19,50 25,60 18,59 30,60 37,56 31,50 29,41 23,38 31,30 30,28 32,25 35,33 44,33 51,36 46,25 55,25 3,36 10,36 -7,33 3,6 8,5 18,-34 28,-26 73,19 67,25 74,31 77,28 79,27 83,26 88,23 77,13 80,13 78,17 90,24 100,14 106,11 104,1 107,-6 113,-7 114,23 121,25 121,31 119,32 120,30 117,36 116,40 113,35 114,30 104,31 106,30 118,25 126,37 130,34 135,35 139,36 121,15 151,-34 145,-38'.split(' ');
 for(let city of cities){
  let [lon,lat]=city.split(',').map(Number);
  for(let k=0;k<170;k++){
   let t=rnd()*TAU,r=pow(rnd(),2)*18;
   disk(c,(lon+180)*2048/360+r*cos(t),(90-lat)*1024/180+r*sin(t)*.76,rnd()*.82+.18,'rgba(255,255,255,'+(.36+.64*rnd())+')')
  }
 }
 return pixels(img)
}
function sky(w,h,tex){
 let el=surface(w,h),c=el.getContext('2d'),rnd=rng(325143);
 c.drawImage(tex,0,0,w,h);
 let colors=['#e3ebff','#d3dfff','#94b6ff','#fff7de','#f4f7ff'];
 c.globalCompositeOperation='lighter';
 for(let j=0;j<w*h/184;j++){
   let x=rnd()*w,y=rnd()*h,t=rnd(),r=.34+pow(t,7)*.74,col=colors[floor(rnd()*5)];
   c.globalAlpha=.32+rnd()*.66;
   if(t>.983){
    let l=3+pow(rnd(),3)*8;
    glow(c,x,y,l,[[0,col+'d3'],[.19,col+'42'],[.55,'#85aeff12'],[1,'#578dff00']]);
    if(l>8){c.fillStyle=col+'5c';c.fillRect(x-l*.67,y-.3,1.34*l,.6);c.fillRect(x-.3,y-l*.67,.6,1.34*l)}
   }
   disk(c,x,y,r,col)
 }
 c.globalAlpha=1;
 return el
}
function makeCorona(){
 let n=1140,el=surface(n),c=el.getContext('2d'),rnd=rng(314159),r=n*.354;
 c.translate(n/2,n/2);c.globalCompositeOperation='lighter';
 const a=Float32Array.from({length:2000},rnd);
 function waves(t,k){let q=mod(t/TAU,1)*k,f=q-floor(q);f=f*f*(3-2*f);return a[k+floor(q)]*(1-f)+a[k+((floor(q)+1)%k)]*f}
 for(let i=0;i<25000;i++){
  let t=rnd()*TAU,length=r*(.025+pow(waves(t,18),3)*.116+.054*waves(t,70)+.05*waves(t,215))*(.23+pow(rnd(),3)*.94);
  let b=.12*(waves(t,37)-.5),alpha=.024+rnd()*.105;
  c.strokeStyle='rgba(255,'+round(50+rnd()*60)+',9,'+alpha+')';c.lineWidth=rnd()*2.1+.3;c.beginPath();
  c.moveTo(cos(t)*r*.99,sin(t)*r*.99);
  c.quadraticCurveTo(cos(t+b/2)*(r+length*.7),sin(t+b/2)*(r+length*.7),cos(t+b)*(r+length),sin(t+b)*(r+length));c.stroke()
 }
 for(let j=0;j<58;j++){
  let t=rnd()*TAU,l=.016+pow(rnd(),3)*.15,t2=t+l*(.62+rnd()),h=r*(l+.015)*1.3;
  for(let i=0;i<105;i++){
   let k=rnd()*.027,a1=t+k,a2=t2+.013*rnd(),b1=a1-.01*rnd(),b2=a2+.034*rnd();
   let rr=r+h*(.55+.56*rnd());
   c.strokeStyle='rgba(255,74,5,'+rnd()*.125+')';c.lineWidth=.38+rnd()*.66;c.beginPath();
   c.moveTo(r*cos(a1),r*sin(a1));c.bezierCurveTo(rr*cos(b1),rr*sin(b1),rr*cos(b2),rr*sin(b2),r*cos(a2),r*sin(a2));c.stroke()
  }
 }
 return el
}
function raster(id,size,s,cam,tex,cloud,canvas,buf){
 let n=size,c=canvas.getContext('2d'),image=buf||c.createImageData(n,n),data=image.data;
 let [A,B,C]=basis(id,s,cam),L=cam.screen(mul(s.S,-1)),X=tex[id],T=X.d,W=X.w,H=X.h,cloudMap=tex.cloud.d,night=tex.night.d;
 let offset=s.d*.093,drift=floor(mod(offset,1)*2048),k=2/n;
 let eclipse=1;
 if(id===2&&dot(s.U,s.S)>0){
  let sep=hypot(...cross(s.S,s.U))*s.md;
  eclipse=clamp((sep-3100)/3500);
 }
 let mdir=cam.screen(s.U),canShade=id===1&&dot(s.U,s.S)<-.9996;
 for(let j=0;j<n;j++){
  let y=(j+.5)*k-1,yy=1-y*y;
  let da=A[1]*y,db=B[1]*y,dc=C[1]*y,dy=y*L[1];
  for(let i=0;i<n;i++){
   let x=(i+.5)*k-1,zz=yy-x*x,q=(j*n+i)*4;if(zz<=0){data[q+3]=0;continue}
   let z=sqrt(zz),g=da+x*A[0]+z*A[2],h=db+x*B[0]+z*B[2],b=dc+x*C[0]+z*C[2];
   let u=atan2(h,g)/TAU+.5,v=.5-asin(clamp(b,-1,1))/PI;
   let p=((floor(v*(H-.001))*W)+floor(u*(W-.001)))*4;
   let mu=x*L[0]+dy+z*L[2],r1,r2,r3;
   if(id===0){
    let f=T[p]/255,limb=1-z;
    let k1=clamp((abs(b)-.47)*2.2);
    let patch=4*(floor((h*.29+.49)*H)*W+floor((g*.15+.29)*W));
    f+=k1*(T[patch]/255-f);
    f+=.27*(T[(patch*2+2382*4)%T.length]/255-.57);
    let t=clamp(.036+f*.945+.116*z-.108*limb);
    let edge=limb*limb*limb*limb;
    r1=min(255,220+140*t+edge*165);r2=51+197*t+edge*126;r3=1+33*t+120*t*t*t*t+edge*119;
   }else if(id===1){
    let xx=u*W,yy=v*H,a=xx-floor(xx),d=yy-floor(yy),idx=floor(xx)%W,row=min(H-2,floor(yy))*W,
    l=(row+idx)*4,o=(row+(idx+1)%W)*4,ll=l+W*4,oo=o+W*4;
    let i1=(1-a)*(1-d),i2=a*(1-d),i3=(1-a)*d,i4=a*d;
    let R=T[l]*i1+T[o]*i2+T[ll]*i3+T[oo]*i4,G=T[l+1]*i1+T[o+1]*i2+T[ll+1]*i3+T[oo+1]*i4,Bb=T[l+2]*i1+T[o+2]*i2+T[ll+2]*i3+T[oo+2]*i4;
    let tp=min(1023,floor(v*1024))*2048,tx=floor(u*2048)&2047;
    let fog=cloud?cloudMap[(tp+((tx+drift)&2047))*4]/255:0;
    if(cloud)fog=clamp(fog*1.18+.50*cloudMap[((1023-(tp>>11))*2048+((tx*2+drift*2+108)&2047))*4]/255);
    let light=sqrt(clamp((mu+.075)/1.04)),day=clamp((mu+.13)*4.3);
    let rim=1-z,scatter=rim*rim*.72+rim*.24,edge=pow(rim,5);
    let water=clamp((Bb-R+8)/22)*clamp((100-G)/60);
    let glint=water*max(0,1-((x-L[0]*.6)**2+(y-L[1]*.6)**2)*6);
    let reflection=glint*glint*glint*glint*64;
    let detail=(cloudMap[(tp+((tx+550)&2047))*4]/255-.28)*16*(1-water);
    let intensity=.037+.97*light+.113*day;
    if(canShade){
      let dx=mdir[0]*s.md-6371*x,dy0=mdir[1]*s.md-6371*y,dz=mdir[2]*s.md-6371*z;
      let along=dx*L[0]+dy0*L[1]+dz*L[2],dist=sqrt(max(0,dx*dx+dy0*dy0+dz*dz-along*along));
      intensity*=.06+.94*clamp(dist/3500)
    }
    let ambient=clamp(.31+.69*day+.19*mu);
    let air=ambient*(scatter*.80+edge*.8);
    let nv=night[(tp+tx)*4+3]/255*(1-day)*(1-water)*(1-fog*.7);
    let shale=1-fog*.88,skyLight=273*fog;
    r1=((R*1.12+detail+water*9+reflection)*shale+skyLight)*intensity+air*102+edge*ambient*132+nv*255+3;
    r2=((G*1.30+detail+water*52+reflection)*shale+skyLight)*intensity+air*166+nv*169+7;
    r3=((Bb*1.11+detail+water*104+reflection+13)*shale+skyLight)*intensity+air*236+nv*78+16;
   }else{
    let norm=sqrt(max(.00001,1-b*b)),east=(-h*dot(A,L)+g*dot(B,L))/norm,north=(dot(C,L)-mu*b)/norm;
    let val=T[p],shade=clamp(mu+(T[p+1]-128)*east/195-(T[p+2]-128)*north/195);
    let m=val*(.084+1.21*sqrt(shade)*clamp((mu+.15)*4))*(1.06-.13*z);
    r1=m*(.56+.52*eclipse)+3;r2=m*(.15+.9*eclipse)+5;r3=m*(.085+.93*eclipse)+9
   }
   data[q]=r1;data[q+1]=r2;data[q+2]=r3;data[q+3]=min(255,zz*n*70)
  }
 }
 c.putImageData(image,0,0);return image
}
function halo(c,id,x,y,r,corona){
 if(id===0){
  c.save();c.globalCompositeOperation='lighter';
  glow(c,x,y,r*3.25,[[0,'#ff8b34fb'],[.29,'#ff75159a'],[.35,'#ff6e0c60'],[.44,'#f454092f'],[.56,'#ff640f16'],[.76,'#e5672009'],[1,'#f4350400']]);
  glow(c,x,y,r*1.45,[[0,'#ffcf44'],[.67,'#ffaf20'],[.70,'#ff921cf1'],[.72,'#ff760c8c'],[.765,'#ff621045'],[.85,'#ff470513'],[1,'#e04c0d00']]);
  let d=r/.354;c.drawImage(corona,x-d/2,y-d/2,d,d);c.restore()
 }else if(id===1){
  glow(c,x,y,r*1.52,[[0,'#529fff'],[.648,'#3299ffdc'],[.665,'#409fffad'],[.68,'#2d90ff6b'],[.72,'#1d75e537'],[.79,'#266bd11b'],[1,'#0e6bff00']])
 }
}
function drawPaths(c,s,sys,project,zoom,vis){
 if(!vis)return;
 c.save();c.lineWidth=1;
 for(let id=1;id<=2;id++){
  let radius=id===1?sys.d:sys.m;
  if(radius*zoom<3)continue;
  let steps=max(384,min(6800,round(sqrt(radius*zoom)*6)));
  c.beginPath();
  for(let a=0;a<=steps;a++){
   let [x,y]=project(orbitPoint(s,sys,id,TAU*a/steps));
   if(a)c.lineTo(x,y);else c.moveTo(x,y)
  }
  c.strokeStyle=id===1?'rgba(102,180,243,.50)':'rgba(195,212,236,.52)';c.stroke()
 }
 c.restore()
}
function engine(canvas,imgs){
 const c=canvas.getContext('2d',{alpha:false}),tex=[pixels(imgs.sun),pixels(imgs.earth),pixels(imgs.luna)];
 tex.cloud=pixels(imgs.cloud);tex.night=lights();
 let corona=makeCorona(),sprites=[{},{},{}],bg,sw=0,sh=0;
 function render(w,h,ratio,s,view,settings,quality=1){
  let {cam,zoom,center,ox,oy}=view,sys=system(s,settings.real);
  let project=p=>{let [x,y,z]=cam.screen(add(p,mul(center,-1)));return [x*zoom+ox,y*zoom+oy,z]};
  let bodies=sys.p.map((p,id)=>{let [x,y,z]=project(p);return {id,x,y,z,r:sys.r[id]*zoom}});
  let rw=round(w*ratio),rh=round(h*ratio);
  if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh}
  c.setTransform(ratio,0,0,ratio,0,0);
  if(sw!==w||sh!==h){sw=w;sh=h;let k=min(1.45,ratio,2720/w);bg=sky(round(w*k*1.24),round(h*k*1.24),imgs.dust)}
  c.drawImage(bg,-w*.12+w*.11*sin(view.az-1.4),-h*.12+h*.11*sin(view.el-.5),w*1.24,h*1.24);
  drawPaths(c,s,sys,project,zoom,settings.orbits);
  for(let body of [...bodies].sort((a,b)=>a.z-b.z)){
   let {x,y,r,id}=body;
   if(x+r*3.3<0||x-r*3.3>w||y+r*3.3<0||y-r*3.3>h)continue;
   if(r<.55){if(r>.08)disk(c,x,y,r,['#ffbf66','#72c6ff','#dee0e5'][id]);continue}
   halo(c,id,x,y,r,corona);
   if(x+r<0||x-r>w||y+r<0||y-r>h)continue;
   let size=clamp(Math.ceil(2*r*ratio*quality/8)*8,24,quality<1?448:1160),cache=sprites[id];
   let key=[size,round(view.az*size),round(view.el*size),round(view.roll*size),id===1?round(s.d*size*4):round(s.d*size*.12),settings.clouds].join('/');
   if(key!==cache.key){
    if(size!==cache.size){cache.el=surface(size);cache.buf=null;cache.size=size}
    cache.buf=raster(id,size,s,cam,tex,settings.clouds,cache.el,cache.buf);cache.key=key;
   }
   c.drawImage(cache.el,x-r,y-r,2*r,2*r)
  }
  return bodies
 }
 return {render}
}
