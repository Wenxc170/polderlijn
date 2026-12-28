import {Rng} from '../core/math.ts'
import {Batch, shade} from './kit.ts'
import {gothic} from './architecture.ts'
import type {Props} from './props.ts'

// The same kit is shared by the station streets and the small hamlets along
// the tracks. Each façade is a single instanced mesh, including its lights.
export type Style='guild'|'brabant'|'meuse'|'lux'
const cream=0xf5e6c9, blue=0x203849, stone=0xc0ad91, metal=0x30414a
const walls={
  guild:[0x8b422e,0xdda958,0xa43d27,0xd39a6f,0xccbe97,0x943d29,0xcba370,0x873825,0xd48951,0xa65337,0xbb9f71,0xbb6044],
  brabant:[0x99503a,0xeadbb9,0x91482e,0xc9a265,0xb46d44,0xdcba8a,0xcd7b49,0x98462e,0xc68347,0x993c2f,0xaf593b,0xead9b2],
  meuse:[0xe1be98,0xb76845,0xddb383,0xcda99c,0xe9d6b1,0xa44b34,0xe6d7be,0x984837,0xda9e64,0xbd9c83,0xddbc9d,0xb15c3c],
  lux:[0xecc18d,0xf1e2c0,0xcd886c,0xd89887,0xabc5ad,0xe3b97e,0xd7d4b1,0xd98970,0xe8cd99,0xf2dfba,0xe2b96f,0xd6a473]
}
const slate=[0x40465b,0x454d5a,0x4e4e57,0x363d4d,0x474252]
function mansard(b:Batch,y:number,r:Rng,dormer:boolean,c:number){
  b.extrudeX(-3.386,3.386,[[y,-4.91],[y+3.013,-3.586],[y+3.737,0],[y+3.013,3.586],[y,4.91]],c)
  b.box(0,y+3.743,0,6.755,.161,.337,0x807c75)
  const x=r.pick([-1,1])*2.385
  b.box(x,y+3.426,-1.82,.857,2.367,1.329,0x927062)
  b.box(x,y+4.59,-1.82,1.014,.217,1.462,stone)
  if(!dormer)return
  for(const s of [-1,1]){
    b.box(s*1.663,y+1.237,4.113,1.491,1.903,1.279,stone)
    b.box(s*1.663,y+2.212,4.119,1.703,.231,1.593,c)
    b.panel(s*1.663,y+1.328,4.778,1.132,1.495,blue,r.range(.03,.87))
    b.panel(s*1.663,y+1.322,4.79,.081,1.543,cream)
    b.box(s*1.663,y+.564,4.787,1.571,.142,.296,cream)
    const a=s*1.663
    b.face([a-.839,y+2.291,4.9],[a+.839,y+2.291,4.9],[a,y+2.814,4.9],null,stone)
  }
}
function guild(b:Batch,y:number,c:number,draw:number){
  const gold=draw===2?0xf0c160:0xead4ab
  b.at(0,y,0,Math.PI*.5,()=>{
    b.extrudeX(-4.835,4.446,[[0,-3.252],[4.697,0],[0,3.252]],draw===0?0x55525b:0xae4930)
  })
  for(let k=0;k<6;k++){
    const w=6.692-1.032*k
    b.box(0,y+.489+k*.884,4.642,w,.965,.523,c)
    b.box(0,y+.943+k*.884,4.642,w+.188,.171,.773,gold)
  }
  for(const s of [-1,1]){
    b.box(s*1.085,y+1.235,4.988,1.031,1.722,.211,gold)
    b.panel(s*1.085,y+1.222,5.105,.815,1.466,blue,.42)
    b.panel(s*1.085,y+1.398,5.116,.805,.072,gold)
    if(draw!==0){
      b.cylinder(s*2.9,y+1.28,4.695,.178,.727,cream,.133,6)
      b.orb(s*2.9,y+1.632,4.695,.218,.249,.219,gold,6,4)
    }
  }
  b.ring(0,y+3.581,4.963,.623,.652,gold,14)
  b.ring(0,y+3.581,4.992,.453,.454,blue,14,.59)
  b.orb(0,y+5.786,4.598,.311,.384,.311,gold)
  if(draw===2){
    b.cylinder(0,y+6.814,4.603,.123,1.596,gold,.02,6)
    b.face([0,y+7.462,4.625],[0,y+6.994,4.625],[1.429,y+7.458,4.43],null,gold)
  }
}
export function maison(type:Style,variant:number,village=false,simple=false){
  const b=new Batch(),r=new Rng(type+variant)
  const fancy=type==='guild',wall=walls[type][variant%12]
  const trim=r.pick([0xf4dec0,0xdaceb0,0xf0e4c7,0xecd2ad])
  const shutter=r.pick([0x405f61,0x37564a,0x884136,0x39536c,0x602d2d])
  const flander=fancy||type==='brabant'
  const roof=flander&&(variant%3===0||village)?r.pick([0xaf422c,0xca5e39,0x85412e,0x9d472a]):r.pick(slate)
  const floors=village?2:fancy?3+variant%2:3+variant%3
  const h=floors*3.172+.796
  b.box(0,h*.49-.07,0,6.725,h*1.02+.16,9.41,wall)
  b.box(0,.471,0,6.748,1.147,9.58,0x998a79)
  b.box(0,h-.057,0,6.811,.416,9.871,trim)
  if(fancy&&!simple)guild(b,h,wall,variant%3)
  else if(flander&&variant%3===0||simple||village){
    b.extrudeX(-3.376,3.376,[[h,-5.026],[h+3.865,0],[h,5.026]],roof)
    b.box(-2.411,h+3.216,1.328,.806,2.663,1.11,wall)
  }else mansard(b,h,r,true,roof)
  for(let i=0;i<floors;i++){
    const y=2.018+3.161*i
    const n=variant%3===1?2:3,w=n===2?1.615:1.276
    if(i===0&&!village&&!simple){
      const store=r.pick([0x2a6159,0x993a32,0x1e435c,0x684037,0x525b23,0x915830])
      b.box(0,1.791,4.791,6.633,3.498,.28,store)
      b.panel(0,1.729,4.956,5.872,2.612,blue,r.range(.48,.921))
      for(let j=-2;j<=2;j++)b.panel(j*1.111,1.713,4.976,.096,2.589,store)
      b.box(.625,1.343,4.991,1.107,2.637,.062,store)
      b.panel(.625,1.576,5.038,.947,1.908,blue,.58)
      for(let j=0;j<13;j++){
        const x=(j-6)*.49,c=j%2===0||variant%3===1?store:cream
        b.face([x-.245,3.29,4.918],[x+.245,3.29,4.918],[x+.245,2.762,5.924],[x-.245,2.762,5.924],c)
        b.panel(x,2.664,5.924,.49,.214,c)
      }
      continue
    }
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*(n===2?3.165:2.101)
      const door=i===0&&j===0
      const k=r.next()**2
      if(door)b.panel(x,1.376,4.811,w+.04,2.681,shutter)
      if(simple){
        b.panel(x,y,4.723,w,1.796,blue,k)
        b.panel(x,y-1.008,4.765,w+.124,.182,trim)
      }else if(i===1&&fancy)gothic(b,x,y-.237,4.755,w+.134,1.769,trim,k)
      else{
        b.panel(x,y,4.827,w+.195,2.175,trim)
        b.panel(x,y,4.838,w,1.958,blue,k)
        b.panel(x,y+.326,4.855,w,.082,trim)
        b.panel(x,y-.316,4.857,.082,1.319,trim)
        b.box(x,y-1.098,4.798,w+.394,.185,.432,stone)
        if(n===2&&type==='lux'||village)for(const s of [-1,1])b.panel(x+s*(w*.5+.259),y,4.89,.321,1.975,shutter)
      }
    }
    if(simple)continue
    b.box(0,y-1.343,-4.753,6.663,.124,.154,trim)
    for(const s of [-1,1]){
      b.panel(s*1.452,y,-4.769,1.423,1.841,blue,r.next()**3)
      b.panel(s*1.452,y-.958,-4.823,1.642,.173,cream)
      b.panel(s*1.452,y,-4.817,.081,1.823,cream)
    }
    if(i===1&&!village&&variant%3===1){
      b.box(0,y-1.256,5.013,5.631,.272,1.319,stone)
      for(let j=-9;j<=9;j++)b.panel(j*.285,y-.79,5.612,.08,.925,metal)
      b.box(0,y-.318,5.618,5.357,.102,.091,metal)
      b.box(0,y-.863,5.665,1.669,.357,.413,0xb56245)
      for(let j=-3;j<=3;j++)b.orb(.21*j,y-.671,5.664,.204,.172,.162,j%2?0xe44335:0xf7a62a,5,3)
    }
    if(fancy||i===1)b.box(0,y+1.574,4.731,6.743,.197,.357,trim)
  }
  if(!simple)for(const s of [-1,1]){
    b.box(s*3.301,h*.5,4.818,.103,h,.169,0x635c53)
    for(let i=0;i<floors;i++){
      for(const z of [-2.27,2.27])b.at(s*3.385,1.987+i*3.159,z,-s*Math.PI/2,()=>{
        b.panel(0,0,0,1.324,1.829,blue,r.next()**2)
        b.panel(0,.239,.028,1.346,.124,trim)
        b.panel(0,-.979,.047,1.527,.155,shade(cream,.94))
      })
    }
  }
  return b
}
export function frontage(p:Props,type:Style,x:number,z:number,y:number,count:number,angle=0,step=7.375,village=false){
  const r=p.rng
  let last=-1
  for(let i=0;i<count;i++){
    const u=x+i*step*Math.cos(angle),v=z+i*step*Math.sin(angle)
    let id=r.int(0,11)
    if(id===last)id=(id+7)%12
    last=id
    const scale=village?r.range(1.082,1.282):step/6.861
    p.place('gable'+type+id+(village?'v':''),()=>maison(type,id,village),u,y-.069,v,angle,
      scale,r.range(.928,1.086)*(village?.954:1),r.range(.935,1.029))
  }
}

