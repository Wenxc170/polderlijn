import type { World } from '../view/renderer.ts'
import { clamp, dist2, mix, smooth } from './math.ts'
import type { Station } from './network.ts'

interface Band { f:BiquadFilterNode, gain:GainNode }
export class Soundscape {
  world:World
  context?:AudioContext
  master?:GainNode
  buffer?:AudioBuffer
  beds:Band[]=[]
  motor?:OscillatorNode
  motorGain?:GainNode
  on=false
  speech=true
  volume=.44
  nextJoint=0
  nextHorn=0
  lastStrike=0
  lastArrival=-1
  lastApproach=''
  shut=''
  observed=-1
  nextTick=0
  quiet=false
  lastEerie=false
  crossing=false
  constructor(world:World){this.world=world}
  private start(){
    const c=this.context=new AudioContext()
    const bus=this.master=c.createGain()
    bus.gain.value=.0001
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-16
    limiter.knee.value=10
    limiter.ratio.value=5
    limiter.attack.value=.003
    limiter.release.value=.214
    bus.connect(limiter);limiter.connect(c.destination)
    const buffer=this.buffer=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    for(const [freq,q] of [[238,.89],[2950,.5],[113,.93],[881,1.22],[77,2.2]]){
      const src=c.createBufferSource(),f=c.createBiquadFilter(),gain=c.createGain()
      src.buffer=buffer;src.loop=true
      f.type='bandpass';f.frequency.value=freq;f.Q.value=q
      gain.gain.value=.0001
      src.connect(f).connect(gain).connect(bus)
      src.start(0,Math.random()*3)
      this.beds.push({f,gain})
    }
    const o=this.motor=c.createOscillator(),g=this.motorGain=c.createGain()
    o.type='triangle';o.frequency.value=113;g.gain.value=.0001
    o.connect(g).connect(bus);o.start()
  }
  async toggle(){
    if(!this.context)this.start()
    const c=this.context!
    if(c.state==='suspended')await c.resume()
    this.on=!this.on
    this.master!.gain.setTargetAtTime(this.on?this.volume:0,c.currentTime,.066)
    if(!this.on)window.speechSynthesis?.cancel()
    else this.bell()
  }
  private pulse(freq:number,duration:number,gain:number,wait=0,wave:OscillatorType='sine',end=freq){
    if(!this.on)return
    const c=this.context!,t=c.currentTime+wait
    const o=c.createOscillator(),a=c.createGain()
    o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.linearRampToValueAtTime(end,t+duration)
    a.gain.setValueAtTime(.0001,t)
    a.gain.exponentialRampToValueAtTime(Math.max(gain,.0002),t+Math.min(.06,duration*.15))
    a.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.connect(a).connect(this.master!);o.start(t);o.stop(t+duration+.1)
  }
  private hiss(freq:number,duration:number,strength:number,wait=0,q=1){
    if(!this.on)return
    const c=this.context!,t=c.currentTime+wait
    const src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain()
    src.buffer=this.buffer!;src.loop=true
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.exponentialRampToValueAtTime(Math.max(strength,.0002),t+Math.min(.055,duration/5))
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    src.connect(filter).connect(amp).connect(this.master!)
    src.start(t,Math.random()*2.1);src.stop(t+duration+.12)
  }
  bell(odd=false){
    for(const i of [0,1]){
      const f=odd?685-i*178:740+i*191
      this.pulse(f,1.03,.086,i*.225,'sine',odd?f-77:f)
      this.pulse(f*2.004,.48,.023,i*.225)
    }
  }
  horn(loudness=.8){
    const gain=loudness*(this.quiet?.38:1)
    for(const f of [327,391]){
      this.pulse(f,.974,.119*gain,0,'triangle',f*.982)
      this.pulse(f*2,.73,.038*gain,.051,'sine',f*1.97)
    }
    this.hiss(961,1.07,.054*gain)
  }
  announce(st:Station,arrived:boolean){
    if(!this.on||this.quiet||!this.speech)return
    const synth=window.speechSynthesis
    if(!synth)return
    const voices=synth.getVoices().filter(v=>v.localService)
    const local=voices.find(v=>v.lang.toLowerCase()===st.language+'-'+st.country.toLowerCase())||
      voices.find(v=>v.lang.startsWith(st.language))
    const voice=local||voices.find(v=>v.lang.startsWith('zh'))||voices.find(v=>v.lang.startsWith('en'))
    if(!voice||synth.speaking)return
    const intros:Record<string,string[]>={nl:['Volgende station, ','Station '],fr:['Prochain arrêt, ','Nous arrivons à, '],
      de:['Nächster Halt, ','Ankunft in, '],zh:['下一站，','列车已到达，'],en:['Next stop, ','Now arriving at, ']}
    const intro=intros[voice.lang.slice(0,2)][arrived?1:0]
    const say=new SpeechSynthesisUtterance(intro+st.name)
    say.voice=voice;say.lang=voice.lang;say.volume=this.volume*.59;say.rate=.94
    synth.speak(say)
  }
  update(){
    if(!this.on)return
    const {camera:rig,sim}=this.world,w=sim.weather,c=this.context!,t=c.currentTime
    if(t<this.nextTick)return
    this.nextTick=t+.055
    const inside=rig.inside
    this.quiet=rig.mode==='seat'&&rig.quiet
    const tr=rig.train,quiet=this.quiet?.47:1
    const horizon=1-smooth(460,3100,rig.distance)
    const muffled=inside?.42:1
    const distance=Math.sqrt(dist2(tr.pose(),rig.center))
    let volume=inside?1:1-smooth(35,270,distance),velocity=tr.kmh
    if(!inside){
      for(const train of this.world.trains.seen){
        const d=Math.sqrt(dist2(train.pose(),rig.center))
        const level=(1-smooth(14,232,d))*clamp(train.kmh/80)
        if(level>volume*clamp(velocity/80)){volume=level;velocity=train.kmh}
      }
    }
    const motion=clamp(velocity/112)
    const env=volume*motion*(rig.nightCab?1.4:1)*quiet
    const mute=document.hidden||this.world.frozen
    this.master!.gain.setTargetAtTime(mute?0:this.volume*(.2+.8*horizon),t,.11)
    const levels=[(.046+w.wind*.32)*muffled*(1-.85*Number(rig.nightCab)),w.rain*.141*muffled,env*.376,env*.117,w.odd?.529:.012]
    const freqs=[97+177*w.wind+21*Math.sin(t*.7),2343,89+motion*148,561+motion*986,78+Math.sin(t)*6]
    this.beds.forEach(({f,gain},i)=>{
      f.frequency.setTargetAtTime(freqs[i],t,.25)
      gain.gain.setTargetAtTime(levels[i],t,.21)
    })
    this.motor!.frequency.setTargetAtTime(54+motion*172+Math.sin(t*2)*.85,t,.08)
    this.motorGain!.gain.setTargetAtTime(env*.035,t,.17)
    if(velocity>6&&t>this.nextJoint&&volume>.04){
      this.hiss(493,.091,.239*env)
      this.hiss(297,.131,.238*env,.084)
      this.pulse(143,.111,.048*env)
      this.nextJoint=t+clamp(28/velocity,.19,1.777)
    }
    if(this.lastStrike!==w.lightning){
      this.hiss(64,3.9,1.4,.54,.84)
      this.hiss(131,2.7,.925,.73)
      this.lastStrike=w.lightning
    }
    if(w.odd&&!this.lastEerie){
      this.bell(true)
      this.pulse(94,3.53,.15,.77,'sine',66)
    }
    this.lastEerie=w.odd
    const crossing=inside&&w.midnightPass>0&&w.midnightPass<48
    if(crossing&&!this.crossing){
      this.hiss(667,4.76,.203*quiet,.4,.61)
      this.pulse(388,3.31,.099*quiet,.27,'sine',343)
      this.pulse(581,4.26,.052*quiet,.28,'sine',503)
    }
    this.crossing=crossing
    if(this.observed!==tr.id){
      this.observed=tr.id;this.lastArrival=tr.stops;this.lastApproach=''
    }
    if(this.lastArrival!==tr.stops){
      if(volume>.23){
        this.hiss(2643,1.68,.167*quiet*volume)
        this.bell(w.odd)
        if(inside)this.announce(tr.from,true)
      }
      this.lastArrival=tr.stops
    }
    const doors=tr.id+'-'+tr.callTime
    if(!mute&&tr.calling&&tr.model!=='CARGO'&&this.shut!==doors){
      const dt=sim.readyIn(tr)
      if(dt<=6.2){
        this.shut=doors
        if(dt>.3&&volume>.21){
          const level=quiet*volume*(inside?.78:1)
          for(let j=0;j<4;j++)this.pulse(1321,.173,.041*level,j*.216,'sine',1314)
          this.hiss(874,.644,.111*level,.578)
          this.hiss(251,.196,.173*level,1.114)
          this.pulse(126,.132,.053*level,1.16,'sine',83)
        }
      }
    }
    const key=tr.next.code+tr.stops
    if(tr.distanceToStop<264&&key!==this.lastApproach&&inside&&!tr.atStation){
      this.lastApproach=key
      this.bell(w.odd)
      this.announce(tr.next,false)
    }
    if(t>this.nextHorn&&tr.departed&&tr.pos>72&&tr.pos<136&&volume>.2){
      this.horn(.49*volume)
      this.nextHorn=t+59
    }
  }
}
