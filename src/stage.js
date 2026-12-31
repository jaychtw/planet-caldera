// Paint the selected target again only through pixels occupied by Caldera.
// Stencil comparison prevents the silhouette spilling onto open ground.
basalt.stencilWrite=true
basalt.stencilRef=1
basalt.stencilZPass=T.ReplaceStencilOp
const ghostScene=new T.Scene()
const ghostMat=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,stencilWrite:true,
  stencilFunc:T.EqualStencilFunc,stencilRef:1,stencilZPass:T.IncrementStencilOp,
  vertexShader:`
   varying float edge;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float edge;
   void main(){gl_FragColor=vec4(.33,.91,1.,.57+.33*edge+.085*sin(gl_FragCoord.y*2.));}`
})
const silhouettes=[]
let lastFocus
function silhouette(){
 if(!focus||focus.hp<=0||focus.boss)return
 if(lastFocus!==focus){
  lastFocus=focus;ghostScene.clear();silhouettes.length=0
  focus.o.traverse(node=>{
   if(!node.isMesh||node.material.transparent)return
   const ghost=new T.Mesh(node.geometry,ghostMat)
   ghost.matrixAutoUpdate=false
   ghostScene.add(ghost);silhouettes.push([node,ghost])
  })
 }
 for(const [a,b] of silhouettes)b.matrix.copy(a.matrixWorld)
 renderer.autoClear=false
 renderer.render(ghostScene,cam)
 renderer.autoClear=true
}
const shadowGeo=new T.PlaneGeometry(1,1)
function shadowMesh(size,opacity){
 const m=mesh(scene,shadowGeo,basic(0x060308,{transparent:true,map:soft,opacity,depthWrite:false}))
 m.rotation.x=-PI/2;m.scale.set(size,size*.78,1);return m
}
const groundShadow=shadowMesh(12,1)
const footShadows=['Ankle.L','Ankle.R'].map(n=>[J[n],shadowMesh(4,.9)])
const mineRings=[]
for(let s of seams){
 const cluster=obj()
 cluster.position.copy(s)
 let mat=new T.MeshStandardMaterial({vertexColors:true,emissive:0x952900,emissiveIntensity:.46,roughness:.26,metalness:.22,flatShading:true})
 let gem=new T.CylinderGeometry(.68,.84,1.6,6,5,true).toNonIndexed()
 let pos=gem.attributes.position,colors=[]
 const palette=[0x281821,0x5e2212,0xfb5717,0xff9422,0xffb526,0xfff6b4]
 for(let i=0;i<pos.count;i++){
  let tier=Math.round((pos.getY(i)+.8)/.32),k=tier===5?.01:tier===0?.69:1
  pos.setXYZ(i,pos.getX(i)*k,pos.getY(i),pos.getZ(i)*k)
  colors.push(...new T.Color(palette[tier]).multiplyScalar(.62+.52*rand()).toArray())
 }
 gem.computeVertexNormals();gem.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let base=mesh(cluster,new T.DodecahedronGeometry(1.65),new T.MeshStandardMaterial({color:0x34232a,flatShading:true}))
 base.scale.set(1,.41,1)
 for(let i=0;i<8;i++){
  let a=PI*2*i/7,h=i===7?3.9:1+rand()*1.8
  let rock=mesh(cluster,gem,mat,i===7?0:sin(a),.54+h*.22,i===7?0:cos(a))
  rock.scale.set(.55,h*.72,.55)
  if(i!==7)rock.rotation.set(cos(a)*.47,0,-sin(a)*.48)
 }
 for(let i=0;i<10;i++){
  let a=PI*i/5
  const b=mesh(cluster,base.geometry,base.material,1.38*cos(a),.12,1.38*sin(a))
  b.scale.set(.25+rand()*.19,.13+rand()*.33,.26);b.rotation.set(rand(),rand(),rand())
 }
 let band=mesh(cluster,new T.RingGeometry(2.45,2.5,60),basic(0xffb235,{transparent:true,side:T.DoubleSide}),0,.075,0)
 band.rotation.x=-PI/2
 let hot=halo(cluster,0,2,0,7,0xff7310,.55);mineRings.push({band,hot,mat})
 let sh=shadowMesh(7,.88);sh.position.set(s.x,.01,s.z)
}
const storeFX={bolt:[],drop:[],laser:[]}
function take(kind){
 let o=storeFX[kind].pop()
 if(!o){
  o=obj();o.name=kind
  if(kind==='bolt'){
   const shot=mesh(o,new T.SphereGeometry(.14,7,6),basic(0xd3ffff))
   shot.scale.z=4.1;halo(o,0,0,0,2.6,0x1ddfff,.87)
  }else if(kind==='drop'){
   let gem=mesh(o,new T.OctahedronGeometry(.45),basic(0xffe68b))
   gem.scale.y=1.55
   halo(o,0,0,0,3,0xff8823,.86)
   mesh(o,new T.TorusGeometry(.76,.037,5,24),basic(0xffb547)).rotation.x=PI/2
  }else{
   for(let [r,c,opacity] of [[1,0xeaffff,1],[1.9,0x30cfff,.44],[3.2,0x0088ff,.16]]){
    mesh(o,new T.CylinderGeometry(r,r,1,8),basic(c,{transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
   }
  }
 }else scene.add(o)
 return o
}
function reclaim(o){scene.remove(o);storeFX[o.name].push(o)}
function link(o,a,b,r){
 o.position.copy(a).lerp(b,.5);o.scale.set(r,a.distanceTo(b),r)
 o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
}
function effects(dt){
 for(let i=textFX.length-1;i>=0;i--){
  let v=textFX[i];v.life-=dt*.94;v.p.y+=dt*2.75
  if(v.life<=0)textFX.splice(i,1)
 }
}
function project(p){
 const v=p.clone().project(cam)
 return {x:W*(1+v.x)*.5,y:H*(1-v.y)*.5,z:v.z}
}
let cameraX=0,cameraZ=3
function shot(){
 let ratio=W/H,small=ratio<1.05,k=clamp((1.43-ratio)/1.04)
 cameraX=lerp(cameraX,hero.x*(small?.46+.4*ease((abs(hero.x)-2)/12):.56)+(small?.22:1.7),.12)
 cameraZ=lerp(cameraZ,hero.z,.14)
 let zoom=k*10+(state.wave===4?1.6:0)
 let sx=reduced?0:shake*.34
 cam.position.set(cameraX+1.65+(rand()-.5)*sx,13.55+zoom*.82+(rand()-.5)*sx,cameraZ+15.1+zoom)
 cam.lookAt(cameraX,1.7-2.65*k,cameraZ-10.25)
 if(reveal){
  cam.position.lerp(V(hero.x-1.3+sx*.5,4.36,hero.z+11.55+2*k),reveal)
  cam.lookAt(lerp(cameraX,hero.x-1.7,reveal),lerp(1.7-2.65*k,3.72,reveal),lerp(cameraZ-10.25,hero.z,reveal))
 }
 cam.updateMatrixWorld()
 let y=project(V(0,-2,-43)).y/H
 $('world').style.setProperty('--sky',clamp(y*145,20,92)+'%')
 $('world').style.setProperty('--pan',(-6-.25*cameraX)+'%')
}
function line(a,b,c,width){
 ctx.lineWidth=width;ctx.strokeStyle=c
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
}
function groundCircle(p,r,fill,stroke){
 ctx.beginPath()
 for(let i=0;i<=48;i++){
  let a=i*PI/24,q=project(V(p.x+r*cos(a),.08,p.z+r*sin(a)))
  if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y)
 }
 ctx.fillStyle=fill;ctx.fill()
 ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke()
}
function tag(p,msg,color,size=16){
 ctx.font='700 '+Math.round(size)+'px Barlow,sans-serif';ctx.textAlign='center'
 ctx.strokeStyle='#0b1118eb';ctx.lineJoin='round';ctx.lineWidth=3.4;ctx.strokeText(msg,p.x,p.y)
 ctx.fillStyle=color;ctx.fillText(msg,p.x,p.y)
}
function foeHud(e){
 if(e.hp<=0)return
 let q=project(center(e)),a=project(e.o.position.clone().add(V(0,height[e.type]+.42,0))),target=focus===e
 let x=a.x,y=a.y
 if(q.x<12||q.x>W-12||q.y>H-10||q.y<0||q.z>1){
  let x=clamp(q.x,16,W-16),y=clamp(q.y,86,H-110)
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(q.y-y,q.x-x))
  ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-7);ctx.lineTo(-2,0);ctx.lineTo(-5,7);ctx.closePath()
  ctx.strokeStyle='#161822';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=e.mine?'#ff6937':'#ffd78e';ctx.fill();ctx.restore()
  return
 }
 let col=e.mine?'#ff8043':e.stun?'#ffe675':'#79efff'
 if(e.charge>0){
  let start=project(muzzle(e)),end=project(e.aim),f=1-e.charge/e.wind
  line(start,end,'#ff382866',e.boss?12:6)
  line(start,end,'#ffd2ab',1+2*f)
  groundCircle(e.aim,e.boss?3.9:2.15,'rgba(255,46,18,'+(.1+f*.36)+')','#ff8255')
  groundCircle(e.aim,(e.boss?3.9:2.15)*(1-f),'transparent','#ffe9b4')
 }
 if(e.mine&&!e.latch){
  let spot=project(seams[e.goal].clone().setY(1.26))
  line(q,spot,'#0cdffd88',7);line(q,spot,'#a7ffff',2)
 }
 if(target){
  let size=clamp((spanX[e.type]+.65)*H/cam.position.distanceTo(center(e)),16,e.boss?98:55)
  let c=selected===e?'#ffbb3a':'#fff5d4'
  if(e.boss){q=project(muzzle(e));size=clamp(size*.45,18,45)}
  for(let i of [-1,1])for(let j of [-1,1]){
   let s={x:q.x+size*i,y:q.y+size*j*.82}
   for(let color of ['#10182099',c]){
    let w=color===c?2:4
    line(s,{x:s.x-i*size*.42,y:s.y},color,w)
    line(s,{x:s.x,y:s.y-j*size*.38},color,w)
   }
  }
 }
 if(e.boss)return
 let w=clamp(H*1.8/cam.position.distanceTo(center(e)),24,56)
 ctx.fillStyle='#04121bdd';ctx.fillRect(x-w/2-1,y-1,w+2,5)
 ctx.fillStyle=e.hit?'#fff':col;ctx.fillRect(x-w/2,y,w*e.hp/hp[e.type],3)
 if(e.mine||e.stun>0||e.charge)tag({x,y:y-6},e.latch?tr('LATCHED','附著'):e.mine?tr('MINING','開採中'):e.stun?tr('STUN','暈眩'):tr('CHARGING','蓄力中'),e.charge?'#ff9377':col,13)
}
function overlay(){
 ctx.clearRect(0,0,W,H)
 if(hurt>.01&&!reduced){
  let grad=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,hypot(W,H)*.54)
  grad.addColorStop(.38,'#ff351400');grad.addColorStop(1,'rgba(255,45,20,'+hurt*.73+')')
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
 }
 for(let e of enemies)foeHud(e)
 for(let v of textFX){
  ctx.globalAlpha=min(1,v.life*3)
  tag(project(v.p),v.txt,v.color,clamp(H*.028,17,32))
 }
 ctx.globalAlpha=1
 $('notice').style.opacity=result||state.wave===4?0:clamp((2.45-elapsed)*2.6)*(1-reveal)

 let danger=enemies.some(e=>e.latch)?tr('Core-Tick attached! Roar to shake it off.','鑽核蜱附著！使用怒吼震落。'):
  ark?.charge>0?tr('Cannon charging · Move or roar!','主砲蓄力中 · 快移動或怒吼！'):
  ark?.vent>0?tr('Core exposed · Double damage','核心外露 · 傷害加倍'):
  enemies.some(e=>e.mine)?tr('Extraction in progress · Hit the miners!','晶脈遭開採 · 快攻擊採掘機！'):''
 let tip=result||opening?'':danger||(tipTime>clock?message:'')
 if($('tips').textContent!==tip)$('tips').textContent=tip
 $('lifeFill').style.width=state.life+'%';$('lifeValue').textContent=Math.ceil(state.life)+' / 100'
 $('score').textContent=state.score.toLocaleString()+tr(' PTS',' 分')
 if(ark){
  $('bossFill').style.width=max(0,ark.hp/hp[5]*100)+'%';$('boss').classList.toggle('open',ark.vent>0)
 }
 for(let i=0;i<4;i++){
  let b=$('p'+i),cooling=cool[i]>.05
  b.classList.toggle('cool',cooling)
  b.classList.toggle('doing',current?.id===i)
  b.querySelector('i').style.height=100*cool[i]/(cd[i]*state.haste)+'%'
  b.querySelector('em').textContent=cooling?cool[i].toFixed(1):''
 }
}
function draw(){
 shot();terrain(clock)
 groundShadow.position.set(hero.x,.04,hero.z)
 footShadows.forEach(([foot,o])=>{o.position.copy(foot.getWorldPosition(V())).setY(.044)})
 mineRings.forEach(({band,hot,mat},i)=>{
  let mined=enemies.some(e=>e.mine&&!e.latch&&e.goal===i)
  band.material.color.set(mined?0x42ddff:0xffb548);band.material.opacity=.62+.28*sin(clock*4)
  hot.material.opacity=mined?.94:.58+.15*sin(clock*2)
  mat.emissiveIntensity=mined?.21:.65
 })
 renderer.render(scene,cam);silhouette();overlay()
}
