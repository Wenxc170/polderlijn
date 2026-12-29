import { type Bulletin, type Sentence, voices, type Voice } from './announcements.ts'

type Bank={rate:number,index:Record<string,number[]>,data:string[]}
type Cue={buffer:AudioBuffer,start:number,duration:number,rate:number}
const loaders={
  nl:()=>import('../data/voices-nl.json'),vl:()=>import('../data/voices-vl.json'),
  fr:()=>import('../data/voices-fr.json'),de:()=>import('../data/voices-de.json')
}
const banks=new Map<Voice,Promise<Bank>>()
const blocks=new Map<string,Promise<AudioBuffer>>()
let decoder:OfflineAudioContext|undefined

// Fetch only same-site language chunks on the web. In the portable edition
// the same banks are deflated into the HTML and never touch the network.
async function cue(id:string):Promise<Cue>{
  const voice=id.slice(0,2) as Voice
  let request=banks.get(voice)
  if(!request){
    const inline=(globalThis as {__polderPack?:(key:string)=>Promise<Bank>}).__polderPack
    request=inline?inline('pa-'+voice):loaders[voice]().then(m=>m.default)
    banks.set(voice,request)
    request.catch(()=>banks.delete(voice))
  }
  const {index,data,rate}=await request
  const [part,start,frames]=index[id],key=voice+part
  let buffer=blocks.get(key)
  if(buffer)blocks.delete(key)
  else{
    // Small 12 kHz mono blocks keep the six-entry cache below 6 MiB.
    decoder??=new OfflineAudioContext(1,1,12000)
    const bytes=Uint8Array.from(atob(data[part]),c=>c.charCodeAt(0))
    buffer=decoder.decodeAudioData(bytes.buffer)
    buffer.catch(()=>blocks.delete(key))
  }
  blocks.set(key,buffer)
  if(blocks.size>6)blocks.delete(blocks.keys().next().value!)
  const audio=await buffer
  if(audio.duration<(start+frames)*.01-.025)throw Error('Incomplete announcement block')
  return {buffer:audio,start:start*.01,duration:frames*.01,rate}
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
  subtitles=true
  current?:Bulletin
  sample=''
  get preview(){return !!this.sample}
  constructor(ctx:AudioContext,bus:GainNode){
    this.ctx=ctx;this.output=bus
  }
  stop(){
    if(!this.current)return
    this.stamp++
    this.current=undefined;this.sample='';this.line=undefined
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
    const readout=document.getElementById('pa-readout')
    if(readout){
      for(const b of document.querySelectorAll<HTMLElement>('.pa-demo button')){
        b.setAttribute('aria-pressed',String(b.dataset.action==='sample-'+this.sample))
      }
      readout.hidden=!this.preview
      const text=readout.querySelector('span')!
      const show=this.subtitles&&line
      const operator=this.sample==='nl'?'NS':this.sample==='be'?'SNCB':this.sample==='fr'?'SNCF':'DB'
      readout.querySelector('b')!.textContent=operator+' · '+(item?.zone==='platform'?'站台':'车内')+(line?' · '+(line.voice==='vl'?'NL':line.voice.toUpperCase()):'')
      text.textContent=show?line.text:'试听中 · 再次点按可停止'
      text.lang=show?voices[line.voice]:'zh-CN'
    }
    el.hidden=!this.subtitles||!line||!!readout&&this.preview
    if(!item||!line)return
    el.dataset.zone=item.zone
    el.querySelector('b')!.textContent=(this.preview?'试听 · ':'')+(item.zone==='cabin'?'车内':'站台')+'　'+(line.voice==='vl'?'NL':line.voice.toUpperCase())
    el.querySelector('small')!.textContent=item.number
    const p=el.querySelector('span')!
    p.lang=voices[line.voice]
    p.textContent=line.text
  }
  private chime(item:Bulletin,bus:AudioNode){
    // An original four-pulse electronic attention signal, two short pairs.
    const double=item.chime==='four'
    const tones=double?[664,912,664,1106]:item.chime==='concourse'?[838,622]:[732,964]
    const c=this.ctx,t=c.currentTime+.012
    let last=0
    for(const [i,f] of tones.entries()){
      const at=t+(last=double?[0,.144,.434,.596][i]:i*.218)
      for(const h of [1,2.007]){
        const o=c.createOscillator(),g=c.createGain()
        const len=(double?.34:.61)/Math.sqrt(h)
        o.frequency.value=f*h
        g.gain.setValueAtTime(.0001,at)
        g.gain.linearRampToValueAtTime(h===1?.123:.027,at+.014)
        g.gain.exponentialRampToValueAtTime(.0001,at+len)
        o.connect(g).connect(bus)
        o.start(at);o.stop(at+len+.018);this.nodes.push(o)
      }
    }
    return t+last+(double?.385:.437)
  }
  async play(item:Bulletin,volume:number,sample=''){
    this.stop()
    const id=++this.stamp,c=this.ctx,station=item.zone==='platform'
    this.current=item;this.sample=sample;this.sync()
    const gain=this.gain=c.createGain(),hi=c.createBiquadFilter(),lo=c.createBiquadFilter()
    gain.gain.value=station?.88:.94
    gain.connect(this.output)
    hi.type='highpass';hi.frequency.value=station?370:174
    lo.type='lowpass';lo.frequency.value=station?2870:3690
    hi.connect(lo).connect(gain)
    if(station){
      const echo=c.createDelay(.25),returnGain=c.createGain()
      echo.delayTime.value=.117;returnGain.gain.value=.219
      lo.connect(echo).connect(returnGain).connect(gain)
    }
    const start=this.chime(item,hi)
    let buffers:Cue[][]|undefined
    try{
      buffers=await Promise.all(item.lines.map(line=>Promise.all(line.clips.map(cue))))
    }catch{
      // Some browsers cannot decode Ogg Opus. A matching installed voice
      // is optional. Never send station names to an online speech service.
      buffers=undefined
    }
    if(id!==this.stamp)return
    const next=(i:number)=>{
      if(id!==this.stamp)return
      const line=item.lines[i]
      if(!line){this.stop();return}
      this.line=line;this.sync()
      let duration=0
      if(buffers){
        let at=c.currentTime+.036
        for(const clip of buffers[i]){
          const source=c.createBufferSource()
          source.buffer=clip.buffer
          source.playbackRate.value=clip.rate
          source.connect(hi);source.start(at,clip.start,clip.duration)
          this.nodes.push(source)
          at+=clip.duration/clip.rate+.056
        }
        duration=at-c.currentTime
      }else{
        const synth=window.speechSynthesis,lang=voices[line.voice].toLowerCase()
        const installed=synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith(lang.slice(0,2)))
        const match=installed?.find(v=>v.lang.toLowerCase()===lang)||installed?.[0]
        if(match){
          const u=new SpeechSynthesisUtterance(line.text)
          u.voice=match;u.lang=match.lang;u.rate=.96;u.volume=volume*.8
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
        duration=Math.max(2.6,line.text.length*.063)
      }
      this.timer=window.setTimeout(()=>next(i+1),1000*(duration+(i+1<item.lines.length?.31:.667)))
    }
    this.timer=window.setTimeout(()=>next(0),Math.max(0,(start-c.currentTime)*1000))
  }
}
