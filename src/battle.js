// Time, chassis index, lane and optional entry depth. The Ark calls its own escorts.
const waves=[
 [[0,0,5,-13],[0,0,11,-16],[1,1,12,-22],[4,0,2],[5,1,-11],[8,0,-6],[8,0,5]],
 [[0,2,3,-18],[0,1,11,-14],[0,1,-12,-14],[3,0,-6],[4,1,-1],[6,2,-9],[7,0,8],[9,1,-14],[10,1,14],[11,1,0]],
 [[0,3,-9,-19],[0,4,10,-22],[0,0,-4,-15],[2,1,2],[4,3,6],[5,1,13],[6,2,10],[8,0,2],[8,0,-6],[10,3,-12],[11,4,-12],[13,1,-7],[14,3,5]],
 [[0,4,-11,-17],[0,2,5,-17],[0,1,11,-13],[0,3,-2,-19],[2,1,-14],[4,0,1],[5,3,9],[6,2,-10],[7,1,-11],[8,1,11],[9,4,11],[11,2,12],[12,0,-2],[13,3,-8],[14,1,-6],[15,1,6],[16,0,-12],[17,3,6],[18,4,-9]],
 [[0,5,0,-29]]
]
const waveTitle=i=>tr(['The landing','Drill line','From the skies','Full invasion','Ironside Extraction Ark'],['登陸先遣隊','鑽探攻勢','空中襲擊','全面入侵','鐵甲號採掘方舟'])[i]
const hp=[55,33,114,68,156,1980],points=[100,100,220,160,300,2000],speed=[2.65,4.3,2,4.8,3.4,3.9]
function hint(en,cn,sec=3){message=tr(en,cn);tipTime=clock+sec}
function startTip(){
 const tips=tr([touch?'Move with the stick. Hold Magma burst to fire.':'Move with WASD. Hold Space to fire. Click to lock on.','Roar to shake off ticks and stop charged shots.','Target the lifters before they drain the seams.','Push forward. Slam groups and sweep away fire.','Dodge the marked zone. Attack the venting core.'],
 [touch?'搖桿移動，按住熔岩吐息攻擊。':'WASD 移動，按住空白鍵連發，點擊敵人鎖定。','怒吼可震落鑽核蜱並中斷蓄力砲擊。','優先擊落正在開採晶脈的龍門運輸艦。','靠近敵群重擊，掃尾可清除砲彈。','避開標記區域，趁核心散熱時反擊。'])
 message=tips[state.wave];tipTime=clock+5
}
function recycle(e){
 scene.remove(e.o,e.shadow);pool[e.type].push({o:e.o,shadow:e.shadow})
}
function spawn(type,x,z=-26){
 const air=type>=3, boss=type===5
 const kit=pool[type].pop()||{o:boss?makeArk():makeCorps(types[type]),shadow:shadowMesh(spanX[type]*3.5,air?.46:.9)}
 const e={...kit,type,air,boss,hp:hp[type],id:serial++,stun:0,mine:false,latch:false,delay:1+rand()*.6,charge:0,vent:0,hit:0,goal:x>0?1:0,alt:[0,0,0,5.3,4.7,6.3][type],squad:0,age:0,cannon:0}
 e.o.position.set(x,e.alt,z);e.o.rotation.set(0,0,0);scene.add(e.o,e.shadow);enemies.push(e)
 if(boss)ark=e
 return e
}
function start(retry){
 if(retry)Object.assign(state,checkpoint,{life:max(60,checkpoint.life)})
 else Object.assign(state,{score:0,wave:0,life:100,damage:1,haste:1})
 opening=retry||reduced?0:2.25
 beginWave()
}
function beginWave(){
 checkpoint={...state}
 enemies.forEach(recycle);enemies.length=0
 shots.forEach(s=>reclaim(s.o));shots.length=0
 drops.forEach(d=>reclaim(d.o));drops.length=0
 textFX.length=motes.length=0
 selected=focus=ark=current=null;result='';elapsed=untilEnd=dead=next=serial=hurt=steer=shake=flash=walk=0
 burstAge=10;cool.fill(0);seed=1293+state.wave
 figure.rotation.set(0,PI-.5,0);hero.set(-2.7,0,3)
 guard=1;cameraX=-.7;cameraZ=3;celebrate=0
 if(opening){
  reveal=1;figure.rotation.y=.69
  current={id:0,t:0,duration:3.5,speed:1.65,hit:false,sound:false,cinematic:true}
 }else reveal=0
 release();show('play');refresh();resize();animate(0,0);draw()
 resume();tone('noise',230,45,1.25,.42);tone('sine',82,41,1.5,.68)
}
function upgrade(id){
 if(id===0)state.life=min(100,state.life+35)
 if(id===1)state.damage*=1.2
 if(id===2)state.haste*=.85
 state.wave++;beginWave()
}
function finish(what){
 result=what;untilEnd=what==='won'?2.2:what==='lost'?1.35:1.1
 release()
 if(what!=='lost')state.score+=Math.ceil(state.life)*5
 else{current=null;boom();tone('sawtooth',90,18,1.6,.25)}
 if(what==='won'){current={id:0,t:0,duration:3.5,speed:1.25,hit:false,sound:false,cinematic:true};puff(center(ark),150,12,.79);boom(1.8);shake=1.4;flash=1}
}
function move(dt){
 let has=(a,b)=>+(held.has(a)||held.has(b))
 let d=V(has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),0,has('KeyS','ArrowDown')-has('KeyW','ArrowUp')).add(joystick).clampLength(0,1)
 steer=d.length()
 hero.addScaledVector(d,dt*10.8*(current?.id===1?.6:1))
 hero.x=clamp(hero.x,-15.7,15.7);hero.z=clamp(hero.z,-10,7)
 if(ark){
  const dz=hero.z-ark.o.position.z,dx=hero.x-ark.o.position.x
  if(dx*dx+dz*dz<60)hero.z=ark.o.position.z+Math.sqrt(60-dx*dx)
 }
 for(const s of seams){
  let dist=horizontal(hero,s)
  if(dist<2.4)hero.addScaledVector(hero.clone().sub(s).normalize(),2.4-dist)
 }
}
function choose(){
 if(selected?.hp>0&&!selected.latch)return selected
 selected=null
 let closest=null,cost=Infinity
 for(let e of enemies){
  if(e.hp<=0||e.latch)continue
  let c=horizontal(hero,e.o.position)-(e.mine?10:0)+(e.boss?4:0)
  if(c<cost){cost=c;closest=e}
 }
 return closest
}
function cast(id){
 current={id,t:0,duration:[3.5,3.18,3.56,4.16][id],speed:[3.22,3.5,3.7,4.93][id]/state.haste,hit:false,sound:false,target:focus}
 cool[id]=cd[id]*state.haste
 tone('noise',140,460,.55,.22)
 if(id===3){tone('triangle',58,415,.39,.28,0,.22);tone('noise',132,1386,.29,.34,0,.22)}
}
function playerStep(dt){
 focus=choose()
 if(queued?.expires<clock)queued=null
 if(!current){
  let id=queued&&cool[queued.id]<=0?queued.id:[0,1,2,3].find(i=>held.has(i)&&cool[i]<=0)
  if(id!=null){if(queued?.id===id)queued=null;cast(id)}
 }
 if(current?.id===3&&!current.hit&&(!current.target||current.target.latch))current.target=focus
 let target=current?.target?.hp>0&&!current.target.latch?current.target:focus
 if(current?.id!==3||!current.hit){
  if(target){beamPoint.copy(center(target));if(target.boss)beamPoint.copy(target.o.localToWorld(V(0,-1.10,5.35)))}
  else beamPoint.copy(hero).add(V(0,.1,-17))
 }
 let delta=beamPoint.clone().sub(hero)
 let yaw=Math.atan2(delta.x,delta.z),diff=yaw-figure.rotation.y
 figure.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*(current?19:6)))
 aimPitch=clamp(Math.atan2(4.2-delta.y,max(2,hypot(delta.x,delta.z)-2.4))-.27,-.45,.65)
 animate(dt,steer)
}
function number(at,txt,color='#ffda92'){textFX.push({p:at.clone(),txt,color,life:1})}
function impact(e,damage){
 if(e.hp<=0)return
 const critical=e.boss&&e.vent>0
 damage=Math.round(damage*state.damage*(critical?2:e.boss&&e.charge>0?.65:1))
 let p=center(e);e.hit=.22;e.hp-=damage
 if(e.hp<=0){
  state.score+=points[e.type];dead++
  number(p,'+'+points[e.type]);puff(p,e.boss?100:39,e.boss?8:4,.57);boom(.42)
  if(e.type!==5&&(dead%2===0||e.type===4)){
   let o=take('drop');o.position.set(clamp(p.x,-15,15),.85,clamp(p.z,-10,6));drops.push({o,life:10})
  }
 }else{puff(p,14,2.2,.87);number(p,critical?'×2  '+damage:damage,critical?'#ff9840':'#fff2d2')}
}
function hit(id){
 let power=[14,132,72,37][id],dest=id===3?beamPoint.clone():hero.clone()
 if(id===1)dest.add(V(sin(figure.rotation.y)*2,0,cos(figure.rotation.y)*2))
 if(id===3){
  const t=current.target
  if(t?.hp>0&&!t.latch)impact(t,power)
  for(let e of enemies)if(e!==t&&!e.latch&&center(e).distanceTo(dest)<3.6)impact(e,power*.62)
  tone('noise',1640,86,.61,.56);tone('sine',135,50,.34,.4)
 }else{
  let reach=waveReach(id)
  for(let e of enemies){
   let dist=horizontal(e.o.position,hero)
   if(id===0){
    e.stun=e.boss?1.4:2.3
    if(e.charge>0){e.charge=0;e.delay=2.5;if(e.boss)e.vent=2.8}
    if(e.latch){e.latch=false;e.o.position.y=0;e.o.position.z-=3}
    e.mine=false;impact(e,power)
   }else if(dist<reach+(e.boss?4:1)&&(!e.air||id===2||e.boss)){
    impact(e,power)
    if(!e.boss){
     e.mine=e.latch=false;e.stun=1;e.charge=0;e.delay=1.25
     if(id===2){e.o.position.addScaledVector(e.o.position.clone().sub(hero).setY(0).normalize(),5);e.o.position.x=clamp(e.o.position.x,-16,16);e.o.position.z=clamp(e.o.position.z,-29,5)}
     e.o.position.y=e.alt
    }
   }
  }
  if(id!==1)for(let s of shots)if(horizontal(s.o.position,hero)<reach)s.life=0
  if(id!==0)boom(.9)
 }
 waveRadius=id===3?3.6:id===0?23:reach[id];burstAge=0;shake=id===3?.26:id===1?1:.62;flash=.7
 dest.y=max(.1,dest.y)
 ring.position.copy(dest);glow.position.copy(dest)
 puff(dest,id===3?28:73,id===3?4:6,.68)
}
function waveReach(id){return id===0?36:reach[id]}
function damageHero(v,where=hero){
 if(guard>0||state.life<=0)return
 state.life=max(0,state.life-v)
 hurt=min(1,hurt+.38);shake=max(shake,.29)
 number(where.clone().add(V(0,3.5,0)),'−'+v,'#ff8872')
 tone('noise',470,74,.38,.285)
}
function fireBolt(e){
 let o=take('bolt'),dir=hero.clone().add(V(0,2.4,0)).sub(center(e)).normalize()
 o.position.copy(center(e));o.lookAt(o.position.clone().add(dir))
 shots.push({o,v:dir.multiplyScalar(e.type===0?12:17),life:3.6,dmg:e.type===0?4:5})
 tone('sine',830,129,.26,.11);tone('noise',2148,433,.22,.105)
}
function fireRail(e){
 let o=take('laser'),p=muzzle(e)
 link(o,p,e.aim,e.boss?.52:.24)
 shots.push({o,life:.34})
 let dir=e.aim.clone().sub(p).setY(0),v=hero.clone().sub(p).setY(0)
 let d=dir.multiplyScalar(clamp(v.dot(dir)/max(.01,dir.lengthSq()))).distanceTo(v)
 if(d<(e.boss?3.9:2.15))damageHero(e.boss?24:11)
 puff(e.aim,55,6,.8);shake=e.boss?.8:.44
 boom(e.boss?.83:.4);tone('sawtooth',520,41,.42,.23)
}
function muzzle(e){return e.boss?e.o.localToWorld(V(0,-1.1,5.35)):e.o.localToWorld(V(0,1.96,1.85))}
function advance(e,target,dt,stop){
 let d=target.clone().sub(e.o.position).setY(0)
 if(d.length()<stop)return false
 e.o.position.addScaledVector(d.normalize(),speed[e.type]*dt)
 return true
}
function enemyStep(e,dt){
 e.age+=dt;e.hit=max(0,e.hit-dt);e.stun=max(0,e.stun-dt);e.vent=max(0,e.vent-dt)
 let p=e.o.position,id=e.type,active=e.stun<=0,moving=false,seam=seams[e.goal]
 let place=(id===4||id===1&&e.id%3!==0)?seam:hero
 if(!e.latch)e.o.rotation.x=0
 if(active){
  e.delay-=dt
  if(e.air)p.y=e.alt+sin(clock*1.7+e.id)*.27
  if(!e.charge)e.o.rotation.y=Math.atan2(place.x-p.x,place.z-p.z)
  if(id===1||id===4){
   if(e.latch){
    p.copy(figure.localToWorld(V((e.id%2?1:-1)*1.32,3.87,-1.18)))
    e.o.rotation.y=figure.rotation.y;e.o.rotation.x=.68
   }else if(advance(e,place,dt,id===1?1.65:.35))moving=true
   else{
    if(!e.mine){e.mine=true;e.delay=.65}
    if(place===hero)e.latch=true
    if(e.delay<=0){
     damageHero(id===4?4:2,e.latch?hero:place)
     e.delay=1.08;puff(place.clone().setY(2),11,2)
    }
   }
  }else if(id===2||id===5){
   if(id===5){
    if(p.z<-11.8){p.z+=dt*speed[id];moving=true}
    else if(!e.charge){p.x=lerp(p.x,6.2*sin(clock*.48),dt*2)}
    if(e.hp<=hp[5]*(e.squad===0?.7:.34)&&e.squad<2){
     e.squad++
     for(let sign of [-1,1])spawn(e.squad===1?1:3,sign*11,-16)
     hint('Escort deployed','護衛隊出動',2)
    }
   }else if(!e.charge)moving=advance(e,hero,dt,18)
   if(e.charge>0){
    e.charge-=dt
    if(e.charge<=0){
     fireRail(e);e.charge=0;e.delay=e.boss?(e.squad===2?2.1:3.45):3;e.vent=e.boss?2.1:0
    }
   }else if(!moving&&e.delay<=0){
    e.wind=e.boss?(e.squad===2?1.45:2):1.35
    e.charge=e.wind;e.aim=hero.clone().setY(.2)
    tone('triangle',139,568,e.wind,.3,0,e.wind*.8)
   }
   if(e.boss&&e.age>5&&!e.charge&&(e.cannon-=dt)<0){fireBolt(e);e.cannon=1.15}
  }else{
   let dest=hero.clone()
   if(id===3){dest.x=clamp(hero.x+sin(clock*.81+e.id)*10,-15,15);dest.z=hero.z-8}
   moving=advance(e,dest,dt,id===3?.55:7.6)
   if(horizontal(p,hero)<(id===0?15:23)&&e.delay<=0){
    fireBolt(e);e.delay=id===0?2.7:1.52
   }
  }
 }
 if(!e.boss&&!e.latch&&!e.mine&&!e.charge){
  for(let other of enemies)if(other!==e&&other.air===e.air&&!other.boss){
   let delta=p.clone().sub(other.o.position).setY(0),limit=e.air?3.9:2
   if(delta.length()<limit)p.addScaledVector(delta.normalize(),dt*(limit-delta.length())*2.4)
  }
  p.x=clamp(p.x,-17,17);p.z=clamp(p.z,-31,6)
 }
 e.o.rotation.z=e.stun>0?sin(elapsed*25)*.13:e.hit*.48
 e.o.userData.animate?.(clock+e.id,moving,e.charge?1-e.charge/e.wind:e.mine?1:0)
 e.shadow.position.set(p.x,.006,p.z);e.shadow.visible=!e.latch
}
function shotStep(dt){
 guard-=dt;hurt=max(0,hurt-dt*1.18)
 for(let i=shots.length-1;i>=0;i--){
  let s=shots[i];s.life-=dt
  if(s.v&&s.life>0){
   s.o.position.addScaledVector(s.v,dt)
   if(horizontal(hero,s.o.position)<2&&s.o.position.y<6){
    damageHero(s.dmg);puff(s.o.position,18,2);s.life=-1
   }
  }
  if(s.life<=0){reclaim(s.o);shots.splice(i,1)}
 }
 for(let i=drops.length-1;i>=0;i--){
  let d=drops[i];d.life-=dt
  d.o.position.y=1+sin(clock*3+i)*.21;d.o.rotation.y+=dt*2.1
  if(horizontal(d.o.position,hero)<3.5){
   const recovered=min(5,100-state.life);state.life+=recovered;state.score+=50
   number(d.o.position,recovered?'+'+recovered+tr(' LIFE',' 生命'):'+50','#afffa6');tone('sine',493,955,.22,.17);d.life=0
  }
  if(d.life<=0){reclaim(d.o);drops.splice(i,1)}
 }
}
