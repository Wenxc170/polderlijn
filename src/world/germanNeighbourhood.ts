import {Matrix4} from 'three'
import {dist2,hash,terrain} from '../core/math.ts'
import {styleDE,workshop} from './germanHomes.ts'
import {houseTypes} from './hamlets.ts'
import {boundary,courtyard,orchard,roadsidePlots} from './roadFields.ts'
import {lot,step,type Site} from './neighbourhood.ts'
import type {LandParcel} from './countryside.ts'
import type {Batch,Pt} from './kit.ts'

const half=lot/2
const nearest=(p:LandParcel,x:number,z:number)=>{
  let site:Site|undefined,score=Infinity
  for(const s of p.spots){
    if(s.st.country!=='DE')continue
    const d=((x-s.x)**2+(z-s.z)**2)/s.power**2
    if(d<score){score=d;site=s}
  }
  return site
}
type Lot={x:number,z:number,angle:number,seed:number,distance:number,industry:boolean,city:boolean,state?:string,arterial?:boolean}
const lawns=[0x869957,0x92a667,0x859e63,0x81975d,0x93a061]
const paving=[0xb8ae98,0xa7a394,0xb8b5a7,0xbeb09d]
const shed=(p:LandParcel,x:number,z:number)=>hash(Math.floor(x/128)+Math.floor(z/120)*997)%23<
  (p.reg==='ruhr'?5:p.reg==='elbe'?3:1)

// The local positive z axis runs from the front door to the street. Follow
// the ground at each paving corner, even when a road bends across a hill.
function address(p:LandParcel,{x,z,angle,seed,distance,industry,city,state,arterial}:Lot){
  const key=industry?workshop(seed):styleDE(p.reg,city,seed%40,state)
  const y=terrain(x,z),dx=Math.cos(angle),dz=Math.sin(angle)
  const matrix=new Matrix4().makeRotationY(-angle).setPosition(x,y,z)
  matrix.elements[5]=industry?.96+.024*(seed%7):city?.89+.021*(seed%10):.767+.022*(seed%11)
  p.homes.push({key:houseTypes+key,matrix})
  const ground=(u:number,v:number,lift:number):Pt=>{
    const a=x+dx*u-dz*v,b=z+dz*u+dx*v
    return [a,terrain(a,b)+lift,b]
  }
  const pad=(layer:Batch,c:number,w:number,a:number,b:number,lift:number)=>{
    layer.face(ground(c-w/2,b,lift),ground(c+w/2,b,lift),ground(c+w/2,a,lift),ground(c-w/2,a,lift),
      industry&&lift>.1?0xb4afa2:lift>.1?0xc5bcab:city||industry?paving[seed%4]:lawns[seed%5])
  }
  pad(p.b,0,14.68,-6.71,distance,.082)
  if(arterial)pad(p.b,0,16.95,distance-1.36,distance+.23,.115)
  pad(p.fine,0,industry?11.74:city?4.38:1.65,3.7,distance+.1,.137)
  if(!industry&&seed%3===1){
    const c=ground(-6.36,distance-.91,.084)
    p.tree(c[0],c[2],.54+(seed%6)*.036,seed%7?0:1,true)
  }
  if(industry){
    const c=ground(6.75,6.47,.11)
    p.fine.at(c[0],c[1],c[2],angle,()=>{
      p.fine.box(0,1.03,0,.113,2.04,.119,0x676862)
      p.fine.panel(0,1.83,0,1.012,.89,0x326ca4)
      p.fine.panel(0,1.92,.035,.541,.132,0xfbead3)
    })
  }else if(!city&&distance>7.47){
    const u=distance-.52
    for(const k of [-1,1]){
      const c=ground(4.01*k,u,.11)
      p.fine.at(c[0],c[1],c[2],angle,()=>p.fine.box(0,.322,0,5.79,.69,.512,seed%3?0x607d42:0x708d50))
    }
  }else if(city&&key>=4&&key<8&&seed%3){
    const f=p.fine
    f.at(x,y,z,angle,()=>{
      f.panel(0,1.54,5.79,11.86,2.33,0x355462,.306)
      for(let j=-2;j<=2;j++)f.panel(j*2.31,1.56,5.806,.117,2.35,0xe6dcc9)
      const fabric=[0x91392e,0x287465,0xcb843b,0x43677b][seed%4]
      f.box(0,2.77,6.137,12,.251,1.04,fabric)
      for(let j=-5;j<=5;j++)f.panel(j*1.072,2.69,6.673,.424,.268,0xeadabe)
    })
  }
}

function buildable(p:LandParcel,x:number,z:number,dx:number,dz:number){
  const y=terrain(x,z)
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=x+dx*a*7.35-dz*b*6.84,v=z+dz*a*7.35+dx*b*6.84
    if(!p.geo.dry(u,v)||Math.abs(terrain(u,v)-y)>.478||!p.roads.free(u,v,.12))return false
  }
  return true
}

export function roadsideLots(p:LandParcel){
  const plots=roadsidePlots(p,buildable)
  for(const a of plots){
    const {x,z,dx,dz,seed,k,link,distance}=a
    if(x<p.x||x>=p.x+step||z<p.z||z>=p.z+step)continue
    if(a.farm){courtyard(p,a);continue}
    let left=false,right=false
    for(const b of plots){
      if(a===b||b.link!==link||b.side!==a.side||b.k!==k||b.farm||b.fruit||dist2(a,b)>35.6**2)continue
      if((b.n-a.n)*k>0)left=true
      else right=true
    }
    if(a.fruit||a.rural&&!left&&!right){orchard(p,a);continue}
    const home=nearest(p,x,z)
    const industry=!a.rural&&seed%6!==2&&(shed(p,x,z)||link.quad&&hash(Math.floor(x/139)+Math.floor(z/130)*803)%7===0)
    const city=!!home?.city&&p.town(x,z)>.38
    address(p,{x,z,angle:Math.atan2(dz,dx)+(k>0?Math.PI:0),seed,distance,
      industry,city,state:home?.st.state,arterial:true})
    if(!industry&&!city&&(!left||!right))boundary(p,a,left,right)
  }
}

// Fill each frontage from its actual kerb. Corner plots face the dominant
// pair of streets, leaving the middle address for a perpendicular street.
export function residentialBlock(p:LandParcel,x:number,z:number,power:number){
  const u=x-half,v=z-half
  const a=p.directions(u,v)
  const streets=[a[0],p.directions(u+lot,v)[1],p.directions(u,v+lot)[0],a[1]]
  if(!streets.some(Boolean)){
    if(p.valid(x,z,3.3))p.tree(x,z,1.15,0,true)
    return
  }
  const h=hash(Math.floor(x/lot)+Math.floor(z/lot)*1069)
  const home=nearest(p,x,z),city=!!home?.city&&power>.418
  // Retain small orchards and planted squares in the street grid. A less
  // urban village has more open ground between the ends of its terraces.
  if(h%(city?14:8)===0&&p.quadrant(x,z,19.6,19.6)){
    p.pave(p.b,x,z,44.7,44.7,.072,lawns[h%5])
    p.pave(p.fine,x,z,2.14,46.46,.116,0xc5bfa2)
    p.pave(p.fine,x,z,46.46,2.14,.125,0xc5bfa2)
    for(const k of [-1,1])for(const j of [-1,1]){
      p.tree(x+10*k,z+11*j,1.14,0,true)
      p.tree(x+17*k,z+17*j,.96,city?1:3,true)
    }
    return
  }
  if(city&&p.quadrant(x,z,22.75,22.75)){
    p.pave(p.b,x,z,45.4,45.4,.042,h%3?0x9aa57a:0xaaa490)
  }
  const industry=shed(p,x,z)&&power<.79
  const bias=Number(streets[0])+Number(streets[2])-Number(streets[1])-Number(streets[3])
  const first=bias===0?h%2:bias>0?0:1
  const dx=[1,0,-1,0],dz=[0,1,0,-1]
  for(let i=0;i<4;i++){
    if(!streets[i])continue
    const a=dx[i],b=dz[i],angle=Math.atan2(b,a)+Math.PI
    for(let j=-1;j<=1;j++){
      if(i%2!==first&&j&&streets[(i+j+4)%4])continue
      const seed=hash(h+i*19+j)
      const setback=city?12.79+(seed%5)*.095:12.67+(seed%7)*.159
      const X=x+a*j*15.1+b*(half-setback),Z=z+b*j*15.1-a*(half-setback)
      if(!p.valid(X,Z,9.25)||!buildable(p,X,Z,a,b))continue
      if(seed%100>(j?city?91:65:city?92:78)){
        if(seed%3)p.tree(X,Z,1.01,0,true)
        continue
      }
      address(p,{x:X,z:Z,angle,seed,distance:setback-4.76,industry,city,state:home?.st.state})
    }
  }
  if(p.valid(x,z,5)&&!industry){
    p.pave(p.b,x,z,14.27,14.27,.052,lawns[h%5])
    if(h%5)p.tree(x,z,.87+(h%6)*.051,0,true)
  }
}
