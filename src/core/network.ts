import { corridorSpeed,regionalSpeed,speedZones } from '../data/speeds.ts'
import {elevate,approachDeck,applyGrades,parallelLines,ringBridges} from './viaducts.ts'
import {shapeApproach,finishApproach,useSurveyLift,roundCorners} from './yardGeometry.ts'
import {outlets,outline} from '../data/outlets.ts'
import {ll} from './math.ts'
import {bankMask} from './banks.ts'
import {shortWings,parallelHall,steerHubApproach} from './hubScale.ts'
import { chords } from '../data/chords.ts'
import { stationLanguage, brussels } from '../data/languages.ts'
import { stationData as data, alias, centre, alignments, branches, german, trackDetails, type Country } from '../data/region.ts'
import {elevation,gradeLandscape,terraceYard} from './math.ts'
import {saveMassif,rackBed} from './rack.ts'
import { corridors, bends, wired } from '../data/lines.ts'
import { patterns, stock, type Model, type Reference } from '../data/services.ts'
import { Grid, gridKey, clamp, dist, dot, ease, mix, plus, project, smooth, terrain, unit, type Pose, type XZ } from './math.ts'

export const lane=2.46, loop=11.55
// The centre pair has no platform. Its logical berth is deliberately
// distinct from the two boarding faces and never appears on a departures board.
export const bypass=lane+loop
const conductorRails=new Set(german?.third)
const localLanes=[-lane,lane],expressLanes=[-loop,-lane,lane,loop]
const special=['RTST','HRY','EHST']
const tunnelStations=new Set([
  // Stadtbahntunnel Karlsruhe. The two Marktplatz stops serve different arms.
  ...'DZ1V44 DZ2UE0 DZ3NNT DZ5V1K DZ67FH DZCAPB DZDHJB'.split(' '),
  'SHL','DT','RTB','BFBNL','BFBCL','BFBCO','BFBSM',
  // Stations inside a DB tunnel. Where the underground stop shares a
  // station with mainline platforms, the separate lower group owns it.
  ...'DAHFS DAHRF DAJUS DAKS DALAS DARES DASHS DAAI DBAHU DBFBB DBNB DBORS DBPOF DBTOR'.split(' '),
  ...'DEDUV DEDLS DEHTM DFFLU DFFTA DFHAU DFKON DFLBF DFMUL DFOKL DFOLM DFOMP DFOST'.split(' '),
  ...'DDKTF DEDDS DFFGG DKKCN DLHN DMUFG'.split(' '),
  ...'DHLGF DKKC DKDF DKFKB DLLB DLLMK DLLWP DMFHM DMIS DMIT DMKA DMMP DMRP DRUEM DTFIL DTFL DTSFS DTSMI DTSS DTSUN'.split(' ')
])
const localCities='DTC ZV HTN EDC VTN BTL BRN DMN RTB BFBSM BFBCO BFBL'.split(' ')
// Passenger category measures the station, not its neighbourhood. A
// two-track city-tunnel stop can lie directly under a historic centre.
const germanCentres:[number,number,number][]=[
  [13.397,52.514,6.8],[9.997,53.55,4.9],[11.572,48.137,5.3],[8.677,50.111,4.6],
  [6.959,50.938,4.8],[9.181,48.782,3.6],[6.787,51.23,4.2],[12.378,51.34,4.2],
  [11.082,49.45,3.9],[13.741,51.053,4.2],[9.734,52.374,3.9],[8.81,53.08,3.7],
  [7.46,51.515,3.4],[7.011,51.454,3.7],[6.766,51.434,3.2],[7.215,51.48,2.7],
  [8.405,49.005,3.1],[8.46,49.487,3.8],[7.611,51.963,2.4],[7.848,47.997,2.2],
  [8.251,50.019,2.9],[10.898,48.37,2.6],[7.11,50.734,2.9],[8.684,49.406,2.8]
]
const urbanHalt=(lon:number,lat:number)=>germanCentres.some(([x,z,r])=>
  Math.abs(lat-z)<.065&&((lon-x)*68.55)**2+((lat-z)*111.18)**2<r*r)
export const airportDE=new Set(['DBFBB','DMFHM','DFFLF','DFFLU','DAAI','DTFL','DKFKB','DDKTF','DHLGF','DKDF','DKDFF','DLFLU'])
for(const [code,row] of Object.entries(data))terraceYard(...centre(code,row),+row[3],row[4]!=='DE'&&tunnelStations.has(code),localCities.includes(code),code==='BFBNL'||!!german&&(airportDE.has(code)||code==='SHL'))
// The platformless dispatch nodes have fixed rail tangents too.
for(const pair of Object.values(german?.joints??{}))terraceYard(pair[0],pair[1],0)
{
  const restore=german?.capacity?saveMassif(elevation):undefined
  gradeLandscape()
  restore?.()
}
// The terrain belongs to the module. Rebuilding a timetable or a network
// must not excavate the same shelves for a second time.
const gradedRack=new Set<string>()
const luxLine5=new Set('BBLL LKB LCPL LMAM LML LBSR LUX'.split(' '))
// Portal locations on the compressed alignments. Inclines ease out into
// the adjoining yard, with at least one carriage between points and portal.
const bores:Record<string,[number,number,string][]> = {
  'ZD–ASS':[[.276,.564,'Hemspoortunnel']],
  'BV–DRH':[[.273,.661,'Velserspoortunnel']],
  'HFD–RTD':[[.2159,.2181,'Ringvaartaquaduct'],[.3806,.5399,'Groene Harttunnel'],[.8925,.9353,'Rotterdam-Noordtunnel']],
  'RLB–BDPB':[[.148,.227,'Tunnel Oude Maas'],[.411,.52,'Dordtsche Kiltunnel']],
  'DRON–KPNZ':[[.592,.72,'Drontermeertunnel']],
  'RTB–RTZ':[[0,.61,'Willemsspoortunnel']],
  'BFCH–BREG':[[.068,.191,'Tunnel de Soumagne']],
  'BREG–DAH':[[.283,.52,'Buschtunnel']],
}
export const gradeFit={enabled:true}
export interface Bore {a:number,b:number,lo:number,hi:number,name:string,land?:boolean}
// Constant grade between two short parabolic vertical curves.
function ramp(a:number,b:number,d:number,r=.16){
  const t=clamp((d-a)/(b-a))
  if(t<r)return t*t/(2*r*(1-r))
  if(t>1-r)return 1-(1-t)*(1-t)/(2*r*(1-r))
  return (t-r*.5)/(1-r)
}
const axisAngle:Record<string,number>={ASD:11, UT:55, RTD:1, LEDN:62, GVC:53, AMF:2, AH:1, EHV:1, HLM:-3, ASS:-5, HGL:5, ZL:-4, GN:0, SHL:-33, DVD:50, GV:115, ASB:66, GD:3, ZD:92, BRD:60, ED:1, HT:89, NM:85, LW:2, DTC:-5, APD:0, AMR:27, MT:88}
export type WaterTest=(x:number,z:number,link:Link,s:number)=>boolean
Object.assign(axisAngle,{BFLV:76,BFM:-59,BFBCL:-58,BFBN:-57,BFBMZ:-63,BFBCO:-63,BFBCK:-57,BFN:81,BLK:-36})
// The Brussels through pair runs on the west side of line 0. Face these
// platforms south so the additional bank stays west at both throats and
// the Mechelen approach need not cut across the Leuven tracks at Schaerbeek.
if(german?.capacity)Object.assign(axisAngle,{DVD:65,BFBMZ:117,BFBCK:123,BFBCL:122,BFBCO:117,BFBN:123,BFSR:110.46})
Object.assign(axisAngle,{DDH:28,DDFS:42,DKKHR:-134,DMLEU:-43,DFFGA:31,DFF:-9,DMH:9,DLL:-84,DTS:-69,DBHBF:2,DKK:-169,DKKDT:-178,DMLI:-79})
Object.assign(axisAngle,{DML:8,DMMHG:6,DMMDN:5,DMHAB:4})
// Mainline buffers and S-Bahn through tracks use separate approaches.
const termini:Record<string,[number,string]>={
  DFF:[-1,'DFFTA'],DMH:[-1,'DMKA'],DLL:[1,'DLLMK'],DTS:[1,'DTSMI'],DMLI:[1,'']
}
const curvePenalty=(cos:number)=>Math.max(0,.37-cos)**2*30+Math.max(0,-.04-cos)*125
// Centre stations of the flying crossings on the compressed model (metres).
const crossings:Record<string,number[]>={
  'GVC–VB':[180],'RLB–BDPB':[4680],
  'BDPB–BNDK':[381],'BFM–BFSR':[734,2418],'BFBL–BFBSM':[429],
  'BFM–BFBNL':[711],'BFBNL–BGHT':[970],'BGHT–BBUDA':[225],
  'BMOE–BGSO':[261],'BMTB–BFW':[312],'BFET–BLWZ':[526],
  'BFGSP–BFBMZ':[1642,4084,5418,6541,7459],'BFLV–BANS':[8194,11146],
  'BFH–FLE':[598,6568,11250],'BFCH–BREG':[4661,5529]
}
const stadtbahn=new Set('DBCHB DBSAP DBZOO DBTGN DBBEV DBHBF DBFRI DBHKM DBALE DBJB DBHF DBWRS'.split(' '))
export class Station {
  openEnd=false
  code:string
  readonly junction:boolean
  name:string
  country:Country
  state=''
  aliases:string[]
  lon:number
  lat:number
  x:number
  z:number
  ground:number
  y:number
  rank:number
  axis={x:1,z:0}
  edges:Link[]=[]
  services:Service[]=[]
  turnbacks=0
  tram=false
  streetStop=false
  tramLines=''
  get approaches(){return this.edges.filter(e=>!e.scenic)}
  busy=false
  deck=0
  // One passenger station can have independently signalled track groups.
  // Public data (calls, platform names, walking transfers) still use main.
  main:Station=this
  lower?:Station
  wing?:Station
  outer?:Station
  annex=0
  get below(){return this.main!==this&&this.tunnel}
  get jonction(){return this.throughTunnel&&(this.main!==this||!!this.main.wing)}
  get branchPair(){return this.main!==this&&shortWings.has(this.code)}
  get rhinePair(){return this.main!==this&&(this.code==='DKK'||this.code==='DKKDT')}
  get forecourt(){return this.outer?.annex||Math.max(this.wing?.annex||0,this.lower?.annex||0)}
  get rearAnnex(){return Math.min(0,this.wing?.annex||0,this.lower?.annex||0)}
  get bankSuffix(){return this.main===this?'':this.main.outer===this?'++':this.main.wing===this?'+':'-'}
  get groups():Station[]{
    const s=this.main
    if(s.outer)return [s,...s.wing?[s.wing]:[],s.outer,...s.lower?[s.lower]:[]]
    return s.wing?[s,s.wing,...s.lower?[s.lower]:[]]:s.lower?[s,s.lower]:[s]
  }
  secondLevel(wing=false,outer=false){
    const other=outer?this.outer:wing?this.wing:this.lower
    if(other)return other
    const st=new Station(this.code,data[this.code])
    st.main=this
    st.tram=this.tram
    st.streetStop=this.streetStop
    st.tramLines=this.tramLines
    st.y=this.ground-(german?.capacity&&!['DBHBF','DAA','DAHAR','DHHB'].includes(this.code)?12.88:10.82)
    st.tunnel=st.busy=true
    st.canal=false
    st.axis=this.axis
    if(this.code==='DMH'&&!wing&&!outer){
      // The S-Bahn reaches the deep station along Arnulfstraße,
      // north of the buffer stops and on a longer descending ramp.
      Object.assign(st,this.local(29,-39.46))
    }else if(!wing&&!outer&&(this.code==='DLL'||this.code==='DTS'||this.code==='DAA')){
      // The city-tunnel platforms are off the centre of the terminus.
      // Give the ascent a separate alignment beside the surface throat.
      Object.assign(st,this.local(0,this.code==='DAA'?32.14:-40.26))
    }else if(this.code==='DDH'){
      // Ground-level headshunt between two raised through platforms.
      st.annex=wing?30.76:-30.76
      st.tunnel=false
      st.deck=2
      st.y=this.ground+8.38
      Object.assign(st,this.local(0,st.annex))
    }else if(this.code==='DFF'&&!wing&&!outer){
      Object.assign(st,this.local(-6,-42.35))
    }else if(parallelLines.has(this.code)){
      const side=['DBBOS','DBWED','DBYOR','DBSAL'].includes(this.code)?-1:1
      st.annex=side*30.76
      st.tunnel=false
      st.y=this.y
      Object.assign(st,this.local(0,st.annex))
    }else if(ringBridges.has(this.code)){
      st.tunnel=false
      st.y=this.ground+12.24
    }else if(this.code==='DVD'){
      st.tunnel=false
      st.y=this.ground+1.06
      this.y=this.ground+14.42
    }else if(this.code==='ASS'){
      // Westtak over the east-west lines. The Hemboog has a second,
      // independent stop to the west, also on a concrete viaduct.
      st.tunnel=false
      st.y=this.ground+(wing?11.35:14.95)
      st.axis={x:-this.axis.z,z:this.axis.x}
      if(wing)Object.assign(st,this.local(-118,0))
    }else if(this.code==='BFN'){
      st.y=this.ground-(wing?9.36:19.23)
    }else if(wing||outer||parallelHall(this.code)||['UT','RTD','EHV','BFLV','BFBMZ','BFBN','BFSR','BFO','DMHAB','DMMDN','DMMHG','DML','DMP'].includes(this.code)||st.jonction||st.rhinePair){
      // The extra commuter bank in these yards is alongside the intercity
      // platforms, on the same deck. Leave room for two outer platforms.
      const third=outer||wing&&(this.code==='UT'||this.code==='RTD')||
        parallelHall(this.code)&&wing!==(['DNN','BFBN','BFBMZ'].includes(this.code))
      const north=this.code==='ASD'||this.code==='ASDM'||!wing&&!outer&&this.code.startsWith('DM')&&!parallelHall(this.code)
      st.annex=third?78.92:north?-39.46:this.code==='DAK'?29.94:st.rhinePair?31.33:st.jonction?(wing?22.48:44.96):st.branchPair?32.37:39.46
      const p=this.local(0,st.annex)
      st.x=p.x;st.z=p.z;st.y=this.y;st.canal=this.canal;st.tunnel=this.tunnel
    }
    st.services=this.services
    st.turnbacks=this.turnbacks
    if(outer)this.outer=st
    else if(wing)this.wing=st
    else this.lower=st
    return st
  }
  special:boolean
  eventStop=false
  urban:boolean
  tunnel:boolean
  canal:boolean
  constructor(code:string,row:(string|number)[]){
    this.code=code
    this.centreIsland=!!german?.capacity&&(code==='HTN'||code==='HTNC')
    this.fastPair=!!german?.capacity&&(code==='WP'||code==='HFD')
    this.junction=code.startsWith('@')||!!german?.joints?.[code]
    this.tramLines=german?.interchanges?.[code]??''
    this.name=row[0] as string
    this.country=(row[4] as Country)||'NL'
    this.state=german?.meta[code]?.[0]||''
    this.aliases=alias[code]||[]
    this.lon=row[1] as number
    this.lat=row[2] as number
    this.rank=row[3] as number
    const p=project(...centre(code,row))
    this.x=p.x;this.z=p.z
    this.ground=terrain(this.x,this.z)
    this.special=special.includes(code)
    this.urban=this.rank>=2 || localCities.includes(code)||(code==='ASDM'||code==='ASB')&&!!german?.capacity||
      this.country==='DE'&&(urbanHalt(this.lon,this.lat)||airportDE.has(code))
    // Leave a passing track on the model even at a small town if the
    // station inventory lists a loop, e.g. Göppingen on the Filstalbahn.
    if(this.country==='DE'&&(german?.plates.tracks[code]?.split(' ').length||0)>2)this.busy=true
    this.tunnel=tunnelStations.has(code)||!!german?.capacity&&(code==='BLX'||code==='BGMOG')
    this.canal=!this.tunnel && (['ASD','HLM','LEDN','DTC','ZD','LW','GN','GV','UT','RTD','SDM','HN','AMR','GVC','ZL','GD','APN','SK','HVS','DDR','HLG','EHV','AMF'].includes(code))
    this.y=this.ground+(code==='BFN'&&german?7.55:this.tunnel?german?.capacity&&!['DT','SHL','RTB','BFBSM','DFOMP','DAHRF','DKFKB'].includes(code)?-12.88:-8.45:(code==='ASDM'||code==='ASB')&&german?.capacity?5.9:this.onArches?6.79:this.canal?4.15:this.rank===3?2.5:1.06)
  }
  get directional(){return this.throughTunnel||this.code==='BFBN'||this.code==='BFBMZ'||this.code==='BFSR'}
  get throughTunnel(){return this.code==='BFBCK'||this.code==='BFBCO'||this.code==='BFBCL'}
  get raisedConcourse(){return (this.code==='ASDM'||this.code==='ASB')&&!!this.main.wing}
  get crossingDeck(){return this.code==='DVD'&&!!this.main.lower}
  get westtak(){return this.code==='ASS'&&this.main!==this}
  // Houten has two platform faces at the centre of a four-track line.
  // Keep the outside pair available to the signaller, off the passenger UI.
  readonly centreIsland:boolean
  get runningLanes(){return this.centreIsland?expressLanes:this.lanes}
  readonly fastPair:boolean
  railOffset(bay:number){
    if(this.centreIsland&&Math.abs(bay)===lane)return 5.784*Math.sign(bay)
    if(!this.fastPair||!bay)return bay
    return Math.sign(bay)*(Math.abs(bay)===bypass?lane:Math.abs(bay)+2*lane)
  }
  get munichWest(){return !!this.main.lower&&['DMHAB','DMMDN','DMMHG','DML','DMP'].includes(this.code)}
  // Four stations on the approach to München Hbf have no platform
  // beside the through tracks. Only the actual boarding banks are walkable.
  get passOnly(){
    return this.munichWest&&this.code!=='DMP'&&this!==this.main.lower&&!(this.code==='DMMDN'&&this===this.main)
  }
  get onArches(){return !this.tunnel&&(this.crossingDeck&&this===this.main||stadtbahn.has(this.code)||this.westtak||this.code==='ASDM'&&!!german?.capacity)}
  local(u:number,v:number):XZ {
    return {x:this.x+u*this.axis.x-v*this.axis.z,z:this.z+u*this.axis.z+v*this.axis.x}
  }
  coords(x:number,z:number) {
    x-=this.x;z-=this.z
    return {u:x*this.axis.x+z*this.axis.z,v:z*this.axis.x-x*this.axis.z}
  }
  get narrowTunnel(){return this.below&&(this.code==='DLL'||this.code==='DEDDP')}
  get lanes(){
    if(this.narrowTunnel||this.centreIsland)return localLanes
    if((this.code==='DDH'||parallelLines.has(this.code)||ringBridges.has(this.code))&&this.main!==this||this.code==='DAK'&&this.wing||this.westtak||this.branchPair)return localLanes
    return !this.streetStop&&!this.jonction&&!this.rhinePair&&(this.busy || this.rank>=2 || this.edges.length>2 || this.code==='BFBCO'||this.code==='BFBCK') ? expressLanes : localLanes
  }
  get language(){return stationLanguage(this.code,this.country,this.name)}
  get bilingual(){return brussels.has(this.code)}
  platform(side:number){return this.lanes.indexOf(side)+1}
  // Keep the street slab and the section lens on the same footprint.
  // Exclude the perpendicular and deeper stations below an interchange.
  get coveredSpan(){
    const w=this.tunnelRadius(0)
    let left=-w,right=w
    if(this===this.main&&this.tunnel)for(const g of this.groups){
      if(!g.annex||!g.tunnel||Math.abs(g.y-this.y)>.3)continue
      left=Math.min(left,g.annex-g.tunnelRadius(0))
      right=Math.max(right,g.annex+g.tunnelRadius(0))
    }
    return {left,right}
  }
  tunnelRadius(d:number){
    const radius=7.35+(this.lanes.length===4?11.99:2.38)*(1-smooth(55,124,d))
    return !this.jonction&&(this.code==='BFBCL'||this.code==='BFBCO')?Math.max(16.34,radius):radius
  }
}

function cubic(a:XZ,b:XZ,c:XZ,d:XZ,t:number):XZ {
  const u=1-t, x=u*u*u,y=3*u*u*t,z=3*t*t*u,w=t*t*t
  return {x:a.x*x+b.x*y+c.x*z+d.x*w,z:a.z*x+b.z*y+c.z*z+d.z*w}
}
export type PathPoint=Pose & {s:number, wet:boolean}
export type RailSample = {x:number,z:number,y:number,link:Link,s:number}
// Adjacent samples in arc order. World coordinates and distance need
// double precision at turnouts and on long, closely spaced alignments.
const stride=7 // x z y s dx dz grade

// Fixed 90 m grid in insertion order. One uint32 per sample replaces
// separate objects in each cell. Keep the floor and lookup rounding of Grid.
class RailIndex {
  private bins=new Map<number,number>()
  private starts:Uint32Array
  private refs:Uint32Array
  private links:Link[]
  constructor(links:Link[]){
    this.links=links
    const counts:number[]=[],bins=this.bins
    let total=0
    for(const e of links){
      if(links.length>65536||e.pointCount>65536)throw Error('Rail index capacity exceeded')
      const p=e.samples
      for(let i=0;i<p.length;i+=stride){
        const key=gridKey(Math.floor(p[i]/90),Math.floor(p[i+1]/90))
        let id=bins.get(key)
        if(id===undefined){id=bins.size;bins.set(key,id);counts.push(0)}
        counts[id]++
      }
      total+=e.pointCount
    }
    const refs=this.refs=new Uint32Array(total),starts=this.starts=new Uint32Array(counts.length+1)
    for(let i=0;i<counts.length;i++)starts[i+1]=starts[i]+counts[i]
    const cursor=starts.slice()
    for(let j=0;j<links.length;j++){
      const p=links[j].samples
      for(let i=0,k=0;i<p.length;i+=stride,k++){
        const id=bins.get(gridKey(Math.floor(p[i]/90),Math.floor(p[i+1]/90)))!
        refs[cursor[id]++]=(j<<16)|k
      }
    }
  }
  visit(x:number,z:number,r:number,fn:(t:RailSample)=>void){
    const inv=1/90,i0=Math.floor((x-r)*inv),i1=Math.floor((x+r)*inv)
    const j0=Math.floor((z-r)*inv),j1=Math.floor((z+r)*inv)
    for(let j=j0;j<=j1;j++){
      const row=gridKey(0,j)
      for(let i=i0;i<=i1;i++){
        const id=this.bins.get(row+i)
        if(id===undefined)continue
        const stop=this.starts[id+1]
        for(let k=this.starts[id];k<stop;k++){
          const ref=this.refs[k],link=this.links[ref>>>16],p=link.samples,h=(ref&65535)*stride
          fn({link,x:p[h],z:p[h+1],y:p[h+2],s:p[h+3]})
        }
      }
    }
  }
}

export class Link {
  scenic=false
  id:number
  a:Station
  b:Station
  mode:'single'|'double'|'fast'
  pointCount=0
  samples!:Float64Array
  private waterMask?:Uint8Array
  sample(i:number):PathPoint{
    const p=this.samples,h=i*stride
    return {x:p[h],z:p[h+1],y:p[h+2],s:p[h+3],dx:p[h+4],dz:p[h+5],grade:p[h+6],wet:!!this.waterMask?.[i]}
  }
  *points(){
    for(let i=0;i<this.pointCount;i++)yield this.sample(i)
  }
  knots:XZ[]
  length:number
  portA=1
  portB=-1
  blocks=1
  chord=false
  quad=false
  limit=140
  regionalLimit?:number
  zones?:[number,number][]
  volume=0
  floorA:Station
  floorB:Station
  main:Link=this
  variants?:Map<number,Link>
  get relief(){return this.floorA!==this.a||this.floorB!==this.b}
  floor(st:Station){return st.main===this.a?this.floorA:this.floorB}
  bridges:[number,number][]=[]
  tunnels:Bore[]=[]
  // A lower platform remains under the public concourse. Only the rising
  // approach beyond this cross-section is visible from the surface.
  mouth?:{edge:number,end:number}
  movable=false
  wired:boolean
  thirdRail=false
  get mixedPower(){return this.quad&&this.floorA.onArches&&this.floorB.onArches}
  get overhead(){return this.wired&&(!this.thirdRail||this.mixedPower)}
  handed=1
  flyovers:[number,number][]=[]
  // Length of the straight lead shared with neighbouring branches.
  leadA=44
  leadB=44
  lead(st:Station){return st===this.floorA?this.leadA:this.leadB}
  clearA=129
  clearB=129
  constructor(id:number,a:Station,b:Station,mode:Link['mode'],parallel=false) {
    this.id=id;this.a=a;this.b=b;this.mode=mode
    // A separate commuter pair runs beside these four tracks in Europe.
    this.quad=['BFSR–BFBN','BFBN–BFBCO','BFBCO–BFBCL','BFBCL–BFBCK','BFBCK–BFBMZ'].includes(this.code)
    const international=alignments.get(a.code+' '+b.code)
    const stats=trackDetails.get(a.code+' '+b.code)
    this.zones=speedZones[this.code]
    this.limit=corridorSpeed(a.code,b.code)??stats?.[0]??(mode==='fast'?200:mode==='single'?110:140)
    this.regionalLimit=regionalSpeed(a.code,b.code)
    if(this.regionalLimit){this.quad=true;a.busy=b.busy=true}
    this.volume=stats?.[1]||0
    if(this.volume>390&&mode!=='single'){
      this.quad=true
      a.busy=b.busy=true
    }
    this.thirdRail=conductorRails.has(this.code)
    this.wired=this.thirdRail||(international?.[0]??wired(a.code,b.code))
    const coordinates=international?.[1]??bends[a.code+' '+b.code]??bends[b.code+' '+a.code]?.slice().reverse()??[]
    if(a.country==='BE'||b.country==='BE'||luxLine5.has(a.code)&&luxLine5.has(b.code))this.handed=-1
    if(this.rack){this.limit=20;this.mode='single'}
    this.knots=coordinates.map(c=>project(c[0],c[1]))
    this.length=dist(a,b)
    this.floorA=a;this.floorB=b
    if(!parallel){a.edges.push(this); b.edges.push(this)}
  }
  other(s:Station){return s.main===this.a?this.b:this.a}
  port(s:Station){return s.main===this.a?this.portA:this.portB}
  departingSide(s:Station){return this.port(s)*this.handed}
  turnoutEnd(st:Station){return st.main===this.a?this.clearA:this.clearB}
  protect(st:Station,d:number){
    if(st.main===this.a)this.clearA=Math.max(d,this.clearA)
    else this.clearB=Math.max(d,this.clearB)
  }
  vec(s:Station){return unit(s,(s.main===this.a?this.knots[0]:this.knots.at(-1))||this.other(s))}
  get code(){return this.a.code+'–'+this.b.code}
  get layoutKey(){
    const floor=(s:Station)=>s.main===s?0:s.annex>50?4:s.annex?2:s.main.wing===s?3:1
    return this.code+(this.relief?'/'+floor(this.floorA)+floor(this.floorB):'')
  }
  get closed(){return this.code==='APN–BDG'}
  get rack(){return this.code==='DZ6FXQ–DZB1XQ'||this.code==='DZB1XQ–DZKGY'||this.code==='DZDCJ2–DZKGY'}
  get causeway(){return this.code==='DAKX–DAMM'}
  get hohenzollern(){return this.a.code==='DKK'&&this.b.code==='DKKDT'}
  get liftSpan(){return this.movable?this.bridges.find(([a,b])=>b-a>=30):undefined}
  get span(){return this.length/this.blocks}
  get speed(){return this.limit}
  speedAt(s:number){
    if(this.zones){
      for(const [to,cap]of this.zones)if(s<=this.length*to)return cap
    }
    return this.limit
  }
  prepare(water:WaterTest,stations:Record<string,Station>) {
    const a=this.floorA,b=this.floorB,coords:XZ[]=[a]
    if((a.annex||b.annex)&&this.knots.length){
      // Do not drag an independent commuter pair back onto the main
      // alignment at the first bend in the source polyline.
      const points=[this.a,...this.knots,this.b]
      this.knots=this.knots.map((p,i)=>{
        const n=unit(points[i],points[i+2])
        const offset=(st:Station,dir:number)=>st.annex*dir*this.port(st)
        const da=dist(p,a),db=dist(p,b)
        const d=this.code==='ASD–ASDM'?offset(a,1)+offset(b,-1):
          a.annex&&b.annex?mix(offset(a,1),offset(b,-1),smooth(0,1,da/(da+db))):
          (a.annex?offset(a,1):offset(b,-1))*smooth(66,315,a.annex?db:da)
        return {x:p.x-d*n.z,z:p.z+d*n.x}
      })
    }
    steerHubApproach(this)
    if(german?.capacity)shapeApproach(this,stations)
    // The Oude Lijn and HSL share a fan at Hoofddorp, then separate.
    // A single cubic to Nieuw-Vennep laid the relief tracks almost
    // exactly on top of the high-speed line for the first 700 metres.
    if(this.code==='HFD–NVP'&&german?.capacity)
      this.knots=[a.local(-201,-16.4),a.local(-383,-.7),a.local(-734,56.2)]
    const southTunnel=this.code==='DMHP–DMMDN'&&!!german?.capacity
    // The curve under the Wetterstein gains distance inside the rock.
    const platt=this.code==='DZDCJ2–DZKGY'
    if(platt){
      this.knots=[[-20,73],[138,49],[259,-24],[251,-116],[127,-160],[5,-207]].map(([x,z])=>({x:x+74163,z:z+100944}))
    }else if(southTunnel){
      this.knots=[b.local(-86,172),b.local(-165,95),b.local(-156,22),b.local(-109,0)]
    }else if(a.westtak&&b.code==='ASD'){
      // Keep the high platform on a tangent before turning east towards
      // the IJ. The low-level Haarlem trains have their own straight exit.
      const st=a.main
      this.knots=[st.local(88,-154),st.local(252,-116)]
    }else if(a.westtak&&b.code==='ASDL'){
      this.knots=[a.local(224,0),a.local(389,-8)]
    }else if(b.westtak&&a.code==='ZD'){
      this.knots=[b.local(-561,-1),b.local(-236,0)]
    }
    const stem=(st:Station,n:number)=>st.local(this.port(st)*Math.max(this.lead(st),Math.min(n*.3,st.canal?105:60)),0)
    const start=stem(a,dist(a,this.knots[0]||b)), end=stem(b,dist(b,this.knots.at(-1)||a))
    // Separate the low-level Bellevue connection from Wedding before
    // climbing. Keep both station tangents and pass under Westhafen.
    const bellevue=this.code==='DBBEV–DBHBF'&&b.below
    // The long-distance tunnel curves through the Tiergarten. The S-Bahn
    // under Brandenburger Tor lies to its east. Keeping separate centre
    // lines also clears both platform walls at the intervening station.
    const path=bellevue?[start,b.main.local(-182,-42),b.main.local(-93,-57),b.main.local(-39,-94),end]:
      this.code==='DBHBF–DBPOF'?[start,a.local(208,33),a.local(340,52),end]:[start,...this.knots,end]
    const dirs=path.map((_,i)=> i===0 ? unit(a,start) : i===path.length-1 ? unit(end,b) : unit(path[i-1],path[i+1]))
    const line=(u:XZ,v:XZ)=>{
      const steps=Math.ceil(dist(u,v)/7)
      for(let i=1;i<=steps;i++)coords.push({x:mix(u.x,v.x,i/steps),z:mix(u.z,v.z,i/steps)})
    }
    line(a,start)
    for(let i=0;i<path.length-1;i++){
      const u=path[i],v=path[i+1], len=dist(u,v),steps=Math.ceil(len/9)
      const direction=unit(u,v)
      const handle=(j:number)=>{
        // A sharp transition needs a longer handle at the angled end to
        // keep the inner pair of rails out of the ballast on the far side.
        const bend=1-dot(direction,dirs[j])
        return Math.min(260,len*(.337+Math.min(.319,Math.max(0,bend)*.294)))
      }
      const p=plus(u,dirs[i],handle(i)), q=plus(v,dirs[i+1],-handle(i+1))
      for(let j=1;j<=steps;j++)coords.push(cubic(u,p,q,v,j/steps))
    }
    line(end,b)
    // A second bank on a long generated link must stay clear of the main
    // line until the merging points. Independent splines sharing just one
    // endpoint can otherwise overlap for half their length. Sample the
    // running line's normals, preserving both station tangents exactly.
    const base=this.main
    if(this!==base&&base.floorA===this.a&&base.floorB===this.b&&
       !this.knots.length&&!base.knots.length&&base.length>510&&
       this.portA===base.portA&&this.portB===base.portB&&
       !!a.annex!==!!b.annex&&Math.abs(a.annex||b.annex)<=40&&
       a.y===this.a.y&&b.y===this.b.y){
      const offset=a.annex*this.portA-b.annex*this.portB
      const path:XZ[]=[]
      for(const pt of base.points()){
        const toMerge=a.annex?base.length-pt.s:pt.s
        const side=offset*smooth(58,265,toMerge)
        path.push({x:pt.x-pt.dz*side,z:pt.z+pt.dx*side})
      }
      coords.splice(0,coords.length,...path)
    }
    const berchem=this.code==='BFN–BFCV'&&a.below
    if(berchem){
      // The two lower pairs climb on either side of the elevated tracks.
      // Preserve the station tangents at BOTH ends and merge only inside
      // the protected Berchem turnout fan.
      const sign=a.main.wing===a||b.annex?1:-1
      const shifted=coords.map((p,i)=>{
        const d=dist(a,p),far=dist(p,b)
        const dir=unit(coords[i-1]||p,coords[i+1]||p)
        const side=sign*(b.annex?52.3:a.main.wing===a?43.1:48.6)*smooth(58,179,d)*smooth(62,145,far)
        return {x:p.x-dir.z*side,z:p.z+dir.x*side}
      })
      coords.splice(0,coords.length,...shifted)
    }
    if(german?.capacity)roundCorners(this,coords,stations)
    let s=0
    const pts=coords.map(({x,z},i)=>{
      const prev=coords[i-1]||coords[i],next=coords[i+1]||coords[i], dir=unit(prev,next)
      if(i)s+=dist(coords[i],prev)
      const embankment=this.causeway?1.9*smooth(155,440,Math.min(s,dist(b,{x,z}))):0
      return {x,z,s,y:terrain(x,z)+1.06+embankment,dx:dir.x,dz:dir.z,grade:0,wet:!this.causeway&&water(x,z,this,s)}
    })
    this.length=s
    // When a lower pair shares a corridor with the surface tracks, the
    // ramp must join in the common throat, not just outside the tunnel
    // station. Otherwise two independently signalled trains coincide.
    const sharedBore=this.main.variants&&this.main.variants.size>1&&a.tunnel!==b.tunnel&&
      (a.below||b.below)&&s>417&&[...this.main.variants.values()].some(e=>e!==this&&!e.floorA.tunnel&&!e.floorB.tunnel)
    // The northern throat of the Berlin north–south tunnel passes underneath
    // the Ringbahn. Keep the ramp outside Wedding even at exhibition scale.
    const northSouth=this.code==='DBHBF–DBJUF'
    // At Dortmund the Barop approach crosses S4 near Dortmund West
    // before it reaches the lower hall. Keep it buried past the crossing.
    const barop=this.code==='DEDBA–DEDO'&&b.below
    // These approaches share a wide switch fan. Finish the climb before
    // the outside tracks touch, not just before the centre lines join.
    const westhafen=this.code==='DBHBF–DBWH'&&a.main.lower
    const climb=b.code==='DTCP'&&b.deck?[116,s-59]:this.code==='RSW–DT'&&german?.capacity?[139,381]:berchem?[72,s-71]:bellevue?[181,358]:westhafen&&a.below?[109,222]:undefined
    const riseEnd=climb?.[1]??Math.min(northSouth?781:barop?738:sharedBore?s:335,s-((a.tunnel?b:a).lanes.length>2?88:80))
    const riseStart=climb?.[0]??Math.max(s<330?59:71,northSouth?484:barop?468:sharedBore?riseEnd-244:0)
    for(const [from,to,name] of bores[this.code]||[]){
      const wetEnd=from===0?pts.reduce((far,p)=>p.wet?Math.max(far,p.s+14):far,0):0
      const l=from*s,h=Math.max(to*s,Math.min(s-102,wetEnd))
      const reach=name==='Buschtunnel'?343:name==='Ringvaartaquaduct'?148:212
      this.tunnels.push({a:l,b:h,lo:Math.max(49,l-reach),hi:Math.min(s-49,h+reach),name})
    }
    if(platt)this.tunnels.push({a:107,b:s-107,lo:42,hi:s-42,name:'Zugspitztunnel',land:true})
    if(southTunnel)this.tunnels.push({a:193,b:s-173,lo:64,hi:s-53,name:'Südstreckentunnel',land:true})
    if(!a.tunnel&&!b.tunnel&&!this.tunnels.length){
      const bores=german?.bores?.[this.code]||[]
      for(let i=0;i<bores.length;i++){
        const [from,to,name]=bores[i]
        // The compressed Albabstieg portal otherwise ends beneath
        // the Neu-Ulm and Blaustein points. Leave a full ramp *after*
        // the last common switch before entering a deep bore.
        const apron=this.code==='DTMKL–DTU'?319:this.code==='QJ151–QJ158'||this.code==='DFLIS–DFMT'?301:188
        const l=Math.max(188,from*s),h=Math.min(s-apron,to*s)
        if(h-l<33)continue
        const left=i?(bores[i-1][1]*s+l)/2:59
        const right=i+1<bores.length?(h+bores[i+1][0]*s)/2:s-59
        const lo=Math.max(left,l-192),hi=Math.min(right,h+192)
        if(l-lo<116||hi-h<116)continue
        // A ramp cut into a river bed would be permanently flooded.
        if(pts.some(p=>p.wet&&(p.s>=lo-21&&p.s<l+12||p.s>h-12&&p.s<=hi+21)))continue
        this.tunnels.push({a:l,b:h,lo,hi,name,land:true})
      }
    }
    this.movable=['ZWD–DDR','AMRN–AMR','GW–LW','DEI–LW','LW–MG','LLZM–GD','GD–NWK','WADT–GD','KZ–ZD','HDRZ–ANA'].includes(this.code)
    // Suburban main lines have closer signals. At 140 km/h this leaves
    // a full braking curve and a tail margin in the shortest block. Faster
    // approaches retain longer blocks, single-track sections stay indivisible.
    const dense=this.mode==='double'&&Math.max(a.services.length,b.services.length)>=3
    this.blocks=this.mode==='single'?1:Math.min(499,Math.max(1,Math.floor(s/(this.volume>210?202:dense?265:380))))
    // Merge adjacent water samples into navigable spans with room for abutments.
    const bridgeList=this.bridges
    let nearWater=-1
    for(const p of pts) {
      if(p.s<Math.max(66,this.leadA+2) || s-p.s<Math.max(66,this.leadB+2)||a.tunnel&&b.tunnel||a.tunnel&&p.s<riseEnd||b.tunnel&&p.s>s-riseEnd||this.tunnels.some(t=>p.s>t.a-22&&p.s<t.b+22))p.wet=false
      if(p.wet && nearWater<0)nearWater=p.s
      if(!p.wet && nearWater>=0) {
        const prev=bridgeList.at(-1)
        if(prev && nearWater-prev[1]<45)prev[1]=p.s+10
        else bridgeList.push([nearWater-12,p.s+10])
        nearWater=-1
      }
    }
    if(this.hohenzollern)bridgeList.splice(0,bridgeList.length,[s*.232,s*.768])
    for(const p of pts) {
      const u=p.s
      for(const [start,end] of bridgeList) p.y=Math.max(p.y,terrain(p.x,p.z)+1.06+3.85*smooth(130,0,Math.max(start-u,u-end)))
      for(const st of [a,b]){
        const d=st===a?u:s-u
        const apron=Math.max(this.lead(st),st.tunnel?100:st.canal?104:st.onArches||st.code==='BFN'?61:46)
        const reach=st.tunnel?335:st.canal?244:st.onArches||st.code==='BFN'?298:apron+70
        const cap=s*.5
        p.y=mix(p.y,st.y,1-smooth(Math.min(apron,cap*.74),Math.min(reach,cap),d))
      }
      if(!a.tunnel&&!b.tunnel&&s<342&&!bridgeList.length&&(a.canal||b.canal||a.rank===3||b.rank===3)){
        const left=a.canal&&this.portA>0?99:53,right=b.canal&&this.portB>0?99:53
        p.y=mix(a.y,b.y,ramp(left,s-right,u))
      }
      if(a.onArches&&b.onArches&&!bridgeList.length)p.y=mix(a.y,b.y,ramp(61,s-61,u))
      // A long descending approach avoids a sudden dip out of the
      // elevated station. Meet the Zaandam tunnel on its existing grade.
      if(a.westtak||b.westtak){
        const d=a.westtak?u:s-u,st=a.westtak?a:b
        p.y=mix(st.y,p.y,ramp(69,Math.min(442,s*.49),d))
      }
      if(this.hohenzollern){
        const margin=Math.min(u,s-u),top=Math.max(a.y,b.y)+(a.deck?.63:2.64)
        p.y=mix(u<s*.5?a.y:b.y,top,ramp(46,100,margin))
      }
      if(westhafen&&!a.below)p.y=mix(a.y,b.y,ramp(144,259,u))
      if(a.tunnel&&b.tunnel){
        // At Potsdamer Platz both approaches share a long, level fan.
        // Finish the grade before the first pair of outside rails meets.
        const throat=this.code==='DBHBF–DBPOF'?166:Math.min(55,s*.24)
        p.y=mix(a.y,b.y,ramp(Math.min(55,s*.24),s-throat,u))
      }
      else if(a.tunnel||b.tunnel){
        const st=a.tunnel?a:b,other=st===a?b:a,d=st===a?u:s-u
        if(d<riseEnd||bellevue){
          const top=s<=417||sharedBore?other.y:terrain(p.x,p.z)+1.06
          const depth=northSouth?20.76:10.82
          const bottom=(sharedBore||northSouth)&&!berchem?mix(st.y,terrain(p.x,p.z)-depth,ramp(northSouth?123:62,northSouth?260:154,d)):st.y
          p.y=mix(bottom,top,ramp(riseStart,riseEnd,d,s<330?.1:.16))
        }
      }
      for(const t of this.tunnels){
        const k=(t.a===0?1:ramp(t.lo,t.a,u))*(1-ramp(t.b,t.hi,u))
        if(!k)continue
        const bed=t.land||german?.capacity&&(t.name==='Buschtunnel'||t.name==='Tunnel de Soumagne')?terrain(p.x,p.z)-9.26:t.name==='Buschtunnel'?mix(25.42,15.42,clamp((u-t.a)/(t.b-t.a))):
          t.name==='Tunnel de Soumagne'?mix(-9.26,1.7,clamp((u-t.a)/(t.b-t.a))):t.a===0?-8.45:-9.26
        p.y=mix(p.y,bed,k)
      }
    }
    if(this.code==='HFD–RTD'){
      // The line crosses the glasshouses and the Zoetermeer railway
      // on the long concrete deck at Bleiswijk (ProRail, geocode 166).
      const lo=s*.6436,hi=s*.766
      for(const p of pts){
        const far=Math.max(lo-p.s,p.s-hi)
        if(far>260)continue
        const h=terrain(p.x,p.z)+10.72
        p.y=mix(p.y,h,ramp(-260,0,-far))
      }
      this.flyovers.push([lo-174,hi+174])
    }
    if(this.code==='HFD–RTD'||this.code==='RTN–RTD'){
      // Westelijke Splitsing. The HSL viaduct on Daltonlaan sits beside
      // the longer Utrecht viaduct. Match levels before the shared points.
      const fast=this.code==='HFD–RTD',deck=7.12
      const north=fast?s*.96:s-357,south=fast?s*.9663:s-239
      const start=fast?this.tunnels.find(t=>t.name==='Rotterdam-Noordtunnel')!.b:north-166
      for(const p of pts)if(p.s>start){
        p.y=p.s<north?mix(fast?-9.26:p.y,deck,ramp(start,north,p.s)):mix(deck,b.y,ramp(s-262,s-120,p.s))
      }
      this.flyovers.push([north,south])
    }
    // Utrechtboog. Carry the Bijlmer branch over the tracks to the low
    // platforms at Duivendrecht. Without the viaduct a second apparent
    // crossing locks the entire approach back to Amsterdam RAI.
    // The two elevated stations share one viaduct. Do not reset either
    // approach to ground level halfway across the short section.
    if(b.raisedConcourse&&a.crossingDeck){
      for(const p of pts)p.y=mix(a.y,b.y,ramp(61,s-61,p.s))
      this.flyovers.push([55,s-50])
    }else if(this.code==='RAI–ASB'&&b.raisedConcourse){
      for(const p of pts){
        const deck=terrain(p.x,p.z)+11.3
        p.y=mix(mix(p.y,deck,ramp(71,248,p.s)),b.y,ramp(s-301,s-61,p.s))
      }
      this.flyovers.push([128,s-50])
    }else if(this.code==='ASB–ASHD'&&a.raisedConcourse){
      for(const p of pts)p.y=mix(a.y,b.y,ramp(60,s-85,p.s))
      this.flyovers.push([50,Math.min(s-85,157)])
    }
    // Flying junctions. Keep a full electric clearance above the lower tracks.
    for(const [from,to,h] of useSurveyLift(this)&&german?.fly?.[this.layoutKey]||[]){
      const length=this.code==='DFLIS–DFMT'?315:211
      const lo=Math.max(56,from-length),hi=Math.min(s-56,to+length)
      if(from-lo<94||hi-to<94)continue
      const rise=Math.min(h,Math.min(from-lo,hi-to)*.0915)
      for(const p of pts){
        if(p.s<=lo||p.s>=hi)continue
        const above=ramp(lo,from,p.s,.123)*(1-ramp(to,hi,p.s,.123))
        p.y+=rise*above
      }
      this.flyovers.push([mix(lo,from,.242),mix(hi,to,.242)])
    }
    for(const x of crossings[this.code]||[]){
      const width=this.code==='GVC–VB'?27:Math.min(52,Math.min(x,s-x)*.145)
      for(const p of pts){
        const span=Math.min(239,(p.s<x?x:s-x)-width-50)
        const lift=1-ramp(width,width+span,Math.abs(p.s-x),span<165?.112:.16)
        p.y=mix(p.y,10.142+terrain(p.x,p.z),lift)
      }
      this.flyovers.push([x-width-Math.min(239,x-width-50)*.7,x+width+Math.min(239,s-x-width-50)*.7])
    }
    if(this.rack){
      for(const p of pts)p.y=mix(a.y,b.y,ramp(51,s-51,p.s,.051))
      if(!gradedRack.has(this.code)){
        rackBed(elevation,pts,s,platt)
        gradedRack.add(this.code)
      }
    }else if(german?.capacity){approachDeck(this,pts);finishApproach(this,pts,ramp)}
    if(german?.capacity){
      // The common portion belongs to every joined edge. A survey ramp
      // from just one branch must not start beneath this common tangent.
      for(const p of pts){
        if(p.s<=this.leadA+.001)p.y=a.y
        else if(s-p.s<=this.leadB+.001)p.y=b.y
      }
      if(gradeFit.enabled)applyGrades(this,pts)
    }
    if(a.tunnel&&b.tunnel&&(a.below||b.below||a.country==='DE')){
      for(const p of pts)p.y=Math.min(p.y,terrain(p.x,p.z)-8.44)
    }else if(a.tunnel!==b.tunnel&&!this.tunnels.some(t=>a.tunnel?t.a===0:t.b===s)){
      const enter=a.tunnel,dir=enter?1:-1
      // The mouth, clipping mask and cab blackout share this crossing
      // of the terrain with the tunnel roof. Shallow boxes start at 8.45 m.
      const landing=enter?a:b
      const roof=landing.below&&!landing.main.tunnel?8.5:8.16
      let edge=enter?0:s
      for(let i=enter?0:pts.length-1;i>=0&&i<pts.length;i+=dir){
        const p=pts[i]
        if(p.y+roof>terrain(p.x,p.z))break
        edge=p.s
      }
      const depth=Math.max(57,enter?edge:s-edge)
      // A fitted grade can move the end of the ramp. Keep the opening
      // until the ballast clears the local ground, including on a bend.
      let distance=depth+2
      for(let i=enter?0:pts.length-1;i>=0&&i<pts.length;i+=dir){
        const p=pts[i],at=enter?p.s:s-p.s
        if(at<=depth)continue
        distance=at
        if(p.y>terrain(p.x,p.z)+.98)break
      }
      distance=Math.min(s,distance+4)
      this.mouth={edge:enter?depth:s-depth,end:enter?distance:s-distance}
    }
    this.pointCount=pts.length
    const data=this.samples=new Float64Array(pts.length*stride)
    this.waterMask=undefined
    for(let i=0;i<pts.length;i++){
      const p=pts[i],l=pts[i-1]||p,r=pts[i+1]||p
      const h=i*stride
      data[h]=p.x;data[h+1]=p.z;data[h+2]=p.y;data[h+3]=p.s
      data[h+4]=p.dx;data[h+5]=p.dz;data[h+6]=(r.y-l.y)/(r.s-l.s)
      if(p.wet)(this.waterMask??=new Uint8Array(pts.length))[i]=1
    }
  }
  // Arc-length lookup is shared by rolling stock, sleepers, bridges and cameras.
  point(s:number,offset=0):Pose {
    const p=this.samples,end=this.pointCount-1,stop=(end-1)*stride
    let a=clamp(Math.floor(s/this.length*end),0,end-1)*stride
    while(a>0 && s<p[a+3])a-=stride
    while(a<stop && s>p[a+stride+3])a+=stride
    const b=a+stride,t=(s-p[a+3])/(p[b+3]-p[a+3])
    const x=mix(p[a+4],p[b+4],t),z=mix(p[a+5],p[b+5],t),norm=1/Math.sqrt(x*x+z*z||1)
    const dx=x*norm,dz=z*norm
    return {x:mix(p[a],p[b],t)-dz*offset,z:mix(p[a+1],p[b+1],t)+dx*offset,y:mix(p[a+2],p[b+2],t),dx,dz,grade:mix(p[a+6],p[b+6],t)}
  }
  trackOffset(s:number,sign:number,exitSide:number,entrySide:number,outer=false) {
    const left=s<this.length*.5,st=left?this.floorA:this.floorB,d=left?s:this.length-s
    const start=left?exitSide:entrySide,dir=Math.sign(start)
    const x=st.runningLanes.length===2?dir*lane:st.railOffset(start)
    const open=this.mode==='single'?0:(outer?loop:lane)*sign
    const s0=this.switchStart(st),s1=this.switchEnd()
    if(d<=s0)return x
    if(d>=s1)return open
    const t=(d-s0)/(s1-s0)
    if(st.fastPair||st.centreIsland||this.hohenzollern||s1-s0<58)return mix(x,open,ease(t))
    // A ladder of adjacent points. A reversing train traverses the same
    // turnout as a stopping one, crosses the centre pair once, then takes
    // the outside track if needed. No diagonal across four running lines.
    if(x===open)return x
    const l=dir*lane,r=sign*lane
    if(t<.39)return mix(x,l,ease(t/.39))
    if(!open)return mix(l,0,ease((t-.39)/.61))
    if(t<.61)return mix(l,r,ease((t-.39)/.22))
    return mix(r,open,ease((t-.61)/.39))
  }
  signalPost(st:Station){
    return st.code==='DBHBF'||st.code==='DKK'?63:54
  }
  switchStart(st:Station){
    const long=st.code==='DBHBF'||st.code==='DKK'
    return Math.min(long?62:st.lanes.length>2?54:50,this.length*.36)
  }
  switchEnd(){
    return Math.min(this.length*.495,this.hohenzollern?82:124)
  }
  // The signalling system and the scenery share this envelope. On a
  // short link the fan into the next station can still be abreast of
  // the last points of the previous station (Frankfurt Süd, for example).
  extent(s:number){
    if(s<124&&this.floorA.fastPair||this.length-s<124&&this.floorB.fastPair)
      return this.trackOffset(s,1,loop,loop,this.quad)
    if(this.quad){
      if(s<124&&this.floorA.runningLanes.length===2||this.length-s<124&&this.floorB.runningLanes.length===2)
        return this.trackOffset(s,1,lane,lane,true)
      return loop
    }
    if(s>=124&&s<=this.length-124)return this.mode==='single'?0:lane
    const st=s<=this.length*.5?this.floorA:this.floorB
    const side=st.lanes.length>2?loop:lane
    return this.trackOffset(s,1,side,side)
  }
  travel(s:number,from:Station,fromLane:number,toLane:number):Pose{
    const sign=this.a===from?1:-1
    const u=sign===1?s:this.length-s
    const start=fromLane*this.portA, end=-toLane*this.portB
    const outer=this.quad&&Math.abs(fromLane)===loop
    const side=(d:number)=>this.trackOffset(d,sign*this.handed,sign===1?start:toLane*this.portA,sign===1?end:-fromLane*this.portB,outer)
    const p=this.point(u,side(u))
    const k=(side(u+.2)-side(u-.2))/.4
    const f=sign/Math.sqrt(1+k*k)
    return {...p,dx:(p.dx-k*p.dz)*f,dz:(p.dz+k*p.dx)*f,grade:p.grade*sign}
  }
  boreRadius(s:number){
    const st=s<this.length*.5?this.floorA:this.floorB
    return this.quad?16.34:st.tunnel?7.35:st.tunnelRadius(Math.min(s,this.length-s))
  }
  isUnderground(s:number) {
    if(this.floorA.tunnel&&this.floorB.tunnel)return true
    if(this.mouth)return (this.floorA.tunnel?s<this.mouth.edge:s>this.mouth.edge)||this.tunnels.some(t=>s>t.a&&s<t.b)
    const cover=Math.min(121,this.length*.298)
    return (this.floorA.tunnel && s<cover) || (this.floorB.tunnel && this.length-s<cover)||this.tunnels.some(t=>s>t.a&&s<t.b)
  }
  blockKey(from:Station,i:number,bay=lane){
    const branch=this.quad&&Math.abs(bay)===loop?100000:0
    return (this.id+branch)*1000+(this.a!==from && this.mode!=='single'?500:0)+i
  }
}
export interface Service {
  // Last advertised stop and absolute chainage of the off-board handover.
  onward?:{index:number,end:number,fade:number}
  series:number
  model:Model
  fleet:number
  nodes:Station[]
  links:Link[]
  calls:boolean[]
  overrides:Map<number,boolean[]>
  note?:string
  length:number
  offset:number[]
  fast:boolean
  electric:boolean
  headway:number
  operator:string
  category:string
  references:[Reference[],Reference[]]
}
export function routeFor(graph:Record<string,Station>,codes:string[],hs=false){
  const path:Station[]=[graph[codes[0].toUpperCase()]]
  for(let i=1;i<codes.length;i++){
    const target=graph[codes[i].toUpperCase()],start=path.at(-1)!
    if(!target||!start)throw Error('Unknown station '+codes[i])
    const cost=new Map([[start,0]]),via=new Map<Station,Station>(),done=new Set<Station>(),open=new Set([start])
    while(open.size){
      let best=Infinity, next=start
      for(const s of open) if(cost.get(s)!<best){best=cost.get(s)!;next=s}
      if(next===target)break
      open.delete(next);done.add(next)
      for(const e of next.edges){
        if(e.closed||e.chord||e.scenic)continue
        if(e.mode==='fast'&&!hs)continue
        const dest=e.other(next)
        if(done.has(dest))continue
        const val=best+e.length*(e.mode==='fast'?.6:e.mode==='single'?1.1:1)
        if((cost.get(dest)??Infinity)>val){
          cost.set(dest,val)
          via.set(dest,next)
          open.add(dest)
        }
      }
    }
    const seg:Station[]=[]
    for(let j=target;j!==start;j=via.get(j)!){
      if(!j)throw Error('No path from '+start.code+' to '+target.code)
      seg.push(j)
    }
    path.push(...seg.reverse())
  }
  return path
}

export class Network {
  stations:Station[]=[]
  // Operational branch points have blocks and interlocking but no
  // passenger facilities, atlas label, visit stamp or public call.
  controlPoints:Station[]=[]
  byCode:Record<string,Station>={}
  links:Link[]=[]
  routes:Link[]=[]
  physical:Link[]=[]
  outlets=new Map<string,Link>()
  services:Service[]=[]
  proximity:RailIndex
  stationGrid=new Grid<Station>(380)
  constructor(water:WaterTest=()=>false) {
    for(const [k,v] of Object.entries(data)){
      const st=new Station(k,v)
      this.stations.push(st)
      this.stationGrid.insert(st.x,st.z,st)
      this.byCode[k]=st
    }
    this.controlPoints=this.stations.slice()
    for(const [k,position] of Object.entries(german?.joints??{})){
      const node=new Station(k,['Abzweig '+k.slice(2),...position,0,'DE'])
      this.controlPoints.push(node)
      this.byCode[k]=node
    }
    for(const chain of [...corridors,...branches]){
      const mode=chain[0]==='+'?'single':chain[0]==='*'?'fast':'double'
      const stops=chain.replace(/^[*+]/,'').split(' ').map(s=>this.byCode[s])
      for(let i=1;i<stops.length;i++){
        const a=stops[i-1],b=stops[i]
        if(!a.edges.some(e=>e.other(a)===b))this.links.push(new Link(this.links.length,a,b,mode))
      }
    }
    for(const [series,model,fleet,route,operator,category,fwd,back,masks,note] of patterns){
      const fast=['ICE','IC','ICD','ECD','EC','N','EST','F','RE','TER','TGV','OTC','NJ','ES'].includes(category)
      const codes=route.split(' ')
      const nodes=model==='CARGO'?routeFor(this.byCode,codes):codes.map(k=>this.byCode[k.toUpperCase()])
      const links=nodes.slice(1).map((st,i)=>st.edges.find(e=>e.other(st)===nodes[i])!)
      const calls=nodes.map((st,i)=>i===0 || i===nodes.length-1 || (model!=='CARGO'&&codes[i]===st.code))
      const overrides=new Map<number,boolean[]>()
      for(const [number,mask] of Object.entries(masks||{}))overrides.set(+number,mask.split(' ').map((v,i)=>v===nodes[i].code))
      const service:Service={series,model,fleet,nodes,links,calls,overrides,note,fast,electric:links.every(e=>e.wired),length:0,offset:[0],headway:0,operator,category,references:[fwd,back]}
      this.services.push(service)
      for(const node of new Set(nodes))node.services.push(service)
      nodes[0].turnbacks++;nodes.at(-1)!.turnbacks++
    }
    this.orient()
    if(german)this.connectArms()
    this.routes=this.links
    this.distribute()
    if(german?.capacity)elevate(this.stations)
    // Straight common tangents avoid stacking a slightly different set of
    // points for every outgoing line. Short links and special halls retain
    // the clearance required by the two platforms.
    const leads=new Map<Station,[Link[],Link[]]>()
    for(const e of this.physical)for(const st of [e.floorA,e.floorB]){
      let ends=leads.get(st)
      if(!ends)leads.set(st,ends=[[],[]])
      ends[e.port(st)>0?1:0].push(e)
    }
    for(const [st,ends] of leads)for(const face of ends){
      if(!face.length)continue
      const extended=st.code==='DBHBF'||st.code==='DKK'
      const spread=face.length>1&&!st.fastPair&&!st.tunnel&&!st.deck&&!st.junction&&st.rank>=2
      const lead=Math.max(st.deck?52:44,Math.min(extended?66:spread?94:face.length>1&&!st.fastPair?72:44,
        ...face.map(e=>Math.min(dist(st,e.floor(e.other(st)))*(spread?.305:.261),dist(st,(st===e.floorA?e.knots[0]:e.knots.at(-1))||e.floor(e.other(st)))*.57))))
      for(const e of face)if(e.floorA===st)e.leadA=lead
      else e.leadB=lead
    }
    for(const e of this.physical)e.prepare(water,this.byCode)
    if(german?.capacity){
      // Separate control points keep boundary scenery out of routing,
      // passenger counts, station search and the public platform list.
      for(const [key,[sign,,,speed,name]] of Object.entries(outlets)){
        const from=this.byCode[key.split('_')[0]]
        if(!from)continue
        const path=outline(key),end=path.at(-1)!,p=ll(end.x,end.z)
        const to=new Station('@'+key,[name,p.lon,p.lat,0,from.country])
        to.axis=unit(path.at(-2)!,end)
        const link=new Link(this.physical.length+this.outlets.size,from,to,'double',true)
        link.limit=speed;link.portA=sign;link.portB=-1
        link.handed=from.edges[0]?.handed??1
        link.wired=from.edges.some(e=>e.wired)
        link.knots=path.slice(1,-1)
        link.leadA=Math.max(65,...from.edges.filter(e=>e.port(from)===sign).map(e=>e.lead(from)))
        link.prepare(water,this.byCode)
        from.openEnd=true
        this.outlets.set(key,link)
      }
    }
    this.proximity=new RailIndex(this.physical.concat([...this.outlets.values()]))
    // The fouling point can be far beyond the ends of the platforms where two
    // routes diverge slowly. Measure it on the generated alignments themselves.
    // Only the operating-day simulation uses measured sectional release.
    // The two exhibition loops use fixed block lengths and route locking.
    if(german?.capacity)for(const st of this.controlPoints){
      const edges=st.approaches.flatMap(e=>e.variants?Array.from(e.variants.values()):[e])
      if(edges.length<2)continue
      for(const e of edges){
        const port=e.port(st)
        // Two banks which come together at their far end are protected
        // there. Locking them here as well queues trains at the wrong end.
        const peers=edges.filter(o=>o!==e&&(o.port(st)===port||e.floor(st)!==o.floor(st))&&
          (o.main!==e.main||o.floor(st)===e.floor(st)||o.floor(e.other(st))!==e.floor(e.other(st))))
        if(!peers.length)continue
        const peerSet=new Set(peers)
        // Include both switch fans, rolling stock and sample spacing.
        const probe=(pt:PathPoint,d:number)=>{
          const width=Math.max(lane,e.extent(pt.s))
          this.proximity.visit(pt.x,pt.z,29,p=>{
            if(!peerSet.has(p.link))return
            const safe=width+Math.max(lane,p.link.extent(p.s))+4.83
            if((pt.x-p.x)**2+(pt.z-p.z)**2<safe*safe+16&&Math.abs(pt.y-p.y)<6.6)e.protect(st,d+9)
          })
        }
        if(e.a===st){
          for(let i=0;i<e.pointCount;i++){
            const pt=e.sample(i),d=pt.s
            if(d<115)continue
            if(d>685)break
            probe(pt,d)
          }
        }else{
          for(let i=e.pointCount-1;i>=0;i--){
            const pt=e.sample(i),d=e.length-pt.s
            if(d<115)continue
            if(d>685)break
            probe(pt,d)
          }
        }
      }
    }
    for(const svc of this.services){
      if(german?.capacity&&svc.model==='CARGO')svc.links=this.diagram(svc.nodes,'F'+svc.series)
      let seconds=0
      for(let i=0;i<svc.links.length;i++){
        const link=svc.links[i]
        seconds+=link.length/(Math.min(stock[svc.model].max,link.speed)*.05333)+(svc.calls[i]?58:0)
        svc.offset.push(svc.length+=link.length)
      }
      svc.headway=Math.round(seconds*2/Math.max(svc.fleet,1))
    }
  }
  diagram(nodes:Station[],group:string){
    const levels=german?.capacity?.paths[group]
    return nodes.slice(1).map((s,i)=>{
      const e=nodes[i].edges.find(l=>!l.closed&&l.other(nodes[i])===s)!
      if(!e.variants||!levels)return e
      const a=e.a===s?i+1:i,b=i+i+1-a
      const key=bankMask(levels,a,b)
      return e.variants.get(key)||e
    })
  }
  private connectArms(){
    for(const [via,[x,y]] of Object.entries(chords)){
      // The exhibition loop once bypassed Sloterdijk to avoid a
      // reversal. In the full timetable that curve is the Hemboog bank.
      if(via==='ASS'&&german)continue
      const a=this.byCode[x],b=this.byCode[y],centre=this.byCode[via]
      if(!a||!b||!centre||a.edges.some(e=>e.other(a)===b))continue
      const from=a.edges.find(e=>e.other(a)===centre)
      const to=b.edges.find(e=>e.other(b)===centre)
      if(!from||!to)throw Error('Missing junction '+via)
      const curve=new Link(this.links.length,a,b,'double')
      curve.chord=true
      curve.wired=from.wired&&to.wired
      curve.thirdRail=from.thirdRail&&to.thirdRail
      // Use the existing pair of points at each end. These curves carry
      // direct through trains even when the other branch is a terminus.
      curve.portA=from.port(a);curve.portB=to.port(b)
      curve.limit=Math.min(from.speed,to.speed,dist(a,b)<450?90:140)
      this.links.push(curve)
    }
  }
  private distribute(){
    // Size the blocks using the full day's traffic. Where an express and
    // an S-Bahn alignment share end points the public edge stays unique,
    // while the track geometry and interlocking remain independent.
    const plan=german?.capacity
    const meet=new Set(plan?.meet),trunks=new Set(plan?.parallel)
    let id=this.links.length
    for(const root of this.links){
      if(root.scenic){this.physical.push(root);continue}
      if(meet.has(root.code))root.mode='double'
      if(trunks.has(root.code)&&root.mode!=='single'){
        root.quad=true
        root.a.busy=root.b.busy=true
      }
      const flows=plan?.links[root.code]
      if(!flows){this.physical.push(root);continue}
      const {a,b,portA,portB}=root
      const existing=new Map<number,Link>()
      for(let mask=0;mask<flows.length;mask++){
        const f=flows[mask]
        if(f<0)continue
        const e=existing.size?new Link(id++,a,b,root.mode,true):root
        e.main=root
        e.volume=f
        if(e!==root){
          e.portA=portA;e.portB=portB
          e.clearA=e.clearB=129
        }
        if(mask&21){e.floorA=a.secondLevel(!!(mask&4),!!(mask&16));e.floorA.edges.push(e)}
        if(mask&42){e.floorB=b.secondLevel(!!(mask&8),!!(mask&32));e.floorB.edges.push(e)}
        if((f>=265||trunks.has(root.code))&&e.mode!=='single'){
          e.quad=true
          e.floorA.busy=e.floorB.busy=true
        }
        // The parent line's aggregate traffic must not quadruple every
        // parallel pair in a station fan. Use the bank's own daily flow.
        const divided=flows.filter(count=>count>=0).length>1
        if(e.floorA.narrowTunnel)e.floorA.busy=false
        if(e.floorB.narrowTunnel)e.floorB.busy=false
        if(e.floorA.narrowTunnel||e.floorB.narrowTunnel||
           (divided&&f<206&&!e.regionalLimit)||
           [e.floorA,e.floorB].some(st=>st.main!==st&&(parallelLines.has(st.code)||ringBridges.has(st.code)))||
           (a.code==='DDH'||b.code==='DDH')&&e.relief||
           (a.code==='DRK'||b.code==='DRK')&&e.relief&&f<120||
           (a.code==='DFF'||b.code==='DFF')&&f<100||e.floorA.rhinePair||e.floorB.rhinePair||
           e.floorA.throughTunnel||e.floorB.throughTunnel||e.floorA.branchPair||e.floorB.branchPair||e.hohenzollern&&e.floorA.rhinePair||e.floorA.westtak||e.floorB.westtak)e.quad=false
        if(e.floorA.westtak)e.portA=b.code==='ASDL'?1:-1
        if(e.floorB.westtak)e.portB=a.code==='ASDL'?1:-1
        if(f>65&&e.mode==='single'&&e.relief)e.mode='double'
        this.physical.push(e)
        existing.set(mask,e)
      }
      root.variants=existing
    }
    // Crossing platforms need their own tangent (Nord-Süd vs Stadtbahn).
    for(const upper of this.stations){
      const st=upper.lower
      if(!st||st.annex||upper.code==='BFN'||st.westtak)continue
      const list=st.edges.slice().sort((a,b)=>b.volume-a.volume)
      const dirs=list.map(e=>e.vec(st))
      // Even two near-perpendicular branches are normally opposite ends
      // of one through platform. Projection alone would create a false
      // reversing terminus at every sharp curve of a suburban trunk.
      const pass:number[][]=[]
      for(const service of upper.services){
        for(let i=1;i+1<service.nodes.length;i++){
          if(service.nodes[i]!==upper)continue
          const a=list.findIndex(e=>e.main===service.links[i-1])
          const b=list.findIndex(e=>e.main===service.links[i])
          if(a>=0&&b>=0&&a!==b)pass.push([a,b])
        }
      }
      if(list.length===2&&!pass.length)pass.push([0,1])
      let best=-Infinity
      for(let mask=0;mask<(1<<list.length);mask++){
        const sides=dirs.map((_,i)=>mask>>i&1?1:-1)
        const sum=dirs.reduce((v,d,i)=>plus(v,d,sides[i]),{x:0,z:0})
        const axis=unit({x:0,z:0},sum)
        if(axis.x<0||axis.x===0&&axis.z<=0)continue
        const penalty=dirs.reduce((n,d,i)=>n+curvePenalty(dot(axis,d)*sides[i]),0)
        const score=dot(axis,sum)-penalty-Math.sqrt(pass.filter(([i,j])=>sides[i]===sides[j]).length)*7
        if(score<=best)continue
        best=score
        st.axis=axis
        list.forEach((e,i)=>{if(e.a===upper)e.portA=sides[i];else e.portB=sides[i]})
      }
      // The north–south hall under the Berlin Stadtbahn crosses the
      // elevated tracks at right angles. The approaches curve after it.
      if(ringBridges.has(upper.code)){
        const angle=Math.atan2(upper.axis.z,upper.axis.x)
        const sign=Math.sign(st.axis.z*upper.axis.x-st.axis.x*upper.axis.z)||1
        // Retain the handedness chosen from the timetable, but allow the
        // crossing to clear the edges of the lower canopy within 32 m.
        const a=angle+sign*(upper.code==='DBWKR'?1.13:1.32)
        st.axis={x:Math.cos(a),z:Math.sin(a)}
      }
      if(upper.code==='DBHBF')st.axis={x:-upper.axis.z,z:upper.axis.x}
      // The Stammstrecke dives beside, not across, the Starnberg wing.
      if(['DFF','DMH','DTS','DLL','DAA'].includes(upper.code))st.axis=upper.axis
    }
  }
  private orient(){
    // At a junction each branch must enter one throat. Find the two groups that
    // keep the most through services continuous, then fit the platform tangent.
    for(const s of this.controlPoints){
      // At Centraal the Cuypers hall faces south and the IJ is north.
      const es=s.edges,dirs=es.map(e=>e.vec(s)), angle=s.code==='ASD'&&german?.capacity?191:axisAngle[s.code]
      const fixed=angle!==undefined
      const axis=fixed?{x:Math.cos(angle*Math.PI/180),z:Math.sin(angle*Math.PI/180)}:dirs[0]
      if(termini[s.code]){
        const [out,through]=termini[s.code]
        s.axis=axis
        for(const e of es){
          const port=e.other(s).code===through?-out:out
          if(s===e.a)e.portA=port
          else e.portB=port
        }
        continue
      }
      const passes:number[][]=[]
      for(const svc of s.services){
        for(let i=1;i<svc.nodes.length-1;i++)if(svc.nodes[i]===s)
          passes.push([es.indexOf(svc.links[i-1]),es.indexOf(svc.links[i])])
      }
      let best=-Infinity
      for(let mask=0;mask<(1<<es.length);mask++){
        const p=es.map((_,i)=>mask>>i&1?1:-1)
        const sum=dirs.reduce((a,d,i)=>plus(a,d,p[i]),{x:0,z:0})
        const dir=fixed?axis:unit({x:0,z:0},sum)
        if(!fixed && (dir.x<-.001||dir.x===0&&dir.z<0))continue
        const german=s.country==='DE'||s.country==='CH'||s.country==='AT'
        const penalty=dirs.reduce((n,d,i)=>n+(german?curvePenalty(dot(dir,d)*p[i]):Math.max(0,-dot(dir,d)*p[i]-.2)*30),0)
        const reversals=passes.filter(([a,b])=>p[a]===p[b]).length
        const score=dot(dir,sum)-penalty-(german?Math.sqrt(reversals)*7:reversals*8)
        if(score>best){
          best=score;s.axis=dir
          es.forEach((e,i)=>{if(s===e.a)e.portA=p[i];else e.portB=p[i]})
        }
      }
    }
  }
  clear(x:number,z:number,r:number) {
    let ok=true
    this.proximity.visit(x,z,r+14,p=>{
      // An entirely covered track does not interrupt a city block, avenue
      // or canal. Keep the protected strip on each rising approach.
      if(p.link.isUnderground(p.s)&&p.y+8.18<terrain(p.x,p.z))return
      const radius=p.link.quad?r+loop-lane:r
      if((p.x-x)**2+(p.z-z)**2<radius*radius+22)ok=false
    })
    return ok
  }
}

