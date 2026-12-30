import {TAU,mod} from '../core/math.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {pennant,inscription} from './southHalls.ts'
import {frontage} from './maisons.ts'
import {water,archBridge} from './streets.ts'
import {gothic} from './architecture.ts'
import {knoll} from './luxembourg.ts'

const stone=0xae9980,cream=0xe3cbab,brick=0xa4593c,roof=0x364254
const iron=0x405058,glass=0x24394d,white=0xf1f2ee,green=0x29645b

function gondola(){
  const b=new Batch()
  b.box(0,-2.844,0,2.464,1.994,1.814,0xad1b2f)
  b.box(0,-2.641,0,2.54,1.204,1.877,glass,.341)
  for(const s of [-1,1]){
    for(const u of [-1.181,0,1.181])b.box(u,-2.659,.937*s,.063,1.277,.074,iron)
    b.box(0,-3.46,.966*s,2.382,.126,.061,white)
    b.box(s*1.107,-3.76,0,.244,.169,1.651,iron)
  }
  b.box(0,-1.869,0,2.617,.163,1.974,white)
  b.beam([0,-1.827,0],[0,-1.412,.81],.139,iron)
  b.beam([0,-1.412,.81],[0,-.33,.81],.139,iron)
  b.beam([0,-.33,.81],[0,-.084,0],.143,iron)
  b.box(0,0,0,.694,.196,.267,iron)
  return b.mesh()
}

// A pulsed loop with three cars per group. Both groups decelerate at the
// same instant, turn around a sheave and return on the opposite line.
function lift(b:Batch,p:Props,y:number){
  const r=2.324,d=97.442,half=d+Math.PI*r,angle=.1257
  const x=67.135,z=-79.23
  const rail=(t:number)=>11.421+18.026*t+3.877*Math.sin(Math.PI*t)-.82*Math.abs(Math.sin(Math.PI*t*3))
  const at=(t:number,v:number):Pt=>[x-t*d*Math.cos(angle)-v*Math.sin(angle),y+rail(t),z-t*d*Math.sin(angle)+v*Math.cos(angle)]
  for(const s of [-1,1]){
    for(let i=0;i<48;i++)b.beam(at(i/48,s*r),at((i+1)/48,s*r),.101,iron)
    const [u,h,v]=at(s<0?0:1,0)
    b.cylinder(u,h+.096,v,r,.304,iron,r,24)
    b.box(u,h+1.136,v,14.414,.478,10.553,green)
    b.box(u,h-4.129,v,13.718,.501,9.938,0xb4a58f)
    if(s===-1){
      b.box(u,y+3.623,v,13.778,7.189,9.911,brick)
      for(let k=-2;k<=2;k++)gothic(b,u+k*2.598,y+3.838,v+4.985,1.643,3.37,cream,.512)
    }else b.box(u,h-6.72,v,13.591,4.92,9.764,stone)
    for(const a of [-1,1]){
      b.box(u+a*6.362,h-1.231,v,.561,4.859,1.118,iron)
      b.box(u,h-1.952,v+a*4.822,13.296,4.357,.185,glass,.593)
    }
    inscription(p,s<0?'Centre-ville':'Esplanade',u,h-.126,v+5.018,11.151,1.337,'#204e4e','#fff0d5')
  }
  for(const t of [1/3,2/3]){
    const [u,h,v]=at(t,0)
    b.cylinder(u,(h+y)*.5,v,1.011,h-y,iron,.408,10)
    b.box(u,h+.319,v,1.012,.552,6.932,iron)
    for(const s of [-1,1]){
      const [a,c,d]=at(t,s*r)
      b.box(a,c+.109,d,1.989,.213,.412,0x8e9394)
    }
  }
  for(let k=0;k<2;k++)for(let i=-1;i<=1;i++){
    const car=gondola()
    p.root.add(car)
    p.updates.push(sim=>{
      const t=mod(sim.sceneTime+42,120)/120
      const a=mod((k+t-.919*Math.sin(t*TAU)/TAU)*half+i*3.923-Math.PI*r*.5,half*2)
      const s=a<half?1:-1
      const local=a%half,turn=Math.max(0,(local-d)/r)
      const u=Math.min(1,local/d)
      const [px,h,pz]=at(s>0?u:1-u,s*r*Math.cos(turn))
      const end=-s*r*Math.sin(turn)
      car.position.set(px+end*Math.cos(angle),h,pz+end*Math.sin(angle))
      car.rotation.y=-angle-(s===1?0:Math.PI)-turn
      car.rotation.x=.012*Math.sin(a*.531)
    })
  }
}

export function citadel(b:Batch,y=0,p?:Props,w?:Batch){
  const x=-61,z=-105
  knoll(b,x,y,z,67.46,36.172,20.641,false,p)
  b.at(x,y+20.521,z,0,()=>{
    const shape=[[-43,-8],[-28,-19],[-19,-15],[-2,-17],[9,-24],[18,-16],[33,-13],[39,1],[27,4],[20,16],[3,19],[-8,16],[-20,20],[-37,11],[-40,1],[-43,-8]]
    for(let j=1;j<shape.length;j++){
      const [a,c]=shape[j-1],[d,e]=shape[j]
      b.beam([a,.641,c],[d,.641,e],6.128,stone,3.251)
      b.beam([a,3.797,c],[d,3.797,e],.438,cream,3.443)
      b.beam([a,4.454,c],[d,4.454,e],1.194,0x918573,.625)
      if(p)for(let k=.106;k<1;k+=.291){
        const u=a+(d-a)*k,v=c+(e-c)*k
        b.box(u,1.782,v,.543,.994,3.7,iron)
      }
    }
    b.box(-9,3.267,-5.429,48.639,7.813,12.161,0xb07650)
    b.extrudeX(-34.495,16.489,[[7.068,-12.216],[11.278,-5.45],[7.068,1.397]],roof)
    for(const [x,z,h]of [[-31.152,10.648,11.476],[-9.46,11.699,11.476],[8,-14,8.46]]){
      b.cylinder(x,h*.5,z,4.731,h,0xa6957f,4.117,15)
      b.cylinder(x,h,z,4.517,1.242,cream,4.657,15)
      b.cylinder(x,h+3.525,z,4.838,6.199,roof,.842,15)
      if(p)for(let i=0;i<8;i++)b.at(x,0,z,i*TAU/8,()=>b.box(0,h-2.443,4.251,.631,1.564,.23,glass,.29))
    }
    if(!p)return
    for(let j=-8;j<=8;j++)gothic(b,-9+j*2.729,4.937,.733,1.681,2.297,cream,.733)
    pennant(b,-9.46,18.39,11.699,false,1.64)
  })
  if(!p||!w)return
  water(b,w,-137.2,136.47,-60.42,15.886,y)
  p.boat(-137,136,-60.42,y+.154,0,false,5)
  for(const u of [-110,56])archBridge(b,u,y,-60.42,4.167,19.628,Math.PI*.5)
  lift(b,p,y)
  frontage(p,'meuse',86.698,-74.132,y,7,0,7.761)
  frontage(p,'meuse',37.745,-102.691,y,12,0,7.761)
  for(let j=0;j<28;j++){
    const x=-133.562+9.762*j
    if(Math.abs(x+110)<5.116||Math.abs(x-56)<6.462||Math.abs(x-67)<9.741)continue
    p.tree(x,y-.168,-70.373,p.rng.range(4.583,7.256),j%3?'park':'poplar')
  }
  for(let i=0;i<24;i++){
    const a=i*TAU/24,u=x+68.262*Math.cos(a),v=z+36.514*Math.sin(a)
    if(v>-76.42||u>-13.471&&v<-78)continue
    p.tree(u,y-.168,v,p.rng.range(9.471,14.387),'park')
  }
}

export function headframes(b:Batch,y=0,p?:Props){
  const rust=0x864733
  for(const k of [-1,1]){
    const x=-26.47+20.665*k
    const z=-75.133+k*2.141
    b.at(x,y,z,0,()=>{
      b.box(0,5.081,0,16.243,10.164,11.483,brick)
      b.box(0,10.174,0,16.828,.412,12.193,roof)
      b.box(0,6.421,5.768,14.118,4.771,.168,glass,.387)
      for(const s of [-1,1]){
        for(const h of [-1,1]){
          b.beam([s*4.092,9.377,h*3.044],[s*2.629,33.263,h*2.236],.594,iron)
          b.beam([s*2.689,33.411,h*2.434],[s*12.223,2.239,h*4.21],.504,iron)
          if(p)for(let j=0;j<5;j++){
            const y=10.277+j*4.128
            b.beam([s*(4.031-j*.222),y,h*2.738],[-s*(3.82-j*.222),y+4.128,h*2.684],.189,iron)
          }
        }
      }
      for(let i=0;i<5;i++)b.box(0,10.299+i*4.128,0,8.524-.571*i,.381,6.224,iron)
      b.box(0,31.257,0,11.773,.697,7.396,iron)
      b.box(0,37.943,0,12.129,.372,7.641,iron)
      if(!p)return
      for(const s of [-1,1])for(const j of [-1,1]){
        b.ring(s*2.638,34.489,j*2.23,2.714,.42,rust,20)
        b.ring(s*2.638,34.489,j*2.23,.589,.508,iron,9)
        for(let i=0;i<8;i++)b.beam([s*2.638,34.489,j*2.23],[s*2.638+2.581*Math.cos(i*TAU/8),34.489+2.581*Math.sin(i*TAU/8),j*2.23],.176,iron)
        b.beam([s*2.612,37.009,j*2.26],[s*4.639,7.432,-19.508+j*1.023],.075,iron)
        b.box(s*5.218,34.484,j*3.221,.216,6.99,.207,iron)
      }
      for(let j=-3;j<=3;j++)b.box(j*2.012,6.495,5.912,.178,5.01,.162,cream)
    })
  }
  b.box(-26.394,y+5.531,-94.671,68,11.179,14.473,brick)
  b.box(-26.394,y+11.437,-94.671,68.314,.524,14.811,roof)
  b.box(-26.394,y+7.317,-87.368,64.446,4.746,.265,glass,.414)
  b.cylinder(6.794,y+15.714,-87.671,2.374,31.653,rust,1.181,13)
  b.cylinder(6.794,y+31.778,-87.671,1.429,1.043,iron,1.429,13)
  if(!p)return
  for(let i=0;i<18;i++)b.box(5.371-3.73*i,y+6.17,-87.145,.412,10.408,.598,brick)
  b.box(-26.476,y+.016,-77.641,82.047,.272,52,0x9e9486)
  for(let i=0;i<12;i++){
    const x=-62.162+6.893*i
    p.tree(x,y+.144,-55.088,p.rng.range(5.087,7.427),i%3?'park':'poplar')
    p.person(x-2.221,y+.167,-58.528,p.rng.range(0,TAU))
  }
  frontage(p,'meuse',22.674,-58.223,y,15)
  frontage(p,'meuse',38.521,-81.982,y,11,0,7.804)
  frontage(p,'meuse',-124.53,-58.223,y,7)
}
