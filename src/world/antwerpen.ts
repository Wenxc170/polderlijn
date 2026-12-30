import {type Station} from '../core/network.ts'
import {smooth} from '../core/math.ts'
import {Batch,labelTexture,placard} from './kit.ts'
import {person,type Props} from './props.ts'
import {perforatedSlab,ramp,runEscalators,type Ramp} from './berlin.ts'
import {islands,longConcourse} from '../core/fixtures.ts'

// The four running tracks are a scale representation. The actual public
// numbers (6 terminal, 4 terminal, 4 through) are assigned in platforms.ts.
const iron=0x275552,green=0x528c7c,bronze=0xc69a51,cream=0xe2ce9e,blue=0x064186
const brick=0x974931,stone=0xb29a79,warm=0xffe6aa,slate=0x445455,glass=0x79acb1
const flight=7.62,lift=16.066,half=51.7,front=19.61,sides=[-1,1]
type Hole=[number,number,number,number]
const opening=(z:number):Hole=>[-flight-.075,flight+.075,z-1.04,z+1.04]
const shaft=(z:number):Hole=>[z-1.097,z+1.097,z-1.097,z+1.097]
const top=(st:Station)=>st.y+1.046
function holes(st:Station,z:number){
  const result:Hole[]=[]
  if(st!==st.main.lower){
    result.push(opening(z))
    if(Math.abs(z)>10)result.push(shaft(z))
  }
  return result
}
export function antwerpPlatform(st:Station,b:Batch,z:number,length:number,w:number){
  const h=top(st),cuts=holes(st,z),a=length*.5,d=w*.5
  perforatedSlab(b,h-.02,1.395,[-a,a,z-d,z+d],cuts,0x8a7c6e)
  perforatedSlab(b,h+.001,.16,[-a-.04,a+.04,z-d-.05,z+d+.05],cuts,0xb99d87)
  for(const k of sides){
    b.box(0,h+.024,z+k*1.1,15.98,.034,.082,0xdfcda4)
    if(cuts.length){
      const u=k*1.098+z
      b.box(-flight+4.879,h+.501,u,9.69,.982,.073,iron)
      b.box(-flight+4.879,h+1.045,u,9.72,.095,.104,bronze)
    }
  }
}
function liftShaft(b:Batch,g:Batch,p:Props,z:number,floors:number[]){
  const x=z,bottom=floors[0],top=floors.at(-1)!+3.42,h=top-bottom
  for(const k of sides){
    g.panel(x,bottom+h/2,z+k,2.04,h,glass)
    for(const j of sides)b.box(x+j,bottom+h/2,z+k,.11,h,.11,iron)
    b.box(x,bottom+h/2,z+k*.968,.089,h,.071,bronze)
    for(const y of floors){
      b.box(x+k,y+2.572,z,.116,.488,2,iron)
      b.box(x+k*1.061,y+2.592,z,.038,.141,.652,warm,-1.04)
      for(const j of sides)b.box(x+k,y+1.19,z+j*.768,.119,2.389,.074,slate)
      b.box(x,y+2.746,z+k,2,.086,.11,bronze)
    }
  }
  b.box(x,top,z,2.377,.293,2.388,iron)
  const car=new Batch()
  car.box(0,.04,0,1.935,.127,1.868,slate)
  car.box(0,2.38,0,1.918,.154,1.871,white)
  car.box(0,2.287,0,1.839,.046,1.755,0xffde99,-.931)
  for(const k of sides){
    car.box(0,.359,k*.834,1.927,.584,.069,bronze)
    car.box(0,1,k*.819,1.869,.067,.066,green)
    for(const j of sides){
      car.box(k*.9,1.214,j*.449,.07,2.238,.863,0x728180)
      car.box(k*.945,1.481,j*.441,.038,1.129,.628,0x233d40,.18)
    }
  }
  const mesh=car.add(p.root)!
  const animate=(t:number)=>{
    const i=t%6,j=Math.floor(i),k=j>2?5-j:j
    const a=smooth(.29,.93,i-j)
    mesh.position.set(x,floors[k]+(floors[k+1]-floors[k])*(j>2?1-a:a),z)
  }
  animate(0)
  p.updates.push(sim=>animate(sim.sceneTime/9.68+(z>0?3:0)))
}
const white=0xeee7d6
// High-contrast B pictogram, wayfinding and a colour band on each level.
function wayfinding(p:Props,level:number,heights:number[]){
  const paint=labelTexture(768,100,g=>{
    g.fillStyle='#123969';g.fillRect(0,0,768,100)
    g.lineWidth=4;g.strokeStyle=g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle'
    g.beginPath();g.ellipse(59,50,45,30,0,0,Math.PI*2);g.stroke()
    g.font='900 53px Arial';g.fillText('B',59,52)
    g.font='bold 44px Arial'
    g.fillText(['−2     Spoor   21 – 24','−1     Spoor   11 – 14','0     Koningin Astridplein','+1     Spoor   1 – 6'][level],358,51,452)
    g.fillStyle='#f9d154';g.fillRect(617,10,139,80)
    g.fillStyle='#122638';g.font='bold 34px Arial'
    g.fillText(level===2?'Uitgang':'↗   Lift',685,51,133)
  })
  const h=heights[level]+(level===2?3.37:3.1)
  for(const k of sides)for(const j of sides){
    placard(p.root,paint,j*29.4,h,k*(level===2?17.946:19.317),6.977,.911,k<0?0:Math.PI)
  }
}
function colonnade(b:Batch,y:number,height:number,z:number,wall:boolean){
  const side=Math.sign(z)
  if(wall){
    b.box(0,y+height/2,z+side*.343,103.59,height,.36,brick)
    for(const dy of [.06,.51,height-1.45,height-.91])
      b.box(0,y+dy,z+.101*side,103.38,.169,.16,stone)
    b.box(0,y+height-1.209,z+.079*side,103.38,.153,.132,warm,-.76)
  }
  for(let i=-7;i<=7;i++){
    const x=i*7.154
    b.box(x,y+height/2,z,.442,height,.382,wall?stone:iron)
    b.box(x,y+.472,z,.741,.938,.554,slate)
    b.box(x,y+height-.38,z,.74,.534,.669,cream)
    if(i===7)continue
    const m=x+3.577
    if(wall){
      b.box(m,y+height*.397,z+side*.135,6.482,height*.584,.024,i%2?0x834333:0xa85a39)
      for(let t=0;t<5;t++)b.box(m,y+height*.126+t*.972,z+side*.075,6.552,.035,.058,0xc77b59)
    }
    for(let j=0;j<12;j++){
      const u=Math.PI*j/12,v=Math.PI*(j+1)/12
      b.beam([m-3.526*Math.cos(u),y+height-2.66+2.126*Math.sin(u),z],
        [m-3.526*Math.cos(v),y+height-2.66+2.126*Math.sin(v),z],.198,wall?cream:iron,.281)
    }
    b.box(m,y+height-.392,z,6.95,.179,.273,wall?bronze:green)
  }
}
function booth(b:Batch,x:number,y:number,z:number,k:number){
  b.box(x,y+1.74,z,9.346,3.48,3.48,iron)
  b.box(x,y+1.831,z+k*1.759,8.95,2.42,.076,0x305359,.61)
  b.box(x,y+1.36,z+k*1.823,9.441,.173,.37,bronze)
  b.box(x,y+3.507,z,9.837,.31,3.851,green)
  b.box(x,y+3.307,z+k*1.812,9.487,.059,.186,warm,-.927)
  for(let j=-3;j<=3;j++)b.box(x+j*1.316,y+1.828,z+k*1.841,.091,2.579,.114,iron)
  for(let j=0;j<3;j++){
    const u=x+(j-1)*2.706
    b.box(u,y+.892,z+k*2.427,.972,1.771,.638,blue)
    b.box(u,y+1.409,z+k*2.755,.691,.426,.059,0x93dbde,-.58)
    b.box(u,y+.83,z+k*2.779,.523,.093,.057,0xf4b03d)
  }
}
function vestibule(st:Station,b:Batch,g:Batch,p:Props,h:number[]){
  const y=h[2],cornice=st.y-.978
  const rows:Ramp[]=[],places=islands(st)
  const light:Hole[]=[[-36,-23,-3.34,3.34],[23,36,-3.34,3.34]]
  const gaps=[...light,...places.map(opening),...sides.map(k=>shaft(k*lift))]
  perforatedSlab(b,y,.723,[-half,half,-front,front],gaps,0xc8b79e)
  for(const k of sides){
    liftShaft(b,g,p,k*lift,h)
    colonnade(b,y,cornice-y,k*19.24,false)
    for(const j of sides){
      booth(b,k*35.622,y,12.339*j,-j)
      const x=k*29.4
      b.box(x,y+3.37,j*18.044,7.04,.988,.149,blue)
      for(const a of sides)b.box(x+a*2.94,y+4.887,j*18.044,.055,2.96,.064,iron)
    }
    for(const i of [-2,-1,0,1,2])if(i)b.slab(0,y+.018,k*(2.94+Math.abs(i)*.647)+i*.056,102,.061,stone)
    b.slab(0,y+.022,k*11.42,101,.414,0x937c64)
    b.slab(0,y+.024,k*11.42,101,.182,0xb2a178)
    for(const x of [-48.7,-40.7,-20.68,-13.27,13.27,20.68,40.7,48.7]){
      if(k>0){
        b.box(x,(cornice+y)/2,0,.734,cornice-y,.733,iron)
        b.box(x,y+.629,0,1.076,1.241,1.076,stone)
        b.box(x,cornice-.463,0,1.187,.773,1.168,bronze)
      }
      b.beam([x,cornice-1.83,0],[x,cornice-.126,k*3.476],.237,iron)
    }
    for(const j of sides){
      for(const i of [-1,0,1]){
        const x=j*29.5+i*6.5
        b.box(x,y+.554,k*3.38,.107,1.111,.103,iron)
      }
      b.box(j*29.5,y+1.11,k*3.38,13.09,.077,.112,bronze)
      g.panel(j*29.5,y+.555,k*3.389,12.942,1.008,glass)
      b.box(j*29.5,y+.586,k*3.388,13.076,.046,.073,iron)
      b.box(j*29.5,y-.31,k*3.36,13.04,.223,.138,warm,-.724)
      const x=j*29.5+k*6.494
      b.box(x,y+1.112,0,.098,.092,6.801,bronze)
      g.box(x,y+.559,0,.082,.996,6.723,glass)
    }
    for(let j=-6;j<=6;j++){
      const x=j*7.28
      if(Math.abs(x)<8)continue
      if(k===1)b.box(x,cornice-.214,0,.289,.436,38.628,iron)
      for(const z of [4.482,11.173,15.247])b.box(x,cornice-.478,k*z,.193,.093,2.812,warm,-.92)
      if(Math.abs(x)>9)for(let i=0;i<2;i++)p.person(x+i*.881,y+.018,k*(4.084+(i+j+7)%4*1.17),-j)
    }
    for(let i=0;i<4;i++)p.animate('person'+i,()=>person(i),-48,48,k*(4.78+.517*i),y+.024,0,k*1.053,24*i,.026,true)
  }
  for(const z of places)ramp(b,g,rows,-flight,z,0,y,h[3],2*flight)
  runEscalators(p,rows)
  wayfinding(p,2,h)
}
export function antwerpDeck(st:Station,b:Batch,g:Batch,p:Props){
  const root=st.main
  if(!root.lower||!root.wing)return
  const h=[top(root.lower),top(root.wing),st.ground+.149,top(root)]
  const level=st===root?3:st===root.wing?1:0
  const places=islands(st),rows:Ramp[]=[]
  const floor=st.y-.33
  perforatedSlab(b,floor,.633,[-half,half,-front,front],places.flatMap(z=>holes(st,z)),0x706558)
  for(const z of st.lanes)b.box(0,floor+.032,z,2*half,.058,3.788,0x665e55)
  wayfinding(p,level,h)
  if(st===root){
    vestibule(st,b,g,p,h)
    for(const k of sides){
      const z=19.561*k
      b.box(0,floor+.32,z,103.621,1.76,.37,iron)
      b.box(0,floor+1.29,z,103.661,.193,.454,bronze)
      b.box(0,floor+2.82,z,103.625,.179,.281,green)
      for(const x of [-29.4,29.4])b.box(x,h[3]+3.1,k*19.43,7.08,1,.149,blue)
      for(let j=-8;j<=8;j++)b.box(j*6.29,floor+1.79,z,.114,2.196,.135,iron)
    }
    // Only the upper terminal bank receives six-car ICE workings. Support
    // its longer head platform on brackets above the existing mezzanine.
    const end=longConcourse+2.548,extension=end-half
    b.box(-half-extension/2,floor-.317,0,extension+.047,.633,39.22,0x706558)
    for(const z of st.lanes)b.box(-half-extension/2,floor+.032,z,extension,.058,3.788,0x665e55)
    for(const k of sides){
      const z=19.561*k
      b.box(-half-extension/2,floor+.32,z,extension,1.76,.37,iron)
      b.box(-half-extension/2,floor+1.29,z,extension,.193,.454,bronze)
      b.beam([-half+.093,floor-4.39,z],[-end+.15,floor-.557,z],.468,iron)
      b.box(-half+.093,floor-2.564,z,.52,4.013,.534,iron)
    }
    b.box(-end+1.271,h[3]-.652,0,2.55,1.31,39.201,stone)
    b.box(-end,h[3]+1.079,0,.213,2.34,39.194,iron)
    return
  }
  const height=h[level+1]-(level===0?2.009:.72)-floor
  for(const k of sides){
    colonnade(b,floor,height,k*19.46,true)
    for(const j of sides)b.box(j*29.4,h[level]+3.1,k*19.408,7.08,.993,.148,blue)
  }
  if(level===1){
    b.box(-51.723,floor+height/2,0,.372,height,39.96,brick)
    b.box(-51.505,h[1]+1.012,0,.128,.185,39.3,warm,-.619)
    b.box(-50.399,h[1]-.72,0,2.481,1.411,39.36,stone)
  }
  for(let j=-7;j<=7;j++){
    const x=j*7.166
    if(Math.abs(x)<8)continue
    b.box(x,floor+height-.114,0,.219,.224,38.84,iron)
    for(const k of sides){
      for(const v of [2.85,10.451,13.843])b.box(x,floor+height-.249,k*v,.218,.073,2.317,warm,-.858)
      if(Math.abs(x)>10)b.box(x,(floor+height*.5),k*7.019,.241,height,.251,slate)
    }
  }
  for(const z of places)ramp(b,g,rows,-flight,z,0,h[level],h[level+1],2*flight)
  runEscalators(p,rows)
}
