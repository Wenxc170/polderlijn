import { valley } from '../data/basins.ts'
import { benelux,de,germany } from '../data/region.ts'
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
const x0=germany?-43008:benelux?-38912:-2048,z0=germany?-69632:-8192
const w=germany?5504:benelux?1792:576,h=germany?5760:benelux?2176:1216
const [xDE,zDE,pitch,cols,rows,encoded]=de?.land.grid||[0,0,1,0,0,'']
const reliefDE=encoded?Uint8Array.from(atob(encoded),a=>a.charCodeAt(0)):null
// 255 indicates a cell outside the German exhibition board. Interpolate
// only over land so the outside marker cannot become a mountain range.
function reliefSample(x:number,z:number){
  if(!reliefDE||x<xDE||z<zDE)return -1
  const u=(x-xDE)/pitch,v=(z-zDE)/pitch,i=u|0,j=v|0
  if(i>=cols-1||j>=rows-1)return -1
  const k=i+j*cols,a=reliefDE[k],b=reliefDE[k+1],c=reliefDE[k+cols],d=reliefDE[k+cols+1]
  if((a&b&c&d)===255)return -1
  const m=Math.min(a,b,c,d)
  return Math.round(mix(mix(a===255?m:a,b===255?m:b,u-i),mix(c===255?m:c,d===255?m:d,u-i),v-j))
}
export const germanTerrain=(x:number,z:number)=>reliefSample(x,z)>=0
const field=new Uint8Array(w*h)
export const elevation={x0,z0,w,h,field}
type Yard={ground:number,first:number,last:number,minI:number,maxI:number,minJ:number,maxJ:number}
const yards:Yard[]=[]
let cells=new Int32Array(0),used=0
export function terraceYard(lon:number,lat:number,rank:number,cut=false,urban=false,airfield=false){
  const {x,z}=project(lon,lat)
  if(!rough(x,z,330))return
  const radius=(airfield?402:rank>=2||urban?174:110)+34
  const a=(x-x0)/32,b=(z-z0)/32,r=radius/32
  const j0=Math.max(1,Math.ceil(b-r)),j1=Math.min(Math.floor(b+r),h-2)
  const i0=Math.max(1,Math.ceil(a-r)),i1=Math.min(Math.floor(a+r),w-2)
  if(j1<j0||i1<i0)return
  if(used+(j1-j0+1)*(i1-i0+1)>cells.length){
    const next=new Int32Array(cells.length*2||(germany?655360:benelux?131072:32768))
    next.set(cells);cells=next
  }
  const first=used
  for(let j=j0;j<=j1;j++){
    for(let i=i0;i<=i1;i++){
      if((i-a)**2+(j-b)**2<=r*r)cells[used++]=i+j*w
    }
  }
  if(used>first)yards.push({ground:cut?0:baseHeight(x,z),first,last:used,minI:i0,maxI:i1,minJ:j0,maxJ:j1})
}
function rough(x:number,z:number,r:number){
  return germany&&x>=xDE-r||x>=-489-r&&x<=13419+r&&z>=-7131-r&&z<=5494+r||
    z>=20490-r&&(x>=4574-r||benelux&&z>=22600-r)
}
function quantize(y:number){return Math.min(255,Math.round(4*y/(1+.0074*y)))}
function baseHeight(x:number,z:number){
  const height=reliefSample(x,z)
  if(height>=0)return height
  if(germany&&(x>18432||z>61376||z< -8192))return 0
  return quantize(reliefAt(x,z))
}
// Evaluate reliefAt on the regular grid. Separate each sine/cosine into
// column and row factors, so a row needs only a handful of trig calls.
function fillLowCountries(){
  const n=Math.min(w,1+(18432-x0)/32)
  const axis=(f:(x:number)=>number)=>Float64Array.from({length:n},(_,i)=>f(x0+32*i))
  const sine=(a:number)=>axis(x=>Math.sin(x*a)),cosine=(a:number)=>axis(x=>Math.cos(x*a))
  const sx=axis(x=>smooth(5.704,5.88,ll(x,0).lon)),ex=axis(x=>(ll(x,0).lon-5.84)*2.05)
  const ax=axis(x=>smooth(3.94,4.86,ll(x,0).lon)),s0=sine(.0026)
  const s1=sine(.00145),c1=cosine(.00145),s2=sine(.0009),c2=cosine(.0009)
  const s3=sine(.007),c3=cosine(.007),s4=sine(.0092),c4=cosine(.0092)
  const s5=sine(.0059),c5=cosine(.0059),s6=sine(.0036),c6=cosine(.0036)
  const mid0=Math.max(0,Math.ceil((-489-x0)/32)),mid1=Math.min(n-1,Math.floor((13419-x0)/32))
  const south0=Math.max(0,Math.ceil((4574-x0)/32))
  for(let j=0;j<h;j++){
    const z=z0+j*32
    if(z< -7131||z>5494&&z<20490||germany&&z>61376)continue
    const i0=z<=5494?mid0:benelux&&z>=22600?0:south0,i1=z<=5494?mid1:n-1
    const {lat}=ll(0,z),sy=smooth(51.19,50.88,lat),ey=(lat-52.18)*3.4
    const ardennes=benelux&&lat<=51.18,ay=smooth(50.71,50.22,lat),ry=smooth(51.08,50.464,lat)*.28
    const sin=Math.sin,cos=Math.cos,p0=cos(z*.003)
    const q1=sin(z*.00115),p1=cos(z*.00115),q2=sin(z*.0036),p2=cos(z*.0036)
    const q3=sin(z*.006),p3=cos(z*.006),q4=sin(z*.0067),p4=cos(z*.0067)
    const q5=sin(z*.0111),p5=cos(z*.0111),q6=sin(z*.0059),p6=cos(z*.0059)
    for(let i=i0;i<=i1;i++){
      const south=sy*sx[i]
      const east=Math.abs(ey)<1?1-smooth(.48,1,Math.hypot(ey,ex[i])):0
      const relief=22+12*s0[i]*p0+9*(c1[i]*p1-s1[i]*q1)+6*(q2*c2[i]-p2*s2[i])+2.48*(s3[i]*p3+c3[i]*q3)
      const rolling=south*(13+7*(s4[i]*p4+c4[i]*q4)+4.7*(c5[i]*p5+s5[i]*q5))
      let y=(south*1.52+east*.55)*Math.max(2,relief)+rolling
      if(ardennes){
        const ridge=ay*ax[i]*(1.45-.9*south)+ry
        y=(y+ridge*Math.max(5,relief+5*(s6[i]*p6-c6[i]*q6)))*valley(x0+32*i,z)
      }
      field[j*w+i]=quantize(y)
    }
  }
}

// The same DEM cell covers a dozen output columns. Reuse its corner
// values, preserving reliefSample's interpolation order at half-step ties.
function fillGermany(){
  if(!reliefDE)return
  const weight=new Float64Array(w),edge=new Int32Array(cols)
  for(let i=0;i<w;i++){
    const u=(x0+32*i-xDE)/pitch
    weight[i]=u-Math.floor(u)
  }
  for(let i=0;i<cols;i++)edge[i]=clamp(Math.ceil((xDE+i*pitch-x0)/32),0,w)
  for(let j=0;j<h;j++){
    const v=(z0+32*j-zDE)/pitch,r=v|0,t=v-r
    if(v<0||r>=rows-1)continue
    for(let i=0;i<cols-1;i++){
      const k=r*cols+i,a=reliefDE[k],b=reliefDE[k+1],c=reliefDE[k+cols],d=reliefDE[k+cols+1]
      if((a&b&c&d)===255)continue
      const m=Math.min(a,b,c,d),A=a===255?m:a,B=b===255?m:b,C=c===255?m:c,D=d===255?m:d
      for(let p=edge[i];p<edge[i+1];p++){
        const s=weight[p]
        field[j*w+p]=Math.round(mix(mix(A,B,s),mix(C,D,s),t))
      }
    }
  }
}
export function gradeLandscape(){
  fillLowCountries()
  fillGermany()
  for(const a of yards){
    if(benelux&&a.ground>0)for(let n=a.first;n<a.last;n++)if(!field[cells[n]]){
      a.ground=0;break
    }
    for(let n=a.first;n<a.last;n++)field[cells[n]]=a.ground
  }

  // A step costs >=6 and heights are bytes. After the first full pass a
  // lowered yard can only change cells within 43 steps. Merge adjacent
  // 64x64 tiles into intervals, keeping the chamfer scan in row order.
  const nx=Math.ceil(w/64),ny=Math.ceil(h/64)
  const dirty=new Uint8Array(nx*ny).fill(1)
  const start=new Int32Array(ny+1),ranges=new Int32Array(ny*(nx+1))
  let minI=1,maxI=w-2,minJ=1,maxJ=h-2
  function sweep(dir:number){
    const dy=dir*w
    for(let j=dir>0?minJ:maxJ;j>=minJ&&j<=maxJ;j+=dir){
      const row=j*w,t=j>>6
      for(let q=start[t];q<start[t+1];q+=2){
        const left=row+ranges[q],right=row+ranges[q+1]
        const end=dir>0?right+1:left-1
        for(let k=dir>0?left:right;k!==end;k+=dir){
          const v=field[k]
          if(v<=6)continue
          let m=field[k-dir]+6
          const b=field[k-dy]+6,c=field[k-dy-1]+8,d=field[k-dy+1]+8
          if(b<m)m=b;if(c<m)m=c;if(d<m)m=d
          if(m<v)field[k]=m
        }
      }
    }
  }
  let changed=true
  while(changed){
    let p=0
    for(let y=0;y<ny;y++){
      start[y]=p
      for(let x=0;x<nx;x++)if(dirty[y*nx+x]){
        ranges[p++]=Math.max(minI,x*64)
        while(x+1<nx&&dirty[y*nx+x+1])x++
        ranges[p++]=Math.min(maxI,x*64+63)
      }
    }
    start[ny]=p
    sweep(1);sweep(-1)
    dirty.fill(0);changed=false
    minI=w;maxI=0;minJ=h;maxJ=0
    for(const a of yards){
      // Overlapping aprons can overwrite each other's edges. Re-level
      // both, then spread the new minimum across nearby terrain.
      let low=a.ground,high=low
      for(let n=a.first;n<a.last;n++){
        const v=field[cells[n]]
        if(v<low)low=v
        else if(v>high)high=v
      }
      if(low===high)continue
      for(let n=a.first;n<a.last;n++)field[cells[n]]=low
      a.ground=low;changed=true
      minI=Math.min(minI,a.minI-44);maxI=Math.max(maxI,a.maxI+44)
      minJ=Math.min(minJ,a.minJ-44);maxJ=Math.max(maxJ,a.maxJ+44)
      const left=Math.max(0,(a.minI-44)>>6),right=Math.min(nx-1,(a.maxI+44)>>6)
      const top=Math.max(0,(a.minJ-44)>>6),bottom=Math.min(ny-1,(a.maxJ+44)>>6)
      for(let j=top;j<=bottom;j++)dirty.fill(1,j*nx+left,j*nx+right+1)
    }
    // Keep the original sweep boundaries at the cropped table edges.
    minI=Math.max(1,minI);maxI=Math.min(w-2,maxI)
    minJ=Math.max(1,minJ);maxJ=Math.min(h-2,maxJ)
  }
  yards.length=used=0
  cells=new Int32Array(0)
}
export function terrain(x:number,z:number){
  const u=(x-x0)/32,v=(z-z0)/32
  if(u<0||u>=w-1||v<0||v>=h-1)return 0
  const i=Math.floor(u),j=Math.floor(v),k=i+j*w
  return .25*mix(mix(field[k],field[k+1],u-i),mix(field[k+w],field[k+w+1],u-i),v-j)
}

