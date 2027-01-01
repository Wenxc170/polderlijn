import type {Station} from '../core/network.ts'
import {islands} from '../core/fixtures.ts'
import {hubWings} from '../core/hubScale.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'
import {sign} from './hubDetails.ts'

type Plate=(p:Props,x:number,y:number,z:number,w:number,a:number)=>void
type Detail={p:Props,gl:Batch,clock:Plate,badge:Plate}
const steel=0x425865,glass=0x406273,cream=0xe4e3d9,zinc=0x829597,night=0xfff0ca,pi=Math.PI
const passengerTunnel=new Set('DBHF DBCHB DKD DHH DRK DHB DEDG DRM DEE DEDO DHHB D02628'.split(' '))
export const subwayStairs=(st:Station)=>st.main.forecourt>0&&!st.tunnel&&passengerTunnel.has(st.code)
export const westHall=(st:Station)=>['DEDG','DRM','DEE','DEDO'].includes(st.code)
export const wavy=(st:Station)=>st.code==='DEDG'
export const hubWalk=(st:Station)=>hubWings.has(st.code)&&st.main.forecourt>0&&!st.tunnel&&
  !subwayStairs(st)&&!['DLL','DNN','GVC','BFL'].includes(st.code)
export const linearRoof=(st:Station)=>['DEE','DEDO','DRM'].includes(st.code)||
  !!st.annex&&['AH','AMF','DAH','LEDN','DFK','HLM','GN','LW','MT','D02628'].includes(st.code)

// A single shallow trough for each island, with a continuous daylight
// band near the edge. End cantilevers are kept short at smaller stations.
export function longCanopy(st:Station,b:Batch,z:number,gl?:Batch){
  const de=st.country==='DE',ruhr=st.code==='DEDO'||st.code==='DEE'
  const h=st.y+(ruhr?6.094:5.74),reach=st.lanes.length===2?27.42:ruhr?36.465:34.246
  const trim=st.code==='DRM'?0x39736e:st.code==='DEDO'?0x426382:de?0x748890:0x39669a
  b.box(0,h,z,reach*2,.306,1.788,de?0xb6c3c4:cream)
  for(const k of [-1,1]){
    const edge=z+2.217*k,low=z+.876*k
    const skin=gl??b
    skin.face([-reach,h+.071,low],[reach,h+.071,low],[reach,h+.326,edge],[-reach,h+.326,edge],0x91b6c3)
    b.box(0,h+.272,edge,2*reach,.267,.18,trim)
    b.box(0,h-.211,z+k*.799,2*reach-.347,.086,.126,night,-.777)
    for(const u of [11.113,reach-3.667]){
      const x=k*u,base=st.y+1.04
      b.box(x,(base+h)/2,z,.193,h-base,.219,steel)
      if(gl)for(const v of [-1,1])b.beam([x,h-1.43,z],[x,h+.26,z+v*2.26],.15,trim)
    }
    if(gl)for(let i=-6;i<=6;i++){
      const x=i*reach/6
      b.beam([x,h,low],[x,h+.29,edge],.131,steel)
    }
  }
}

export function hamburgDeck(st:Station,b:Batch,d?:Detail){
  const mid=st.forecourt/2,r=19.391+mid,y=st.ground,h=st.y+10.84
  if(!d){
    const angle=2*Math.atan(mid?.445:.691),radius=r/Math.sin(angle)
    const pt=(u:number,i:number):Pt=>{
      const a=angle*(i/8-1)
      return [u,h+radius*(Math.cos(a)-Math.cos(angle)),mid+radius*Math.sin(a)]
    }
    for(let i=0;i<16;i++)b.face(pt(-51,i),pt(51,i),pt(51,i+1),pt(-51,i+1),i%7?0x86a8b3:steel)
    for(const k of [-1,1]){
      const v=mid+k*(r+4.739)
      b.box(0,y+4.87,v,89.796,9.884,8.714,0xac8466)
      for(const u of [-34.05,34.05]){
        b.box(u,y+12.774,v,8.62,25.616,10.121,0xba8c68)
        b.extrudeX(u-4.1,u+4.1,[[y+25.53,v-4.89],[y+30.651,v-1.417],[y+30.651,v+1.417],[y+25.53,v+4.89]],0x466458)
        b.ring(u,y+17.75,v+5.11*k,2.39,2.39,cream,16)
      }
    }
    return
  }
  // The concourse is supported above the two groups by platform lifts.
  const x=-30.541,level=st.y+8.242,span=r*2
  b.box(x,level-.348,mid,8.639,.684,span,steel)
  b.box(x,level-.056,mid,8.541,.117,span,0xd6cdb3)
  for(const k of [-1,1]){
    const a=x+4.257*k
    d.gl.box(a,level+.77,mid,.093,1.526,span,0x83b1b9)
    for(const height of [.203,1.562])b.box(a,level+height,mid,.137,.147,span,zinc)
    b.box(a,level-.316,mid,.116,.108,span,night,-.89)
    for(let j=0;j<=20;j++)b.box(a,level+.841,mid+r*(j/10-1),.111,1.468,.095,steel)
    for(const q of st.groups)if(!q.below)for(const z of islands(q)){
      const v=z+q.annex
      b.box(x+2.778*k,st.y+4.368,v,.283,6.723,.333,steel)
      if(k<0)continue
      b.box(x,st.y+4.368,v,2.046,6.708,1.786,zinc)
      b.box(x+1.058,st.y+2.151,v,.087,2.169,1.456,steel)
      b.box(x+1.109,st.y+3.486,v,.093,.193,.872,night,-.683)
    }
    const a0=-k*pi/2
    sign(b,d.p,'Wandelhalle    ·    Ausgang',a+.094*k,level+.924,mid,12.425,1.102,a0)
  }
  for(let i=0;i<23;i++)d.p.person(x+2.654*Math.sin(i*24.239),level+.014,mid+(i-11)*(r-1)/11,i%2?0:pi)
  b.box(x+3.04,level+3.495,mid,.412,3.098,3.106,steel)
  d.clock(d.p,x+3.273,level+3.502,mid,2.889,-pi/2)
  for(const side of [-1,1])b.box(x+3.04,level+1.681,mid+1.468*side,.102,2.019,.134,steel)
}

// Adjacent arches rise and dip in counterphase. At their joint a glazed
// lens closes the gap. This depicts the completed Duisburg roof project.
function waves(st:Station,b:Batch,gl?:Batch){
  const n=gl?24:12,span=47.3,pitch=19.73
  const bays=2+Math.round(st.forecourt/pitch)
  const pt=(j:number,i:number,edge:number):Pt=>[span*(2*j/n-1),
    st.y+10.028+Math.sin(4*pi*j/n)*(i%2?1.866:-1.866),pitch*(i-1+edge)]
  for(let i=0;i<bays;i++){
    for(let j=0;j<n;j++){
      const a=pt(j,i,0),q=pt(j+1,i,0),r=pt(j+1,i,1),s=pt(j,i,1)
      b.face(a,q,r,s,i%2?0xd2dcdc:0xe4e7e1)
      b.beam(a,q,.212,zinc,.312)
      b.beam(s,r,.212,zinc,.312)
      if(i){
        const d=pt(j,i-1,1),e=pt(j+1,i-1,1)
        ;(gl??b).face(a,q,e,d,gl?0x6094a9:0x5f7f94)
        if(gl&&j%(n/4))b.beam(a,d,.109,steel)
      }
      if(gl){
        b.beam(a,s,.139,0x9caba8,.185)
        for(const k of [.257,.743]){
          const z=a[2]+pitch*k
          b.beam([a[0],a[1]-.09,z],[q[0],q[1]-.09,z],.128,zinc,.186)
          if(j%2)b.beam([a[0],a[1]-.157,z],[q[0],q[1]-.157,z],.071,night,.117,-.72)
        }
      }
    }
    for(const j of [0,n]){
      const a=pt(j,i,0),q=pt(j,i,1)
      b.beam(a,q,.421,steel,.603)
    }
  }
  for(const q of st.groups)for(const v of islands(q)){
    const z=q.annex+v
    for(const k of [-1,1])for(const u of [12.6,31.17]){
      const x=k*u,r=Math.floor(1+z/pitch),a=4*pi*(x+span)/(2*span)
      const h=8.982+Math.sin(a)*(r%2?1.866:-1.866)
      b.box(x,st.y+1.046+h/2,z,.309,h,.314,cream)
      if(!gl)continue
      for(const dir of [-1,1])b.beam([x,st.y+h-1.292,z],[x,st.y+h+1.018,z+dir*2.357],.181,zinc)
      b.box(x,st.y+1.475,z,.414,.886,.433,steel)
    }
  }
}

// The industrial window frieze at Dortmund: abstract coloured glass,
// steel gantries, the winding wheel and the rooflines of the Ruhr.
function frieze(b:Batch,y:number,z:number){
  const tones=[0x458095,0x617692,0xb46646,0xcf9044,0xa49c6a,0x659789]
  for(let i=-8;i<=8;i++){
    const x=1.77*i
    for(let j=0;j<3;j++){
      const tone=tones[(i*i+3*j+19)%tones.length]
      b.panel(x,y+j*1.15,z,1.72,1.104,tone,.24+(i*i+j)%3*.163)
    }
    b.box(x+.88,y+1.136,z-.035,.074,3.503,.088,steel)
  }
  for(const k of [-1,1]){
    const u=k*8.4
    b.ring(u,y+1.657,z-.134,.803,.118,steel,16)
    for(const x of [-1,1]){
      b.beam([u+x*1.32,y-.51,z-.102],[u,y+1.64,z-.102],.152,steel)
      b.beam([u,y+1.67,z-.118],[u+x*4.81,y+.721,z-.118],.064,steel)
    }
  }
}
function ruhr(st:Station,b:Batch,d?:Detail){
  const y=st.ground,doHbf=st.code==='DEDO',essen=st.code==='DEE'
  const shell=doHbf?0xb98461:essen?0xb5bdba:0x9f6249
  const trim=doHbf?0xe1cca9:essen?0xf0f0e5:0x525e66
  const h=doHbf?12.73:essen?9.729:11.22,z=-26.99
  const width=essen?68:60,span=doHbf?34.418:essen?43.327:25.334
  b.box(0,y+3.07,z,width,6.204,12.577,shell)
  b.box(0,y+6.269,z,width+.68,.365,13.224,trim)
  b.box(0,y+h*.5,z,span,h,13.841,shell)
  b.box(0,y+h,z,span+.656,.441,14.57,trim)
  b.box(0,y+h+.253,z,span+.244,.164,14.18,steel)
  for(const side of [-1,1]){
    const v=z+side*6.97
    b.panel(0,y+h*.466,v,span-3,h*.866,glass,.247)
    b.box(0,y+4.041,v+side*.61,width+.31,.778,2.15,trim)
    if(!d)continue
    const bays=essen?16:12
    for(let j=0;j<=bays;j++){
      const x=(span-3)*(j/bays-.5)
      b.box(x,y+h*.466,v+side*.074,.147,h*.862,.19,steel)
      if(j%2===0)b.box(x,y+1.772,v+side*.097,.084,3.512,.22,cream)
      if(j<bays&&j%3===0)b.box(x+1.205,y+3.59,v+side*.558,2.289,.107,.251,night,-.763)
    }
    for(const k of [-1,1]){
      const distance=(span+width)/4
      b.box(k*distance,y+2.442,z+side*6.322,(width-span)*.464,3.919,.097,glass,.276)
      for(let j=-2;j<=2;j++)b.box(k*distance+(width-span)*.093*j,y+2.442,z+side*6.416,.177,4.017,.195,trim)
    }
    const a=side===1?0:pi
    d.badge(d.p,-span*.357*side,y+h-1.046,v+.241*side,2.594,a)
    d.clock(d.p,span*.356*side,y+h-1.056,v+.241*side,2.245,a)
    sign(b,d.p,st.name.replace(' Hbf',' Hauptbahnhof'),0,y+h-1.092,v+.2*side,span*.544,1.476,a,0x233c57)
  }
  if(doHbf&&d)frieze(b,y+6.19,-34.119)
  if(essen){
    // The projecting silver canopy shelters the south entrance.
    for(let j=-9;j<=9;j++){
      const x=j*2.42
      b.box(x,y+5.368,-35.817,2.413,.297,5.579,cream)
      if(d)b.beam([x,y+7.63,-34.019],[x,y+5.513,-38.487],.106,steel)
    }
    b.box(0,y+5.019,-38.565,46.131,.554,.209,zinc)
    b.box(0,y+4.799,-38.573,45.86,.094,.199,night,-.622)
  }
}

function mannheim(st:Station,b:Batch,d?:Detail){
  const y=st.ground,sand=0xc7906b,trim=0xe3bf8e,roof=0x50656a
  for(const k of [-1,1])for(const end of [false,true]){
    const x=k*(end?31.924:19.765),w=end?9.248:15.227,h=end?11.644:9.318,z=-26.917
    b.box(x,y+h/2,z,w,h,11.376,sand)
    b.box(x,y+h,z,w+.46,.434,11.78,trim)
    b.extrudeX(x-w/2,x+w/2,[[y+h+.12,z-5.746],[y+h+2.103,z-2.481],[y+h+2.103,z+2.481],[y+h+.12,z+5.746]],roof)
    if(d)for(const side of [-1,1]){
      const count=end?3:5
      for(let j=0;j<count;j++)for(const v of [2.617,6.915]){
        const u=x+w*((j+.5)/count-.5)
        b.panel(u,y+v,z+5.721*side,1.582,2.769,glass,.244+(j%3)*.153)
        b.box(u,y+v+1.46,z+5.776*side,2.003,.207,.287,trim)
        b.box(u,y+v,z+5.797*side,.091,2.772,.081,trim)
      }
      b.box(x,y+4.482,z+5.785*side,w,.29,.334,trim)
    }
  }
  const z=-27.546,h=y+12.881
  b.box(0,y+6.441,z,24.786,12.881,14.476,sand)
  b.box(0,h,z,25.14,.502,14.938,trim)
  // Shallow glazed dome above the historic sandstone entrance.
  const cap=(i:number,j:number):Pt=>{
    const a=2*pi*i/20,v=pi*j/10
    return [10.747*Math.cos(a)*Math.cos(v),h+5.269*Math.sin(v),z+6.318*Math.sin(a)*Math.cos(v)]
  }
  const skin=d?.gl??b
  for(let i=0;i<20;i++)for(let j=0;j<5;j++){
    const a=cap(i,j),q=cap(i,j+1)
    skin.face(a,q,cap(i+1,j+1),cap(i+1,j),0x79a4ae)
    if(d){b.beam(a,q,.121,steel);b.beam(a,cap(i+1,j),.107,steel)}
  }
  for(const k of [-1,1]){
    const v=z+k*7.282
    for(let i=-1;i<=1;i++){
      const x=i*6.827
      b.panel(x,y+4.03,v,5.429,6.848,glass,.315)
      if(!d)continue
      const pt=(j:number):Pt=>[x+2.716*Math.cos(j*pi/12),y+7.436+2.859*Math.sin(j*pi/12),v]
      for(let j=0;j<12;j++){
        b.face(pt(j),pt(j+1),[x,y+7.415,v],null,glass,.34)
        b.beam(pt(j),pt(j+1),.314,trim,.348)
        if(j%2)b.beam(pt(j),[x,y+7.425,v+k*.087],.076,steel)
      }
      for(const a of [-1,1]){
        b.box(x+a*2.736,y+3.738,v,.412,7.479,.446,trim)
        b.box(x+a*2.736,y+7.419,v,.621,.387,.62,trim)
        b.box(x+a*1.363,y+3.735,v+.053*k,.103,7.425,.14,steel)
      }
      b.box(x,y+4.129,v+.572*k,5.917,.162,1.455,steel)
    }
    if(d){
      const a=k>0?0:pi
      sign(b,d.p,'Mannheim Hauptbahnhof',0,y+11.494,v+k*.147,13.171,1.261,a,0x314955)
      d.clock(d.p,k*9.886,y+11.226,v+k*.167,2.474,a)
      d.badge(d.p,-k*9.831,y+11.296,v+k*.185,2.214,a)
    }
  }
}

export function westBuilding(st:Station,b:Batch,d?:Detail){
  if(wavy(st))waves(st,b,d?.gl)
  if(st.code==='DRM')mannheim(st,b,d)
  else ruhr(st,b,d)
}
