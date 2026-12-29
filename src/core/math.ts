import { valley } from '../data/basins.ts'
import { benelux } from '../data/region.ts'
export const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, u: number) => a + (b-a)*u
export const ease = (u: number) => u*u*(3-2*u)
export function smooth(a: number,b: number,x: number) { return ease(clamp((x-a)/(b-a))) }
export const mod = (x: number, n: number) => ((x%n)+n)%n
export const lerpAngle = (a: number,b: number,u: number) => a+u*(mod(b-a+Math.PI,TAU)-Math.PI)
export const deg = (degrees: number) => degrees * Math.PI/180
export type XZ = {x:number, z:number}
export type XYZ = XZ & {y:number}
export type Pose = XYZ & { dx:number, dz:number, grade:number }
export const dist2 = (a:XZ,b:XZ) => (b.x-a.x)**2 + (b.z-a.z)**2
export const dist = (a:XZ,b:XZ) => Math.sqrt(dist2(a,b))
export function unit(a:XZ,b:XZ) {
  const d = dist(a,b) || 1
  return {x:(b.x-a.x)/d, z:(b.z-a.z)/d}
}
export function plus(a:XZ,b:XZ,k=1):XZ { return {x:a.x+b.x*k,z:a.z+b.z*k} }
export function dot(a:XZ,b:XZ) {return a.x*b.x+a.z*b.z}
export function hash(i:number) {
  i = (i ^ 61) ^ (i >>> 16)
  i = i + (i<<3)
  i = i ^ (i>>>4)
  i = Math.imul(i,0x27d4eb2d)
  return (i ^ (i >>> 15)) >>> 0
}
export function seedOf(str:string) {
  let n=12345
  for(let i=0;i<str.length;i++) n=hash(n+str.charCodeAt(i))
  return n
}
export class Rng {
  state:number
  constructor(seed:number|string) {this.state=typeof seed==='number' ? seed : seedOf(seed)}
  next() {
    let n = this.state += 0x6d2b79f5
    n = Math.imul(n^(n>>>15), n|1)
    n ^= n + Math.imul(n^(n>>>7), n|61)
    return ((n^(n>>>14))>>>0)/4294967296
  }
  range(min:number,max:number) {return mix(min,max,this.next())}
  int(min:number,max:number) {return Math.floor(this.range(min,max+1))}
  pick<T>(a:readonly T[]):T {return a[Math.floor(this.next()*a.length)]}
  chance(p:number) {return this.next()<p}
}
export const pad = (x:number) => String(Math.floor(x)).padStart(2,'0')
// Fractional frame steps and the countdown to a departure are summed
// separately. Snap sub-millisecond roundoff before extracting clock fields.
const whole=(s:number)=>Math.floor(s+.00001)
export const clock = (s:number) => pad(mod(whole(s),86400)/3600)+':'+pad(mod(whole(s),3600)/60)
export function HHMMSS(s:number) {return clock(s)+':'+pad(mod(whole(s),60))}

export const KM = 192
export const lon0=5.35,lat0=52.15
export function project(lon:number,lat:number) {
  return {x:(lon-lon0)*68.55*KM, z:(lat0-lat)*111.18*KM}
}
export function ll(x:number,z:number) {
  return {lon:lon0+x/(68.55*KM),lat:lat0-z/(111.18*KM)}
}
export function reliefAt(x:number,z:number) {
  const {lon,lat}=ll(x,z)
  const south=smooth(51.19,50.88,lat)*smooth(5.704,5.88,lon)
  const east=1-smooth(.48,1,Math.hypot((lat-52.18)*3.4,(lon-5.84)*2.05))
  const relief=22+12*Math.sin(x*.0026)*Math.cos(z*.003)+9*Math.cos(x*.00145+z*.00115)+6*Math.sin(.0036*z-.0009*x)+2.48*Math.sin(x*.007+z*.006)
  const rolling=south*(13+7*Math.sin(x*.0092+z*.0067)+4.7*Math.cos(x*.0059-z*.0111))
  const base=(south*1.52+east*.55)*Math.max(2,relief)+rolling
  if(!benelux||lat>51.18)return base
  const ardenne=smooth(50.71,50.22,lat)*smooth(3.94,4.86,lon)
  const ridge=ardenne*(1.45-.9*south)+smooth(51.08,50.464,lat)*.28
  return (base+ridge*Math.max(5,relief+5*Math.sin(x*.0036-z*.0059)))*valley(x,z)
}

const GRID_BIAS=1048576,GRID_STRIDE=2097152
export const gridKey=(i:number,j:number)=>(j+GRID_BIAS)*GRID_STRIDE+(i+GRID_BIAS)

export class Grid<T> {
  size:number
  cells = new Map<number,T[]>()
  constructor(size=256) {this.size=size}
  key(x:number,z:number){return gridKey(Math.floor(x/this.size),Math.floor(z/this.size))}
  insert(x:number,z:number,t:T) {
    const k=this.key(x,z), arr=this.cells.get(k)
    if(arr)arr.push(t)
    else this.cells.set(k,[t])
  }
  visit(x:number,z:number,r:number,fn:(t:T)=>void) {
    const inv=1/this.size
    const i0=Math.floor((x-r)*inv),i1=Math.floor((x+r)*inv)
    const j0=Math.floor((z-r)*inv),j1=Math.floor((z+r)*inv)
    for(let j=j0;j<=j1;j++){
      const row=(j+GRID_BIAS)*GRID_STRIDE+GRID_BIAS
      for(let i=i0;i<=i1;i++){
        const arr=this.cells.get(row+i)
        if(arr)for(const t of arr)fn(t)
      }
    }
  }
}

// Station aprons and gradients are solved on one compact elevation field.
// The same bytes and bilinear sampling are used by trains, props and the GPU.
// One byte is 25 cm. A horizontal step is 32 model metres.
const x0=benelux?-38912:-2048,z0=-8192,w=benelux?1792:576,h=benelux?2176:1216
const field=new Uint8Array(w*h)
export const elevation={x0,z0,w,h,field}
type Yard={ground:number,cells:number[],minI:number,maxI:number,minJ:number,maxJ:number}
const yards:Yard[]=[]
export function terraceYard(lon:number,lat:number,rank:number,cut=false,urban=false,airfield=false){
  const {x,z}=project(lon,lat)
  if(!rough(x,z,330))return
  const radius=(airfield?402:rank>=2||urban?174:110)+34
  const cells:number[]=[]
  const a=(x-x0)/32,b=(z-z0)/32,r=radius/32
  const j0=Math.max(1,Math.ceil(b-r)),j1=Math.min(Math.floor(b+r),h-2)
  const i0=Math.max(1,Math.ceil(a-r)),i1=Math.min(Math.floor(a+r),w-2)
  for(let j=j0;j<=j1;j++){
    for(let i=i0;i<=i1;i++){
      if((i-a)**2+(j-b)**2<=r*r)cells.push(i+j*w)
    }
  }
  if(cells.length)yards.push({ground:cut?0:quantize(reliefAt(x,z)),cells,minI:i0,maxI:i1,minJ:j0,maxJ:j1})
}
function rough(x:number,z:number,r:number){
  return x>=-489-r&&x<=13419+r&&z>=-7131-r&&z<=5494+r||
    z>=20490-r&&(x>=4574-r||benelux&&z>=22600-r)
}
function quantize(y:number){return Math.min(255,Math.round(4*y/(1+.0074*y)))}
export function gradeLandscape(){
  let actMinI=w-2,actMaxI=1,actMinJ=h-2,actMaxJ=1
  const midI0=Math.max(0,Math.ceil((-489-x0)/32)),midI1=Math.min(w-1,Math.floor((13419-x0)/32))
  const southI0=Math.max(0,Math.ceil((4574-x0)/32))
  for(let j=0;j<h;j++){
    const z=z0+32*j
    let iStart=0,iEnd=-1
    if(z>=-7131&&z<=5494){iStart=midI0;iEnd=midI1}
    else if(z>=20490){iStart=benelux&&z>=22600?0:southI0;iEnd=w-1}
    if(iStart>iEnd)continue
    for(let i=iStart;i<=iEnd;i++){
      const v=quantize(reliefAt(x0+32*i,z))
      if(v){
        field[i+j*w]=v
        if(i<actMinI)actMinI=i
        if(i>actMaxI)actMaxI=i
        if(j<actMinJ)actMinJ=j
        if(j>actMaxJ)actMaxJ=j
      }
    }
  }
  for(const a of yards){
    if(benelux&&a.ground>0&&a.cells.some(k=>!field[k]))a.ground=0
    for(const k of a.cells)field[k]=a.ground
    if(a.ground){
      if(a.minI<actMinI)actMinI=a.minI
      if(a.maxI>actMaxI)actMaxI=a.maxI
      if(a.minJ<actMinJ)actMinJ=a.minJ
      if(a.maxJ>actMaxJ)actMaxJ=a.maxJ
    }
  }
  // Two chamfer distance sweeps spread deep valleys into their surroundings.
  // If a slope cuts into one end of a yard, lower that entire yard and repeat.
  // Elevations are Uint8 (<=255) and step by >=6, so changes propagate at most 43 cells.
  let sMinI=Math.max(1,actMinI-1),sMaxI=Math.min(w-2,actMaxI+1)
  let sMinJ=Math.max(1,actMinJ-1),sMaxJ=Math.min(h-2,actMaxJ+1)
  let changed=true
  while(changed){
    for(let j=sMinJ;j<=sMaxJ;j++){
      const row=j*w
      for(let i=sMinI;i<=sMaxI;i++){
        const k=row+i,v=field[k]
        if(v){
          let m=field[k-1]+6
          const b=field[k-w]+6,c=field[k-w-1]+8,d=field[k-w+1]+8
          if(b<m)m=b;if(c<m)m=c;if(d<m)m=d
          if(m<v)field[k]=m
        }
      }
    }
    for(let j=sMaxJ;j>=sMinJ;j--){
      const row=j*w
      for(let i=sMaxI;i>=sMinI;i--){
        const k=row+i,v=field[k]
        if(v){
          let m=field[k+1]+6
          const b=field[k+w]+6,c=field[k+w-1]+8,d=field[k+w+1]+8
          if(b<m)m=b;if(c<m)m=c;if(d<m)m=d
          if(m<v)field[k]=m
        }
      }
    }
    changed=false
    let dMinI=w,dMaxI=0,dMinJ=h,dMaxJ=0
    for(const a of yards){
      // A neighbouring terrace can also overwrite the edge with a higher
      // cell, as at Maastricht and Maastricht Brightlands. Level both.
      let low=a.ground,high=low
      for(const k of a.cells){
        if(field[k]<low)low=field[k]
        else if(field[k]>high)high=field[k]
      }
      if(low<high){
        for(const k of a.cells)if(field[k]>low)field[k]=low
        a.ground=low;changed=true
        if(a.minI<dMinI)dMinI=a.minI
        if(a.maxI>dMaxI)dMaxI=a.maxI
        if(a.minJ<dMinJ)dMinJ=a.minJ
        if(a.maxJ>dMaxJ)dMaxJ=a.maxJ
      }
    }
    if(changed){
      sMinI=Math.max(1,dMinI-44);sMaxI=Math.min(w-2,dMaxI+44)
      sMinJ=Math.max(1,dMinJ-44);sMaxJ=Math.min(h-2,dMaxJ+44)
    }
  }
  yards.length=0
}
export function terrain(x:number,z:number){
  const u=(x-x0)/32,v=(z-z0)/32
  if(u<0||u>=w-1||v<0||v>=h-1)return 0
  const i=Math.floor(u),j=Math.floor(v),k=i+j*w
  return .25*mix(mix(field[k],field[k+1],u-i),mix(field[k+w],field[k+w+1],u-i),v-j)
}

