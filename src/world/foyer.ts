import type {Station} from '../core/network.ts'
import {accessZones,concourseY,directHall,gallerySpan,hallNote,mezzanine,rampEnd,rampRun,shaftX} from '../core/concourse.ts'
import {Batch,labelTexture,placard} from './kit.ts'
import {person,type Props} from './props.ts'
import {perforatedSlab,ramp,runEscalators,type Ramp} from './berlin.ts'
import {liftCars} from './muiderpoort.ts'
import {clock} from './architecture.ts'

type Rect=[number,number,number,number]
const cream=0xf1eee3,steel=0x384755,glow=0xfff2c4,navy=0x162f5d
const signs=[-1,1],pi=Math.PI

// A slab can span several banks. The section, the ceiling above the
// trains and the interior use the same coordinates for every opening.
export function wells(st:Station,all=false):Rect[]{
  const banks=all?st.groups.filter(v=>v.tunnel):[st]
  const cuts:Rect[]=[]
  for(const s of banks){
    const x=shaftX(s),u=rampEnd(s)
    for(const v of accessZones(s)){
      const z=v+(all?s.annex:0)
      cuts.push([x-1.038,x+1.038,z-.994,z+.994],[u-.08,u+5.613,z-1.039,z+1.039])
    }
  }
  return cuts
}

export function plaque(b:Batch,p:Props,str:string,x:number,y:number,z:number,width:number,bg:number,side=1,ink=cream,h=.841){
  const tex=labelTexture(768,112,g=>{
    g.fillStyle='#'+bg.toString(16).padStart(6,'0')
    g.fillRect(0,0,768,112)
    g.fillStyle='#'+ink.toString(16).padStart(6,'0')
    g.textBaseline='middle';g.textAlign='center';g.font='bold 68px Arial'
    g.fillText(str,384,58,722)
  })
  b.box(x,y,z,width+.091,h+.082,.151,steel)
  placard(p.root,tex,x,y,z+side*.081,width,h,side>0?0:pi)
  b.box(x,y-h*.5-.065,z,width-.078,.049,.093,glow,-.85)
}

function shaft(b:Batch,glass:Batch,x:number,z:number,y:number,h:number,colour:number,rise:number){
  const height=h-y+rise
  for(const side of signs){
    for(const k of signs)b.box(x+.936*k,y+height/2,z+side*.896,.121,height,.135,steel)
    glass.panel(x,y+height/2,z+side*.887,1.841,height,0x74b7c6)
    glass.at(x,y,z,side*pi/2,()=>glass.panel(0,height/2,.92,1.79,height,0x91bbcb))
    for(const base of [y,h]){
      const u=x+side*.965
      for(const a of signs)b.box(u,base+1.064,z+a*.714,.082,2.194,.089,steel)
      b.box(u,base+Math.min(2.318,rise-.19),z,.181,.273,1.861,colour)
      b.box(u+side*.108,base+Math.min(2.321,rise-.187),z,.061,.104,.731,glow,-1.083)
      b.box(u+side*.08,base+1.222,z+.809,.091,.301,.119,steel)
      b.box(u+side*.137,base+1.286,z+.808,.041,.071,.081,0x7affb6,-1.326)
    }
  }
  b.box(x,h+rise-.037,z,2.104,.157,2.017,steel)
  b.box(x,h+rise-.15,z,2.029,.137,1.963,colour)
}

const colours:Record<string,number>={
  DMMP:0xcb5926,DMKA:0x327c95,DMH:0x228c85,DMIT:0x1c706a,DMRP:0xd97831,
  DFF:0xab392e,BFBCL:0x286c75,BFBNL:0x972340,BLX:0x22438b,DLL:0x14785d,DTS:0x246da3,
  SHL:0xfcc41d,DT:0x236398,DBFBB:0xa04d32
}

// Colours, actual next destinations in the building and character of
// the overhead structure. All directions refer to the public side of the
// station, and remain valid if train platforms are reassigned.
type AirportHall=[string,number,number,string,string,string,'screen'|'rib'|'wood'|'lattice'|'light']
const aviation:Record<string,AirportHall>={
  DBFBB:['BER',0x851c33,0xffffff,'Terminal 1–2','Ankunft / Arrivals','Abflug / Departures','wood'],
  DFFLU:['FRA',0x13406d,0xffdf43,'Terminal 1','A  ·  B  ·  C','Fernbahnhof','screen'],
  DMFHM:['MUC',0x0869a6,0xffffff,'Airport Center','Terminal 1','Terminal 2','lattice'],
  DAAI:['HAM',0x046998,0xffffff,'Airport Plaza','Terminal 1','Terminal 2','light'],
  DHLGF:['HAJ',0x193a65,0xffda55,'Terminal C','Terminal A  ·  B','Airport Plaza','rib'],
  DDKTF:['DRS',0x24455e,0xf8f3e6,'Terminal','Abflug / Departures','Ankunft / Arrivals','lattice'],
  DKDF:['DUS',0x135582,0xffffff,'Terminal C','Terminal A / B','SkyTrain','light'],
  DTFL:['STR',0x313e49,0xffd345,'Flughafen','Terminals','Messe','wood'],
  BFBNL:['BRU',0x9b2038,0xffffff,'Brussels Airport','Vertrek / Départs','Aankomst / Arrivées','screen']
}

function directory(b:Batch,p:Props,info:AirportHall,x:number,y:number,z:number,k:number){
  const [code,bg,ink,...rows]=info
  const texture=labelTexture(624,343,g=>{
    const fill=(col:number)=>'#'+col.toString(16).padStart(6,'0')
    g.fillStyle='#132b42';g.fillRect(0,0,624,343)
    g.fillStyle=fill(bg);g.fillRect(0,0,624,103)
    g.fillStyle=fill(ink);g.font='900 80px Arial';g.fillText(code,19,81)
    g.font='bold 46px Arial';g.fillText('✈  Airport',324,70,271)
    for(let i=0;i<3;i++){
      const v=109+77*i
      g.fillStyle=i%2?'#233f5a':'#142d47';g.fillRect(0,v,624,76)
      g.fillStyle=i===0?'#ffda53':'#fbfcff';g.font='bold 46px Arial'
      g.fillText((i===0?'↑  ':'   ')+rows[i],20,v+55,590)
    }
  })
  b.box(x,y+1.482,z,4.443,2.547,.297,steel)
  b.box(x,y+.214,z,4.571,.398,.577,bg)
  placard(p.root,texture,x,y+1.483,z-k*.157,4.324,2.379,k>0?pi:0)
}

// Nested trolleys and the luggage-belt guard beside the public exit.
function carts(b:Batch,x:number,y:number,z:number,k:number){
  for(let j=0;j<6;j++){
    const u=x+(j-2.5)*.408
    b.box(u,y+.211,z,.892,.067,.582,0x9daeb0)
    b.box(u+.328,y+.673,z,.115,.306,.559,0x849598)
    b.box(u+.489,y+1.109,z,.109,.099,.629,navy)
    for(const s of signs){
      const v=z+s*.236
      b.box(u+.351,y+.117,v,.166,.177,.125,steel)
      b.beam([u+.183,y+.218,v],[u+.489,y+1.069,v],.041,cream)
    }
  }
  b.box(x,y+.419,z+.511*k,3.371,.119,.118,steel)
}

// The greater Leipzig space has a pitched clerestory. Munich has the
// Stammstrecke's coloured coffers. A central arcade and kiosks flank
// the Belgian landing. Airport halls receive wider luggage lanes.
function gallery(st:Station,b:Batch,gl:Batch,p:Props,r:number,band:number){
  const y=concourseY(st),ceiling=st.ground-.382,H=ceiling-y
  const compact=H<3,soffit=ceiling-.09
  const [kind,,place]=hallNote(st),be=st.country==='BE',de=st.country==='DE'
  const civic=kind==='civic'||kind==='tile',city=kind==='city',ring=kind==='ring',air=kind==='airport'
  const terminal=air&&aviation[st.code]
  const stone=civic?0xdfccb0:city?0xcac3b7:air?0xdbdeda:0xc1c6c4
  const zones=accessZones(st),depth=r*2
  const back=st.tunnelRadius(0)
  const first=st===st.main||!st.main.tunnel,last=!st.main.tunnel||!st.main.groups.some(s=>s.annex>st.annex)
  const holes=wells(st)
  perforatedSlab(b,y,.39,[-17.69,17.69,-r,r],holes,stone)
  b.box(0,ceiling+.086,0,35.42,.173,depth,city?0x686659:air?0xced2d1:0x636a72)
  for(const k of signs){
    // Ticket machines, poster cases and retail glazing are along the
    // sides. Leave a clear path for luggage and people between the lifts.
    b.box(k*17.56,y+.5*H,0,.463,H,depth,steel)
    b.box(k*16.384,y+H*.482,0,2.368,H*.973,depth-.08,civic?0xbea27e:0x3b525e)
    b.box(k*15.12,y+H*.827,0,.318,.372,depth,band)
    b.box(k*14.92,y+H*.759,0,.115,.071,depth,glow,-.912)
    for(let j=0;j<Math.floor(depth/2.33);j++){
      const z=-r+1.233+j*2.33
      b.box(k*15.13,y+H*.393,z,.176,H*.642,2.211,city?0x718579:0x365365,.242+.198*(j%4))
      b.box(k*15.006,y+.356,z,.192,.684,2.258,stone)
      if(j%3===1)for(let h=0;h<3;h++)b.box(k*15.014,y+.853+h*.283,z,.072,.097,1.954,0xe3c08e,.38)
    }
    for(let j=0;j<4;j++){
      const x=k*(.93+j*.589)
      b.slab(x,y+.013,0,.021,depth,0x828889)
    }
    b.slab(k*2.01,y+.019,0,.168,depth,air?0xcaa651:0xf6eacf)
    if(air){
      b.box(k*12.934,y+.393,0,1.057,.782,depth*.631,0x6b7578)
      for(let i=-3;i<=3;i++)b.box(k*12.934,y+.847,i*r*.091,1.098,.495,.089,steel)
    }
  }
  const divisions=Math.ceil(depth/(city?4.26:3.18)),pitch=depth/divisions
  for(let j=0;j<divisions;j++){
    const z=-r+pitch*(j+.5)
    b.slab(0,y+.009,z,29.862,.034,0x7e8687)
    if(ring){
      // Broad, orange enamel ribs around a continuous S-Bahn concourse.
      for(let i=-4;i<=4;i++){
        const x=i*3.36
        b.box(x,soffit,z,3.298,.179,pitch-.096,Math.abs(i)>2?band:0xd2d1cc)
        b.box(x,soffit-.098,z,3.217,.064,.127,glow,-1.195)
      }
    }else if(terminal&&H>3.361){
      const style=terminal[6],accent=terminal[1]
      if(style==='lattice'||style==='rib'){
        const metal=st.code==='DDKTF'?0x915638:style==='rib'?0x7d8f9d:0x9cbac5
        for(const s of signs){
          b.box(s*11.232,soffit-H*.5,z,.258,H,.259,metal)
          b.beam([s*11.232,soffit-.174,z],[s*11.232,soffit-1.793,z],.24,metal)
          b.beam([s*11.232,soffit-1.468,z],[s*9.722,soffit-.368,z],.18,metal,.185)
          b.box(s*2.016,soffit-.493,z,.366,.107,pitch-.098,glow,-1.218)
        }
        for(let i=-7;i<7;i++){
          const ty=(n:number)=>soffit-.218-Math.pow(n/7,2)*.351
          b.beam([i*1.981,ty(i),z],[(i+1)*1.981,ty(i+1),z],.17,metal,.22)
          if(style==='lattice')b.beam([i*1.981,ty(i),z],[(i+1)*1.981,ty(i+1),z+pitch*(j===divisions-1?-.5:1)],.105,metal)
        }
      }else if(style==='wood'){
        for(let i=-2;i<=2;i++)b.box(0,soffit-.041,z+i*pitch/5,29.721,.227,pitch*.132,st.code==='DBFBB'?0x975e3c:0xb9864e)
        for(const s of signs){
          b.box(s*2.227,soffit-.23,z,.182,.111,pitch,glow,-1.237)
          const u=10.688*s
          b.cylinder(u,y+H/2,z,.256,H,0xc2bcae,.257,10)
          for(const k of signs)b.beam([u,y+1.917,z],[u+k*2.285,soffit-.128,z],.168,0x946b47)
        }
      }else if(style==='light'){
        const radius=Math.min(pitch*.432,1.38)
        for(let j=-2;j<=2;j++){
          b.cylinder(j*5.44,soffit,z,radius+.132,.191,0x7996a1,radius+.132,16)
          b.cylinder(j*5.44,soffit-.116,z,radius,.042,0xe6f5f7,radius,16,-1.163)
        }
      }else{
        for(const s of signs){
          b.box(s*1.683,soffit-.068,z,.641,.217,pitch-.075,0xd4edee,-1.292)
          b.box(s*6.471,soffit-.137,z,5.771,.319,pitch-.142,accent)
        }
      }
    }else if(st.code==='DFFGG'||kind==='glass'||kind==='wood'){
      const beam=kind==='wood'?0xaa7753:0xdddcd3
      for(let i=-8;i<8;i++){
        const h=(i:number)=>soffit-.097-1.347*(i/8)**4
        b.beam([i*1.773,h(i),z],[(i+1)*1.773,h(i+1),z],.442,beam,.261)
      }
      for(const s of signs){
        b.box(s*2.268,soffit-.247,z,.317,.096,pitch-.05,0xd0f4ff,-1.18)
        b.box(s*14.076,y+H*.37,z,.403,H*.729,.553,beam)
      }
    }else if(civic){
      b.box(0,soffit,z,30.149,.177,.328,0xd8c4a6)
      for(const k of signs){
        const x=k*10.971
        b.cylinder(x,y+.5*H,z,.229,H,0xbb9b71,.243,8)
        b.box(x,soffit-.167,z,.801,.292,.812,stone)
        for(const s of signs)b.beam([x,soffit-.594,z],[x+1.14*s,soffit-.047,z],.213,stone,.398)
      }
      b.box(0,soffit-.143,z,5.527,.103,.41,0xffdaa4,-.851)
    }else if(city){
      for(const s of signs){
        b.beam([0,soffit+.074,z],[s*11.265,soffit-.584,z],.179,cream,.216)
        b.box(s*11.272,y+H*.481,z,.33,H*.967,.33,0x98856f)
        for(let t=0;t<3;t++)b.box(s*(2.234+t*3.042),soffit-.052-t*.145,z,2.561,.109,.642,glow,-1.182)
      }
    }else{
      const colour=kind==='diamond'?0xa58662:air?0xadbcc3:0x949d9f
      b.box(0,soffit,z,30.33,.154,.174,colour)
      for(const k of signs){
        b.box(k*2.094,soffit-.099,z,.258,.074,pitch-.152,glow,-1.37)
        b.box(k*10.58,soffit-.143,z,6.127,.07,.214,cream,-1.071)
        if(kind==='truss'||kind==='diamond'){
          b.beam([k*7.4,soffit-.087,z-.5*pitch],[k*11.51,soffit-.483,z+.5*pitch],.157,colour,.218)
          b.box(k*11.52,y+H*.5,z+.5*pitch,.219,H,.293,colour)
        }
      }
    }
  }
  for(const k of signs){
    if(k>0?!last:!first)continue
    const z=k*(r-.161),wall=k*(r-.54)
    // The sunlit end of the pedestrian connection seen from the hall.
    b.box(0,y+H*.49,z,35.47,H,.38,stone)
    for(let j=-3;j<=3;j++){
      b.box(j*1.086,y+H*.448,wall,1.038,H*.886,.137,0x6899ad,j%2?1.319:.715)
      b.box(j*1.086,y+1.116,wall-k*.102,1.077,.073,.061,steel)
    }
    const message=terminal?'✈   '+terminal[0]+'     ↑   '+terminal[3]:'↑  '+place
    plaque(b,p,message,0,y+H-.553,wall-.19*k,7.286,terminal?terminal[1]:be?0x095583:navy,-k,terminal?terminal[2]:cream,compact?.572:.769)
    if(terminal&&!compact){
      for(const side of signs){
        const x=side*8.638
        directory(b,p,terminal,x,y,wall-.296*k,k)
        carts(b,side*4.539,y+.019,wall-k*1.476,k)
        b.box(x,y+H-.526,wall-.212*k,4.443,.323,.262,terminal[1])
      }
      continue
    }
    if(!compact)for(const j of signs){
      const x=j*9.287
      for(let i=-1;i<=1;i++){
        b.box(x+1.196*i,y+1.138,wall-.48*k,1.067,2.226,.926,be?0x145891:0xaa3331)
        b.box(x+1.196*i,y+1.427,wall-.979*k,.857,.658,.086,0x74b7d7,-.28)
        b.box(x+1.196*i,y+.922,wall-1.078*k,.903,.178,.244,steel)
      }
    }
  }
  for(let i=0;i<zones.length;i++){
    const z=zones[i],at=compact?H-.422:Math.min(3.116,H-.529)
    if(i===0&&!compact&&r>12)clock(b,4.69,y+at,-r+2.269,.457)
    if(!compact||i%2===0){
      const bg=terminal?terminal[1]:be?0x154884:de?navy:0x133968
      const text=terminal?'↓  '+(be?'Treinen · Trains':st.code==='DBFBB'||st.code==='DFFLU'?'Bahn  ·  Trains':'S-Bahn   ·   DB'):
        be?'↓  Voies  ·  Sporen':st.code==='DEDDP'?'↓   S1   ·   Gleis 1–2':st.code==='DFFGG'?'↓   S-Bahn  ·  Gleise':'↓   '+(de?'Gleise   ·   DB':'Sporen')
      plaque(b,p,text,.367,y+at,z+2.374,4.162,bg,-1,terminal?terminal[2]:cream,compact?.461:.629)
      for(const x of [-1.416,2.128])b.box(x,y+(at+H)*.5,z+2.374,.057,H-at,.069,steel)
    }
  }
  for(let i=-3;i<=3;i++){
    const z=i*back*.239
    p.person(i%2?-9.91:8.877,y+.02,z,i*3.21)
    if(air)b.box(8.211,y+.484,z,.437,.926,.665,[0xa36554,0x1e4965,steel][(i+4)%3])
  }
  // Through pedestrian movement. Keep the entry camera and all ramps
  // clear, even at the first instant of a paused visit.
  for(let i=0;i<5;i++)p.animate('person'+i,()=>person(i),-r+.831,r-.831,i%2?3.22:-1.414,y+.027,pi/2,
    (i%2?-1:1)*(1.02+i*.067),i*5.21,.033,true)
  if(kind==='diamond')for(let j=-2;j<=2;j++)gl.box(-9.19,y+H*.5,j*3.577,.098,H,3.47,0x9cbfcc)
}

// Build the actual opening and lift before the upper circulation spaces.
// The platform mesh is the landing. Only the ceiling needs cutting here.
export function transfer(st:Station,b:Batch,indoor:Batch,gl:Batch,p:Props,r:number){
  const y=st.y+1.046,h=concourseY(st),u=rampEnd(st),x=shaftX(st)
  const length=rampRun(st),zones=accessZones(st),band=aviation[st.code]?.[1]??colours[st.code]??(st.country==='BE'?0x1465a3:0x27536c)
  const holes=wells(st),flights:Ramp[]=[]
  // Avoid a second, unperforated ceiling just below the public floor.
  if(mezzanine(st)){
    for(const side of signs)indoor.box(40.848*side,h-.195,0,46.314,.39,2*r+1.98,0x686d71)
    gallery(st,b,gl,p,gallerySpan(st),band)
  }else if(directHall(st)&&st.code!=='DKFKB')perforatedSlab(indoor,st.y+8.434,.603,[-64,64,-r-.99,r+.99],holes,0x73797e)
  for(const z of zones){
    shaft(b,gl,x,z,y,h,band,mezzanine(st)?Math.min(2.749,st.ground-h-.433):2.749)
    ramp(b,gl,flights,u+length,z,pi,y,h,length)
    for(const k of signs){
      const v=z+1.035*k
      gl.panel(u+2.79,h+.419,v,5.52,.857,0x78a9c8)
      b.box(u+2.79,h+.903,v,5.692,.08,.084,steel)
      for(let j=0;j<=4;j++)b.box(u+1.395*j,h+.436,v,.061,.927,.063,steel)
    }
    b.box(u+5.642,h+.471,z,.132,1.012,2.164,steel)
    b.box(u+5.632,h+.933,z,.179,.128,2.174,band)
  }
  liftCars(st,p,y,h,x,zones)
  runEscalators(p,flights)
}
