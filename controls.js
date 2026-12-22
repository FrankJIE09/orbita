const pointers=new Map();
let pivot=null,lowUntil=0;
function zoomBy(factor,px,py){
 tween=null;
 let top=focus===-1?(opts.real?180000:15):focus===3?500:3.2;
 let bot=focus===-1?.18:focus===3?.05:.022;
 zoomEnd=clamp(zoomEnd*factor,bot,top);
 pivot=px==null?null:{x:px,y:py};dirty=true;
}
function magnify(){
 if(abs(zoomEnd/zoom-1)<1e-6)return;
 let old=zoom;
 zoom=(reduced||abs(zoomEnd/zoom-1)<.004)?zoomEnd:zoom*pow(zoomEnd/zoom,.37);
 let scale=zoom/old;
 if(pivot&&vNow){
  panX+=(pivot.x-vNow.ox)*(1-scale);panY+=(pivot.y-vNow.oy)*(1-scale)
 }else{panX*=scale;panY*=scale}
 if(abs(zoom-1)<.012&&zoomEnd===1){panX=panY=0}
}
$('plus').onclick=()=>zoomBy(1.44);$('minus').onclick=()=>zoomBy(1/1.44);
canvas.onwheel=e=>{e.preventDefault();zoomBy(exp(-clamp(e.deltaY*(e.deltaMode===1?24:1),-190,190)*.0019),e.clientX,e.clientY)};
function hit(x,y){
 return [...boxes].sort((a,b)=>b.z-a.z).find(b=>hypot(x-b.x,y-b.y)<max(b.r,10))
}
function fingers(){
 let [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:max(1,hypot(a.x-b.x,a.y-b.y))}
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.classList.add('grabbing');tween=null;
 if(pointers.size===1)drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,panned:e.shiftKey||e.button!==0,moved:false};
 else if(pointers.size===2)drag={...fingers(),moved:true}
};
canvas.onpointermove=e=>{
 let x=e.clientX,y=e.clientY;
 if(!pointers.has(e.pointerId)||!drag){canvas.style.cursor=hit(x,y)?'pointer':'grab';return}
 pointers.set(e.pointerId,{x,y});
 if(pointers.size===2){
  let f=fingers();zoomBy(f.length/drag.length,f.x,f.y);panX+=f.x-drag.x;panY+=f.y-drag.y;drag={...f,moved:true}
 }else if(pointers.size===1){
  let dx=x-drag.x,dy=y-drag.y;
  if(!drag.moved&&hypot(x-drag.sx,y-drag.sy)<4)return;
  drag.moved=true;
  if(drag.panned){panX+=dx;panY+=dy}
  else{
   let speed=PI/max(340,min(w,h))*.96;
   az-=(dx*cos(roll)-dy*sin(roll))*speed;el=clamp(el+(dy*cos(roll)+dx*sin(roll))*speed,-1.565,1.565)
  }
  drag.x=x;drag.y=y
 }
 lowUntil=performance.now()+110;dirty=true
};
function endPointer(e){
 if(!pointers.has(e.pointerId))return;
 if(e.type==='pointerup'&&drag&&!drag.moved&&!drag.panned&&pointers.size===1){
  let b=hit(e.clientX,e.clientY);if(b)moveFocus(b.id)
 }
 pointers.delete(e.pointerId);
 if(pointers.size===1)drag={...pointers.values().next().value,moved:true};
 else if(!pointers.size){canvas.classList.remove('grabbing');drag=null;canvas.style.cursor='grab'}
 dirty=true
}
canvas.onpointerup=endPointer;canvas.onpointercancel=endPointer;canvas.onlostpointercapture=endPointer;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){hidePop();return}
 if($('about').open||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea'))return;
 if(e.code==='Space'&&e.target.matches('button')&&e.target.matches(':focus-visible'))return;
 let step=e.target.id==='scrub'?1/24:1;
 if(e.code==='Space'){setPlay(!playing)}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){setPlay(false);dateStep(e.key==='ArrowLeft'?-step:step)}
 else if(e.key==='+'||e.key==='=')zoomBy(1.35);
 else if(e.key==='-')zoomBy(1/1.35);
 else if(e.code==='KeyR')resetScene();
 else return;
 e.preventDefault()
});
let then=performance.now(),wasLow=false;
function frame(now){
 let dt=max(0,now-then);then=now;
 if(playing)setTime(t+dt*rate*(reverse?-1:1));
 let ease=abs(zoomEnd/zoom-1)>1e-6,low=now<lowUntil||!!tween||ease||scrubbing;
 if(world&&w&&h&&(dirty||low||wasLow||ease)&&(!playing||low||wasLow||now-prevDraw>=(rate===1?100:rate<=60?64:31))){
  prevDraw=now;dirty=false;wasLow=low;magnify();
  let s=stateAt(t);vNow=makeView(s,now);
  boxes=world.render(w,h,ratio,s,vNow,opts,low?.65:1);labelBodies();clock(s);timeline();
  $('loading').hidden=true;
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(playing&&rate===1&&!reverse)t=clamp(t+performance.now()-then,lo,hi);then=performance.now();dirty=true}});
async function init(){
 resize();setPlay(playing);updateRate();moveFocus(-1,false);clock(stateAt(t));timeline();
 const imgs={};
 await Promise.all(Object.entries(textureSources).map(([k,path])=>new Promise((ok,err)=>{
  let img=new Image();img.onload=()=>{imgs[k]=img;ok()};img.onerror=()=>err(new Error(k));img.src=path
 })));
 world=engine(canvas,imgs);then=performance.now();prevDraw=then-120;frame(then)
}
init().catch(e=>{console.error(e);$('loading').textContent='画面加载失败，请用浏览器重新打开网页。'})

