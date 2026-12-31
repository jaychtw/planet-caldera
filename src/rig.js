// Caldera from Window Playing IX (981045a). Joint graph, mesh decoder,
// basalt shading, articulated action curves, fire jets and debris.
// Geometry is in figure-local space. World targeting is resolved at impact.
const obj=(p=scene)=>{let o=new T.Group();p.add(o);return o},mesh=(p,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
let seed=17;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const B=MODEL,J={},parts=[],figure=obj();
function decode(b,T){let a=atob(b),buf=new Uint8Array(a.length);for(let i=0;i<a.length;i++)buf[i]=a.charCodeAt(i);return new T(buf.buffer)}
function noiseTexture(){
 const size=256,tex=new Uint8Array(size*size),a=new Float32Array(size*size)
 for(let n of [8,16,32,64,128,256]){
  let grid=Float32Array.from({length:n*n},()=>rand()-.5),at=(x,y)=>grid[(y%n)*n+(x%n)]
  for(let i=0;i<a.length;i++){
   let x=i%size*n/size,y=(i/size|0)*n/size,u=x|0,v=y|0
   a[i]+=lerp(lerp(at(u,v),at(u+1,v),x-u),lerp(at(u,v+1),at(u+1,v+1),x-u),y-v)*(.38*(8/n)**.25)
  }
 }
 for(let i=0;i<a.length;i++)tex[i]=clamp(128+a[i]*340,0,255)
 let t=new T.DataTexture(tex,size,size,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const basalt=new T.ShaderMaterial({uniforms:{noiseTex:{value:noiseTexture()},heat:{value:0},pulse:{value:0},sun:{value:1}},vertexShader:`
attribute vec4 paint; varying vec4 col; varying vec3 norm,pos,local,world,ln;
void main(){
 col=paint; norm=normalMatrix*normal;ln=normal;local=position;world=(modelMatrix*vec4(position,1.)).xyz;
 vec4 p=modelViewMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*p;
}`,fragmentShader:`
varying vec4 col;varying vec3 norm,pos,local,world,ln;
uniform sampler2D noiseTex;uniform float heat,pulse,sun;
float rock(vec3 p,vec3 w){
 return dot(w,vec3(texture2D(noiseTex,p.yz).r,texture2D(noiseTex,p.xz).r,texture2D(noiseTex,p.xy).r));
}
void main(){
 vec3 n=normalize(norm),v=normalize(-pos),w=pow(abs(ln),vec3(4.));w/=max(.001,w.x+w.y+w.z);
 float stone=rock(local*.7,w)*.6+rock(local*2.4,w)*.4;
 float ridges=abs(stone-.5);
 vec3 dx=dFdx(pos),dy=dFdy(pos);
 vec3 a=cross(dy,n),b=cross(n,dx);float det=dot(a,dx);
 vec3 grad=sign(det)*(dFdx(ridges)*a+dFdy(ridges)*b);
 n=normalize(n-.016*grad/max(abs(det),.00000001));
 vec3 L=normalize(vec3(-.72,.92,.52)),R=normalize(vec3(.58,.52,-.72)),F=normalize(vec3(-.8,.38,-.5));
 float top=max(dot(n,L),0.),rim=max(dot(n,R),0.),frost=max(dot(n,F),0.),f=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 gold=mix(vec3(.35,.72,1.),vec3(1.,.36,.083),sun),base=pow(col.rgb,vec3(2.1))*(.43+stone*.68);
 float ao=clamp(.36+.20*world.y,.34,1.);
 vec3 c=base*(vec3(.15,.185,.255)+vec3(1.63,1.92,2.26)*top+gold*rim*4.+vec3(.6,.28,.2)*max(0.,-n.y));
 c+=vec3(.62,.79,1.)*(.135*pow(max(dot(normalize(L+v),n),0.),19.)+.45*frost*frost*frost+.12*f);
 c+=gold*(.8*pow(rim,3.)+1.35*pow(max(dot(normalize(R+v),n),0.),13.)+f*rim*.68);
 c*=ao*(.60+stone*.67);
 c+=vec3(1.,.14,.01)*pulse*(.2+.38*max(0.,-n.y));
 float flame=col.a;
 c+=mix(vec3(1.,.072,.003),vec3(1.,.63,.14),pow(flame,3.))*flame*flame*(1.08+heat*3.6);
 c+=vec3(.65,.11,.02)*heat*(.1+rim*.25+flame*.45);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`});
for(let [name,j] of Object.entries(B)){
 let root=J[name]=obj(J[j.parent]||figure);root.name=name;
 root.position.fromArray(j.pivot);if(j.parent)root.position.sub(V(...B[j.parent].pivot));root.userData.rest=root.position.clone()
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(j.p,Int16Array),x=>x/4096),3));
 g.setAttribute('paint',new T.BufferAttribute(decode(j.c,Uint8Array),4,true));
 g.setIndex(new T.BufferAttribute(decode(j.i,Uint16Array),1));g.computeVertexNormals();
 const o=mesh(root,g,basalt);parts.push(o);o.name=name;
}
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,...opts})
function texture(size,paint){
 let c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const soft=texture(128,(k,n)=>{let g=k.createRadialGradient(64,64,0,64,64,64);[[0,1],[.19,.75],[.48,.28],[1,0]].forEach(([x,a])=>g.addColorStop(x,'rgba(255,255,255,'+a+')'));k.fillStyle=g;k.fillRect(0,0,n,n)})
function halo(p,x,y,z,size,color,opacity){
 const o=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
 o.position.set(x,y,z);o.scale.setScalar(size);p.add(o);return o
}
let fire=halo(J.Skull,0,-.5,1.53,2.4,0xff6c17,0),core=halo(J.Skull,0,-.51,1.46,.66,0xffda74,0)
let gems=[]
for(let s of [-1,1]){
 gems.push(halo(J.Skull,.604*s,.26,.977,.53,0xff861b,.49))
 gems.push(halo(J['Shoulder.'+(s>0?'L':'R')],.97*s,1.21,-.35,2.48,0xff5811,.26))
}
let ring=mesh(scene,new T.RingGeometry(.962,1,96),basic(0xffbb77,{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-PI/2;ring.visible=false
let wave=mesh(scene,new T.RingGeometry(.978,1,96),basic(0xffeedb,{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));wave.visible=false
let glow=halo(scene,0,0,0,6,0xff6922,0),flare=halo(scene,0,0,0,3,0xffb444,0)
const N=650,shards=new T.InstancedMesh(new T.OctahedronGeometry(1),basic(0xffffff),N),dummy=new T.Object3D(),pigment=new T.Color()
shards.frustumCulled=false;scene.add(shards)
let motes=[],burstAge=9,waveRadius=8
function puff(o,num,energy,hot=1){
 for(let j=0;j<num;j++){
  let r=energy*(.42+rand()*.76),a=rand()*6.283,t=rand()
  motes.push({p:o.clone(),v:V(cos(a)*r,energy*(.31+rand()*1.33),sin(a)*r),life:1,rate:.56+rand()*.83,size:(.018+rand()*.093)*(.64+.36*energy/5),hot:t<hot,color:t<hot?(rand()<.42?0xffde8d:0xff6023):0x353034})
 }
}
function debris(dt,time){
 let count=0
 function bit(p,r,h,color,angle){
  if(count>=N)return
  dummy.position.copy(p);dummy.rotation.set(angle*.27,angle,angle*.45);dummy.scale.set(r,r*h,r);dummy.updateMatrix()
  shards.setMatrixAt(count,dummy.matrix);shards.setColorAt(count++,pigment.set(color))
 }
 for(let i=motes.length-1;i>=0;i--){
  let m=motes[i];m.life-=m.rate*dt
  if(m.life<0||i>N-125){motes.splice(i,1);continue}
  m.v.y-=dt*8;m.p.addScaledVector(m.v,dt)
  if(m.p.y<0){m.p.y=.04;m.v.y*=-.36;m.v.multiplyScalar(.71)}
  bit(m.p,m.size*min(1,m.life*2),m.hot?1.84:1.1,m.color,i+time*3)
 }
 for(let i=0;i<113;i++){
  let a=i*52.74,progress=(time*(.027+.018*sin(i))+a)%1
  let p=V(22*sin(a)+sin(time*.4+i)*.67,progress*12,cos(a)*18-5)
  bit(p,(.009+.006*sin(11*i+time*1.28))*sin(PI*progress),2.42,i%3?0xff7234:0xffd784,-1.37)
 }
 shards.count=count;shards.instanceMatrix.needsUpdate=true;if(shards.instanceColor)shards.instanceColor.needsUpdate=true
 burstAge+=dt;let t=burstAge
 ring.visible=t<.75;ring.scale.setScalar(waveRadius*ease(t/.72));ring.material.opacity=.85*max(0,1-t/.75)**2
 glow.material.opacity=1.6*max(0,1-t/.78)**2
}
const lava=obj(),stream=[]
for(let [radius,c,op] of [[.41,0xff3b02,.23],[.29,0xff5813,.44],[.18,0xffc450,.98],[.115,0xfffbe2,1]]){
 const o=mesh(lava,new T.CylinderGeometry(radius*1.56,radius*.76,1,15,22,true),basic(c,{transparent:true,opacity:op,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
 o.geometry.translate(0,.5,0);o.userData.o=o.geometry.attributes.position.array.slice();stream.push(o)
}

let current=null,clock=0,shake=0,flash=0,walk=0,stride=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const side=n=>n.endsWith('.R')?-1:1
const ease=t=>(t=clamp(t),t*t*(3-2*t)),span=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))

function animate(dt,motion){
 clock+=dt
 walk=lerp(walk,motion,1-Math.exp(-14*dt))
 stride+=dt*walk*7
 let id=current?.id??-1,t=0,blend=0,roar=0,up=0,smash=0,whip=0,charge=0,breath=0,power=0,spin=0,recoil=0
 if(current){
  t=current.t+=dt*current.speed;let duration=current.duration

  blend=span(t,0,.42,duration-.7,duration)
  if(id===0){
   up=span(t,0,.5,.52,.87);roar=span(t,.47,.92,2.11,3.26);power=roar*.61
   if(t>.53&&!current.sound){current.sound=true;voice();shake=.55;if(!current.cinematic)hit(id)}
  }else if(id===1){
   up=span(t,0,.72,.88,1.24);smash=span(t,.88,1.27,1.69,2.78);power=.28*up
   if(t>1.252&&!current.hit){current.hit=true;hit(id)}
  }else if(id===2){
   up=span(t,.05,.74,.84,1.45);whip=span(t,.82,1.53,1.73,3.19);spin=whip-.55*up;power=whip*.38
   if(t>.77&&!current.sound){tone('noise',128,1800,.9,.9,0,.38);current.sound=true}
   if(t>1.45&&!current.hit){current.hit=true;hit(id)}
  }else{
   charge=span(t,0,1.21,1.27,1.61);breath=span(t,1.21,1.47,2.7,3.11);power=clamp(charge+breath)
   recoil=span(t,1.23,1.47,1.49,1.86)
   if(t>1.22&&!current.sound){current.sound=true;tone('noise',2350,150,.67,.51);tone('sawtooth',92,38,.52,.18)}
   if(t>1.56&&!current.hit){current.hit=true;hit(id)}
  }
  if(t>=duration)current=null
 }
 let idle=(reduced?0:sin(clock*1.65))*(1-smash),cold=1-blend
 for(let n in J) J[n].rotation.set(0,0,0,'YXZ')
 let h=J.Hips,c=J.Chest,head=J.Skull,neck=J.Neck
 h.position.y=h.userData.rest.y+.15*walk*abs(cos(stride))-.787*smash-.12*whip
 c.rotation.x+=.012*idle-.157*roar+.5*smash+.086*whip+.048*breath-.117*charge+(id===1?-.173:.116)*up
 c.rotation.y+=.36*spin+.14*charge+.093*breath
 neck.rotation.x+=.018*idle-.32*roar-.15*charge+.12*breath-.29*smash
 head.rotation.y+=.2*blend-.38*breath-.14*charge+.033*idle+.148*roar*sin(4.52*t)-.44*spin+.103*breath
 head.rotation.x+=aimPitch*breath-.17*roar+.063*roar*sin(t*14)+.163*up*(id===0?1:0)-.18*recoil+.16*breath
 J.Jaw.rotation.x+=.021*(1+idle)+roar*(.66+.036*sin(clock*21))+.15*charge+.6*breath+.23*smash+.13*whip
 for(let s of [-1,1]){
  let side=s===1?'.L':'.R',a=J['Shoulder'+side],el=J['Elbow'+side],wr=J['Wrist'+side]
  a.rotation.z+=s*(.031*idle+.393*roar+.24*whip+.18*charge+.076*breath-.1*smash)
  a.rotation.x+=s*(.043*idle+.36*spin)+.15*roar+.19*breath+(id===1?-1.93*up-.59*smash:0)
  el.rotation.x+=-.23*roar-.26*charge-.23*whip+(id===1?-.48*up+.23*smash:0)
  wr.rotation.z+=s*(.29*roar+.11*whip)
  let crouch=.55*smash+.12*whip
  J['Hip'+side].rotation.x-=crouch;J['Knee'+side].rotation.x+=crouch*1.61;J['Ankle'+side].rotation.x-=crouch*.61
  const step=sin(stride)*s*walk*(1-smash)
  J['Hip'+side].rotation.x-=step*.53
  J['Knee'+side].rotation.x+=max(0,step)*.62
  J['Ankle'+side].rotation.x+=step*.18
  a.rotation.x+=.31*step*cold
  // Plant foot soles during the preset crouches, preserving the hand-edited stance.
  let thigh=J['Hip'+side],foot=J['Ankle'+side]
  thigh.position.copy(thigh.userData.rest)
  if(crouch>0){
   let shift=V(...B[foot.name].pivot).sub(figure.worldToLocal(foot.getWorldPosition(V())))
   thigh.position.addScaledVector(shift,blend)
  }
 }
 for(let i=0;i<10;i++){
  let o=J['Tail.0'+i],delay=t-i*.033
  o.rotation.y+=(reduced?0:.022*sin(clock*1.7-i*.49))+(id===2?(.053*span(delay,0,.66,.77,1.27)-([.68,.34,.18,.02,-.03,-.05,-.1,-.13,-.09,-.03][i])*span(delay,.82,1.42,1.55,3.13)):0)
  o.rotation.x+=(i===0?.235*smash+.044*whip:i===5?-.188*smash-.03*whip:0)
 }
 shake*=Math.exp(-dt*5);flash*=Math.exp(-dt*4.7)
 
 basalt.uniforms.heat.value=power;basalt.uniforms.pulse.value=flash
 gems.forEach((g,i)=>g.material.opacity=(i%2?.26:.48)+power*.74)
 fire.material.opacity=.035+.22*roar+power*.71;core.material.opacity=.13*roar+power
 let mouth=head.localToWorld(V(0,-.57,1.49))
 wave.visible=roar>.15
 if(wave.visible){let u=((t-.52)*1.96)%1;wave.position.copy(mouth);wave.lookAt(head.localToWorld(V(0,-.57,3)));wave.position.addScaledVector(wave.getWorldDirection(V()),u*2.4);wave.material.opacity=.29*roar*(1-u);wave.scale.setScalar(.21+2.17*u)}
 lava.visible=breath>.001;flare.material.opacity=0
 if(lava.visible){
  const v=beamPoint.clone().sub(mouth),l=v.length()*ease((t-1.21)/.35)
  lava.position.copy(mouth);lava.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())
  lava.scale.set(breath*1.7,l,breath*1.7)
  for(let o of stream){
   const a=o.geometry.attributes.position,b=o.userData.o
   for(let j=0;j<a.count;j++){
    let x=b[j*3],y=b[j*3+1],z=b[j*3+2],p=1+.21*sin(y*27-clock*35)+.19*cos(y*69+j*.7-clock*21)
    a.setXYZ(j,x*p+.07*sin(y*20-clock*22),y,z*p+.081*cos(y*22-clock*28))
   }a.needsUpdate=true
  }
  flare.position.copy(mouth).addScaledVector(v,l);flare.material.opacity=breath*1.66
  if(t>1.53&&t<2.96)puff(flare.position,Math.ceil(125*dt),3.56,.88)
 }
 debris(dt,clock)
}
