import type {Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'
import {islands} from '../core/fixtures.ts'
import {bicycle,person,type Props} from './props.ts'
import {platformAccess} from './muiderpoort.ts'
import {sign} from './hubDetails.ts'

// A diagonal lantern separates the two halves of the folded roof.
// https://grimshaw.global/projects/rail-and-mass-transit/bijlmer-arena-station/
const silver=0xc4cdd0,steel=0x465864,white=0xf2eee5,night=0xffe9bd,navy=0x113963
const halves=[-1,1],pi=Math.PI
function fins(st:Station,b:Batch,gl:Batch|undefined,centre:number,side:number){
  const corner=(z:number,t:number,h=0):Pt=>{
    const across=centre+z
    const opening=side*3.44+(across+st.annex-11.58)*.237
    const x=opening*(1-t)+side*46.65*t
    const y=st.y+10.81+(1-t)*3.36+z*.29*side
    return [x,y+h,across]
  }
  const step=gl?10:3
  for(let j=0;j<step;j++){
    const a=j/step,c=(j+1)/step
    const strip=(l:number,r:number,y:number,col:number,target=b)=>{
      target.face(corner(l,a,y),corner(l,c,y),corner(r,c,y),corner(r,a,y),col)
    }
    strip(-9.04,-7.14,0,0x75a3b0,gl??b)
    strip(-7.14,7.32,0,j%2?0x899aa1:0x95a6ac)
    strip(7.32,9.04,0,0x7eacb9,gl??b)
    if(gl){
      strip(-7.14,7.32,-.36,0xc98d4e)
      for(let k=-6;k<=6;k++)b.beam(corner(k*1.033,a,-.372),corner(k*1.033,c,-.372),.065,0x835d3a)
      b.beam(corner(-9.11,a,.047),corner(9.11,a,.047),.119,silver)
      if(j%2===0){
        b.beam(corner(-8.69,a,-.518),corner(8.68,a,-.518),.258,white)
        b.beam(corner(-6.66,a,-.674),corner(6.66,a,-.674),.098,night,.092,-.934)
      }
    }
  }
  for(const k of halves){
    const z=k*9.06
    b.beam(corner(z,0),corner(z,1),.29,silver)
    b.beam(corner(z,0,-.436),corner(z,1,-.436),.187,steel)
    b.beam(corner(-9.04,k>0?0:1,-.19),corner(9.04,k>0?0:1,-.19),.489,white)
    if(gl)b.beam(corner(k*7.23,0),corner(k*7.23,1),.122,steel)
  }
  // The trusses are above the overhead contact wire even at the low tip.
  for(const a of [.37,.78]){
    const pt=corner(0,a,-.77)
    b.beam(corner(-9,a,-.24),pt,.284,steel)
    b.beam(corner(9,a,-.24),pt,.284,steel)
  }
}

function plaza(st:Station,b:Batch,p:Props){
  const h=st.ground+.217,z0=-39.15,z1=st.forecourt+21.75
  b.box(0,h-.13,(z0+z1)/2,84.66,.26,z1-z0,0xb6afa6)
  for(let k=-9;k<=9;k++)b.slab(k*3.372,h+.012,(z0+z1)/2,.084,z1-z0,0xe4dacf)
  b.slab(-16.34,h+.023,(z0+z1)/2,3.291,z1-z0,0xae5d4a)
  for(let j=0;j<24;j++)b.slab(-16.34,h+.039,z0+2+j*3.817,.068,1.718,white)
  for(const k of halves){
    const z=k<0?-19.26:st.forecourt+9.77
    const angle=k<0?pi:0
    sign(b,p,'Amsterdam Bijlmer ArenA',0,st.y-.731,z,22.441,1.316,angle,navy)
    sign(b,p,k<0?'←   ArenA   ·   Johan Cruijff Boulevard':'Amsterdamse Poort   →',0,h+3.434,z,12.816,.872,angle,navy)
    for(const x of [-6.08,6.08])b.box(x,h+4.021,z,.083,1.364,.092,steel)
    for(let j=0;j<7;j++){
      const id=(j+(k+1)*2)%7
      p.animate('person'+id,()=>person(id),z0,z1,(-7.126-(j%2)*1.258)*k,h+.02,pi/2,k*1.284,j*13.798+.446*id,.202,true)
    }
    for(let j=0;j<3;j++){
      const id=(j+k+2)%5
      p.animate('bike'+id,()=>bicycle(id,true),z0,z1,16.34+k*.727,h+.032,pi/2,k*3.923,5+30.331*j+9.287*k)
    }
    const x=k*23.468
    b.box(x,h+.239,-29.78,11.92,.478,3.304,0x94887a)
    for(let j=-1;j<=1;j++){
      p.tree(x+j*3.933,h+.51,-29.79,4.58+Math.sin(j+k))
      p.shrub(x+j*3.811,h+.477,-30.534,1.159)
    }
    p.lamp(x+k*7.675,h+.027,-28)
    p.lamp(x-k*6.692,h+.027,-33)
    for(let j=0;j<10;j++)p.place('park'+j%5,()=>bicycle(j%5,false),x+j*.841-3.872,h+.057,-33.496,1.191)
  }
}

export function bijlmer(st:Station,b:Batch,gl?:Batch,p?:Props){
  const w=st.annex?9.22:18.642,floor=st.ground+.217
  if(gl&&p){
    if(!st.annex)plaza(st,b,p)
    platformAccess(st,b,gl,p,floor,w)
  }else{
    b.box(0,st.y-.733,0,100,.815,w*2,0x66747c)
    for(const z of islands(st))b.box(0,st.y+.36,z,81,1.364,4.154,0xadaba2)
    if(!st.annex)b.box(0,floor-.13,7.48,84.66,.26,92.179,0xb6afa6)
  }
  for(const z of st.lanes)b.box(0,st.y-.402,z,100,.184,4.255,0x6a635a)
  for(const side of halves){
    for(const mid of st.annex?[0]:[-9.38,9.38])fins(st,b,gl,mid,side)
    const edge=w*side
    b.box(0,st.y-.752,edge,99.97,.949,.244,silver)
    b.box(0,st.y-.389,edge+side*.127,99.94,.211,.119,0x295f88)
    for(const x of [-35,-12.29,12.29,35]){
      const z=edge*.683
      for(const k of halves)b.beam([x,floor,z],[x+k*2.43,st.y-1.011,z+k*1.579],.814,0xb9b6ad,1.084)
      if(gl)b.box(x,st.y-1.245,edge*.495,.132,.109,w*.852,night,-.716)
    }
    // Retail fronts recessed under the outer spans, leaving the stairs,
    // cycleway and pedestrian corridor open from one side to the other.
    const height=st.y-floor-1.176,x=side*33.782
    b.box(x,floor+height*.5,0,23.79,height,w*1.87,0x466472,.38)
    for(let j=-3;j<=3;j++){
      const u=x+j*3.228
      for(const k of halves)b.box(u,floor+height*.5,k*w*.941,.111,height,.174,silver)
    }
    for(const z of islands(st)){
      const foot:Pt=[side*21.156,st.y+1.047,z],fork:Pt=[side*21.156,st.y+6.122,z]
      b.beam(foot,fork,.331,white)
      for(const k of halves){
        const v=z+(st.annex?0:Math.sign(z)*-9.38)
        const y=st.y+10.076+v*.29*side
        b.beam(fork,[side*(21.156+k*6),y+(k<0?1.941:.969),z],.284,white)
      }
    }
  }
}
