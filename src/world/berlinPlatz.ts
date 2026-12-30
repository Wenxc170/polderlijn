import type {Texture} from 'three'
import type {Station} from '../core/network.ts'
import {type Batch,type Pt,labelTexture,placard} from './kit.ts'
import {type Props,person} from './props.ts'
import {clockFace} from './signs.ts'
import {sign} from './hubDetails.ts'

const pi=Math.PI,sides=[-1,1],steel=0x5c737e,silver=0xcad4d0,zinc=0x90a5ac,white=0xe3e6de
const ink=0x21333d,navy=0x0c2656,red=0xdc2034,pane=0x466775,light=0xffecd0

// The crossing of the two railway levels is already modelled in berlin.ts.
// Reinforce the daylight silhouette of the Stadtbahn roof and illuminate
// the upper platforms where the eastern and western spans meet the towers.
function stadtbahn(st:Station,b:Batch,p:Props){
  const deck=st.y,high=deck+8.82,r=19.07,rise=7.38
  const phi=2*Math.atan(rise/r),radius=r/Math.sin(phi)
  const dial=labelTexture(192,192,g=>clockFace(g,96,96,93,0))
  let minute=-1
  p.updates.push(sim=>{
    const t=sim.weather.clock,now=Math.floor(t/60)
    if(now===minute)return
    clockFace(dial.image.getContext('2d')!,96,96,93,t,'#18232c',false)
    dial.needsUpdate=true;minute=now
  })
  const bow=(x:number,i:number,offset=0):Pt=>{
    const a=(2*i/22-1)*phi
    return [x,high+rise-radius+(radius+offset)*Math.cos(a),(radius+offset)*Math.sin(a)]
  }
  for(const k of sides){
    // Three shallow arch trusses on each outer span. Their tie rods
    // attach to the same base curve as the existing photovoltaic skin.
    for(const u of [26.938,40.974,54.861]){
      const x=k*u
      for(let i=0;i<22;i++){
        const h=(t:number)=>.323+1.086*Math.sin(pi*t/22)
        const a=bow(x,i,h(i)),d=bow(x,i+1,h(i+1))
        b.beam(a,d,.166,silver,.231)
        b.beam(i%2?a:d,bow(x,i%2?i+1:i,.053),.073,steel)
        if(i%2===0)b.beam(a,bow(x,i,.028),.082,silver)
      }
      for(const v of sides){
        b.beam([x,deck+.07,v*19.56],[x,high+.295,v*19.359],.367,silver,.396)
        b.beam([x,deck+2.788,v*19.56],[x-2.181*k,high,v*19.263],.144,steel)
        b.box(x,deck+.021,19.423*v,.741,.738,1.041,ink)
      }
    }
    // Glazed penthouses and louvred ends on the two Bügelbauten.
    const x=17.94*k,y=deck+27.6
    for(const v of sides){
      b.box(x+v*3.428,y+.776,0,.113,.312,56.976,silver)
      b.box(x+v*3.414,y+.613,0,.064,.079,55.983,light,-.424)
      b.box(x,y+1.042,v*23.658,5.613,.577,6.742,steel)
      for(let j=-4;j<=4;j++)b.box(x,y+1.384,v*23.658+j*.697,5.431,.092,.177,ink)
      b.box(x,y+.964,v*10.209,5.921,.117,17.993,0x4c737d,.099)
      for(let j=-5;j<=5;j++)b.box(x,y+1.075,v*10.209+1.684*j,5.884,.102,.11,silver)
      for(const s of sides){
        const a=x+s*4.814
        b.box(a,y+.02,v*16.862,.23,.302,33.732,silver)
        b.box(a,y-9.633,v*16.882,.226,.156,33.589,light,-.524)
      }
    }
    for(const v of [-16.066,-7.019,7.019,16.066]){
      const x=k*37.912
      b.box(x,deck+7.972,v,32.727,.157,.157,steel)
      for(let i=-2;i<=2;i++){
        const u=x+i*6.447
        b.box(u,deck+7.464,v,.083,1.054,.093,steel)
        b.box(u,deck+6.904,v,4.624,.183,.454,silver)
        b.box(u,deck+6.787,v,4.487,.077,.381,light,-.758)
      }
      for(const u of [x-13.86,x+13.86])b.box(u,deck+8.429,v,.094,.982,.091,steel)
      if(Math.abs(v)<10)continue
      const a=k*38.926
      b.box(a,deck+6.471,v,.143,2.971,.144,steel)
      b.box(a,deck+4.995,v,.263,1.649,1.569,ink)
      for(const s of sides)placard(p.root,dial,a-s*.148,deck+4.995,v,1.541,1.541,s*pi/2)
    }
  }
}

// A miniature bronze wheel study at the north entrance. The off-axis
// hub and a curved brass ribbon suggest motion from either direction.
function wheel(b:Batch,y:number){
  const brass=0xac8756,bronze=0x615541,copper=0x81734f
  b.at(-29.468,y,-32.224,pi-.386,()=>{
    b.cylinder(0,.162,0,4.014,.324,0x887e68,3.916,18)
    b.cylinder(0,.388,0,3.835,.167,0xc0ac86,3.726,18)
    b.box(0,.77,0,3.214,.648,1.675,bronze)
    for(const k of sides){
      b.ring(0,4.08,.481*k,3.487,.527,bronze,40)
      b.ring(0,4.08,.523*k,3.177,.113,brass,40)
      b.ring(-.516,3.761,.587*k,.803,.803,copper,16)
      b.ring(-.516,3.761,.611*k,.451,.45,bronze,16)
    }
    const at=(i:number,z:number,r:number):Pt=>[r*Math.cos(i*pi/20),4.08+r*Math.sin(i*pi/20),z]
    for(let j=0;j<40;j++){
      for(const r of [2.961,3.487])b.face(at(j,.482,r),at(j+1,.482,r),at(j+1,-.482,r),at(j,-.482,r),r>3?copper:bronze)
      if(j%5===0)b.beam([-.516,3.761,0],at(j+1,0,3.067),.178,bronze,.137)
    }
    for(let i=0;i<32;i++){
      const sweep=(t:number):Pt=>[4.227*Math.sin(t*.205-2.222),2.541+t*.166+.621*Math.cos(t*.371),1.292*Math.cos(t*.205-2.222)]
      b.beam(sweep(i),sweep(i+1),.298,brass,.446)
    }
    for(const k of sides)b.box(k*2.351,.498,.314,.557,.095,.193,light,-.866)
  })
}

// Fine door details, real-time departures and suburban-rail wayfinding
// share each entrance. Both clock faces and all indoor lifts stay visible.
function entrances(st:Station,b:Batch,p:Props,board:Texture){
  const y=st.ground+.163
  const logo=labelTexture(384,192,g=>{
    g.fillStyle='#0e284f';g.fillRect(0,0,384,192)
    g.fillStyle='#098752';g.beginPath();g.arc(95,96,81,0,2*pi);g.fill()
    g.fillStyle='#0165ac';g.fillRect(205,17,159,159)
    g.fillStyle='#fff';g.textAlign='center';g.font='bold 144px Arial'
    g.fillText('S',95,147);g.fillText('U',285,147)
  })
  for(const k of sides){
    const a=k>0?0:pi,z=k*35.643
    const name=k>0?'Washingtonplatz':'Europaplatz'
    sign(b,p,name,0,y+3.719,35.484*k,10.259,.942,a,ink)
    for(let j=-3;j<=3;j++){
      const x=j*3.4
      b.box(x,y+2.352,k*33.502,3.211,.104,.089,red,-.343)
      b.box(x,y+.107,k*33.432,3.018,.189,.077,silver)
      for(const s of sides)b.box(x+s*.112,y+1.202,k*33.512,.042,.681,.128,silver)
      b.box(x,y+3.072,k*33.55,1.291,.068,.226,light,-.667)
    }
    for(const s of sides){
      const x=s*19.911
      if(s===k){
        b.box(x,y+2.217,z,4.763,4.443,.644,ink)
        b.box(x,y+4.51,z,4.978,.155,.831,silver)
        b.box(x,y+.178,z,5.095,.368,.869,steel)
        sign(b,p,'Berlin Hauptbahnhof',x,y+3.904,z+k*.391,4.537,.627,a,navy)
        placard(p.root,board,x,y+2.527,z+k*.338,4.548,1.848,a)
        sign(b,p,'↑   Stadtbahn       ↓   Tief',x,y+1.14,z+k*.394,4.532,.536,a,navy)
      }else{
        b.box(x,y+2.497,z,2.867,5.019,.492,navy)
        b.box(x,y+5.031,z,3.007,.227,.642,silver)
        b.box(x,y+.237,z,3.142,.482,.77,ink)
        placard(p.root,logo,x,y+4.171,z+k*.271,2.714,1.357,a)
        sign(b,p,k>0?'Bus    ·    Taxi':'Tram    ·    Bus',x,y+2.765,z+k*.341,2.716,.526,a,navy)
        sign(b,p,k>0?'Spree   ↗':'Invalidenstr.   ↗',x,y+1.984,z+k*.341,2.739,.547,a,navy)
        b.box(x,y+.733,z+k*.277,2.559,.071,.074,light,-.861)
      }
      const u=s*7.82
      b.slab(u,y+.018,k*35.995,.44,5.023,0xe9e3ca)
      for(const v of [-.144,0,.144])b.slab(u+v,y+.025,k*35.995,.041,5.019,0xaeaa98)
      b.slab(u,y+.021,k*38.351,.742,.317,white)
    }
  }
}

function viaduct(st:Station,b:Batch,g:Batch,p:Props){
  const y=st.ground+.162,top=st.y-1.561,h=top-y
  for(const k of sides)for(const j of sides){
    const x=40.823*j,z=17.497*k,a=k>0?0:pi
    const title=k>0?j>0?'Reisebedarf':'Bäckerei':j>0?'Fahrradstation':'Buch & Presse'
    b.box(x,y+h/2,k*15.886,28.872,h,3.214,steel)
    for(let i=-4;i<=4;i++){
      const u=x+i*3.153
      b.panel(u,y+1.86,z+.044*k,3.018,3.521,pane,.223+.101*((i+5)%4))
      b.box(u+1.569,y+h/2,z+.066*k,.151,h,.182,silver)
      b.box(u,y+1.777,z+.069*k,.094,3.328,.108,zinc)
      b.box(u,y+2.836,z+.091*k,2.961,.099,.075,zinc)
      b.box(u,y+.254,z+.104*k,3.119,.363,.193,ink)
      b.box(u,y+4.422,z+.117*k,2.976,.862,.156,0x274552,.129)
      if(i%2===0)b.box(u,y+3.33,z+.167*k,1.701,.081,.136,light,-.763)
    }
    b.box(x,y+3.65,z+.829*k,29.017,.253,1.817,ink)
    b.box(x,y+3.494,z+1.675*k,28.932,.094,.121,light,-.767)
    sign(b,p,title,x,y+4.342,z+.286*k,10.551,1.061,a,k>0?0x764730:0x16605f)
    for(const s of sides)b.box(x+s*12.437,y+1.739,z+1.435*k,.153,3.511,.134,silver)
    for(let i=0;i<5;i++)p.place('local'+i,()=>person(i),x-8.818+i*4.277,y+.011,z+k*(1.763+.717*Math.sin(i)),k>0?-pi/2:pi/2)
    if(k<0&&j>0)continue // existing bike parking
    for(let i=0;i<4;i++)p.animate('person'+i,()=>person(i),x-12.817,x+12.817,k*(20.949+.776*(i%2)),y+.021,0,i%2?1.126:-1.221,6.579*i,.056,true)
  }
  // Low glass waiting shelter on the paved, unobstructed east side of
  // Europaplatz. The cycle shelter remains beside it, under the canopy.
  const x=30.633,z=-32.633
  b.box(x,y+3.68,z,11.389,.213,3.769,silver)
  b.box(x,y+3.537,z-.969,10.883,.097,.137,light,-.715)
  g.panel(x,y+1.791,z+1.337,10.746,3.483,0x7bb6c9)
  for(const u of [-5.219,-1.731,1.731,5.219]){
    b.box(x+u,y+1.847,z+1.332,.111,3.693,.127,steel)
    b.beam([x+u,y+2.593,z+1.332],[x+u,y+3.591,z-.733],.129,silver)
  }
  for(const u of [-3.367,2.35]){
    b.box(x+u,y+.536,z+.376,3.629,.165,.671,0x805633)
    for(const k of sides)b.box(x+u+k*1.414,y+.28,z+.376,.129,.533,.476,ink)
  }
  sign(b,p,'Europaplatz   ·   Tram   ↑',x,y+3.582,z-1.934,8.287,.879,pi)
  // Long, open sightlines across Washingtonplatz. Keep furniture away
  // from the flagpoles, the cycle track and the bus stopping area.
  for(const side of sides){
    const x=38.943*side
    for(const v of [-1,1]){
      const u=x+v*5.499
      b.box(u,y+.268,30.688,3.417,.694,2.992,0xb7afa1)
      b.box(u,y+.685,30.688,3.131,.229,2.714,0x587955)
      b.box(u,y+.45,28.812,3.625,.164,.74,0x8d5e3d)
      for(let i=-2;i<=2;i++){
        const tint=i%2?0xb86348:0xeac68a
        b.orb(u+.533*i,y+.764,30.12+.423*(i%2),.378,.261,.404,tint,6,3)
      }
    }
    for(let i=0;i<5;i++){
      const u=x+(i-2)*.526
      b.box(u,y+.506,33.188,.097,1.173,.099,steel)
      b.box(u,y+1.077,33.188,.132,.113,.137,light,-.539)
    }
  }
}

export function berlinPlatz(st:Station,b:Batch,g:Batch,p:Props,board:Texture){
  stadtbahn(st,b,p)
  wheel(b,st.ground+.162)
  entrances(st,b,p,board)
  viaduct(st,b,g,p)
}
