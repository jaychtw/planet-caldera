// Play all five waves in Chromium. Hook the update loop only in the in-memory
// test copy, keeping the downloadable game free of test controls.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const source=fs.readFileSync(path.resolve(__dirname,'../Planet-Caldera.html'),'utf8')
const tick='requestAnimationFrame(frame)\nreturn {state'
assert.ok(source.includes(tick))
const testBuild = source.replace(tick,`
window.sim={
  enemies, held, hero, cool, press, draw, shots, spawn,
  get target(){return focus},
  advance(seconds){
   for(let n=0;n<Math.round(seconds*60)&&mode==='play';n++)step(1/60)
  },
  renderOff(){renderer.render=()=>{}}
}
return {state`)
async function campaign(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
   args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try {
  const page=await browser.newPage({viewport:{width:660,height:380}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setContent(testBuild)
  const result=await page.evaluate(()=>{
   const ok=(condition,why)=>{if(!condition)throw Error(why)}
   audioOn=false
   game=initGame()
   game.start(false)
   sim.advance(1)
   sim.draw()
   sim.advance(3)
   sim.draw()
   ok(sim.enemies.length===3,'landing party')
   pause()
   let x=sim.enemies[0].o.position.x
   sim.advance(.8)
   ok(mode==='paused'&&sim.enemies[0].o.position.x===x,'pause')
   $('resume').click()
   sim.renderOff()
   sim.advance(40)
   ok(mode==='lost'&&game.state.life===0,'idle defeat')
   $('again').click()
   ok(mode==='play'&&game.state.score===0&&game.state.life===100,'retry')
   let wins=[],used=new Set(),units=new Set(),charges=0,visible=false
   for(let w=0;w<5;w++){
    ok(game.state.wave===w,'wave sequence')
    sim.press(3,true)
    let seconds=0
    for(let i=0;i<1200&&mode==='play';i++){
     let x=sim.hero.x
     if(x>8||i===0){sim.held.delete('KeyD');sim.held.add('KeyA')}
     if(x< -9){sim.held.delete('KeyA');sim.held.add('KeyD')}
     const near=d=>sim.enemies.some(e=>e.o.position.distanceTo(sim.hero)<d)
     const danger=sim.enemies.some(e=>e.charge>0||e.latch)
     for(const e of sim.enemies) {
      units.add(e.type)
      ok(e.o.position.toArray().every(Number.isFinite),'enemy transform')
      if(e.boss&&e.charge)charges++
      if(e.boss&&e.vent>0)visible=true
     }
     const choice=[danger,near(8),near(11)].findIndex((v,k)=>v&&sim.cool[k]<.02)
     if(choice>=0){sim.press(choice,true);sim.press(choice,false)}
     sim.advance(.1);seconds+=.1
     sim.cool.forEach((c,j)=>{if(c>0)used.add(j)})
    }
    wins.push([w+1,+seconds.toFixed(1),mode,game.state.life,game.state.score])
    if(w<4){
     ok(mode==='upgrade','expected upgrade '+JSON.stringify(wins))
     $('perk'+(1+w%2)).click()
    }
   }
   ok(mode==='won','expected victory '+JSON.stringify(wins))
   ok(used.size===4&&units.size===6&&charges&&visible,'units, moves and Ark phases')
   $('again').click()
   ok(game.state.wave===0&&game.state.score===0&&game.state.haste===1,'fresh run')
   sim.advance(2.5)
   let tick=sim.spawn(1,sim.hero.x,sim.hero.z+.6)
   tick.id=3
   sim.advance(.2)
   ok(tick.latch&&sim.target!==tick,'attached tick does not rotate auto-aim')
   sim.press(0,true)
   sim.advance(.4)
   ok(!tick.latch&&tick.stun>0,'roar detaches the miner')
   pause();$('home').click()
   ok(mode==='menu','return to menu')
   return wins
  })
  assert.deepEqual(errors,[])
  console.table(result)
  console.log('PASS — campaign, enemy types, abilities, pause, loss, retry, upgrades, cannon, victory and replay')
 }finally{await browser.close()}
}
campaign().catch(err=>{console.error(err);process.exitCode=1})
