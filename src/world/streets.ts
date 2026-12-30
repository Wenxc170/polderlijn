import {Batch, type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {deadEndSign} from './germanRoads.ts'
import {gardenWalk,gardenLink} from './streetPlan.ts'

const stone=0xbdb3a2,asphalt=0x525b5e,white=0xedead5,bikepath=0xb55d49,iron=0x354749
type StreetProps=Pick<Props,'roadRange'|'connects'|'avenues'> & Partial<Pick<Props,'traffic'|'cycle'>>

// In a short pocket between tracks the path turns round its own planted
// island. The outer kerb stays clear for lamps and house entrances.
function stationGarden(b:Batch,lo:number,hi:number,y:number,z:number){
  const mid=(lo+hi)/2,span=hi-lo-4
  const bed=(r:number,h:number,c:number)=>{
    const center:Pt=[mid,y+h,z]
    let prev:Pt=[mid+span/2,y+h,z+r]
    for(const k of [1,-1])for(let i=1;i<=9;i++){
      const a=Math.min(i,8)*Math.PI/8
      const q:Pt=[mid+k*((i===9?-1:1)*span/2+Math.sin(a)*r),y+h,z+k*Math.cos(a)*r]
      b.face(prev,q,center,null,c)
      b.face([prev[0],y-.262,prev[2]],[q[0],y-.262,q[2]],q,prev,c)
      prev=q
    }
  }
  bed(5.22,.108,0x8c9e66)
  bed(3.85,.147,0xc4b596)
  bed(2.14,.176,0xafa38e)
  bed(1.92,.205,0x809553)
  const count=Math.max(2,1+Math.round(span/10))
  for(let i=0;i<count;i++){
    const x=lo+2+span*i/(count-1),v=z+(i%2?.314:-.273)
    const h=3.82+Math.cos(x)*.59
    b.cylinder(x,y+1.49,v,.139,2.7,0x775539,.088,6)
    b.orb(x,y+h,v,1.712,h*.532,1.692,i%2?0x679046:0x81a446,7,5)
    if(i===0)continue
    const u=x-span*.5/(count-1),k=i%2?1:-1
    b.box(u,y+.61,z+k*1.628,1.95,.109,.526,0x946844)
    b.box(u,y+.934,z+k*1.394,1.95,.337,.086,0x9d7250)
    for(const s of [-1,1])b.box(u+s*.724,y+.45,z+k*1.537,.108,.49,.359,iron)
    if(span>17&&i%2)b.slab(u,y+.154,z+Math.sign(z)*4.946,1.846,2.71,0xc4b596)
  }
}

type StreetOptions={bay?:number,pedestrian?:boolean,profile?:(x:number)=>number}

// Only the few avenues which extend onto a hillside pay for segmentation.
// All strips, kerbs and paint share the same breakpoints, including dashes
// that extend across two pieces of pavement.
function slopedLane(b:Batch,lo:number,hi:number,profile:(x:number)=>number){
  const n=Math.ceil((hi-lo)/3.52),step=(hi-lo)/n
  const levels=Array.from({length:n+1},(_,i)=>profile(lo+i*step))
  const height=(i:number,x:number)=>levels[i]+(levels[i+1]-levels[i])*((x-lo)/step-i)
  return (x:number,y:number,z:number,w:number,d:number,col:number,h:number)=>{
    const end=x+w/2
    const v=z+d/2,u=z-d/2
    let a=x-w/2
    for(let i=Math.max(0,Math.min(n-1,Math.floor((a-lo)/step)));i<n&&a<end-.0001;i++){
      const c=i===n-1?end:Math.min(end,lo+(i+1)*step)
      const l=y+height(i,a),r=y+height(i,c)
      b.face([a,l,v],[c,r,v],[c,r,u],[a,l,u],col)
      if(h){
        b.face([a,l-h,v],[c,r-h,v],[c,r,v],[a,l,v],col)
        b.face([c,r-h,u],[a,l-h,u],[a,l,u],[c,r,u],col)
      }
      a=c
    }
  }
}

export function street(b:Batch,p:StreetProps,start:number,end:number,z:number,y:number,angle=0,bikes=true,busy=true,de?:StreetOptions) {
  if(p.roadRange){
    const span=p.roadRange(start,end,z,angle,6.935)
    start=span[0];end=span[1]
    if(end-start<18)return
  }
  const left=p.connects?.(start,z,angle),right=p.connects?.(end,z,angle)
  const lo=start+(left?0:5),hi=end-(right==='through'||right==='quay'?0:5),mid=(lo+hi)*.5,len=hi-lo
  if(de?.pedestrian&&!left&&!right){
    if(p.roadRange&&gardenWalk(start,end)){
      const path=gardenLink(p.roadRange,start,end,z)
      if(path)b.beam([path.x,y+.036,path.v],[path.u,y+.036,path.t],.184,0xc4b596,1.74)
      return stationGarden(b,lo,hi,y,z)
    }
    // No motor vehicle can reach this side. Give the houses a planted
    // forecourt with walking and cycling access instead of a closed road.
    b.box(mid,y-.097,z,len+5.75,.395,12.48,0x8b9e65,0,false)
    b.box(mid,y+.072,z,len+4.38,.187,4.985,0xbbad94,0,false)
    for(let x=lo+3;x<hi;x+=12.48)b.slab(x,y+.192,z,.235,4.92,0xd8ccae)
    const k=Math.sign(z)
    for(let x=lo+6;x<hi-4;x+=19.068)b.slab(x,y+.187,z+k*4.09,2.36,3.53,0xc9b99c)
    for(const x of [lo,hi])for(let k=-1;k<=1;k++)b.box(x,y+.533,z+1.69*k,.186,.77,.167,iron)
    if(len>33)p.cycle?.(lo+2,hi-2,z,y+.19,0,Math.ceil(len/62))
    return
  }
  const profile=de?.profile
  const slope=profile&&slopedLane(b,lo,hi,profile)
  const band=(x:number,lift:number,z:number,w:number,d:number,col:number,h=0)=>{
    if(slope)slope(x,lift,z,w,d,col,h)
    else if(h)b.box(x,y+lift-h/2,z,w,h,d,col)
    else b.slab(x,y+lift,z,w,d,col)
  }
  b.at(0,0,0,angle,()=>{
    for(const sign of [-1,1]){
      if(sign<0?left:right)continue
      const x=sign<0?lo:hi
      const ground=profile?profile(x):y
      // Raised brick apron and rounded kerb at a plaza, quay or buffer end.
      b.cylinder(x,ground+.064,z,5.687,.307,stone,5.687,16)
      b.cylinder(x,ground+.133,z,3.984,.194,asphalt,3.984,16)
      if(de)deadEndSign(b,x+sign*2.25,ground+.217,z+sign*4.194,sign*Math.PI/2)
      for(const k of [-1,0,1]){
        b.box(x+sign*(4.507-k*k*.764),ground+.586,z+k*2.488,.188,.787,.196,iron)
        b.box(x+sign*(4.507-k*k*.764),ground+.892,z+k*2.488,.196,.098,.209,white)
      }
    }
    band(mid,.138,z,len,6.362,de?0x52565b:asphalt,.182)
    for(const side of [-1,1]){
      const bay=side>0?de?.bay:undefined
      band(mid,.215,z+side*4.731,len,3.039,de?0xb6b5aa:stone,.27)
      const edge=(a:number,d:number)=>{
        if(d-a<.2)return
        band((a+d)/2,.162,z+side*3.021,d-a,.089,de?0xe8e9e5:0xe7dfc8)
        band((a+d)/2,.2465,z+side*3.255,d-a,.214,de?0xc9c6bf:0xe3ddc5,.075)
      }
      if(bay){edge(lo,bay-14.44);edge(bay+14.44,hi)}
      else edge(lo,hi)
      if(bikes&&(!de||side<0||!de.bay)){
        band(mid,.239,z+side*4.301,len,1.926,de?0x777979:bikepath)
        if(de)for(let i=lo+1;i<hi;i+=6.2)band(i,.25,z+side*3.502,1.792,.105,white)
      }
    }
    const step=de?8.416:4.716
    for(let k=lo+1.6;k<hi-1.35;k+=step)band(k,.152,z,de?3.32:2.54,de?.127:.09,white)
    if(bikes&&!de)for(let k=lo+3;k<hi-1;k+=3)b.slab(k,y+.25,z+4.263,1.015,.047,0xe3d9c1)
    if(len>25)for(let j=0;j<7;j++)band(lo+13,.157,z-2.667+j*.865,1.979,.413,white)
    if(right==='foot'){
      b.box(hi+2.51,y+.105,z,5.1,.28,12.46,stone)
      for(const d of [-4.18,-2.14,0,2.14,4.18]){
        b.box(hi+.32,y+.72,z+d,.188,.974,.181,iron)
        b.box(hi+.32,y+1.097,z+d,.204,.116,.204,white)
      }
      for(let k=-3;k<=3;k++)b.slab(hi-2.08,y+.158,z+.845*k,1.62,.362,white)
    }
  })
  if(len>18){
    const through=left==='through'||right==='through'
    if(through)p.avenues.push({lo,hi,z,y:y+.15,left:left==='through',right:right==='through'})
    p.traffic?.(lo,hi,z,y+.167,angle,Math.ceil(len/(busy?24:53)),through,!!de)
    if(bikes&&p.cycle){
      let a=lo,c=hi
      if(profile){
        while(a<c&&profile(a)>y+.026)a+=2
        while(a<c&&profile(c)>y+.026)c-=2
      }
      if(c>a)p.cycle(a,c,z+(de?.bay?-4.301:4.301),y+.25,angle,Math.ceil((c-a)/34))
    }
  }
}
// The quay edge is kept clear of passing cars. Both the detailed and
// the distant station have the same two footbridges and landing levels.
export function quayWalk(b:Batch,y:number,front:number,rear:number,light=false){
  const first=Math.min(-74.5,rear-4),last=Math.max(74.5,front+4)
  b.slab(101.15,y+.132,(last+first)*.5,4.12,last-first,0xbcb391)
  for(const z of [front,rear])b.at(0,y,z,0,()=>{
    const path=[[70.26,.253],[77.6,3.385],[87,3.64],[94.37,3.385],[100.5,.247]]
    const top=0xdbc7a4,steel=0x315565
    for(let j=1;j<path.length;j++){
      const [x,h]=path[j-1],[u,k]=path[j]
      const p=(t:number,o:number,v:number):Pt=>[x+(u-x)*t,h+(k-h)*t+o,v]
      b.beam(p(0,-.143,0),p(1,-.143,0),.33,top,4.76)
      const steps=Math.abs(h-k)>1
      if(steps&&!light)for(let i=0;i<17;i++){
        const [a,c]=p((i+.5)/17,.045,0)
        b.box(a,c,0,(u-x)/17+.003,.149,3.81,i%2?0xb18364:0xba8f67,0,false)
      }
      for(const s of [-2.32,2.32]){
        b.beam(p(0,-.161,s),p(1,-.161,s),.469,steel,.206)
        b.beam(p(0,1.24,s),p(1,1.24,s),.127,steel,.144)
        const count=light?2:6
        for(let i=0;i<count;i++)b.beam(p(i/count,0,s),p(i/count,1.24,s),.1,steel)
        if(j===path.length-1)b.beam(p(1,0,s),p(1,1.24,s),.1,steel)
        if(!light)b.beam(p(0,.626,s),p(1,.626,s),.086,steel)
      }
    }
    for(const x of [77.62,94.37]){
      b.box(x,1.5,0,1.23,3.13,4.83,0x995642,0,false)
      b.box(x,2.956,0,1.48,.24,5,top)
    }
  })
}
export function water(b:Batch,w:Batch,start:number,end:number,z:number,width:number,level:number,angle=0,capped=false) {
  w.at(0,0,0,angle,()=>w.slab((start+end)*.5,level+.115,z,end-start,width+.12,0xffffff))
  b.at(0,0,0,angle,()=>{
    const length=end-start
    if(capped)for(const u of [start,end]){
      b.box(u,level+.306,z,.603,.727,width+.6,0x846758)
      b.box(u,level+.698,z,.787,.134,width+.79,0xd1bba0)
      for(const k of [-1,1])b.box(u,level+.97,z+k*width*.327,.287,.454,.255,iron)
    }
    for(const side of [-1,1]){
      const u=z+side*(width*.5+.245)
      b.box((start+end)/2,level+.31,u,length,.754,.454,0x836859)
      b.box((start+end)/2,level+.71,u,length,.114,.593,0xd4c9af)
      for(let k=start+3;k<end-3;k+=6.3){
        b.box(k,level+.468,u-side*.319,.245,.997,.238,0x51473e)
        b.box(k,level+.963,u-side*.319,.28,.153,.277,0xe7d9b6)
      }
    }
  })
}
export function archBridge(b:Batch,x:number,y:number,z:number,w:number,length:number,angle=0,ramp=8){
  b.at(x,y,z,angle,()=>{
    const rise=length>17?1.1:0
    b.box(0,2.17+rise,0,length,.448,w,0x817a68)
    b.slab(0,2.423+rise,0,length,w-.37,0xb79272)
    for(const s of [-1,1]){
      const v=s*(w*.5-.189)
      b.box(0,3.306+rise,v,length+.01,.12,.113,iron)
      b.box(0,2.82+rise,v,length+.01,.065,.077,iron)
      for(let j=-length*.5;j<=length*.5;j+=1.22)b.box(j,2.831+rise,v,.067,1.024,.067,iron)
      for(let j=0;j<20;j++){
        const a=j*Math.PI/20,t=a+Math.PI/20
        const pt=(a:number,d=0):Pt=>[Math.cos(a)*(length/2-2.5+d),-.53+Math.sin(a)*(2.32+d+rise),s*w*.49]
        const top=(a:number):Pt=>[Math.cos(a)*(length/2-2.5),2.194+rise,s*w*.49]
        b.face(pt(a),pt(t),top(t),top(a),0x994f39)
        b.beam(pt(a),pt(t),.343,j%2?0xe1d4b4:0xddbe8d,.421)
      }
      b.box(s*(length/2-1.24),.959+rise*.5,0,2.554,2.149+rise,w,0x95533d)
      // Keep the near stair entirely on the pavement, off the bike lane.
      const edge=s*length*.5,foot=edge+s*ramp
      b.beam([edge,2.19+rise,0],[foot,.033,0],.37,0xaa9279,w)
      if(ramp<8)for(const side of [-v,v]){
        b.beam([edge,3.306+rise,side],[foot,1.096,side],.115,iron)
        b.box(foot,.615,side,.091,1.034,.091,iron)
      }
    }
  })
}
