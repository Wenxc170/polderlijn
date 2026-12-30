import type {Model} from '../data/services.ts'
import type {Batch,Pt} from './kit.ts'

// These are local to a carriage. The head and trailer may be different
// vehicles, e.g. a locomotive and a motorail wagon.
export const headLamp:Partial<Record<Model,Pt>>={HSB:[7.842,1.611,.855]}
export const tailLamp:Partial<Record<Model,Pt>>={SYLT:[8.552,1.019,1.22]}

type Shell=(row:number,column:number)=>Pt
// Interpolate on the actual two triangles of the nose, including the
// shoulder where the body curves away from the windscreen.
export function skin(point:Shell,row:number,column:number,lift:number):Pt{
  const j=Math.floor(row),k=Math.floor(column),u=column-k,v=row-j
  const a=point(j,k),b=u>v?point(j,k+1):point(j+1,k),c=point(j+1,k+1)
  for(let i=0;i<3;i++)a[i]+=(b[i]-a[i])*Math.abs(u-v)+(c[i]-a[i])*Math.min(u,v)
  a[0]+=lift
  a[2]+=Math.sign(column)*lift*.23
  return a
}

// Inlaid lenses. Split the long facets at body seams to avoid floating
// headlamps on the tight nose radius of the high-speed power cars.
export function headlights(b:Batch,m:Model,p:Shell,tail:boolean,active=true){
  const ice=m==='ICE'||m==='ICE3'||m==='ICE4',tgv=m==='PBKA'
  const strip=ice||m==='SNG'||m==='DBET'||m==='SBHH'
  const row=ice||tgv?4:2
  const lo=ice?1.31:tgv?1.5:.625,hi=ice?3.12:tgv?3.2:1.97
  const light=!active?0x688094:tail?0xf01e28:ice||strip?0xf3fdff:0xfff0ca
  const glow=!active?0:tail?-1.38:-1.89
  for(const side of [-1,1]){
    const at=(u:number,v:number,lift:number):Pt=>skin(p,row+v,u*side,lift)
    const band=(a:number,c:number,h:number,lift:number,col:number,emit=0)=>{
      const vertex=(u:number,s:number)=>{
        const f=(u-lo)/(hi-lo)
        const height=h*(1-.31*f)
        return at(u,.421+f*(strip?.26:.134)+s*height,lift)
      }
      for(let u=a;u<c;){
        const v=Math.min(Math.floor(u)+1,c)
        b.face(vertex(u,-1),vertex(u,1),vertex(v,1),vertex(v,-1),col,emit)
        u=v
      }
    }
    const size=ice||tgv?.406:.343
    band(lo,hi,size,.021,0x11202d)
    band(lo+.05,hi-.061,size*.777,.036,0x4c5967)
    band(lo+.08,hi-.096,size*.641,.048,0x16232e)
    const main=lo+(hi-lo)*(strip?.47:.22)
    if(strip){
      band(lo+.135,hi-.33,size*.316,.064,light,glow)
      band(hi-.268,hi-.143,size*.237,.064,active&&!tail?0xffd496:0x67323a,active&&!tail?-.57:0)
    }else{
      for(const u of [main,lo+(hi-lo)*.662]){
        const r=(u===main?.143:.104)*(tgv?1.49:1),h=(tgv?.234:.132)*(u===main?1:.748)
        const disc=(t:number)=>at(u+r*Math.cos(t),.421+.134*(u-lo)/(hi-lo)+h*Math.sin(t),.069)
        for(let j=1;j<7;j++)b.face(disc(0),disc(j*Math.PI/4),disc((j+1)*Math.PI/4),null,
          u===main?light:active&&!tail?0xffbf63:0x6d3036,u===main?glow:active&&!tail?-.52:0)
      }
    }
    if(active&&side===1)(tail?tailLamp:headLamp)[m]=at(main,.421+(strip?.26:.134)*(main-lo)/(hi-lo),.069)
  }
}

// Thin rubber blades and a short linkage follow the rake of each pane.
export function wipers(b:Batch,p:Shell,row:number,span:number){
  for(const s of [-1,1]){
    const arm=(u:number,v:number,x:number,y:number,w:number,col:number)=>{
      const a=(f:number,t:number)=>skin(p,row+v+(y-v)*f,s*span*(u+(x-u)*f+t*w),.045)
      for(let i=0;i<4;i++)b.face(a(i/4,-1),a(i/4,1),a((i+1)/4,1),a((i+1)/4,-1),col)
    }
    arm(.097,.018,.494,.601,.022,0x111922)
    arm(.298,.216,.826,1.252,.032,0x0a1016)
  }
}

// A small enamel DB plate drawn on an inclined face, in local metres.
export function dbPlate(b:Batch,x:number,y:number,w:number,rake:number){
  const red=0xd3152c,white=0xfdf9ef
  const at=(u:number,v:number,d:number):Pt=>[x-v*w*rake+d,y+v*w,-u*w]
  const rect=(u:number,v:number,width:number,height:number,col:number,d:number)=>{
    const p=(du:number,dv:number):Pt=>at(u+width*du,v+height*dv,d)
    b.face(p(-.5,-.5),p(-.5,.5),p(.5,.5),p(.5,-.5),col)
  }
  rect(0,0,1,.536,red,0)
  rect(0,0,.892,.431,white,.006)
  for(const offset of [-.171,.17]){
    const side=offset<0?.089:.113
    const arc=(u:number,v:number)=>at(offset+u,v,.014)
    rect(offset-.121,0,.084,.345,red,.014)
    for(const s of [-1,1]){
      rect(offset-.02,s*.142,.166,.061,red,.014)
      b.face(arc(.063,s*.173),arc(.15,s*side),arc(.066,s*(side-.024)),arc(.022,s*.112),red)
      if(offset>0)b.face(arc(.026,0),arc(.066,s*.071),arc(.15,s*.089),arc(.116,0),red)
    }
    if(offset>0)rect(offset-.029,0,.163,.057,red,.014)
    rect(offset+.106,0,.088,side*2,red,.014)
  }
}

// Paired flexible half-bellows. Each half is attached to its own rigid
// coach, so the folds can compress at the inside of a curve.
export function gangway(b:Batch,sign:number,motor=false){
  const start=motor?8.454:8.494
  b.box(8.5*sign,2.129,0,.34,2.93,2.47,0x14212d)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const p=(i:number,h:number):Pt=>[sign*(start+(8.65-start)*i/4),h,s*(i%2?1.41:1.245)]
      b.face(p(j,.929),p(j,3.55),p(j+1,3.55),p(j+1,.929),j%2?0x353f4a:0x1d2934)
    }
    b.panel(8.618*sign,.825,s*1.248,.102,.097,0xa09a83)
  }
  for(const i of [1,3])b.slab(sign*(start+(8.65-start)*i/4),3.603,0,.043,2.735,0x56606a)
}
