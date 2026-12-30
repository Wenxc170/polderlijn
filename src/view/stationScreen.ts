import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import { Grid } from '../core/math.ts'
import type { Station } from '../core/network.ts'
import type { CameraRig } from './camera.ts'

// Labels reserve space outside the viewport. Picking uses a smaller guard band
// and a different anchor, including the surface above an underground station.
export const labelGuard=1.65
const tile=32 // wider than the largest tap radius
type Block={box:Box3,ids:number[]}

export class StationScreen {
  private width=0
  private height=0
  private view=new Matrix4()
  private work=new Matrix4()
  private frustum=new Frustum()
  private blocks:Block[]=[]
  private nearby:Station[]=[]
  private ids:number[]=[]
  private culled=false
  private indexed?:Station[]
  private dot={x:0,y:0}
  private cols=0
  private heads=new Int32Array()
  private next:Int32Array
  private xy:Float64Array
  private stations:Station[]
  constructor(stations:Station[]){
    this.stations=stations
    this.next=new Int32Array(stations.length)
    this.xy=new Float64Array(stations.length*2)
    // At intermediate zoom a 380 m stationGrid query would visit tens of
    // thousands of empty cells. Group occupied cells into coarser blocks once.
    const grid=new Grid<number>(6400),p=new Vector3()
    stations.forEach((s,i)=>grid.insert(s.x,s.z,i))
    for(const ids of grid.cells.values()){
      const box=new Box3()
      for(const i of ids){
        const s=stations[i]
        box.expandByPoint(p.set(s.x,s.y,s.z))
        box.expandByPoint(p.set(s.x,Math.max(0,s.y)+3,s.z))
      }
      this.blocks.push({box,ids})
    }
  }
  prepare({camera,width,height}:CameraRig){
    this.work.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(width===this.width&&height===this.height&&this.view.equals(this.work))return
    this.width=width
    this.height=height
    this.view.copy(this.work)
    this.culled=false
    this.indexed=undefined
  }
  project=(x:number,y:number,z:number,bound=1.1,out?:{x:number,y:number})=>{
    const m=this.view.elements
    const w=m[3]*x+m[7]*y+m[11]*z+m[15]
    const depth=m[2]*x+m[6]*y+m[10]*z+m[14]
    if(w<=0||depth<0||depth>w)return null
    const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13]
    if(Math.abs(u)>w*bound||Math.abs(v)>w*bound)return null
    const p=out??{x:0,y:0}
    p.x=this.width*(.5+.5*u/w)
    p.y=this.height*(.5-.5*v/w)
    return p
  }
  candidates(distance:number){
    if(distance>=16000)return this.stations
    if(this.culled)return this.nearby
    this.culled=true
    const m=this.work.copy(this.view).elements
    for(let i=0;i<16;i+=4){m[i]/=labelGuard;m[i+1]/=labelGuard}
    this.frustum.setFromProjectionMatrix(this.work)
    const {ids,nearby}=this
    ids.length=nearby.length=0
    for(const b of this.blocks)if(this.frustum.intersectsBox(b.box))ids.push(...b.ids)
    // Retain the exact label priority, including ties, at all zoom levels.
    ids.sort((a,b)=>a-b)
    for(const i of ids)nearby.push(this.stations[i])
    return nearby
  }
  private build(list:Station[]){
    const {width,height,xy,next}=this
    this.cols=Math.ceil(width/tile)+2
    const n=this.cols*(Math.ceil(height/tile)+2)
    if(this.heads.length<n)this.heads=new Int32Array(n)
    this.heads.fill(-1,0,n)
    for(let i=0;i<list.length;i++){
      const s=list[i],p=this.project(s.x,Math.max(s.y,0)+2,s.z,1.1,this.dot)
      if(!p||p.x<=-tile||p.x>=width+tile||p.y<=-tile||p.y>=height+tile)continue
      const cell=1+Math.floor(p.x/tile)+(1+Math.floor(p.y/tile))*this.cols
      xy[i*2]=p.x;xy[i*2+1]=p.y
      next[i]=this.heads[cell]
      this.heads[cell]=i
    }
    this.indexed=list
  }
  // Build lazily, independent of text visibility and the current route filter.
  // Panning without a cursor and switching regions need no extra projections.
  pick(x:number,y:number,radius:number,distance:number,allowed?:Set<Station>,trams=false){
    if(x<0||y<0||x>=this.width||y>=this.height)return
    const list=this.candidates(distance)
    if(this.indexed!==list)this.build(list)
    const {xy,heads,next,cols}=this
    const corner=Math.floor(x/tile)+Math.floor(y/tile)*cols
    let best=-1,limit=radius*radius
    for(let row=0;row<=2;row++)for(let k=0;k<=2;k++){
      for(let i=heads[corner+row*cols+k];i>=0;i=next[i]){
        const dx=x-xy[i*2],dy=y-xy[i*2+1],d=dx*dx+dy*dy
        if(d>limit||d===limit&&i>=best)continue
        const s=list[i]
        if((allowed&&!allowed.has(s))||s.tram&&!trams&&distance>6600)continue
        best=i;limit=d
      }
    }
    return list[best]
  }
}
