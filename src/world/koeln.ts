// Cologne's riverfront is fitted between the two station approaches.
// Stadtbahn platforms are local street furniture, without simulated vehicles.
import * as T from 'three'
import {Batch,modelMat,labelTexture,placard,type Pt} from './kit.ts'
import {Props,car,prefab} from './props.ts'
import type {Link} from '../core/network.ts'
import {mod,smooth} from '../core/math.ts'
import {frontage} from './streetPlan.ts'
import {wohnhaus} from './germanHomes.ts'

const pi=Math.PI,steel=0x4f746b,pale=0xa3b6a4,stone=0xc5b9a3,rust=0x975340
const paint=0xf0ede1,dark=0x3a4649,asphalt=0x51575b,red=0xbf272c
const cross=192,bank=86.2
const height=(x:number)=>1.149+4.917*smooth(193,88,Math.abs(x))

const stop=232
const outside=(x:number)=>2.705*smooth(169,209,Math.abs(x))
const turnout=(x:number)=>1.642*(2*smooth(207,163,Math.abs(x))-1)
function viaduct(b:Batch,p:Props){
  const y=height
  for(let i=-52;i<52;i++){
    const x=i*5,u=x+5,h=y(x),n=y(u)
    const at=(z:number,d=0):Pt=>[x,h+d,cross+z]
    const to=(z:number,d=0):Pt=>[u,n+d,cross+z]
    const mid=Math.abs(x+2.5),raised=mid<170
    b.beam(at(0,-.667),to(0,-.667),1.23,steel,23.918)
    const l=outside(x),r=outside(u)
    b.beam(at(0,-.114),to(0,-.114),.221,asphalt,24.06+2*Math.max(l,r))
    if(mid<255)b.beam(at(0,-.032),to(0,-.032),.09,0x857e70,6.662)
    for(const k of [-1,1]){
      if(mid<255){
        for(const s of [-1,1]){
          b.beam(at(k*1.642+s*.718,.047),to(k*1.642+s*.718,.047),.113,0xa7aaa6,.092)
          if(k*x>=161&&k*x<=211){
            const a=-k*turnout(x),c=-k*turnout(u)
            b.beam(at(a+s*.718,.051),to(c+s*.718,.051),.109,0xa7aaa6,.094)
          }
        }
        b.beam(at(k*1.642,5.393),to(k*1.642,5.393),.031,dark)
        if(k*x>=161&&k*x<=211)b.beam(at(-k*turnout(x),5.395),to(-k*turnout(u),5.395),.032,dark)
      }
      b.beam(at(k*(3.36+l),.068),to(k*(3.36+r),.068),.133,kerb,.138)
      if(k===1||Math.abs(mid-212)>6)b.beam(at(k*(10.894+l),.06),to(k*(10.894+r),.06),.173,stone,2.542)
      if(i%2)b.beam(at(k*(6.538+l),.032),to(k*(6.538+r),.032),.041,paint,.116)
      if(raised){
        b.beam(at(k*12.016,-.467),to(k*12.016,-.467),.916,0x59958b,.364)
        b.beam(at(k*12.02,.092),to(k*12.02,.092),.194,pale,.517)
        b.beam(at(k*12.02,1.22),to(k*12.02,1.22),.127,steel)
        b.beam(at(k*12.02,.163),at(k*12.02,1.23),.102,steel)
      }
      if(!(i%4)&&mid<250){
        const z=k*3.54
        b.beam(at(z),at(z,6.183),.128,steel)
        b.beam(at(z,5.693),at(.12*k,5.693),.118,steel)
        b.beam(at(z,6.08),at(6.04*k,6.56),.123,steel)
        b.box(x,h+6.51,cross+6.124*k,.343,.162,.971,0xffedb2,-1.42)
      }
    }
  }
  for(const k of [-1,1]){
    for(const x of [41.2*k,119*k,164*k]){
      const h=y(x)-1.14
      b.box(x,h*.5-.48,cross,3.469,h+.96,19.27,0x7e7667)
      for(const v of [-9.636,9.636])b.cylinder(x,h*.5-.483,cross+v,1.852,h+.961,0x928776,1.726,9)
      b.box(x,h-.27,cross,4.304,.606,22.237,0xaeaa9b)
    }
    b.box(k*stop,1.342,cross+k*4.225,35,.393,2.418,stone)
    b.box(k*230,4.22,cross+k*4.267,13.681,.28,2.32,0x526970)
    b.slab(k*stop,1.551,cross+k*3.219,34.672,.163,paint)
    for(const q of [-5.85,0,5.85])b.box(230*k+q,2.827,cross+k*5.19,.147,2.835,.151,dark)
    for(let i=-4;i<5;i++)p.person(232*k+i*2.262,1.57,cross+k*(4.148+i%2*.324),k*pi/2)
    // The narrower central reservation becomes a tram halt. Cars turn
    // around the planted island instead of materialising on the bridge.
    b.box(k*226,.54,cross,109,1.037,47.86,stone)
    b.cylinder(k*260,.54,cross,19.38,1.037,stone,19.38,32)
    b.cylinder(k*260,1.079,cross,12.387,.132,asphalt,12.387,32)
    b.cylinder(k*260,1.163,cross,5.802,.17,kerb,5.802,28)
    b.cylinder(k*260,1.214,cross,5.519,.183,0x749554,5.519,28)
    p.tree(k*260,1.303,cross,8.668,'park')
    for(const side of [-1,1]){
      const z=cross+side*1.642
      b.box(k*253.721,1.945,z,.25,.334,2.462,red)
      for(const q of [-1,1])b.box(k*253.72,1.643,z+q*.718,.462,.971,.174,dark)
      b.box(k*254.86,4.164,cross+side*3.546,.135,6.217,.135,steel)
      b.box(k*254.86,6.577,cross+side*1.828,.106,.131,3.682,steel)
      for(let j=-5;j<=5;j++){
        if(side<0&&Math.abs(12+7.412*j)<6.4)continue
        p.tree(k*(224+7.412*j),1.164,cross+side*19.748,7.68,'park')
      }
    }
    const sign=labelTexture(512,72,g=>{
      g.fillStyle='#14304b';g.fillRect(0,0,512,72)
      g.fillStyle='#fff';g.fillRect(0,64,512,8)
      g.font='bold 45px Arial';g.textAlign='center'
      g.fillText(k>0?'Deutzer Freiheit':'Heumarkt',256,48,491)
    })
    b.box(230*k,5.014,cross+k*4.267,7.091,1.034,.222,dark)
    for(const side of [-1,1])placard(p.root,sign,230*k,5.014,cross+k*4.267+side*.12,7.023,.989,side>0?0:pi)
  }
}
const kerb=0xb9b8b4

// Red, ochre and mint gables on the old fish market, with the four
// corner turrets and central crossing tower of Groß St. Martin behind.
function fischmarkt(b:Batch,p:Props){
  b.box(-159,.7,129,118,.929,70,stone)
  const slate=0x3e515b,wall=0xceba98
  b.at(-163,1.119,132,0,()=>{
    b.box(0,6.598,0,35.69,13.2,12.795,wall)
    b.box(0,5.22,0,19.107,10.44,23.328,wall)
    for(const k of [-1,1]){
      b.face([-18,13,k*7],[18,13,k*7],[18,18,0],[-18,18,0],slate)
      b.face([k*17.84,13,6.45],[k*17.84,13,-6.45],[k*17.84,18,0],null,wall)
      b.cylinder(6,5.827,k*10.016,4.594,11.652,wall,4.594,12)
      b.cylinder(6,13.418,k*10.016,4.913,3.589,slate,.113,12)
      for(let i=-4;i<=3;i++){
        b.box(4.077*i,7.117,k*6.416,.724,11.892,.673,0xbeaa89)
        b.box(4.077*i+1.852,8.635,k*6.43,1.298,4.013,.176,dark,.314)
      }
    }
    b.box(5.836,18,0,12.525,36,12.525,wall)
    for(const y of [17,24,31.31,35.64])b.box(5.836,y,0,13.21,.551,13.21,0x958064)
    for(let k=0;k<4;k++)b.at(5.836,0,0,k*pi/2,()=>{
      for(const u of [-3.485,-1.164,1.164,3.485]){
        b.panel(u,27.475,6.293,1.404,3.519,dark,.215)
        b.panel(u,33.419,6.293,.912,1.951,dark)
      }
      b.face([-6.887,36,6.887],[6.887,36,6.887],[0,49.829,0],null,slate)
      b.cylinder(6.06,29.43,6.06,1.734,21.62,wall,1.734,8)
      b.cylinder(6.06,43.09,6.06,1.922,6.382,slate,.035,8)
      b.cylinder(6.06,38.041,6.06,1.836,.564,0x968361,1.836,8)
    })
    b.box(5.836,50.34,0,.167,3.018,.167,0xb99a4c)
    b.box(5.836,51,0,1.723,.178,.167,0xb99a4c)
  })
  const facades=[0xc47758,0xf0c669,0xb7d0c8,0xd7b081,0xad6c5a,0xe9c4b0]
  for(let i=0;i<facades.length;i++){
    const z=109.5+i*8.028,h=10.63+(i%3)*1.508
    b.at(-124.65,1.175,z,-pi/2,()=>{
      const c=facades[i]
      b.box(0,h/2,0,7.985,h,12.066,c)
      for(const k of [-1,1]){
        b.face([k*4.08,h,-6.26],[k*4.08,h,6.26],[0,h+5.492,6.26],[0,h+5.492,-6.26],i%2?slate:rust)
        b.face([-3.987,h,k*6.02],[3.987,h,k*6.02],[0,h+5.492,k*6.02],null,c)
      }
      for(let j=0;j<3;j++)for(let n=-1;n<=1;n++){
        const u=n*2.269,y=2.003+j*(h-2.226)/3
        b.panel(u,y,6.045,1.369,2.153,paint)
        b.panel(u,y,6.066,1.071,1.926,0x354852,.332+(i+j)%2*.427)
        b.panel(u,y,6.079,.064,1.928,paint)
      }
      b.panel(0,h+1.269,6.075,1.329,1.829,dark,.437)
      b.beam([0,3.69,6.129],[0,3.033,7.913],.11,i%2?red:0xf3cd74,7.416)
    })
    b.cylinder(-108.8,2.464,z,.097,2.614,0x75584d,.097,6)
    b.cylinder(-108.8,3.91,z,2.643,.732,i%2?0xeac691:0xae4635,.478,8)
    b.cylinder(-108.8,2.079,z,1.213,.181,0x665645,1.213,8)
    p.person(-106.491,1.18,z+.47,.275)
    p.person(-114.67,1.18,z-1.179,2.19)
  }
  // Right bank, Deutz, a modern glazed hotel and observation tower.
  b.box(167,.646,130,119,.994,60,0xbcb6a5)
  b.cylinder(128,19.681,127,12.291,37.16,0x5d8791,12.291,20,.146)
  for(let i=0;i<12;i++)b.cylinder(128,4.415+3.028*i,127,12.558,.563,0xb7c9c6,12.558,20)
  for(let i=0;i<16;i++)b.at(128,1,127,pi*i/8,()=>{
    const v=i%4
    b.box(0,18.716,12.275,.264,37.929,.325,0xc3cfce)
    b.panel(0,8.193+6.052*v,12.36,2.98,2.297,0x3f6576,.41)
  })
  b.cylinder(128,38.571,127,12.853,1.277,0xd6dacd,12.853,20)
  b.cylinder(128,39.932,127,8.963,2.43,0x80999a,8.963,20)
  for(const k of [-1,1])for(let i=0;i<5;i++){
    const x=k<0?-203-i*13.74:162+i*13.74
    p.place('de:'+(4+i%4),()=>wohnhaus(4+i%4),x,1.112,146,0,1,.868+i*.043,1)
  }
}

function ufer(b:Batch,p:Props,e:Link,ox:number,oz:number){
  for(const k of [-1,1]){
    const x=bank*k,quay=k*72.9
    b.box(quay,.249,9,17.949,1.877,331.2,0xbab8a4)
    b.box(64.17*k,.074,9,.72,2.362,332,0x8c8170)
    b.box(64.17*k,1.171,9,1.142,.176,332,0xe0d6c7)
    b.box(x,.823,12.5,10.593,.536,313.593,0xbfb5a3)
    b.slab(x,1.164,12.5,6.548,309.548,asphalt)
    b.slab(k*78.754,1.217,0,2.473,322.3,0x99574d)
    for(let j=-15;j<=18;j++)b.slab(x,1.188,j*8.705,.165,3.402,paint)
    for(let i=-13;i<=13;i++){
      const z=12*i+3
      b.cylinder(64.631*k,1.582,z,.176,.746,dark,.214,6)
      if(Math.abs(z)>11&&Math.abs(z+31)>12){
        p.tree(k*76.342,1.192,z,5.736+i%3*.752,'poplar')
        p.lamp(k*68.982,1.19,z)
        if(i%3===1)for(let n=0;n<3;n++)b.box(70.39*k,1.67+n*.097,z,1.365,.129,2.797,0x8c684f)
      }
      p.person(k*(67.211+(i%3)*.737),1.199,z+1.662,k*pi/2)
    }
    // The end point uses the exact station basis and the forecourt of
    // the extra S-Bahn pair, including the yaw of the western bank.
    const st=k<0?e.a:e.b,{front,rear}=frontage(st)
    for(const z of [front,rear]){
      const a=st.local(k*76,z),px=a.x-ox,pz=a.z-oz
      const dz=(x-px)*st.axis.z/st.axis.x
      b.beam([px,1.051,pz],[x,1.051,pz+dz],.31,stone,12.354)
      b.beam([px,1.154,pz],[x,1.154,pz+dz],.156,asphalt,6.425)
      for(let n=-3;n<=3;n++)b.slab(x+k*5.162,1.256,pz+dz+n*.869,1.982,.417,paint)
    }
    for(const dir of [-1,1]){
      const outlet=dir<0?-139:164
      const to=dir<0?141:212
      const mid=(to+bank)*.5*k
      b.box(mid,.681,outlet,to-bank+10.537,.969,10.57,stone)
      b.slab(mid,1.251,outlet,to-bank+6.552,6.552,asphalt)
      if(dir>0){
        b.box(k*to,.824,174,10.643,.671,25.471,stone)
        b.slab(k*to,1.264,175.348,6.572,25.113,asphalt)
        for(let j=-3;j<=3;j++)b.slab(k*to+j*.834,1.277,180.429,.417,1.785,paint)
      }else{
        b.cylinder(k*to,1.043,outlet,6.926,.288,stone,6.926,16)
        b.cylinder(k*to,1.142,outlet,5.067,.244,asphalt,5.067,16)
        p.tree(k*to,1.26,outlet,8.23)
        b.cylinder(k*to,1.243,outlet,1.707,.24,0x879b56,1.707,12)
      }
    }
    p.traffic(-143,164,-x,1.213,pi/2,5,false,true)
    p.cycle(-149,152,-k*78.754,1.238,pi/2,6)
  }
}

export function koelnerUfer(parent:T.Group,e:Link){
  const root=new T.Group(),b=new Batch(),p=new Props(root,'Koeln')
  const x=(e.a.x+e.b.x)*.5,z=(e.a.z+e.b.z)*.5
  root.position.set(x,0,z);parent.add(root)
  ufer(b,p,e,x,z)
  viaduct(b,p)
  fischmarkt(b,p)
  b.add(root);p.complete()
  const cars=[0,1,3,5].map(id=>{
    const m=new T.InstancedMesh(prefab('da'+id,()=>car(id,true)),modelMat,10)
    m.receiveShadow=m.castShadow=true
    m.boundingSphere=new T.Sphere(new T.Vector3(0,3,cross),279)
    root.add(m)
    return m
  })
  const M=new T.Matrix4(),rotation=new T.Euler()
  return (time:number)=>{
    p.move(time,1)
    for(let id=0;id<4;id++){
      const mesh=cars[id]
      for(let n=0;n<10;n++){
        const lane=n%2,slot=id+(n>>1)*4
        const radius=4.917+lane*3.012+outside(260),half=520+pi*radius
        const phase=mod(time*(lane?9.347:12.631)+(slot+lane*.438)*half/10+6*Math.sin(slot*2.715),half*2)
        const dir=phase<half?1:-1,u=phase%half
        const bend=Math.max(0,(u-520)/radius)
        const x=dir*(bend?260+radius*Math.sin(bend):u-260)
        const shift=bend?radius*Math.cos(bend):4.917+lane*3.012+outside(x)
        const grade=dir*Math.atan2(height(x+1)-height(x-1),2)
        const curve=bend||-Math.atan2(outside(x+1)-outside(x-1),2)
        M.makeRotationFromEuler(rotation.set(0,(dir<0?pi:0)+curve,grade,'YZX'))
        M.setPosition(x,height(x)+.043,cross+dir*shift)
        mesh.setMatrixAt(n,M)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
