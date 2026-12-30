import {secondsPerTick} from '../core/weather.ts'
import * as T from 'three'
import type { Link } from '../core/network.ts'
import type { RiverMotion } from './bridges.ts'
import { Batch, type Pt } from './kit.ts'
import { launch } from './props.ts'

// Ringvaart van de Haarlemmermeerpolder. The farmland is drawn independently
// of the track tiles, so reserve the banks even when the aqueduct is unloaded.
export function atRingvaart(x:number,z:number,margin:number){
  const a=x+9533.36,b=z+1383.05
  return Math.abs(-.3272*a+.94496*b)<13+margin&&Math.abs(.94496*a+.3272*b)<137+margin
}

const concrete=0xc8c6af,wood=0x674b35,steel=0x34515b,water=.247
const bend=4.18,reach=105
// One closed circuit. The two launches slow in the turning basins and
// stay on their own half of the canal when passing over the train.
function sail(mesh:T.Mesh,time:number){
  const phase=(time+86400)%360
  const sign=phase<180?1:-1
  const d=phase%180
  let angle=0,x=-bend,z=-reach+2*reach*d/162
  if(d>162){
    angle=(d-162)/18*Math.PI
    x=-bend*Math.cos(angle);z=reach+bend*Math.sin(angle)
  }
  mesh.rotation.y=angle-Math.PI*.5+(sign<0?Math.PI:0)
  mesh.position.set(sign*x,water+.005+.018*Math.sin(time*1.35),sign*z)
}

export function ringvaart(root:T.Group,mat:T.Material,e:Link):RiverMotion{
  const p=e.point(.217*e.length),group=new T.Group()
  group.position.set(p.x,0,p.z);group.rotation.y=-Math.atan2(p.dz,p.dx)
  root.add(group)
  const b=new Batch(),canal=new Batch()
  // A continuous trough and two concrete footways span the A4 and HSL.
  b.box(0,-.225,-10.5,18.95,.75,40.7,0x747a71)
  canal.slab(0,water,0,15.36,136,0xffffff)
  for(const k of [-1,1]){
    const x=k*7.78
    b.box(k*8.66,.268,-10.5,2.12,.622,40.9,concrete)
    b.box(x,.392,-10.5,.36,.638,40.9,0xe3ddc5)
    b.box(k*8.76,.581,-10.5,1.42,.057,40.72,0x9a7762)
    b.box(k*7.59,.373,-10.5,.158,.2,40.88,wood)
    for(let j=-30;j<10;j+=3.25){
      b.box(k*7.49,.31,j,.24,.726,.26,wood)
      b.cylinder(k*7.995,.785,j,.095,.365,steel,.092,6)
      b.box(k*7.995,.945,j,.253,.091,.232,steel)
      if(j<-9.4||j>8.2)b.box(k*9.45,1.12,j,.086,1.09,.086,steel)
    }
    for(const y of [1.15,1.648])b.box(k*9.45,y,-19.93,.08,.075,21.99,steel)
    for(const z of [-30.5,9.56]){
      b.cylinder(k*8.27,1.8,z,.141,2.77,steel,.102,10)
      b.cylinder(k*8.27,3.245,z,.164,.274,0xf5dfab,.179,8,-1.11)
      b.cylinder(k*8.27,3.442,z,.227,.156,steel,.067,8)
      for(let n=0;n<5;n++)b.box(k*7.32,.82+n*.292,z,.311,.302,.336,n%2?0xf9f1dd:0xc03b2b)
    }
    // The longitudinal field drain meets the canal just west of the tracks.
    canal.slab(k*13.1,.123,17.2,12.24,8.27,0xffffff)
    for(const j of [-1,1])b.box(k*13.67,.153,17.2+j*4.19,10.4,.247,.571,0x789a51)
    for(const [a,c] of [[-68,-30.94],[9.83,12.93],[21.46,68]]){
      b.box(k*8.61,.174,(a+c)/2,2.15,.55,c-a+.04,0x789645)
      b.beam([k*7.62,.365,a],[k*7.62,.365,c],.215,wood,.476)
    }
    // Widen the reaches into rounded turning basins at the polder edge.
    const sections=[[68,7.68],[79,8],[91,10.3],[110,11.12],[118,10.62],[125,8.35],[130,4.62],[132,0]]
    for(let i=1;i<sections.length;i++){
      const [a,r]=sections[i-1],[c,t]=sections[i]
      canal.face([-r*k,water,a*k],[-t*k,water,c*k],[t*k,water,c*k],[r*k,water,a*k],0xffffff)
      for(const s of [-1,1]){
        const u:Pt=[s*r,.212,k*a],v:Pt=[s*t,.212,k*c]
        b.beam(u,v,.95,i%2?0x84a154:0x789645,.58)
        for(let j=1;j<8;j++){
          const l=j/8,x=s*(r*(1-l)+t*l),z=k*(a*(1-l)+c*l)
          b.face([x-.2,.33,z-.52],[x+.42*s,.78+.61*Math.sin(j+i)**2,z],[x+.13,.33,z+.36],null,j%2?0x698636:0xa6ac59)
        }
      }
    }
    // Short wooden mooring with a pair of white-capped mooring piles.
    const z=k*52
    b.box(k*6.99,.38,z,2.32,.348,12.4,wood)
    for(let i=-8;i<=8;i++)b.box(k*6.99,.6,z+i*.72,2.47,.123,.654,0xb88558)
    for(const j of [-1,1]){
      b.cylinder(k*5.84,.521,z+j*5.86,.21,1.86,wood,.196,8)
      b.cylinder(k*5.84,1.53,z+j*5.86,.22,.249,0xf2efe2,.215,8)
    }
  }
  b.add(group);canal.add(group,mat,false)
  const tour=launch(2).mesh(),tender=launch(1).mesh()
  tender.scale.setScalar(.714)
  group.add(tour,tender)
  return sim=>{
    // Use the network clock so seeking to a crossing also positions the boats.
    const t=(sim.weather.clock-(11*3600+38*60))/secondsPerTick
    sail(tour,t+81);sail(tender,t-61)
  }
}
