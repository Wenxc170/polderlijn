import * as T from 'three'
import type { Crossing } from '../core/crossing.ts'
import { Batch } from './kit.ts'

const red=0xdd3026,white=0xf6f4dc,black=0x242a32,steel=0x68747b
export function overweg(parent:T.Group,gate:Crossing) {
  const root=new T.Group(),p=gate.center
  root.position.set(p.x,0,p.z);root.rotation.y=-Math.atan2(p.dz,p.dx)
  parent.add(root)
  const b=new Batch(),bulbs=[new Batch(),new Batch()],arms:T.Mesh[]=[]
  // Dark rubber panels between and outside the four running rails.
  for(const [z,w] of [[0,3.145],[2.46,1.22],[-2.46,1.22],[4.12,1.52],[-4.12,1.52]]){
    for(let i=0;i<7;i++)b.box(-3.485+i*1.461,1.005,z,1.442,.057,w,0x44494a)
  }
  // Carry the red bicycle tracks across the adjacent junction. Keep the
  // road between the stop line and the rails free of queuing cars.
  b.box(0,.124,-25.44,19.8,.139,2.12,0xc0b68b)
  b.box(0,.218,-25.44,19.8,.025,1.89,0xa34e3e)
  b.box(4.97,.148,-20.79,2.12,.092,14.26,0xc0b68b)
  b.box(4.97,.228,-20.79,1.89,.025,14.26,0xa34e3e)
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      b.box(4.97+side*.962,.244,-25.36+1.131*i,.164,.022,.622,white)
      b.box(-5.08+i*1.161,.248,-25.39+side*.932,.637,.025,.137,white)
    }
    for(let i=0;i<5;i++){
      const x=side<0?-5.017:6.795,z=-20.6-side*(.422+i*.562)
      b.face([x,.202,z-.226],[x,.202,z+.226],[x+side*.59,.202,z],null,white)
    }
    const x=side*8.92,z=side===1?-27.46:-14.52
    b.cylinder(x,3.51,z,.087,7.12,steel,.066,7)
    b.beam([x,6.81,z],[x,7.39,z+1.961*side],.091,steel)
    b.box(x,7.39,z+2.034*side,.534,.186,1.244,steel)
    b.box(x,7.278,z+2.034*side,.462,.081,1.121,0xffecd2,1.83)
  }
  for(const dir of [-1,1]){
    const x=dir<0?6.419:-4.436,z=dir* -8.52
    b.box(x,.226,z,1.454,1.194,2.016,0xbcb3a3)
    b.box(x,1.34,z,.657,1.312,.825,0xd0caab)
    b.box(x,1.995,z,.749,.174,.89,steel)
    b.box(x,1.72,z-dir*.421,.36,.34,.059,black)
    b.box(x,1.72,z-dir*.465,.258,.169,.058,0xffcb15)
    const arm=new Batch(),length=Math.abs(x)-.165
    const n=dir===1?7:11
    for(let j=0;j<n;j++){
      const u=dir*(j+.5)*length/n
      arm.box(u,0,0,length/n+.004,.194,.119,j%2?white:red)
      if(j%4===2||j===n-1)arm.box(u,.019,-dir*.076,.115,.097,.039,white,.68)
    }
    arm.box(-dir*.398,0,0,.84,.302,.269,black)
    const gateArm=arm.add(root)!
    gateArm.position.set(x,1.908,z);arms.push(gateArm)
    const mastX=x-dir*.301,stop=z-dir*1.078
    b.cylinder(mastX,2.955,stop,.073,4.594,steel,.079,8)
    for(let k=0;k<6;k++)b.cylinder(mastX,1.291+k*.315,stop,.086,.317,k%2?white:red,.086,8)
    b.box(mastX,3.227,stop,1.644,.728,.075,white)
    b.box(mastX,3.227,stop-dir*.05,1.591,.691,.082,black)
    for(const k of [-1,1]){
      const xx=mastX+k*.422
      b.box(xx,3.488,stop-dir*.243,.557,.061,.451,black)
      b.orb(xx,3.209,stop-dir*.134,.198,.198,.05,0x661f13,10,5)
      bulbs[k===1?1:0].orb(xx,3.209,stop-dir*.187,.194,.194,.072,0xff1709,10,6,-2.71)
      // Dutch double-track St Andrew's cross with red tips.
      for(const h of [4.259,4.849]){
        const a=h>4.4?.926:.671,base=h>4.4?h-.377:h
        const z=stop-dir*(k>0?.06:.141)
        const bar=(lo:number,hi:number,c:number)=>b.beam(
          [mastX+lo*a,base+lo*k*a*.439,z],[mastX+hi*a,base+hi*k*a*.439,z],.141,c,.077)
        bar(-1,1,white)
        bar(-1.047,-.61,red);bar(.61,1.047,red)
      }
    }
    for(const k of [0,1,2,3]){
      const s=dir*6.39+k*dir*.95
      b.box(s,.556,6.366*dir,.114,1.502,.121,0xe8e5d3)
      if(k<3)b.box(s+dir*.471,1.091,6.366*dir,.967,.146,.138,k%2?red:white)
    }
    b.box(-dir*1.64,dir===1?.19:.618,dir===1?-26.96:11.233,2.915,.066,.317,white)
  }
  b.box(-8.01,.849,7.724,1.732,1.698,.92,steel)
  b.box(-8.01,1.751,7.724,1.816,.139,.985,0x949988)
  for(const x of [-8.434,-7.59])b.box(x,.856,8.189,.783,1.498,.04,0xabb1a8)
  const lights=bulbs.map(v=>v.add(root,undefined,false)!)
  b.add(root)
  return ()=>{
    for(let j=0;j<2;j++){
      arms[j].rotation.z=(j?1:-1)*(1-gate.down)*1.464
      lights[j].visible=gate.alarm&&gate.flash===j
    }
  }
}
