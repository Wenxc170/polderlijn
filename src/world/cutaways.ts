import * as T from 'three'
import {dist2,Grid,terrain,type XZ} from '../core/math.ts'
import type { Network, Station,Link } from '../core/network.ts'
import type {Geography} from './geography.ts'
import {planRoad,type RoadRun} from './roadPlan.ts'
import {crossings,lowered} from './roadProfile.ts'
import {turns} from './roadTurns.ts'

type Paint=(ctx:CanvasRenderingContext2D)=>void
type Cut={p:XZ,draw:Paint}
const span=2048

// Register the pen strokes, not a texture per tunnel. One local mask covers
// all mouths, including overlapping approaches in a multi-level junction.
export class Cutaways {
  private canvas=document.createElement('canvas')
  private index=new Grid<Cut>(640)
  private origin={x:Infinity,z:Infinity}
  readonly texture:T.CanvasTexture
  readonly frame=new T.Vector3()
  constructor(net:Network,geo:Geography){
    const add=(p:XZ,draw:Paint)=>this.index.insert(p.x,p.z,{p,draw})
    const ramp=(e:Link,edge:number,end:number)=>{
      if(Math.abs(end-edge)>.01)add(e.point(edge),ctx=>approach(ctx,e,edge,end))
    }
    for(const st of net.stations){
      if(st.tunnel)add(st,ctx=>station(ctx,st))
      if(st.code==='BFN'&&st.lower||st.code==='ASD')add(st,ctx=>{
        ctx.save()
        ctx.translate(st.x,st.z);ctx.rotate(Math.atan2(st.axis.z,st.axis.x))
        if(st.code==='ASD')ctx.fillRect(22.78,7.77,3.64,9.78)
        else ctx.fillRect(-51.5,-19.37,103,38.74)
        ctx.restore()
      })
      if(st.code==='DBHBF'&&st.lower)add(st,ctx=>{
        ctx.save()
        ctx.translate(st.x,st.z);ctx.rotate(Math.atan2(st.axis.z,st.axis.x))
        ctx.fillRect(-13.36,-28.42,26.72,56.84)
        for(const k of [-1,1])ctx.fillRect(k*16.066-1.22,k*16.066-1.22,2.44,2.44)
        ctx.restore()
      })
    }
    for(const e of net.physical){
      for(const t of e.tunnels){
        if(t.a>0)ramp(e,t.a,t.lo)
        if(t.b<e.length)ramp(e,t.b,t.hi)
      }
      if(e.mouth)ramp(e,e.mouth.edge,e.mouth.end)
      if(e.main!==e)continue
      if(turns.get(e.code)?.some(t=>t[4]==='subway')||crossings[e.code]&&['aqueduct','under'].includes(crossings[e.code][1])){
        const {runs,side}=planRoad(net,geo,e)
        for(const run of runs)if(lowered(run.work)){
          const {left,right}=run.work!
          for(let i=left;i<=right;i+=96)add(run.nodes[i],ctx=>street(ctx,run,side))
        }
      }
    }
    this.canvas.width=this.canvas.height=span
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.flipY=false
    this.texture.minFilter=T.LinearFilter
    this.texture.generateMipmaps=false
  }
  update(center:XZ){
    if(dist2(center,this.origin)<173**2)return
    const x=Math.round(center.x),z=Math.round(center.z)
    this.origin={x,z}
    const ctx=this.canvas.getContext('2d',{alpha:false})!
    let any=false
    this.index.visit(x,z,1440,({p,draw})=>{
      if(Math.abs(x-p.x)>1430||Math.abs(z-p.z)>1430)return
      if(!any){
        ctx.setTransform(1,0,0,1,0,0)
        ctx.fillStyle='#000';ctx.fillRect(0,0,span,span)
        ctx.translate(span/2-x,span/2-z)
        ctx.fillStyle='#fff'
        any=true
      }
      draw(ctx)
    })
    this.frame.set(x,z,any?1/span:0)
    if(any)this.texture.needsUpdate=true
  }
}

function station(ctx:CanvasRenderingContext2D,st:Station){
  if(st.country==='DE'){
    ctx.save()
    ctx.translate(st.x,st.z);ctx.rotate(Math.atan2(st.axis.z,st.axis.x))
    const w=st.tunnelRadius(0)
    ctx.fillRect(-56,-w,112,2*w)
    ctx.restore()
    return
  }
  for(const root of st.edges)for(const e of root.variants?.values()??[root]){
    if(e.floor(st)!==st)continue
    const both=e.floorA.tunnel&&e.floorB.tunnel
    for(let j=0;j<Math.min(345,e.length*(both?.51:.811));j+=1.6){
      const p=e.point(st===e.a?j:e.length-j)
      if(p.y>terrain(p.x,p.z)+.88||e.tunnels.length&&j>90)break
      ctx.beginPath()
      ctx.arc(p.x,p.z,Math.max(e.quad?16.34:0,st.tunnelRadius(j)),0,Math.PI*2)
      ctx.fill()
    }
  }
}

function approach(ctx:CanvasRenderingContext2D,e:Link,edge:number,end:number){
  // Close the aperture on a straight cross-section under the lintel.
  const dir=Math.sign(end-edge),far:[number,number][]=[]
  ctx.beginPath()
  for(let i=-.29;i<=Math.abs(end-edge)+1;i++){
    const d=edge+dir*i,p=e.point(d)
    if(p.y>terrain(p.x,p.z)+.92)break
    const r=e.mouth?.edge===edge?Math.max(e.quad?16.34:0,(e.floorA.tunnel?e.floorA:e.floorB).tunnelRadius(e.floorA.tunnel?d:e.length-d)):e.boreRadius(d)
    ctx.lineTo(p.x-r*p.dz,p.z+r*p.dx)
    far.push([p.x+r*p.dz,p.z-r*p.dx])
  }
  for(let i=far.length-1;i>=0;i--)ctx.lineTo(...far[i])
  ctx.closePath();ctx.fill()
}

function street(ctx:CanvasRenderingContext2D,run:RoadRun,side:number){
  const {left,right,lo,hi,kind}=run.work!
  const trace=(start:number,end:number)=>{
    if(start===end)return
    ctx.beginPath()
    for(const sign of [1,-1])for(let j=0;j<=end-start;j++){
      const p=run.nodes[sign===1?start+j:end-j],w=side*.88+sign*5.45
      ctx.lineTo(p.x-p.dz*w,p.z+p.dx*w)
    }
    ctx.closePath();ctx.fill()
  }
  if(kind==='under')trace(left,right)
  else{trace(left,lo);trace(hi,right)}
}

