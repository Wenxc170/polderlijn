import {Batch,type Pt,glassMat,shade} from './kit.ts'
import {type Hall,lettering,passengers} from './stationTransfer.ts'
import {clock} from './architecture.ts'
import {mix} from '../core/math.ts'

const steel=0x537182,pale=0xdfe4df,alu=0xabbcc1,metal=0x92a4ab
const oak=0xb06e3e,blue=0x123753,gold=0xd89852,light=0xffebbc
const roofGlass=glassMat.clone()
roofGlass.opacity=.181
roofGlass.userData.shared=true
const lerp=(p:Pt,q:Pt,t:number):Pt=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)]
const under=(p:Pt,d:number):Pt=>[p[0],p[1]-d,p[2]]

// Two ruled stainless-steel wings meet along an oblique ridge. The
// underside stays cedar all the way to the glazing above the first line.
function entrance(h:Hall){
  const {b,g,y,p}=h
  const south:Pt=[-15.75,y+31.02,-41.49],north:Pt=[11.65,y+28.12,-13.66]
  const corners=(k:number):[Pt,Pt]=>[[k*43,y+(k<0?9.01:8.05),-36.83],[k*43,y+18.598,-18.59]]
  // The ridge runs diagonally. Trace the actual ruled surface where each
  // curtain-wall post meets the cedar lining, including the two end walls.
  const soffit=(k:number,x:number,z:number):Pt=>{
    const [back,front]=corners(k)
    let t=(z-south[2])/(north[2]-south[2]),u=1
    for(let j=0;j<5;j++){
      u=(x-back[0])/(mix(south[0],north[0],t)-back[0])
      const a=mix(back[2],south[2],u)
      t=(z-a)/(mix(front[2],north[2],u)-a)
    }
    return [x,mix(mix(back[1],front[1],t),mix(south[1],north[1],t),u)-.777,z]
  }
  for(const k of [-1,1]){
    const [back,front]=corners(k)
    const n=k<0?21:29
    for(let j=0;j<n;j++){
      const a=lerp(back,south,j/n),c=lerp(back,south,(j+1)/n)
      const d=lerp(front,north,(j+1)/n),e=lerp(front,north,j/n)
      const tone=shade(k<0?0x9bafb6:0xc1ced1,1+(j%3-1)*.026)
      b.face(a,c,d,e,tone)
      b.face(under(e,.72),under(d,.72),under(c,.72),under(a,.72),j%3?oak:0xb77948)
      b.beam(a,e,.078,0x9eafb2)
      b.beam(under(a,.771),under(e,.771),.129,gold,.13,j%5===2?.47:.047)
      for(const [u,v] of [[a,c],[e,d]])b.face(u,v,under(v,.72),under(u,.72),alu)
    }
    b.face(back,front,under(front,.72),under(back,.72),alu)
    b.beam(back,south,.239,pale)
    b.beam(front,north,.283,pale)
    b.beam(under(back,.789),under(south,.789),.173,light,.25,-.652)
    b.beam(under(front,.789),under(north,.789),.176,light,.25,-.585)
    const foot:Pt=[k*38.41,y+.04,-26.94]
    for(const q of [back,front]){
      b.beam(foot,under(lerp(q,q===front?north:south,.083),.647),.739,metal)
      b.beam(foot,under(lerp(q,q===front?north:south,.176),.696),.376,pale)
    }
    const x=k*35.63
    for(let j=0;j<5;j++){
      const a=soffit(k,x,mix(-35.22,-20.45,j/5)),c=soffit(k,x,mix(-35.22,-20.45,(j+1)/5))
      const base:Pt=[x,y+.045,a[2]],edge:Pt=[x,y+.045,c[2]]
      g.face(base,edge,c,a,0x6c97a3)
      b.beam(base,a,.211,alu)
      if(j===4)b.beam(edge,c,.282,alu)
      b.beam(a,c,.293,steel)
    }
  }
  b.beam(south,north,.385,pale)
  for(const k of [-1,1]){
    const v=k===1?-20.45:-35.22
    const peak=under(lerp(south,north,(v-south[2])/(north[2]-south[2])),.777)
    // A glazed gable faces each approach. The retained station clock and
    // original CENTRAAL STATION lettering belong to the plaza façade.
    for(const sign of [-1,1]){
      const count=sign*k===1?10:19
      const point=(j:number)=>soffit(sign,mix(sign*35.63,peak[0],j/count),v)
      for(let j=0;j<count;j++){
        const a=point(j),c=point(j+1),d=v-k*.318
        b.beam(a,c,.394,pale)
        const low=y+4.78
        g.face([a[0],low,v],[c[0],low,v],c,a,0x71a9bd)
        b.beam([a[0],low,v],a,.114,0x688695)
        b.face([a[0],low,d],[c[0],low,d],[c[0],c[1],d],[a[0],a[1],d],
          j%4===1?0x34566b:0x274557,j%5===2?.18:.074)
      }
      const base:Pt=[peak[0]-k*1.39,y+.111,v+k*.08]
      b.beam(base,under(point(.69*count),.155),.457,pale)
    }
    for(const d of [4.92,8.71,10.82])b.box(0,y+d,v,71.044,.163,.311,steel)
    for(let j=-9;j<=9;j++){
      const x=j*3.686,doors=Math.abs(j)<=3
      if(doors){
        b.box(x,y+4.224,v,3.692,1.089,.294,blue)
        b.box(x,y+3.693,v+k*.185,3.621,.077,.089,light,-.941)
        if(!j||Math.abs(j)===3)b.box(x-1.8,y+1.851,v,.205,3.711,.264,steel)
        continue
      }
      b.box(x,y+2.462,v,3.681,4.891,.322,doors?blue:steel)
      for(const side of [-1,1])b.box(x+side*.83,y+2.41,v+k*.206,1.517,4.019,.077,
        doors?0x447990:0x3b5662,doors?.549:.281)
      b.box(x-1.772,y+2.453,v+k*.313,.154,4.991,.258,alu)
      b.box(x,y+4.357,v+k*.331,3.37,.158,.174,light,-.612)
    }
    const face=v+k*.683
    if(k<0){
      for(const v of [7.137,9.561])b.box(0,y+v,face+.229,53.265,.269,.346,0x284451)
      lettering(h,'CENTRAAL STATION',0,y+8.393,face-.086,52.12,4.174,k)
      b.at(peak[0]+1.137,y+16.65,face-.39,Math.PI,()=>clock(b,0,0,0,3.068,p))
    }else{
      b.box(4.24,y+17.763,face-.133,32.273,2.833,.191,blue)
      lettering(h,'Rotterdam Centraal',4.24,y+17.774,face+.024,30.721,2.754,k)
      clock(b,6.331,y+22.983,face+.098,2.32,p)
    }
  }
  const width=72.4
  b.box(0,y+.125,-28.56,width,.223,19.683,0x9f9486)
  for(let j=-7;j<=7;j++)b.slab(j*4.376,y+.259,-36.623,.103,3.842,0xc9b5a1)
  b.box(0,y+5.064,-35.935,width,.354,2.077,alu)
  // Fluted granite reliefs at the corners of the concourse.
  for(const sign of [-1,1]){
    const x=sign*26.467
    for(let i=-4;i<=4;i++){
      const d=3.216+1.516*Math.cos(i*1.739)
      b.box(x+i*.694,y+.215+d/2,-37.026,.571,d,.854,0x827c71)
      b.box(x+i*.694,y+d,-37.256,.571,.361,1.306,0xb5a88c)
    }
  }
}

// The pedestrian passage is at street level, from Stationsplein to the
// Provenierswijk. Two walking bands flank the cores. The moving stairs
// at +x meet a glass elevator and fixed stairs on each of the platforms.
function transfer(h:Hall){
  const {b,front,rail,y,banks}=h,level=y+.25,low=-20.98,high=front+1.01
  const floor={...h,deck:level},mid=(low+high)*.5,length=high-low
  b.box(0,level-.166,mid,28.18,.332,length,0xbdb7ab)
  for(const k of [-1,1]){
    const x=k*8.76
    b.slab(x-.77,level+.008,mid,.257,length,0xe6d2a9)
    for(let i=-4;i<=4;i++){
      const u=x+i*.557
      b.box(u,rail-1.664,mid,.193,.229,length-1.63,i%2?oak:0x915b33)
    }
    for(const v of [low-7.11,high-3.91]){
      for(let j=-2;j<=2;j++){
        const u=x+j*1.256
        b.box(u,level+.477,v,.206,.951,1.37,steel)
        b.box(u,level+.973,v,.231,.083,1.36,alu)
        for(const s of sides){
          b.box(u,level+1.05,v+s*.561,.196,.08,.205,0xefcc45)
          b.box(u,level+.73,v+s*.691,.123,.084,.034,0x4beba0,-.963)
        }
      }
    }
    passengers(floor,40,x-1.044,x+1.318,-38.64,high+1.973)
  }
  for(const bank of banks){
    // Storefronts recessed between the escalator shafts.
    for(const k of sides)for(const x of [-16.334,16.334]){
      for(const d of [0,11.54]){
        if(d===0&&k<0)continue
        const z=bank+d*k,wide=d?5.92:10.17,side=Math.sign(x)
        b.box(x,level+2.02,z,6.239,4.049,wide,steel)
        for(let j=-2;j<=2;j++)b.box(x-side*3.162,level+1.774,z+j*wide/5,.109,3.264,wide/5-.127,0x517e8e,j%2?.784:.474)
        b.box(x-side*3.198,level+3.696,z,.316,.59,wide,d?blue:0xab6438)
        b.box(x-side*3.329,level+3.322,z,.312,.074,wide,light,-1.093)
      }
    }
  }
}
const sides=[-1,1]

function shed(h:Hall){
  const {b,rail,far,banks}=h,span=far+39.46
  const panes=new Batch()
  const rows=banks.length*2,depth=span/rows,count=16
  const grid=(i:number,j:number,lift=0):Pt=>{
    const u=i/count,v=j/rows
    const high=1-Math.abs(j%1-.5)*2
    return [-52.2+104.4*u,rail+13.046+.628*Math.sin(u*Math.PI)+high*1.467+lift,-19.012+v*span]
  }
  // Narrow photovoltaic strips remain opaque. Batch the clearer roof
  // glass separately from the walls to keep trains legible from above.
  for(let j=0;j<rows;j++)for(const k of [0,.5]){
    for(let i=0;i<count;i++){
      const a=grid(i,j+k),c=grid(i+1,j+k),d=grid(i+1,j+k+.5),e=grid(i,j+k+.5)
      panes.face(e,d,c,a,k?0x90b9c7:0xb1c8ce)
      if(i===0||i===count-1)b.beam(i?c:a,i?d:e,.54,pale,.457)
      if(i>0)b.beam(a,e,.129,alu)
      b.beam(a,c,k?.214:.33,k?pale:steel,.251)
      if(i>0&&i<count-1&&(i+j*2)%7!==1){
        for(let m=0;m<4;m++){
          const v=j+k+.072+m*.103
          b.face(grid(i+.041,v+.038,.049),grid(i+.959,v+.038,.049),
            grid(i+.959,v,.049),grid(i+.041,v,.049),m%2?0x416579:0x4d7185)
        }
      }
      for(const t of [.166,.333])b.beam(grid(i,j+k+t),grid(i+1,j+k+t),.092,pale)
    }
  }
  panes.add(h.p.root,roofGlass,false)
  // Each Y springs from the platform centreline. Clear every running
  // line below 7 m and the two cross-bank escalator routes.
  for(const bank of banks)for(const k of [-1,1]){
    const z=bank+k*7.019
    const row=(z+19.012)/depth,cap=grid(count/2,row)[1]-.478
    const graphite=0x4a5c61
    b.box(0,cap-.362,z,103.71,.655,.439,graphite)
    b.box(0,cap-.725,z,103.25,.13,.616,steel)
    for(let i=0;i<11;i++){
      const x=(i-5)*9.12
      b.box(x,cap-.882,z,6.481,.193,.418,light,-.64)
      const attachment=grid((x+52.2)/104.4*count,row)
      b.box(x,(cap+attachment[1])/2,z,.244,Math.abs(attachment[1]-cap)+.185,.26,pale)
    }
    for(const x of [-39.48,-9.85,38.53]){
      const foot=rail+1.023,join=rail+8.018
      b.box(x,(join+foot)/2,z,.609,join-foot,.527,graphite)
      b.box(x,foot+.294,z,.738,.59,.686,metal)
      for(const s of [-1,1]){
        b.beam([x,join-.326,z],[x+s*6.269,cap-.429,z],.603,graphite,.535)
      }
    }
  }
}

function north(h:Hall){
  const {b,g,p,front,y,rail}=h,z=front+.269,rise=rail+13.05-y
  // The glass roof folds down to the Provenierswijk entrance.
  for(let i=0;i<28;i++){
    const x=-52.2+i*104.4/28,u=x+104.4/28
    const height=rise+.624*Math.sin(i*Math.PI/28)
    const passage=Math.abs((x+u)/2)<13
    g.face([x,y+(passage?4.38:.056),z],[u,y+(passage?4.38:.056),z],[u,y+height,z],[x,y+height,z],0x79b4c7)
    b.box(x,y+height/2,z,.15,height,.224,pale)
    b.box((x+u)*.5,y+height,z,u-x+.089,.439,.376,pale)
    if(i%2===0)b.box(x,y+2.058,z+.035,.366,4.137,.327,steel)
    if(Math.abs(x)<27&&!passage){
      b.box((x+u)/2,y+2.054,z,u-x,4.029,.251,blue)
      for(const k of [-1,1])b.box((x+u)/2+k*.889,y+2.054,z+.172,1.572,3.836,.118,0x4b7c8c,.384)
    }
  }
  for(const v of [4.317,8.592,12.996])b.box(0,y+v,z,104.46,.178,.195,metal)
  b.box(0,y+4.476,z+.37,59.554,.276,1.583,0xb4c3ca)
  b.box(0,y+4.29,z+.735,59.21,.083,.174,light,-.688)
  b.box(0,y+10.55,z+.15,43.041,3.62,.27,blue)
  lettering(h,'Rotterdam Centraal',0,y+10.597,z+.322,40.47,3.487,1,true)
  clock(b,24.747,y+10.61,z+.312,2.206,p)
}

export function rotterdamHall(h:Hall){
  entrance(h)
  transfer(h)
  shed(h)
  north(h)
}

