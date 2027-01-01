import {Batch,type Pt} from './kit.ts'
import {CurtainWall} from './curtainWall.ts'
import type {Props} from './props.ts'
import type {Station} from '../core/network.ts'

// Model-scale landmarks. Keep the middle of the long pedestrian axis
// clear and connect the two diagonal S-Bahn exits across the roof.
const pi=Math.PI,slate=0x43525b,light=0xe0dfd2,steel=0x526875,red=0x9c4935
function ostend(b:Batch,p:Props|undefined,y:number){
  const wall=new CurtainWall(b,!!p)
  // Grossmarkthalle. Its low concrete shells are seen best from above.
  b.box(0,y+3.532,-11.214,49.84,7.064,9.21,red)
  for(const s of [-1,1]){
    b.box(s*24.45,y+4.549,-11.214,5.23,9.123,10.012,red)
    b.box(s*24.45,y+9.242,-11.214,5.419,.315,10.187,slate)
    b.box(0,y+3.539,-11.214+s*4.62,43.82,5.396,.248,0x5a777c,.237)
    if(!p)continue
    for(let j=-15;j<=15;j++)b.box(j*1.41,y+3.819,-11.214+s*4.778,.147,6.417,.183,light)
    for(let i=0;i<6;i++){
      b.box(s*24.45,y+1.31+i*1.318,-11.214,3.05,.83,10.108,0x493736,.285)
      b.box(0,y+1.347+i*.916,-11.214+s*4.759,43.87,.112,.119,0xa59883)
    }
  }
  for(let j=-7;j<=7;j++){
    const shell=(i:number,k:number):Pt=>[j*2.915+1.4575*Math.sin(pi*i/5-pi*.5),y+7.074+.881*Math.sin(pi*i/5),-11.21+k*4.866]
    for(let i=0;i<5;i++)b.face(shell(i,1),shell(i+1,1),shell(i+1,-1),shell(i,-1),light)
  }
  // The bank's two inclined slabs twist around a steel-framed atrium.
  const high=y+49.68
  wall.wing([[-5,2.87,high],[4.62,2.87,high],[5.99,-6.88,high+2.11],[-6.28,-6.88,high+2.11]],y+.03)
  for(const k of [-1,1]){
    const h=k<0?54.6:48.14
    const corner=(j:number,f:number):Pt=>{
      const out=j===0||j===3
      const x=out?15.12-f*1.869:3.269+f*1.12
      const z=j<2?5.316:-6.316
      return [k*x,y+h*f,z+(out?2.671:-.542)*k*(2*f-1)]
    }
    const slices=p?12:1
    for(let j=0;j<4;j++){
      const l=(j+1)%4
      for(let i=0;i<slices;i++){
        const f=i/slices,t=(i+1)/slices
        const a=corner(j,f),c=corner(l,f),d=corner(l,t),e=corner(j,t)
        wall.glass.face(a,c,d,e,i%4===1?0x7c9fac:0x578499,p&&i%7===3?.171:0)
        b.beam(a,c,.186,0x98aba8)
        if(p)for(const v of [.391,.681]){
          const at=(q:Pt,r:Pt):Pt=>[q[0]+v*(r[0]-q[0]),q[1]+v*(r[1]-q[1]),q[2]+v*(r[2]-q[2])]
          b.beam(at(a,e),at(c,d),.084,0xbac8c1)
        }
        if(p&&j!==1)for(let m=1;m<=6;m++){
          const u=m/7
          b.beam([a[0]+(c[0]-a[0])*u,a[1],a[2]+(c[2]-a[2])*u],
            [e[0]+(d[0]-e[0])*u,e[1],e[2]+(d[2]-e[2])*u],.127,0x99aeb1)
        }
      }
      b.beam(corner(j,0),corner(j,1),.255,light)
    }
    b.face(corner(0,1),corner(1,1),corner(2,1),corner(3,1),0x8a999c)
    if(p)for(let n=0;n<3;n++){
      const a=y+5.1+n*13.02
      b.beam([-4.163*k,a,3.157],[4.163*k,a+13.04,3.157],.341,0xb2c7c9)
      b.box(0,a,3.148,8.504,.523,.693,0xacc7cb)
    }
  }
  b.box(0,y+1.89,5.266,8.392,3.742,3.37,slate)
  b.box(0,y+3.894,6.064,10.091,.311,4.878,light)
  if(p)wall.add(p.root)
}

function gasteig(b:Batch,p:Props|undefined,y:number){
  // The red, staggered halls and the little brass fountain in Haidhausen.
  for(const [x,z,w,d,h] of [[-12,-9.47,19,13,18.8],[-1,-10,13,13,14.35],[11,-8.66,14.63,11,11.91],[-16,-3.56,13,7,8.57],[2,-3.8,14.75,9,7.59]]){
    b.box(x,y+h/2,z,w,h,d,red)
    b.box(x,y+h+.144,z,w+.421,.342,d+.38,slate)
    b.box(x,y+h-.535,z+d/2,w+.181,.129,.253,0xc98355)
    for(const k of [-1,1])b.box(x+k*w*.37,y+h*.5,z+d*.5,1.117,h-.443,.33,0x914432)
    if(!p)continue
    for(let j=-2;j<=2;j++){
      const u=x+j*w*.14
      b.box(u,y+h*.763,z+d/2,.947,h*.286,.148,0x372f2a,.237)
      b.box(u,y+h*.763,z+d/2+.091,.991,.104,.159,0xb4815c)
      if(h>10)b.box(u,y+h*.403,z+d/2,.793,h*.264,.152,0x633f35,.473)
    }
    for(let i=0;i<h-1.37;i+=1.347)b.box(x,y+.67+i,z+d*.5,w-.105,.073,.074,0xad6145)
    b.box(x,y+h*.581,z,w+.205,.211,d+.351,0x713930)
  }
  b.box(-7.325,y+3.051,-.25,4.26,6.456,3.731,0x3e6064,.315)
  for(let i=-2;i<=2;i++)b.box(-7.325+.958*i,y+3.075,1.653,.104,6.312,.166,slate)
  b.box(-7.33,y+6.244,1,6.132,.247,3.749,slate)
  b.box(-7.33,y+2.897,1,6.132,.273,3.749,light)
  const gold=0xe8ac43
  b.at(13.173,y,8.872,0,()=>{
    b.cylinder(0,.269,0,4.134,.532,0x97958a,4.204,24)
    b.cylinder(0,.532,0,3.839,.111,0x5b9899,3.825,24,.178)
    b.cylinder(-1,2.934,0,.348,4.918,gold,.507,16)
    b.cylinder(-1,5.549,0,.507,1.022,gold,1.186,16)
    b.cylinder(-1,6.279,0,1.186,.446,gold,2.042,20)
    b.cylinder(-1,6.502,0,1.82,.039,0x91621a,1.949,20)
    if(!p)return
    for(let i=0;i<3;i++){
      const x=.127+i*.674
      b.box(x,2.392,0,.359,2.798,.408,0xcc852a)
      b.cylinder(x,3.963,0,.221,.174,light)
      b.beam([x,3.848,0],[x,3.51,0],.093,gold)
    }
    for(const s of [-1,1]){
      const pt=(i:number):Pt=>[.017+2.553*Math.cos(i*pi/11),1.431+1.124*Math.sin(i*pi/11),s*.437]
      for(let i=0;i<22;i++)b.beam(pt(i),pt(i+1),.283,gold)
      for(let n=-2;n<=2;n++)b.beam([n,1.074,2.503*s],[n*.68,1.613,1.736*s],.071,0xddfbfa,.091,-.23)
    }
  })
}

function frontages(b:Batch,p:Props|undefined,y:number,offenbach:boolean){
  if(offenbach){
    const wall=new CurtainWall(b,!!p),h=y+18.81
    wall.wing([[-18,-4,h],[8,-4,h],[15,-10,h],[9,-17,h],[-18,-17,h]],y+.019)
    b.box(-5,y+3.748,-2.621,28.55,.481,4.327,light)
    for(let j=-2;j<=2;j++)b.cylinder(-5+j*6,y+1.914,-1.173,.247,3.846,light)
    for(let i=0;i<3;i++)b.box(-4,h+.488,-8-i*3,17.61,1.122,2.273,slate)
    b.box(-3,h+1.151,-11,12.162,.171,9.729,steel)
    if(p)wall.add(p.root)
    return
  }
  for(let i=-2;i<=2;i++){
    const x=i*9.42-2.705,h=12.881+Math.cos(8.867*i)*1.336
    const color=[0xcf9c69,0xb45a3e,0xc2b096,0xdbbd88,0xb88062][i+2]
    b.box(x,y+h/2,-9.723,9.369,h,12.151,color)
    b.box(x,y+h,-9.723,9.495,.359,12.671,light)
    b.extrudeX(x-4.728,x+4.728,[[y+h+.15,-15.972],[y+h+3.218,-9.723],[y+h+.15,-3.413]],i%2?0x844735:slate)
    if(p){
      for(const k of [-1,1]){
        const z=-9.723+6.135*k
        b.box(x,y+1.624,z,8.141,3.277,.146,slate,.338)
        b.box(x,y+3.294,z+k*.385,8.944,.212,1.467,i%2?0x447957:0x943d36)
        for(let j=0;j<3;j++)for(let a=-1;a<=1;a++){
          const v=y+4.771+j*(h-4.913)/2.54
          b.box(x+a*2.456,v,z,1.342,1.711,.111,slate,Math.sin(j+a*3+i*6)>.67?.576:.137)
          b.box(x+a*2.456,v-.885,z,1.689,.191,.316,light)
        }
      }
    }
  }
}
export function cityDeck(st:Station,b:Batch,p:Props|undefined,y:number){
  const code=st.code
  if(code==='DFOST')ostend(b,p,y)
  else if(code==='DMRP')gasteig(b,p,y)
  else if(code==='DTSS'||code==='DFOKL')frontages(b,p,y,code==='DFOKL')
  else return false
  b.slab(0,y+.028,12.003,110.6,3.617,0xbeb6a5)
  if(!p)return true
  for(let j=-6;j<=6;j++){
    const x=j*7.543
    b.slab(x,y+.041,12.003,.103,3.51,light)
    p.person(x+.64,y+.056,12.006+Math.sin(j*4.916),j*pi+.198)
    if(Math.abs(x)<32.1)continue
    for(const s of [-1,1]){
      b.box(x,y+.22,s*6.536,5.919,.451,3.71,0xb9aba0)
      b.slab(x,y+.452,s*6.536,5.73,3.481,0x809452)
      p.tree(x,y+.445,s*6.536,5.3+Math.sin(j),s*j===-5?'pink':'park')
      b.box(x,y+.467,s*8.616,3.971,.182,.677,0x965733)
    }
  }
  for(const k of [-1,1]){
    p.lamp(k*25.904,y,k*8.916)
    b.slab(k*30.372,y+.03,0,3.448,34.392,0xbfb8a7)
    for(let j=-4;j<=4;j++)p.person(k*30.448+.528*Math.sin(j*4),y+.049,j*3.641,k*pi/2)
    for(let j=0;j<5;j++){
      const x=k*(16.417+j*1.449)
      b.box(x,y+.361,16.793,.113,.713,1.474,steel)
      b.ring(x,y+.417,16.335,.413,.082,0x333942,10)
      b.ring(x+.958,y+.417,16.335,.413,.082,0x333942,10)
      b.beam([x,y+.471,16.335],[x+.743,y+.866,16.335],.091,j%2?0xad4131:0x1f4b6b)
      b.beam([x+.958,y+.421,16.335],[x+.733,y+1.077,16.335],.072,steel)
    }
  }
  if(code==='DFOST')for(let j=0;j<7;j++)p.person(j-3.42,y+.037,8.323+.441*Math.sin(j*2.671),j)
  return true
}
