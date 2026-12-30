import { type Bulletin, type Sentence, stageName, voices } from './announcements.ts'
import { unpackVoices, type VoiceBank } from './voiceContainer.ts'
declare const __FIELD_NC__:boolean

type Cue={buffer:AudioBuffer,start:number,duration:number,rate:number,field:boolean}
const loaders={
  g0:()=>import('../data/voices-g0.json'),
  g1:()=>import('../data/voices-g1.json'),
  g2:()=>import('../data/voices-g2.json'),
  g3:()=>import('../data/voices-g3.json'),
  g4:()=>import('../data/voices-g4.json'),
  g5:()=>import('../data/voices-g5.json'),
  g6:()=>import('../data/voices-g6.json'),
  g7:()=>import('../data/voices-g7.json'),
  g8:()=>import('../data/voices-g8.json'),
  g9:()=>import('../data/voices-g9.json'),
  ga:()=>import('../data/voices-ga.json'),
  gb:()=>import('../data/voices-gb.json'),
  gc:()=>import('../data/voices-gc.json'),
  gd:()=>import('../data/voices-gd.json'),
  ge:()=>import('../data/voices-ge.json'),
  gf:()=>import('../data/voices-gf.json'),
  gp:()=>import('../data/voices-gp.json'),
  nl:()=>import('../data/voices-nl.json'),vl:()=>import('../data/voices-vl.json'),
  fr:()=>import('../data/voices-fr.json'),de:()=>import('../data/voices-de.json'),
  du:()=>import('../data/voices-du.json'),
  fx:()=>import('../data/voices-fx.json'),
  nc:()=>__FIELD_NC__?import('../data/voices-nc.json'):Promise.reject(new Error('Optional recording disabled'))
}
type Source=keyof typeof loaders
const banks=new Map<Source,Promise<VoiceBank>>()
const blocks=new Map<string,Promise<AudioBuffer>>()
let decoder:OfflineAudioContext|undefined

// Inline builds never contact the network. The development server can
// still serve the original JSON, while Pages returns a local asset URL.
async function loadBank(voice:Source):Promise<VoiceBank>{
  const {__polderBytes:bytes,__polderPack:inline}=globalThis as {
    __polderBytes?:(key:string)=>Promise<Uint8Array>
    __polderPack?:(key:string)=>Promise<VoiceBank>
  }
  if(bytes)return unpackVoices(await bytes('pa-'+voice))
  if(inline)return inline('pa-'+voice)
  const value:VoiceBank|string=(await loaders[voice]()).default
  if(typeof value!=='string')return value
  const response=await fetch(value)
  if(!response.ok)throw Error('Speech bank '+voice+' unavailable')
  return unpackVoices(new Uint8Array(await response.arrayBuffer()))
}
function base64(text:string){
  const typed=Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if(typed.fromBase64)return typed.fromBase64(text)
  const decoded=atob(text),bytes=new Uint8Array(decoded.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=decoded.charCodeAt(i)
  return bytes
}
async function cue(id:string):Promise<Cue>{
  const voice=id.slice(0,2) as Source
  let request=banks.get(voice)
  if(!request){
    request=loadBank(voice)
    banks.set(voice,request)
    request.catch(()=>banks.delete(voice))
  }
  const {index,data,rate}=await request
  const [part,start,frames]=index[id],key=voice+part
  let buffer=blocks.get(key)
  if(buffer)blocks.delete(key)
  else{
    // Small independent 12 kHz mono blocks, decoded only on first use.
    decoder??=new OfflineAudioContext(1,1,12000)
    const bytes=typeof data==='function'?data(part):base64(data[part])
    buffer=decoder.decodeAudioData(bytes.buffer)
    buffer.catch(()=>blocks.delete(key))
  }
  blocks.set(key,buffer)
  if(blocks.size>9)blocks.delete(blocks.keys().next().value!)
  const audio=await buffer
  if(audio.duration<(start+frames)*.01-.025)throw Error('Incomplete announcement block')
  return {buffer:audio,start:start*.01,duration:frames*.01,rate,field:voice==='fx'||voice==='nc'}
}

export class PublicAddress {
  private stamp=0
  private nodes:AudioScheduledSourceNode[]=[]
  private timer=0
  private gain?:GainNode
  private native=false
  private caption=document.getElementById('broadcast')!
  private line?:Sentence
  private ctx:AudioContext
  private output:GainNode
  private rooms:AudioBuffer[]=[]
  subtitles=true
  current?:Bulletin
  private door?:AudioBufferSourceNode
  private doorToken=0
  async frenchDoors(){
    const token=++this.doorToken,c=this.ctx
    const at=c.currentTime
    const effect=await cue('fx:doorFR').catch(()=>null)
    if(!effect||this.doorToken!==token||c.currentTime-at>.78||document.hidden)return
    const level=c.createGain(),src=c.createBufferSource()
    this.door=src;src.buffer=effect.buffer
    level.gain.value=this.current?.18:.53
    src.connect(level).connect(this.output);src.start()
  }
  stopDoors(){
    this.doorToken++;this.door?.stop();this.door=undefined
  }
  constructor(ctx:AudioContext,bus:GainNode){
    this.ctx=ctx;this.output=bus
  }
  stop(){
    if(!this.current)return
    this.stamp++
    this.current=undefined;this.line=undefined
    window.clearTimeout(this.timer)
    this.sync()
    const t=this.ctx.currentTime
    this.gain?.gain.setTargetAtTime(0,t,.012)
    for(const source of this.nodes)source.stop(t+.066)
    this.nodes.length=0
    if(this.native){window.speechSynthesis?.cancel();this.native=false}
  }
  sync(){
    const item=this.current,el=this.caption,line=this.line
    el.hidden=!this.subtitles||!line
    if(!item||!line)return
    el.dataset.zone=item.zone
    el.dataset.stage=item.stage
    el.querySelector('b')!.textContent=(item.zone==='cabin'?'车内':'站台')+' · '+stageName[item.stage]
    el.querySelector('small')!.textContent=[item.number,line.voice==='vl'?'NL':line.voice.toUpperCase()].filter(Boolean).join(' · ')
    const p=el.querySelector('span')!
    p.lang=voices[line.voice]
    p.textContent=line.text
  }
  // One loudspeaker per bulletin. The early reflections are closer
  // together in the carriage than under a platform canopy.
  private echo(hall:boolean){
    const c=this.ctx,ix=Number(hall)
    let response=this.rooms[ix]
    if(!response){
      const hz=c.sampleRate
      const seconds=hall?.77:.32
      response=this.rooms[ix]=c.createBuffer(1,Math.ceil(hz*seconds),hz)
      const ir=response.getChannelData(0)
      let seed=7312,power=0
      for(let i=Math.round(hz*(hall?.019:.008));i<ir.length;i++){
        seed=Math.imul(seed,1664525)+1013904223|0
        const amp=(seed/2147483648)*Math.exp(-5.8*i/ir.length)
        ir[i]=amp;power+=amp*amp
      }
      const k=(hall?.55:.348)/Math.sqrt(power)
      for(let i=0;i<ir.length;i++)ir[i]*=k
      ir[0]=hall?.83:.909
      ir[Math.round(hz*(hall?.032:.011))]+=.213
      ir[Math.round(hz*(hall?.058:.019))]-=.146
      ir[Math.round(hz*(hall?.082:.031))]+=.117
    }
    const room=c.createConvolver()
    room.normalize=false;room.buffer=response
    return room
  }
  private speaker(bus:AudioNode,hall:boolean){
    const cone=this.ctx.createBiquadFilter(),room=this.echo(hall)
    cone.type='peaking';cone.frequency.value=hall?1460:1240
    cone.Q.value=1.08;cone.gain.value=hall?3.55:3
    cone.connect(room).connect(bus)
    return cone
  }
  private insert(bus:AudioNode){
    const body=this.ctx.createBiquadFilter(),edge=this.ctx.createBiquadFilter()
    body.type='lowshelf';body.frequency.value=350;body.gain.value=-3.9
    edge.type='highshelf';edge.frequency.value=1190
    edge.gain.value=4.2
    body.connect(edge).connect(bus)
    return body
  }
  private chime(item:Bulletin,bus:AudioNode,recording?:Cue){
    const c=this.ctx,t=c.currentTime+.024
    if(recording){
      const src=c.createBufferSource()
      src.buffer=recording.buffer
      // Start the sentence over the fading bell, keeping its original attack.
      const lead=Math.min(recording.duration-.065,item.chime==='rotterdam'?1.57:item.chime==='db'?1.24:.85)
      const level=c.createGain()
      level.gain.setValueAtTime(.89,t+lead-.09)
      level.gain.setTargetAtTime(.095,t+lead-.09,.123)
      src.connect(level).connect(bus)
      src.start(t,recording.start,recording.duration);this.nodes.push(src)
      return t+lead
    }
    if(item.chime==='none')return t
    // Non-musical alert taps. Each system has its own spacing and decay.
    // The four French pulses share one timbre and pitch throughout.
    const [hits,spacing,freq,decay]={
      ns:[2,.153,699,.25],rotterdam:[3,.28,714,.393],
      db:[1,0,628,.34],four:[4,.191,806,.169],lux:[1,0,932,.53],
      belgian:[2,.135,717,.222],eurostar:[2,.295,942,.346],
      saloon:[2,.21,754,.255],concourse:[1,0,821,.42]
    }[item.chime]
    for(let i=0;i<hits;i++){
      const at=t+i*spacing
      for(const h of [1,1.97,3.143]){
        const o=c.createOscillator(),g=c.createGain()
        const len=decay/Math.sqrt(h)
        o.frequency.value=freq*h
        g.gain.setValueAtTime(.0001,at)
        g.gain.linearRampToValueAtTime((i%2?.89:1)*.108/(h*h),at+.008)
        g.gain.exponentialRampToValueAtTime(.0001,at+len)
        o.connect(g).connect(bus)
        o.start(at);o.stop(at+len+.018);this.nodes.push(o)
      }
    }
    return t+(hits-1)*spacing+decay+.07
  }
  async play(item:Bulletin,volume:number){
    this.stop()
    const id=++this.stamp,c=this.ctx,station=item.zone==='platform'
    this.current=item;this.line=item.lines[0];this.sync()
    const gain=this.gain=c.createGain(),hi=c.createBiquadFilter(),lo=c.createBiquadFilter()
    gain.gain.value=station?1.036:1.066
    gain.connect(this.output)
    hi.type='highpass';hi.frequency.value=station?235:187
    lo.type='lowpass';lo.frequency.value=station?2880:3250
    hi.Q.value=lo.Q.value=.1
    hi.connect(lo).connect(gain)
    const bell=item.chime==='ns'?'fx:nsBell':item.chime==='rotterdam'?'fx:rotterdam':
      station&&item.chime==='db'?'fx:duisburg':''
    // Start the PA as soon as the attention sound is ready. Load actual
    // names in parallel and bound the wait on an interrupted connection.
    const signals=bell?cue(bell).catch(()=>undefined):Promise.resolve(undefined)
    const audio=Promise.all(item.lines.map(line=>Promise.all(line.clips.map(cue)))).catch(()=>undefined)
    let deadline=0
    const timeout=new Promise<undefined>(resolve=>{deadline=window.setTimeout(()=>resolve(undefined),3100)})
    const signal=await Promise.race([signals,timeout])
    if(id!==this.stamp){clearTimeout(deadline);return}
    const start=this.chime(item,hi,signal)
    const buffers=await Promise.race([audio,timeout])
    clearTimeout(deadline)
    if(id!==this.stamp)return
    // Schedule the entire report on the sound clock. Only subtitles and
    // cleanup run on the main thread, where a slow frame can delay a timer.
    if(buffers){
      const speaker=this.speaker(hi,station)
      const dry=buffers.some(line=>line.some(clip=>!clip.field))?this.insert(speaker):speaker
      let at=Math.max(start,c.currentTime+.026)
      const ends=buffers.map((line,i)=>{
        const keys=item.lines[i].clips
        for(const [j,clip] of line.entries()){
          // Keep a short breath after the greeting. All word clips already
          // include their own fades and handles for consonants.
          if(j)at+=/:(hello|classic|address)$/.test(keys[j-1])?.083:keys[j].endsWith(':terminal')?.17:
            /^(de|fr):next$/.test(keys[j-1])?.067:station?.009:.014
          const source=c.createBufferSource()
          source.buffer=clip.buffer
          source.playbackRate.value=clip.rate
          source.connect(clip.field?speaker:dry)
          source.start(at,clip.start,clip.duration)
          this.nodes.push(source)
          at+=clip.duration/clip.rate
        }
        return at+=i+1<buffers.length?.24:.44
      })
      const advance=(i:number)=>{
        if(id!==this.stamp)return
        if(i>=ends.length){this.stop();return}
        if(i){this.line=item.lines[i];this.sync()}
        // A wall timer can overtake a suspended or throttled audio clock.
        // Keep the current language and the tail until the sound is over.
        const finish=()=>{
          if(id!==this.stamp)return
          const left=ends[i]-c.currentTime
          if(left<=0)advance(i+1)
          else this.timer=window.setTimeout(finish,Math.max(16,left*1000))
        }
        finish()
      }
      advance(0)
      return
    }
    // The local voice is only used when the bank is missing or unavailable.
    const next=(i:number)=>{
      if(id!==this.stamp)return
      const line=item.lines[i]
      if(!line){this.stop();return}
      this.line=line;this.sync()
      const synth=window.speechSynthesis,lang=voices[line.voice].toLowerCase()
      const installed=synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith(lang.slice(0,2)))
      const match=installed?.find(v=>v.lang.toLowerCase()===lang)||installed?.[0]
      if(match){
        const u=new SpeechSynthesisUtterance(line.text)
        u.voice=match;u.lang=match.lang;u.rate=1.16;u.volume=volume*.8
        this.native=true
        let done=false
        const advance=()=>{
          if(done||id!==this.stamp)return
          done=true;this.native=false
          window.clearTimeout(this.timer)
          this.timer=window.setTimeout(()=>next(i+1),370)
        }
        u.onend=u.onerror=advance
        this.timer=window.setTimeout(()=>{advance();synth.cancel()},12500)
        try{synth.speak(u)}catch{advance()}
        return
      }
      const duration=Math.max(2.6,line.text.length*.063)
      this.timer=window.setTimeout(()=>next(i+1),1000*(duration+(i+1<item.lines.length?.205:.44)))
    }
    this.timer=window.setTimeout(()=>next(0),Math.max(0,(start-c.currentTime)*1000))
  }
}
