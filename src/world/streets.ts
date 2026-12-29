import {Batch, type Pt} from './kit.ts'
import type {Props} from './props.ts'

const stone=0xbdb3a2,asphalt=0x525b5e,white=0xedead5,bikepath=0xb55d49,iron=0x354749
type StreetProps=Pick<Props,'roadRange'|'connects'|'avenues'> & Partial<Pick<Props,'traffic'|'cycle'>>
export function street(b:Batch,p:StreetProps,start:number,end:number,z:number,y:number,angle=0,bikes=true,busy=true) {
  if(p.roadRange){
    const span=p.roadRange(start,end,z,angle,6.935)
    start=span[0];end=span[1]
    if(end-start<18)return
  }
  const left=p.connects?.(start,z,angle),right=p.connects?.(end,z,angle)
  const lo=start+(left?0:5),hi=end-(right?0:5),mid=(lo+hi)*.5,len=hi-lo
  b.at(0,0,0,angle,()=>{
    for(const sign of [-1,1]){
      if(sign<0?left:right)continue
      const x=sign<0?lo:hi
      // Raised brick apron and rounded kerb at a plaza, quay or buffer end.
      b.cylinder(x,y+.064,z,5.687,.307,stone,5.687,16)
      b.cylinder(x,y+.133,z,3.984,.194,asphalt,3.984,16)
      for(const k of [-1,0,1]){
        b.box(x+sign*(4.507-k*k*.764),y+.586,z+k*2.488,.188,.787,.196,iron)
        b.box(x+sign*(4.507-k*k*.764),y+.892,z+k*2.488,.196,.098,.209,white)
      }
    }
    b.box(mid,y+.047,z,len,.182,6.362,asphalt)
    for(const side of [-1,1]){
      b.box(mid,y+.08,z+side*4.731,len,.27,3.039,stone)
      b.slab(mid,y+.162,z+side*3.021,len,.089,0xe7dfc8)
      b.box(mid,y+.209,z+side*3.255,len,.075,.214,0xe3ddc5)
      if(bikes)b.slab(mid,y+.239,z+side*4.301,len,1.926,bikepath)
    }
    for(let k=lo+1.6;k<hi-1.35;k+=4.716)b.slab(k,y+.152,z,2.54,.09,white)
    if(bikes)for(let k=lo+3;k<hi-1;k+=3)b.slab(k,y+.25,z+4.263,1.015,.047,0xe3d9c1)
    if(len>25)for(let j=0;j<7;j++)b.slab(lo+13,y+.157,z-2.667+j*.865,1.979,.413,white)
  })
  if(len>18){
    const through=left==='through'||right==='through'
    if(through)p.avenues.push({lo,hi,z,y:y+.15,left:left==='through',right:right==='through'})
    p.traffic?.(lo,hi,z,y+.167,angle,Math.ceil(len/(busy?24:53)),through)
    if(bikes)p.cycle?.(lo,hi,z+4.301,y+.25,angle,Math.ceil(len/34))
  }
}
export function water(b:Batch,w:Batch,start:number,end:number,z:number,width:number,level:number,angle=0) {
  w.at(0,0,0,angle,()=>w.slab((start+end)*.5,level+.115,z,end-start,width+.12,0xffffff))
  b.at(0,0,0,angle,()=>{
    const length=end-start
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
export function archBridge(b:Batch,x:number,y:number,z:number,w:number,length:number,angle=0){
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
      b.beam([s*length*.5,2.19+rise,0],[s*(length/2+8),-.02,0],.37,0xaa9279,w)
    }
  })
}
