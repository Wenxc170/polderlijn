import {dist2,terrain,type XZ} from '../core/math.ts'
import type {Network,Station} from '../core/network.ts'
import type {Geography} from './geography.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'
import {frontage} from './streetPlan.ts'
import {districtStreets} from './districtStreets.ts'
import {nearHighways,underRoad} from './highways.ts'
import {shopfront} from './germanRoads.ts'
import {wohnhaus} from './germanHomes.ts'

type End=XZ & {st:Station,u:number,v:number,dx:number,dz:number}
type Join={a:End,b:End}
const ends=new WeakMap<Station,End[]>(),matches=new WeakMap<End,End|null>()
function tips(net:Network,geo:Geography,st:Station){
  const hit=ends.get(st)
  if(hit)return hit
  const result:End[]=[]
  ends.set(st,result)
  if(st.country!=='DE'||st.streetStop||['DKK','DKKDT','DAH','DMMP'].includes(st.code))return result
  const p=districtStreets(net,geo,st),{front,rear,lo,hi}=frontage(st)
  for(const v of [front,rear]){
    const [a,b]=p.roadRange(lo,hi,v,0,6.935)
    if(b-a<24)continue
    for(const u of [a,b]){
      if(p.connects(u,v,0))continue
      const side=u===a?-1:1
      result.push({...st.local(u,v),st,u,v,dx:side*st.axis.x,dz:side*st.axis.z})
    }
  }
  return result
}

// Two short, almost head-on streets often stop a few metres apart at a
// station boundary. A mutual match makes the join independent of which
// district entered the camera first.
function nearest(net:Network,geo:Geography,a:End){
  const hit=matches.get(a)
  if(hit!==undefined)return hit
  let closest=52**2,next:End|null=null
  net.stationGrid.visit(a.x,a.z,227,st=>{
    if(st===a.st||dist2(a,st)>227**2||Math.abs(st.ground-a.st.ground)>.65)return
    for(const b of tips(net,geo,st)){
      const d=dist2(a,b)
      if(d>closest||d<12)continue
      const x=b.x-a.x,z=b.z-a.z,length=Math.sqrt(d)
      if((a.dx*x+a.dz*z)<length*.68||(b.dx*x+b.dz*z)>-length*.68||a.dx*b.dx+a.dz*b.dz>-.63)continue
      const bridges=nearHighways(net,a.x,a.z,length+8)
      const p=districtStreets(net,geo,a.st)
      let safe=true
      for(let i=0;i<=length&&safe;i+=3){
        const u=a.x+x*i/length,v=a.z+z*i/length,q=a.st.coords(u,v)
        safe=net.clear(u,v,14.3)&&p.freePlot(q.u,q.v,8)&&!bridges.some(h=>underRoad(h,u,v,8))&&
          Math.abs(terrain(u,v)-a.st.ground)<.71&&geo.dry(u,v)&&
          geo.dry(u+7*z/length,v-7*x/length)&&geo.dry(u-7*z/length,v+7*x/length)
      }
      if(!safe)continue
      closest=d;next=b
    }
  })
  matches.set(a,next)
  return next as End|null
}
export function streetJoins(net:Network,geo:Geography,st:Station){
  const pairs:Join[]=[]
  for(const a of tips(net,geo,st)){
    const b=nearest(net,geo,a)
    if(b&&nearest(net,geo,b)===a)pairs.push({a,b})
  }
  return pairs
}
function link(st:Station,batch:Batch,{a,b}:Join){
  const length=Math.sqrt(dist2(a,b)),n=Math.max(1,Math.ceil(length/5))
  const at=(i:number,d:number,h:number):Pt=>{
    const t=i/n,r=1-t
    const x=a.x*r+b.x*t-(a.dz*r-b.dz*t)*d
    const z=a.z*r+b.z*t+(a.dx*r-b.dx*t)*d
    const p=st.coords(x,z)
    return [p.u,a.st.ground*r+b.st.ground*t+h,p.v]
  }
  for(let i=0;i<n;i++){
    const band=(offset:number,w:number,h:number,c:number)=>{
      const l=offset+w/2,r=offset-w/2
      batch.face(at(i,l,h),at(i+1,l,h),at(i+1,r,h),at(i,r,h),c)
    }
    band(0,6.42,.138,0x52565b)
    if(!(i%2))band(0,.12,.152,0xf1f1ea)
    for(const k of [-1,1]){
      band(k*4.731,3.039,.215,0xb6b5aa)
      band(k*4.301,1.926,.239,0x777979)
      band(k*3.255,.19,.247,0xc9c6bf)
      band(k*3.021,.087,.162,0xe8e9e5)
    }
  }
}
// Arnulf-Klett-Platz runs across the head of the terminus. Project the
// incoming city street onto the boulevard instead of stopping at the edge
// of the station block. The other approach joins by the shared curve above.
function stuttgartSquare(net:Network,geo:Geography,st:Station,b:Batch,p:Props,light:boolean){
  const near=net.byCode.DTSMI
  if(!near)return
  const {front,rear}=frontage(st),{front:v,lo,hi}=frontage(near)
  const x=-104.6,y=st.ground,stone=0xbcb4a3,paint=0xf2eedd,tar=0x53595b
  const end=districtStreets(net,geo,near).roadRange(lo,hi,v,0,6.935)[1]
  const tip=near.local(end,v),a=st.coords(tip.x,tip.z)
  const dx=near.axis.x*st.axis.x+near.axis.z*st.axis.z
  const dz=near.axis.z*st.axis.x-near.axis.x*st.axis.z
  const len=(x-a.u)/dx,tee=a.v+dz*len
  const angle=Math.atan2(dz,dx)
  b.at(a.u,y,a.v,angle,()=>{
    b.box(len/2,.052,0,len+.04,.246,12.482,stone,0,false)
    b.slab(len/2,.188,0,len+.04,6.39,tar)
    for(const side of [-1,1]){
      b.slab((len-7.6)/2,.207,side*4.332,len-7.6,1.89,0x777979)
      b.slab((len-7.6)/2,.222,side*3.029,len-7.6,.143,paint)
    }
    for(let i=4;i<len-12;i+=7.83)b.slab(i,.202,0,3.28,.111,paint)
  })
  const mid=(front+rear)/2,depth=front-rear
  b.box(x,y+.012,mid,16.44,.268,depth+6.52,stone,0,false)
  b.slab(x,y+.202,mid,8.73,depth+6.312,tar)
  for(const z of [rear,front,tee]){
    const east=z!==tee
    b.slab(x+(east?2.71:-2.71),y+.266,z,8.83,6.47,tar)
  }
  for(let z=rear+6;z<front-5;z+=8.67)b.slab(x,y+.226,z,.122,3.137,paint)
  for(const k of [-1,1]){
    b.slab(x+4.12*k,y+.221,mid,.135,depth-9,paint)
    const ranges=k<0?[[rear+5.8,tee-7.06],[tee+6.27,front-3.26]]:[[rear+3.26,front-3.26]]
    for(const [a,d] of ranges){
      b.box(x+6.241*k,y+.148,(a+d)/2,3.946,.191,d-a,stone,0,false)
      b.slab(x+5.409*k,y+.255,(a+d)/2,1.775,d-a,0x976056)
    }
  }
  for(const z of [rear+8.21,1.5,front-7.41]){
    for(let i=-4;i<=4;i++)b.slab(x+i*.916,y+.264,z,.531,2.761,paint)
    if(light)continue
    for(const k of [-1,1]){
      p.lamp(x+k*7.126,y+.248,z+k*1.95,k*Math.PI/2)
      p.person(x+k*7.394,y+.251,z,Math.PI/2)
      b.box(x+4.68*k,y+1.597,z-2.29*k,.119,3.3,.152,0x39444b)
      b.box(x+4.68*k,y+3.29,z-2.29*k,.341,1.103,.385,0x273b41)
      b.box(x+4.68*k,y+3.04,z-2.49*k,.199,.201,.061,0x51a864,-.66)
    }
  }
  if(!light){
    p.traffic(rear+7.2,tee-9,-x,y+.219,Math.PI/2,3,false,true)
    p.cycle(rear+6,front-6,-x-5.434,y+.261,Math.PI/2,3)
  }
  const shops=[-26.73,-12.66,1.41,15.48,51.62]
  for(let z=65.69;z<front-12;z+=14.07)shops.push(z)
  for(const [i,z] of shops.entries()){
    const u=x-15.72,key=4+(i+1)%4
    if(!p.plot!(u,z,9.21))continue
    b.box(u,y-.184,z,15.36,.526,14,stone,0,false)
    if(light)b.at(u,y,z,-Math.PI/2,()=>wohnhaus(key,true,b))
    else{
      p.place('de:'+key,()=>wohnhaus(key),u,y-.119,z,-Math.PI/2,.99,i%2?.81:.93,1)
      shopfront(b,p,[2,3,1,0,4,5][i%6],u,y,z,1,-Math.PI/2)
    }
  }
}
export function adjacentStreets(net:Network,geo:Geography,st:Station,b:Batch,p:Props,light:boolean){
  const joins=streetJoins(net,geo,st)
  const connects=p.connects!
  p.connects=(u,v,angle)=>{
    if(!angle&&joins.some(j=>Math.abs(j.a.u-u)<.01&&j.a.v===v))return 'quay'
    return connects(u,v,angle)
  }
  for(const pair of joins)if(st.code<pair.b.st.code)link(st,b,pair)
  if(st.code==='DTS')stuttgartSquare(net,geo,st,b,p,light)
}
