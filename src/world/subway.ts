import { Batch, type Pt, labelTexture,placard } from './kit.ts'
import type { Props } from './props.ts'
import type { Station } from '../core/network.ts'
import { TAU } from '../core/math.ts'

const outline=0xece8d9,steel=0x47585e,white=0xf4f4ec,glass=0x356879

function delft(b:Batch,p:Props){
  // Tilted glass volumes and a blue and white tile border.
  const blue=0x2c699a
  b.box(-1,5.81,-30.14,75.45,11.54,16.74,0x385572,.201)
  for(let j=-14;j<=14;j++){
    const x=j*2.62
    for(let k=0;k<5;k++){
      const z=-21.734+.236*k
      b.box(x,1.693+k*2.43,z,2.551,2.297,.301,k%2?0x5b899b:0x376278,p.rng.range(.01,.3))
      b.box(x+1.272,1.73+k*2.43,z+.143,.115,2.454,.118,outline)
    }
    b.box(x,12.957,-20.357,2.633,1.53,.223,outline)
    b.panel(x,12.951,-20.202,1.918,1.313,j%2?blue:0x4387c5)
    b.ring(x,12.955,-20.136,.54,.29,j%2?0x5d9dda:white,6)
    b.box(x,6.411,-37.8,2.691,12.674,.293,0x7fa7b6)
  }
  b.box(0,13.987,-29.683,77.66,.79,19.442,0xdce7df)
  for(const j of [-1,0,1]){
    const x=j*24.53
    b.beam([x-11.473,14.291,-23.35],[x+10.56,17.095,-23.35],.521,white,11.92)
    b.box(x+10.621,15.621,-23.359,.594,3.282,12.27,0x527e92)
  }
  const panel=labelTexture(512,128,g=>{
    g.fillStyle='#20588f';g.fillRect(0,0,512,128)
    g.fillStyle='#faf9ee';g.font='bold 81px Arial'
    g.textAlign='center';g.fillText('Delft',256,87)
  })
  placard(p.root,panel,0,6.55,-20.601,12.845,3.18)
  b.box(0,4.661,-20.259,18.9,.352,3.28,outline)
  for(let j=-3;j<=3;j++)b.box(j*2.458,2.461,-20.979,2.341,4.532,.092,j===0?0x2e414f:0x6097a6,.457)
}

// Geometric cubic houses, balanced on corner pylons.
function cubeHouse(){
  const b=new Batch()
  b.cylinder(0,4.77,0,2.311,9.559,0xa76c44,2.011,6)
  b.cylinder(0,9.421,0,2.668,1.361,0x315b64,3.458,6)
  const top:Pt=[0,18.88,0],bot:Pt=[0,7.264,0]
  const ring=(i:number):Pt=>[Math.cos(i*TAU/6)*5.58,i%2?15.03:11.138,Math.sin(i*TAU/6)*5.58]
  for(let j=0;j<6;j++){
    const a=ring(j),c=ring(j+1),d=ring(j+2),t=j%2?top:bot
    b.face(a,c,d,t,j%2?0x364752:0xefb528)
    b.beam(a,c,.162,outline);b.beam(a,t,.168,outline)
    const f=(u:number,v:number):Pt=>[
      (a[0]+(c[0]-a[0])*u+(t[0]-a[0])*v)*1.018,
      a[1]+(c[1]-a[1])*u+(t[1]-a[1])*v+(j%2?.036:-.036),
      (a[2]+(c[2]-a[2])*u+(t[2]-a[2])*v)*1.018]
    for(let k=0;k<3;k++){
      const u=k*.274+.109
      b.face(f(u,.318),f(u+.221,.318),f(u+.221,.634),f(u,.634),j%2?0x73909b:0x224763,.297)
      b.beam(f(u,.3),f(u+.221,.3),.153,white)
    }
  }
  return b
}
function blaak(b:Batch,p:Props){
  for(let j=-2;j<=2;j++){
    for(let k=0;k<2;k++){
      p.place('cube-house',cubeHouse,j*11.998+k*6,.098,-50.6-k*9.357,k?.523:0,1.06)
    }
  }
  // A lightly built disc canopy and raised elliptical entry.
  b.at(-6,0,-16.12,0,()=>{
    b.cylinder(0,1.883,0,4.764,3.746,0x416671,5.12,20,.33)
    b.cylinder(0,4.384,0,5.2,1.47,0xa3b9be,8.377,20)
    b.cylinder(0,5.404,0,8.454,.814,steel,8.24,20)
    b.cylinder(0,6.05,0,8.441,.631,outline,8.842,20)
    b.cylinder(0,6.772,0,6.42,1.073,0x67a7bf,3.86,20,.22)
    for(let j=0;j<15;j++)b.at(0,0,0,j*TAU/15,()=>{
      b.box(0,2.424,5.042,.212,4.75,.185,white)
      b.box(0,5.477,8.253,.965,.527,.168,0xfff2db,-.351)
      b.beam([0,3.189,5.094],[0,5.044,8.402],.175,white)
    })
  })
}

export function subway(st:Station,b:Batch,p:Props){
  const big=st.lanes.length===4,r=st.tunnelRadius(0)
  const airport=st.code==='SHL'
  const length=airport?84:big?51:30
  for(const k of [-1,1]){
    const x=(55.592+length*.5)*k,z=0
    b.box(x,.47,z,length,.434,2*r+1.12,0xbebfb5)
    b.box(x,.68,z,length-.863,.058,2*r+.34,0xc4c6b9)
    for(let i=0;i<length/4-1;i++)b.slab((58.33+i*4)*k,.723,z,.048,2*r-.553,0x93958d)
    for(const s of [-1,1]){
      const v=s*(r-3.523)
      b.box(x,.77,v,length-3.77,.237,3.504,0x868e87)
      b.box(x,.902,v,length-4.248,.126,2.897,0x739348)
      for(let j=0;j<(length-6)/3.426;j++){
        const u=k*(59.356+j*3.426)
        if(j%3===2)p.tree(u,.872,v,p.rng.range(4.29,7.74),airport?'park':'pink')
        else p.shrub(u,.936,v,p.rng.range(.953,1.648))
      }
      for(let j=0;j<length/15;j++){
        p.lamp(k*(58.955+j*14),.731,s*(r*.53))
        if(big)for(let i=0;i<3;i++)p.person(k*(58.848+j*13.4+i*1.833),.726,s*p.rng.range(5.39,10.01),p.rng.range(0,TAU))
      }
    }
    if(big){
      // A rapid transit bus stop with yellow markers.
      b.slab(x,.741,0,length-.86,7.771,0x667379)
      for(let j=0;j<length/4-1;j++)b.slab((58.33+j*4)*k,.778,0,2.74,.179,white)
      b.box(k*73,2.468,1.974,12.37,3.016,2.726,k>0?0xe1783f:0x1781b5)
      b.box(k*73,2.813,1.974,12.482,1.39,2.813,0x223f53,.164)
      b.box(k*73,3.994,1.974,11.746,.297,2.688,0xf3f0e6)
      for(let j=-4;j<=4;j++)b.box(k*73+j*1.237,2.815,1.974,.093,1.559,2.831,steel)
      for(const u of [-1,1])for(const s of [-1,1]){
        b.ring(k*73+u*4,1.237,1.974+s*1.36,.556,.56,0x25303b,11)
        b.ring(k*73+u*4,1.237,1.974+s*1.38,.312,.322,0xa2acb2,9)
      }
      b.box(k*68.7,2.365,4.91,.214,3.369,.18,steel)
      b.box(k*68.7,3.961,4.91,1.289,1.328,.237,0xffc927)
    }
  }
  if(airport)return
  if(st.code==='DT')delft(b,p)
  if(st.code==='RTB')blaak(b,p)
}

