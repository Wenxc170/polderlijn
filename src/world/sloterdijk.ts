import type {Station} from '../core/network.ts'
import {islands,platformLength,platformWidth} from '../core/fixtures.ts'
import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {hall,lettering,passengers} from './stationTransfer.ts'

const white=0xe6eeee,steel=0x738897,deep=0x193e59,sea=0x087876
const yellow=0xf5b91b,window=0x85c7d4,bulb=0xffefc9,slate=0x436372
const sides=[-1,1]

// Reijnders' station has an intermediate public hall. A white steel frame
// carries the perpendicular Westtak over trains towards Haarlem and Zaandam.
function lattice(b:Batch,x:number,y:number,z:number,span:number,n:number,angle=0){
  b.at(x,y,z,angle,()=>{
    const pitch=span/n
    for(const h of [0,4.18])b.box(0,h,0,span+.21,.249,.42,white)
    for(let j=0;j<=n;j++){
      const a=-span/2+j*pitch
      b.box(a,2.09,0,.173,4.22,.255,white)
      if(j<n)b.beam([a,(j&1)*4.18,0],[a+pitch,4.18-(j&1)*4.18,0],.192,white,.186)
    }
  })
}

function shaft(b:Batch,x:number,z:number,bottom:number,top:number){
  const h=top-bottom
  b.box(x,bottom+h*.5,z,1.94,h,1.774,sea)
  for(const k of sides){
    b.box(x+1.005*k,bottom+h*.5,z,.091,h,1.749,slate,.22)
    b.box(x+1.07*k,bottom+1.18,z,.047,2.36,1.497,0xc9d3d4)
    b.box(x+1.10*k,bottom+1.18,z,.029,2.36,.027,deep)
    b.box(x+1.06*k,bottom+2.59,z,.162,.267,1.77,deep)
    b.box(x+1.152*k,bottom+2.602,z,.029,.103,.41,yellow,-.67)
    for(const s of sides)b.box(x+k,bottom+h*.5,z+s*.873,.15,h,.13,white)
  }
  b.box(x,top,z,2.10,.192,1.91,steel)
}

function transfer(st:Station,b:Batch,g?:Batch,p?:Props){
  const y=st.y,deck=y+8.607
  b.box(0,deck-.451,0,58.8,.891,42.05,slate)
  b.slab(0,deck,0,58.76,42.04,0xd8c3a6)
  for(const k of sides){
    const x=k*19.42
    b.box(x,deck+4.32,0,20.34,.295,42.18,white)
    if(!g){
      b.box(0,deck+2.11,k*20.3,58.8,4.13,.35,0x43858f,.28)
      b.box(k*29.28,deck+2.12,0,.28,4.24,41.4,0x5397a2,.23)
      continue
    }
    g.box(0,deck+2.08,k*20.274,58,4.24,.081,window)
    g.box(k*28.81,deck+2.08,0,.064,4.18,40.53,window)
    lattice(b,0,deck,k*20.59,58.13,14)
    lattice(b,29.063*k,deck,0,41.19,10,Math.PI/2)
    for(let j=-12;j<=12;j++)b.box(j*2.316,deck+2.083,k*20.356,.063,4.14,.07,sea)
    for(const h of [.5,2.73])b.box(0,deck+h,k*20.34,58.14,.109,.144,sea)
    for(let i=0;i<5;i++){
      const v=k*(11.17+i*4.11)
      b.box(v,deck+4.53,0,3.764,.168,37.3,0x5894a6)
      for(let j=-4;j<5;j++)b.box(v,deck+4.622,j*4.35,3.83,.058,.114,white)
      b.box(v,deck+4.025,0,.079,.125,36.439,bulb,-.96)
    }
    for(let i=-6;i<=6;i++){
      b.box(i*4.45,deck-.93,k*10.43,.162,.143,18.51,white)
      for(const z of [5.32,14.22])b.box(i*4.45,deck-1.026,k*z,.25,.098,3.69,bulb,-1)
    }
    // The former Orlyplein entrance meets the raised concourse directly.
    if(k<0){
      b.box(0,deck-.482,-29.743,58.63,.864,17.891,0xa9b8b8)
      b.slab(0,deck-.044,-29.743,58.61,17.89,0xab9281)
      for(const s of sides){
        shaft(b,s*17,-31.464,st.ground+.141,deck+3.11)
        for(const x of [11,26.7])b.cylinder(s*x,(deck-1)/2,-36,.479,deck-1,steel,.575,8)
        b.box(s*29.21,deck+.55,-29.67,.148,1.14,17.614,sea)
      }
      for(const h of [.403,1.05])b.box(0,deck+h,-38.64,58.5,.118,.12,white)
      for(let i=-12;i<=12;i++)b.box(i*2.412,deck+.533,-38.64,.099,1.17,.14,sea)
      b.box(0,st.ground+.048,-29.92,67,.21,18.84,0xb6b1a1)
    }
    for(const s of sides){
      const v=s*23.98
      b.box(v,deck+1.318,k*15.76,7.61,2.671,5.732,0x255262)
      b.box(v,deck+1.326,k*15.736,7.712,1.764,5.877,0x86bfbd,.589)
      b.box(v,deck+2.823,k*15.77,8.156,.37,6.21,k<0?sea:0xad4d30)
    }
    if(p){
      const h=hall(st,b,g,p)
      h.deck=deck
      passengers(h,8,10.5*k,17.04*k,-17.97,17.97)
      b.box(0,deck+2.61,k*20.956,24.25,2.68,.329,deep)
      lettering(h,'Amsterdam Sloterdijk',0,deck+2.618,k*21.153,23.847,2.46,k,true)
    }
  }
  for(const z of islands(st)){
    for(const k of sides){
      b.cylinder(k*18.122,(deck+y+.144)*.5,z,.244,deck-y-1.851,sea,.268,8)
      b.box(k*18.122,deck-1.153,z,.688,.518,.69,white)
      if(!g)continue
      for(const s of sides)b.beam([k*18.122,deck-3.133,z],[k*18.122+s*2.042,deck-1.126,z],.148,white)
      const u=k*34.63,h=y+5.872
      b.box(u,h,z,12.842,.247,3.623,sea)
      b.box(u,h+.18,z,13.022,.113,3.784,white)
      b.box(k*35.744,h-2.413,z,.16,4.806,.191,white)
      b.box(u,h-.14,z,10.432,.13,.218,bulb,-.748)
    }
    if(g)shaft(b,0,z,y+1.046,deck+2.968)
  }
}

// Arched white ribs, glazed roof and separate blue-green edge girders.
// The Hemboog spans both diverging lines, with no piers in the fan below.
function elevated(st:Station,b:Batch,g?:Batch){
  const hem=st.main.wing===st,y=st.y,half=platformLength(st)*.5
  const roof=hem?24.5:33.2,pitch=roof/(hem?4:6),rib=(v:number)=>y+9.183-v*v*.0399
  b.box(0,y-.82,0,half*2+.72,1.238,18.68,0x718b95)
  if(hem){
    // Southern access and northern abutment clear the parallel street.
    for(const x of [-38.1,19.547]){
      b.box(x,y-1.737,0,2.04,.715,18.45,0x94a4a9)
      for(const k of sides)b.cylinder(x,(y-2.09)/2,k*4.51,.829,y-2.09,0x708a91,1.069,9)
    }
  }else{
    // Only the outer girders touch the concourse roof.
    for(const k of sides)b.box(k*20.016,y-1.318,0,1.475,.29,18.637,white)
  }
  for(const k of sides){
    const h=y+1.046
    b.box(0,y-.7,k*9.291,half*2+.59,1.46,.354,sea)
    b.box(0,y-.133,k*9.47,half*2+.77,.214,.159,white)
    b.box(0,y+.523,k*8.946,half*2,1.047,.416,slate)
    if(!g){
      b.box(0,h-.563,6.72*k,half*2,1.126,platformWidth(st,6.72),0xc4c0ab)
      continue
    }
    b.box(0,rib(9.2),k*9.23,2*roof+.411,.296,.376,sea)
    b.box(0,rib(7.7)-.446,k*7.7,2*roof-.934,.146,.21,bulb,-.91)
    g.box(0,(h+rib(9.2))/2,k*9.084,2*roof,rib(9.2)-h,.093,window)
    for(let j=-roof;j<roof+.01;j+=pitch*.5)b.box(j,(h+rib(9.2))/2,k*9.143,.098,rib(9.2)-h,.106,steel)
    for(const v of [1.21,3.411])b.box(0,h+v,k*9.182,2*roof,.137,.141,white)
    // Lifts open to the central concourse or the street-facing
    // approach of the separate western platform.
    const base=hem?st.ground+.146:st.main.y+8.607
    shaft(b,hem?35.945:0,k*6.72,base,h+2.949)
  }
  const panes=g||b,m=g?12:6
  for(let j=0;j<m;j++){
    const z=18.52*(j/m-.5),v=18.52*((j+1)/m-.5),u=rib(z),a=rib(v)
    panes.face([-roof,u,z],[roof,u,z],[roof,a,v],[-roof,a,v],g?0xb0dadd:0x84a8b2)
    b.box(0,u,z,2*roof+.12,.11,.122,white)
    if(j===m-1)b.box(0,a,v,2*roof+.12,.11,.122,white)
    if(!g)continue
    for(let i=-roof;i<roof+.1;i+=pitch){
      b.beam([i,u,z],[i,a,v],.222,white,.206)
      if(j===0||j===m-1){
        const k=j===0?-1:1
        b.box(i,y+(rib(9.26)-y)/2,k*9.26,.231,rib(9.26)-y,.248,white)
        b.box(i,y+1.313,k*9.31,.267,.34,.317,yellow)
        if(i<roof-.5)b.beam([i,y+.123,k*9.24],[i+pitch,rib(9.26),k*9.24],.156,white,.183)
      }
      if(Math.abs(i)>roof-.1){
        b.beam([i,u+.771,z],[i,a+.771,v],.188,white,.228)
        b.beam([i,u,z],[i,a+.771,v],.103,white)
        b.box(i,u+.358,z,.107,.853,.122,white)
      }
    }
  }
}

export function sloterdijk(st:Station,b:Batch,g:Batch,p:Props){
  if(st.westtak)elevated(st,b,g)
  else transfer(st,b,g,p)
}

export function sloterdijkApproach(st:Station,b:Batch){
  transfer(st,b)
  for(const station of st.groups){
    if(station.westtak){
      const {u,v}=st.coords(station.x,station.z)
      b.at(u,0,v,Math.PI/2,()=>elevated(station,b))
    }else for(const z of islands(st))b.box(0,st.y,z,platformLength(st),2.091,platformWidth(st,z),0xb7b5ac)
  }
}
