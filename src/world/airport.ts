import { Batch,labelTexture,placard,type Pt } from './kit.ts'
import { car, type Props } from './props.ts'
import { TAU,mod,smooth } from '../core/math.ts'

const chalk=0xf0eee5,sky=0x1e96d5,blue=0x164171,navy=0x162e4e,asphalt=0x717776
const windowColor=0x3a657c, metal=0xb7c4c1
const yellow=0xffba16

// Original airline livery, aircraft nose on +X. Tapered stations form a
// continuous fuselage, with swept wings, nacelles and recessed cockpits.
export function airliner(color:number,band=blue){
  const b=new Batch()
  const rings=[[-18,3.6,.26],[-14,3.2,1.13],[-10,2.84,1.78],[-8,2.84,1.92],[12,2.84,1.92],[14.6,2.76,1.87],[16.4,2.58,1.44],[17.73,2.36,.83],[18.32,2.39,.19],[18.44,2.39,0]]
  const section=(i:number,k:number):Pt=>{
    const [x,y,r]=rings[i],a=k*TAU/16
    return [x,y+Math.cos(a)*r,Math.sin(a)*r]
  }
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<16;k++){
    const c=i===5&&(k===1||k===2||k===13||k===14)?navy:k>=5&&k<=10?chalk:k===4||k===11?band:color
    b.face(section(i,k),section(i+1,k),section(i+1,k+1),section(i,k+1),c)
  }
  b.face([-16,3.6,0],[-18.24,10.47,0],[-15.41,10.47,0],[-8.72,3.6,0],color)
  for(const s of [-1,1]){
    b.face([-15.22,5.27,.041*s],[-17.32,9.47,.041*s],[-15.38,9.47,.041*s],[-12.17,5.27,.041*s],band)
    b.beam([-16.319,8.984,.069*s],[-13.37,6.606,.069*s],.38,chalk)
    b.face([-16.3,3.91,0],[-18.4,4.6,s*6.36],[-16.91,4.6,s*6.41],[-12.56,3.91,0],metal)
    b.face([-4.97,1.954,s*.906],[-10.32,3.45,s*16.97],[-8.768,3.55,s*17.318],[4.063,1.991,s*.89],chalk)
    b.face([-10.32,3.45,s*16.97],[-8.768,3.55,s*17.318],[-9.12,5.294,s*17.582],[-9.726,5.15,s*17.46],color)
    b.beam([-4.756,1.931,s*1.473],[-10.19,3.45,s*16.979],.112,0x99a5ac)
    b.beam([3.153,2.028,s*1.692],[-8.761,3.537,s*17.208],.091,metal)
    b.orb(-9.71,4.19,s*17.421,.287,.188,.181,s>0?0x50ff8b:0xff3420,6,3,-2.36)
    b.orb(1.516,1.466,s*5.474,2.318,1.056,1.09,color,10,7)
    b.at(3.089,1.45,5.474*s,-Math.PI*.5,()=>{
      b.ring(0,0,.03,.857,.881,0x192738,14)
      b.ring(0,0,.076,.933,.194,0xe2e5df,14)
      b.ring(0,0,.111,.24,.25,0x78909f,9)
    })
    for(let j=0;j<23;j++){
      const x=-9.016+j*1.017
      if(j===2||j===21)continue
      b.panel(x,3.381,s*1.864,.416,.515,navy,.37)
    }
    for(const x of [-7.471,12.55]){
      b.panel(x,3.117,s*1.946,.997,1.745,band)
      b.panel(x,3.117,s*1.974,.838,1.519,color)
    }
    for(const x of [13.8,-1.426]){
      const z=s*(x>0?.18:2.49)
      b.box(x,.773,z,.183,1.188,.163,0x8d9391)
      b.ring(x,.428,z,.453,.45,0x27343f,9)
    }
  }
  b.orb(.83,4.821,0,.221,.104,.19,0xff4928,6,3,-1.36)
  return b
}
export function tower(b:Batch,p:Props,x:number,z:number,y=0){
  b.at(x,y,z,0,()=>{
    b.cylinder(0,1.314,0,6.6,2.71,0xe7e7e1,5.3,12)
    b.cylinder(0,15.359,0,2.747,29.097,0xc6c5b8,2.273,14)
    b.cylinder(0,30.315,0,2.521,2.471,0x9da39a,6.377,14)
    b.cylinder(0,31.683,0,6.373,.75,0xe0ddd0,6.363,14)
    b.cylinder(0,33.763,0,5.829,3.848,0x25445a,7.131,14,.183)
    b.cylinder(0,35.677,0,7.416,.626,0xe9e8e0,7.392,14)
    b.cylinder(0,36.829,0,4.128,2.318,0xabb1ae,4.122,14)
    for(let i=0;i<14;i++)b.at(0,0,0,i*TAU/14,()=>{
      b.beam([0,32.07,5.908],[0,35.703,7.013],.18,metal)
      b.beam([0,2.65,2.773],[0,28.994,2.29],.12,i%3===0?0x213f56:0xe4e1d4)
    })
    b.orb(0,39.971,0,2.429,2.408,2.439,0xe8eae3,12,6)
    b.cylinder(-3,39.65,0,.121,7.176,0x525455,.117,7)
    b.orb(-3,43.312,0,.289,.279,.262,0xf83d2c,7,4,-1.58)
  })
  const aerial=new Batch()
  aerial.box(0,0,0,4.68,.736,.38,0x385365)
  const m=aerial.mesh()
  m.position.set(x-3,42.02+y,z);p.root.add(m)
  p.updates.push(sim=>m.rotation.y=sim.sceneTime*.32)
}
export function passengerBridge(b:Batch,x:number,z:number,side:number,y=0){
  b.at(x,y,z,side>0?0:Math.PI,()=>{
    b.box(0,2.189,0,1.04,4.45,1.024,0x697377)
    b.box(0,4.431,0,3.91,3.063,16.42,0xd8dcd6)
    b.box(0,4.657,0,4.015,1.572,15.81,0x3f6576,.36)
    for(let i=-6;i<=6;i+=2)b.box(0,4.72,i,4.084,1.885,.179,metal)
    b.box(-2.47,4.059,-7.97,7.851,2.713,3.229,0xc4c6bc)
    b.box(-6.13,4.089,-7.923,1.838,2.879,3.45,0x48555a)
  })
}

function terminal(b:Batch,p:Props){
  // Amsterdam airport's yellow wayfinding panels and glazed check-in hall.
  const lettering=labelTexture(1024,166,g=>{
    g.fillStyle='#123669'
    g.fillRect(0,0,1024,166)
    g.fillStyle='#f1f5f6'
    g.font='bold 101px Arial'
    g.fillText('Schiphol',42,119)
    g.fillStyle='#ffca08'
    g.fillRect(533,0,491,166)
    g.fillStyle='#182331'
    g.font='bold 61px Arial'
    g.fillText('↑  Vertrek  1–3',567,105)
  })
  b.box(0,4.68,-43.4,114,9.047,21.862,windowColor,.146)
  for(let i=-18;i<=18;i++){
    const x=i*3
    for(let j=0;j<3;j++){
      const color=([0x38627a,0x345771,0x5e8396])[j]
      b.box(x,1.634+3.02*j,-32.38,2.906,2.88,.196,color,p.rng.range(.066,.813))
    }
    b.box(x+1.5,4.68,-32.163,.172,9.364,.23,0xb8c6cb)
    if(i%3===0){
      b.box(x,4.903,-27.372,.36,9.757,.432,metal)
      b.beam([x,5.356,-27.372],[x,9.648,-23.887],.287,chalk)
      b.beam([x,5.356,-27.372],[x,10.812,-35.082],.226,chalk)
    }
  }
  for(const j of [3.083,6.137,9.08])b.box(0,j,-32.116,113,.242,.294,metal)
  b.box(0,9.444,-43.765,116,.62,24.09,0xe6ebdf)
  for(let j=-6;j<=6;j++){
    const x=j*9
    for(const s of [-1,1]){
      const a:Pt=[x,9.63,-25.1],c:Pt=[x+s*4.49,10.94,-23.259],d:Pt=[x+s*4.49,12.82,-44.2],e:Pt=[x,10.837,-45.46]
      b.face(a,c,d,e,s<0?0xc6d8d8:chalk)
      b.beam(a,c,.255,0xe6eeec)
      b.face(e,d,[x+s*4.49,9.59,-53.17],[x,9.51,-53.17],s<0?0x94b0bc:0xb2c8c9)
      b.beam(a,e,.107,metal)
    }
    b.box(x,9.571,-25.203,8.958,.245,.252,0xffedaa,-.72)
  }
  for(const x of [-40,0,40]){
    b.box(x,2.424,-31.475,7.91,4.754,1.078,navy)
    b.box(x,1.846,-30.919,7.528,3.116,.218,0x698793,.72)
    b.box(x,4.357,-30.287,8.777,.811,2.912,yellow)
    for(const j of [-1,0,1])b.box(x+j*2.516,1.97,-30.768,.18,3.241,.201,metal)
  }
  b.box(0,12.69,-22.736,28.83,4.729,.677,navy)
  for(const x of [-10,0,10])b.box(x,9.88,-22.741,.184,1.122,.236,metal)
  placard(p.root,lettering,0,12.69,-22.373,28.619,4.615)
  for(let j=0;j<24;j++)p.person((j%2?1:-1)*p.rng.range(41,54),.298,p.rng.range(-30,-21),p.rng.range(0,TAU))
}
// A separate glazed Brussels departures hall, with an arched sky roof and
// a raised enclosed connector to the eastern gates.
function zaventem(b:Batch,p:Props){
  const red=0xc52d45,ice=0xe4eef2,slate=0x294762
  b.box(0,5.392,-41.401,118.4,10.461,23.738,0x3b6981,.164)
  for(let i=-20;i<=20;i++){
    const x=i*2.85
    for(let k=0;k<3;k++)b.box(x,1.924+k*3.21,-29.415,2.704,2.976,.206,k===1?0x447392:0x32536b,p.rng.range(.145,.726))
    b.box(x+1.418,5.384,-29.227,.102,10.078,.324,metal)
    if(i%2===0){
      b.beam([x,.424,-26.918],[x,12.848,-28.247],.284,ice)
      b.beam([x,4.816,-26.982],[x,10.828,-22.921],.216,ice)
      b.beam([x,5.038,-27.328],[x,11.167,-33.133],.244,ice)
    }
  }
  for(let i=0;i<=3;i++)b.box(0,.429+3.227*i,-29.147,118.86,.228,.323,ice)
  b.box(0,10.587,-40.082,122,.351,29.517,metal)
  for(let i=-4;i<=4;i++){
    const x=i*13.293
    const arch=(j:number,z:number):Pt=>[x+6.641*(j-6)/6,10.706+Math.sin(Math.PI*j/12)*3.42,z]
    for(let j=0;j<12;j++){
      b.face(arch(j,-23),arch(j+1,-23),arch(j+1,-54.176),arch(j,-54.176),j%4<=1?ice:0x80a6bb)
      for(const z of [-23,-31.479,-54.18])b.beam(arch(j,z),arch(j+1,z),.227,ice)
      b.face(arch(j,-23),arch(j+1,-23),[arch(j+1,-23)[0],10.486,-23],[arch(j,-23)[0],10.486,-23],slate,.22)
      b.beam(arch(j,-23.12),arch(j,-54.122),.108,j%2?metal:ice)
    }
    b.box(x,10.576,-23.013,13.285,.325,.409,ice)
    b.box(x,10.317,-23.043,13.265,.107,.183,0xffefc0,-1.12)
  }
  const board=labelTexture(1280,154,g=>{
    g.fillStyle='#193353';g.fillRect(0,0,1280,154)
    g.fillStyle='#f74457';g.fillRect(0,0,148,154)
    g.fillStyle='#ffffff';g.font='bold 91px Arial';g.fillText('BRU',10,109,128)
    g.fillText('Brussels Airport',184,108,778)
    g.fillStyle='#f1f6ff';g.font='bold 37px Arial'
    g.fillText('↑  Vertrek',1000,63);g.fillText('↑  Départs',1000,113)
  })
  b.box(0,8.455,-22.823,41.63,4.969,.481,slate)
  placard(p.root,board,0,8.455,-22.558,41.521,4.897)
  for(const x of [-40.22,-12.478,12.478,40.22]){
    b.box(x,2.437,-28.249,9.775,4.323,1.717,slate)
    b.box(x,2.044,-27.341,8.996,3.326,.247,0x8bbac5,.47)
    b.box(x,4.403,-27.475,10.963,.538,5.073,ice)
    b.box(x,4.292,-24.895,10.6,.413,.105,red)
    for(let j=-2;j<=2;j++)b.box(x+2.127*j,2.111,-27.096,.15,3.503,.168,metal)
  }
  b.box(81.373,6.722,-45.064,45.16,5.117,9.965,0x375973,.287)
  for(const h of [4.227,9.211])b.box(81.61,h,-45.064,45.32,.345,10.435,ice)
  for(let i=0;i<16;i++){
    const x=60.11+2.818*i
    for(const side of [-1,1]){
      const z=-45.064+side*5.079
      b.beam([x,4.134,z],[x+2.798,9.246,z],.186,ice)
      b.beam([x+2.798,4.134,z],[x,9.246,z],.144,metal)
    }
    if(i%4===3)b.cylinder(x,2.149,-45.064,.693,4.096,metal,.73,8)
  }
  for(let i=0;i<31;i++)p.person(p.rng.range(-55,55),.291,p.rng.range(-26.364,-20.628),p.rng.range(0,TAU))
}
// Pier axes are independent of the runways. Gates are attached to
// those axes, so the aircraft, stand markings, tug and bridge always
// move as a single unit when a pier is angled or shortened.
type Stand=[distance:number,side:number,size:number]
export function flightPier(b:Batch,p:Props,x:number,y:number,z:number,turn:number,len:number,
    letter:string,trim:number,stands:Stand[],base:'ams'|'bru'|'de'='de'){
  const col=base==='ams'?0xf6bf27:trim
  b.at(x,y,z,turn,()=>{
    const h=base==='bru'?8.7:7.75
    b.box(0,1.46,-len*.5,8.53,2.86,len,0x888f8c)
    b.box(0,h*.5+1.46,-len*.5,11.64,h-2.92,len,0x335469,.133)
    for(const j of [2.98,5.262,h])b.box(0,j,-len*.5,12.451,.336,len+.172,j===5.262?metal:chalk)
    b.box(0,h+.323,-len*.5,12.41,.287,len+.227,col)
    b.box(0,h+.465,-len*.5,11.93,.238,len,0xc5c9c6)
    b.box(0,h+.691,-len*.5,4.657,.227,len-3,0x7c9fac)
    for(let i=2;i<len-1;i+=4.15){
      b.box(0,5.44,-i,11.927,h-3,.118,0xabb6b4)
      b.box(0,h+.88,-i,4.787,.155,.172,chalk)
    }
    for(let j=0;j<stands.length;j++){
      const [u,side,size]=stands[j]
      const v=-u,gate=letter+(j+1)
      const tone=base==='ams'?(j===1?0xecefe9:sky):base==='bru'&&j===0?0x294867:chalk
      const band=base==='ams'?j===1?0xff813d:blue:base==='bru'?j===1?0x173b75:0xd62441:j===1?trim:0x12315c
      const cx=(15.587+12.55*size)*side
      const [ax,ay,az]=b.transform(cx,.018,v)
      p.place('airside-'+tone+'-'+band,()=>airliner(tone,band),ax,ay,az,turn+(side>0?Math.PI:0),size)
      b.box(28*side,.023,v,42,.04,.185,yellow)
      b.box(13.84*side,.029,v,.245,.038,4.193,yellow)
      for(const k of [-1,1])b.box(26.22*side,.026,v+k*18.9*size,34.879,.038,.134,chalk)
      b.box(8.403*side,4.151,v+4.41,5.363,2.683,2.919,0xc1c9c9)
      b.cylinder(10.94*side,2.986,v+4.41,1.741,5.81,0xa5acaa,1.75,12)
      b.box(13.346*side,3.573,v+4.41,5.895,2.622,2.887,0xcad1cd)
      b.box(13.346*side,3.816,v+4.41,5.931,1.249,2.97,0x405b68,.146)
      b.box(15.596*side,3.492,v+2.87,2.497,2.563,3.442,0x656f74)
      b.box(15.596*side,1.221,v+4.11,.442,2.468,.544,steelPier)
      for(const k of [-1,1])b.box(15.59*side+k*.366,.39,v+4.11,.341,.74,1.09,0x29363b)
      const face=labelTexture(128,72,g=>{
        g.fillStyle='#172e47';g.fillRect(0,0,128,72)
        g.fillStyle='#ffdc57';g.font='bold 57px Arial';g.textAlign='center';g.fillText(gate,64,56)
      })
      const point=b.transform(side*6.271,6.424,v)
      placard(p.root,face,...point,3.483,1.96,turn-side*Math.PI/2)
      b.box(11.025*side,.691,v-2.117,4.463,1.369,2.048,yellow)
      b.box(10.13*side,1.656,v-2.117,1.892,.76,1.933,0x374959)
      for(let k=0;k<3;k++){
        b.box(19.75*side,.459,v-5.86-k*2.398,1.585,.813,2.088,metal)
        b.box(19.75*side,1.16,v-5.86-k*2.398,1.392,.714,1.876,sky)
      }
    }
  })
}
const steelPier=0x52656d
function pierPlan(b:Batch,p:Props,bru:boolean){
  // Zaventem uses two parallel concourses and a raised connector.
  // At Schiphol the piers radiate from a single departures complex.
  const y=.223
  if(bru){
    flightPier(b,p,-45,y,-52,-.058,94,'A',0xde2542,[[19,-1,.78],[38,1,.87],[68,-1,.96],[76,1,.82]],'bru')
    flightPier(b,p,60,y,-45,-.058,87,'B',0x203e69,[[29,-1,.89],[27,1,.84],[67,-1,1],[63,1,.812]],'bru')
    b.box(-5,6.78,-55,89,5.8,7.9,0x477588,.203)
    for(let i=-9;i<9;i++)b.box(-4+i*4.449,6.239,-55,.267,7.173,8.113,metal)
    b.box(-4,9.959,-55,91,.458,8.712,chalk)
    b.box(-4,3.747,-55,91,.271,8.712,metal)
  }else{
    flightPier(b,p,-49,y,-50,-.958,111,'C',blue,[[36,-1,.71],[78,-1,.84],[89,1,.76]],'ams')
    flightPier(b,p,-20,y,-50,-.432,100,'D',blue,[[85,1,.82]],'ams')
    flightPier(b,p,14,y,-52,.148,95,'E',blue,[[28,1,.65],[76,1,.8]],'ams')
    flightPier(b,p,51,y,-48,.857,113,'F',blue,[[47,1,.77],[89,1,.793],[89,-1,.74]],'ams')
  }
  for(let j=-12;j<13;j++){
    b.slab(j*12,.208,-108,.063,101,0x868e90)
    if(j%2===0)b.slab(j*12,.217,-157,6.62,.156,chalk)
  }
  for(let j=0;j<10;j++)b.slab(0,.209,-56-j*11,296,.059,0x868e90)
  p.traffic(-132,132,-155.24,.234,0,4)
}

function runway(b:Batch,p:Props,bru:boolean){
  const dx=bru?-84:0
  // Keep the take-off roll, return taxi lane, markings and hangars in
  // one frame behind the gate apron. Both aircraft use this same datum.
  const delta=-61
  b.at(dx,0,delta,0,()=>{
  b.box(0,.019,-144,567,.198,19.65,0x666c6c)
  for(let j=-22;j<=22;j++){
    b.slab(j*11.66,.132,-144,6.66,.435,0xe9e7d8)
    if(Math.abs(j)>19)for(const k of [-2,-1,1,2])b.slab(j*11.66,.132,-144+k*2.72,7.45,1.514,chalk)
    for(const s of [-1,1])b.box(j*12.537,.182,-144+s*9.826,.353,.157,.228,0xffecc0,-1.874)
  }
  for(const s of [-1,1])b.slab(0,.127,-144+s*9,554,.21,0xefefea)
  b.slab(0,.086,-113,395,13.89,asphalt)
  b.slab(0,.103,-113,395,.215,yellow)
  for(const s of [-1,1]){
    const xx=s*196
    b.slab(xx,.092,-120,13.77,31.746,asphalt)
    b.slab(xx,.115,-122,.238,23.08,yellow)
    for(let j=0;j<20;j++){
      const arc=(a:number):Pt=>[xx+s*(Math.sin(a)-1)*10,.128,-123+Math.cos(a)*10]
      b.beam(arc(Math.PI*j/40),arc(Math.PI*(j+1)/40),.042,yellow,.265)
    }
  }
  })
  const m=bru?airliner(0xf5f6ef,0x992740).mesh():airliner(sky).mesh()
  p.root.add(m)
  p.updates.push(sim=>{
    const t=mod(sim.sceneTime+28,144)
    const x=-329+.051*t*t+2.87*t
    const air=smooth(-88,114,x)
    const y=.16+(x+116)*.161*air
    const k=.93*smooth(-329,-271,x)*(1-smooth(674,867,x))
    m.visible=k>0
    if(!m.visible)return
    m.position.set(x+dx,y,delta-144)
    m.rotation.z=smooth(-64,22,x)*.195
    m.scale.setScalar(k)
  })
  // Arrival uses the same heading. It crosses the threshold after the
  // departure, brakes down to taxi speed and vacates via the far apron.
  const inbound=airliner(chalk,bru?0x199291:0xef772e).mesh()
  p.root.add(inbound)
  p.updates.push(sim=>{
    const t=mod(sim.sceneTime+28-75,144)-42
    const k=.846*smooth(-40,-34,t)*(1-smooth(83,89,t))
    inbound.visible=k>0
    if(!inbound.visible)return
    const progress=Math.min(31,Math.max(0,t))
    const speed=15-.37*31
    const along=Math.max(0,t-31)*speed
    const radius=15.5,angle=Math.min(Math.PI,along/radius)
    const coast=Math.max(0,along-radius*Math.PI)
    const x=-112.485+t*15-progress*progress*.185-15*Math.max(0,t-31)+radius*Math.sin(angle)-coast
    const h=.162+Math.max(0,-t*2.046)*smooth(0,4,-t)
    inbound.position.set(dx+x,h,delta-144-radius*(1-Math.cos(angle)))
    inbound.rotation.order='YXZ'
    inbound.rotation.y=angle
    inbound.rotation.z=-.035+.12*smooth(-9,-2,t)-.085*smooth(-1,1.8,t)
    inbound.scale.setScalar(k)
  })
  b.at(0,0,delta,0,()=>{
  b.box(dx+20,.024,-175,367,.181,14.19,asphalt)
  b.box(dx+176,.026,-168,48,.181,30.14,asphalt)
  b.slab(dx+11.5,.122,-175,328.8,.178,yellow)
  for(let j=0;j<32;j++){
    const pt=(j:number):Pt=>[dx+174.73+15.5*Math.sin(j*Math.PI/32),.141,-159.5+15.5*Math.cos(j*Math.PI/32)]
    b.beam(pt(j),pt(j+1),.061,yellow,.281)
  }
  const [start,end]=p.roadRange!(dx-185,dx+181,delta-224,0,30)
  for(let u=start+29,j=0;u<end-24;u+=56.65,j++){
    const front=bru?0x23436e:0x276da5
    b.box(u,.014,-211,55.17,.174,50.28,0x939b97)
    b.box(u,5.116,-225,53.11,10.222,22.12,metal)
    b.box(u,9.294,-225,53.22,1.333,22.39,windowColor,.26)
    b.box(u,4.284,-214.031,44.618,8.529,.385,0x596c72)
    b.box(u,10.471,-225,53.723,.622,23.529,chalk)
    b.box(u,10.533,-213.272,53.781,1.224,.672,front)
    for(let k=-4;k<=4;k++){
      b.box(u+k*5.071,4.347,-213.807,.141,8.561,.215,metal)
      b.box(u+k*5.071,11.117,-225,4.16,.668,17.87,0x436173)
    }
    if(!(j%2))p.place('smallplane'+Number(bru),()=>airliner(bru?0xc3dcec:sky),u,.158,delta-198.86,-Math.PI/2,.621)
    else for(let i=-1;i<=1;i++){
      b.box(u+i*5,.949,-201,3.366,1.868,7.9,i?0x9cb4ba:0xe09821)
      b.box(u+i*5,.567,-196.449,3.082,1.091,2.234,chalk)
    }
    for(const s of [1,-1])b.box(u+s*21.3,7.312,-213.488,.418,.411,.465,0xffeca7,-2.18)
  }
  })
}
export function airport(b:Batch,p:Props,bru=false){
  b.box(0,.019,-94.71,306,.327,142.48,0x9da3a2)
  b.box(0,.125,-26.939,135,.34,14.655,0xbdbcae)
  b.box(0,.156,-113,308,.088,104.91,0x9fa5a6)
  b.box(0,.031,-168,295,.091,15.38,0x8b9291)
  runway(b,p,bru)
  if(bru)zaventem(b,p)
  else terminal(b,p)
  pierPlan(b,p,bru)
  tower(b,p,bru?-89:-117,bru?-39:-34,.184)
  for(const x of [-146,143]){
    for(let i=0;i<3;i++){
      const z=-102.31-i*25.634
      b.cylinder(x,9.7,z,.258,19.25,0x697780,.182,9)
      b.box(x,19.399,z,4.36,1.456,.453,0x475351)
      for(const k of [-1,0,1])b.box(x+1.37*k,19.424,z+.296,1.01,1.086,.232,0xfff6b9,-.82)
    }
  }
  for(const x of bru?[-97,117,139]:[-138,117,139])for(let j=0;j<3;j++)p.tree(x+j*4,.282,-27.687,5.058,'poplar')
  if(!bru)return
  b.box(0,.078,31.6,172,.195,23.747,0xb4b6a9)
  b.slab(-6,.193,32.778,178,7.103,asphalt)
  b.slab(0,.193,23.086,142,2.33,0xa75e4a)
  p.plaza(-95,83,32.778,.203,7)
  p.cycle(-70,70,23.086,.198,0,5)
  for(let j=-16;j<=16;j++){
    if(j<-14||j>12)continue
    b.slab(6.44*j,.212,32.778,3.568,.139,chalk)
    if(j%3===0&&Math.abs(j)<13){
      p.lamp(j*6.44,.193,28.771)
      p.tree(j*6.44,.187,40.1,p.rng.range(4.52,7.76))
    }
    if(Math.abs(j)<12){
      const id=p.rng.int(0,6)
      p.place('auto'+id,()=>car(id),j*6.44,.185,26.849,Math.PI)
    }
  }
  for(const x of [-48,-21,16,41]){
    for(let i=0;i<5;i++)p.person(x+p.rng.range(-1.5,1.5),.196,p.rng.range(24.2,25.218),p.rng.range(0,TAU))
  }
}

