const intervals = [[3,2,'Diapente','纯五度'],[4,3,'Diatessaron','纯四度'],[2,1,'Diapason','纯八度'],[9,8,'Tonus','全音']];
const byId = id => document.getElementById(id);
const drawing = byId('drawing');
const query = new URLSearchParams(location.search);
const bounded = (value, min, max) => Math.min(max, Math.max(min, Math.round(Number(value)) || 0));
const state = {index: bounded(query.get('interval'),0,3), phase: bounded(query.get('phase'),0,359), density:260, progress:100};
const tau = Math.PI * 2;
const point = (radius, angle) => [radius*Math.sin(angle), -radius*Math.cos(angle)].map(value => value.toFixed(2)).join(' ');
const guide = [];
for (const radius of [47,91,126,140,145]) guide.push(`<circle r="${radius}" stroke-width="${radius===140 ? .8 : .35}"/>`);
for(let tick=0; tick<120; tick++) guide.push(`<path d="M${point(140,tau*tick/120)}L${point(tick%10===0?152:tick%5===0?147:143,tau*tick/120)}"/>`);
guide.push('<path d="M-165 0H165M0 -165V165" opacity=".4" stroke-dasharray="4 3"/>');
const compass = ['N','E','S','W'].map((letter,index)=>{
  const [horizontal,vertical] = point(174,tau*index/4).split(' ');
  return `<text x="${horizontal}" y="${vertical}" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-size="8">${letter}</text>`;
});
drawing.innerHTML = `<g fill="none" stroke="currentColor" stroke-width=".55">${guide.join('')}<path id="threads" opacity=".82" stroke-width=".49"/></g>${compass.join('')}<g fill="var(--accent)"><circle r="1.8"/><path id="pen-line" fill="none" stroke="var(--accent)" stroke-width="1"/><circle id="outer-pen" r="2.8"/><circle id="inner-pen" r="2.8"/></g>`;

let chords = [], geometry = '';
function paint(){
  const [upper,lower,latin,chinese] = intervals[state.index];
  const key = [state.index,state.phase,state.density].join('/');
  if(geometry!==key){
    chords = Array.from({length:state.density},(_,index)=>{
      const beat = tau*index/state.density;
      return [point(126,beat*lower),point(91,-beat*upper+tau*state.phase/360)];
    });
    geometry = key;
  }
  const count = Math.round(state.progress*state.density/100);
  byId('threads').setAttribute('d',chords.slice(0,count).map(([outer,inner])=>`M${outer}L${inner}`).join(''));
  const [outer,inner] = chords[count===state.density ? 0 : Math.max(0,count-1)];
  byId('pen-line').setAttribute('d',count ? `M${outer}L${inner}` : '');
  byId('outer-pen').setAttribute('transform',`translate(${outer})`);
  byId('inner-pen').setAttribute('transform',`translate(${inner})`);
  drawing.setAttribute('aria-valuenow',state.phase);
  drawing.setAttribute('aria-valuetext',`${state.phase} 度`);
  byId('plate-name').textContent = `${latin} · ${chinese}`;
  byId('plate-number').textContent = `FIG. 0${state.index+1} / ${upper} : ${lower}`;
  Array.from(byId('ratios').children).forEach((button,index)=>button.setAttribute('aria-pressed',index===state.index));
  byId('open-lab').href=`harmonics.html?interval=${state.index}&phase=${state.phase}`;
}
intervals.forEach(([upper,lower,latin,chinese],index)=>{
  const button=document.createElement('button');button.type='button';button.textContent=`${upper} : ${lower}`;
  button.title=`${chinese} · ${latin}`;button.setAttribute('aria-label',`${chinese} ${upper} 比 ${lower}`);
  button.addEventListener('click',()=>{state.index=index;paint();});byId('ratios').append(button);
});
let drag=null;
drawing.addEventListener('pointerdown',event=>{
  if(drag || event.button!==0 || !event.isPrimary)return;
  drag={id:event.pointerId,start:event.clientX,phase:state.phase};drawing.setPointerCapture(event.pointerId);
});
drawing.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  const delta=Math.round((event.clientX-drag.start)*360/drawing.getBoundingClientRect().width);
  state.phase=((drag.phase+delta)%360+360)%360;paint();
});
drawing.addEventListener('lostpointercapture',()=>{drag=null;});
drawing.addEventListener('keydown',event=>{
  const angles={ArrowLeft:state.phase-1,ArrowRight:state.phase+1,ArrowDown:state.phase-1,ArrowUp:state.phase+1,Home:0,End:359};
  if(!Object.hasOwn(angles,event.key))return;
  event.preventDefault();state.phase=bounded(angles[event.key],0,359);paint();
});
paint();
