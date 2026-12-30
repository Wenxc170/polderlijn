import {Grid,clamp,hash,mix,type XZ} from '../core/math.ts'
import type {Network,Link} from '../core/network.ts'
import type {Geography} from './geography.ts'
import {streetsAt,type RoadNode,type RoadRun} from './roadPlan.ts'

type Span=XZ & {link:Link,dx:number,dz:number,scale:number,a:RoadNode,b:RoadNode,side:number,join:boolean,front:boolean}
export type Address=XZ & {dx:number,dz:number,side:number,k:number,n:number,seed:number,link:Link}
type Crossing=XZ & {s:number,y:number,nx:number,nz:number,reach:number}
export type LocalRoad=RoadRun & {crossings?:Crossing[]}
export type Mouth=XZ & {dx:number,dz:number,length:number,skew:number,width:number,y:number,slope:number,code:string,d:number,station?:boolean,sidewalk?:boolean}
export function crosses(m:Mouth,x:number,z:number,r:number){
  const u=x-m.x,v=z-m.z,d=m.dx*u+m.dz*v
  return d>-r&&d<m.length+r&&Math.abs(m.dx*v-m.dz*u)<r+4.81
}

// The centre of the paved footprint is shifted towards the cycle path.
// Use the actual curves (including turnout links and station ramps) on
// neighbouring tiles, too. This index lives only during scenery generation.
export class RoadSpace {
  private grid=new Grid<Span>(28)
  private reach=0
  private shared=false
  constructor(net:Network,geo:Geography,x:number,z:number,radius:number,access=false){
    const near=new Set<Link>()
    net.proximity.visit(x,z,radius+77,p=>{
      if((p.x-x)**2+(p.z-z)**2<(radius+77)**2)near.add(p.link)
    })
    this.shared=near.size>1
    for(const e of near)for(const road of streetsAt(net,geo,e)){
      const w=road.side*.88
      for(const {first,last,nodes} of road.runs)for(let i=first;i<last;i++){
        const a=nodes[i],b=nodes[i+1]
        const radiusHere=radius+(a.lift>1&&e.a.country==='DE'?74:19)
        if(Math.abs(a.x-x)>radiusHere||Math.abs(a.z-z)>radiusHere)continue
        const ax=a.x-a.dz*w,az=a.z+a.dx*w,dx=b.x-b.dz*w-ax,dz=b.z+b.dx*w-az
        const len=dx*dx+dz*dz
        this.reach=Math.max(this.reach,len)
        const flat=access&&a.s-nodes[first].s>25&&nodes[last].s-b.s>25&&!a.wet&&!b.wet&&
          !a.lift&&!b.lift&&Math.abs(b.y-a.y)<.24
        const tangent=flat?a.dx*b.dx+a.dz*b.dz:0
        this.grid.insert(ax+dx/2,az+dz/2,{link:e,x:ax,z:az,dx,dz,scale:len?1/len:0,a,b,side:road.side,
          join:tangent>.997,front:tangent>.981})
      }
    }
    this.reach=Math.sqrt(this.reach)*.5
  }
  free(x:number,z:number,r:number,except?:Link){
    if(!this.reach)return true
    const w=5.35+r
    let ok=true
    this.grid.visit(x,z,w+this.reach,p=>{
      if(!ok||p.link===except)return
      const u=x-p.x,v=z-p.z,t=clamp((p.dx*u+p.dz*v)*p.scale)
      if((u-t*p.dx)**2+(v-t*p.dz)**2<w*w)ok=false
    })
    return ok
  }
  // Stable chainages on the actual road curve. Neighbouring parcels can
  // reserve each other's lots without consulting streamed render objects.
  fronts(x:number,z:number,r:number,emit:(p:Address)=>void){
    this.grid.visit(x,z,r+18+this.reach,s=>{
      if(!s.front||s.link.a.country!=='DE'||s.link.b.country!=='DE')return
      const {a,b,link,side}=s,spacing=16.8
      const n=Math.ceil(a.s/spacing),d=n*spacing
      if(d>=b.s||Math.abs(a.y-a.ground)>.12||Math.abs(b.y-b.ground)>.12)return
      const t=(d-a.s)/(b.s-a.s)
      const u=mix(a.dx,b.dx,t),v=mix(a.dz,b.dz,t),l=Math.hypot(u,v),dx=u/l,dz=v/l
      for(const k of [-1,1]){
        const seed=hash(link.id*2371+n*13+side*7+k)
        const off=(14.46+seed%15*.061)*k
        const X=s.x+s.dx*t-dz*off,Z=s.z+s.dz*t+dx*off
        if(Math.abs(X-x)<=r&&Math.abs(Z-z)<=r)emit({x:X,z:Z,dx,dz,side,k,n,seed,link})
      }
    })
  }
  // Two service roads can share a deck over a railway junction. Resolve
  // the same meeting point on both streamed tiles. The higher of the two
  // decks determines the level so the rail clearance never decreases.
  crossings(e:Link,run:RoadRun,start:number,end:number):LocalRoad{
    if(!this.shared||e.a.country!=='DE'||e.b.country!=='DE')return run
    const list:Crossing[]=[]
    const {nodes,first,last}=run
    for(let i=first;i<last;i++){
      const p=nodes[i],q=nodes[i+1]
      if(q.d<start-84||p.d>end+84)continue
      const u=q.x-p.x,v=q.z-p.z
      this.grid.visit(p.x+u*.5,p.z+v*.5,6+this.reach,span=>{
        if(span.link===e)return
        const {a,b}=span,r=b.x-a.x,s=b.z-a.z,det=u*s-v*r
        const sine=Math.abs(det)/((q.s-p.s)*(b.s-a.s))
        if(sine<.36)return
        const dx=a.x-p.x,dz=a.z-p.z,t=(dx*s-dz*r)/det,w=(dx*v-dz*u)/det
        if(t<0||t>=1||w<0||w>=1)return
        const y=mix(p.y,q.y,t),h=mix(a.y,b.y,w)
        if(Math.abs(y-h)>.45)return
        const nx=-s/(b.s-a.s),nz=r/(b.s-a.s)
        list.push({s:mix(p.s,q.s,t),x:p.x+u*t+nx*span.side*.88,z:p.z+v*t+nz*span.side*.88,
          nx,nz,y:Math.max(p.y,q.y,a.y,b.y),reach:11.3/sine})
      })
    }
    if(!list.length)return run
    const local=nodes.slice()
    for(const m of list)for(let i=first+1;i<last;i++){
      // Extend the ramp until it meets the unmodified approach. Direct
      // interpolation at the old foot would create a sharp drop.
      const p=nodes[i],gap=Math.max(0,Math.abs(p.s-m.s)-m.reach)
      const y=m.y-.186*(gap<7?gap*gap/14:gap-3.5)
      if(p.y>=y)continue
      local[i]={...p,y,lift:p.lift+y-p.y}
    }
    return {...run,nodes:local,crossings:list}
  }
  // Intersect an unfinished neighbourhood street with the actual outer
  // road edge. Restrict the angle to keep the bicycle crossing legible.
  junction(x:number,z:number,dx:number,dz:number):Mouth|undefined{
    if(!this.reach)return
    let best=56
    let result:Mouth|undefined
    this.grid.visit(x+dx*34,z+dz*34,40+this.reach,s=>{
      if(!s.join)return
      const {a,b,side,link:{code}}=s
      const u=b.x-a.x,v=b.z-a.z,cross=dx*v-dz*u
      const sine=cross/Math.hypot(u,v)
      const german=s.link.a.country==='DE'&&s.link.b.country==='DE'
      if(german?Math.abs(sine)<.711:sine*side<.842)return
      const px=a.x-x,pz=a.z-z
      const t=(px*dz-pz*dx)/cross
      if(t<0||t>1)return
      const length=(px*v-pz*u)/cross
      if(length<(german?11.4:12.2)||length>=best)return
      best=length
      result={x,z,dx,dz,length,skew:(u*dx+v*dz)/cross,width:1/Math.abs(sine),
        y:a.y+(b.y-a.y)*t,slope:(b.y-a.y)/cross,code,d:a.d+(b.d-a.d)*t,sidewalk:german&&sine*side<0}
    })
    return result
  }
}
