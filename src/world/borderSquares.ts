import type {Station} from '../core/network.ts'
import {mod} from '../core/math.ts'
import {Batch,type Pt} from './kit.ts'
import {bicycle,type Props} from './props.ts'
import {trolleyBus} from './centres.ts'
import {inscription} from './southHalls.ts'

const steel=0x374e56,aluminium=0x9faeb0,cream=0xf4f0db,pi=Math.PI,sides=[-1,1]
const green=0x389645,vermillion=0xc23234
export const borderInterchange=(s:Station)=>s.code==='XCHBS'||s.code==='XCHBB'||s.code==='XATSG'

// Keep each section on its own wheelbase through the tight bends.
// BVB green low-floor cars and the yellow, red-belted BLT fleet.
function baselCar(j:number,blt:boolean){
  const b=new Batch(),paint=blt?0xf5c630:green,ink=0x1c3237,end=Math.abs(j)===2
  b.box(0,1.569,0,5.069,2.653,2.317,paint)
  b.box(0,1.946,0,5.09,1.179,2.402,ink,.291)
  b.box(0,2.943,0,5.108,.329,2.37,blt?paint:0x93c747)
  b.box(0,3.162,0,4.29,.319,2.071,steel)
  if(j<2)b.box(2.652,1.539,0,.686,2.61,1.913,0x454644)
  if(blt)b.box(0,1.112,0,5.087,.32,2.361,vermillion)
  if(j%2===0)b.box(0,.277,0,2.976,.369,1.539,0x213336)
  for(const k of sides)b.box(k*.962,1.949,0,.097,1.2,2.433,steel)
  if(end){
    const u=j*1.26
    b.box(u,1.973,0,.243,1.712,2.338,ink,.117)
    b.box(u+j*.074,2.519,0,.053,.194,1.698,0xffbb3e,-.87)
    for(const s of sides)b.box(u+j*.04,.914,s*.824,.146,.167,.365,j>0?0xfff9cf:0xcf3826,-1.13)
  }
  const door=end?-j*.653:.121
  b.box(door,1.504,0,1.435,2.313,2.447,0x264246)
  b.box(door,1.492,0,.087,2.313,2.451,aluminium)
  if(!j){
    b.beam([.733,3.267,0],[-1.187,4.367,0],.114,steel)
    b.beam([-1.187,4.367,0],[.55,5.323,0],.096,steel)
    b.box(.535,5.324,0,.178,.078,1.562,steel)
  }
  return b
}
function island(b:Batch,y:number,x:number,z:number,dir:number,name:string,obus:boolean,p?:Props,gl?:Batch){
  const span=obus?23.6:33.74,post=obus?vermillion:0x047454
  b.box(x,y+.233,z,span,.361,3.013,0xc9c3af)
  b.slab(x,y+.423,z-dir*1.164,span-.34,.243,cream)
  b.box(x,y+3.391,z,14.702,.183,2.94,obus?0xbac6cd:steel)
  for(const k of [-1,1]){
    b.box(x+5.613*k,y+1.867,z+.827*dir,.149,2.967,.178,steel)
    if(obus)b.beam([x+5.613*k,y+2.391,z+.827*dir],[x+5.613*k,y+3.281,z-1.33*dir],.134,steel)
  }
  if(!p)return
  gl?.box(x,y+1.947,z+.897*dir,11.284,2.623,.061,0x83afb9)
  b.box(x,y+3.26,z,12.96,.08,.176,0xffe9bc,-.62)
  b.box(x,y+.977,z+.548*dir,6.91,.216,.584,0xa7734a)
  b.box(x,y+3.894,z,8.469,.884,.147,post)
  inscription(p,name,x,y+3.898,z-.083,8.377,.811,obus?'#b4202d':'#00683a','#fff',pi)
  for(let i=0;i<9;i++)p.person(x-8.481+1.914*i,y+.428,z-dir*(.436+.321*Math.cos(i*2.36)),dir*1.51)
}
function canopyWalk(b:Batch,y:number,x:number,z:number,n:number,step:number,p?:Props){
  for(let j=0;j<n;j++){
    const u=x+step*j
    b.box(u,y+.334,z,2.329,.339,2.347,0xaba18f)
    if(p){
      p.tree(u,y+.46,z,6.333+.816*Math.cos(j))
      if(j%2===0)p.lamp(u+step*.419,y+.172,z)
    }else{
      b.cylinder(u,y+2.06,z,.17,3.492,steel,.142,6)
      b.orb(u,y+5.206,z,2.255,2.351,2.314,0x799453,6,4)
    }
  }
}

// Condense the surface services into self-contained circuits within the
// reserved forecourt. The same radius drives the paving, wires and axles.
function circuit(b:Batch,p:Props|undefined,y:number,z:number,a:number,r:number,bus:boolean,inner:boolean,sbb:boolean,gl?:Batch){
  const wire=bus?5.665:5.568,width=bus?4.379:3.366,paint=bus?0x54595b:0x999c94
  const half=2*a+pi*r,stop=bus?21.39:20.451
  for(const d of sides){
    const line=z+d*r
    b.slab(0,y+.17,line,2*a,width,paint)
    for(const k of sides){
      if(!bus)b.box(0,y+.202,line+k*.57,2*a,.066,.104,steel)
      if(bus||k>0)b.box(0,y+wire,line+(bus?k*.452:0),2*a,.048,.057,steel)
      if(bus||k>0)island(b,y,d*k*stop,line+d*(bus?3.714:3.078),d,bus?'Salzburg Hbf':sbb?'Bahnhof SBB':'Badischer Bahnhof',bus,p,gl)
    }
    for(let t=-3;t<=3;t++)b.slab(t*.734,y+.183,line,.396,width-.118,cream)
    for(let j=-3;j<=2;j++){
      const x=(j+.5)*25.921,u=line+d*5.64
      b.cylinder(x,y+2.993,u,.094,5.706,steel,.077,7)
      b.box(x,y+wire+.111,line+d*2.217,.091,.124,7.117,steel)
      b.beam([x,y+4.387,u],[x,y+wire+.111,line+d*1.063],.063,steel)
    }
    const steps=Math.ceil(r*2)
    const q=(i:number,v:number,h:number):Pt=>[d*(a+(r+v)*Math.sin(pi*i/steps)),y+h,z+(r+v)*Math.cos(pi*i/steps)]
    for(let i=0;i<steps;i++){
      const strip=(h:number,offset:number,w:number,col:number)=>{
        const l=offset-w/2,u=offset+w/2
        b.face(q(i,l,h),q(i,u,h),q(i+1,u,h),q(i+1,l,h),col)
      }
      strip(.17,0,width,paint)
      for(const k of sides){
        if(!bus)strip(.23,k*.57,.131,steel)
        const v=bus?k*.452:0
        if(bus||k>0)b.beam(q(i,v,wire),q(i+1,v,wire),.049,steel)
      }
    }
    // A radial bracket at the middle of each turn.
    const end=d*(a+r+4.353)
    b.cylinder(end,y+2.993,z,.107,5.706,steel,.084,7)
    b.box(end-d*2.587,y+wire+.098,z,5.341,.158,.149,steel)
    b.beam([end,y+4.273,z],[end-3.926*d,y+wire+.08,z],.101,steel)
  }
  if(!p)return
  const speed=bus?5.76:inner?4.29:5.172,ramp=3.05,dwell=bus?11.71:8.372
  const leg=half/speed+ramp+dwell
  for(let i=0;i<(bus?4:2);i++){
    const cars=bus?[trolleyBus(true,vermillion).mesh()]:[-2,-1,0,1,2].map(j=>baselCar(j,inner||!sbb&&i===1).mesh())
    p.root.add(...cars)
    const phase=(i%2)*leg+(i>=2?leg*.5:0)+(inner?11.26:1.21)
    const origin=a+(i>=2?-stop:stop)
    p.updates.push(sim=>{
      const clock=mod(sim.sceneTime+phase,2*leg),t=Math.max(0,clock%leg-dwell)
      const remaining=leg-dwell-t
      const travel=t<ramp?.5*speed*t*t/ramp:remaining<ramp?half-.5*speed*remaining*remaining/ramp:(t-ramp*.5)*speed
      const center=origin+(clock>=leg?half:0)+travel
      for(let j=0;j<cars.length;j++){
        const s=mod(center+(bus?0:(j-2)*5.323),2*half),d=s<half?1:-1,u=s%half
        const angle=Math.max(0,u-2*a)/r,x=u<2*a?u-a:a+r*Math.sin(angle)
        cars[j].position.set(d*x,y+(bus?.19:.235),z+d*r*Math.cos(angle))
        cars[j].rotation.y=angle+(d<0?pi:0)
      }
    })
  }
}

// From the façade outwards. The SBB forecourt has no cross traffic,
// Badischer Bahnhof retains a street before the tram platforms, and
// Südtiroler Platz uses paired wires and bus bays rather than tram rails.
export function borderSquare(st:Station,b:Batch,p?:Props,gl?:Batch){
  const y=st.ground,sbb=st.code==='XCHBS',bus=st.code==='XATSG'
  const top=sbb?-33.61:-50.87,base=-93.12,span=bus?188:211
  b.box(0,y-.138,(top+base)/2,span,.568,top-base,0xc9c0ac,0,false)
  if(!sbb)for(let j=-4;j<=4;j++)b.slab(-1.379,y+.185,-44.76+j*.683,5.435,.359,cream)
  for(let i=-10;i<=10;i++)b.slab(i*6.115,y+.152,(top+base)*.5,.089,top-base-.21,0xddd6c4)
  const z=sbb?-66.21:bus?-70.868:-68.881
  circuit(b,p,y,z,bus?69.9:78,bus?12.307:sbb?17.836:10.64,bus,false,sbb,gl)
  if(sbb)circuit(b,p,y,z,78,9.834,false,true,true,gl)
  if(!sbb)for(const k of sides){
    // Two narrow garden islands divide the boarding roads, leaving the
    // pedestrian axis from the station doors to the arcade unobstructed.
    const x=k*43.11
    b.box(x,y+.219,z,66.227,.343,6.842,0x7a9654)
    for(const h of sides)b.box(x,y+.414,z+h*3.327,66.227,.116,.191,cream)
    canopyWalk(b,y,k*16.74,z,6,k*10.171,p)
  }
  // A row of bicycle stands and the tree-lined edge of the squares.
  for(const k of [-1,1]){
    if(bus||sbb)canopyWalk(b,y,k*11.541,base+1.692,sbb?8:9,k*9.156,p)
    if(sbb)canopyWalk(b,y,k*27.782,-38.483,7,k*10.138,p)
    if(!sbb&&!bus){
      const x=k*48.328,z=-87.31
      b.box(x,y+.211,z,54.983,.412,6.946,0x819361)
      for(let i=-9;i<10;i++){
        const a=x+i*1.118
        b.box(a,y+.873,z,.115,1.113,.151,steel)
        if(p&&i%4!==0){
          const j=Math.abs(i)%6
          p.place('campusCycle'+j,()=>bicycle(j,false),a,y+.422,z-1.011,1.352)
        }
      }
    }
  }
  if(!p)return
  for(let i=-11;i<=11;i++)p.person(3.346*i,y+.171,top-1.973+.877*Math.cos(i*1.978),.852*i)
  for(let i=0;i<(sbb?9:3);i++)p.person(.68*Math.sin(i*1.31),y+.176,top-i*1.31,1.381)
}
