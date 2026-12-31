const $=id=>document.getElementById(id), T=THREE, V=(...p)=>new T.Vector3(...p)
const PI=Math.PI,{sin,cos,abs,min,max,pow,hypot}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t
function saved(k,d){try{return localStorage.getItem('pc.'+k)??d}catch{return d}}
function save(k,v){try{localStorage.setItem('pc.'+k,v)}catch{}}
let zh=saved('lang','en')==='zh', audioOn=saved('sound','1')!=='0',best=+saved('best','0')
let game, mode='menu', section='', tab=0
const tr=(en,cn)=>zh?cn:en,pad=n=>String(n).padStart(2,'0'),touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const paths={
 play:'M6 4l13 8-13 8Z', next:'M3 5h5l5 7-5 7H3l5-7Zm9 0h5l5 7-5 7h-5l5-7Z',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 lang:'M21.5 12a9.5 9.5 0 1 0-19 0 9.5 9.5 0 1 0 19 0M3 12h18M12 2.5q-8 9.5 0 19 8-9.5 0-19',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6', small:'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6',
 pause:'M5 4h5v16H5zm9 0h5v16h-5z', close:'M5 5l14 14M19 5 5 19',
 life:'M12 2 4 8l3 9 5 5 5-5 3-9Zm0 0L9 9l3 13 3-13Zm-8 6 5 1m6 0 5-1',
 trophy:'M6 3h12v5q0 6-6 8-6-2-6-8ZM6 6H2q0 6 5 6M18 6h4q0 6-5 6M12 16v5M7 21h10',
 roar:'M2 5l7-2 6 5-2 3-5-2 1 5 5 1-2 3-7-1-3 4m5-14 1 1M18 8q3 4 0 8m2-11q6 7 0 14',
 slam:'M5 4l4-2 6 2 3 4-2 5-8 1-4-4Zm4 1 1 4m3-3 1 3M1 12l5 5-4 1 8 3m13-10-5 6 4 1-8 3',
 sweep:'M2 9q2-5 11-5l-2-2 6 3-6 3 2-2Q-3 9 9 15q8 2 8-4l5 2-2 5-6 3-8-2Q0 16 2 9Zm5 5-2 4m6-3-1 5m5-6 2 5',
 magma:'M12 2c0 6-7 6-5 12q-3-1-3-5c-4 10 4 13 8 13s10-3 9-12l-3 3c1-6-3-8-6-11Zm0 10q7 8 0 10-6-2 0-10Z',
 heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z', boost:'M3 20 12 12 21 20M3 11l9-8 9 8', speed:'M14 2 4 14h7l-1 8 10-13h-7Z',
 retry:'M4 5v6h6M4 11a8 8 0 1 1 2 7'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'" '+(['play','next','pause'].includes(k)?'fill="currentColor"':'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"')+'/></svg>'
const powers=['roar','slam','sweep','magma']
function labels(){return tr(['Roar','Ground slam','Tail sweep','Magma burst'],['怒吼','重擊','掃尾','熔岩吐息'])}
const types=['warden','tick','rail','moth','lifter','ark']
function names(){return tr(['Ash-Warden','Core-Tick','Anvil Rail-Crawler','Frost-Moth','Gantry Lifter','Ironside Extraction Ark'],['灰燼哨兵','鑽核蜱','鐵砧軌道砲車','霜蛾旋翼機','龍門運輸艦','鐵甲號採掘方舟'])}
function label(id,html,title){
 let b=$(id);b.innerHTML=html
 if(title){b.title=title;b.setAttribute('aria-label',title)}
}
function localize(){
 document.documentElement.lang=zh?'zh-Hant':'en'
 label('story',tr('<strong>One beast. One planet. One life.</strong>The Empire has come for the crystals beneath your feet and the ones growing from your back.','<strong>巨獸與星球，同名，也同命。</strong>帝國盯上了卡爾德拉的礦藏。無論是腳下的晶脈，還是你背上的結晶，他們都想據為己有。'))
 label('start',icon('play')+tr('Start game','開始遊戲'))
 label('guide',icon('book')+tr('Field guide','戰地手冊'))
 label('lang',icon('lang')+tr('繁','EN'),tr('繁體中文','English'))
 label('sound',icon(audioOn?'sound':'mute'),audioOn?tr('Mute sound','關閉音效'):tr('Enable sound','開啟音效'))
 label('pause',icon('pause'),tr('Pause (Esc)','暫停 (Esc)'))
 label('full',icon(document.fullscreenElement?'small':'full'),document.fullscreenElement?tr('Exit full screen','離開全螢幕'):tr('Full screen','全螢幕'))
 $('full').hidden=!document.fullscreenEnabled
 $('record').hidden=!best;label('record',icon('trophy')+tr('BEST ','最高分 ')+best.toLocaleString())
 label('lifeLabel',tr('Shared life','共生生命值'));document.querySelector('.lifeIcon').innerHTML=icon('life')
 label('bossName',names()[5])
 label('keys','<span>W A S D</span> '+tr('Move','移動')+' &nbsp; <span>'+tr('SPACE','空白鍵')+'</span> '+tr('Hold to fire','按住連發'))
 labels().forEach((name,i)=>{let btn=$('p'+i);btn.querySelector('b').textContent=name;btn.title=name;btn.setAttribute('aria-label',name)})
 if(game)game.refresh()
 if(section)dialog(section)
}
function chirp(){audio();tone('sine',440,245,.115,.22,0,.004)}
$('lang').onclick=()=>{zh=!zh;save('lang',zh?'zh':'en');localize();chirp()}
$('sound').onclick=()=>{audioOn=!audioOn;save('sound',audioOn?'1':'0');if(bus)bus.gain.setTargetAtTime(audioOn?.53:0,ac.currentTime,.02);localize();chirp()}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
document.onfullscreenchange=()=>label('full',icon(document.fullscreenElement?'small':'full'),document.fullscreenElement?tr('Exit full screen','離開全螢幕'):tr('Full screen','全螢幕'))
function show(modeName){
 mode=modeName;section=''
 $('scrim').hidden=true;$('menu').hidden=mode!=='menu'
 $('world').hidden=$('hud').hidden=$('pause').hidden=mode==='menu'
 document.body.classList.toggle('playing',mode!=='menu')
 document.activeElement?.blur()
 if(mode==='menu')localize()
}
function saveScore(n){if(n>best){best=n;save('best',n)}}
function pause(){
 if(mode!=='play')return
 game.release();mode='paused';dialog('paused')
}
function resume(){show('play');game.resume();audio()}
function closePanel(){if(section==='guide'&&mode==='paused')dialog('paused');else if(mode==='menu')show('menu');else if(mode==='paused')resume()}
const button=(key,text,style='secondary')=>'<button id="'+key+'" class="'+style+'">'+text+'</button>'
function dialog(which){
 section=which;const el=$('panel'), data=game?.state||{}, w=data.wave+1
 $('scrim').hidden=false;el.className=which
 const close=button('close',icon('close'),'close')
 const title=(s,k='')=>(k?'<div class="kicker">'+k+'</div>':'')+'<h2 id="heading">'+s+'</h2>'
 const leave=button('home',tr('Main menu','回主選單'),'plain')
 if(which==='guide'){
  const skills=tr(['Stun the entire force, interrupt cannons and shake off attached Core-Ticks.','Crush nearby ground units. Get close before striking.','Sweep a wide circle, push enemies away and scatter incoming fire.','Hold for repeated shots. Auto-aim favors nearby miners. Select a target to focus fire.'],
   ['震暈全場敵軍，打斷蓄能中的砲擊，並震落身上的鑽核蜱。','重創身邊的地面部隊，靠近再出手。','橫掃四周、擊退敵人，同時清除附近的砲彈。','按住連射，優先瞄準附近採掘中的敵軍。點選目標可集中火力。'])
  const units=tr(['Plasma rifle infantry. Keep moving to evade their bolts.','Drills into the seams or your hide. Roar to break its grip.','Its railgun marks a firing line. Step aside or interrupt it.','Twin rotors, rapid fire. Target it with Magma burst.','Hovers over crystal seams and drains your life. Bring it down first.','A flying battleship. Dodge the cannon and strike while its core vents.'],
   ['配備電漿步槍。持續移動以避開射擊。','鑽入晶脈或附在你身上。怒吼能將牠震落。','軌道砲發射前會出現瞄準線。橫移或怒吼打斷。','雙旋翼快攻機。鎖定後以熔岩吐息擊落。','在晶脈上方吸取生命，優先擊落。','閃開主砲，趁核心散熱時反擊這艘巨型戰艦。'])
  el.innerHTML=close+title(tr('Field guide','戰地手冊'))+'<div class="tabs">'+[tr('Combat','戰鬥技巧'),tr('Imperial Corps','帝國採掘軍')].map((n,i)=>button('tab'+i,n,i===tab?'sel':'')).join('')+'</div>'+
  (tab?'<div class="units">'+units.map((text,i)=>'<div class="card"><img alt="" id="unit'+i+'"><h3>'+names()[i]+'</h3><p>'+text+'</p></div>').join('')+'</div>':
  '<p>'+tr('You and your planet share a name, Caldera, and one life bar. Defend both crystal seams for five waves. Walk over glowing shards to heal.','你和這顆星球都叫卡爾德拉，也共用一條生命值。守住兩處晶脈，抵禦五波攻勢。走近發光的碎晶即可回血。')+'</p><p>'+
  (touch?tr('Move with the left stick. Tap an enemy to fire and lock on. Use the four attack buttons on the right.','左側搖桿移動，點敵人鎖定射擊。右側四個按鈕可施展招式。'):tr('Move with WASD or arrows. Click an enemy to lock on and fire. Hold Space for repeated bursts. Use 1–4 for attacks and Esc to pause.','用 WASD 或方向鍵移動。點選敵人鎖定射擊，按住空白鍵連發。數字鍵 1–4 施展招式，Esc 暫停。'))+'</p><div class="rows">'+skills.map((text,i)=>'<div class="ability">'+icon(powers[i])+'<div><h3>'+(i+1)+' · '+labels()[i]+'</h3><p>'+text+'</p></div></div>').join('')+'</div>')
  ;[0,1].forEach(i=>$('tab'+i).onclick=()=>{tab=i;chirp();dialog('guide')})
  if(tab)portraits()
 }else if(which==='paused'){
  el.innerHTML=close+title(tr('Paused','暫停'),tr('WAVE ','第 ')+pad(w)+' / 05')+'<div class="stack">'+button('resume',icon('play')+tr('Resume','繼續遊戲'),'primary')+button('manual',icon('book')+tr('Field guide','戰地手冊'))+leave+'</div>'
  $('resume').onclick=resume;$('manual').onclick=()=>{tab=0;dialog('guide')}
 }else if(which==='upgrade'){
  const perks=tr(['Recover 35 life now.','Deal 20% more damage.','All attacks recharge 15% faster.'],['立即恢復 35 點生命。','所有攻擊傷害提高 20%。','所有招式冷卻縮短 15%。'])
  el.innerHTML=title(tr('Wave '+pad(w)+' cleared','第 '+w+' 波防守成功'),tr('SHARED LIFE  ','共生生命值  ')+Math.ceil(data.life)+' / 100')+
  '<p>'+tr('Choose a boon. Next wave · ','選擇一項恩賜，迎戰下一波。')+'<b>'+game.nextName()+'</b></p><div class="choices">'+
  ['heal','boost','speed'].map((key,i)=>button('perk'+i,icon(key)+'<b>'+tr(['Mend','Overheat','Quickening'],['修復','熔火','加速'])[i]+'</b><small>'+perks[i]+'</small>','choice')).join('')+'</div>'
  $('perk0').disabled=data.life>=100
  for(let i=0;i<3;i++)$('perk'+i).onclick=()=>{chirp();game.upgrade(i)}
 }else if(which==='error'){
  el.innerHTML=close+title(tr('Graphics unavailable','無法載入畫面'))+'<p>'+tr('Open in a browser with WebGL 2 enabled.','請用支援 WebGL 2 的瀏覽器開啟。')+'</p>'
 }else{
  const win=which==='won'
  el.innerHTML=title(win?tr('Caldera lives','卡爾德拉重生'):tr('Bond severed','共生連結中斷'),tr('WAVE ','波次 ')+pad(w)+' / 05  ·  '+data.score.toLocaleString()+tr(' PTS',' 分'))+
  '<p>'+(win?tr('The Ark falls silent. Deep beneath your feet, the planet answers your heartbeat.','方舟沉寂了。腳下的大地，再度與你的心跳共鳴。'):tr('The last crystal goes dark. The planet and its guardian fall together.','最後一顆結晶熄滅了。星球與守護獸一同倒下。'))+'</p><div class="stack">'+button('again',icon('retry')+(win?tr('Play again','再玩一次'):tr('Retry wave','重試本波')),'primary')+leave+'</div>'
  $('again').onclick=()=>{chirp();game.start(!win)}
 }
 if($('home'))$('home').onclick=()=>{chirp();game.release();show('menu')}
 if($('close')){$('close').onclick=closePanel;$('close').ariaLabel=tr('Close','關閉')}
 el.style.touchAction="pan-y";el.scrollTop=0;el.querySelector('button:enabled')?.focus({preventScroll:true})
}
const shots=[]
function portraits(){
 if(!shots.length){
  let renderer
  try{
   renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(440,260)
   const camera=new T.PerspectiveCamera(31,440/260,.05,100)
   for(const type of types){
    let scene=new T.Scene(),o=type==='ark'?makeArk():makeCorps(type)
    scene.add(o);lighting(scene)
    let box=new T.Box3().setFromObject(o),s=box.getSize(V()),c=box.getCenter(V())
    let dist=max(s.y*1.04+.31*s.z,.61*(s.x*.85+s.z*.67))*1.96
    camera.position.copy(c).addScaledVector(V(-.81,.44,1).normalize(),dist)
    camera.lookAt(c);renderer.render(scene,camera);shots.push(renderer.domElement.toDataURL())
   }
  }catch(e){console.warn(e)}finally{if(renderer){renderer.dispose();renderer.forceContextLoss()}}
 }
 types.forEach((_,i)=>{if(shots[i])$('unit'+i).src=shots[i];else $('unit'+i).hidden=true})
}
function lighting(scene){
 const sun=new T.DirectionalLight(0xffead7,2.1),edge=new T.DirectionalLight(0x7ddffc,1.25)
 sun.position.set(-10,19,6);edge.position.set(4,7,-10)
 scene.add(new T.HemisphereLight(0xffefe2,0x725a60,1.65),sun,edge)
}
$('start').onclick=()=>{
 chirp();$('loading').hidden=false;$('loading').textContent=tr('AWAKENING…','甦醒中…')
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{if(!game)game=initGame();game.start(false)}
  catch(e){console.error(e);show('menu');dialog('error')}
  $('loading').hidden=true
 }))
}
$('guide').onclick=()=>{chirp();tab=0;dialog('guide')}
$('pause').onclick=pause
$('scrim').onclick=e=>{if(e.target===$('scrim')&&section==='guide')closePanel()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',()=>pause())
document.onkeydown=e=>{
 if(e.code==='Escape'||e.code==='KeyP'){
  if(e.repeat)return
  if(mode==='play')pause();else closePanel()
  return
 }
 if(e.code==='Tab'&&section){
  let list=$('panel').querySelectorAll('button:enabled'),n=[...list].indexOf(document.activeElement)
  if(n<0||n===list.length-1&&!e.shiftKey||n===0&&e.shiftKey){e.preventDefault();list[e.shiftKey?list.length-1:0]?.focus()}
 }
 if(mode==='play'&&!(e.code==='Space'&&e.target.matches('button:focus-visible')))game.key(e,true)
}
document.onkeyup=e=>{if(mode==='play')game.key(e,false)}
powers.forEach((key,i)=>{
 let b=document.createElement('button');b.id='p'+i
 b.innerHTML='<i></i><span>'+icon(key)+'<em></em><kbd>'+(i+1)+'</kbd></span><b></b>'
 $('powers').append(b)
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);game.press(i,true)}
 b.onlostpointercapture=()=>game.press(i,false)
 b.onclick=e=>{if(!e.detail){game.press(i,true);game.press(i,false)}}
})
document.body.classList.toggle('touch',touch)
localize()
function embers(){
 const ctx=$('cinders').getContext('2d'),r=Math.random
 let dots=Array.from({length:86},()=>[r(),r(),r()]),last=0
 function draw(t){
  if(!section&&mode==='menu'&&t-last>33){
   last=t;let w=innerWidth,h=innerHeight
   if(ctx.canvas.width!==w||ctx.canvas.height!==h){ctx.canvas.width=w;ctx.canvas.height=h}
   ctx.clearRect(0,0,w,h)
   ctx.fillStyle='#ff9833';ctx.shadowColor='#ff4a0a';ctx.shadowBlur=2
   for(let [x,y,s] of dots){
    let v=(y+t*(s+.3)*.000046)%1
    ctx.globalAlpha=sin(v*PI)*(.64+.3*sin(t*.002+x*85))
    let a=x*w+v*56+sin(v*7+s*83)*23,b=h-v*h
    ctx.beginPath();ctx.ellipse(a,b,s*1.55+.32,s*s*3.4+.55,.48,0,2*PI);ctx.fill()
   }
  }
  requestAnimationFrame(draw)
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(draw)
}
embers()
// Cut fine chips and scratches into the solid letter faces.
let specks='',pr=421
function fleck(){pr=(pr*16807)%2147483647;return pr/2147483647}
for(let i=0;i<2600;i++){
 let x=~~(fleck()*588),y=~~(47+127*Math.sqrt(fleck())),s=(.28+fleck()**7*1.8).toFixed(2)
 specks+='M'+x+' '+y+'l'+s+' -'+s+'v'+s+'Z'
}
$('speck').setAttribute('d',specks)
