// Adapted from Window Playing IX. Real-time filtered effects, no audio files.
let ac,bus,hiss
function audio(){
 if(!audioOn||!window.AudioContext)return
 if(!ac){
  ac=new AudioContext();let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-13;limiter.ratio.value=8;limiter.connect(ac.destination)
  bus=ac.createGain();bus.gain.value=.53;bus.connect(limiter)
  hiss=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);let d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 if(ac.state==='suspended')ac.resume()
}
function tone(type,f,g,d,vol,delay=0,attack=.03){
 if(!ac||!audioOn)return
 let t=ac.currentTime+delay,node,env=ac.createGain(),freq
 if(type==='noise'){
  node=ac.createBufferSource();node.buffer=hiss;let filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=2.9;freq=filter.frequency;node.connect(filter);filter.connect(env)
 }else{
  node=ac.createOscillator();node.type=type;freq=node.frequency;node.connect(env)
 }
 freq.setValueAtTime(f,t);freq.exponentialRampToValueAtTime(g,t+d)
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+d)
 env.connect(bus);node.start(t);node.stop(t+d+.05)
}
function boom(v=1){tone('sine',129,24,1.4,.97*v,0,.003);tone('noise',1300,48,2.4,1.54*v,0,.013);tone('noise',4400,240,.78,.38*v,.05)}
function voice(){for(let f of [54,83,110,163,274])tone('sawtooth',f*1.47,f*.52,2.28,.164,.01,.27);tone('noise',578,166,2.25,.79,.01,.32);tone('noise',3030,541,1.94,.23,.08,.34)}
