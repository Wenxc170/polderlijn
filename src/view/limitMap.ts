import type {Link} from '../core/network.ts'
import type {Simulation} from '../core/sim.ts'
import {incidents} from '../core/sim.ts'
import {clamp} from '../core/math.ts'
import {trackDetails} from '../data/region.ts'
import {speedSource} from '../data/speeds.ts'

type Box={x:number,y:number,w:number,h:number}
type Piece={
  id:string,e:Link,limit:number,from:number,to:number,points:number[],path:Path2D
  left:number,right:number,top:number,bottom:number,mx:number,my:number,length:number
}
type Project=(x:number,y:number,z:number)=>{x:number,y:number}|null

// Low-speed branches fade back. High-speed corridors get the widest
// strokes. Red and broken lines are reserved for closures.
export const closed='#c3363c'
export const classes:[number,string,string,string][]=[
  [80,'≤ 80','#697a84','#96aebd'],
  [110,'81–110','#307c55','#7fc784'],
  [130,'111–130','#008494','#55ddda'],
  [160,'131–160','#1955ad','#6eb6ff'],
  [200,'161–200','#6337b1','#b69bff'],
  [250,'201–250','#a02590','#ff97ee'],
  [Infinity,'251+','#c36b00','#ffce55']
]
const limitColor=(v:number)=>v?classes.find(([top])=>v<=top)![2]:closed
export const speedNight=Object.fromEntries(classes.map(([, ,c,h])=>[c,h]))
const hslNames:Record<string,string>={
  'HFD–RTD':'HSL-Zuid','BFH–FLE':'HSL 1','BFLV–BANS':'HSL 2','BFCH–BREG':'HSL 3',
  'RLB–BDPB':'HSL-Zuid','BDPB–BNDK':'HSL 4','BNDK–BLB':'HSL 4'
}
const route=(e:Link)=>hslNames[e.code]?hslNames[e.code]+' · ':''
const name=(e:Link)=>route(e)+(e.a.junction?'联络线':e.a.name)+' – '+(e.b.junction?'联络线':e.b.name)

export function orders(sim:Simulation){
  const result=new Map<Link,number>()
  for(const issue of sim.issues){
    const main=issue.link.main
    result.set(main,Math.min(result.get(main)??Infinity,incidents[issue.type][3]))
  }
  return result
}

export class LimitMap {
  pieces:Piece[]=[]
  selected?:Piece
  pinned=false
  private paint=new Map<string,Path2D>()
  private restrictions=new Map<Link,number>()
  private stamp=''
  get key(){return [this.selected?.id,this.pinned,this.stamp].join(':')}
  reset(){
    this.pieces.length=0;this.paint.clear();this.selected=undefined;this.pinned=false;this.stamp=''
  }
  // Keep sub-sections (not just an edge average) for both colour and
  // hit-testing. Project only links already in the camera frustum.
  build(visible:Iterable<Link>,point:Project,scale:number,width:number,height:number,trim?:Map<Link,1|-1>){
    this.pieces.length=0
    this.paint.clear()
    const stride=clamp(scale*3.7,35,660)
    for(const e of visible){
      const side=trim?.get(e)
      let previous=0
      const zones=e.zones||[[1,e.speed]]
      for(const [fraction,limit]of zones){
        const from=Math.max(side===-1?.5:0,previous)*e.length
        const to=Math.min(side===1?.5:1,fraction)*e.length
        previous=fraction
        if(to<=from)continue
        const path=new Path2D(),points:number[]=[]
        let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,length=0
        const steps=Math.min(240,2*Math.max(1,Math.ceil((to-from)/(2*stride))))
        let mx=0,my=0
        for(let j=0;j<=steps;j++){
          const p=!j&&!from?e.a:j===steps&&to===e.length?e.b:e.point(from+(to-from)*j/steps)
          const q=point(p.x,p.y,p.z)
          if(!q)continue
          const {x,y}=q
          if(points.length){
            path.lineTo(x,y)
            length+=Math.hypot(x-points[points.length-2],y-points[points.length-1])
          }else path.moveTo(x,y)
          points.push(x,y)
          if(j===Math.floor(steps/2)){mx=x;my=y}
          left=Math.min(left,x);right=Math.max(right,x)
          top=Math.min(top,y);bottom=Math.max(bottom,y)
        }
        if(points.length>=4&&right>=-18&&bottom>=-18&&left<=width+18&&top<=height+18){
          this.pieces.push({id:e.id+'-'+fraction,e,limit,from,to,path,points,left,right,top,bottom,length,mx,my})
        }
      }
    }
    if(this.selected)this.selected=this.pieces.find(p=>p.id===this.selected!.id)
    if(!this.selected)this.pinned=false
  }
  pick(x:number,y:number,pin=false){
    let best:Piece|undefined,threshold=pin?17**2:10**2
    for(const v of this.pieces){
      if(x<v.left-18||y<v.top-18||x>v.right+18||y>v.bottom+18)continue
      const p=v.points
      for(let i=2;i<p.length;i+=2){
        const a=x-p[i-2],b=y-p[i-1],u=p[i]-p[i-2],w=p[i+1]-p[i-1]
        const t=clamp((a*u+b*w)/(u*u+w*w||1))
        const d=(a-t*u)**2+(b-t*w)**2
        if(d<threshold){threshold=d;best=v}
      }
    }
    if(this.pinned&&!pin)return !!best
    if(pin)this.pinned=!!best&&(!this.pinned||best!==this.selected)
    this.selected=best
    return !!best
  }
  private limit(p:Piece){return p.e.closed?0:Math.min(this.restrictions.get(p.e)??Infinity,p.limit)}
  draw(g:CanvasRenderingContext2D,sim:Simulation,scale:number,dark:boolean){
    const stamp=sim.issues.map(q=>q.id).join(',')
    if(!this.paint.size||stamp!==this.stamp){
      this.stamp=stamp;this.paint.clear()
      this.restrictions=orders(sim)
      for(const p of this.pieces){
        const c=limitColor(this.limit(p))
        let path=this.paint.get(c)
        if(!path)this.paint.set(c,path=new Path2D())
        path.addPath(p.path)
      }
    }
    const ink=(c:string)=>dark?(c===closed?'#ff8880':speedNight[c]):c
    const stroke=(c:string,w:number)=>{
      const p=this.paint.get(c)
      if(!p)return
      g.strokeStyle=ink(c)
      g.lineWidth=w*scale
      g.stroke(p)
    }
    classes.forEach((v,i)=>stroke(v[2],2.25+i*.36+(i===6?1:0)))
    g.setLineDash([7,10]);stroke(closed,4.5);g.setLineDash([])
    const p=this.selected
    if(p){
      g.lineWidth=10;g.strokeStyle=dark?'#effaff':'#162f51';g.stroke(p.path)
      g.lineWidth=8;g.strokeStyle=dark?'#122241':'#fff';g.stroke(p.path)
      if(!this.limit(p))g.setLineDash([7,10])
      g.lineWidth=5;g.strokeStyle=ink(limitColor(this.limit(p)));g.stroke(p.path)
      g.setLineDash([])
    }
  }
  labels(g:CanvasRenderingContext2D,boxes:Box[],width:number,height:number,dark:boolean){
    g.save()
    g.font='bold 11px system-ui';g.textAlign='center';g.textBaseline='middle'
    const draw=(p:Piece,primary=false)=>{
      if(!primary&&p.length<58)return
      const x=p.mx,y=p.my
      if(x<18||x>width-18||y<32||y>height-35)return
      const box={x:x-16,y:y-9,w:32,h:18}
      for(const b of boxes)if(x+20>b.x&&x-20<b.x+b.w&&y+12>b.y&&y-12<b.y+b.h)return
      const value=this.limit(p)
      const c=limitColor(value)
      g.beginPath();g.roundRect(box.x,box.y,32,18,5)
      g.fillStyle=dark?'#0b2036':'#fffef8'
      g.fill()
      g.strokeStyle=dark?speedNight[c]||'#ff8880':c;g.lineWidth=1.8;g.stroke()
      g.fillStyle=dark?'#fff':'#102a49';g.fillText(value?String(value):'封锁',x,y+.5)
      boxes.push(box)
    }
    if(this.selected)draw(this.selected,true)
    for(const p of this.pieces)if(p.e.zones)draw(p)
    for(const p of this.pieces)if(!p.e.zones)draw(p)
    g.restore()
  }
  detail(){
    const p=this.selected
    if(!p)return '<small>指向或轻点线路，查看区间限速</small>'
    const speed=this.limit(p),base=p.limit
    const {a,b}=p.e,ref=trackDetails.get(a.code+' '+b.code)
    const origin=speedSource(a.code,b.code,ref?.[2],ref?.[3])||(ref?'时刻推算':'线路估算')
    const note=(speed!==base?'原限速 '+base+' · ':'')+origin+
      (p.e.regionalLimit?' · 慢线 '+p.e.regionalLimit:'')
    return '<div class="limit-detail"><strong>'+ (speed?speed+' <small>km/h</small>':'封锁')+'</strong><span>'+name(p.e)+
      '<small>'+note+'</small></span></div>'
  }
}
