import * as T from 'three'
import type {Station} from '../core/network.ts'
import {wells,plaque} from './foyer.ts'
import {perforatedSlab} from './berlin.ts'
import {CurtainWall} from './curtainWall.ts'
import { Batch,labelTexture,placard,type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { clock,gothic } from './architecture.ts'
import { stands,wayfinding } from './studentCities.ts'

const blue=0x145a95,white=0xf2f1e9,steel=0x456070,brass=0xbaa176

// A miniature canal plan on an elliptical barrel vault. UVs span every
// rib continuously. Both curved end windows reveal the blue ceiling.
function chart(p:Props,z:number){
  const paper=labelTexture(1024,512,g=>{
    g.fillStyle='#e5ece7'
    g.fillRect(0,0,1024,512)
    g.save()
    g.translate(512,256)
    g.rotate(-.153)
    const path=(points:number[][],colour:string,width:number)=>{
      g.beginPath()
      for(const [x,y] of points)g.lineTo(x,y)
      g.strokeStyle=colour;g.lineWidth=width;g.stroke()
    }
    for(let k=-18;k<19;k++)path([[k*44-134,389],[k*44+140,-389]],'#829eaa',1.84)
    for(let k=-15;k<16;k++)path([[-702,k*43],[761,k*43+91]],'#829eaa',1.722)
    const ring=[[-417,-129],[-373,-204],[-220,-209],[-191,-229],[85,-170],[273,-155],[439,-95],[394,-54],
      [392,65],[420,88],[342,124],[316,173],[-208,192],[-407,93],[-407,35],[-449,23],[-411,-67],[-417,-129]]
    g.fillStyle='#e6e7d7'
    path(ring,'#284f70',25);g.fill()
    path(ring,'#5982a1',12)
    g.save();g.clip()
    for(let i=-8;i<=8;i++)for(let j=-4;j<4;j++){
      g.fillStyle=(i+j)%5?'#426d97':'#8bada8'
      g.fillRect(i*55+9,j*47+7,38,33)
      g.strokeStyle='#f0f2ea'
      g.lineWidth=1.43
      for(let t=0;t<5;t++)g.strokeRect(i*55+10+t*7.4,j*47+8,6,29)
    }
    for(let i=-4;i<=4;i++)path([[i*110,-250],[i*110-8,220]],'#386785',8)
    for(let k=-2;k<=2;k++)path([[-480,k*92],[450,k*92+2]],'#446b86',6)
    for(let k=-3;k<=3;k++)for(let j=-1;j<=1;j++)g.fillRect(k*110-14,j*90+18,22,7)
    g.restore()
    path([[-743,12],[-523,54],[-475,55],[-405,90]],'#2c638e',17)
    path([[410,81],[615,92]],'#2c638e',14)
    g.fillStyle='#f0eee6';g.fillRect(-134,-52,268,101)
    g.strokeStyle='#204762';g.lineWidth=6;g.strokeRect(-134,-52,268,101)
    g.font='bold 58px Georgia';g.textAlign='center';g.fillStyle='#204762'
    g.fillText('D E L F T',0,22,236)
    g.restore()
  })
  const points:number[]=[],uv:number[]=[],index:number[]=[]
  for(let i=0;i<=32;i++){
    const t=i/32,x=29*(t-.5),height=6.457+3.23*Math.sin(t*Math.PI)
    for(const k of [-1,1]){
      points.push(x,height,z+k*8.617)
      uv.push(t,(k+1)*.5)
    }
    const n=i*2
    if(i)index.push(n-2,n-1,n,n,n-1,n+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  const roof=new T.Mesh(g,new T.MeshBasicMaterial({map:paper,side:T.DoubleSide}))
  p.root.add(roof)
}

export function porcelain(b:Batch,x:number,y:number,z:number,h:number,r:number,small=false){
  b.cylinder(x,y+h*.5,z,r,h,white,r,10)
  b.cylinder(x,y+.068*h,z,r*1.022,.139*h,blue,r*1.042,10)
  for(let j=0;j<7;j+=small?2:1){
    const t=h*(.188+.119*j)
    b.cylinder(x,y+t,z,r*1.014,.042*h,[0x3e78b4,blue,0x94bad2][j%3],r*1.012,10)
    for(let i=0;i<5;i++)b.at(x,y+t+.058*h,z,Math.PI*(2*i+j%2+.5)/5,()=>{
      const v=r*.9511+.005
      b.face([0,h*.032,v],[-r*.319,0,v],[0,-h*.032,v],[r*.319,0,v],j%3?blue:0x84b4d1)
    })
  }
  b.cylinder(x,y+h-.267,z,r,.56,white,1.72*r,10)
}

// With the railway underground the glazed Stadskantoor straddles the
// public hall. The side wings step around two open courts and fall to
// the height of the old city on the street corners.
export function delft(b:Batch,p?:Props,st?:Station){
  const z=-15.43
  const wall=new CurtainWall(b,!!p)
  const paving=.747
  const holes=st?wells(st):[]
  perforatedSlab(b,.737,1.086,[-49.906,49.906,-38.94,3.74],holes,0xb68a74)
  for(const k of [-1,1]){
    b.box(k*32.45,3.46,-19.79,29.71,5.416,30.483,0x314c60)
    if(p){
      for(let j=0;j<12;j++){
        const x=k*(19.19+2.376*j)
        b.box(x,3.514,-4.465,2.306,5.408,.19,j%3?0x3c6276:0x619097,.192+.133*(j%4))
        b.box(x,5.361,-4.344,2.368,.134,.217,steel)
        b.box(x,1.152,-4.272,2.372,.785,.317,0x909791)
      }
      for(let i=0;i<5;i++){
        const x=k*(18.328+i*7.163)
        b.cylinder(x,3.542,-3.08,.27,5.854,0xb6bdbc,.242,9)
        b.box(x,6.007,-3.8,.547,.353,4.32,0x404749)
      }
    }
  }
  // Roof heights and setbacks deliberately differ on each front.
  wall.wing([[-48.8,-5.86,13.67],[-29.67,-1.148,21.73],[-19.16,-1.494,22.98],[-17.82,-23.97,23.156],[-47.81,-30.87,14.81]],6.149,true)
  wall.wing([[18.88,-2.56,23.41],[35.38,-3.65,20.929],[47.18,-8.67,16.848],[48.37,-36.72,13.01],[19.18,-24.22,23.45]],6.149,true)
  wall.wing([[-18.46,-3.47,23.073],[-2.288,-2.764,23.86],[17.977,-4.577,23.41],[18.061,-16.5,23.42],[-18.04,-15.411,23.1]],10.356,true)
  wall.wing([[-45.22,-32.17,14.927],[-7.73,-22.561,20.77],[17.73,-25.12,21.65],[47.33,-37.19,12.82],[47.42,-38.199,12.714],[-46.26,-38.74,13.7]],6.149,true,0x989e96)
  b.box(-.872,10.33,-19.66,37.83,.439,10.724,0x6c858d)
  b.box(-.069,3.445,-31.076,34.41,5.436,11.41,0x567384)
  b.box(-.015,10.154,-6.48,37.55,.525,6.3,0x9fa9a5)
  if(p){
    wall.add(p.root)
    // Narrow glazed passages between the overhanging volumes.
    for(const k of [-1,1]){
      b.box(k*18.372,14.12,-10.652,1.82,16.534,10.293,0x264a5e,.096)
      for(let i=0;i<5;i++)b.box(k*18.372,6.658+i*3.52,-5.502,1.894,.08,.116,0xb4bbbc)
    }
    for(let j=-1;j<2;j++)for(let k=-6;k<=6;k++){
      const x=2.418*k-1,h=23.91-Math.abs(x+1.8)*(x>0?.023:.049)
      b.box(x,h,-9.926+j*2.282,2.299,.154,2.146,0x495e68)
      b.slab(x,h+.093,-9.926+j*2.282,2.21,1.974,0x2f4954)
    }
    for(let j=-6;j<7;j++){
      b.box(j*2.326,10.752,-19.61,2.221,.267,4.468,0x80aaba,.112)
      b.box(j*2.326,10.891,-19.61,2.25,.072,.101,white)
    }
    for(let i=-3;i<=3;i++){
      const x=i*4.16
      b.cylinder(x,3.271,-27.007,.136,5.142,0xb8c4c2,.136,8)
      b.box(x,3.373,-27.126,3.965,5.196,.177,0x517187,.297)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<32;i++){
      const a=(n:number):Pt=>[(n/32-.5)*29,6.56+3.23*Math.sin(n/32*Math.PI),z+8.694*side]
      const u=a(i),v=a(i+1)
      b.face(u,v,[v[0],10.528,v[2]],[u[0],10.528,u[2]],0xe0e7df)
      b.beam(u,v,.156,white,.387)
      if(i%2===0)b.beam([u[0],u[1]-.08,z-8.72],[u[0],u[1]-.08,z+8.72],.051,0xf2f2e6)
    }
    if(!p)continue
    const face=side*8.926+z
    for(const x of [-12.878,-7.959,7.959,12.878]){
      const h=6.25+3.168*Math.cos(x/29*Math.PI)
      porcelain(b,x,paving,z+side*7.602,h-paving,.633)
      b.box(x,5.882,face,.348,.317,.112,0xd2e3dc,-.63)
    }
    b.box(0,4.998,face,25.936,.261,2.117,0xe1e6e1)
    for(let i=-4;i<=4;i++){
      const x=2.672*i
      b.box(x,2.757,face,.104,4.273,.125,steel)
      b.box(x,4.543,face,2.628,.111,.157,0xb3c8c7)
      if(i%2)b.box(x+1.34,3.972,face,1.079,.197,.27,0xffcb25,-.19)
    }
  }
  if(!p)return
  const t=labelTexture(1024,144,g=>{
    g.fillStyle='#10376d';g.fillRect(0,0,1024,144)
    g.fillStyle='#fffef9';g.font='bold 98px Arial';g.textAlign='center'
    g.fillText('Delft',591,108)
    g.lineWidth=13;g.strokeStyle='#fffef9'
    for(const sign of [-1,1]){
      g.save();g.translate(299,71);g.scale(sign,sign)
      g.beginPath();g.moveTo(17,-37);g.lineTo(63,-37);g.lineTo(107,0)
      g.lineTo(62,37);g.lineTo(-17,37);g.lineTo(-62,0);g.lineTo(-108,0)
      g.stroke();g.restore()
    }
  })
  b.box(0,5.57,-5.347,10.776,1.482,.36,0x143764)
  placard(p.root,t,0,5.57,-5.145,10.76,1.467)
  const civic=labelTexture(768,96,g=>{
    g.fillStyle='#f1f1e9';g.fillRect(0,0,768,96)
    g.fillStyle='#165d9b';g.font='bold 58px Arial';g.textAlign='center'
    g.fillText('Stadskantoor',384,66)
  })
  placard(p.root,civic,30.27,4.697,-3.979,10.773,1.347)
  chart(p,z)
  perforatedSlab(b,paving,.081,[-14.979,14.979,z-8.952,z+8.952],holes,0xcdc9b6)
  for(const k of [-1,1]){
    b.box(k*14.787,3.958,z,.597,6.493,17.14,0xeaede1)
    for(let j=-4;j<=4;j++){
      b.box(k*14.46,3.856,z+j*1.781,.126,5.818,1.689,j%2?blue:0x6a9cb6,.342)
      if(j!==0&&Math.abs(j)>2)p.person(k*(Math.abs(j)+3.84),paving,z+j*1.422,j*2.463)
    }
    for(let j=-4;j<=1;j++){
      b.box(j*1.672,1.352,z+k*1.682,.239,1.266,1.267,0xa7b6bc)
      b.box(j*1.672,2.01,z+k*1.682,.31,.099,1.289,brass)
      b.box(j*1.672,2.076,z+k*2.106,.199,.116,.221,0x39c585,-.73)
    }
  }
  // +x runs south towards the university. Read the board from either
  // side of the ticket gates, including the camera entering from the tram.
  const gate=z+2.391
  for(const k of [-1,1]){
    const x=1.197+k*4.332
    b.box(x,6.897,gate,.073,4.212,.092,steel)
    plaque(b,p,k>0?'←  Centrum    ·    Bus  /  TU Delft  →':'←  TU Delft  /  Bus    ·    Centrum  →',
      1.197,4.438,gate+k*.097,10.433,0x12376b,k,0xfffdf0,1.087)
  }
  for(let j=0;j<11;j++){
    const x=-12.052+j*2.414
    b.slab(x,paving+.012,z+5.237,2.376,.294,0xd9c398)
    b.box(x,4.738,-25.717,2.155,.054,.161,0xffedb2,-1.751)
  }
  wayfinding(b,p,-29.941,paving,-3.916,'TU Delft   →','Bus   ·   Fietsenstalling')
}

// The former station faces the new hall across the bus street.
export function oudeStation(b:Batch,p:Props){
  const y=.173,z=-57.452,brick=0x9f5132,tile=0xc37743,ivory=0xf1d8aa
  b.box(0,.021,z,70,.273,11.453,0xb6aa95)
  b.at(0,y,z,0,()=>{
    b.box(0,4.29,0,53.38,8.581,8.847,brick)
    b.extrudeX(-27.4,27.4,[[8.52,-4.79],[11.537,0],[8.52,4.79]],0x414653)
    for(const k of [-1,1]){
      const x=21.876*k
      b.box(x,5.861,0,10.6,11.738,10.044,tile)
      b.at(x,0,0,Math.PI*.5,()=>{
        b.extrudeX(-5.231,5.231,[[11.71,-5.276],[15.236,0],[11.71,5.276]],brick)
        for(const j of [-1,1])b.beam([0,15.337,0],[0,11.718,5.835*j],.297,steel,11.124)
      })
      for(let j=0;j<6;j++){
        const u=k*(1.429+j*2.712)
        for(const h of [2.184,6.396])gothic(b,u,h,4.482,1.564,2.711,ivory,.677)
      }
      for(let j=-1;j<=1;j++)for(const h of [2.247,6.842,10.329]){
        gothic(b,x+j*2.88,h,5.085,1.732,h<9?2.641:1.477,ivory,.45+.27*j*j)
      }
      for(const h of [.64,4.311,8.465]){
        b.box(0,h,k*4.423,53.752,.309,.284,ivory)
        for(const t of [-1,1])b.box(x,h,t*4.999,10.867,.315,.321,ivory)
      }
      for(const t of [-1,1]){
        const u=x+t*4.948
        b.box(u,6.237,5.161,.761,12.451,.789,brick)
        b.box(u,12.409,5.162,1.041,.436,1.112,ivory)
        b.cylinder(u,13.169,5.162,.607,1.287,steel,.047,5)
      }
      b.box(x,11.681,5.249,10.561,.289,.24,ivory)
      clock(b,x,13.114,5.311,.94)
    }
    b.box(0,4.764,4.682,30.478,.308,2.131,steel)
    for(let i=-3;i<=3;i++){
      const u=i*4.848
      b.cylinder(u,2.327,5.519,.089,4.648,steel,.096,7)
      for(const k of [-1,1])b.beam([u,3.977,5.519],[u+.618*k,4.638,5.517],.093,steel)
    }
    b.box(0,11.468,0,4.492,3.405,3.806,brick)
    b.cylinder(0,14.608,0,2.39,3.763,steel,.471,8)
    b.cylinder(0,17.437,0,.1,2.445,brass)
  })
  for(const k of [-1,1])stands(b,p,37*k,y,z+1.48,21,true)
}


// The array is the roof, with an east and a west face per trough.
// The two island supports leave all four electric tracks unobstructed.
export function campusRoof(b:Batch,y:number,p?:Props){
  const ridge=y+8.137,L=23.12,span=3.478
  for(let i=-4;i<4;i++){
    const z=i*span,a=ridge-Math.abs(i%2)*.737,c=ridge-Math.abs((i+1)%2)*.737
    const side=i%2!==0
    b.face([-L,a,z],[L,a,z],[L,c,z+span],[-L,c,z+span],side?0x15314a:0x294f6c)
    b.box(0,a-.045,z,L*2,.19,.107,side?0x627780:0x253646)
    for(const k of [-1,1])b.beam([L*k,a-.085,z],[L*k,c-.085,z+span],.211,0x193041,.185)
    if(!p)continue
    for(let j=1;j<28;j++){
      const u=L*(j/14-1)
      b.beam([u,a+.011,z],[u,c+.011,z+span],.021,side?0x608799:0x8595a4,.036)
    }
    b.box(0,(a+c)*.5+.008,z+span*.5,2*L,.03,.044,0x738a99)
  }
  for(const k of [-1,1]){
    const v=7.019*k,h=ridge-.975
    b.box(0,h,v,2*L,.386,.443,0x112738)
    b.box(0,h-.2,v+.12,2*L-.2,.066,.14,0xfff2b4,-1.14)
    b.box(0,ridge-.08,13.912*k,2*L,.198,.203,0x122334)
    for(let j=-2;j<=2;j++){
      const x=j*8.964+(j<0?-1:1)*1.31
      b.box(x,h-.084,v,.191,.273,13.84,0x213546)
      if(!j)continue
      b.cylinder(x,(h+y+1.03)*.5,v,.164,h-y-1.03,0x233645,.129,9)
      if(p)for(const s of [-1,1])b.beam([x,h-1.217,v],[x,h-.118,v+s*2.51],.122,0x213449)
    }
    if(p){
      for(const u of [-15.42,14.48]){
        for(let j=0;j<4;j++)b.box(u+(j-1.5)*1.283,y+2.38,v,1.218,2.632,.065,j===1?0x62a9bd:0x8bbcc3)
        for(const sign of [-1,1])b.box(u,y+2.53,v+sign*.04,5.09,.062,.051,white)
      }
    }
  }
}

export function campusPassage(b:Batch,p:Props,y:number,r:number){
  // The north half carries a separate red two-way cycle lane. Avoid
  // routing cyclists through the two elevator landings on the other side.
  const lo=-30.16,hi=19.711,mid=(lo+hi)*.5
  b.box(0,y-.164,mid,23.32,.324,hi-lo,0xc9c4b6)
  b.slab(-8.559,y+.029,mid,4.79,hi-lo,0xab5b4b)
  b.slab(6.247,y+.026,mid,.267,hi-lo,0xf8e5bf)
  for(let j=lo+.637;j<hi;j+=2.287)b.slab(-8.56,y+.039,j,.086,1.23,0xf0e6d9)
  for(const k of [-1,1]){
    const z=k*(r+3.08)
    b.box(28*k,y+1.992,0,32.66,4.298,2*r-.245,0xa6a494)
    for(let j=-9;j<=9;j++){
      const x=11.606*k
      b.box(x,y+1.953,j*1.467,.14,3.963,1.427,j%3?0xc3d9d8:0x78bdc6)
      b.box(x-k*.108,y+3.941,j*1.467,.164,.16,1.46,0xfff5cd,-.743)
      b.box(x-k*.082,y+.382,j*1.467,.139,.81,1.447,0x23617c)
    }
    for(const s of [-1,1]){
      const x=s*22.92
      b.box(x,y-.179,z,22.91,.326,5.376,0xa9a99b)
      stands(b,p,x,y,z,22,true)
      b.box(x,y+3.239,z,16.691,.16,2.783,0x39505f)
      for(const end of [-1,1])b.cylinder(x+end*6.86,y+1.64,z+1.017,.098,3.28,steel)
    }
    wayfinding(b,p,1.997,y,(r+1.031)*k,k<0?'TU Delft   ·   Campus':'Tanthof   ·   Delft',k<0?'Kruithuisweg    ·    Bus':'Fietsenstalling  →',k<0)
    p.lamp(-11.66,y,z)
  }
  for(let i=-4;i<5;i++)p.person(8.91+Math.cos(i*2.6),y+.021,i*3.76,i*1.2)
}

// HTM stop on the canal side. Running surfaces, overhead lines and
// doors share the same longitudinal datum, including both stop points.
function haagseTram(){
  const t=new Batch(),red=0xb42130,pane=0x1a3039
  for(let i=-1;i<=1;i++){
    const x=i*7.21
    t.box(x,1.533,0,6.977,2.661,2.127,0xe1dfd3)
    t.box(x,.579,0,7.019,.41,2.168,red)
    t.box(x,1.965,0,7.011,1.269,2.16,pane,.128)
    t.box(x,2.758,0,7.104,.309,2.167,red)
    t.box(x,3.011,0,5.142,.344,1.721,0x666b69)
    if(i){
      t.box(x-i*3.585,1.536,0,.264,2.534,1.946,0x4c4e51)
      t.box(x+i*3.416,1.297,0,.175,1.983,2.194,red)
      t.box(x+i*3.551,1.916,0,.086,1.211,1.898,pane)
      t.box(x+i*3.608,2.284,0,.046,.153,1.296,0xffb73d,-1.198)
    }
    for(const k of [-1,1]){
      t.box(x+k*2.343,1.788,0,.084,1.68,2.18,red)
      t.box(x+k*.53,1.388,0,.978,2.193,2.22,0x333b40)
      t.box(x+k*.53,1.486,0,.766,1.67,2.236,pane,.17)
      t.box(x+k*2.224,.205,0,1.646,.384,1.833,0x253239)
    }
  }
  t.beam([.7,3.16,0],[-1.06,4.17,0],.102,steel)
  t.beam([-1.06,4.17,0],[.851,5.096,0],.109,steel)
  t.box(.86,5.068,0,.118,.085,1.31,steel)
  return t
}

export function tramSquare(b:Batch,p:Props,y:number,z:number){
  const [lo,hi]=p.roadRange!(-112,107,z,0,5.2)
  if(hi-lo<65)return
  const L=hi-lo,c=(lo+hi)/2
  b.box(c,y+.016,z,L,.271,16.533,0xb5ab96)
  b.slab(c,y+.169,z,L,7.474,0x808f5d)
  for(const k of [-1,1]){
    const v=z+1.665*k
    for(const s of [-1,1])b.box(c,y+.189,v+s*.68,L,.091,.139,0x63696a)
    b.box(c,y+5.324,v,L,.041,.039,steel)
    const station=15.782*k,w=z+k*4.987
    b.box(station,y+.295,w,30.019,.584,3.59,0xbab4a7)
    b.slab(station,y+.598,w-k*1.384,29.314,.217,0xf9f0d3)
    b.box(station,y+3.561,w,11.497,.179,2.764,0x34495b)
    b.box(station,y+3.445,w,10.98,.059,.174,0xffe4b2,-.834)
    b.box(station,y+1.999,w+k*1.18,10.424,2.758,.092,0x76959e,.151)
    b.box(station,y+1.091,w+k*.732,5.49,.284,.657,0x935435)
    for(const s of [-1,1])b.cylinder(station+s*5.174,y+2.072,w+k*1.223,.089,3.041,steel)
    for(let j=-3;j<=3;j++)p.person(station+j*1.867,y+.599,w-.537*k,j*2.88)
    wayfinding(b,p,station+k*9.216,y+.598,w+.952*k,'Delft Station','HTM   ·   Tram',k>0)
    p.animate('htmGTL',haagseTram,lo+6,hi-6,v,y+.239,0,k*5.28,k>0?36:112,0,false,{at:station,wait:8.4})
    for(let x=lo+6;x<hi-6;x+=18){
      const side=z+k*7.151
      b.cylinder(x,y+2.791,side,.093,5.412,steel,.071,8)
      b.box(x,y+5.392,z+k*4.358,.081,.09,5.752,steel)
      b.beam([x,y+4.26,side],[x,y+5.392,z+k*3.312],.086,steel)
      if(Math.abs(x)>36)p.tree(x+3.552,y+.177,z+k*7.412,5.85,'park')
    }
    for(let j=0;j<5;j++)b.slab(k*(1.191+j*1.11),y+.249,z,.55,6.261,white)
    b.slab(c,y+.188,z+k*7.752,L,1.011,0xb05240)
    p.cycle(lo,hi,z+k*7.752,y+.193,0,5)
  }
  // A shallow stair and two unobstructed ramps to the blue-tiled hall.
  for(let j=0;j<4;j++)b.box(0,y+.623-j*.127,20.033+j*.348,9.719,.204,.378,0xd3cfc0)
  for(const k of [-1,1])b.beam([5.94*k,y+.697,19.455],[5.94*k,y+.121,23.012],.131,0xc9bcaa,2.113)
}

export function busEiland(b:Batch,p:Props,x:number,z:number,length:number){
  const level=.765,sand=0xe0c7ae
  b.slab(x,level,z,length-.421,38.44,0x6d7170)
  for(const k of [-1,1]){
    const v=z+k*9.293,u=x+k*2.93
    b.box(u,level+.094,v,26.853,.21,5.122,sand)
    for(const d of [-1,1]){
      b.cylinder(u+d*13.411,level+.094,v,2.566,.214,sand,2.566,18)
      b.box(u,level+.218,v+2.017*d,26.731,.031,.265,white)
      const a=u+d*6.488
      for(const sign of [-1,1])b.box(a+sign*4.132,level+1.939,v,.14,3.418,.341,steel)
      // Low glass wings and dark ribs across the waiting islands.
      const letter=(k<0?d<0?'A':'B':d<0?'C':'D')
      const roof=level+3.612
      for(const t of [-1,1]){
        b.box(a,roof-.07,v+t*.896,12.642,.147,1.69,0x91b4bd,.057)
        b.box(a,roof-.072,v+t*1.793,12.807,.284,.131,0xcaccbf)
        b.box(a,roof-.251,v+t*1.718,12.356,.077,.106,0xffe68c,-.994)
      }
      for(let j=-3;j<=3;j++)b.box(a+j*1.974,roof,v,.118,.185,3.668,steel)
      b.box(a,level+.593,v,3.836,.131,.719,0x925139)
      for(const t of [-1,1])b.box(a+t*1.529,level+.382,v,.101,.441,.583,steel)
      b.box(a,level+2.858,v,2.057,.96,.148,0x16345b)
      for(const t of [-1,1])plaque(b,p,'Bus   '+letter,a,level+2.873,v+t*.088,2.086,0x153b65,t,white,.711)
      b.box(a-5.741,level+1.252,v,.106,2.201,.14,steel)
      b.box(a-5.741,level+2.36,v,.608,.748,.138,0xf9bd25,-.14)
      for(let j=0;j<4;j++)p.person(a-3.5+j*2.2,level+.205,v+.983*d,j*2.22)
    }
    const a=u-1.622*k,w=v-k*4.561
    b.box(a,level+1.868,w,12.33,2.83,2.476,0xe4e8df)
    b.box(a,level+2.177,w,12.453,1.474,2.513,0x243848,.115)
    b.box(a,level+.918,w,12.396,.747,2.518,k>0?0x3173a2:0xaf2939)
    b.box(a,level+3.391,w,8.527,.275,2.236,0xb8b9ae)
    for(let j=-4;j<=4;j++)b.box(a+1.258*j,level+2.162,w,.088,1.575,2.541,steel)
    for(const s of [-1,1])for(const d of [-1,1]){
      b.ring(a+s*3.703,level+.542,w+d*1.247,.524,.539,0x232c31,12)
      b.ring(a+s*3.703,level+.542,w+d*1.264,.267,.262,0xb9b8ae,12)
    }
    for(let j=-2;j<=2;j++)b.slab(x+j*6.77,level+.018,z+15.463*k,4.591,.169,white)
    for(let j=-6;j<=6;j++)b.slab(x-k*18.921,level+.091,z+j*2.72,2.491,.553,white)
    p.lamp(x-k*15.22,level+.062,v)
  }
  // Brick approach along the Coenderstraat, a narrow line of shade
  // trees and a glass-roofed walk from the doors to the zebra crossing.
  const busRoof=3.96,west=53.258
  b.slab(west,level+.003,-.881,4.223,36.548,0xc0967c)
  for(let j=-3;j<=3;j++){
    const v=j*5.401
    b.box(west-1.27,2.304,v,.123,3.151,.192,steel)
    b.box(west,busRoof-.108,v,4.309,.182,.129,steel)
    if(j===3)break
    b.box(west,busRoof,v+2.699,4.28,.147,5.337,0x91b3ba)
    b.box(west-1.793,busRoof-.14,v+2.699,.162,.101,5.352,white,-1.211)
    p.person(west+.531,level+.024,v+.91,j*.957)
  }
  b.slab(57.597,level+.013,0,5.482,2.719,0xb47c60)
  for(const k of [-1,1]){
    const zx=k*17.856
    for(let j=0;j<6;j++){
      const u=x+j*7.823-19.62
      if(k<0&&Math.abs(u-x-8.162)<7.273)continue
      b.box(u,level+.112,zx,5.815,.222,1.719,0xcfcabb)
      b.box(u,level+.243,zx,5.591,.086,1.463,0x8ba160)
      p.shrub(u-1.979,level+.291,zx,.893)
      p.tree(u+.679,level+.26,zx,4.477+j*.278,'park')
    }
  }
  // Connect the turning apron to the Coenderstraat side of the block.
  const exit=x+8.162
  for(let j=0;j<13;j++){
    const a=19.082+j*1.79,pave=(t:number)=>level-.53*t/13
    const t=pave(j),v=pave(j+1)
    b.face([exit-4.18,t,-a],[exit+4.18,t,-a],[exit+4.18,v,-a-1.79],[exit-4.18,v,-a-1.79],0x6d7170)
    for(const side of [-1,1]){
      const u=exit+4.24*side
      b.face([u,t,-a],[u,v,-a-1.79],[u,0,-a-1.79],[u,0,-a],0x979485)
      b.beam([u,t+.044,-a],[u,v+.044,-a-1.79],.154,sand,.242)
    }
    if(j%2===0)b.beam([exit,t+.026,-a],[exit,v+.026,-a-1.79],.046,white,.153)
  }
  wayfinding(b,p,47.791,.757,5.736,'Busplein  →','TU Delft  ·  Zuidpoort')
}
