import * as T from 'three'
import { Batch,labelTexture,placard,shade,type Pt } from './kit.ts'
import { landings } from './geography.ts'
import { type Props,person } from './props.ts'
import { house } from './architecture.ts'
import type { Station } from '../core/network.ts'
import { Rng,TAU,smooth,mod } from '../core/math.ts'

const white=0xf7f2e3,lintel=0xe4e7e2,red=0xd4412c,blue=0x2367a1,navy=0x294259,wood=0xb48959,steel=0x4b565a
const path=0xcdbda0,yellow=0xf7b632

export function sailboat(k:number){
  const b=new Batch(),color=[0xd95038,0x277dad,0xffb435,0x195775][k%4]
  b.box(-.65,.375,0,7.671,1.136,2.857,white)
  b.box(-.65,.451,0,7.724,.261,2.903,navy)
  for(const s of [-1,1]){
    const z=s*1.456
    b.face([3.143,.938,z],[5.78,1.063,0],[5.431,-.28,0],[3.143,-.118,z],white)
    b.face([3.143,.451,z],[5.78,.591,0],[5.631,.342,0],[3.143,.247,z],navy)
    b.face([-4.633,1.092,z],[-6.953,.008,z*1.294],[-9.61,.006,z*1.54],[-4.73,.009,z],0xc2e5e4)
    b.beam([.14,11.284,0],[-3.87,.946,z*.91],.036,steel)
  }
  b.face([3.143,.938,1.456],[5.78,1.063,0],[3.143,.938,-1.456],null,wood)
  b.slab(-.621,.959,0,7.203,2.42,wood)
  b.box(-1.97,1.194,0,2.546,.758,1.64,white)
  b.box(-1.97,1.305,0,2.591,.325,1.717,navy,.328)
  b.cylinder(.14,6.294,0,.083,10.938,steel,.05,6)
  b.beam([0,2.161,0],[-4.635,2.161,0],.111,steel)
  const a:Pt=[.061,11.41,0],l:Pt=[-.072,2.327,0],h:Pt=[-4.392,2.342,0]
  b.face(a,l,h,null,white)
  b.face([.341,10.497,.0],[.57,2.211,0],[4.186,1.583,0],null,color)
  for(let i=0;i<2;i++){
    const y=3.744+i*1.177,d=(11.44-y)*.495
    b.face([-.038,y,.046],[-d,y,.046],[.39-d,y+.716,.046],[-.032,y+.718,.046],color)
    b.face([-.038,y,-.046],[-d,y,-.046],[.39-d,y+.716,-.046],[-.032,y+.718,-.046],color)
  }
  b.face([.14,11.836,.016],[-1.695,11.34,.017],[.14,11.044,.016],null,red)
  return b
}

export function gulls(p:Props,a:number,z:number,bearing:number){
  for(let i=0;i<6;i++){
    const m=new T.Group()
    const body=new Batch()
    body.orb(0,0,0,.619,.139,.151,white,7,4)
    body.orb(.475,.126,0,.206,.201,.194,white,7,4)
    body.box(.701,.138,0,.286,.078,.116,yellow)
    body.face([-.433,0,0],[-.828,.096,.263],[-.784,.083,-.302],null,white)
    m.add(body.mesh())
    const wing=(s:number)=>{
      const b=new Batch()
      b.face([.24,0,0],[.537,.322,s*.844],[.027,.329,s*.931],[-.462,0,0],0xf1f3ec)
      b.face([.537,.322,s*.844],[-.264,-.013,s*1.544],[-.404,-.118,s*1.547],[.027,.329,s*.931],0xe3e5df)
      b.face([-.264,-.013,s*1.544],[-.732,-.31,s*1.914],[-.404,-.118,s*1.547],null,0x344550)
      const w=b.mesh()
      m.add(w)
      return w
    }
    const w0=wing(-1),w1=wing(1)
    p.root.add(m)
    p.updates.push(sim=>{
      const t=sim.sceneTime/3,ph=i*1.79+t*(.115+.018*i),x=a+Math.cos(ph)*(30+6*i),d=z+Math.sin(ph)*(30+6*i)
      const roll=.43*Math.sin(t*5.71+i*2)*smooth(-.5,.4,Math.sin(t*1.225+1.27*i))
      m.position.set(Math.cos(bearing)*x-Math.sin(bearing)*d,13.41+i*2.18+Math.cos(ph*4)*1.43,Math.sin(bearing)*x+Math.cos(bearing)*d)
      m.rotation.order='YXZ'
      m.rotation.y=-bearing-ph-Math.PI/2
      m.rotation.x=.203*Math.sin(ph*2.2)+.26
      w0.rotation.x=roll
      w1.rotation.x=-roll
    })
  }
}
function seaway(p:Props,bearing:number,dist:number){
  const angle=bearing+Math.PI*.5
  for(let i=0;i<5;i++){
    const n=i%4
    const across=-dist-[87,108,179,148,69][i]
    const start=-142-(i%3)*8
    p.animate('zeil'+n,()=>sailboat(n),start,-start,across,-.396,angle,i%2===0?2.137:-1.72,i*67+33,.417)
  }
  gulls(p,dist,17,bearing)
}
export function umbrella(k:number){
  const b=new Batch(),color=[0xe6543f,0x187cbc,0xe6ae29,0x2d9684][k]
  b.cylinder(0,1.071,0,.048,2.347,wood,.04,6)
  for(let j=0;j<12;j++){
    const bottom=(i:number):Pt=>[1.484*Math.cos(i*TAU/12),1.977,1.484*Math.sin(i*TAU/12)]
    const top:Pt=[0,2.603,0]
    b.face(bottom(j),bottom(j+1),top,null,j%2?color:white)
    b.beam(bottom(j),top,.027,white)
  }
  b.slab(.919,.012,.185,1.162,2.011,color)
  b.slab(.953,.019,-.416,1.134,.225,white)
  return b
}
export function hut(k:number){
  const color=[0x3383af,0xd75b4d,0xeea344,0x84b6b7,0x267e84][k%5]
  const b=new Batch()
  b.box(0,1.54,0,3.404,3.1,3.701,white)
  for(let j=0;j<8;j++){
    for(const s of [-1,1]){
      b.box(-1.494+j*.425,1.54,s*1.868,.406,3.112,.088,color)
      b.box(1.708*s,1.54,-1.61+j*.46,.083,3.113,.414,color)
    }
  }
  for(const s of [-1,1]){
    b.face([s*1.748,3.084,-1.826],[s*1.748,3.084,1.826],[s*1.748,4.186,0],null,color)
    b.beam([0,4.199,0],[0,3.008,s*2.028],.182,white,3.925)
    b.box(1.771,1.27,.744*s,.124,2.485,.105,white)
    for(const t of [-1,1])b.box(s*1.755,1.54,t*1.87,.165,3.1,.157,white)
  }
  b.box(1.779,1.312,0,.138,2.517,1.435,0xf1eedf)
  b.box(1.88,1.308,0,.15,2.216,1.182,shade(color,.79))
  b.ring(0,2.103,1.943,.396,.397,blue,10,.316)
  b.ring(0,2.103,1.963,.417,.101,white,10)
  b.box(2.381,.15,0,1.274,.303,3.437,wood)
  return b
}
export function marram(){
  const b=new Batch(),r=new Rng(86)
  for(let j=0;j<12;j++){
    const u=r.range(-.46,.46),v=r.range(-.47,.47)
    const c=r.pick([0x9fa450,0x8a9946,0xa2ac63,0xbfa85b,0xebc975])
    b.face([u,0,v],[u+.122,0,v+.04],[u-.236,r.range(.461,1.054),v+r.range(-.406,.41)],null,c)
  }
  return b
}
function promenade(b:Batch,p:Props,bearing:number,x:number,length:number,busy:boolean){
  const angle=bearing+Math.PI/2
  b.at(0,0,0,bearing,()=>{
    b.box(x,.093,0,14.863,.269,length,0xbdb7a8)
    b.slab(x,.241,0,6.859,length,0x5b6466)
    b.slab(x+5.167,.257,0,2.151,length,0xbe654d)
    for(let j=0;j<length/4;j++)b.slab(x,.266,-length/2+4*j,.133,2.275,white)
    for(const s of [-1,1])b.slab(x+3.276*s,.261,0,.138,length,lintel)
    for(let j=-length*.46;j<length*.47;j+=11.72){
      const [u,y,v]=b.transform(x+6.659,.219,j)
      p.lamp(u,y,v)
      const [a,h,c]=b.transform(x-5.891,.21,j-2.05)
      if(Math.abs(j)>17)p.tree(a,h,c,p.rng.range(4.357,7.114),j%3>2?'pink':'park')
      else p.person(a,h,c)
    }
  })
  p.traffic(-length*.498,length*.498,-x,.268,angle,busy?10:5)
  p.cycle(-length*.499,length*.499,-x-5.146,.273,angle,busy?14:8)
  for(let j=0;j<(busy?22:12);j++){
    const id=p.rng.int(0,7)
    p.animate('person'+id,()=>person(id),-length*.436,length*.436,-x+4.372+j%2*.96,.235,angle,j%2?.98:-1.028,j*13,.034,true)
  }
}

// The beach surface rolls continuously from the promenade through the marram
// down to the wet sand. It slopes through the real sea plane at the edge.
function beach(b:Batch,p:Props,a:number){
  const r=p.rng
  b.box(0,.032,0,106,.291,30,0xc7b79d)
  b.box(-35,.087,-12,32,.179,12,0xc5b5a0)
  promenade(b,p,a,56.41,327,true)
  const height=(x:number,z:number)=>{
    const bridge=1-smooth(1.5,8,Math.abs(z+31))
    const dune=smooth(62,74,x)*(1-smooth(75,88,x))*(1-.934*bridge)
    const shape=2.84+1.23*Math.sin((x+14)*.517+z*.154)+1.15*Math.cos(.314*x-.157*z)
    return .108+shape*dune+.052*Math.sin(x*1.569+z*.73)-smooth(108,123,x)*1.638
  }
  b.at(0,0,0,a,()=>{
    for(let x=61;x<126;x+=2.51)for(let z=-186;z<186;z+=3.73){
      const q=(u:number,v:number):Pt=>[u,height(u,v),v]
      const a=q(x,z),c=q(x+2.51,z),d=q(x+2.51,z+3.73),e=q(x,z+3.73)
      const base=x>109?0xc3a76f:x>83?0xf4d79e:a[1]>.947?0xd4bb72:0xe4cc91
      const col=shade(base,r.range(.938,1.054))
      b.face(a,e,d,null,col);b.face(d,c,a,null,col)
      if(a[1]>.75&&r.chance(.65)){
        const h=r.range(.959,1.917)
        p.place('marram',marram,...b.transform(a[0],a[1]-.103,a[2]),r.range(0,TAU),h)
        if(r.chance(.13))p.shrub(...b.transform(a[0],a[1]-.231,a[2]),h)
      }
    }
    for(let j=0;j<64;j++)b.box(63.44+j*.767,.486,-31.054,.742,.621,3.257,j%3?0xc6985d:0xb58c5a)
    for(let i=0;i<2;i++){
      const z=-31.054+(i?1:-1)*1.668
      for(let j=0;j<14;j++)b.box(63.33+j*3.664,.969,z,.141,1.662,.183,0x775031)
      b.box(87.144,1.691,z,47.977,.121,.12,white)
    }
    for(let j=-18;j<=20;j++){
      const z=j*5.112
      if(Math.abs(z+31)<5.32||j%7===0)continue
      const id=r.int(0,4)
      p.place('hut'+id,()=>hut(id),...b.transform(87.248,.128,z),a,.913)
      if(j%3===0)p.person(...b.transform(91.44,.123,z+1.61),a)
    }
    for(let i=0;i<69;i++){
      const x=r.range(94.089,108.3),z=r.range(-136,136)
      if(Math.abs(z+31)<4.7)continue
      const id=r.int(0,3)
      p.place('umbrella'+id,()=>umbrella(id),...b.transform(x,.175,z),r.next()*TAU,r.range(.75,1.28))
      if(i%2===0)p.person(...b.transform(x-.855,.127,z-1.386),a+1.339)
    }
    for(let i=0;i<2;i++){
      const z=i?82:-98
      b.box(127.84,.924,z,92,1.572,5.489,0x9b7954)
      for(let j=0;j<33;j++)for(const k of [-1,1]){
        b.box(82.83+j*2.791,.782,z+k*2.788,.442,3.855,.427,0x634f3e)
        b.box(82.83+j*2.791,2.651,z+k*2.788,.482,.148,.491,white)
      }
      for(const k of [-1,1])b.box(127.95,2.79,z+2.788*k,91.61,.137,.131,0x786146)
      for(let j=0;j<11;j++)p.person(...b.transform(89.07+j*7.57,1.711,z+r.range(-2.1,2.1)),a)
      b.box(170.9,3.239,z,4.05,3.18,4.183,i?blue:red)
      b.box(170.9,4.949,z,5.913,.283,5.513,white)
      b.box(170.9,3.731,z,4.161,1.117,4.239,0x234759,.48)
    }
    for(let j=-14;j<=13;j++){
      const z=j*9.375
      if(z>-58&&z<22)continue
      house(p,r.int(0,15),...b.transform(41.473,0,z),a-Math.PI/2,1.27)
      if(Math.abs(z)>69)house(p,r.int(0,15),...b.transform(23.693,0,z),a-Math.PI/2,1.167,true)
    }
  })
  for(let j=-2;j<9;j++){
    const x=j*10.457,z=35.29
    house(p,r.int(0,16),x,.026,z,Math.PI,1.42)
    if(j>=2)house(p,r.int(0,15),x,.046,-34.65,-.056,1.378)
    p.tree(x+1.37,.14,20.246,r.range(5.496,8.898))
  }
  b.box(26,.036,24.41,137,.193,7.24,0x797772)
  for(let j=-6;j<=12;j++)b.slab(7.055*j,.168,24.41,4.27,.179,white)
  p.plaza(-42.5,94.5,24.41,.165,4)
  p.cycle(-46,91,17.246,.157,0,5)
  // A brick water tower with observation gallery, just inland.
  b.at(4,0,-46.41,0,()=>{
    b.cylinder(0,9.338,0,4.328,18.787,0x96533b,3.911,12)
    b.cylinder(0,19.358,0,4.174,1.521,0x9f9785,5.54,12)
    b.cylinder(0,23.477,0,5.537,6.783,0xb26443,5.551,12)
    b.cylinder(0,25.962,0,5.654,1.45,0x334955,5.654,12,.366)
    b.cylinder(0,26.942,0,5.886,.527,0xe6dbc1,5.887,12)
    b.cylinder(0,28.433,0,5.89,2.475,0x46555b,.491,12)
    for(let i=0;i<12;i++)b.at(0,0,0,i*TAU/12,()=>{
      b.box(0,13.252,4.013,.683,5.343,.293,0xe8d7b1)
      b.box(0,13.252,4.155,.462,4.997,.159,0x303e47,.341)
      b.box(0,23.596,5.433,.277,6.882,.293,lintel)
    })
    b.cylinder(0,31.839,0,.097,5.51,white,.087,6)
    b.panel(1.894,34.209,0,3.754,.75,red)
    b.panel(1.894,33.459,0,3.754,.75,white)
    b.panel(1.894,32.709,0,3.754,.75,blue)
  })
}

export function beacon(b:Batch,p:Props,x:number,y:number,z:number,scale=1){
  const tower=new Batch()
  const paint=0xc73d2d
  tower.cylinder(0,.846,0,4.307,1.692,0x9b9582,4.304,16)
  for(let i=0;i<5;i++){
    const r=3.838-i*.302
    tower.cylinder(0,3.756+i*4.148,0,r,4.16,i%2?white:paint,r-.302,16)
    for(const j of [-1,1])tower.at(0,0,0,i*.346+j*Math.PI/2,()=>{
      tower.box(0,3.79+i*4.148,r-.139,.833,1.673,.167,white)
      tower.box(0,3.79+i*4.148,r-.087,.567,1.394,.153,navy,.445)
      tower.box(0,3.85+i*4.148,r+.031,.686,.076,.063,white)
    })
  }
  tower.cylinder(0,22.742,0,2.427,.884,steel,3.341,16)
  tower.cylinder(0,23.33,0,3.536,.379,white,3.536,16)
  tower.cylinder(0,24.133,0,2.035,1.358,paint,2.021,12)
  tower.cylinder(0,25.984,0,1.788,2.363,0xffefca,1.777,12,-2.038)
  tower.cylinder(0,27.216,0,2.221,.279,steel,2.221,12)
  tower.cylinder(0,28.126,0,2.257,1.594,paint,.162,12)
  tower.cylinder(0,29.481,0,.125,1.453,steel,.047,6)
  for(let j=0;j<16;j++)tower.at(0,0,0,j*TAU/16,()=>{
    tower.box(0,24.063,3.281,.086,1.389,.101,steel)
    tower.box(0,24.691,3.268,1.403,.115,.082,steel)
    tower.box(0,25.979,1.742,.124,2.659,.146,steel)
  })
  tower.box(0,2.959,3.719,1.812,2.647,.497,white)
  tower.box(0,2.916,3.917,1.489,2.52,.299,0x1d3448)
  p.place('light-house',()=>tower,x,y,z,0,scale)
  // A narrow moving shaft with soft falloff along its length.
  const g=new T.ConeGeometry(8.319,112,16,1,true)
  g.translate(0,-56,0);g.rotateZ(Math.PI/2)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{power:{value:0}},
    vertexShader:`varying vec2 uv1;void main(){uv1=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float power; varying vec2 uv1;void main(){gl_FragColor=vec4(1.,.8,.38,power*pow(max(0.,uv1.y),1.7));}`})
  const beam=new T.Mesh(g,mat)
  beam.position.set(x,y+26*scale,z)
  beam.scale.setScalar(scale)
  p.root.add(beam)
  p.updates.push(sim=>{
    mat.uniforms.power.value=(1-sim.weather.day)*.189+sim.weather.fog*.189
    beam.visible=mat.uniforms.power.value>.006
    beam.rotation.y=sim.sceneTime*.216
  })
}
function ferry(hull:number){
  const b=new Batch()
  for(const side of [-1,1]){
    const z=3.62*side
    b.box(0,.172,z,25.654,1.769,2.346,hull)
    b.box(0,.641,z,25.737,.408,2.408,white)
    for(const s of [-1,1]){
      const e=s*12.792
      b.face([e,1.11,z-1.213],[e,1.11,z+1.213],[e+s*2.697,1.468,z],null,white)
      for(const k of [-1,1])b.face([e,1.11,z+1.197*k],[e+s*2.692,1.468,z],[e+s*2.158,-.187,z],[e,-.699,z+1.173*k],hull)
    }
  }
  b.box(0,1.327,0,26.684,.58,9.88,white)
  b.box(1.325,2.876,0,20.814,2.523,8.778,white)
  b.box(1.445,3.227,0,21.087,1.328,8.887,0x123d55,.243)
  b.box(1.547,2.136,0,21.102,.636,8.906,hull)
  b.box(1.34,4.239,0,22.196,.354,9.6,white)
  b.box(5.81,5.354,0,7.467,1.857,6.36,0x28556d,.31)
  b.box(5.81,6.375,0,8.671,.259,7.833,white)
  b.cylinder(3.774,7.856,0,.105,3.14,steel,.095,7)
  b.box(3.788,8.783,0,1.878,.184,.211,white)
  b.orb(3.853,9.461,0,.187,.146,.154,0xff4025,6,4,-1.25)
  for(const s of [-1,1]){
    b.box(-5.473,5.132,2.048*s,1.896,1.92,1.653,hull)
    b.box(-5.473,6.216,2.048*s,1.944,.28,1.679,steel)
    for(let i=-4;i<=5;i++)b.box(i*2.042+.813,3.17,4.469*s,.214,1.491,.084,white)
    for(let i=0;i<3;i++)b.ring(-11.576+i*.157,2.387,4.576*s,.491,.117,0xef5f23,10)
    b.box(-10.85,2.447,s*4.691,4.688,.094,.1,white)
    for(let j=0;j<6;j++)b.box(-12.682+j*.757,2.018,4.68*s,.092,.936,.089,white)
    for(const x of [10.791,8.101,6.196,3.702])b.box(x,1.71,4.973*s,.445,1.104,.363,navy)
    b.box(13.411,1.476,s*3.428,.194,.325,.638,0xffde82,-1.698)
  }
  return b
}
function jetty(b:Batch,p:Props,st:Station,a:number,dist:number){
  const tall=st.lanes.length===4,base=dist-20.83
  const r=p.rng, busy=st.code==='VS'||st.code==='HDR'
  b.box(0,.042,0,107,.197,tall?45:33,0xc3bba7)
  promenade(b,p,a,base,st.code==='STV'?130:224,busy)
  b.at(0,0,0,a,()=>{
    const len=st.code==='STV'?137:252
    b.box(dist-6.692,.032,0,20.249,.493,len,0x959787)
    b.box(dist+2.872,-.33,0,1.452,1.563,len,0x846d5f)
    b.box(dist+2.792,.446,0,1.985,.285,len+.121,0xe1d5af)
    for(let j=-len/2+3;j<len/2;j+=5.8){
      if(Math.abs(j)>8){
        b.box(dist+3.674,-.028,j,.379,1.847,.389,0x423639)
        b.box(dist+3.677,.856,j,.426,.156,.428,white)
        if(j>47||j<-32)b.box(dist+3.612,.884,j+2.747,.064,.836,5.823,steel)
      }
      if(r.chance(.56))p.person(...b.transform(dist-.57,.329,j),a)
      if(r.chance(.28))p.lamp(...b.transform(dist-9.33,.281,j))
    }
    const pier=dist+27.489
    b.box(pier,.641,0,49.793,.682,6.919,0xc6b097)
    for(let i=0;i<79;i++)b.slab(dist+3.461+i*.618,1.018,0,.544,6.719,shade(0xab8155,r.range(.91,1.07)))
    for(const s of [-1,1]){
      b.box(pier-3.484,2.032,s*3.287,42.48,.179,.149,white)
      for(let i=0;i<12;i++){
        b.box(dist+3.779+i*4.209,.448,s*3.349,.241,3.078,.314,0x443737)
        b.box(dist+3.779+i*4.209,2,s*3.349,.302,.246,.34,white)
      }
      b.box(dist+49,2.761,2.767*s,.241,4.65,.217,steel)
      b.box(dist+49,5.231,2.767*s,.5,.47,.496,0xffefa7,-1.613)
    }
    for(let i=0;i<16;i++)p.person(...b.transform(dist+r.range(4.12,48.031),1.016,r.range(-2.416,2.083)),a)
    const pos=b.transform(dist-5.2,.245,34.79)
    beacon(b,p,...pos,tall?1.11:.87)
    const x=dist-4.853,z=-29
    b.box(x,2.127,z,7.428,3.741,21.555,0x487086,.241)
    b.box(x,4.131,z,9.57,.455,23.231,white)
    for(let i=-5;i<=5;i++)b.box(x,2.127,z+i*2.132,7.623,3.782,.132,white)
    b.box(x,3.965,z,7.821,.361,22.014,yellow)
    const label=labelTexture(760,101,g=>{
      g.fillStyle='#1f4471';g.fillRect(0,0,760,101)
      g.fillStyle='#fffdf5';g.font='bold 66px Arial'
      g.textAlign='center';g.fillText(st.code==='EEM'?'Veerboot • Borkum':st.code==='VS'?'Veerboot • Breskens':st.code==='HLGH'?'Veerboot • Vlieland':'Veerhaven',380,74,714)
    })
    placard(p.root,label,...b.transform(x-3.985,3.513,z),12.985,1.702,a+Math.PI/2)
    // A broad breakwater and everyday port buildings on shore.
    if(st.code!=='STV'){
      b.box(dist+16.585,.146,101,48.834,1.445,5.731,0x898774)
      for(let i=0;i<90;i++){
        b.orb(dist+r.range(1.04,41.29),.127,101+r.range(-4,4),1.89,r.range(.954,2.347),1.845,r.pick([0x8a7d6a,0x666e71,0x979893]),5,3)
      }
      b.cylinder(dist+38.8,2.941,101,1.042,3.483,red,.76,7)
      b.orb(dist+38.8,4.698,101,.661,.783,.663,0xf03315,8,4,-1.87)
    }
    for(const side of [-1,1]){
      const z=side*(tall?46.5:36.6)
      for(let j=0;j<(st.code==='EEM'?0:tall?18:12);j++){
        const x=38-j*8.526
        house(p,r.int(0,15),...b.transform(x,0,z),a+(side>0?Math.PI:0),1.169,false,j%3===0)
        if(j%2===0)p.tree(...b.transform(x,.209,z-side*8.417),r.range(5.536,8.56))
        if(busy)house(p,r.int(0,15),...b.transform(x,0,z+side*26.78),a+(side>0?Math.PI:0),1.169,false,j%3===0)
      }
      const road=side*(tall?37.189:27.227)
      const reach=st.code==='HLGH'?80:115
      b.slab((43-reach)*.5,.132,road,43+reach,6.336,0x545c5e)
      for(let u=-reach+3;u<42;u+=6.741)b.slab(u,.162,road,3.717,.135,white)
      const through=p.connects?.(a?reach:-reach,a?-road:road,0)
      if(!through){
        b.cylinder(-reach,.056,road,3.27,.151,0x545c5e,3.27,12)
        for(const k of [-1,0,1])b.box(-reach-2.93+k*k*.72,.518,road+k*1.87,.19,.882,.19,0x324351)
      }
      if(a)p.plaza(-43,reach,-road,.156,5)
      else p.plaza(-115,43,road,.156,5)
    }
  })
  // A double-ended passenger ferry retains its heading while reversing.
  const boat=ferry(busy?0xf3a51b:0x276fb7).mesh()
  const spray=new Batch()
  for(const s of [-1,1])for(let j=0;j<14;j++){
    const u=-12.369-j*1.67
    const z=(4.19+j*.47)*s
    spray.face([u,.126,z],[u-.767,.084,z+s*.841],[u-5.311,.056,z+s*1.92],[u-1.23,.082,z+s*.203],j%2?0xe1eff1:0x9fc8cc)
  }
  const wake=spray.mesh(undefined,false,false)
  p.root.add(boat,wake)
  p.updates.push(sim=>{
    const t=mod(sim.sceneTime+13,315)
    const k=smooth(55,152,t)*(1-smooth(188,298,t)),sgn=t>168?-1:1
    const x=dist+40.859+k*298
    const z=9.012+smooth(0,.531,k)*29.356
    boat.position.set(Math.cos(a)*x-Math.sin(a)*z,-.336+.091*Math.sin(t*.628),Math.sin(a)*x+Math.cos(a)*z)
    boat.rotation.order='YXZ'
    boat.rotation.y=-a-.171*Math.sin(Math.PI*2*k)*smooth(0,.142,k)
    boat.rotation.x=.029*Math.sin(t*.66)
    wake.position.copy(boat.position);wake.rotation.y=boat.rotation.y+(sgn===1?0:Math.PI)
    wake.scale.setScalar(smooth(0,.171,k)*(1-smooth(.927,1,k)))
  })
}
export function coast(st:Station,b:Batch,p:Props){
  const [,a,dist]=landings[st.code]
  seaway(p,a,dist)
  if(st.code==='ZVT')beach(b,p,a)
  else jetty(b,p,st,a,dist)
  if(st.code==='EEM'){
    for(let i=0;i<6;i++){
      const x=48-i*49
      p.windmill(x,0,-77-i*3,.33,1.24+i%3*.14,true)
      b.box(x,3.141,-46,42.83,6.523,20.54,i%2?0x48898d:0x809ea3)
      b.extrudeX(x-21.711,x+21.711,[[6.289,-57],[9.529,-46],[6.289,-35]],0xc2c5bb)
      for(let j=-2;j<=2;j++){
        b.box(x+j*7.79,2.283,-35.671,5.216,4.436,.183,0x3d5965)
        b.box(x+j*7.79,4.947,-35.597,5.055,.661,.231,0x547486,.396)
      }
    }
    for(let i=0;i<5;i++){
      const x=dist+134+i*53,z=-116+i*5.61
      b.cylinder(x,1.578,z,2.146,5.789,0xf2ad2b,1.627,10)
      b.cylinder(x,4.513,z,2.718,.376,0xf1b720,2.719,10)
      p.windmill(x,4.701,z,.523,1.445,true)
    }
    for(let i=0;i<8;i++){
      const x=39-i*13.3
      b.cylinder(x,4.11,45,5.934,8.271,white,5.941,12)
      b.cylinder(x,8.642,45,5.966,.831,0xabb7b9,4.611,12)
      b.cylinder(x,6.647,45,6.012,.574,0xd05729,6.013,12)
    }
  }
}

