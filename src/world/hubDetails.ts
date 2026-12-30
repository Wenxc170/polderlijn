import {labelTexture,placard,type Batch} from './kit.ts'
import type {Props} from './props.ts'

// Shared, double-sided board backing and lettering for station entrances.
// All positions are in station space, the default front faces +z.
export function sign(b:Batch,p:Props,text:string,x:number,y:number,z:number,w:number,h:number,angle=0,bg=0x183963,ink='#fff'){
  const width=Math.min(1536,Math.round(96*w/h)),offset=.089
  const tex=labelTexture(width,96,g=>{
    g.textAlign='center';g.textBaseline='middle';g.font='bold 69px Arial'
    g.fillStyle=ink;g.fillText(text,width/2,52,width*.969)
  })
  b.at(x,y,z,angle,()=>b.box(0,0,0,w+.051,h+.061,.143,bg,.054))
  placard(p.root,tex,x-offset*Math.sin(angle),y,z+offset*Math.cos(angle),w,h,angle)
}
