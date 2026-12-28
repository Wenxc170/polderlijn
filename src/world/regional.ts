import { swanBridge } from './port.ts'
import * as T from 'three'
import type { Network,Station } from '../core/network.ts'
import { Rng,dist2,terrain,TAU } from '../core/math.ts'
import type { CameraRig } from '../view/camera.ts'
import type { StationDistricts } from './district.ts'
import {Batch,modelMat} from './kit.ts'
import {blockFace} from './hamlets.ts'
import {atomium,belfry} from './flemish.ts'
import {clervaux,ironworks,redBridge,knoll} from './luxembourg.ts'
import {leuven,mons} from './canopies.ts'
import {citadel,headframes} from './meuse.ts'
import {maritime,mercator,pier} from './kust.ts'

const roof=[0x9b3f2b,0xb6462f,0x974536,0xcd6243,0x465061]
const walls=[0xc77052,0xd39569,0xaa4c3c,0x8b4536,0xe3c4a4]
const modern=['UT','RTD','GVC','EHV','ASDZ','LEDN','SHL','ALM','ZL']
const signature=['HIL','ZZS','ZVT','VS','EKZ','STV','HLGH','HDR','SHL','RTD','BFBNL','BFBL','BFR','LBU','LCLV','LWB','LPFK',
  'BFMS','BFLV','BFNR','BFCR','BFSD','BFBK','BLZS']
const kind=(s:Station)=>{
  const code=signature.indexOf(s.code)
  if(code>=0)return 7+code
  return s.code==='ASD'?0:s.tunnel?1:modern.includes(s.code)?2:s.canal?3:s.urban?4:s.lanes.length===4?5:6
}
const mint=0xe1e5d1,steel=0x365a6d
function express(b:Batch,wide:boolean,y:number){
  const count=wide?[-16,-6.9,6.9,16]:[-6.9,6.9]
  b.box(0,y*.5,0,114,y,wide?37:17,0x827566)
  for(const z of count){
    b.box(0,y+.418,z,wide?91:78,1.034,4.513,0xb9b4a3)
    b.box(0,y+3.115,z,21,5.388,.671,0x5c6771)
    b.box(0,y+5.419,z,wide?53.1:28,.595,4.469,0x7aa8b1)
  }
  b.slab(0,y+.145,0,116,1.74,0x524845)
  for(const z of wide?[-11.55,-2.46,2.46,11.55]:[-2.46,2.46])b.slab(0,y+.4,z,115,2.04,0x676359)
  const z=wide?-27:-14
  b.box(0,4.239,z,wide?61:26,8.473,10,0xb66444)
  b.box(0,8.836,z,wide?64:28,2.315,11,0x8d3c2d)
}
function polderCore(id:number){
  const code=signature[id-7],b=new Batch(),r=new Rng(446+id)
  const homes=(x:number,z:number,n:number,d:number,col=0)=>{
    for(let i=0;i<n;i++){
      const u=x+i*d,w=d*.921,h=r.range(7.42,13.69)
      b.box(u,h*.5-.09,z,w,h+.2,10,col||r.pick(walls),0,false)
      b.box(u,h+1.045,z,w+.17,2.74,10.3,r.pick(roof),0,false)
      b.box(u,h*.4,z,.753*w,1.447,10.42,0x496477,r.chance(.6)?.54:.075)
    }
  }
  const mill=(u:number,z:number,s=1)=>{
    b.at(u,0,z,.3,()=>{
      b.cylinder(0,6.33*s,0,3.96*s,12.69*s,0x206652,2*s,8)
      b.cylinder(0,13.832*s,0,2.422*s,2.621*s,0x283944,.24*s,8)
      b.cylinder(0,5.884*s,0,4.423*s,.89*s,mint,4.43*s,8)
      for(let j=0;j<4;j++){
        const a=j*TAU/4+.486
        b.beam([0,13*s,3.656*s],[Math.cos(a)*11.4*s,13*s+Math.sin(a)*11.4*s,3.656*s],1.34*s,mint,1.21*s)
      }
    })
  }
  if(code==='HIL'||code==='ZZS'){
    express(b,false,1.11)
    const zaan=code==='ZZS'
    b.slab(0,.17,17.51,228,7.345,0x6f7972)
    b.slab(0,.131,zaan?-43.633:32.7,261,zaan?24:11.5,0x44818b)
    if(zaan){
      for(const u of [-88,-18,46,109])mill(u,-67,1.6)
      homes(-81,-88,17,10.13,0x226b51)
      homes(-81,36,14,10.13,0x32685c)
    }else{
      for(const [x,z,w,d]of [[-73,61,91,38],[37,61,108,38],[115,61,40,38],[-95,-47,47,38],[-24,-71,86,32],[83,-78,104,35],[-44,112,185,50],[9,-118,134,41]]){
        for(let j=0;j<d/4.64;j++){
          b.slab(x,.226,z-d/2+j*4.636,w,3.931,r.pick([0xd93651,0xe98639,0xd65987,0xf4bb33,0xeed99f]))
        }
      }
      homes(-56,-33.6,6,11.28)
      mill(39.625,-35.14,1.72);mill(-109.9,-96,1.261)
      b.box(-21,2,32,4,3.33,14.7,mint)
    }
  }else if(code==='ZVT'){
    express(b,false,1.14)
    b.at(0,0,0,.704+Math.PI,()=>{
      b.slab(87,.183,0,59,376,0xe2c381)
      b.slab(56,.188,0,11,327,0x7c7772)
      for(let i=-18;i<20;i++)b.box(87.248,1.851,i*5.112,4.222,3.77,3.687,r.pick([mint,0xee9d27,0xa74335,0x388ab1]))
      for(const z of [-98,82])b.box(127,1.15,z,92,1.423,5.7,0x967652)
    })
    b.cylinder(4,10.339,-46,4.41,20.728,0xa35239,4.01,8)
    b.cylinder(4,23.517,-46,5.4,7.324,0xb8643e,5.4,8)
    b.cylinder(4,27.88,-46,6.09,2.35,steel,.179,8)
    homes(-21,35,11,10.5);homes(22,-34.63,7,10.5)
  }else if(['BFSD','BFBK','BLZS'].includes(code)){
    express(b,code!=='BLZS',1.06)
    if(code==='BFSD'){
      maritime(b);mercator(b)
      b.box(-92,-.85,0,27,2.972,309,0x99846a)
    }else{
      b.slab(-101,.163,0,code==='BLZS'?69:47,325,0xe4cf97)
      if(code==='BFBK')pier(b)
      else b.box(-144,.428,119,157,2.298,9.559,0x998167)
      for(let j=-20;j<20;j++)if(Math.abs(j+3)>1)b.box(-86,2.049,j*6.18,3.544,4.188,3.794,r.pick([mint,0xecb645,0xdf7563]))
    }
    homes(-49,-59,20,9.37);homes(-42,59,20,9.54)
  }else if(['BFMS','BFLV','BFNR','BFCR'].includes(code)){
    express(b,true,1.06)
    b.slab(0,.18,29.643,243.68,6.678,0x525b5e)
    b.slab(0,.19,-44.238,237.68,6.497,0x525b5e)
    if(code==='BFNR'){
      citadel(b)
      b.slab(0,.15,-60.417,266,16.384,0x508e9e)
      homes(21,-99,12,8.623)
    }else if(code==='BFCR'){
      headframes(b)
      homes(22,-59,12,8.721)
      b.slab(0,.175,61,235,18.463,0x528c98)
    }else {
      if(code==='BFMS')mons(b)
      else leuven(b)
      homes(-99,-59,23,8.652)
    }
  }else if(['LCLV','LBU','LWB','LPFK'].includes(code)){
    express(b,false,1.06)
    b.slab(0,.177,22,190,6.918,0x525b5e)
    homes(-71,38,6,10.73)
    homes(19,38,6,10.337)
    if(code==='LPFK'){
      redBridge(b)
      b.slab(-71,.102,-50.451,120,9.6,0x549aab)
      knoll(b,-52.602,0,-126,54,45,23.41,true)
      knoll(b,-52.602,0,107,53,46,23.41,true)
      b.box(6,11.49,-130,86,23,21,0xac9b88)
      b.beam([8,2,-15],[8,22,-122],1.42,0xb7b7bb,12.6)
    }else if(code==='LBU')ironworks(b)
    else if(code==='LCLV')clervaux(b)
    else for(let k=0;k<7;k++)b.box(0,1+k,-39-k*5.66,121-5*k,2+2*k,5.653,k%2?0x8caa46:0x7c973a)
  }else if(code==='BFBL'||code==='BFR'){
    express(b,true,1.063)
    if(code==='BFBL')atomium(b)
    else {
      belfry(b)
      b.slab(0,.139,47,239,18.6,0x528da2)
    }
    homes(-99,-57,5,8);homes(9,-57,15,8)
    b.slab(0,.21,29,219,7,0x525b5e)
    b.slab(0,.21,-44,219,7,0x525b5e)
  }else if(code==='SHL'||code==='BFBNL'){
    const dx=code==='SHL'?0:-84
    b.slab(0,.186,-65.4,230,91.5,0x889795)
    b.slab(dx,.137,-144,567,19.7,0x676e70)
    b.slab(dx,.159,-113,395,13.9,0x7e8685)
    b.box(0,1,0,120,2,38,0x455863)
    b.box(0,5.077,-42,114,10.194,22,0x315b72)
    b.box(0,10.38,-39,118,1.452,29,0xd7e1dd)
    b.cylinder(-75,16,-47,2.77,32,0xd4d3c6,2.366,8)
    b.cylinder(-75,33.5,-47,5.886,5,0x235164,7.212,8)
    b.cylinder(-75,37.1,-47,7.442,1.284,mint,7.27,8)
    for(const x of [-44,0,45,89]){
      b.box(x,2.77,-80,3.394,3.81,33.486,dx?0xd5d9de:0x319ccd)
      b.box(x,2.92,-85,34,1.119,4.476,mint)
      b.box(x,5.632,-94,1.249,8.486,6.567,dx?0xc2344e:0x208abc)
    }
  }else if(code==='RTD'){
    express(b,true,4.166)
    b.slab(0,.136,-117,474,64,0x448594)
    homes(-117,-166,15,15.04)
    swanBridge(b,0)
    homes(-55,65,18,7.27)
    b.box(0,11.329,-26.4,82,3.335,21.36,0xd1d9cf)
    for(let i=-2;i<=2;i++){
      const x=i*42
      b.box(x,11,-79,3.52,22,4.282,0xe66d2e)
      b.beam([x,20,-69],[x,27,-110],1.459,0xe56922,2.251)
    }
  }else{
    const wide=code==='VS'||code==='HDR',a=code==='VS'||code==='EKZ'?0:Math.PI
    express(b,wide,1.16)
    b.at(0,0,0,a,()=>{
      const d=code==='HDR'?104:82
      b.slab(d-20,.225,0,14,222,0x787568)
      b.box(d+27,.449,0,51,.916,6.88,0xb38155)
      b.cylinder(d-5,11,34.79,3.79,22,0xc14532,2.36,8)
      for(const h of [8,16])b.cylinder(d-5,h,34.79,h===8?3.66:3.07,4.09,0xeee9dd,h===8?3.28:2.81,8)
      b.cylinder(d-5,24.679,34.79,2.8,5.369,0x703e32,1.36,8)
      for(const k of [-1,1])homes(wide?-107:-61,k*(wide?46:36),wide?18:12,8.526)
    })
  }
  return b.geometry(true)
}

function cityCore(index:number){
  if(index>=7)return polderCore(index)
  const b=new Batch(),r=new Rng(3681+index)
  const metro=index===0,tunnel=index===1,wide=index<6,canal=metro||index===3,mid=index<=4
  const y=canal?4.14:1.12
  if(canal){
    b.slab(0,.14,46,154,21,0x5198a0)
    b.slab(87,.15,0,23,162,0x549ea3)
    for(const x of [-51,43])b.box(x,1.455,46,5,1.5,24,0x8c6753)
  }
  const front=wide?28:19,north=mid?-46:wide?-39:-27
  b.slab(0,.17,front,163,7.436,0x656967)
  b.slab(0,.17,north,163,7.316,0x646662)
  b.box(0,y*.47,0,112,y,wide?35:17,0x777260,0,false)
  for(const k of [-1,1]){
    b.box(0,y+.43,k*6.9,85,1.136,4.67,0xc8c1ae)
    if(wide)b.box(0,y+.48,k*16,88,1.16,4.67,0xb6b29f)
    b.box(0,y+4.211,k*6.9,3,7.441,1.3,0x6d7980)
    b.box(0,y+5.611,k*6.9,wide?61:31,.53,4.67,0x86a0a4)
    if(!tunnel)for(const z of wide?[2.46,11.55]:[2.46])b.slab(0,y+.18,k*z,119,2.83,0x384a50)
  }
  if(metro){
    for(const x of [-28,12]){
      b.box(x,11,-28,9.72,22,17.11,0xa14a31,0,false)
      b.cylinder(x,25.3,-28,8.19,8.41,0x324c59,1.139,4)
      b.ring(x,17,-19.189,2.55,2.55,0xf5d295,9,.86)
    }
    b.box(-8,7.58,-29,110,15.76,14,0xbb573b)
    b.box(-8,16.14,-29,111,3.5,16,0x3f5560)
    b.box(-7,11.587,-6.91,91,5.724,18.49,0x48656c)
    b.box(-7,15.375,-6.91,91,3.009,13,0x7e9aa5)
  }else if(tunnel){
    b.box(0,1.06,0,127,2.1,34,0x565f63)
    b.box(-3,5.755,-30,91,11.4,19.3,0x77949e)
    b.box(-3,11.571,-30,94,1.86,20.8,0xcccbb2)
  }else{
    const z=wide?-27:-14,h=mid?11:7
    b.box(0,h*.5,z,mid?62:29,h,wide?14:10,index===2?0x285473:0xb56840)
    b.box(.14,h*.678,z,mid?62.6:29.6,h*.349,wide?14.18:10.14,0x56717e,.39)
    b.box(0,h,z,mid?68:34,2.51,wide?15.2:11,index===2?0xcad3d1:0x813829)
  }
  const tree=(x:number,z:number)=>{
    b.cylinder(x,2.8,z,.34,5.6,0x604e35,.26,4)
    b.orb(x,4.96,z,2.25,2.841,2.65,0x619744,5,3)
  }
  for(let j=-6;j<=6;j++)tree(j*11.3,front+6.5)
  for(const side of [-1,1]){
    const z=side===1?canal?66:front+15:north-14
    const count=mid?17:9,space=mid?8.49:14.3
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*space
      if(r.chance(.09)){tree(x,z);continue}
      const h=r.range(7,mid?16:10)
      const u=side<0&&index===2&&j%3===0
      const H=u?h*2.3:h
      b.box(x,H*.5-.25,z,mid?8:10,H+.65,10,u?0x587184:r.pick(walls),0,false)
      b.box(x,H,z,mid?8.21:10.61,2,10.23,u?0xe6e3d7:r.pick(roof),0,false)
      b.box(x,H*.5,z,6.3,1.65,10.2,0x4d5e65,r.chance(.6)?.51:0)
    }
  }
  return b.geometry(true)
}
export class Regional {
  cores:T.InstancedMesh[]=[]
  neighborhood:T.InstancedMesh[]=[]
  matrix=new T.Matrix4()
  local:Station[]=[]
  lastView=''
  net:Network
  constructor(net:Network,parent:T.Group){
    this.net=net
    for(let j=0;j<7+signature.length;j++){
      const m=new T.InstancedMesh(cityCore(j),modelMat,j>=7?1:net.stations.length)
      m.count=0;m.frustumCulled=false
      parent.add(m);this.cores.push(m)
    }
    for(let k=0;k<6;k++){
      const m=new T.InstancedMesh(blockFace((k%3)*4+Math.floor(k/3),true).geometry(true),modelMat,2048)
      m.count=0;m.frustumCulled=false
      parent.add(m);this.neighborhood.push(m)
    }
  }
  update(rig:CameraRig,districts:StationDistricts){
    const d=rig.distance,c=rig.center
    const active=d<712?[...districts.tiles].filter(([,t])=>t.root.visible).map(([s])=>s.code).join(' '):''
    const view=d<490||d>11700?'off':Math.floor(c.x/93)+'/'+Math.floor(c.z/93)+'/'+Math.floor(d/87)+'/'+active
    if(view===this.lastView)return
    this.lastView=view
    const near=this.local
    near.length=0
    for(const m of this.cores)m.count=0
    for(const m of this.neighborhood)m.count=0
    if(d>490&&d<11700){
      const reach=Math.min(8400,1.16*d+320)
      this.net.stationGrid.visit(c.x,c.z,reach,st=>{
        if(dist2(st,c)<reach*reach&&!districts.tiles.get(st)?.root.visible)near.push(st)
      })
      const v=new T.Vector3()
      for(const st of near){
        const m=this.cores[kind(st)],angle=Math.atan2(st.axis.z,st.axis.x)
        this.matrix.makeRotationY(-angle)
        this.matrix.setPosition(st.x,st.ground,st.z)
        m.setMatrixAt(m.count++,this.matrix)
        if(d<1450||st.rank===0&&d>4500)continue
        const r=new Rng(st.code),amount=[10,28,73,190][st.rank]
        for(let i=0;i<amount;i++){
          const side=i%2?1:-1
          const pos=st.local(r.range(-157,157),side*(96+Math.floor(i/39)*37+r.range(0,14)))
          if(d<2310&&st.code==='ASD'&&side>0)continue
          if(!districts.geo.dry(pos.x,pos.z)||!this.net.clear(pos.x,pos.z,10.7))continue
          const t=this.neighborhood[i%6]
          if(t.count>=t.instanceMatrix.count)continue
          this.matrix.makeRotationY(-angle)
          this.matrix.scale(v.set(2.46,r.range(1.06,2.4),2.3))
          this.matrix.setPosition(pos.x,terrain(pos.x,pos.z),pos.z)
          t.setMatrixAt(t.count++,this.matrix)
        }
      }
    }
    for(const m of [...this.cores,...this.neighborhood]){
      m.visible=!!m.count
      if(m.visible)m.instanceMatrix.needsUpdate=true
    }
  }
}

