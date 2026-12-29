import type { World } from '../view/renderer.ts'
import { clamp, dist2, mix, smooth } from './math.ts'
import type { Station } from './network.ts'
import { atPlatform, lateNotice, onBoard, type Bulletin } from './announcements.ts'
import { PublicAddress } from './pa.ts'

interface Band { f:BiquadFilterNode, gain:GainNode }
export class Soundscape {
  world:World
  context?:AudioContext
  master?:GainNode
  buffer?:AudioBuffer
  beds:Band[]=[]
  motor?:OscillatorNode
  motorGain?:GainNode
  private valve?:{gain:GainNode, sources:AudioScheduledSourceNode[],start:number}
  platformSpeech=true
  subtitles=true
  pa?:PublicAddress
  private channel=''
  private due=0
  private checkAt=0
  private lastTrain=''
  private delayBand=-1
  private called=-1
  on=false
  speech=true
  volume=.44
  nextJoint=0
  nextHorn=0
  nextGate=0
  lastStrike=0
  lastArrival=-1
  lastApproach=''
  shut=''
  observed=-1
  nextTick=0
  quiet=false
  lastEerie=false
  crossing=false
  constructor(world:World){
    this.world=world
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){this.pa?.stop();this.releaseHorn(true)}
    })
  }
  private start(){
    const c=this.context=new AudioContext()
    const bus=this.master=c.createGain()
    this.pa=new PublicAddress(c,bus)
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
  async toggle(ring=true){
    if(!this.context)this.start()
    const c=this.context!
    this.on=!this.on
    this.master!.gain.setTargetAtTime(this.on?this.volume:0,c.currentTime,.066)
    if(!this.on){
      this.releaseHorn(true)
      this.pa!.stop();this.channel=''
    }else{
      if(ring)this.bell()
      if(c.state!=='running')try{await c.resume()}catch(error){this.on=false;this.releaseHorn(true);throw error}
    }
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
    if(this.valve)return
    const gain=loudness*(this.quiet?.38:1)
    for(const f of [327,391]){
      this.pulse(f,.974,.119*gain,0,'triangle',f*.982)
      this.pulse(f*2,.73,.038*gain,.051,'sine',f*1.97)
    }
    this.hiss(961,1.07,.054*gain)
  }
  get blowing(){return !!this.valve}
  // A single valve stays open while any cab input is down. Both trumpets
  // share the envelope so key repeat cannot stack voices or reset the attack.
  pressHorn(){
    if(this.valve||!this.context||!this.on)return
    const c=this.context,t=c.currentTime,band=c.createBiquadFilter(),gain=c.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.97,t+.051)
    gain.gain.setTargetAtTime(.78,t+.055,.103)
    gain.connect(this.master!)
    const air=c.createBufferSource(),breath=c.createGain()
    air.buffer=this.buffer!;air.loop=true
    band.type='bandpass';band.frequency.value=1120;band.Q.value=.96
    breath.gain.setValueAtTime(.075,t);breath.gain.setTargetAtTime(.022,t+.051,.11)
    air.connect(band).connect(breath).connect(gain);air.start(t)
    const sources:AudioScheduledSourceNode[]=[air]
    for(const f of [326,391.5]){
      for(const h of [1,2]){
        const o=c.createOscillator(),a=c.createGain()
        o.type=h===1?'triangle':'sine'
        o.frequency.setValueAtTime(f*h*.96,t)
        o.frequency.setTargetAtTime(f*h,t,.026)
        a.gain.value=h===1?.129:.035
        o.connect(a).connect(gain);o.start(t+(f===326?0:.017))
        sources.push(o)
      }
    }
    this.valve={gain,sources,start:t}
    this.nextHorn=t+12
  }
  releaseHorn(cancel=false){
    if(!this.valve)return
    const {gain,sources,start}=this.valve,now=this.context!.currentTime
    const t=cancel?now:Math.max(start+.263,now)
    this.valve=undefined
    if(cancel)gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0,t,cancel?.012:.046)
    for(const source of sources){
      if(source instanceof OscillatorNode)source.frequency.setTargetAtTime(source.frequency.value*.976,t,.06)
      source.stop(t+(cancel?.077:.254))
    }
    this.nextHorn=t+6
  }
  private station(){
    const rig=this.world.camera
    if(rig.platform)return rig.platform.st
    if(rig.mode==='free'&&rig.station&&rig.distance<237&&dist2(rig.station,rig.center)<96**2)return rig.station
  }
  private platformMessage(st:Station){
    const {camera:rig,sim}=this.world
    const rows=sim.board(st,7)
    const face=rig.platform?.st===st&&st.platform(rig.platform.lane)
    // Prefer the next departure on the platform being visited. The audible
    // track number comes from the dispatch board, never the model lane.
    const row=rows.find(r=>r.platform===face&&r.wait>4&&r.wait<180)||rows.find(r=>r.wait>4)
    return {item:atPlatform(st,row),key:row?[row.train.id,row.number,row.road,row.headsign].join('/'):'safety',wait:row?.wait}
  }
  private play(item:Bulletin,sample=''){
    const t=this.context!.currentTime
    this.due=t+9
    this.pa!.subtitles=this.subtitles
    void this.pa!.play(item,this.volume,sample)
  }
  listen(sample='',platform=false){
    if(!this.on)return false
    const {camera:rig,net}=this.world,t=rig.train
    const st=this.station()
    if(sample){
      // Clearly marked listening examples. No timetable or train is altered.
      if(this.pa!.sample===sample){this.pa!.stop();return true}
      const station=net.byCode[sample==='be'?'BFBMZ':sample==='fr'?'FLE':sample==='de'?'DAH':'DT']
      if(!station)return false
      if(platform){this.play(this.platformMessage(station).item,sample);return true}
      const op=sample==='be'?'NMBS · SNCB':sample==='fr'?'SNCF':sample==='de'?'DB':'NS'
      const line=net.services.find(q=>q.operator===op)||net.services.find(q=>q.operator.includes(op))!
      const example={line,number:op,delay:900}
      this.play(sample==='de'?lateNotice(example)!:onBoard(example,station),sample)
    }else if(!this.world.frozen&&rig.inside&&this.speech&&t.model!=='CARGO'&&!(rig.mode==='seat'&&rig.quiet)){
      this.channel='t'+t.id;this.called=t.stops
      this.play(lateNotice(t)||onBoard(t,t.next))
      this.lastApproach=t.next.code+t.stops
      this.delayBand=Math.floor(t.delay/300)
    }else if(!this.world.frozen&&st&&this.platformSpeech){
      this.channel='p'+st.code+(rig.platform?.lane??'')
      const {item,key}=this.platformMessage(st)
      this.lastTrain=key;this.play(item)
    }else return false
    return true
  }
  private announce(t:number,muted:boolean){
    const {camera:rig}=this.world,tr=rig.train,pa=this.pa!
    if(document.hidden){pa.stop();return}
    if(pa.preview)return
    const station=this.platformSpeech&&!rig.inside?this.station():undefined
    const cabin=rig.inside&&!this.quiet&&this.speech&&tr.model!=='CARGO'&&!tr.finished
    const id=cabin?'t'+tr.id:station?'p'+station.code+(rig.platform?.lane??''):''
    if(this.channel!==id){
      pa.stop()
      this.channel=id;this.lastTrain=this.lastApproach='';this.delayBand=-1
      this.called=tr.stops;this.due=t+.84;this.checkAt=0
    }
    if(muted||!this.volume){pa.stop();return}
    if(!id||this.blowing||t<this.checkAt)return
    this.checkAt=t+.18
    if(station){
      if(t<this.due||pa.current)return
      const {item,key,wait}=this.platformMessage(station)
      this.checkAt=t+2
      if(key===this.lastTrain||wait!==undefined&&wait>240&&this.lastTrain)return
      this.play(item);this.lastTrain=key;this.due=t+16
      return
    }
    if(this.called!==tr.stops){
      this.called=tr.stops
      // At high time scales let an in-progress approach finish instead
      // of piling older arrivals up behind the next station.
      if(!pa.current&&tr.calling&&t>=this.due-3){this.play(onBoard(tr,tr.from,true));return}
    }
    if(t<this.due||pa.current)return
    const late=lateNotice(tr),band=Math.floor(tr.delay/300)
    if(!late)this.delayBand=-1
    else if(band>this.delayBand){
      this.delayBand=band;this.play(late);return
    }
    const key=tr.next.code+tr.stops
    if(key!==this.lastApproach&&(!this.lastApproach||tr.departed&&(tr.pos>32||tr.distanceToStop<264))){
      this.lastApproach=key
      this.play(onBoard(tr,tr.next))
    }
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
    const gate=this.world.roads.gate
    if(!mute&&gate.alarm&&(!inside||!tr.underground)&&t>this.nextGate&&rig.distance<253&&dist2(gate.center,rig.center)<154**2){
      const gain=.091*muffled*(1-smooth(37,180,Math.sqrt(dist2(gate.center,rig.center))))
      this.pulse(1286,.304,gain,0,'sine',1271)
      this.pulse(2267,.18,gain*.4)
      this.nextGate=t+.332
    }
    this.master!.gain.setTargetAtTime(this.pa?.preview&&!document.hidden?this.volume:mute?0:this.volume*(.2+.8*horizon),t,.11)
    const levels=[(.046+w.wind*.32)*muffled*(1-.85*Number(rig.nightCab)),w.rain*.141*muffled,env*.376,env*.117,w.odd?.529:.012]
    const freqs=[97+177*w.wind+21*Math.sin(t*.7),2343,89+motion*148,561+motion*986,78+Math.sin(t)*6]
    this.beds.forEach(({f,gain},i)=>{
      f.frequency.setTargetAtTime(freqs[i],t,.25)
      gain.gain.setTargetAtTime(levels[i]*(this.pa?.current?.46:1),t,.17)
    })
    this.motor!.frequency.setTargetAtTime(54+motion*172+Math.sin(t*2)*.85,t,.08)
    this.motorGain!.gain.setTargetAtTime(env*(this.pa?.current?.017:.035),t,.17)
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
        if(w.odd||!inside&&!this.channel)this.bell(w.odd)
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
    this.announce(t,mute)
    if(t>this.nextHorn&&tr.departed&&tr.pos>72&&tr.pos<136&&volume>.2){
      this.horn(.49*volume)
      this.nextHorn=t+59
    }
  }
}
