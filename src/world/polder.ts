import { Batch,Instances,modelMat,shade,type Pt } from './kit.ts'
import { gabled,house } from './architecture.ts'
import { bicycle, prefab, type Props, boat } from './props.ts'
import { Rng, mod, smooth, TAU } from '../core/math.ts'
import type { Station } from '../core/network.ts'

const cream=0xf2e7c9, white=0xf8faf1,wood=0x895635,iron=0x293f46,green=0x185744
const petal=[0xe83247,0xe66892,0xffb62c,0xffe9bc,0xbf3d87,0xe86136,0xd12544,0xf2a0c2,0xfed755,0x923c70]
const blossom=prefab('tulip-bunch',()=>{
  const r=new Rng(79236),b=new Batch()
  // Four petal cups per bunch. Facets at slightly different heights break up the rows.
  for(const s of [-1,1])for(const j of [-1,1]){
    const x=s*.238+r.range(-.06,.06),z=j*.2+r.range(-.07,.07)
    const h=r.range(.65,.84)
    const tip=(i:number):Pt=>[x+.198*Math.cos(i*TAU/5),h+(i%2)*.077,z+.163*Math.sin(i*TAU/5)]
    const root:Pt=[x,h-.286,z]
    for(let i=0;i<5;i++)b.face(tip(i),tip(i+1),root,null,white,0,.81)
    b.face(tip(0),tip(1),tip(2),tip(3),0xfff8df)
    b.face(tip(0),tip(3),tip(4),null,white)
  }
  return b
})
function tulipFarm(p:Props,b:Batch,plots:[number,number,number,number][]) {
  const bunches=new Instances(blossom)
  const r=p.rng
  let id=0
  for(const [x,z,w,d] of plots){
    b.box(x,.071,z,w,.174,d,0x648147)
    const start=z-d/2
    for(let j=0;j<d-3.2;j+=4.543){
      const color=petal[id++%petal.length]
      for(let k=0;k<4;k++){
        const zz=start+j+.766+k*.989
        b.box(x,.279,zz,w-.587,.238,.893,0x417747)
        b.box(x,.479,zz,w-1.028,.219,.785,shade(color,.894))
        for(let h=0;h<w-1.7;h+=1.06){
          bunches.put(x-w*.5+h+.981,.068,zz+r.range(-.041,.046),0,1.14,r.range(.847,1.082),1.02,shade(color,r.pick([.814,.923,1,1.17,1.25])))
        }
      }
    }
    b.box(x,.098,z+d*.5-.49,w,.236,.883,0x8b885a)
  }
  bunches.add(p.root,modelMat,false)
}
function greenhouse(b:Batch,glass:Batch,x:number,z:number,w:number){
  b.at(x,0,z,0,()=>{
    b.box(0,.117,0,w,.356,9.92,0x597446)
    for(const s of [-1,1]){
      const a:Pt=[-w/2,3.949,0],d:Pt=[w/2,3.949,0]
      const c:Pt=[-w/2,2.767,s*5],e:Pt=[w/2,2.767,s*5]
      glass.at(x,0,z,0,()=>{
        glass.face(a,c,e,d,0x91d8de)
        glass.face(c,e,[w/2,.12,s*5],[-w/2,.12,s*5],0x93bec2)
      })
      for(let j=-w/2;j<=w/2+.03;j+=2.5){
        b.beam([j,3.949,0],[j,2.772,s*5],.105,white)
        b.box(j,1.378,s*5,.137,2.799,.158,white)
      }
      for(const z of [0,5])b.box(0,z?2.763:3.964,s*z,w+.17,.135,.121,white)
    }
    for(let i=0;i<5;i++)b.box(0,.618,-3.922+1.978*i,w-.38,.632,1.387,0x53804e+i*0x030200)
  })
}
function smallZaan(id:number){
  const b=gabled(id,true,false)
  // White mouldings, green boards and a decorative neck gable.
  const body=[0x286b51,0x1a473b,0x447e68,0x264936,0x546e65][id%5]
  for(const sign of [-1,1]){
    b.box(0,3.488,4.962*sign,6.704,4.92,.205,body)
    b.box(0,5.388,5.128*sign,6.884,.166,.105,cream)
    b.box(0,6.117,5.237*sign,6.766,.34,.117,cream)
    b.face([-3.358,6.224,5.354*sign],[3.358,6.224,5.354*sign],[0,8.61,5.354*sign],null,body)
    for(let j=-2;j<=2;j++){
      b.box(j*1.267,3.574,5.248*sign,.116,4.721,.103,white)
      b.panel(j*1.267+.557,3.787,5.121*sign,.883,2.061,white)
      b.panel(j*1.267+.557,3.787,5.139*sign,.719,1.922,navyWindow,.457)
    }
    b.box(0,7.988,sign*5.416,1.682,3.363,.202,body)
    b.box(0,9.654,sign*5.416,1.917,.19,.247,white)
    b.panel(0,7.625,sign*5.545,1.04,1.34,cream)
    b.panel(0,7.625,sign*5.586,.844,1.082,navyWindow,.458)
    for(const k of [-1,1])b.beam([k*3.362,6.281,sign*5.391],[k*.816,8.213,sign*5.391],.146,white)
    b.box(0,1.261,5.335*sign,1.427,2.54,.246,white)
    b.box(0,1.223,5.49*sign,1.237,2.438,.239,green)
  }
  for(const s of [-1,1]){
    b.box(s*3.41,3.13,0,.085,5.448,9.964,body)
    b.box(s*3.46,3.18,0,.054,.14,9.93,cream)
    b.box(s*3.46,5.77,0,.057,.237,9.928,white)
  }
  return b
}
const navyWindow=0x234958

function drawbridge(b:Batch,p:Props,x:number,z:number,gap:number){
  // A Dutch single-leaf bascule. An upstream boat controls both counterweight
  // and deck via one angle, so the mast passes only under a raised span.
  const deck=new Batch(),counter=new Batch()
  for(const s of [-1,1]){
    const u=1.768*s
    b.box(x+u,5.34,z-gap/2-.317,.326,10.763,.387,white)
    b.box(x+u,8.324,z-gap/2-.317,.44,.773,.495,iron)
    b.box(x+u,10.766,z-gap/2-.317,.545,.685,.565,green)
    b.beam([x+u,.5,z-gap/2-5.216],[x+u,7.24,z-gap/2-.367],.221,white)
    deck.box(u,.853,gap*.5,.107,.173,gap,green)
    deck.box(u,.476,gap*.5,.095,.087,gap,white)
    deck.box(u,-.24,gap*.5,.21,.365,gap,iron)
    counter.box(u,0,gap*.221,.274,.359,gap*1.378,white)
    counter.box(u,.01,-gap*.258,.551,.488,3.67,green)
    for(let j=0;j<=12;j++)deck.box(u,.37,j*gap/12,.069,.949,.079,white)
    for(const k of [-1,1])b.beam([x+u,1.416,z+k*gap*.504],[x+u,.276,z+k*(gap*.5+5)],.172,white)
    b.beam([x,1.127,z+s*gap*.5],[x,.14,z+s*(gap*.5+4.512)],.239,wood,3.487)
    b.box(x,.404,z+s*(gap*.5+.428),3.889,1.241,.815,iron)
    b.box(x+u,1.128,z+gap*.5,.352,1.739,.36,white)
    b.box(x+u,2.118,z+gap*.5,.417,.432,.323,green)
  }
  b.box(x,9.736,z-gap/2-.317,4.035,.408,.411,green)
  b.box(x,9.098,z-gap/2-.317,3.547,.219,.284,white)
  deck.box(0,-.093,gap*.5,3.361,.134,gap,wood)
  for(let j=.13;j<gap-.05;j+=.356)deck.box(0,-.021,j,3.365,.1,.34,shade(wood,.788+.23*Math.sin(j*11)**2))
  counter.box(0,0,-gap*.354,4.437,1.05,gap*.167,green)
  counter.box(0,.062,-gap*.445,4.481,.32,.128,0xcc5541)
  const d=deck.mesh(),c=counter.mesh(),boatMesh=boat(2).mesh()
  const mast=new Batch()
  mast.box(1,2.084,0,.091,4.246,.093,0x836044)
  mast.face([1,4.177,0],[-.603,3.807,0],[1,3.527,0],null,0xff7927)
  boatMesh.add(mast.mesh())
  d.position.set(x,1.199,z-gap*.5)
  c.position.set(x,8.354,z-gap*.5)
  const chains=[-1,1].map(sign=>{
    const line=new Batch()
    line.box(0,0,0,.046,7.171,.057,iron)
    const q=line.mesh()
    q.position.x=x+sign*1.77
    return q
  })
  p.root.add(c,d,boatMesh,...chains)
  p.updates.push(sim=>{
    const pos=mod(sim.sceneTime*.635+97,239)-119
    const a=smooth(27,10.8,Math.abs(x-pos))*1.197
    d.rotation.x=c.rotation.x=-a
    for(const ch of chains){
      ch.position.z=z-gap*.5+Math.cos(a)*gap*.897
      ch.position.y=4.768+Math.sin(a)*gap*.897
    }
    boatMesh.position.set(pos,.127,z)
    boatMesh.scale.setScalar(smooth(119,107,Math.abs(pos)))
  })
}

export function bulbCountry(st:Station,b:Batch,glass:Batch,w:Batch,p:Props){
  const zaan=st.code==='ZZS',r=p.rng
  const canal=zaan?-43.639:32.7,width=zaan?24:11.368
  const front=zaan?16.962:17.53
  const length=zaan?183:235
  const mid=zaan?-19:0
  const from=mid-length/2,until=mid+length/2
  b.box(0,.042,0,91,.186,32.015,0xb5ab8c)
  b.slab(mid,.193,front,length,7.36,0x6e7070)
  b.slab(mid,.182,front+5.139,length,2.23,0xb14a3c)
  const back=zaan?[-115,94]:[-110,117.5]
  b.slab((back[0]+back[1])*.5,.142,-22,back[1]-back[0],3.227,0xab6650)
  for(const s of [-1,1])b.slab(mid,.216,front+3.483*s,length,.112,0xf7f4d6)
  for(let j=0;j<length/5.4;j++)b.slab(from+2+j*5.349,.224,front,2.519,.116,0xffffdf)
  p.plaza(from,until,front,.214,5)
  p.cycle(from,until,front+5.101,.226,0,7)
  p.cycle(back[0]+1,back[1]-1,-22.125,.167,0,8)
  // Short local cycle routes end at a paved rack and a footpath to
  // the greenhouses or canal, rather than at a square cut in the grass.
  for(const x of back){
    b.cylinder(x,.067,-22,2.12,.15,0xab6650,2.12,14)
    b.slab(x,.147,-25.7,6.2,5.56,0xb6a982)
    b.box(x,.48,-26.23,5.45,.086,.109,iron)
    for(let j=-2;j<=2;j++){
      b.box(x+j*1.266,.42,-26.23,.11,.61,.107,iron)
      const id=(j+2)%3
      p.place('parked-field-'+id,()=>bicycle(id,false),x+j*1.21,.162,-25.16,1.321)
    }
  }
  for(let j=-8;j<=8;j++){
    const x=j*11.66
    if(x>until)continue
    if(Math.abs(x)>35||j%3===0)p.tree(x,.086,front+7.413,r.range(3.588,6.496),j%3?'park':'pink')
    if(Math.abs(x)>27)p.tree(x-1,.173,-18.721,r.range(5.23,8.6),r.pick(['poplar','park']))
    p.lamp(x+.642,.19,front+3.938)
    p.person(x+1.886,.146,front+6.783,3.835)
  }
  w.slab(0,.114,canal,265,width+.362,white)
  for(const side of [-1,1]){
    const z=canal+(width/2+.046)*side
    b.box(0,.214,z,265,.548,.277,0x745638)
    b.slab(0,.122,z+1.293*side,264,2.167,0xbec483)
    for(let j=-63;j<=63;j++){
      if(j%4===0)b.box(j*2.073,.481,z,.285,.982,.322,0x604c3d)
      if(r.chance(.742)&&Math.abs(j*2.073+21)>4)p.shrub(j*2.073,.113,z+side*.807,r.range(.339,.886))
    }
  }
  if(!zaan){
    drawbridge(b,p,-21,canal,width+1.692)
    tulipFarm(p,b,[
      [-73,61,91,38],[37,61,108,38],[115,61,40,38],
      [-95,-47.41,47,38],[-23.66,-71.442,86,32],[83,-78,104,35],
      [-44,112,185,50],[9,-118,134,41]
    ])
    for(let n=0;n<6;n++){
      const x=-56+n*11.34
      if(n===1)continue
      house(p,r.int(0,15),x,0,-33.6,.02,1.361,true)
      if(n%3===0)p.tree(x+5.663,.066,-31.238,6.576)
    }
    p.windmill(39.625,.123,-35.14,.279,1.723)
    p.windmill(-109.9,.065,-96,.183,1.261)
    for(let i=0;i<3;i++)greenhouse(b,glass,94.63,-31.82-11.221*i,42.5)
    greenhouse(b,glass,-48.74,-47.181,32.5)
    for(let j=0;j<20;j++){
      const x=r.range(-121,132)
      p.tree(x,.033,-142+r.range(-6.4,7),r.range(5.656,10.335),j%3?'park':'poplar')
      if(Math.abs(x)>45)p.tree(x,.081,-89.07,r.range(5.839,9.495),'poplar')
    }
    for(let j=0;j<9;j++){
      p.person(-21.44+.636*(j%3),.184,49.32+j*3.44,r.range(0,TAU))
      b.box(-21,.128,48+j*4.371,6.79,.136,4.343,0xb2a881)
    }
    // Canal towpath to the mill.
    b.box(30.111,.15,-29.654,14.793,.126,3.186,0xd2b581)
    b.box(23.459,.146,-25.766,2.653,.126,8.728,0xd2b581)
    for(let i=0;i<12;i++)p.person(r.range(20,32),.17,r.range(-29.766,-26.188),r.range(0,TAU))
  }else{
    for(const [x,z,h]of [[-88,-68,1.56],[-18,-69,1.844],[46,-66,1.58],[109,-72,1.676]]){
      p.windmill(x,0,z,r.range(-.357,.191),h)
      b.box(x,.427,z+8,17,.71,6.693,0x946f49)
      for(const k of [-1,1])b.box(x+k*7.665,1.052,z+10,.79,2.25,.743,0x795830)
    }
    for(let j=0;j<17;j++){
      const x=-81+j*10.13,f=r.int(0,4)
      p.place('zaan'+f,()=>smallZaan(f),x,.083,-88.103,0,1.377)
      if(j<14)p.place('zaan'+f,()=>smallZaan(f),x,.057,36,Math.PI,1.366)
      if(j%3===0)p.tree(x,.061,-78.431,r.range(5,8.256),'poplar')
    }
    for(let j=0;j<6;j++){
      const id=r.int(0,4),x=j*36-97.034
      p.place('zaan'+id,()=>smallZaan(id),x,.112,-108.312,.087,1.645)
      for(let n=0;n<4;n++)p.tree(x+5+n*5,.173,-109.682,r.range(4.661,10.26),n%2?'poplar':'park')
    }
    b.slab(-13,.146,-27,210,3.847,0xbcb293)
    b.slab(-12,.111,45.65,193,3.853,0xd3b274)
    p.boat(-127,127,canal,.134,0,false,5)
    tulipFarm(p,b,[[13,-118,144,14]])
  }
}

