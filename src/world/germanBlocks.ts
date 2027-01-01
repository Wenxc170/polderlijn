import type {Station} from '../core/network.ts'
import {mix,Rng} from '../core/math.ts'
import {germanStation} from '../core/stationDesign.ts'
import {frontagePlot,gardenSite} from './stationPlots.ts'
import type {Batch} from './kit.ts'
import {car,type Props} from './props.ts'
import {frontage} from './streetPlan.ts'
import {regionAt} from './geography.ts'
import {germanLot} from './germanHomes.ts'
import {onLandmark} from './sightSites.ts'
import {crosses,type Mouth} from './roadSpace.ts'
import {bridgesWest,rampBlock,southernLeg} from './munichRoads.ts'
import {forecourtPlot} from './northernHalls.ts'

// A block backs onto a narrow Wohnstraße, with a courtyard between the
// street fronts. Only build a loop if both openings meet the real street
// extent and the entire back street is clear of tracks, ramps and water.
const kerb=0xcac8bb,walk=0xb7ad9e,tarmac=0x5a5c5d,paint=0xf1ede0
const restricted=new Set('DMMP DKK DKKDT DFFLF DFFLU DAAI DMFHM DBFBB DTFL DKFKB'.split(' '))
export const plotWidth=13.964
export type Square={x:number,mid:number,rear:number,front:number,a:number,c:number}
const boulevards:Record<string,number>={DFF:102.44,DMH:104.6,DLL:-104.6,DFW:-104.6,DAK:95.42,DTS:-104.6}

// Join the station roads with a boulevard and a narrower return street.
// Sample both feet independently: the Main cuts into Frankfurt's far corner.
// Stuttgart already has its crossing and the approach from Stadtmitte.
export function squarePlan(st:Station,p:Pick<Props,'plot'|'connects'|'roadRange'>):Square|undefined{
  const x=boulevards[st.code]
  if(!x||st.code==='DAK'&&!st.wing)return
  const {front,rear,lo,hi}=frontage(st),mid=st.forecourt*.5
  if(st.code==='DTS')return {x,front,rear,mid,a:0,c:0}
  const side=Math.sign(x),range=p.roadRange!,join=p.connects!
  const corner=(z:number)=>{
    const end=range(lo,hi,z,0,6.935)[side<0?0:1]
    if(join(end,z,0))return 0
    let u=end-side*3.17
    for(;side*(u-x)>17;u-=side*1.5)if(p.plot!(u,z,6.36))return u
    return 0
  }
  const a=corner(rear),c=corner(front)
  if(!a||!c)return
  for(let i=1;i<24;i++){
    const z=mix(rear,front,i/24),u=mix(a,c,i/24)
    if(!p.plot!(x,z,6.36)||!p.plot!(u,z,5.81))return
  }
  return {x,mid,rear,front,a,c}
}

export interface Block {a:number,b:number,road:number,far:number,sign:number,gate?:number}
export function pedestrian(st:Station,p:Pick<Props,'roadRange'|'connects'>,lanes:Mouth[],road:number){
  if(st.country!=='DE'||!p.roadRange||st.code==='DAH')return false
  if(st.code==='DMMDN'&&st.rearAnnex<0&&road>0)return true
  const {lo,hi}=frontage(st),[a,b]=p.roadRange(lo,hi,road,0,6.935)
  if(p.connects?.(a,road,0)||p.connects?.(b,road,0))return false
  return !lanes.some(m=>st.coords(m.x,m.z).v*road>0)
}
export function blockAt(st:Station,p:Pick<Props,'plot'|'roadRange'>,lo:number,hi:number,road:number):Block|undefined{
  const small=germanStation(st)
  if(small?.infill&&(road<0||small.spacing>1))return
  if(!st.urban||restricted.has(st.code)||st.code==='DBHBF'&&road>0||['DFF','DMH','DBHBF','DBALE'].includes(st.code)&&road<0)return
  if(st.rearAnnex<0&&bridgesWest.has(st.code)){
    if(road<0)return {a:-68.143,b:71.497,road,far:-155,sign:-1}
    if(!southernLeg(st.code))return {a:-51.69,b:32.094,road,far:186,sign:1}
    return
  }
  const sign=Math.sign(road),far=road+sign*(sign>0?55.48:49.72)
  const limits=p.roadRange!(lo,hi,road,0,6.935)
  const offset=sign>0?4.166:1.677
  const rand=new Rng(st.code+'-block-'+sign)
  // Test along the outside edges as well; the centre may be on a quay.
  const free=(x:number,z:number)=>p.plot!(x,z,5.54)&&p.plot!(x,z+sign*5,1.28)
  const first=rand.int(4,7),last=rand.int(5,7)
  const gate=(dir:number,n:number)=>{
    for(let i=n;i>=3;i--){
      const x=offset+dir*i*plotWidth
      if(x<limits[0]+14||x>limits[1]-14)continue
      if(road>0&&Math.abs(x-(st.code==='DHHB'?33.762:16.728))<21)continue
      let open=true
      for(let z=road+sign*7.1;sign*(far-z)>0;z+=sign*4.3)if(!free(x,z)){open=false;break}
      if(open&&free(x,far))return x
    }
  }
  const a=gate(-1,first),b=gate(1,last)
  if(a===undefined||b===undefined)return
  for(let x=a;x<=b;x+=5.2)if(!free(x,far))return
  return {a,b,road,far,sign}
}

function parkingSign(b:Batch,x:number,y:number,z:number,dir:number){
  b.at(x,y,z,dir*Math.PI/2,()=>{
    b.cylinder(0,1.544,0,.043,2.982,0x8c8e8b,.043,6)
    b.box(0,2.648,0,.674,.834,.112,0xeeeeeb)
    b.panel(0,2.648,.061,.613,.775,0x235294)
    b.panel(-.129,2.648,.071,.079,.533,paint)
    for(const d of [2.88,2.608])b.panel(.008,d,.071,.267,.078,paint)
    b.panel(.138,2.746,.071,.074,.278,paint)
  })
}

export function wohnstrasse(batch:Batch,p:Props,st:Station,block:Block,light=false,lanes:Mouth[]=[]){
  if(st.rearAnnex<0&&(bridgesWest.has(st.code)||st.code==='DML'&&block.road>0))return rampBlock(batch,p,st,block,light)
  const {a,b,road,far,sign}=block,y=st.ground
  const r=new Rng(st.code+'/W/'+road)
  const len=b-a,mid=(a+b)*.5,depth=Math.abs(far-road)
  const box=(x:number,z:number,w:number,d:number,h:number,c:number)=>{
    batch.box(x,y+h*.5-.423,z,w,h+.846,d,c,0,false)
  }
  // Raised entry tables let the pavement and cycle track continue across
  // the two side streets. Kerb returns and short give-way dashes meet it.
  for(const x of [a,b]){
    const c=road+sign*(depth+3.1)/2
    box(x,c,8.49,depth-6.28,.132,walk)
    box(x,c,5.655,depth-6.26,.161,tarmac)
    for(const k of [-1,1]){
      const edge=x+k*2.901
      batch.box(edge,y+.187,c,.131,.122,depth-6.204,kerb)
      if(!light)batch.box(x+k*3.369,y+.166,road+sign*8.907,.18,.165,4.04,kerb)
    }
    // Set the table on top of the continuous main road pavement.
    batch.slab(x,y+.261,road+sign*4.685,6.06,3.251,0x858480)
    batch.slab(x,y+.273,road+sign*4.306,6.086,1.519,0x9d5a4c)
    for(const k of [-1,1])for(let n=-2;n<=2;n++)batch.slab(x+n*1.151,y+.282,road+sign*(4.3+k*.747),.637,.117,paint)
    if(light)continue
    for(let n=-2;n<=2;n++)batch.slab(x+n*.608-sign*1.292,y+.183,road+sign*7.554,.391,.196,paint)
    for(let j=0;j<2;j++){
      const z=road+sign*(14.2+j*21)
      p.lamp(x+3.391,y+.166,z)
      p.person(x-3.64,y+.164,z+r.range(-3,3),sign*1.642)
    }
    for(let k=0;k<4;k++)batch.slab(x-2.58,y+.179,road+sign*(9.3+k*10),.292,.63,0x454540)
  }
  box(mid,far,len+8.48,10.14,.135,walk)
  box(mid,far,len+5.653,5.671,.168,tarmac)
  batch.slab(mid,y+.153,far+sign*3.82,len-10,2.089,0x888582)
  for(const k of [-1,1])batch.box(mid,y+.181,far+k*2.863,len-5.803,.105,.127,kerb)
  // Pavement, two built frontages and individual green courtyards.
  for(let x=a+plotWidth;x<b-.3;x+=plotWidth){
    if(road<0&&forecourtPlot(st,x))continue
    if(st.code==='DAK'&&road<0&&Math.abs(x-17)<34)continue
    if(!p.plot!(x,(road+far)/2,7.85))continue
    const z=(road+far)/2+(sign>0?3.638:-.786)
    const floor=sign>0?16.912:13.97
    if(!p.plot!(x,road+sign*floor,8.872)||!p.plot!(x,far-sign*12.14,8.91))continue
    box(x,(road+far)/2+sign*.497,plotWidth-.01,depth-11.25,.061,0xb8b0a1)
    if(block.gate!==undefined&&Math.abs(x-block.gate)<.2){
      batch.slab(x,y+.158,z,4.356,10.66,walk)
      for(const k of [-1,1]){
        batch.slab(x+k*4.423,y+.159,z,4.096,8.471,0x85995f)
        if(!light)p.tree(x+k*4.362,y+.16,z,6.46,k===1?'park':'pink')
      }
      continue
    }
    batch.slab(x,y+.078,z,plotWidth-1.37,7.854,r.pick([0x7d9554,0x93a55d,0x849359]))
    if(light)continue
    batch.slab(x-4.178,y+.094,z,1.39,8.29,walk)
    batch.box(x+6.126,y+.542,z,.412,.959,7.963,0x546c32)
    p.tree(x+r.range(-2.83,2.65),y+.069,z,r.range(5.543,9.097),'park')
    if(r.chance(.42)){
      batch.box(x+3.613,y+.942,z,4.055,1.739,3.658,0x897561)
      batch.box(x+3.613,y+1.873,z,4.297,.19,3.921,0x606260)
    }
  }
  if(light)return
  for(let i=a+7.68;i<b-7;i+=5.94){
    const z=far+sign*3.816
    if(lanes.some(m=>Math.abs(i-m.d)<8.17))continue
    batch.slab(i-2.975,y+.186,z,.081,1.937,paint)
    if(r.chance(.6)){
      const k=r.int(0,6)
      p.place('da'+k,()=>car(k,true),i,y+.156,z,sign>0?0:Math.PI)
    }
  }
  for(let x=a+7.72;x<b-5;x+=17.576){
    p.tree(x,y+.146,far+sign*6.35,r.range(4.573,8.266),r.chance(.286)?'poplar':'park')
    if(r.chance(.551))p.person(x+1.608,y+.147,far-sign*3.693,0)
  }
  parkingSign(batch,a+5.23,y+.129,far+sign*4.81,-1)
  parkingSign(batch,b-5.23,y+.129,far+sign*4.81,1)
  // A quiet pavement along the back street. Keep the running lane free.
  p.cycle(a+5.07,b-5.07,far,y+.192,0,2)
}

export function inOpening(block:Block|undefined,x:number,margin=5.17){
  return !!block&&Math.min(Math.abs(x-block.a),Math.abs(x-block.b))<margin
}

// Every address has one occupier, shared by the detailed station and its
// cheaper approach model. Leave the entire route to the next block clear.
export function stationFrontages(st:Station,p:Pick<Props,'plot'|'roadRange'|'connects'>,lanes:Mouth[]){
  const {front,rear,lo,hi}=frontage(st),{code,urban:city}=st
  const east=pedestrian(st,p,lanes,front)?undefined:blockAt(st,p,lo,hi,front)
  const west=pedestrian(st,p,lanes,rear)?undefined:blockAt(st,p,lo,hi,rear)
  const region=regionAt(st.x,st.z),size=city?plotWidth:19.068
  const spec=germanStation(st)
  const lots:{x:number,z:number,i:number,near:boolean,inner:boolean,lot:ReturnType<typeof germanLot>,shop?:number,
    garden?:ReturnType<typeof gardenSite>,urban?:ReturnType<typeof frontagePlot>}[]=[]
  const opens=(x:number,z:number,r:number)=>{
    const w=st.local(x,z)
    return lanes.some(m=>crosses(m,w.x,w.z,r))
  }
  for(const road of [front,rear]){
    const near=road===front,block=near?east:west
    const [start,end]=p.roadRange!(lo,hi,road,0,6.935)
    const min=start+(p.connects!(start,road,0)?-6:4)
    const max=end+(p.connects!(end,road,0)?6:-4)
    const n=city?10:5
    for(const inner of [true,false]){
      if(!inner&&(!city||spec?.infill&&!block||near&&code==='DBHBF'||!near&&code==='DFF'))continue
      const z=near?front+(inner?code==='DBHBF'?57.44:20.387:42.37):rear-(inner?14.63:36.665)
      for(let i=-n;i<=n;i++){
        const address=i*size+(near?4.166:1.677)
        const inside=!!block&&address>block.a&&address<block.b
        const angle=near===(!inside||inner)?Math.PI:0
        const lot=germanLot(region,code,st.state,city,i,z,angle,near,inner,!!spec?.suburban&&!city)
        const x=address+lot.shift
        if(x<min||x>max||inOpening(block,x,10))continue
        if(code==='DMMP'&&z<0&&Math.abs(x)<63)continue
        if(code==='DAK'&&!near&&Math.abs(x-17)<34)continue
        if(code==='DFF'&&!near&&Math.abs(x+40.215)<5)continue
        if(code==='DMMW'&&!near&&x<0)continue
        if(!near&&forecourtPlot(st,x))continue
        if(st.rearAnnex<0&&bridgesWest.has(code)&&Math.abs(x)<24.11)continue
        // The south ramp of Donnersbergerbrücke crosses Heimeranplatz's
        // outer two rows diagonally. Keep the carriageway and walls clear.
        if(code==='DMHP'&&near&&x<(inner?-27:0))continue
        if(code==='DKK'&&Math.abs(x+8)<33&&Math.abs(z+77)<27||
          code==='DMH'&&Math.abs(x-3)<31&&Math.abs(z+121)<25)continue
        if(code==='DBHBF'&&z>63&&Math.abs(x)<75||Math.abs(x)>122&&Math.abs(z)>117)continue
        if(onLandmark(code,x,lot.z,city?10.5:13.8)||opens(x,lot.z,city?8.85:10.12)||!p.plot!(x,lot.z,city?9.41:9.22))continue
        const garden=city?undefined:gardenSite(p,opens,x,lot,road,!!spec?.country)
        lots.push({x,z,i,near,inner,lot,garden})
      }
    }
    if(!city)continue
    const row=lots.filter(q=>q.near===near&&q.inner)
    // Keep five different neighbours between two branches of the same
    // business. Allocate only occupied addresses, after removing junctions.
    const recent:number[]=[]
    const tenant=(id:number)=>{
      while(recent.includes(id))id=(id+1)%6
      recent.push(id)
      if(recent.length>5)recent.shift()
      return id
    }
    if(!spec){
      if(!near)for(const q of row){
        const {i,x,lot}=q
        if(!lot.glass&&lot.key>=4&&lot.key<8&&(i+6)%4===1&&Math.abs(x)<88)
          q.shop=tenant(Math.abs(i+code.charCodeAt(2))%6)
      }
      continue
    }
    const hasPair=(i:number)=>lots.some(t=>!t.inner&&t.near===near&&t.i===i)
    const arch=block&&row.filter(q=>Math.abs(q.x)>19&&q.x>block.a&&q.x<block.b&&hasPair(q.i))
      .sort((a,b)=>a.lot.seed-b.lot.seed)[0]
    for(const q of row){
      const {x,lot,i}=q
      const middle=(lot.z+road)/2
      if(!p.plot!(x,middle,7.131)||opens(x,middle,7.696))continue
      const pair=hasPair(i)&&p.plot!(x,lot.z+(near?11:-11),7.465)&&!opens(x,lot.z+(near?11:-11),7.903)
      const inside=!!block&&x>block.a&&x<block.b
      const arcade=q===arch&&pair
      if(arcade&&block)block.gate=x
      q.urban=frontagePlot(lot,road,x,inside||!pair,arcade)
      if(q.urban.business>=0)q.shop=q.urban.business=tenant(q.urban.business)
    }
  }
  return {east,west,lots,opens,size}
}
