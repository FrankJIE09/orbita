const $=id=>document.getElementById(id);
const paths={
 layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
 shrink:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 plus:'<path d="M5 12h14m-7-7v14"/>',minus:'<path d="M5 12h14"/>',
 center:'<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18m-13 4h1m3 0h1m3 0h.3M8 17h1m3 0h1"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 orbit:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9"/><circle cx="19" cy="6.5" r="2.45" fill="currentColor" stroke-width="0"/>',
 prev:'<path d="M5 5v14" stroke-width="2.1"/><path d="M18 5 8 12l10 7z" fill="currentColor" stroke-width="1.45"/>',
 next:'<path d="M19 5v14" stroke-width="2.1"/><path d="m6 5 10 7-10 7z" fill="currentColor" stroke-width="1.45"/>',
 pause:'<g fill="currentColor" stroke="none"><rect x="5" y="4" width="5" height="16" rx="1.4"/><rect x="14" y="4" width="5" height="16" rx="1.4"/></g>',
 play:'<path d="M7 4 20 12 7 20z" fill="currentColor" stroke-width="2.4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 drag:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3m3 3 3 3-3 3M6 9l-3 3 3 3m3 3 3 3 3-3"/>',
 wheel:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const initial=Date.UTC(2026,11,26,13,35),offset=8*3600000,lo=Date.UTC(1900,0,1)-offset,hi=Date.UTC(2100,0,1)-offset-1;
const canvas=$('universe'),opts={real:false,clouds:true,orbits:true,names:true,data:true},names=['太阳','地球','月球'];
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
let t=initial,playing=!reduced,rate=60,reverse=false,focus=-1,zoom=1,zoomEnd=1,panX=0,panY=0,az,el,roll;
let world,boxes=[],vNow,w=0,h=0,ratio=1,vertical=false,dirty=true,drag=null,scrubbing=false,notice,tween=null,prevDraw=0,busy=false;
const pad=n=>String(n).padStart(2,'0'),timeString=d=>pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds());
const iso=ms=>new Date(ms+offset).toISOString().slice(0,16),fromISO=x=>Date.parse(x+'+08:00');
const speeds=[[1,'实时'],[60,'1 分钟/秒'],[600,'10 分钟/秒'],[3600,'1 小时/秒'],[21600,'6 小时/秒'],[86400,'1 天/秒'],[604800,'7 天/秒'],[2592000,'30 天/秒']];
const views=Array.from(document.querySelectorAll('[data-focus]'));
function msg(str){
 $('message').hidden=false;$('message').textContent=str;clearTimeout(notice);notice=setTimeout(()=>$('message').hidden=true,3700)
}
function setPlay(on){
 playing=on;let b=$('play'),title=on?'暂停':'播放';b.innerHTML=icon(on?'pause':'play');b.setAttribute('aria-label',title);b.title=title+' (空格)';dirty=true
}
function updateRate(){
 $('rateText').textContent=(reverse?'− ':'')+speeds.find(p=>p[0]===rate)[1];
 Array.from($('rateOptions').children).forEach((b,i)=>b.setAttribute('aria-pressed',rate===speeds[i][0]));
 $('reverse').checked=reverse;dirty=true
}
function setTime(ms){
 if(!Number.isFinite(ms))return;
 t=clamp(ms,lo,hi);if(t!==ms){setPlay(false);msg('模拟范围为 1900 年至 2099 年')}
 dirty=true
}
function dateStep(n){setTime(t+n*DAY)}
function hidePop(){
 for(let [b,id] of [['layers','settings'],['dateToggle','dateBox'],['rate','rates']]){
  $(b).setAttribute('aria-expanded','false');$(id).hidden=true
 }
}
function togglePopup(b,id){
 let open=$(id).hidden;hidePop();if(open){if(id==='dateBox')$('inputDate').value=iso(t);
 $(id).hidden=false;$(b).setAttribute('aria-expanded','true')}
}
for(let [b,id] of [['layers','settings'],['dateToggle','dateBox'],['rate','rates']])$(b).onclick=()=>togglePopup(b,id);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.wrap'))hidePop()});
document.addEventListener('focusin',e=>{if(!e.target.closest('.wrap'))hidePop()});
for(let [v,txt] of speeds){
 let b=document.createElement('button');b.textContent=txt;b.onclick=()=>{rate=v;updateRate();hidePop();setPlay(true)};$('rateOptions').appendChild(b)
}
$('reverse').onchange=()=>{reverse=$('reverse').checked;updateRate()};
$('play').onclick=()=>setPlay(!playing);
$('now').onclick=()=>{setTime(Date.now());rate=1;reverse=false;updateRate();setPlay(true);msg('已同步北京时间')};
$('dateBox').onsubmit=e=>{e.preventDefault();setTime(fromISO($('inputDate').value));hidePop();setPlay(false)};
$('opening').onclick=()=>{setTime(initial);rate=60;reverse=false;updateRate();setPlay(!reduced);resetScene();hidePop()};
$('prev').onclick=()=>dateStep(-1);$('next').onclick=()=>dateStep(1);
for(let name of ['orbits','clouds','names','data'])$(name).onchange=()=>{opts[name]=$(name).checked;$('readouts').hidden=!opts.data;dirty=true};
$('info').onclick=()=>{hidePop();$('about').showModal()};
$('close').onclick=()=>$('about').close();
$('about').onclick=e=>{if(e.target===$('about')){let r=$('about').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('about').close()}};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{msg('当前窗口无法全屏，可在浏览器中单独打开网页')}};
document.addEventListener('fullscreenchange',()=>{let on=!!document.fullscreenElement,b=$('full');b.innerHTML=icon(on?'shrink':'expand');b.title=on?'退出全屏':'全屏';b.setAttribute('aria-label',b.title);resize()});
function moveFocus(id,animate=true){
 if(id===3&&!opts.real)id=-1;
 let old=focus;
 focus=id;panX=panY=0;zoomEnd=zoom=1;
 views.forEach(b=>{b.hidden=+b.dataset.focus===3&&!opts.real;b.setAttribute('aria-pressed',+b.dataset.focus===id)});
 tween=animate&&vNow&&!reduced&&old!==id?{start:performance.now(),old,z:vNow.zoom,center:vNow.center,ox:vNow.ox,oy:vNow.oy}:null;
 dirty=true
}
views.forEach(b=>b.onclick=()=>{if(+b.dataset.focus===-1)resetScene();else moveFocus(+b.dataset.focus)});
function faceDefault(){({az,el,roll}=initialCamera(stateAt(t),vertical))}
function resetScene(){faceDefault();moveFocus(-1,false)}
function setReal(val){
 if(val===opts.real)return;
 opts.real=val;$('true').setAttribute('aria-pressed',val);$('demo').setAttribute('aria-pressed',!val);
 if(focus===-1||focus===3)resetScene();else moveFocus(focus,false);
 msg(val?'真实比例下，选择「地月」可同时查看地球与月球':'已放大天体和月球轨道，便于观察')
}
$('demo').onclick=()=>setReal(false);$('true').onclick=()=>setReal(true);
$('home').onclick=resetScene;
function resize(){
 let old=vertical;w=canvas.clientWidth;h=canvas.clientHeight;ratio=clamp(window.devicePixelRatio||1,1,1.8);
 vertical=w<h*.9;dirty=true;tween=null;
 if(old!==vertical||az==null){faceDefault();panX=panY=0}
}
window.addEventListener('resize',resize);
function makeView(s,now){
 let cam=camera(az,el,roll),sys=system(s,opts.real),area=$('console').getBoundingClientRect().top;
 let ox=w*.5,oy=h<500?area*.533:area*.536;
 let height=area-(h<500?50:96),target=focus;
 let basisWidth=vertical?min(height*.528,w*.766):min(w*.451,height*1.06);
 let scale=basisWidth/(opts.real?AU:1),center=mul(sys.p[1],opts.real?.51:.667);
 if(opts.real&&target===-1)scale*=1.47;
 if(target===3){center=add(mul(sys.p[1],.5),mul(sys.p[2],.5));scale=min(w*.68,height*.9)/MER}
 if(target>=0&&target<3){
  center=sys.p[target];scale=min(w*.298,height*.377)/sys.r[target];oy=area*.535;
 }
 let dx=panX,dy=panY;
 if(target<0){
  let points=sys.p.map((p,i)=>{let [x,y]=cam.screen(add(p,mul(center,-1))),r=sys.r[i];return {x,y,r}});
  let mx=max(...points.map(p=>abs(p.x)+p.r)),my=max(...points.map(p=>abs(p.y)+p.r));
  let safe=min((w*.5-14)/mx,(min(oy-(h<500?46:72),area-oy-(h<500?5:48)))/my);
  scale=min(scale,max(safe,1e-10));
 }
 scale*=zoom;
 if(tween){
  let f=clamp((now-tween.start)/(opts.real?720:560));f=f*f*(3-2*f);
  let mix=exp(Math.log(tween.z)*(1-f)+Math.log(scale)*f);
  const travel=hypot(...add(center,mul(tween.center,-1)));
  const farJump=opts.real&&tween.old>=0&&target>=0&&travel*min(tween.z,scale)>w*1.5;
  if(farJump){
   let bridge=min(w,height)*.73/travel;
   mix=f<.5?exp(Math.log(tween.z)*(1-f*2)+Math.log(bridge)*f*2):exp(Math.log(bridge)*(2-f*2)+Math.log(scale)*(f*2-1));
  }
  let amt=clamp(1-(1-f)*min(1,tween.z/mix));
  if(scale<tween.z)amt=f*min(1,scale/mix);
  if(farJump)amt=f<.5?f*min(1,min(w,height)*.73/(mix*travel)):1-(1-f)*min(1,min(w,height)*.73/(mix*travel));
  center=add(mul(tween.center,1-amt),mul(center,amt));scale=mix;ox+=(tween.ox-ox)*(1-f);oy+=(tween.oy-oy)*(1-f);
  if(f===1)tween=null
 }
 return {az,el,roll,cam,zoom:scale,center,ox:ox+dx,oy:oy+dy}
}
const tags=names.map((name,i)=>{
 let b=document.createElement('button');b.className='tag';b.textContent=name;b.hidden=true;b.title='聚焦'+name;b.onclick=()=>moveFocus(i);
 let marker=document.createElementNS('http://www.w3.org/2000/svg','svg');marker.setAttribute('aria-hidden','true');b.appendChild(marker);$('labels').appendChild(b);return b
});
function labelBodies(){
 let used=[],bottom=$('console').getBoundingClientRect().top-28;
 boxes.forEach(({id,x,y,z,r})=>{
 let b=tags[id],isDot=r<4;
 if(!opts.names||x<-3||x>w+3||y<5||y>bottom||(!isDot&&boxes.some(a=>a.z>z&&hypot(x-a.x,y-a.y)+r<a.r))){b.hidden=true;return}
 let sign=1,up=-1;
 if(id===1&&opts.real&&focus===-1){sign=-1;up=1}
 if(vertical&&id===2){sign=-1;up=1}
 let dx=r*.695,dy=r*.719;
 if(x+sign*(dx+100)>w-8||x+sign*(dx+100)<8)sign=-sign;
 if(y+up*(dy+54)<69||y+up*(dy+54)>bottom)up=-up;
 let ax=x+sign*(dx+(isDot?0:4)),ay=y+up*(dy+(isDot?0:4));
 let len=(vertical?20:29)+(isDot?9:0),tx=clamp(ax+sign*(len+14)-(sign<0?54:0),5,w-56),ty=clamp(ay+up*len-16,66,bottom-34);
 if(used.some(p=>abs(tx-p.x)<57&&abs(ty-p.y)<34))ty+=ty+45<bottom?36:-36;
 if(r>min(h,w)*.56||!isDot&&hypot(tx+25-x,ty+16-y)<r*.94){b.hidden=true;return}
 used.push({x:tx,y:ty});b.hidden=false;b.style.transform='translate('+tx.toFixed(1)+'px,'+ty.toFixed(1)+'px)';
 let cx=ax-tx,cy=ay-ty,hx=sign>0?0:52,ink=['#ffce85','#8bd8ff','#ccd6e3'][id];
 let shape='<path d="M'+cx.toFixed(1)+' '+cy.toFixed(1)+' L'+(hx-sign*16)+' 16 H'+hx+'" stroke="'+ink+'" stroke-opacity=".75" stroke-width="1" fill="none"/><circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+(isDot?2.6:2.3)+'" fill="'+ink+'"/>';
 if(isDot)shape+='<circle cx="'+cx+'" cy="'+cy+'" r="6" fill="none" stroke="'+ink+'" stroke-opacity=".5"/>';
 if(b.dataset.shape!==shape){b.dataset.shape=shape;b.lastChild.innerHTML=shape}
 })
}
function phaseIcon(s){
 let g=$('phaseIcon').getContext('2d');g.clearRect(0,0,42,42);disk(g,21,21,19,'#293348');
 g.fillStyle='#d6deeb';g.beginPath();
 let dir=s.age>PI?-1:1;
 for(let j=-19;j<=19;j++){let len=sqrt(361-j*j);g.lineTo(21+dir*len,21+j)}
 for(let j=19;j>=-19;j--){let len=sqrt(361-j*j);g.lineTo(21+dir*len*(1-2*s.illum),21+j)}
 g.fill()
}
let lastStamp,lastPhase,number=new Intl.NumberFormat('zh-CN');
function clock(s){
 let d=new Date(t+offset),str=d.getUTCFullYear()+'.'+pad(d.getUTCMonth()+1)+'.'+pad(d.getUTCDate())+'<span>'+timeString(d)+'</span>';
 if(lastStamp!==str){
  $('stamp').innerHTML=str;lastStamp=str;
  $('scrub').setAttribute('aria-valuenow',d.getUTCFullYear()+d.getUTCMonth()/12);
  $('scrub').setAttribute('aria-valuetext',iso(t).replace('T',' ')+' 北京时间');
  $('distSun').innerHTML=(s.ed/1e8).toFixed(3)+' <small>亿 km</small>';
  $('distMoon').innerHTML=number.format(round(s.md))+' <small>km</small>';
  let phase=s.phase+' <small>'+round(s.illum*100)+'%</small>';
  if(lastPhase!==phase){lastPhase=phase;$('phase').innerHTML=phase;phaseIcon(s)}
 }
}
function rulerStep(){return rate>=604800?7*DAY:rate>=86400?2*DAY:rate>=3600?DAY:21600000}
function majorGap(){return w<540?78:w<850?91:115}
function timeline(){
 let cv=$('ruler'),W=cv.clientWidth,H=cv.clientHeight,ctx=cv.getContext('2d');
 if(cv.width!==round(W*ratio)||cv.height!==round(H*ratio)){cv.width=round(W*ratio);cv.height=round(H*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
 let gap=majorGap(),step=rulerStep(),division=step===DAY?8:step===2*DAY?8:step===7*DAY?7:6;
 let start=floor(((t+offset)/step-W/(2*gap))*division);
 ctx.font='12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';
 for(let j=start;j<start+division*W/gap+2;j++){
  let v=j*step/division,x=round((W/2+(v-t-offset)/step*gap)*ratio)/ratio,major=j%division===0;
  let a=major?H*.34:j%3===0?H*.22:H*.135;
  ctx.fillStyle=major?'#8e9eb9':'#637792a3';ctx.fillRect(x,5,1,a);
  if(!major)continue;
  let d=new Date(v),hh=d.getUTCHours(),date=pad(d.getUTCMonth()+1)+'/'+pad(d.getUTCDate());
  ctx.fillStyle=hh?'#96a8c2':'#d6e6f9';
  ctx.fillText(hh?pad(hh)+':00':date,x,H-1)
 }
}
let scrubStart;
$('scrub').onpointerdown=e=>{
 e.preventDefault();$('scrub').setPointerCapture(e.pointerId);scrubbing=true;scrubStart={x:e.clientX,t};$('scrub').classList.add('grabbing');setPlay(false)
};
$('scrub').onpointermove=e=>{if(scrubbing)setTime(scrubStart.t-(e.clientX-scrubStart.x)*rulerStep()/majorGap())};
$('scrub').onpointerup=e=>{
 if(scrubbing&&abs(e.clientX-scrubStart.x)<3){let b=$('scrub').getBoundingClientRect();setTime(scrubStart.t+(e.clientX-b.x-b.width/2)*rulerStep()/majorGap())}
 scrubbing=false;$('scrub').classList.remove('grabbing')
};
$('scrub').onpointercancel=()=>{scrubbing=false;$('scrub').classList.remove('grabbing')};
$('scrub').onwheel=e=>{e.preventDefault();setPlay(false);setTime(t+(e.deltaX||e.deltaY)*rulerStep()/majorGap())};

