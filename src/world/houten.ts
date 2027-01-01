import type {Station} from '../core/network.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import {bicycle,type Props} from './props.ts'
import {stands} from './studentCities.ts'
import {frontage} from './streetPlan.ts'

const chalk=0xe2e6e2,beam=0x556b75,aluminium=0xadbbbf,stone=0xb8b3a9,glass=0x86bac1
const sides=[-1,1],pi=Math.PI

// Seven transverse steel frames carry the canopy above the island and
// hold the edge screens. The ties cross *above* all four contact wires.
function stationRoof(b:Batch,y:number,r:number,gl?:Batch){
  const arch=(z:number)=>y+9.394-.01181*z*z
  for(let j=-3;j<=3;j++){
    const x=j*8.167
    for(const k of sides){
      const z=k*(r+.287)
      b.beam([x,y-.677,z],[x,y+7.291,z+k*.608],.442,chalk,.396)
      b.beam([x,y+.057,z],[x+1.786,y+3.726,z+k*.302],.173,beam)
      const pt=(i:number):Pt=>[x,arch(z*i/4),z*i/4]
      for(let i=0;i<4;i++)b.beam(pt(i),pt(i+1),.421,chalk,.239)
      b.beam(pt(4),[x,y+7.263,z+k*.604],.316,beam)
      b.beam([x,arch(k*3.137),3.137*k],[x,y+6.576,3.137*k],.114,beam)
      if(gl){
        b.beam([x,y+7.118,z],[x,y+10.337,z+k*.261],.181,chalk)
        b.beam([x,y+10.349,z+k*.265],pt(2),.071,beam)
      }
    }
  }
  for(const k of sides){
    const z=k*r
    if(gl){
      gl.box(0,y+2.89,z,86.678,5.973,.158,glass)
      gl.beam([0,y+6.8,.049*k],[0,y+6.521,k*3.942],.102,glass,52.05)
      for(let j=-21;j<=21;j++)b.box(j*2.035,y+2.903,z,.089,6.307,.131,beam)
      for(const h of [1.846,2.026,2.211])b.box(0,y+h,z,86.4,.074,.184,chalk)
      for(let j=-12;j<=12;j++)b.beam([j*2.057,y+6.821,0],[j*2.057,y+6.563,3.94*k],.119,beam,.093)
    }else{
      b.box(0,y+1.104,z,86.68,2.347,.163,0x9bada8)
      b.box(0,y+6.623,1.967*k,52.167,.236,3.934,glass)
    }
    b.box(0,y+5.964,z,86.68,.169,.203,beam)
    b.box(0,y+6.573,3.943*k,52.372,.367,.244,beam)
    b.box(0,y+6.412,3.177*k,51.984,.131,.137,0xfff5ca,-.783)
    b.box(0,y+6.864,.416*k,52.093,.171,.844,chalk)
  }
}

function castellumRoof(b:Batch,y:number,gl?:Batch){
  for(const k of sides){
    const v=k*13.788
    b.box(0,y+.416,v,89.137,1.072,.185,0x964836)
    for(let j=-12;j<=12;j++)b.box(j*3.644,y+1.065,v,.097,1.262,.143,beam)
    b.box(0,y+1.69,v,87.488,.124,.15,aluminium)
    b.beam([0,y+5.151,.034*k],[0,y+5.911,3.292*k],.247,chalk,33.395)
    b.box(0,y+5.879,3.34*k,33.573,.32,.16,beam)
    b.box(0,y+4.867,.881*k,33.191,.157,.142,0xffefb9,-.623)
    if(gl)gl.box(k*9.324,y+2.688,0,3.226,3.137,.125,glass)
  }
  for(const j of [-2,-1,1,2]){
    const x=j*6.812
    b.box(x,y+3.095,0,.321,4.113,.317,beam)
    for(const k of sides)b.beam([x,y+4.072,0],[x,y+5.748,k*3.153],.212,beam)
  }
}
function transferSign(b:Batch,p:Props,x:number,y:number,z:number,k:number,name:string){
  const t=labelTexture(768,96,c=>{
    c.fillStyle='#123a69';c.fillRect(0,0,768,96)
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold 67px Arial';c.fillStyle='#fff5db';c.fillText(name,384,50,753)
  })
  b.box(x,y,z,9.76,1.337,.203,beam)
  placard(p.root,t,x,y,z+k*.112,9.539,1.211,k>0?0:pi)
}

export function houtenDeck(st:Station,b:Batch,r:number,p?:Props,gl?:Batch){
  const y=st.ground+.246,high=st.y-1.145-y,main=st.code==='HTN'
  if(main)stationRoof(b,st.y,r,gl)
  else castellumRoof(b,st.y,gl)
  for(const k of sides){
    const x=29.214*k,d=2*r-.585
    b.box(x,y-.201,0,33.277,.388,d,stone)
    for(const s of sides){
      const z=s*(r-.811)
      if(gl)gl.box(x,y+high*.488,z,31.415,high*.967,.097,glass)
      b.box(x,y+.34,z,31.674,.758,.235,main?0x829aac:0x964836)
      b.box(x,y+high-.313,z,31.674,.626,.316,main?0x537986:0x843325)
      if(!p)continue
      for(let i=-5;i<=5;i++)b.box(x+i*3.124,y+high*.5,z,.097,high,.164,beam)
      transferSign(b,p,x,y+high-.777,z+s*.191,s,'P   ·   Fietsenstalling')
    }
    if(!p)continue
    for(const dx of [-7.647,7.647])for(const z of [-7.981,-2.582,2.582,7.981]){
      stands(b,p,x+dx,y,z,main?18:13,main)
    }
    b.box(k*12.535,y+high-.42,0,.166,.78,d,main?0x5d8293:0x924335)
    for(let i=-4;i<=4;i++){
      const z=2.515*i
      if(i!==2&&i!==-2)b.box(k*12.517,y+1.642,z,.168,3.25,2.493,main?0x81aaa9:0xb56a51)
      b.box(k*12.445,y+high-.844,z,.174,.139,2.428,0xfff5cf,-1.02)
    }
    for(const z of [-5.065,5.065]){
      b.slab(k*15.223,y+.014,z,7.026,2.03,0xaa896c)
      p.person(k*13.791,y+.024,z,.36)
    }
  }
  if(!p)return
  for(const k of sides){
    transferSign(b,p,1.387,y+high-.534,k*(r+.259),k,main?'Houten   ·   Onderdoor':'Houten Castellum')
    for(let i=0;i<5;i++)p.person(9.867+1.065*Math.sin(i*1.46+k),y+.013,k*(2.337+i*1.978),k*1.61)
    const z=k*9.63
    b.box(-.42,y+.607,z,4.378,.257,.746,0x91583d)
    for(const s of sides)b.box(-.42+s*1.827,y+.286,z,.194,.559,.677,beam)
    b.box(-.42,y+1.012,z+.339*k,4.378,.621,.148,0xaf7b4b)
  }
}

export function houtenSquare(st:Station,b:Batch,p?:Props){
  const {front,rear}=frontage(st),y=st.ground,mid=(front+rear)/2
  const main=st.code==='HTN',red=0xa35746
  for(const [z,k] of [[rear,-1],[front,1]]){
    const far=z-6.126*k,near=k*14.102
    b.box(0,y+.042,(near+far)/2,87.998,.347,Math.abs(far-near),0xc6bfaf)
    b.slab(-8.728,y+.189,z,4.821,6.411,red)
    for(const i of [-1,1]){
      b.slab(-8.728,y+.262,z+i*4.727,4.824,3.235,red)
      for(let j=-3;j<=3;j++)b.slab(-8.728+i*2.441,y+.207,z+j*.908,.249,.394,chalk)
    }
    for(let i=-4;i<5;i++)b.slab(5.939,y+.176,z+i*.675,4.596,.416,chalk)
    const u=z+11.754*k
    b.box(0,y+.012,u,152.883,.328,11.47,stone)
    b.slab(-8.728,y+.218,u,4.859,11.48,red)
    b.slab(-4.444,y+.188,z+k*14.216,139.447,3.41,red)
    for(let i=-4;i<=4;i++){
      if(!i)continue
      const x=i*(main?16.763:16.337)
      const h=(main?11.726:9.041)+3.128*Math.cos(i*3.17+k),axis=u+k*11.465
      const facade=main?(i%2?0xb88465:0xe0d5b7):i%3?0x9b4c37:0xb15b48
      b.box(x,y+h/2,axis,14.681,h,10.833,facade,0,false)
      b.box(x,y+h,axis,14.998,.311,11.138,main?aluminium:0x654d43)
      b.box(x,y+1.674,axis-k*5.367,12.997,2.913,.238,0x43636a,.321)
      b.box(x,y+3.245,axis-k*5.71,13.746,.302,1.882,chalk)
      for(let f=4.785;f<h-.903;f+=2.838){
        for(let j=-2;j<=2;j++)b.box(x+j*2.615,y+f,axis,1.584,1.828,10.954,0x465662,(i+j)%3?.181:.727)
      }
      if(!p)continue
      p.tree(x+3.435,y+.158,z+k*8.189,5.772+.527*Math.cos(i),i%3?'park':'pink')
      p.lamp(x-1.344,y+.185,z+k*8.841)
      p.person(x-3.641,y+.18,z+k*10.613,.714*i)
    }
    if(!p)continue
    for(const s of sides){
      const x=s*31.957,v=far-k*3.96
      b.box(x,y+.341,v,12.554,.321,3.484,0x7d895e)
      for(let j=-1;j<=1;j++)p.tree(x+j*4.741,y+.451,v,4.388+.664*s,'park')
    }
  }
  b.slab(-8.728,y+.284,mid,4.864,front-rear-12.34,red)
  for(let z=rear+6.459;z<front-6.44;z+=2.316)b.slab(-8.728,y+.306,z,.085,1.092,chalk)
  if(!p)return
  for(let i=0;i<7;i++){
    const k=i%2?1:-1,id=i%6
    p.animate('bike'+id,()=>bicycle(id,true),rear-14.226,front+14.22,8.728+.782*k,y+.32,pi/2,k*(3.54+.197*(i%3)),11.234*i)
  }
  if(main){
    for(const x of [-25,25]){
      b.box(x,y+.328,rear+17.175,13.539,.313,3.584,0x879650)
      for(let k=-1;k<=1;k++)p.tree(x+k*4.13,y+.487,rear+17.187,5.338,'park')
    }
  }
}
