function initGame(){
'use strict'
const view=$('view'), scene=new T.Scene(), cam=new T.PerspectiveCamera(49,1,.1,140)
const renderer=new T.WebGLRenderer({canvas:view,alpha:true,stencil:true,antialias:true,powerPreference:'high-performance'})
const fx=$('fx'), ctx=fx.getContext('2d')
lighting(scene)
scene.fog=new T.FogExp2(0xb77360,.012)
const terrain=makeTerrain(scene)
let W=0,H=0,last=0,stamp=0,stepBudget=0,resolution=1
/*RIG*/
const state={wave:0,life:100,score:0,damage:1,haste:1}
const hero=figure.position,seams=[V(-10,0,-3),V(10,0,-3)],beamPoint=V(),joystick=V()
const enemies=[],shots=[],drops=[],textFX=[],cool=[0,0,0,0],cd=[11,4.2,5.6,1.05],held=new Set()
const reach=[3,8,11,40],offset=[.98,.51,1.61,0,0,0],height=[1.7,1.25,2.3,1,1.3,4.25],spanX=[.62,.9,1.65,2.1,2.1,5.65]
let aimPitch=0,selected=null,focus=null,queued=null,ark=null,elapsed=0,untilEnd=0,result='',message='',tipTime=0,hurt=0,steer=0
let reveal=0,opening=0,celebrate=0
let next=0,serial=0,checkpoint={},guard=0,dead=0
const pool=types.map(()=>[])
const horizontal=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const center=e=>e.o.position.clone().add(V(0,offset[e.type],0))
/*STAGE*/
/*BATTLE*/
const stick=$('stick')
function joy(e){
 const b=stick.getBoundingClientRect(),k=b.width*.36
 let x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
 joystick.set(x/k,0,z/k).clampLength(0,1)
 $('nub').style.transform='translate('+joystick.x*k+'px,'+joystick.z*k+'px)'
}
stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);joy(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joy(e)}
stick.onlostpointercapture=()=>{joystick.set(0,0,0);$('nub').style.transform='none'}
function release(){
 held.clear();queued=null;stick.onlostpointercapture()
}
function key(e,on){
 if(e.altKey||e.metaKey||e.ctrlKey)return
 let id=['Digit1','Digit2','Digit3','Digit4','Space'].indexOf(e.code)
 if(id>=0){e.preventDefault();if(!e.repeat)press(min(id,3),on);return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
  e.preventDefault();if(on)held.add(e.code);else held.delete(e.code)
 }
}
function press(id,on){
 if(mode!=='play'||result)return
 if(!on){held.delete(id);return}
 held.add(id)
 if(cool[id]<.38&&(id!==3||!queued))queued={id,expires:clock+1.12}
 else if(cool[id]>.38&&id!==3)tone('sine',92,67,.15,.26)
}
view.oncontextmenu=e=>e.preventDefault()
view.onpointerdown=e=>{
 if(mode!=='play'||result)return
 e.preventDefault();view.setPointerCapture(e.pointerId)
 let found=null,dist=Infinity
 for(let u of enemies){
  if(u.hp<=0||u.latch)continue
  let p=project(center(u)),d=hypot(e.clientX-p.x,e.clientY-p.y)
  let radius=max(touch?40:30,(spanX[u.type]+.8)*H/max(1,cam.position.distanceTo(center(u))))
  if(d<radius&&d<dist){dist=d;found=u}
 }
 selected=found
 if(found)chirp()
 press(3,true)
}
view.onlostpointercapture=()=>press(3,false)
function refresh(){
 $('waveLabel').textContent=tr('Wave ','波次 ')+pad(state.wave+1)+' / 05'
 $('pips').innerHTML=waves.map((_,i)=>'<i class="'+(i<state.wave?'done':i===state.wave?'now':'')+'"></i>').join('')
 $('notice').innerHTML='<small>'+tr('WAVE ','第 ')+pad(state.wave+1)+tr(' OF 05',' 波')+'</small>'+waveTitle(state.wave)
 $('boss').hidden=state.wave!==4
 if(!result)startTip()
}
function resume(){last=performance.now();stepBudget=0}
function resize(){
 W=innerWidth;H=innerHeight
 const r=min(2,devicePixelRatio||1)
 renderer.setPixelRatio(min(r,Math.sqrt(2150000/(W*H)))*resolution)
 renderer.setSize(W,H,false);cam.aspect=W/H;cam.fov=49+max(0,1-W/H)*23;cam.updateProjectionMatrix()
 fx.width=Math.round(W*r);fx.height=Math.round(H*r);ctx.setTransform(r,0,0,r,0,0)
}
function showResult(){
 release();mode=result;saveScore(state.score)
 if(mode==='upgrade')chirp()
 dialog(mode)
}
function step(dt){
 // A short, interruptible introduction shows the original figure face-on.
 if(opening>0){
  if(held.size||queued||joystick.lengthSq()>.01){
   opening=reveal=0;current=null;figure.rotation.y=PI-.5;shake=0
  }else{
   opening=max(0,opening-dt)
   reveal=ease(opening/1.25)
   figure.rotation.y=.69+(PI-1.19)*ease(1-opening/.88)
   animate(dt,0)
   if(!opening){current=null;startTip()}
   return
  }
 }
 if(result){
  untilEnd-=dt
  if(result==='lost'){figure.rotation.x=lerp(figure.rotation.x,-.41,dt*3);hero.y-=dt*.8}
  if(result==='won'&&ark){
   if(!reduced){
    celebrate+=dt
    reveal=.86*ease((celebrate-.48)/1.35)
    figure.rotation.y=lerp(figure.rotation.y,.53,dt*4.9)
   }
   ark.o.position.y-=dt*3.3;ark.o.rotation.z+=dt*.58
   if(rand()<.18)puff(center(ark).add(V(rand()*8-4,0,rand()*6-3)),24,6,.8)
  }
  animate(dt,0);effects(dt)
  if(untilEnd<=0)showResult()
  return
 }
 elapsed+=dt
 move(dt)
 while(next<waves[state.wave].length&&elapsed>=waves[state.wave][next][0]){
  let [,type,x,z]=waves[state.wave][next++];spawn(type,x,z)
 }
 for(let i=0;i<4;i++)cool[i]=max(0,cool[i]-dt)
 for(let enemy of enemies)enemyStep(enemy,dt)
 playerStep(dt)
 shotStep(dt);effects(dt)
 for(let i=enemies.length-1;i>=0;i--){
  let e=enemies[i]
  if(e.hp<=0&&e!==ark){recycle(e);enemies.splice(i,1)}
 }
 if(state.life<=0)finish('lost')
 else if(ark&&ark.hp<=0)finish('won')
 else if(!enemies.length&&next>=waves[state.wave].length)finish('upgrade')
}
function frame(now){
 requestAnimationFrame(frame)
 if(mode!=='play')return
 let delta=max(0,(now-last)/1000);last=now
 if(innerWidth!==W||innerHeight!==H)resize()
 stepBudget+=min(.12,delta)
 while(stepBudget>=1/60&&mode==='play'){step(1/60);stepBudget-=1/60}
 if(mode!=='play')return
 draw()
 if(++stamp%90===0&&delta>.043&&resolution>.73){resolution-=.14;resize()}
}
requestAnimationFrame(frame)
return {state,start,upgrade,key,press,release,resume,refresh,nextName:()=>waveTitle(state.wave+1)}
}
