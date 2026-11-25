export const plates = [
  {latin:'Helios.', name:'日冕共鸣', note:'两道反向运行的轨迹，在恒星边缘织出一圈光。'},
  {latin:'Gemini.', name:'双星回旋', note:'两颗星各持一端，把同一个音程拉成横跨星际的弦。'},
  {latin:'Annulus.', name:'星环织影', note:'琴弦落在倾斜的环面上，一半越过星体，一半藏进阴影。'}
];
export const ratios = [[3,2,'纯五度'],[4,3,'纯四度'],[2,1,'纯八度'],[9,8,'全音']];
const turn = Math.PI*2;
function generator(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function ellipse(ctx,left,top,wide,high,color,weight=1,begin=0,end=turn){
  ctx.beginPath();ctx.ellipse(left,top,wide,high,0,begin,end);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
}
function skyLayer(width,height){
  const sheet=document.createElement('canvas');sheet.width=width;sheet.height=height;
  const ctx=sheet.getContext('2d'),random=generator(39);
    ctx.fillStyle='#f2efe6';ctx.fillRect(0,0,width,height);
    for(let count=0;count<width*height/190;count++){
      const x=random()*width, offset=(random()+random()+random()-1.5)*height*.085;
      const y=(.86-.69*x/width+.12*Math.sin(5*x/width))*height+offset;
      ctx.fillStyle=count%11?'#28283345':'#374e9f80';ctx.fillRect(x,y,.4+random()*1.25,.45+random());
    }
    for(let count=0;count<width*height/1600;count++){ctx.fillStyle='#27293665';ctx.fillRect(random()*width,random()*height,1,1);}
  return sheet;
}
function world(ctx,left,top,radius,plate){
    ctx.save();ctx.beginPath();ctx.arc(left,top,radius,0,turn);ctx.fillStyle='#eeebe3';ctx.fill();ctx.clip();
    ctx.translate(left,top);ctx.rotate(-.36);ctx.strokeStyle=plate.ink;ctx.lineWidth=.7;
    for(let band=-radius;band<radius;band+=Math.max(2,radius/19)){
      ctx.beginPath();ctx.moveTo(-radius,band);ctx.bezierCurveTo(-radius*.3,band+radius*.36,radius*.4,band+radius*.14,radius,band);ctx.stroke();
    }
    ctx.restore();ellipse(ctx,left,top,radius,radius,plate.ink,1.1);
}
export function layout(width,height,focus){
  const narrow=width<=720;
  return {x:width*(focus?.5:narrow?.49:.61),y:height*(focus?.5:narrow?.51:.52),size:Math.min(width*(narrow?.31:.245),height*(narrow?.245:.32))};
}
export function makeChart(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});let backdrop,cacheKey='';
  return state=>{
    const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
    const scale=Math.min(window.devicePixelRatio||1,2);const plate={ink:'#32394e',light:'#354e9e'};
    if(canvas.width!==Math.round(width*scale)||canvas.height!==Math.round(height*scale)){canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);}
    const key=`${width}/${height}`;if(key!==cacheKey){backdrop=skyLayer(width,height);cacheKey=key;}
    ctx.setTransform(scale,0,0,scale,0,0);ctx.drawImage(backdrop,0,0);
    const {x,y,size}=layout(width,height,state.focus),unit=size*state.zoom/100;
    ctx.save();ctx.translate(x,y);
    if(!state.focus){
      for(let index=0;index<4;index++){
        const radius=size*(1.2+index*.16),active=index===state.ratio;
        ctx.setLineDash(active?[]:[1.2,4]);ellipse(ctx,0,0,radius,radius,active?plate.light:plate.ink+'68',active?.85:.7);
      }
      ctx.setLineDash([]);
    }
    ctx.rotate((state.scene===2?-.25:state.scene===1?-.14:0)+state.tilt*.006);
    const squeeze=state.scene===2?.34+state.tilt*.003:1-Math.abs(state.tilt)*.006;
    const [fast,slow]=ratios[state.ratio], phase=state.phase*turn/360;
    for(const multiplier of [1.08,1.12,1.49,2.34])ellipse(ctx,0,0,unit*multiplier,unit*multiplier*(state.scene===0?squeeze:squeeze*.86),plate.ink+'37',.65);
    for(let index=0;index<144;index++){
      const angle=index*turn/144,major=index%12===0,length=major?.043:.012;
      ctx.strokeStyle=plate.ink+(major?'a0':'50');ctx.lineWidth=major?1:.65;ctx.beginPath();ctx.moveTo(Math.cos(angle)*unit*1.08,Math.sin(angle)*unit*1.08*(state.scene===0?squeeze:squeeze*.86));ctx.lineTo(Math.cos(angle)*unit*(1.08+length),Math.sin(angle)*unit*(1.08+length)*(state.scene===0?squeeze:squeeze*.86));ctx.stroke();
    }
    const limit=Math.round(state.density*state.progress/100);
    function threads(front=false){
      for(let index=0;index<limit;index++){
        const beat=index*turn/state.density,outer=beat*slow,inner=-beat*fast+phase;
        let fromX,fromY,toX,toY;
        if(state.scene===1){fromX=(-.53+.44*Math.cos(outer))*unit;toX=(.51+.39*Math.cos(inner))*unit;fromY=Math.sin(outer)*unit*.66*squeeze;toY=Math.sin(inner)*unit*.59*squeeze;}
        else{fromX=unit*Math.cos(outer);fromY=unit*squeeze*Math.sin(outer);toX=unit*.72*Math.cos(inner);toY=unit*.72*squeeze*Math.sin(inner);}
        if(state.scene===2 && ((fromY+toY)>0)!==front)continue;
        ctx.strokeStyle=(index%6===0?plate.light:plate.ink)+(state.scene===1?'66':'78');ctx.lineWidth=Math.max(.56,unit*.0023);ctx.beginPath();ctx.moveTo(fromX,fromY);
        if(state.scene===0){const mid=outer+Math.atan2(Math.sin(inner-outer),Math.cos(inner-outer))*.5;ctx.quadraticCurveTo(Math.cos(mid)*unit*1.20,Math.sin(mid)*unit*1.2*squeeze,toX,toY);}
        else if(state.scene===1)ctx.bezierCurveTo(fromX+unit*.34,fromY-unit*.24,toX-unit*.32,toY+unit*.24,toX,toY);
        else{const mid=outer+Math.atan2(Math.sin(inner-outer),Math.cos(inner-outer))*.5;ctx.quadraticCurveTo(Math.cos(mid)*unit*1.08,Math.sin(mid)*unit*1.08*squeeze,toX,toY);}
        ctx.stroke();
      }
    }
    threads();
    if(state.scene===0){world(ctx,0,0,unit*.245,plate);}
    else if(state.scene===1){world(ctx,-unit*.53,0,unit*.17,plate);world(ctx,unit*.51,0,unit*.115,plate);}
    else{world(ctx,0,0,unit*.47,plate);threads(true);ellipse(ctx,0,0,unit,unit*squeeze,plate.light+'9c',1,0,Math.PI);}
    const moonAngle=phase+.62;world(ctx,unit*1.12*Math.cos(moonAngle),unit*1.12*Math.sin(moonAngle)*(state.scene===0?squeeze:squeeze*.86),Math.max(3,unit*.022),plate);
    ctx.restore();
  };
}
