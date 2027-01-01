import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {prints} from './stationGraphics.ts'

const frame=0x516269,navy=0x132e5b,metal=0xa3adab
export type Poster='alpine'|'coast'|'city'

// Relative to the wall or pavement in the current batch transform.
// Printed faces share the tile atlas, not one texture per notice or machine.
export function dispenser(b:Batch,p:Props,x:number,z:number,snacks=false){
  const t=snacks?0x256b6d:0xc52232,depth=snacks?.768:.629
  const front=z+depth*.5
  b.box(x,.926,z,.949,1.841,depth,t,0,false)
  b.box(x,.086,z,.964,.156,depth+.018,frame,0,false)
  b.box(x,1.882,z+.051,1.005,.118,depth+.128,t)
  b.box(x,1.806,front+.05,.824,.034,.114,0xfff2dc,-.684)
  b.box(x,.319,front,.697,.046,.103,metal)
  prints(p).face(b,snacks?'vending':'ticket',x,1.003,front+.012,.865,1.709)
}

export function cabinet(b:Batch,p:Props,key:Poster|'departures'|'map'|'timetable',x:number,y:number,z:number,w:number,h:number,back=false){
  const dir=back?-1:1
  b.box(x,y,z,w+.131,h+.144,.12,frame)
  b.box(x,y+h*.5+.063,z+dir*.022,w+.19,.064,.196,metal)
  b.panel(x,y+h*.5+.014,z+dir*.077,w,.044,0xfff1c4,-.885)
  prints(p).face(b,key,x,y,z+dir*.074,w,h,back)
}

export function guide(b:Batch,p:Props,key:'trains'|'directions'|'exit'|'tunnel'|'cycle'|'help'|'uitgang'|'sortie'|'both',x:number,y:number,z:number,w:number,h:number,back=false){
  b.box(x,y,z,w+.079,h+.082,.095,key==='exit'?frame:navy)
  prints(p).face(b,key,x,y,z+(back?-.063:.063),w,h,back)
  if(key==='cycle')prints(p).face(b,key,x,y,z+(back?.063:-.063),w,h,!back)
}

export function seat(b:Batch,x:number,y:number,z:number,side:number,length:number,timber=false){
  const color=timber?0xae6f40:0x889b9e
  b.box(x,y+.46,z,length,.11,.508,color)
  b.box(x,y+.583,z+side*.231,length,.136,.075,frame)
  b.box(x,y+.797,z+side*.256,length,.297,.08,color)
  b.box(x,y+.328,z,length-.087,.121,.208,frame)
  for(const k of [-1,1]){
    const u=x+k*(length*.5-.212)
    b.box(u,y+.164,z,.116,.309,.386,frame,0,false)
    b.box(u,y+.576,z+.147*side,.053,.268,.058,frame)
    b.box(u,y+.709,z,.061,.061,.409,frame)
  }
}

