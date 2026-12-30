import { clamp, KM, mix, mod, Rng, smooth } from './math.ts'

export const climates = {
  sun:   {name:'晴朗',en:'Zonnig', speed:1, cloud:0, rain:0, fog:0, wind:.2, snow:0,temp:19},
  cloud: {name:'多云',en:'Bewolkt', speed:1, cloud:.76, rain:0, fog:.13, wind:.32,snow:0,temp:14},
  rain:  {name:'阵雨',en:'Regen', speed:.88, cloud:.91, rain:.63, fog:.2, wind:.42,snow:0,temp:12},
  storm: {name:'雷雨',en:'Onweer', speed:.68, cloud:1, rain:1, fog:.43, wind:.71,snow:0,temp:11},
  fog:   {name:'浓雾',en:'Mist', speed:.72, cloud:.6, rain:0, fog:1, wind:.07,snow:0,temp:6},
  snow:  {name:'降雪',en:'Sneeuw', speed:.69, cloud:.81, rain:0, fog:.5, wind:.29,snow:1,temp:-2},
  wind:  {name:'强风',en:'Stormwind', speed:.76, cloud:.48, rain:0, fog:.09, wind:1,snow:0,temp:15},
}
export type Climate=keyof typeof climates
export const modes=Object.keys(climates) as Climate[]
// One route kilometre occupies KM model metres. Run the timetable and
// interlocking together so 70 km/h looks like 19.44 m/s beside a road.
export const secondsPerTick=1000/KM
export class Weather {
  clock = 9*3600+2*60+12
  mode: Climate='sun'
  auto = true
  due=1450
  rain=0
  cloud=0
  snow=0
  wind=.2
  fog=0
  flash=0
  lightning=0
  strikeIn=10
  rng = new Rng(942)
  private flashes=new Rng(7753)
  private source=-1
  private sequence:{mode:Climate,start:number,end:number}[]=[]
  // Peek forward on a copy. Viewing the forecast must not change the next
  // weather front. Lightning flashes have their own independent generator.
  get outlook(){
    if(this.source!==this.rng.state){
      this.source=this.rng.state
      const r=new Rng(this.source)
      let last=this.mode
      this.sequence=[]
      for(let start=0;start<86400;){
        const mode:Climate=r.pick(modes.filter(m=>m!==last)),end=start+r.range(1200,3600)
        this.sequence.push({start,end,mode})
        last=mode;start=end
      }
    }
    return this.sequence
  }
  forecastFactor(after:number){
    if(!this.auto||after<this.due)return this.factor
    const dt=after-this.due
    for(const f of this.outlook)if(dt<f.end)return climates[f.mode].speed
    return .82
  }
  get hour(){return mod(this.clock,86400)/3600}
  get day(){return smooth(5,7,this.hour)*(1-smooth(19.3,21.6,this.hour))}
  get golden(){return (smooth(4.8,6.8,this.hour)-smooth(6.8,9.6,this.hour))+(smooth(16.4,19.2,this.hour)-smooth(19.2,21.3,this.hour))}
  get nightTrain(){return this.hour<6 || this.hour>=23}
  get odd(){return this.hour>=3.2 && this.hour<3.4 && (this.fog>.6||this.rain>.8)}
  get midnightPass(){return this.odd?this.clock-(3*3600+17*60):-10000}
  get current(){return climates[this.mode]}
  get temperature(){return Math.round(this.current.temp-6*(1-this.day))}
  get factor(){return this.current.speed}
  set(hour:number,mode:Climate=this.mode,snap=false){
    this.clock=mod(hour,24)*3600
    this.mode=mode
    this.due=this.rng.range(1200,3600)
    if(snap)this.blend(1)
  }
  private blend(t:number) {
    const keys=['cloud','rain','wind','snow','fog'] as const
    for(const k of keys)this[k]=mix(this[k],this.current[k],t)
  }
  update(dt:number) {
    this.clock=mod(this.clock+dt,86400)
    if(this.auto)this.due-=dt
    while(this.auto&&this.due<=0){
      this.mode=this.rng.pick(modes.filter(m=>m!==this.mode))
      this.due+=this.rng.range(1200,3600)
    }
    const sky=dt/secondsPerTick
    this.blend(clamp(1-Math.exp(-sky*.47)))
    this.flash*=Math.exp(-sky*4.1)
    if(this.mode==='storm' && (this.strikeIn-=Math.min(sky,.18))<=0) {
      this.lightning++
      this.flash=1;this.strikeIn=this.flashes.chance(.28)?.48:this.flashes.range(12,36)
    }
  }
}
