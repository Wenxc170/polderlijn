import { loop,type Link,type Network } from './network.ts'
import { mix,type Pose } from './math.ts'

// Outside rail centre at the model's actual switch interpolation. A single
// line also fans out at its stops. Halfway through a turnout this can be very
// different from classifying an entire line as double or single.
export function railExtent(e:Link,s:number){return e.extent(s)}
// Clearance of a solid object relative to ALL the track beds near a point.
// Keep the two levels of a station independent. Near a turnout the entire
// route fan must stay clear, including switch paths the timetable seldom uses.
export function fouls(net:Network,x:number,y:number,z:number,margin=.3,top=1.6,low=-.35,ignore?:Link){
  let blocked=false
  const reach=loop+2+margin+7
  net.proximity.visit(x,z,reach,r=>{
    if(blocked||r.link===ignore)return
    const dx=x-r.x,dz=z-r.z
    if(dx*dx+dz*dz>reach*reach)return
    const e=r.link,p=e.point(r.s)
    if(y+top<p.y-.9||y+low>p.y+6.94)return
    const offset=Math.max(-9,Math.min(9,dx*p.dx+dz*p.dz))
    const s=Math.max(0,Math.min(e.length,r.s+offset))
    const v=e.point(s),w=railExtent(e,s)+1.96+margin
    if(y+top<v.y-.6||y+low>v.y+6.64)return
    if((v.x-x)**2+(v.z-z)**2<w*w)blocked=true
  })
  return blocked
}
// Use both ends *and* the interior of a span. Testing only its centre lets
// the end of a handrail cut across the adjacent track at a shallow angle.
export function clearSide(net:Network,e:Link,s:number,p:Pose,q:Pose,side:number,margin=.22,top=1.6,low=-.35,alongTrack=false){
  const x=p.x-side*p.dz,z=p.z+side*p.dx
  const u=q.x-side*q.dz,v=q.z+side*q.dx
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/1.92))
  for(let j=0;j<=n;j++){
    const f=j/n
    if(fouls(net,mix(x,u,f),mix(p.y,q.y,f),mix(z,v,f),margin,top,low,alongTrack?e:undefined))return false
  }
  return true
}
