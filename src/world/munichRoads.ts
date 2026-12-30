import {terrain} from '../core/math.ts'
import type {Network,Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'
import type {Block} from './germanBlocks.ts'
import {frontage} from './streetPlan.ts'

export const bridgesWest=new Set(['DMHAB','DMMDN','DMMHG'])
export const southernLeg=(code:string)=>code==='DMHAB'||code==='DMMDN'
const stone=0xbab2a6,paint=0xf6efe4,tar=0x535b5e
const approach=new WeakMap<Station,number>()

// Outside Hackerbrücke the transverse street meets the rear of Heimeranplatz.
// Compute the junction in local metres: moving either station keeps it joined.
export function southernStreet(st:Station,net:Network){
  const east=st.code==='DMHAB',other=net.byCode.DMHP
  const z=290
  if(east&&other){
    const q=other.local(0,frontage(other).rear),{u,v}=st.coords(q.x,q.z)
    const tx=st.axis.x*other.axis.x+st.axis.z*other.axis.z
    const tz=st.axis.x*other.axis.z-st.axis.z*other.axis.x
    if(Math.abs(tz)>.4)approach.set(st,u+tx*(z-v)/tz)
  }
  return east?{z,left:9,right:94}:{z,left:-22,right:8}
}

function height(st:Station,x:number,z:number){
  const p=st.local(x,z)
  return terrain(p.x,p.z)
}

// Build from sampled ground at both kerbs. Although the station platforms
// are level, the western approaches climb by as much as 0.75 m per block.
function strip(b:Batch,st:Station,x:number,z:number,end:number,v:number,light:boolean,join=false){
  const len=Math.hypot(end-x,v-z),n=Math.ceil(len/6.37)
  const dx=(end-x)/len,dz=(v-z)/len
  const landing=dx&&bridgesWest.has(st.code)?height(st,0,z)+.076:undefined
  const at=(d:number,w:number,lift:number):Pt=>{
    const a=x+dx*d-dz*w,c=z+dz*d+dx*w
    const bump=join?Math.max(0,Math.min(1,(9-d)/2.6))*.111:0
    let y=height(st,a,c)
    // Level asphalt table across the full bridge mouth. Ease back to
    // sampled kerb levels before reaching either corner of the block.
    if(landing!==undefined)y+=(landing-y)*Math.max(0,Math.min(1,(24-Math.abs(a))/11))
    return [a,y+lift+bump,c]
  }
  const band=(u:number,v:number,w:number,h:number,c:number,y:number)=>{
    b.face(at(u,h,y),at(v,h,y),at(v,w,y),at(u,w,y),c)
  }
  for(let i=0;i<n;i++){
    const a=i*len/n,d=(i+1)*len/n
    band(a,d,-4.837,4.837,stone,.093)
    band(a,d,-3.195,3.195,tar,.168)
    if(light||a<5||d>len-5)continue
    if(dx&&Math.abs(x+dx*d)<12)continue
    band(a+.385,d-2.682,-.063,.063,paint,.195)
    for(const k of [-1,1])band(a,d,k*2.93-.059,k*2.93+.059,paint,.192)
  }
}

// Outer two corners of the U-shaped service lane. The bridge itself ends
// in the middle of the long leg, behind the row of street-facing houses.
export function rampBlock(b:Batch,p:Props,st:Station,q:Block,light:boolean){
  const {a,b:c,road,far}=q
  strip(b,st,a,far,c,far,light)
  for(const u of [a,c]){
    strip(b,st,u,road,u,far,light,true)
    const y=height(st,u,far)
    b.cylinder(u,y+.011,far,4.839,.226,stone,4.839,12)
    b.cylinder(u,y+.099,far,3.193,.182,tar,3.193,12)
  }
  for(let x=a+9;x<c-6;x+=11.362){
    if(Math.abs(x)<20)continue
    const z=far-q.sign*10.858,y=height(st,x,z)
    b.box(x,y-.121,z,10.79,.414,6.918,0x8d9f6a,0,false)
    if(!light){
      p.tree(x,y+.105,z,5.92,'park')
      p.lamp(x-4.69,height(st,x-4.69,z+q.sign*5.43)+.16,z+q.sign*5.43)
    }
  }
}
export function southLanding(b:Batch,p:Props,st:Station,light=false){
  if(!southernLeg(st.code)||st.rearAnnex===0)return
  const east=st.code==='DMHAB',z=290
  const left=east?(approach.get(st)??-32.7):-34.25,right=east?104.58:16.44
  strip(b,st,left,z,right,z,light,east)
  for(const x of east?[right]:[left,right]){
    const y=height(st,x,z)
    b.cylinder(x,y+.036,z,5.547,.184,stone,5.547,16)
    b.cylinder(x,y+.098,z,4.071,.213,tar,4.071,16)
  }
  if(!light)for(let x=left+9;x<right-6;x+=18.22){
    if(Math.abs(x)>14)p.lamp(x,height(st,x,z-4.461)+.098,z-4.461)
  }
}
