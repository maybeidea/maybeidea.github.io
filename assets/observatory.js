import {makeChart, plates, ratios, layout} from './star-chart.js';

const element=id=>document.getElementById(id);
const field=element('field'), sky=element('sky'), render=makeChart(field);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const wrap=value=>(value%360+360)%360;
const query=new URLSearchParams(location.search);
const queryInt=(key,max)=>clamp(Math.round(Number(query.get(key))||0),0,max);
const defaults={scene:0,ratio:queryInt('interval',3),phase:queryInt('phase',359),tilt:0,zoom:100,density:260,progress:100};
const state={...defaults,focus:false,playing:false,tracing:false};
let hoverRatio=null;
const orbitButtons=ratios.map(([upper,lower,name],index)=>{
  const button=document.createElement('button');button.type='button';button.innerHTML=`<i>${upper}:${lower}</i> ${name}`;
  button.onpointerenter=event=>{if(event.pointerType==='mouse'){hoverRatio=index;sync();}};
  button.onpointerleave=()=>{hoverRatio=null;sync();};
  button.onclick=()=>{state.ratio=index;hoverRatio=null;sync();};
  element('orbit-index').append(button);return button;
});
function placeIndex(){
  const width=field.clientWidth,height=field.clientHeight,{x:originX,y:originY,size}=layout(width,height,false);
  const angles=[-.90,.57,2.10,-2.38];
  orbitButtons.forEach((button,index)=>{const radius=size*(1.2+.16*index),angle=angles[index];
    button.style.left=clamp(originX+Math.cos(angle)*radius,55,width-55)+'px';button.style.top=clamp(originY+Math.sin(angle)*radius,60,height-100)+'px';
  });
}
const controls={phase:'°',tilt:'°',zoom:'%',density:' 条',progress:'%'};
let frame=0,lastTime=null;
function request(){if(!frame && !document.hidden)frame=requestAnimationFrame(paint);}
function paint(time){
  frame=0;
  const elapsed=lastTime===null?0:Math.min(time-lastTime,60);lastTime=time;
  if(state.playing)state.phase=wrap(state.phase+elapsed*.012);
  if(state.tracing){state.progress=Math.min(100,state.progress+elapsed*.0125);if(state.progress===100)state.tracing=false;}
  render(hoverRatio===null?state:{...state,ratio:hoverRatio});
  for(const [key,unit] of Object.entries(controls)){
    const value=Math.min(Number(element(key).max),Math.round(state[key]));element(key).value=value;element(key+'-out').value=value+unit;
  }
  element('draw').textContent=state.tracing?'暂停绘制':state.progress>=100?'逐线重绘':'继续绘制';
  if(state.playing||state.tracing)request();else lastTime=null;
}
function sync(){
  const plate=plates[state.scene];sky.dataset.scene=state.scene;
  element('serial').textContent=String(state.scene+1).padStart(2,'0');element('latin').textContent=plate.latin;element('name').textContent=plate.name;element('description').textContent=plate.note;
  const shown=hoverRatio??state.ratio;
  element('interval-label').textContent=ratios[shown].slice(0,2).join(' : ');element('interval-name').textContent=ratios[shown][2];element('ratio').selectedIndex=state.ratio;
  orbitButtons.forEach((button,index)=>button.setAttribute('aria-pressed',index===state.ratio));
  for(const button of element('scenes').children)button.setAttribute('aria-pressed',Number(button.dataset.index)===state.scene);
  element('orbit').textContent=state.playing?'Ⅱ 暂停推演':'▷ 推演轨道';element('orbit').setAttribute('aria-pressed',state.playing);request();
}
for(const button of element('scenes').children)button.onclick=()=>{state.scene=Number(button.dataset.index);sync();};
element('ratio').onchange=event=>{state.ratio=event.target.selectedIndex;sync();};
for(const key of Object.keys(controls))element(key).oninput=event=>{
  state[key]=Number(event.target.value);if(key==='progress')state.tracing=false;if(key==='phase')state.playing=false;sync();
};
element('orbit').onclick=()=>{state.playing=!state.playing;sync();};
element('draw').onclick=()=>{if(state.progress>=100)state.progress=0;state.tracing=!state.tracing;request();};
element('reset').onclick=()=>{Object.assign(state,defaults,{playing:false,tracing:false});sync();};
function panel(open){element('panel').hidden=!open;element('panel-toggle').setAttribute('aria-expanded',open);if(open)element('close').focus();else element('panel-toggle').focus();}
element('panel-toggle').onclick=()=>panel(element('panel').hidden);element('close').onclick=()=>panel(false);
function focusMode(enable){
  if(!element('panel').hidden)panel(false);
  state.focus=enable;sky.classList.toggle('immersive',enable);element('restore').hidden=!enable;element('focus').setAttribute('aria-pressed',enable);
  (enable?field:element('focus')).focus();request();
}
element('focus').onclick=()=>focusMode(true);element('restore').onclick=()=>focusMode(false);
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key==='Escape'){if(!element('panel').hidden)panel(false);else if(state.focus)focusMode(false);return;}
  if(event.target.matches('select,input'))return;
  if(event.key.toLowerCase()==='h'){focusMode(!state.focus);return;}
  if(event.target!==field)return;
  switch(event.key){
    case 'ArrowLeft':state.phase=wrap(state.phase-3);break;case 'ArrowRight':state.phase=wrap(state.phase+3);break;
    case 'ArrowUp':state.tilt=clamp(state.tilt+2,-60,60);break;case 'ArrowDown':state.tilt=clamp(state.tilt-2,-60,60);break;
    case '+':case '=':state.zoom=clamp(state.zoom+5,55,200);break;case '-':state.zoom=clamp(state.zoom-5,55,200);break;
    default:return;
  }
  event.preventDefault();request();
});
const touches=new Map();
const span=()=>{const [first,second]=touches.values();return Math.hypot(first.left-second.left,first.top-second.top);};
field.onpointerdown=event=>{
  if(event.button!==0)return;field.setPointerCapture(event.pointerId);touches.set(event.pointerId,{left:event.clientX,top:event.clientY});
};
field.onpointermove=event=>{
  const old=touches.get(event.pointerId);if(!old)return;
  const previous=touches.size===2?span():0;touches.set(event.pointerId,{left:event.clientX,top:event.clientY});
  if(previous>0)state.zoom=clamp(state.zoom*span()/previous,55,200);
  else if(touches.size===1){state.phase=wrap(state.phase+(event.clientX-old.left)*280/field.clientWidth);state.tilt=clamp(state.tilt+(event.clientY-old.top)*145/field.clientHeight,-60,60);}
  request();
};
field.onlostpointercapture=field.onpointercancel=event=>touches.delete(event.pointerId);
field.addEventListener('wheel',event=>{event.preventDefault();const distance=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?field.clientHeight:1);state.zoom=clamp(state.zoom*Math.exp(-distance*.0014),55,200);request();},{passive:false});
field.ondblclick=()=>{Object.assign(state,{zoom:100,phase:defaults.phase,tilt:0});request();};
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;lastTime=null;request();});
new ResizeObserver(()=>{placeIndex();request();}).observe(field);placeIndex();sync();
