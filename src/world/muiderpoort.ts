import * as T from 'three'
import type {Station} from '../core/network.ts'
import {labelTexture,placard,modelMat,Batch,type Pt} from './kit.ts'
import {bicycle,person,type Props} from './props.ts'
import {clock} from './architecture.ts'
import {perforatedSlab,ramp,runEscalators,type Ramp} from './berlin.ts'
import {islands,liftPhase,liftX,wellAt} from '../core/fixtures.ts'

// Schelling's fork station. The model straightens both platforms but keeps
// their different roofs and the high hall in the space between the routes.
// https://openresearch.amsterdam/image/2025/4/8/ambitiedocument_stationsomgeving_muiderpoort-653332677.pdf#page=9
const pi=Math.PI,sides=[-1,1]
const brick=0x955237,brickLight=0xc28057,pier=0xbeb795,stone=0xdad1b7
const steel=0x405356,light=0xfff2ca,lead=0x657272,navy=0x0f377a,cream=0xf0ead7
const windowTint=0x83b5c4,ochre=0xf2b429,blue=0x3b647b
const wellX=4.905,wellZ=.921
const westRoof={length:50.038,width:4.036,height:4.701,lights:3}
const eastRoof={length:55.812,width:4.344,height:4.701,lights:5}
export const muiderpoortRoof=(bank:Station)=>bank.annex?eastRoof:westRoof
// The same footprint is cut through the platform skin and the structural
// deck. At a crossing station it moves clear of the lower running lines.
type Opening=[number,number,number,number]
function holes(z:number,st?:Station):Opening[]{
  const x=wellAt(st),out:Opening[]=[[x-wellX,x+wellX,z-wellZ,z+wellZ]]
  if(st?.code==='RTD')out.push([11.8,23.26,z-1.014,z+1.014])
  return out
}
export function muiderpoortPlatform(b:Batch,surface:number,z:number,length:number,w:number,st?:Station){
  const cuts=holes(z,st)
  for(const [y,h,e,col] of [[surface-.02,1.42,0,0x817c70],[surface+.0005,.165,.046,0xbab5a6]]){
    const u=length/2+e,v=w/2+e
    perforatedSlab(b,y,h,[-u,u,z-v,z+v],cuts,col)
  }
}

function viaduct(st:Station,b:Batch,floor:number){
  const deck=st.y-.357,base=st.y-1.12,h=base-floor
  const holes=islands(st).map(z=>[-wellX,wellX,z-wellZ,z+wellZ] as [number,number,number,number])
  // Leave all four wells open through both the paving and the girder deck.
  perforatedSlab(b,deck,deck-base,[-44.62,44.62,-18.585,18.585],holes,0x697574)
  for(const k of sides)b.box(k*47.31,(deck+base)/2,0,5.38,deck-base,27.96,0x697574)
  for(const z of st.lanes)b.box(0,deck-.046,z,100,.142,4.389,0x635c56)
  for(const k of sides){
    b.box(0,deck+.047,k*18.479,89.282,.114,.316,stone)
    b.box(0,base+.296,k*18.47,89.24,.352,.338,steel)
    b.box(0,base+.113,k*18.56,89.24,.087,.298,pier)
    // Brick abutments, glazed bays and the stripe of dark ceramic tiles
    // that continues into the pedestrian and cycle passages.
    for(const [x,w] of [[-31.399,26.158],[25.677,37.576]]){
      const z=k*18.265
      b.box(x,floor+h/2,z,w,h,.471,brick)
      b.box(x,floor+.389,z,w,.778,.546,0x66594e)
      b.box(x,base-.332,z,w,.423,.659,pier)
      const n=x<0?4:6,step=w/n
      for(let i=0;i<n;i++){
        const u=x+(i+.5-n/2)*step
        b.box(u,floor+2.429,z+.249*k,step-.574,2.644,.071,brickLight)
        b.box(u,floor+2.386,z+.291*k,step-.989,2.411,.081,steel)
        for(let j=-1;j<=1;j++){
          const v=u+j*(step-1.16)/3
          b.box(v,floor+2.398,z+.337*k,(step-1.576)/3,2.175,.029,blue,(i+j)%3?.345:.797)
        }
        b.box(u,floor+3.012,z+.359*k,step-1.024,.092,.042,steel)
        b.box(u,floor+1.178,z+.339*k,step-.848,.107,.276,pier)
      }
    }
    // The staircases run in x. Their entrances all face the same strip.
    const x=k<0?-18.518:7.938
    b.box(x,floor+h/2,0,.61,h,36.86,stone)
    for(let j=0;j<4;j++)b.box(x,floor+.314+j*1.096,0,.677,j?.227:.626,36.895,0x445454)
    for(let j=-9;j<=9;j++)b.box(x,floor+h/2,j*1.937,.649,h,.041,0xa3a18f)
    for(const u of [-17.971,7.388]){
      b.box(u,floor+h/2,17.936*k,1.036,h,1.191,brick)
      b.box(u,base-.114,17.942*k,1.352,.228,1.361,pier)
      b.box(u,floor+.553,17.936*k,1.133,1.125,1.29,steel)
    }
  }
  // Longitudinal I-beams under the track seats, away from the wells.
  for(const z of st.lanes)for(const k of sides){
    const v=z+k*1.086
    b.box(0,base-.156,v,99.96,.318,.114,steel)
    b.box(0,base-.313,v,99.96,.098,.358,lead)
  }
  for(const u of [-41.17,-29.56,20.971,33.736,46.853]){
    for(const v of [-11.539,0,11.539]){
      b.box(u,floor+h/2,v,.944,h,1.178,brick)
      b.box(u,base-.216,v,1.297,.45,1.841,pier)
    }
  }
  for(const u of [-15.281,-9.775,6.038]){
    for(let j=-3;j<=3;j++){
      b.box(u,base-.428,j*4.951,.331,.126,4.294,steel)
      b.box(u,base-.498,j*4.951,.246,.045,4.254,light,-1.19)
    }
  }
}

// Separate landing at the stair head lets passengers turn either way.
// The glass lift opens on its other side, towards the hall repeaters.
function access(b:Batch,gl:Batch,z:number,floor:number,top:number){
  const d=top-floor,x=-wellX+.016,run=6.389,n=31,end=x+run
  b.beam([x,floor-.148,z],[end,top-.145,z],.235,pier,1.677)
  for(let i=0;i<n;i++){
    const u=x+run*i/n,y=floor+d*(i+1)/n
    b.slab(u+run/n*.5,y,z,run/n+.003,1.747,i===0||i===n-1?ochre:0xa79f8f)
    b.face([u,y-d/n,z-.873],[u,y,z-.873],[u,y,z+.873],[u,y-d/n,z+.873],0x817b6f)
  }
  b.box(2.169,top-.069,z,1.367,.139,1.877,0xbcb8a8)
  b.slab(2.156,top+.009,z,.149,1.698,ochre)
  for(const k of sides){
    const v=z+k*.88
    b.beam([x,floor+.99,v],[end,top+.985,v],.078,steel)
    b.beam([x,floor+.48,v],[end,top+.48,v],.084,lead)
    for(let j=0;j<=5;j++){
      const f=j/5
      b.box(x+run*f,floor+.382+d*f,v,.096,1.221,.083,lead)
    }
    b.box(-1.708,top+.986,v,6.534,.097,.102,steel)
    b.box(-1.708,top+.083,v,6.534,.163,.113,pier)
    for(let i=0;i<4;i++)b.box(x+i*1.587,top+.493,v,.074,.997,.087,steel)
    gl.panel(-1.712,top+.526,v,6.373,.803,windowTint)
  }
  b.box(x,top+.991,z,.117,.099,1.895,steel)
  for(const u of [2.941,4.795]){
    for(const k of sides)b.box(u,floor+(d+2.692)/2,z+k*.833,.109,d+2.71,.105,steel)
    for(const y of [floor,top]){
      b.box(u,y+2.136,z,.142,.262,1.736,navy)
      b.box(u,y+2.099,z,.151,.063,.675,light,-.973)
    }
  }
  for(const k of sides)gl.panel(3.87,floor+d/2+1.31,z+k*.836,1.884,d+2.6,windowTint)
  b.box(3.867,top+2.656,z,2.123,.151,1.863,lead)
  gl.at(3.867,top,z,-pi/2,()=>{
    for(const k of sides)gl.panel(0,1.063,.939*k,1.591,2.066,windowTint)
  })
  for(const k of sides){
    const v=z+k*.773
    b.box(-6.152,floor+.504,v,1.129,1.01,.173,steel)
    b.box(-6.251,floor+1.031,v,.761,.122,.211,ochre)
    b.box(-6.669,floor+.863,v,.13,.117,.119,0x49e69f,-1.32)
  }
}

// One instance per lift. Windows, indicator panel and floor travel
// together, stopping at both levels before changing direction.
export function liftCars(st:Station,p:Props,bottom:number,top:number,x=wellAt(st)+liftX,zones=[...new Set(islands(st))]){
  const c=new Batch()
  c.box(0,.022,0,1.684,.051,1.572,lead)
  c.box(0,2.002,0,1.706,.109,1.601,steel)
  c.box(0,1.936,0,1.568,.05,1.436,light,-1.063)
  for(const k of sides){
    c.box(.003,.412,k*.744,1.614,.764,.051,lead)
    c.box(.007,.849,k*.737,1.661,.087,.071,ochre)
    c.box(0,1.131,k*.743,1.608,.471,.044,blue,.487)
    for(const d of sides)c.box(d*.778,.977,k*.694,.078,1.96,.099,steel)
  }
  c.box(-.621,1.278,-.609,.158,.541,.122,ochre)
  // A brushed steel control panel travels with the car, inside the
  // glazed door. Raised buttons remain visible while passing a slab.
  c.box(.745,1.219,.584,.079,1.347,.218,lead)
  c.box(.697,1.469,.584,.019,.669,.188,0x263a40)
  c.box(.687,1.732,.584,.015,.017,.135,0x81f6bd,-.862)
  for(const k of sides){
    const h=1.448+k*.113
    c.box(.681,h,.584,.021,.157,.137,0x99a7a9)
    c.box(.663,h,.584,.016,.121,.107,0x38454c)
    for(const j of sides)c.beam([.652,h+k*.022,.584],[.652,h-k*.019,.584+j*.032],.009,light,.009,-1.36)
  }
  c.box(.692,1.042,.584,.018,.138,.141,ochre)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)c.box(.697,.796+i*.029,.534+j*.033,.026,.011,.012,steel)
  const mesh=new T.InstancedMesh(c.geometry(),modelMat,zones.length)
  mesh.name=st.code+' lifts'
  mesh.boundingSphere=new T.Sphere(new T.Vector3(x,(bottom+top)/2,0),Math.hypot(Math.max(...zones.map(Math.abs))+1.22,(top-bottom)/2+2.32))
  const m=new T.Matrix4()
  const move=(time:number)=>{
    zones.forEach((z,i)=>{
      const y=bottom+(top-bottom)*liftPhase(st,i,time)
      mesh.setMatrixAt(i,m.makeTranslation(x,y,z))
    })
    mesh.instanceMatrix.needsUpdate=true
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  move(0);p.updates.push(sim=>move(sim.sceneTime))
  p.root.add(mesh)
}

// Five short rooflights on the eastern shelters, three on the west side.
// The same stairwell cut-out fits the two elevated Amsterdam stations.
export function platformAccess(st:Station,b:Batch,gl:Batch,p:Props,floor:number,width:number){
  const zones=[...new Set(islands(st))],wells=zones.flatMap(z=>holes(z,st))
  perforatedSlab(b,st.y-.357,.788,[-50,50,-width,width],wells,0x747b80)
  const flights:Ramp[]=[]
  // An enamel identification strip runs along the inside of the deck
  // opening, outside the lift car's swept volume. Share it across shafts.
  const de=st.language==='de',bg=de?'#132d61':st.country==='BE'?'#006798':'#12376e'
  const face=labelTexture(640,216,g=>{
    g.fillStyle=bg;g.fillRect(0,0,640,216)
    g.fillStyle=de?'#e84744':'#ffd03c';g.fillRect(0,0,640,11)
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff'
    g.font='bold 64px Arial';g.fillText(st.name,320,77,594)
    g.font='43px Arial';g.fillText(de?'↑  Gleise      ↓  Ausgang':st.language==='fr'?'↑  Quais      ↓  Sortie':'↑  Sporen      ↓  Uitgang',320,159,601)
  })
  for(const z of zones){
    const x=wellAt(st)
    b.box(x+wellX-.017,st.y-.144,z,.033,1.865,1.744,lead)
    for(const k of sides)b.box(x+wellX-.047,st.y-.154+.467*k,z,.03,.047,1.55,light,-.686)
    const strip=placard(p.root,face,x+wellX-.057,st.y-.171,z,1.342,.451,pi/2)
    p.indoor.push(strip)
    if(x){
      // Two flights give a full-height viaduct a proper intermediate
      // landing. The lower part lies outside the swept rail envelope.
      const landing=floor+4.24
      b.box(x-.36,(landing+floor)/2,z,9.44,landing-floor,1.882,pier)
      b.box(x-.36,landing-.042,z,9.48,.097,2.037,steel)
      for(let i=0;i<23;i++){
        const u=x+4.75+(22-i)*.266,y=4.24*(i+1)/23
        b.box(u,floor+y/2,z,.271,y,1.944,pier)
      }
      for(const k of sides)b.beam([x+10.84,floor+.88,z+k*.902],[x+4.64,landing+.883,z+k*.902],.092,steel)
      b.at(x,0,0,0,()=>gl.at(x,0,0,0,()=>access(b,gl,z,landing,st.y+1.046)))
    }else access(b,gl,z,floor,st.y+1.046)
    if(st.code==='RTD')ramp(b,gl,flights,11.8,z,0,floor,st.y+1.046,11.46)
  }
  if(flights.length)runEscalators(p,flights)
  liftCars(st,p,floor+(st.deck===3?4.24:0),st.y+1.046)
}

function canopy(b:Batch,gl:Batch,z:number,y:number,bank:Station){
  const {length:len,width,height,lights:count}=muiderpoortRoof(bank)
  const span=len/count,split=.739,roof=y+height,reach=width/2,east=!!bank.annex
  for(const k of sides){
    const w=reach-split
    b.box(0,roof,z+k*(reach-w/2),len,.166,w,0xacafa3)
    b.box(0,roof+.004,z+k*reach,len+.051,.258,.119,0x456463)
    b.box(0,roof-.161,z+k*1.487,len-.075,.152,.237,stone)
    b.box(0,roof-.252,z+k*1.49,len-.127,.052,.162,light,-1.21)
    for(let i=1;i<29;i++)b.box((i/29-.5)*len,roof+.087,z+k*(reach-w/2),.031,.021,w,lead)
  }
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*span,r=span*.361
    for(const k of sides){
      const v=z+k*split
      gl.face([x-r,roof,v],[x+r,roof,v],[x+r,roof+.521,z],[x-r,roof+.521,z],windowTint)
      b.box(x,roof,v,span,.194,.095,steel)
      b.box(x+k*(span*.5+r)*.5,roof,z,span*.5-r,.177,split*2,0xacae9f)
      for(let j=-2;j<=2;j++){
        const u=x+r*j/2
        b.beam([u,roof+.008,v],[u,roof+.529,z],.071,steel)
      }
      const u=x+r*k
      gl.face([u,roof,z-split],[u,roof,z+split],[u,roof+.514,z],null,windowTint)
    }
    b.box(x,roof+.512,z,2*r,.111,.123,lead)
  }
  // The post coordinates avoid signs, benches and the stair approaches.
  for(const x of [-24.38,-16.541,-9.36,9.36,16.541,24.38]){
    for(const dx of east?[-.526,.526]:[0]){
      b.box(x,y+2.263,z+dx,.225,4.534,.227,steel)
      b.box(x,y+.312,z+dx,.331,.615,.374,pier)
    }
    for(const k of sides){
      b.beam([x,y+3.394,z+k*(east?.526:0)],[x,roof-.126,z+k*1.921],.129,steel)
      b.beam([x,y+3.677,z+k*(east?.526:0)],[x+k*1.879,roof-.154,z+k*(east?.526:0)],.116,steel)
    }
    b.box(x,roof-.164,z,.267,.256,reach*2,steel)
  }
}

// Elevated white signal box, on an enclosed staircase and two front
// piers. The balcony and its rounded visor cantilever over the platforms.
function signalBox(b:Batch,ground:number,mid:number){
  b.at(38.36,ground,mid,0,()=>{
    const base=11.916,level=16.177,roof=19.874
    b.box(-2.686,base/2,0,3.227,base,1.968,pier)
    for(const k of sides){
      b.box(2.716,base/2,k*.717,.562,base,.563,pier)
      b.box(2.716,.772,k*.717,.716,1.534,.711,steel)
      b.box(2.716,base-.628,k*.717,.877,1.253,.841,cream)
      b.box(-2.592,base*.5,k*.997,2.661,base-.406,.079,steel)
      for(let i=0;i<4;i++){
        b.box(-2.589,1.616+i*2.807,k*1.034,2.397,2.566,.046,blue,.404)
        b.box(-2.613,1.952+i*2.807,k*1.058,2.487,.087,.041,lead)
      }
      b.box(-2.595,base*.5,k*1.06,.147,base-.399,.097,cream)
      b.beam([2.715,10.06,k*.716],[2.714,base,k*2.159],.282,pier)
    }
    b.box(0,(level+base)/2,0,9.022,level-base,5.296,cream)
    b.box(0,base+.121,0,9.194,.259,5.513,stone)
    for(const k of sides){
      b.at(0,0,k*2.659,k>0?0:pi,()=>{
        for(const j of [-1,0,1]){
          b.ring(-3.413,13.862+j*.953,.022,.361,.361,steel,14)
          b.ring(-3.413,13.862+j*.953,.044,.265,.265,blue,14,.548)
        }
        for(let j=-2;j<=2;j++){
          const x=.969+j*1.265
          b.panel(x,14.388,0,1.171,1.96,steel)
          b.panel(x,14.388,.021,1.045,1.836,blue,j%2?.361:.681)
          b.panel(x,14.671,.035,1.112,.082,steel)
        }
      })
    }
    for(const k of sides)b.at(k*4.523,0,0,-k*pi/2,()=>{
      b.panel(0,14.399,0,4.682,1.934,steel)
      for(let i=-1;i<=1;i++)b.panel(i*1.486,14.405,.012,1.397,1.804,blue,.695)
    })
    b.box(0,(level+roof)/2,0,9.609,roof-level,5.929,cream)
    b.box(0,18.199,0,9.705,2.435,6.052,steel)
    for(const k of sides){
      for(let j=-4;j<=4;j++){
        const x=j*1.053
        b.box(x,18.197,k*3.053,.975,2.293,.038,j%3?0x4c8398:0x6093a4,j%3?.698:.479)
      }
      for(let j=-2;j<=2;j++)b.box(k*4.884,18.197,j*1.173,.038,2.293,1.083,0x6093a4,.64)
      b.box(0,18.868,k*3.093,9.644,.092,.063,steel)
      b.box(k*4.925,18.868,0,.062,.092,6.166,steel)
      b.box(0,16.936,k*3.044,9.953,.145,.311,stone)
    }
    // A capsule in plan, extruded without coincident top faces.
    const outline=(r:number)=>{
      const pts:[number,number][]=[]
      for(const k of sides){
        for(let j=0;j<=10;j++){
          const a=pi*j/10
          pts.push([k*(3.078+Math.sin(a)*r),-k*Math.cos(a)*r])
        }
        for(let j=1;j<=4;j++)pts.push([k*(3.078-j*1.2312),k*r])
      }
      return pts
    }
    for(const [y,r,h,c] of [[level,3.745,.314,stone],[roof,3.925,.274,cream],[roof+.217,3.988,.161,lead]]){
      const pts=outline(r)
      for(let i=0;i<pts.length;i++){
        const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length]
        const hi:Pt=[x,y+h*.5,z],lo:Pt=[x,y-h*.5,z]
        const to:Pt=[u,y+h*.5,v],from:Pt=[u,y-h*.5,v]
        b.face(hi,to,from,lo,c)
        b.face([0,y+h*.5,0],hi,to,null,c)
        b.face([0,y-h*.5,0],from,lo,null,c)
        if(y===level){
          b.box(x,y+.593,z,.062,1.131,.062,steel)
          for(const t of [.628,1.162])b.beam([x,y+t,z],[u,y+t,v],.073,steel)
        }
      }
    }
    b.box(-1.141,20.349,.541,2.389,.731,1.889,stone)
    b.box(-1.141,20.733,.541,2.527,.099,2.013,lead)
    b.cylinder(-1.143,22.212,.542,.066,3.181,steel,.044,6)
    b.orb(-1.143,23.829,.542,.11,.137,.11,0xff5330,6,3,-1.029)
  })
}

function hall(st:Station,b:Batch,p:Props,mid:number,floor:number){
  const front=56.156
  b.at(0,floor,mid,0,()=>{
    // High nave, low side aisles and the traditional west chimney.
    b.box(50.719,6.463,0,10.874,12.926,6.266,brick)
    b.extrudeX(44.997,56.431,[[12.889,-3.457],[13.802,0],[12.889,3.457],[12.734,3.457],[13.627,0],[12.734,-3.457]],lead)
    for(const k of sides){
      b.beam([45.091,12.913,3.371*k],[56.417,12.913,3.371*k],.121,stone)
      b.box(50.719,3.344,k*4.243,10.866,6.684,2.253,brick)
      b.box(50.735,6.662,k*4.247,11.159,.297,2.515,stone)
      b.box(50.727,6.871,k*4.243,11.241,.127,2.59,lead)
      for(let j=-2;j<=2;j++){
        const x=50.721+j*2.036
        b.box(x,9.647,k*3.159,1.801,3.899,.121,steel)
        for(const t of sides)b.box(x+t*.409,9.647,k*3.237,.727,3.679,.068,blue,.697+j*.101)
        b.box(x,10.453,k*3.286,1.761,.094,.072,steel)
        b.box(x,3.251,k*5.386,1.747,3.707,.142,steel)
        b.box(x,3.217,k*5.482,1.591,3.531,.055,blue,.499)
        b.box(x,4.074,k*5.535,1.666,.093,.072,steel)
        b.box(x,1.349,k*5.46,1.831,.136,.247,stone)
      }
    }
    b.box(47.052,8.413,4.124,1.332,16.823,1.115,brick)
    b.box(47.052,16.921,4.124,1.478,.244,1.275,stone)
    b.box(47.052,17.107,4.124,1.157,.136,.841,steel)
    b.at(front,0,0,-pi/2,()=>{
      b.panel(0,6.167,.047,5.862,11.853,steel)
      for(let i=-3;i<=3;i++)for(let j=0;j<6;j++){
        b.panel(i*.802,4.792+j*1.308,.088,.721,1.212,(i+j)%3?0x3e6880:0x5c8b9e,1.061-Math.abs(i)*.138)
      }
      for(let i=-2;i<=2;i++){
        b.panel(i*1.069,1.59,.102,.965,2.973,blue,.724)
        b.panel(i*1.069,1.033,.127,.938,.114,stone)
      }
      for(const k of sides){
        b.box(k*3.011,6.341,.151,.354,12.671,.496,brickLight)
        b.box(k*3.011,12.601,.227,.505,.312,.577,stone)
        b.box(k*4.254,3.095,.141,1.855,4.65,.226,steel)
        for(const t of sides)b.panel(k*4.254+t*.419,3.107,.264,.777,4.301,blue,.71)
        b.box(k*4.27,1.114,.257,1.97,2.232,.284,brickLight)
      }
      b.face([-3.106,12.899,.047],[3.106,12.899,.047],[0,13.678,.047],null,brick)
      b.box(0,12.363,.142,6.179,.214,.398,stone)
      // Six inset lights over the entry. This is also the shelter for
      // bicycles in front of the former ticket hall.
      b.box(0,3.746,1.961,10.497,.303,3.993,pier)
      b.box(0,3.861,3.956,10.524,.291,.101,lead)
      b.box(0,3.592,3.934,8.356,.853,.154,steel)
      for(let j=0;j<6;j++){
        const x=(j-2.5)*1.524
        b.box(x,3.948,2.182,1.208,.162,1.415,steel)
        b.box(x,4.053,2.182,1.047,.063,1.264,windowTint)
        b.box(x,3.576,2.182,1.092,.077,1.327,light,-.874)
      }
      for(const k of sides){
        b.box(k*4.79,1.83,3.239,.21,3.672,.22,steel)
        b.box(k*4.79,.358,3.239,.349,.709,.352,stone)
        b.beam([k*4.796,2.801,3.239],[k*3.831,3.614,3.239],.122,steel)
      }
    })
    // Circular window in the north wall. Original leadwork and a flock
    // of birds echo the oculus without sampling any existing artwork.
    b.at(45.233,9.629,0,pi/2,()=>{
      b.ring(0,0,0,2.248,2.248,stone,32)
      b.ring(0,0,.036,2.048,2.048,blue,32,.821)
      for(let i=0;i<16;i++){
        const a=i*pi/8
        b.beam([Math.cos(a)*1.328,Math.sin(a)*1.328,.072],[Math.cos(a)*2.073,Math.sin(a)*2.073,.072],.071,steel)
      }
      b.ring(0,0,.074,1.39,.077,ochre,20)
      for(const [x,y]of [[-.584,-.593],[-.22,.361],[.592,-.213]]){
        for(const k of sides)b.beam([x,y,.098],[x+k*.356,y+.244,.103],.113,cream)
      }
    })
    // The two inner overhead portal legs would otherwise land in the
    // entrance. Tie the crossbars to the roof over the centre doors.
    b.box(57.5,st.y-floor+8.645,0,.284,.293,2.168,0x465d61)
    for(const k of sides)b.beam([57.5,st.y-floor+8.645,k*1.21],[56.302,12.701,k*3.004],.186,steel)
    b.box(53.618,8.638,3.15,3.568,3.453,.459,brick)
    clock(b,53.618,8.648,3.423,1.445,p)
  })
  const title=labelTexture(1024,96,g=>{
    g.fillStyle='#ebdebf';g.fillRect(0,0,1024,96)
    g.font='bold 66px Arial';g.fillStyle='#213638';g.textAlign='center'
    g.fillText('AMSTERDAM MUIDERPOORT',512,73,986)
  })
  placard(p.root,title,front+4.033,floor+3.596,mid,8.188,.765,-pi/2)
  signalBox(b,floor,mid)
}

function entrance(b:Batch,gl:Batch,p:Props,east:boolean,y:number){
  const side=east?-1:1,z=18.579*side
  b.at(-10.699,y,z,east?pi:0,()=>{
    b.box(0,3.814,.947,8.454,.285,2.147,lead)
    b.box(0,3.661,1.055,8.281,.093,1.888,stone)
    b.box(0,3.248,1.706,6.219,.817,.163,navy)
    for(const k of sides){
      b.box(k*2.573,3.686,1.163,1.666,.154,.298,light,-1.24)
      b.beam([k*3.921,3.911,1.929],[k*3.921,4.622,.087],.124,steel)
    }
    for(let j=0;j<2;j++){
      const v=side*(5.761+j*1.109)
      b.box(v,.932,.618,.93,1.855,.733,navy)
      b.box(v,1.355,.904,.833,.956,.287,ochre)
      b.panel(v,1.424,1.056,.621,.446,0x212d34)
      b.panel(v,1.424,1.078,.57,.375,0x83bed4,-.391)
      b.panel(v,.512,.997,.664,.148,steel)
    }
  })
  const guide=labelTexture(768,96,g=>{
    g.fillStyle='#103572';g.fillRect(0,0,768,96)
    g.font='bold 53px Arial';g.fillStyle='#fff';g.textAlign='center'
    g.fillText('↑   Treinen',156,68)
    g.fillStyle='#ffca18';g.fillRect(325,7,132,82)
    g.fillStyle='#133568';g.fillText(east?'2 / 3':'8 / 9',391,69,123)
    g.fillStyle='white';g.font='bold 39px Arial';g.fillText('Muiderpoort',612,62,273)
  })
  placard(p.root,guide,-10.699,y+3.248,z+side*1.797,6.126,.766,east?pi:0)
  const local=labelTexture(512,96,g=>{
    g.fillStyle='#143572';g.fillRect(0,0,512,96)
    g.fillStyle='#fff';g.font='bold 55px Arial';g.textAlign='center'
    g.fillText('Sporen  '+(east?'2 – 3':'8 – 9')+'    ↑',256,68,476)
  })
  for(const v of [-16.066,-7.019,7.019,16.066]){
    b.box(-6.122,y+3.162,v,.139,.563,2.656,navy)
    for(const k of sides)b.box(-6.122,y+3.998,v+1.008*k,.051,1.136,.057,steel)
    placard(p.root,local,-6.208,y+3.162,v,2.592,.485,pi/2)
    b.slab(-8.119,y+.029,v,1.735,.363,stone)
    for(const k of sides)b.slab(-5.815,y+.028,v+k*.588,2.289,.08,ochre)
  }
  const directions=labelTexture(768,96,g=>{
    g.fillStyle='#ffcb1b';g.fillRect(0,0,768,96)
    g.fillStyle='#0e2d59';g.font='bold 53px Arial';g.textAlign='center'
    g.fillText('↑   Uitgang    '+(east?'Celebesstraat':'Domselaerstraat'),384,68,732)
  })
  for(const v of [-10.967,12.116]){
    b.box(-10.286,y+3.229,v,4.704,.662,.155,navy)
    for(const k of sides)b.box(-10.284+1.943*k,y+4.047,v,.052,1.077,.052,steel)
    placard(p.root,directions,-10.287,y+3.229,v-side*.096,4.577,.572,east?0:pi)
  }
  // One low run of covered bicycle racks on either side of the portal.
  for(const x of [-29.759,21.103]){
    const v=side*20.526
    for(const k of sides){
      b.box(x+k*5.815,y+1.131,v,.129,2.272,.159,steel)
      b.box(x,y+2.297,v+k*1.194,12.438,.138,.156,steel)
      b.box(x+k*5.835,y+2.23,v,.135,.197,2.48,steel)
    }
    b.box(x,y+.574,v,11.791,.092,.086,steel)
    gl.box(x,y+2.298,v,12.199,.068,2.284,windowTint)
    for(let i=-7;i<=7;i++){
      const id=(i+8+(east?2:1))%6
      if((i+(x>0?3:4))%7===0)continue
      p.place('park'+id,()=>bicycle(id,false),x+i*.731,y+.023,v+.126*(i%2),pi*.461,.971)
    }
  }
}

// A single uninterrupted footway and bidirectional red cycle path from
// Domselaerstraat to Celebesstraat, with stairs to each platform.
function square(b:Batch,p:Props,y:number,off:number){
  const lo=off-40.443,hi=23.549,depth=hi-lo,z=(lo+hi)/2,mid=off/2
  const west=off-22.676
  b.box(6.64,y-.104,(west+hi)/2,113.361,.208,hi-west,0xb7af9f)
  b.box(0,y-.132,(lo+west)/2,102.046,.264,west-lo,0xb1ab9c)
  b.slab(-10.571,y+.009,z,5.789,depth,0xd1c7b5)
  b.slab(-15.25,y+.014,z,3.486,depth,0xa94f3f)
  b.slab(-13.466,y+.021,z,.205,depth,cream)
  // Raised crossings meet the two red street cycle tracks. A shallow
  // ramp bridges the change of level at the dropped kerb.
  for(const [a,d]of [[hi-1.964,24.273],[lo+.783,off-41.596]]){
    b.face([-16.994,y+.017,a],[-13.503,y+.017,a],[-13.503,y+.077,d],[-16.994,y+.077,d],0xa94f3f)
    for(const x of [-17.046,-13.452])
      b.beam([x,y+.017,a],[x,y+.079,d],.027,cream,.084)
  }
  for(let j=0;j<61;j++)b.slab(-15.25,y+.025,lo+1.71*j,.061,.694,cream)
  for(const k of sides){
    b.slab(-10.587+k*1.662,y+.023,z,.111,depth,stone)
    for(let j=0;j<7;j++){
      const id=(j+3+(k<0?3:0))%7
      p.animate('person'+id,()=>person(id),lo+.415,hi-.389,10.515+.816*k,y+.027,pi/2,
        k*(.973+.076*k),.789+j*depth/7+3.419*k,.092,true)
      if(j<3)p.animate('bike'+id,()=>bicycle(id,true),lo+.558,hi-.663,15.244+.746*k,
        y+.028,pi/2,k*(3.361+.27*k),5.018+j*depth/3+k*1.164,.033)
    }
    for(let i=0;i<2;i++){
      const x=k*(19.521+i*17.845),v=off-31.166
      b.box(x,y+.16,v,11.159,.331,5.631,stone)
      b.slab(x,y+.329,v,10.813,5.363,0x6d8d45)
      for(const d of sides){
        p.tree(x+d*3.242,y+.325,v,6.226+d*.452,'park')
        p.shrub(x+1.515*d,y+.351,v-.162,1.531)
      }
      p.lamp(x+5.64,y+.029,v+3.246)
    }
  }
  for(const x of [-7.444,4.726])for(const v of [off-21.532,21.482]){
    p.person(x,y+.017,v,pi*.237)
    p.person(x+.698,y+.017,v-.703,-pi*.638)
  }
  // Inset pavement round the south entrance, well inside the rail legs.
  b.box(68.246,y-.158,mid,17.138,.309,28.346,0xb2a995)
  b.slab(62.158,y+.008,mid,11.531,10.799,0x996c54)
  const circle=69.177
  b.cylinder(circle,y+.002,mid,7.329,.062,0x996c54,7.329,24)
  b.cylinder(circle,y+.041,mid,5.747,.036,0xc1ad95,5.747,24)
  b.cylinder(circle,y+.268,mid,3.065,.415,pier,3.065,16)
  b.cylinder(circle,y+.49,mid,2.884,.052,0x6c8941,2.884,16)
  b.cylinder(circle,y+3.33,mid,.117,5.766,steel,.079,8)
  b.cylinder(circle,y+6.462,mid,.423,.528,light,.582,8,-1.061)
  b.cylinder(circle,y+6.772,mid,.657,.145,steel,.423,8)
  for(let i=0;i<9;i++){
    const a=i*pi*2/9
    b.orb(circle+1.687*Math.cos(a),y+.838,mid+1.687*Math.sin(a),.797,.764,.818,i%3?0x689343:0x8bb14d,6,3)
  }
  for(let i=0;i<7;i++)b.slab(56.676+i*1.082,y+.013,mid,.039,10.805,0xb98d75)
  for(const k of sides){
    b.slab(60.703,y+.018,mid+k*2.013,8.699,.166,stone)
    for(let j=0;j<5;j++){
      const id=(j+(k<0?2:0))%6
      p.place('park'+id,()=>bicycle(id,false),57.282+j*.911,y+.037,mid+k*3.989,pi*.397)
    }
    for(let j=0;j<2;j++){
      const id=1+j+(k<0?3:0)
      p.animate('person'+id,()=>person(id),56.594,65.979,mid+1.109*k,
        y+.084,0,.87*k,3.869+j*4.481+1.894*k,.075,true)
    }
  }
}

export function muiderpoortApproach(st:Station,b:Batch){
  if(!st.wing)return
  const mid=st.wing.annex/2,y=st.ground+.19
  b.at(0,y,mid,0,()=>{
    b.box(50.72,3.357,0,10.87,6.714,10.751,brick)
    b.box(50.72,9.712,0,10.847,6.536,6.181,brick)
    b.box(50.72,9.713,0,10.808,3.802,6.223,blue,.513)
    b.box(56.166,7.545,0,.124,8.673,5.891,blue,.766)
    b.box(57.987,3.66,0,4.062,.291,10.585,pier)
    b.box(50.718,13.141,0,11.317,.423,6.559,lead)
    b.box(47.052,11.833,4.124,1.378,10.322,1.163,brick)
    b.box(35.674,5.99,0,3.198,11.996,1.965,pier)
    b.box(41.076,5.99,0,.556,11.996,1.674,stone)
    b.box(38.36,14.045,0,9.028,4.277,5.289,cream)
    b.box(38.36,18.118,0,9.715,3.365,6.076,blue,.59)
    for(const h of [16.21,19.947])b.box(38.36,h,0,12.609,.514,7.624,stone)
  })
  for(const z of [0,st.wing.annex])for(const k of sides){
    for(const [x,w] of [[-31.399,26.158],[25.677,37.576]])
      b.box(x,y+2.237,z+18.178*k,w,4.638,.593,brick)
    b.box(0,y+5.119,z+18.389*k,89.121,.151,.411,stone)
  }
}

export function muiderpoort(st:Station,b:Batch,glass:Batch,p:Props){
  if(!st.main.wing)return
  const floor=st.ground+.19,top=st.y+1.046,east=!!st.annex
  viaduct(st,b,floor)
  liftCars(st,p,floor,top)
  for(const z of islands(st)){
    canopy(b,glass,z,top,st)
    access(b,glass,z,floor,top)
  }
  entrance(b,glass,p,east,floor)
  if(!east){
    square(b,p,floor,st.main.wing.annex)
    hall(st,b,p,st.main.wing.annex/2,floor)
  }
}
