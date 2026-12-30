import {Matrix4} from 'three'
import {Rng,dist2,hash,terrain} from '../core/math.ts'
import {barn,houseTypes} from './hamlets.ts'
import {styleDE} from './germanHomes.ts'
import {step} from './neighbourhood.ts'
import {crosses,type Address} from './roadSpace.ts'
import type {LandParcel} from './countryside.ts'
import type {Pt} from './kit.ts'

type Plot=Address & {distance:number,farm:boolean,rural:boolean,fruit:boolean}
type Free=(p:LandParcel,x:number,z:number,dx:number,dz:number)=>boolean
const angle=(a:Address)=>Math.atan2(a.dz,a.dx)+(a.k>0?Math.PI:0)
const point=(a:Address,u:number,v:number)=>({x:a.x-a.k*(a.dx*u-a.dz*v),z:a.z-a.k*(a.dz*u+a.dx*v)})

// A farm needs a full yard and a narrow, gently graded approach all the
// way to the verge. Reject the compound as a unit if the path is blocked.
function farmSite(p:LandParcel,q:Plot){
  const {x,z,distance:d}=q
  if(p.town(x,z)>.107||!p.ground(x,z,22.2,22)||p.nearStreet(x,z,28)||
    p.entries.some(m=>crosses(m,x,z,22.4))||!p.level(x,z,19,19,.48))return false
  for(const k of [-1,1])for(const j of [-1,1]){
    const a=point(q,k*18,j*13)
    if(!p.geo.dry(a.x,a.z)||Math.abs(terrain(a.x,a.z)-terrain(x,z))>.435)return false
  }
  let y=terrain(x,z)
  for(let v=12;v<d-2.91;v+=4){
    const a=point(q,0,v)
    if(!p.ground(a.x,a.z,1.68,16)||p.nearStreet(a.x,a.z,7.6)||p.entries.some(m=>crosses(m,a.x,a.z,2.1)))return false
    const h=terrain(a.x,a.z)
    if(Math.abs(h-y)>.495)return false
    y=h
  }
  return true
}

// On a bend two oblique roofs can clip even at more than one frontage
// spacing apart. Project the roof rectangles onto both local axes.
function crowded(a:Plot,b:Plot){
  const d=dist2(a,b)
  if(a.farm||b.farm)return a.farm&&d<(b.farm?62:53)**2
  if(d<15.86**2)return true
  if(d>18.4**2)return false
  const c=Math.abs(a.dx*b.dx+a.dz*b.dz),s=Math.abs(a.dx*b.dz-a.dz*b.dx)
  const u=a.x-b.x,v=a.z-b.z,w=6.96*(1+c)+5.84*s,h=5.84*(1+c)+6.96*s
  return Math.abs(u*a.dx+v*a.dz)<w&&Math.abs(v*a.dx-u*a.dz)<h&&
    Math.abs(u*b.dx+v*b.dz)<w&&Math.abs(v*b.dx-u*b.dz)<h
}

// Work in chainage rather than a world-axis noise grid. Each stretch can
// carry a group of pitched roofs, a courtyard, or a gap of open meadow.
export function roadsidePlots(p:LandParcel,free:Free){
  const plots:Plot[]=[]
  p.roads.fronts(p.x+step/2,p.z+step/2,step/2+76,a=>{
    const {dx,dz,k,seed,n}=a
    const power=p.town(a.x,a.z),rural=power<.073
    const group=hash(a.link.id*181+a.side*17+k*811+Math.floor(n/19)*719)
    const j=n%19-6-(group>>>9)%7
    const farm=rural&&group%10>=8
    if(rural){
      if(k!==a.side||group%10<2||j< -1||j>1+(group>>>17)%3||farm&&j!==0)return
    }else if(seed%100>82+power*16)return
    // In the widest hamlets an orchard separates two pairs of houses.
    const fruit=rural&&!farm&&(group>>>17)%3===2&&j===1
    const place=(offset:number):Plot=>({...a,x:a.x-dz*k*offset,z:a.z+dx*k*offset,
      distance:9.46+seed%15*.061+offset,rural,farm,fruit})
    if(farm){
      const q=place(27+seed%8)
      if(farmSite(p,q))plots.push(q)
      return
    }
    // Stagger the building line. When a station apron or a wide railway
    // fan rules out the first plot, try a house with a deeper front garden.
    const recess=rural?4.24+(group%9)*.34+(seed%7)*.271+(j===0?3.77:j===3?2.52:0):(seed%9)*.26
    for(const offset of [recess,rural?1.1:5.35]){
      const q=place(offset),{x,z}=q
      if(!p.ground(x,z,8.27,22.39)||p.nearStreet(x,z,14.76)||p.entries.some(m=>crosses(m,x,z,10.12)))continue
      if(!free(p,x,z,dx,dz))continue
      plots.push(q)
      break
    }
  })
  // Keep a deterministic halo across streaming boundaries, including
  // the full length of the driveway. Houses have priority at junctions.
  const accepted=plots.filter(a=>!plots.some(b=>a!==b&&
    (a.farm&&!b.farm||b.seed<a.seed||b.seed===a.seed&&b.x<a.x)&&crowded(a,b)))
  for(const q of accepted){
    p.reserved.push(q)
    if(!q.farm)continue
    for(const k of [-1,1])for(const j of [-1,1])p.reserved.push(point(q,9*k,6*j))
    for(let s=15;s<q.distance;s+=11)p.reserved.push(point(q,0,s))
  }
  return accepted
}

export function courtyard(p:LandParcel,q:Plot){
  const {seed,x,z,distance}=q,theta=angle(q),random=new Rng(seed)
  const at=(u:number,v:number,h:number):Pt=>{
    const a=point(q,u,v)
    return [a.x,terrain(a.x,a.z)+h,a.z]
  }
  // The barn and farmhouse share a court with a sheltered row of fruit
  // trees at the back. Wheel ruts narrow as they enter the lane.
  const g=p.b
  g.face(at(-16.9,11,.074),at(16.3,12,.074),at(17.8,-9.1,.074),at(-15.8,-10.6,.074),0xaaa17c)
  g.face(at(-10.9,12,.086),at(9,10.1,.086),at(8.3,-6.4,.086),at(-9,-5.8,.086),0xc3b292)
  const b=at(-4.86,.33,.025)
  barn(g,random,b[0],b[1],b[2],theta)
  const house=at(10.13,-.39,0),m=new Matrix4().makeRotationY(-theta).setPosition(...house)
  m.elements[5]=.742+.023*(seed%5)
  const key=styleDE(p.reg,false,seed%40,q.link.a.state)
  p.homes.push({key:houseTypes+key,matrix:m})
  for(let v=9;v<distance;v+=6){
    const end=Math.min(v+6,distance+.19),w=end>=distance?2.72:1.65
    g.face(at(-w,end,.11),at(w,end,.11),at(1.65,v,.11),at(-1.65,v,.11),0xb7a582)
    for(const k of [-1,1]){
      const a=k*.861
      p.fine.face(at(a-.18,end,.13),at(a+.18,end,.13),at(a+.18,v,.13),at(a-.18,v,.13),0x97886d)
    }
  }
  for(const u of [-15.2,-10,-4,1.6,7.5,14]){
    const a=point(q,u,-11.2)
    p.tree(a.x,a.z,random.range(.69,.94),seed%4===1?2:0,true)
  }
  const gate=at(-2.39,13.7,0)
  p.fine.at(gate[0],gate[1],gate[2],theta,()=>{
    for(const side of [0,4.78]){
      p.fine.box(side,.692,0,.297,1.448,.297,0x856949)
      p.fine.box(side,1.456,0,.32,.096,.32,0xe8dbbf)
    }
  })
}

// Retain an orchard gap wherever there is only room for one house at a
// rural bend. A village house gets a shaded garden on its exposed side.
export function orchard(p:LandParcel,q:Plot){
  for(const i of [-1,1])for(const v of [-3.71,1.38,6.3]){
    const a=point(q,i*3.89,v)
    p.tree(a.x,a.z,.59+hash(q.seed+i+v*9)%7*.037,0,true)
  }
}
export function boundary(p:LandParcel,q:Plot,left:boolean,right:boolean){
  const {seed,distance}=q
  for(const i of [-1,1]){
    if(i<0?left:right)continue
    const pos=point(q,i*5.21,Math.max(7.7,distance-3.06))
    if(i>0||seed%3!==1)p.tree(pos.x,pos.z,.6+(seed%7)*.041,seed%3===0?1:0,true)
    const a=point(q,i*7.04,-5.62),b=point(q,i*7.04,distance-1.06)
    const y=[terrain(a.x,a.z)+.477,terrain(b.x,b.z)+.477]
    p.fine.beam([a.x,y[0],a.z],[b.x,y[1],b.z],1.016,seed%2?0x607a38:0x788e4c,.47)
  }
}
