import {mix,smooth,terrain} from '../core/math.ts'
import type {Batch,Pt} from './kit.ts'
import type {Mouth} from './roadSpace.ts'

// A short, flush connection to an existing arterial. Work in the local
// grid's coordinates until the stop line, then respect the skew and grade
// of the through road. Keep its red bike lane continuous across the join.
export function access(b:Batch,fine:Batch,m:Mouth){
  const {x,z,dx,dz,skew,width,length}=m
  const end=(c:number,u:number)=>length+skew*u-c*width
  const point=(d:number,u:number,h:number):Pt=>{
    const a=x+dx*d-dz*u,v=z+dz*d+dx*u
    const c=(length+skew*u-d)/width
    const grade=m.y+(u-c*skew/width)*m.slope
    return [a,mix(terrain(a,v),grade,1-smooth(5.9,13,c))+h,v]
  }
  const edge=(c:number,u:number,h=.211)=>point(end(c,u),u,h)
  const band=(c:number,k:number,l:number,r:number,col:number,h=.211,layer=fine)=>
    layer.face(edge(k,r,h),edge(c,r,h),edge(c,l,h),edge(k,l,h),col)
  for(const [w,h,col,c] of [[4.81,.081,0xbab3a2,5.61],[3.11,.169,0x596467,3.03]]){
    const n=Math.ceil(end(c,0)/6)
    const p=(i:number,u:number)=>point(end(c,u)*i/n,u,h)
    for(let i=0;i<n;i++)b.face(p(i,w),p(i+1,w),p(i+1,-w),p(i,-w),col)
  }
  if(m.station){
    // A raised crossing bridges the continuous station kerb.
    band(3.13,6.58,-3.23,3.23,0x81827e,.259,b)
    if(!m.sidewalk)band(3.42,5.3,-3.23,3.23,0x995d4c,.27,b)
  }else if(!m.sidewalk)band(3.9,5.79,-3.24,3.24,0xae5340,.192,b)
  const paint=0xece4d0
  if(!m.sidewalk)for(let i=-4;i<=4;i++)for(const c of [3.82,5.8])band(c,c+.14,.74*i-.226,.74*i+.226,paint,m.station?.28:.211)
  for(let i=0;i<4;i++){
    const u=.42+i*.73
    fine.face(edge(7.81,u),edge(6.99,u+.27),edge(6.99,u-.27),null,paint)
  }
  if(length>27)for(let i=-3;i<=3;i++)band(9,10.88,i*.79-.202,i*.79+.202,paint)
  for(let d=7;d<length-14;d+=7){
    const p=(x:number,z:number)=>point(x,z,.207)
    fine.face(p(d,.063),p(d+2.8,.063),p(d+2.8,-.063),p(d,-.063),paint)
  }
}
