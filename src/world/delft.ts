import * as T from 'three'
import { Batch,labelTexture,placard,type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { clock,gothic } from './architecture.ts'
import { stands,wayfinding } from './studentCities.ts'

const blue=0x145a95,white=0xf2f1e9,steel=0x456070,brass=0xbaa176

// A miniature canal plan on an elliptical barrel vault. UVs span every
// rib continuously. Both curved end windows reveal the blue ceiling.
function chart(p:Props,z:number){
  const paper=labelTexture(1024,512,g=>{
    g.fillStyle='#ecdcae'
    g.fillRect(0,0,1024,512)
    g.save()
    g.translate(512,256)
    g.rotate(-.153)
    const path=(points:number[][],colour:string,width:number)=>{
      g.beginPath()
      for(const [x,y] of points)g.lineTo(x,y)
      g.strokeStyle=colour;g.lineWidth=width;g.stroke()
    }
    for(let k=-18;k<19;k++)path([[k*44-134,389],[k*44+140,-389]],'#c8b78e',1.84)
    for(let k=-15;k<16;k++)path([[-702,k*43],[761,k*43+91]],'#c8b78e',1.722)
    const ring=[[-417,-129],[-373,-204],[-220,-209],[-191,-229],[85,-170],[273,-155],[439,-95],[394,-54],
      [392,65],[420,88],[342,124],[316,173],[-208,192],[-407,93],[-407,35],[-449,23],[-411,-67],[-417,-129]]
    g.fillStyle='#f6e8c1'
    path(ring,'#284f70',25);g.fill()
    path(ring,'#5982a1',12)
    g.save();g.clip()
    for(let i=-8;i<=8;i++)for(let j=-4;j<4;j++){
      g.fillStyle=(i+j)%5?'#a48c6d':'#789178'
      g.fillRect(i*55+9,j*47+7,38,33)
      g.strokeStyle='#f9e9c9'
      g.lineWidth=1.43
      for(let t=0;t<5;t++)g.strokeRect(i*55+10+t*7.4,j*47+8,6,29)
    }
    for(let i=-4;i<=4;i++)path([[i*110,-250],[i*110-8,220]],'#386785',8)
    for(let k=-2;k<=2;k++)path([[-480,k*92],[450,k*92+2]],'#446b86',6)
    for(let k=-3;k<=3;k++)for(let j=-1;j<=1;j++)g.fillRect(k*110-14,j*90+18,22,7)
    g.restore()
    path([[-743,12],[-523,54],[-475,55],[-405,90]],'#2c638e',17)
    path([[410,81],[615,92]],'#2c638e',14)
    g.fillStyle='#f2e4bc';g.fillRect(-134,-52,268,101)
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

// Two faceted office wings bridge the open entrance. The lowered corners
// keep the nineteenth-century building visible above the modern roof line.
export function delft(b:Batch,p?:Props){
  const z=-29.611
  b.box(0,-.041,z,82,.582,18.471,0xbdbaa9)
  const edge=(i:number,k:number):Pt=>{
    const t=Math.abs(i)/15
    return [i*2.62,22.171-8.212*Math.max(0,t-.54)/.46,z+k*(9.306-.269*t)]
  }
  b.box(0,10.56,z,31.624,1.491,17.489,0x586878)
  for(const side of [-1,1]){
    b.box(26.744*side,6.188,z,23.61,12.243,16.84,0x496777)
    b.box(39.218*side,6.95,z,.195,13.999,17.963,0x6896ab,.261)
    for(let i=-4;i<=4;i++)b.box(39.34*side,7.064,z+i*2.18,.126,14.17,.121,white)
    for(let i=-15;i<15;i++){
      const a=edge(i,side),d=edge(i+1,side),centre=Math.abs(i+.5)<6
      const low=centre?10.192:.3
      const ak:Pt=[a[0],low,z+side*8.663],dk:Pt=[d[0],low,z+side*8.663]
      b.face(ak,dk,d,a,[0x507e96,0x46718b,0x56879d,0x6c93a0][(i+16)%4],.093+.16*Math.cos(i*3.43)**2)
      b.beam(a,d,.363,white,.368)
      b.beam(ak,a,.123,i%4?0xa2b7bc:brass,.242)
      if(side>0)b.face(a,d,edge(i+1,-1),edge(i,-1),0x94a8ab)
      if(!p)continue
      for(let h=centre?12:3.268;h<Math.min(a[1],d[1])-.37;h+=3.061){
        const paneZ=z+side*(8.746+(h-low)*(Math.abs(a[2]-z)-8.646)/(a[1]-low))
        b.box(a[0]+1.293,h,paneZ,2.536,.167,.124,steel)
        const room=.5+.5*Math.sin(i*107.123+side*3.2+h*24.67)
        if(room>.6)b.box(a[0]+1.268,h-.937,paneZ,2.264,1.038,.169,room>.94?0x917d61:0x507581,.25+room*.394)
      }
      if(i%3===0&&side===1&&i>=-8&&i<=6){
        b.box(a[0]+.9,22.241,z,6.448,.152,10.713,0x365365)
        for(let j=-1;j<=1;j++)b.box(a[0]+.9,22.336,z+j*3.34,6.558,.056,.112,0x728d97)
      }
    }
    const end=edge(15,side)
    b.beam([39.3,.211,z+side*8.664],end,.16,white,.191)
    for(let i=0;i<32;i++){
      const a=(n:number):Pt=>[(n/32-.5)*29,6.56+3.23*Math.sin(n/32*Math.PI),z+8.694*side]
      const u=a(i),v=a(i+1)
      b.face(u,v,[v[0],10.528,v[2]],[u[0],10.528,u[2]],white)
      b.beam(u,v,.249,0xeeefe3,.495)
    }
    if(!p)continue
    const face=side*8.926+z
    for(const x of [-12.878,-7.959,7.959,12.878]){
      const h=6.28+3.186*Math.cos(x/29*Math.PI)
      porcelain(b,x,.217,z+side*7.602,h,.566)
      b.box(x,5.882,face,.348,.317,.112,0xd2e3dc,-.63)
    }
    b.box(0,5.091,face,24.216,.316,1.82,0xe5ebe7)
    for(let i=-4;i<=4;i++){
      const x=2.672*i
      b.box(x,2.711,face,.118,4.847,.126,steel)
      b.box(x,4.603,face,2.628,.111,.157,0xb3c8c7)
    }
    const t=labelTexture(768,112,g=>{
      g.fillStyle='#155892';g.fillRect(0,0,768,112)
      g.fillStyle='#fffef9';g.font='bold 84px Arial';g.textAlign='center'
      g.fillText('Delft',385,86)
    })
    b.box(0,11.132,face+.422*side,11.4,1.824,.39,blue)
    placard(p.root,t,0,11.132,face+.642*side,11.2,1.687,side<0?Math.PI:0)
  }
  if(!p)return
  chart(p,z)
  b.slab(0,.261,z,29.958,17.904,0xcdc9b6)
  for(const k of [-1,1]){
    b.box(k*14.787,3.653,z,.597,7.085,17.14,0xeaede1)
    for(let j=-4;j<=4;j++){
      b.box(k*14.46,3.623,z+j*1.781,.126,5.818,1.689,j%2?blue:0x6a9cb6,.342)
      if(j!==0)p.person(k*(Math.abs(j)+3.84),.28,z+j*1.422,j*2.463)
    }
    for(let j=-5;j<=5;j++){
      b.box(j*1.4,1.227,z+k*1.682,.239,1.856,1.267,0x9eacaf)
      b.box(j*1.4,2.196,z+k*1.682,.31,.099,1.289,brass)
      b.box(j*1.4,2.252,z+k*2.106,.199,.116,.221,0x39c585,-.73)
    }
    b.box(k*7.682,3.57,z,.099,6.758,.144,steel)
    b.box(k*7.682,5.461,z,1.21,1.086,.17,0xffcf37)
  }
  wayfinding(b,p,-20.32,.291,z+9.009,'←  TU Delft','Bus   ·   Fietsenstalling')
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

