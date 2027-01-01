import type { Station } from '../core/network.ts'
import { Batch, labelTexture, placard, type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { clockFace } from './signs.ts'
import { regionAt } from './geography.ts'
import { stuttgart } from './stuttgart.ts'
import { germanStation } from '../core/stationDesign.ts'
import {guide,cabinet} from './platformFurniture.ts'
import {prints} from './stationGraphics.ts'
import {longConcourse} from '../core/fixtures.ts'
import {frankfurtBays,joinIslands,surfaceBanks} from './terminalBanks.ts'
import { germanHall } from './localStations.ts'
import {badenStation,badenHall} from './baden.ts'
import {leipzigFront,nurembergFront,cologneExtension} from './stationPortals.ts'
import { berlinDeck,berlinAtrium } from './berlin.ts'
import {northernHall,northernStation} from './northernHalls.ts'
import {westHall,westBuilding,hamburgDeck} from './hubHalls.ts'
export { berlinTief } from './berlin.ts'

// Local x runs down the tracks. The public hall on the second track group
// is built only once, in the frame of the main building.
const iron=0x3e535b, zinc=0x82959e, pearl=0xe4e4d8, bronze=0x4d7774, glass=0x396071, limestone=0xe6cca4
const pi=Math.PI
export const germanSheds=new Set('DADF DBHBF DFF DMH DLL DTS DHHB DKK DDH DHB DFFLF DBFRI DBALE DBHF DBZOO DAK DFK DHH DKD DNN DRK D02628'.split(' '))

export function badge(p:Props,x:number,y:number,z:number,w:number,angle=0){
  const logo=labelTexture(192,136,g=>{
    g.fillStyle='#e30613';g.beginPath();g.roundRect(0,0,192,136,18);g.fill()
    g.fillStyle='#fff';g.beginPath();g.roundRect(12,12,168,112,7);g.fill()
    g.fillStyle='#e30613';g.font='1000 122px Arial';g.textAlign='center'
    g.fillText('DB',95,111,144)
  })
  placard(p.root,logo,x,y,z,w,.708*w,angle)
}
export function clock(p:Props,x:number,y:number,z:number,d:number,angle=0){
  let minute=-1
  const tex=labelTexture(192,192,g=>clockFace(g,96,96,93,0))
  placard(p.root,tex,x,y,z,d,d,angle)
  p.updates.push(sim=>{
    const now=sim.weather.clock
    if(minute===Math.floor(now/60))return
    minute=Math.floor(now/60)
    clockFace(tex.image.getContext('2d')!,96,96,93,now,'#18232c',false)
    tex.needsUpdate=true
  })
}
function lettering(p:Props,title:string,x:number,y:number,z:number,w:number,h:number,angle=0,ink='#faf9ee'){
  const sign=labelTexture(768,88,g=>{
    g.textAlign='center';g.font='700 76px Arial'
    g.shadowColor='#112432';g.shadowBlur=5;g.shadowOffsetY=3
    g.fillStyle=ink;g.fillText(title,384,68,758)
  })
  placard(p.root,sign,x,y,z,w,h,angle)
}

// A shallow circular segment, with steel chords, individual glazing bars
// and a glazed fanlight. Each rib arches clear of the contact wires.
function barrel(b:Batch,gl:Batch,lo:number,hi:number,z:number,y:number,r:number,lift:number,col:number,style:'pv'|'heritage'|'white'|'city'='heritage'){
  const small=style==='heritage'&&r<4
  const n=r>16?22:small?8:12,stations=Math.round((hi-lo)/(style==='pv'?4.5:small?9:6.3))
  const phi=2*Math.atan(lift/r),radius=r/Math.sin(phi)
  const profile=(i:number,x:number,offset=0):Pt=>{
    const a=(i*2/n-1)*phi
    return [x,y+lift-radius+(radius+offset)*Math.cos(a),z+(radius+offset)*Math.sin(a)]
  }
  for(let i=0;i<n;i++){
    const skin=style==='pv'&&(i===3||i===4||i===n-4||i===n-5)
    const solid=i===0||i===n-1||style==='heritage'&&i===n/2||style==='white'&&i%5!==2
    const mat=skin||solid?b:gl
    mat.face(profile(i,lo),profile(i,hi),profile(i+1,hi),profile(i+1,lo),
      skin?0x294e67:solid?style==='white'?0xebe9df:col:style==='city'?0x79aebe:0x98cdda)
    b.beam(profile(i,lo),profile(i,hi),.093,col)
    if(skin)b.beam(profile(i+.5,lo,.04),profile(i+.5,hi,.04),.046,0x89aab5)
  }
  for(let j=0;j<=stations;j++){
    const x=lo+(hi-lo)*j/stations,end=j===0||j===stations,heavy=end||j%(small?4:3)===0
    if(heavy)b.box(x,y,z,.168,.215,r*2,col)
    if(j%2===0&&style==='pv')for(const side of [-1,1]){
      const low:Pt=[x,y,z+side*(r-.36)]
      b.beam(low,[x,y+lift*.72,z+side*r*.514],.14,pearl)
      b.beam(low,[x,y+lift*.3,z+side*r*.58],.106,col)
    }
    for(let i=0;i<n;i++){
      const a=profile(i,x),d=profile(i+1,x)
      b.beam(a,d,heavy?.216:.103,col)
      if(heavy){
        const h=r>16?.82:.49
        b.beam(profile(i,x,-h),profile(i+1,x,-h),.115,col)
        b.beam(a,profile(i+1,x,-h),.089,col)
      }
      if(end){
        gl.face(a,d,[x,y,d[2]],[x,y,a[2]],0x83b8c7)
        if(i%2===0||r<14)b.beam(a,[x,y,a[2]],.104,col)
      }
    }
  }
}

function sideWall(b:Batch,gl:Batch,x:number,y:number,z:number,w:number,h:number,col:number,open=false){
  const n=Math.ceil(w/6.5)
  for(let i=0;i<=n;i++){
    const at=x+w*(i/n-.5)
    b.box(at,y+h/2,z,.281,h,.321,col)
    if(i<n)b.box(at+w/n/2,y+h-.596,z,.081,.081,w/n*.39,col)
  }
  for(const a of [h,h-.92,h*.53])b.box(x,y+a,z,w,.187,.233,col)
  if(!open){
    gl.panel(x,y+h*.5,z,w,h,0x8bbacc)
    b.box(x,y+.49,z,w,.98,.376,iron)
  }
}

// Narrow spandrels and alternating ribbon windows, including the short facades.
export function curtain(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,floors:number,tone=glass,trim=zinc){
  b.box(x,y+h*.5,z,w,h,d,tone,.041)
  for(let i=0;i<=floors;i++){
    const top=y+i*h/floors
    b.box(x,top,z,w+.28,i===floors?.48:.372,d+.28,trim)
    if(i===floors)continue
    for(let k=0;k<4;k++){
      const depth=k%2?w:d,span=k%2?d:w,n=Math.ceil(span/2.5)
      b.at(x,top,z,k*pi*.5,()=>{
        for(let j=0;j<n;j++){
          const u=span*(j/n-.5),light=(j*9+i*17+k*7+Math.floor(x))%11
          if(light===1||light===4||light===9)b.panel(u+span/n*.5,h/floors*.5,depth/2+.036,span/n-.11,h/floors-.48,0x709299,light===4?.16:.64)
          if(!i)b.box(u,h*.5,depth*.5+.023,.119,h,.124,trim)
        }
      })
    }
  }
}
function berlin(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  const y=st.ground,deck=st.y,r=19.07,h=deck+8.82,c=0xa8bdbe
  berlinDeck(b,deck,r)
  berlinAtrium(st,b,gl,p,board)
  for(const k of [-1,1]){
    b.box(0,deck-.479,k*(r+.34),132,.518,.31,pearl)
    for(const side of [-1,1])sideWall(b,gl,side*39.56,deck-1.3,k*r,52.88,h-deck+1.3,c)
    b.box(0,h,k*r,26.41,.28,.34,c)
    for(let j=-5;j<=5;j++){
      if(Math.abs(j)<=1)continue
      b.box(10*j,y+(deck-y)*.5,13.66*k,.94,deck-y,1.234,0xb5b6b1)
      b.beam([10*j,y+1.03,13.66*k],[10*j+2.664,deck-1.16,13.66*k],.5,c)
    }
  }
  barrel(b,gl,-66.17,66.17,0,h,r,8.43,c,'pv')
  // Two bridge buildings, with a glazed gap through the centre.
  const crown=deck+19.87,finish=crown+11.74
  for(const k of [-1,1]){
    const x=k*17.94
    curtain(b,x,crown,0,9.475,11.74,67.2,5,0x39606b,0x96afb4)
    b.box(x,crown-.188,0,9.884,.64,67.42,0x516d74)
    b.box(x,finish+.54,0,6.719,.718,56.82,iron)
    for(const side of [-1,1]){
      curtain(b,x,y,side*26.48,9.475,crown-y,14.24,9,0x416b77,0xaec0bd)
      // Keep the ribbon windows visible from the upper platforms.
      for(const s of [-1,1]){
        const u=x+s*4.891
        for(let j=-2;j<=2;j++)b.box(u,(finish+y)/2,side*26.48+3.531*j,.263,finish-y,.292,0xc0cbc7)
        for(const d of [-1,1]){
          b.beam([u,y+.27,side*26.48+d*7.063],[u,deck+6.46,side*26.48],.223,0xb8c3c2)
          b.beam([u,deck+6.46,side*26.48],[u,crown,side*26.48+d*7.063],.223,0xb8c3c2)
        }
      }
      b.box(x,y+.35,side*26.48,10.1,.687,14.56,iron)
      // External vertical blind fins
      for(let j=-2;j<=2;j++)b.box(x+j*1.875,(finish+y)/2,side*33.744,.191,finish-y,.52,pearl)
    }
  }
  const high=crown-2.35
  for(const k of [-1,1]){
    const z=k*32.74,lh=high-y
    const angle=k>0?0:pi
    gl.panel(0,y+lh*.5,z,26.3,lh,0x71a4b2)
    for(let i=-6;i<=6;i++)b.box(i*2.062,y+lh/2,z,.134,lh,.238,iron)
    for(let j=0;j<=9;j++)b.box(0,y+j*lh/9,z,26.37,.124,.207,c)
    for(const i of [-1,1]){
      b.beam([i*12.761,y,z+k*.16],[0,high,z+k*.16],.139,pearl)
      b.beam([i*12.761,high,z+k*.16],[0,y,z+k*.16],.139,pearl)
    }
    for(let j=-3;j<=3;j++){
      b.box(j*3.4,y+1.712,z+.273*k,3.389,3.387,.763,0x1e414f,.131)
      for(const side of [-1,1])b.box(j*3.4+side*.841,y+1.664,z+.676*k,.064,3.291,.134,pearl)
    }
    b.box(0,y+3.468,z+1.236*k,25.48,.344,2.83,iron)
    b.box(0,y+3.337,z+2.501*k,25.317,.103,.104,0xffedc8,-.85)
    b.box(0,high-.25,z+.357*k,26.56,.395,.696,pearl)
    gl.slab(0,high,k*25.95,26.81,14.13,0x80aab6)
    for(let j=-6;j<=6;j++)b.box(j*2.201,high,k*25.95,.174,.212,14.48,c)
    // Brushed aluminium portal with a suspended, working station clock.
    clock(p,0,y+lh*.55,z+k*.56,4.02,angle)
    // Stand the logo clear of the upper glazing bar from both squares.
    b.box(0,high+.952,z+k*.953,5.117,3.615,.344,iron)
    for(const s of [-1,1])b.box(s*1.726,high+.324,z+k*.496,.138,1.488,.714,zinc)
    badge(p,0,high+.952,z+k*1.144,5.068,angle)
    b.box(0,y+6.35,z+k*.322,25.94,2.458,.41,0x1d3845)
    lettering(p,'Berlin Hauptbahnhof',0,y+6.35,z+k*.551,23.447,2.224,angle)
  }
}

function cornice(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,col:number,roof=iron){
  b.box(x,y+h/2,z,w,h,d,col)
  b.box(x,y+.291,z,w+.24,.58,d+.24,0x776957)
  b.box(x,y+h-.419,z,w+.151,.223,d+.156,limestone)
  b.box(x,y+h,z,w+.471,.237,d+.47,limestone)
  b.box(x,y+h+.253,z,w+.2,.376,d+.2,roof)
}
function arch(b:Batch,x:number,y:number,z:number,r:number,rise:number,mould:number,col:number,n=12){
  const pt=(j:number):Pt=>[x-r*Math.cos(pi*j/n),y+rise*Math.sin(pi*j/n),z]
  for(let j=0;j<n;j++){
    const a=pt(j),d=pt(j+1)
    b.face([x,y,z],a,d,null,glass,.29)
    b.beam(a,d,mould,col,mould*1.3)
    if(j%2)b.beam([x,y,z+.052],[a[0],a[1],z+.052],.076,iron)
  }
}
function openings(b:Batch,width:number,n:number,y:number,z:number,h:number,col:number,round=false){
  const dx=width/n
  for(let i=0;i<n;i++){
    const x=dx*(i-(n-1)*.5),w=dx*.646
    b.panel(x,y+h*.5,z,w,h,0x264557,i%4?.312:.735)
    for(const s of [-1,1])b.box(x+s*w*.51,y+h*.5,z+.087,.127,h,.216,col)
    if(round)arch(b,x,y+h,z+.039,w*.5,w*.457,.192,col,8)
    else b.box(x,y+h,z+.07,w+.31,.182,.216,col)
    b.box(x,y+h*.5,z+.066,.067,h,.09,iron)
    b.box(x,y+h*.7,z+.066,w,.09,.104,iron)
  }
}

// Public side of the cross-passage. Recessed glass doors below the live
// boards lead out through the head house instead of facing a blank wall.
function passageDoors(b:Batch,p:Props,modern:boolean,local:boolean){
  const frame=modern?zinc:limestone,posts=modern?pearl:bronze
  b.box(0,1.74,-.113,10.184,3.49,.717,frame,0,false)
  b.panel(0,1.628,.258,9.667,3.225,0x284553,.34)
  for(let i=-3;i<=3;i++){
    const x=i*1.586
    b.box(x,1.606,.298,.091,3.217,.106,posts)
    if(i%2===0){
      b.box(x,1.156,.421,.47,.068,.091,zinc)
      b.panel(x,1.526,.371,3.068,.091,pearl)
    }
  }
  b.box(0,2.659,.314,9.62,.129,.129,frame)
  b.box(0,3.517,.328,10.666,.166,.797,iron)
  b.box(0,3.41,.538,9.725,.072,.154,0xffedc7,-.858)
  guide(b,p,'exit',0,3.052,.366,2.063,.532)
  if(!modern)for(const k of [-1,1]){
    b.box(5.294*k,1.863,.125,.445,3.764,.489,frame,0,false)
    b.box(5.294*k,.209,.163,.559,.414,.504,0x958779)
  }
  b.box(6.636,1.632,-.139,1.566,1.453,.626,iron)
  cabinet(b,p,local?'map':'departures',6.636,1.651,.245,1.361,local?1.113:.949)
}
// Continue the public cross-platform gallery between the departure boards.
// Use the same arched lights as the east façade. Only the high projecting
// cornice extends over the walking route at the ends of the platforms.
function frankfurtArcade(b:Batch,p:Props,n:number,subway:boolean){
  const bay=4.453,w=n*bay
  b.box(0,3.543,-.157,w,7.129,.683,0xcfac81,0,false)
  openings(b,w,n,4.147,.203,1.55,limestone,true)
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*bay
    b.panel(x,1.725,.212,bay-.363,3.409,glass,i%3?.356:.174)
    for(const k of [-1,1])b.box(x+k*.741,1.743,.263,.082,3.463,.114,bronze)
    b.box(x,2.513,.275,bay-.392,.118,.134,bronze)
    b.panel(x,1.323,.334,bay-.379,.081,pearl)
    if(n>2&&Math.abs(x)<.1){
      guide(b,p,'directions',.424,2.979,.321,1.786,.762)
      if(subway)prints(p).face(b,'s',-.939,2.979,.368,.793,.793)
    }else if(i===0||i===n-1){
      cabinet(b,p,i?'city':subway?'map':'departures',x,1.534,.358,i?.883:1.532,i?1.284:1.074)
    }
  }
  for(let i=0;i<=n;i++){
    const x=bay*(i-n/2)
    b.box(x,1.734,.271,.353,3.471,.269,limestone)
    b.box(x,.202,.293,.451,.414,.337,0x8a735d)
  }
  b.box(0,3.662,.448,w+.453,.289,1.183,bronze)
  b.box(0,3.498,.751,w-.15,.083,.081,0xffebbd,-.863)
  b.box(0,7.233,.242,w+.382,.277,.556,limestone)
}

function frankfurtFrame(b:Batch,gl:Batch,bays:number[],top:number,wall:number){
  // Each valley has two rows of diagonal braces above passenger headroom.
  // The two lamp posts at ±16 m share the columns at this station.
  for(const z of bays.slice(1,-1)){
    for(const k of [-1,1])for(const at of [4.764,16,33.85,43.82]){
      const x=k*at
      b.box(x,(wall+top)*.5,z,.235,wall-top,.311,iron)
      b.box(x,top+.343,z,.411,.702,.49,0xa7977b)
      b.box(x,wall-.421,z,.546,.734,.633,bronze)
      for(const q of [-1,1])b.beam([x,wall-1.883,z],[x+q*2.052,wall-.214,z],.154,bronze)
    }
    for(let j=-4;j<=4;j++)b.box(11.38*j,wall-.55,z,8.862,.102,.457,0xffebbc,-.823)
  }
  const lo=bays[0],hi=bays.at(-1)!,mid=(lo+hi)*.5
  // A continuous lantern over the transverse concourse joins the shed
  // to the head house, including the support rods of the departure clocks.
  gl.slab(56.107,wall+.962,mid,4.404,hi-lo,0x94b6bf)
  for(const x of [53.968,56.11,58.217])b.box(x,wall+.93,mid,.197,.224,hi-lo,iron)
  for(let j=0;j<=36;j++)b.box(56.106,wall+.907,lo+j*(hi-lo)/36,4.36,.163,.133,zinc)
}
function terminus(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  const ff=st.code==='DFF',leipzig=st.code==='DLL',munich=st.code==='DMH'
  const side=ff||munich?1:-1,mid=st.forecourt*.5,half=mid+19.66
  const y=st.ground+.174,top=st.y+1.032,wall=st.y+8.92
  const colour=ff?0xc29065:leipzig?0xbd946c:munich?0x70818c:0xbaaa8a
  const angle=-side*pi*.5
  // The back of the head house, with a common cross-platform concourse.
  const start=longConcourse-.025,end=58.057,passage=(start+end)*.5
  b.box(side*passage,(top+y)/2,mid,end-start,top-y,half*2,0xaaa497)
  b.box(side*passage,top-.093,mid,end-start,.174,half*2,0xd1c5ad)
  for(const s of [-1,1]){
    const z=mid+s*half
    for(let j=0;j<11;j++)b.box(side*passage,top-(j+.5)*(top-y)/11,z+s*(.186+j*.312),end-start-.077,(top-y)/11,.323,0xcac3b1)
  }
  const banks=ff?surfaceBanks(st).map(a=>a.annex):[mid-half*.49,mid+half*.49]
  const reach=half*2/banks.length
  if(ff){
    joinIslands(st,b,longConcourse,true)
    for(let i=1;i<banks.length;i++){
      const z=(banks[i-1]+banks[i])*.5
      b.at(57.401,top,z,-angle,()=>frankfurtArcade(b,p,5,i===1))
    }
    for(const k of [-1,1])b.at(57.401,top,mid+k*(half-6.076),-angle,()=>frankfurtArcade(b,p,2,k>0))
  }
  for(const z of banks){
    b.box(side*56.11,top+5.6,z,.346,3.76,9.87,iron)
    placard(p.root,board,side*55.929,top+5.6,z,9.54,3.577,-angle)
    for(let j=-1;j<=1;j++)b.box(side*56.11,top+7.909,z+4.5*j,.171,2.026,.206,iron)
    b.at(side*57.401,top,z,-angle,()=>passageDoors(b,p,munich,z>mid))
    const crowd=Math.floor(reach*.381)
    for(let j=0;j<crowd;j++){
      const q=reach*((j+.5)/crowd-.5)
      if(Math.abs(q)<1.177)continue
      p.person(side*p.rng.range(start+.364,56.442),top,z+q+p.rng.range(-.593,.593),p.rng.range(0,6))
    }
  }
  prints(p).install(p)
  if(ff||leipzig){
    const bays=ff?frankfurtBays(st):Array.from({length:7},(_,i)=>mid+half*(i/3-1))
    const shade=ff?0x506c6c:0x595b4b
    for(let i=0;i+1<bays.length;i++){
      const z=(bays[i]+bays[i+1])*.5,d=(bays[i+1]-bays[i])*.5
      barrel(b,gl,-54,54,z,wall,d,d*(ff&&i>0&&i<4?.915:.705),shade)
    }
    for(const z of bays)b.box(0,wall-.168,z,108,.5,.27,shade)
    for(const z of [mid-half,mid+half]){
      sideWall(b,gl,0,top,z,108,wall-top,shade)
      b.box(0,(top+y)*.5,z,108,top-y+.073,.423,0x917e69,0,false)
      b.box(0,top-.189,z,108,.438,.519,limestone)
    }
    if(ff)frankfurtFrame(b,gl,bays,top,wall)
    for(let i=-4;i<=4;i++){
      b.box(i*12,wall-.065,mid,.207,.393,half*2,shade)
      for(let j=-4;j<4;j++)b.beam([i*12,wall-.061,mid+j*half/4],[i*12,wall+.884,mid+(j+.5)*half/4],.155,shade)
    }
  }else if(munich){
    // Munich's long, low rectangular train shed with banded skylights.
    for(let i=-7;i<=7;i++){
      const x=i*7.362
      for(const s of [-1,1]){
        const z=mid+s*half
        b.box(x,top+(wall-top)*.5,z,.367,wall-top,.491,zinc)
        b.beam([x,wall-1.861,z],[x,wall+.5,z-6.112*s],.254,iron)
      }
      b.box(x,wall,mid,.216,.28,half*2,iron)
      b.box(x,wall+1.635,mid,.219,.322,half*2,zinc)
      for(let j=-8;j<8;j++){
        const z=mid+j*half/8
        for(const s of [0,1])b.beam([x,wall,z+s*half/8],[x,wall+1.633,z+half/16],.156,zinc)
      }
      b.box(x-1.692,wall+1.792,mid,3.988,.229,half*2+.47,pearl)
      gl.slab(x+2.016,wall+1.854,mid,3.424,half*2,0x90bfcc)
    }
    for(let j=-6;j<=6;j++){
      b.box(0,wall+1.856,mid+j*half/6,110.56,.147,.18,zinc)
      b.box(0,wall-.124,mid+j*half/6,109.29,.112,.102,0xf9f6da,-.479)
    }
  }
  if(leipzig)return leipzigFront(st,b,{p,gl,clock,badge,lettering})
  const front=side*61.391
  b.at(front,y,mid,angle,()=>{
    if(munich){
      curtain(b,0,0,0,half*2,12.32,7.282,4,0x557686,0xa6b4b8)
      b.box(0,4.423,5.38,half*1.96,.372,4.24,0xc1bcb1)
      b.box(0,7.737,3.901,half*1.957,3.691,.714,iron)
      for(let i=-11;i<=11;i++)b.box(i*3.31,2.171,5.73,.31,4.33,.337,0xc4c7bc)
    }else{
      cornice(b,0,0,0,half*2,7.3,12.781,colour)
      for(let i=0;i<4;i++)b.box(0,2.73+i*3.04,3.72,half*2.005,.206,.314,limestone)
      for(const s of [-1,1]){
        b.at(s*(half*.5+5.4),0,3.748,0,()=>{
          const n=ff?Math.round((half-10.75)/3.3):4
          openings(b,half-10.75,n,.543,.22,4.182,limestone,true)
          openings(b,half-10.75,n,6.858,.22,3.56,limestone)
        })
        cornice(b,s*(half-1.936),0,.22,4.5,8.47,14.48,colour)
        cornice(b,s*11.16,0,1,3.692,8.848,19.46,colour)
        b.extrudeX(s*11.16-2,s*11.16+2,[[19.88,-3.42],[22.529,.244],[22.529,1.641],[19.88,5.47]],iron)
        for(let i=0;i<4;i++)b.panel(s*11.16,3.41+i*4.112,5.457,1.594,2.823,glass,.26)
        for(const a of [-1,1])b.box(s*11.16+a*1.315,9.773,5.584,.451,19.307,.543,limestone)
      }
      cornice(b,0,0,1,18.764,8.518,18.315,colour)
      b.panel(0,6.045,5.316,16.882,11.627,glass,.422)
      arch(b,0,11.547,5.462,8.438,5.996,.589,limestone,22)
      for(let i=-5;i<=5;i++)b.box(i*1.51,6.142,5.469,.198,11.408,.244,iron)
      for(const a of [4.633,6.946,9.315,11.615])b.box(0,a,5.659,16.866,.218,.448,limestone)
      for(let i=-2;i<=2;i++)b.box(i*3.115,2.187,5.671,.471,4.417,.494,limestone)
      b.box(0,4.417,6.271,18.795,.358,2.366,iron)
      b.box(0,5.719,5.91,17.743,1.753,.348,iron)
      if(ff){
        // Atlas and his copper globe above the clock pediment.
        b.box(0,18.923,1.084,4.371,.778,5.431,limestone)
        b.orb(0,20.507,1.504,.747,1.384,.586,bronze)
        b.orb(0,21.714,1.79,.445,.445,.442,bronze)
        for(const s of [-1,1]){
          b.beam([0,19.844,1.51],[s*.859,19.209,1.96],.44,bronze)
          b.beam([s*.486,20.718,1.58],[s*1.316,22.772,1.34],.297,bronze)
          b.orb(1.4*s,19.669,1.61,.529,.817,.389,bronze)
        }
        b.orb(0,23.757,1.231,1.859,1.859,1.859,0x568883,14,8)
      }
    }
  })
  const x=(z:number)=>front+side*z
  if(munich){
    badge(p,x(4.334),y+7.793,mid-12.274*side,4.54,angle)
    lettering(p,'München Hauptbahnhof',x(4.315),y+7.798,mid+side*2.141,22.737,2.475,angle)
  }else{
    clock(p,x(5.962),y+12.478,mid,4.344,angle)
    lettering(p,ff?'FRANKFURT AM MAIN':'LEIPZIG HAUPTBAHNHOF',x(6.113),y+5.753,mid,16.069,1.544,angle)
    for(const k of [-1,1])badge(p,x(5.795),y+16.797,mid+k*11.16,2.366,angle)
  }
}

function through(st:Station,b:Batch,gl:Batch,p:Props){
  const hamburg=st.code==='DHHB',koeln=st.code==='DKK',dresden=st.code==='DDH'
  const stadts=st.code.startsWith('DB')||st.code==='DFFLF'
  const y=st.ground,wall=st.y+(hamburg?10.84:8.996),r=st.lanes.length===4?19.391:9.36
  const tone=hamburg?0x455653:koeln?0x5d7e80:stadts?0x456474:0x647481
  // Hamburg's single steel train shed spans both mainline banks, with
  // the clock pavilions on the outer walls and the Wandelhalle across it.
  const centre=hamburg?st.forecourt*.5:0
  const middle=dresden?r*.57:r+centre,span=st.code==='DFFLF'?56:hamburg?51:koeln?62.471:47.071
  barrel(b,gl,-span,span,centre,wall,middle,middle*(hamburg?centre?.445:.691:koeln?.691:stadts?.405:.52),tone,dresden?'white':stadts?'city':'heritage')
  for(const s of [-1,1]){
    sideWall(b,gl,0,st.y-.308,centre+s*(r+centre),2*span,wall-st.y+.308,tone)
    if(dresden)barrel(b,gl,-span,span,s*(r+middle)*.5,wall,(r-middle)*.5,2.61,tone,'white')
    if(koeln){
      // Tie secondary trusses into the same rib nodes as the barrel.
      const phi=2*Math.atan(.691),rad=r/Math.sin(phi)
      for(let j=1;j<15;j++){
        if(j%3===0)continue
        const x=span*(2*j/15-1)
        const chord=(i:number,h:number):Pt=>[x,wall+r*.691-rad+(rad-h)*Math.cos(phi*i/11),s*(rad-h)*Math.sin(phi*i/11)]
        for(const [i,k] of [[0,4],[4,8],[8,11]]){
          const a=chord(i,.956),q=chord(k,.956)
          b.beam(a,q,.234,tone)
          b.beam(a,chord(k,0),.153,zinc)
          b.beam(q,chord(k,0),.162,tone)
        }
      }
    }
    if(hamburg){
      const z=centre+(24.13+centre)*s
      cornice(b,0,y,z,89.796,8.714,9.886,0xab856a,bronze)
      b.at(0,y,z+s*4.405,s>0?0:pi,()=>{
        openings(b,87.02,22,.62,.02,6.405,limestone,true)
        b.box(0,4.127,.357,88,.309,1.813,bronze)
      })
      for(const x of [-34.05,34.05]){
        cornice(b,x,y,z,8.411,10.166,21.763,0xc6a789)
        cornice(b,x,y+21.764,z,7.695,9.872,3.077,0xb28e71)
        b.box(x,y+25.639,z,8.799,.92,10.669,bronze)
        b.extrudeX(x-4.06,x+4.06,[[y+26.08,z-5.12],[y+29.384,z-1.44],[y+29.384,z+1.44],[y+26.08,z+5.12]],bronze)
        b.box(x,y+30.031,z,3.672,1.387,2.668,0x365056,.2)
        b.box(x,y+30.918,z,4.397,.538,3.069,bronze)
        for(const a of [-1,1]){
          b.box(x+3.515*a,y+10.987,z+s*5.103,.777,21.863,.643,limestone)
          b.box(x+1.153*a,y+9.47,z+s*5.121,1.229,6.854,.203,iron,.328)
        }
        clock(p,x,y+17.75,z+5.173*s,5.264,s>0?0:pi)
        clock(p,x+Math.sign(x)*4.25,y+17.75,z,5.256,-Math.sign(x)*pi*.5)
      }
      b.box(0,y+9.294,z+s*4.499,28.22,2.914,.643,iron)
      lettering(p,'HAMBURG HAUPTBAHNHOF',0,y+9.29,z+s*4.845,26.24,2.54,s>0?0:pi)
    }
    if(koeln||hamburg){
      const x=span*s+1.54*s,theta=-s*pi/2
      if(koeln){
        b.box(x-.117*s,wall+2.591,0,.187,2.852,24.966,0x38595e)
        for(const dy of [2.591,6.323]){
          const w=dy>5?1.71:9.252
          for(const k of [-1,1])b.box(s*(span+.74),wall+dy,k*w,1.493,.241,.241,tone)
        }
      }
      badge(p,x,wall+6.323,centre,5.129,theta)
      lettering(p,koeln?'KÖLN HAUPTBAHNHOF':'HAMBURG HBF',x,wall+2.591,centre,24.356,2.741,theta)
    }
  }
  if(hamburg)return hamburgDeck(st,b,{p,gl,badge,clock})
  if(st.code==='DBHF'&&st.wing){
    const offset=st.wing.annex
    barrel(b,gl,-span,span,offset,wall,r,r*.405,tone,'city')
    sideWall(b,gl,0,st.y-.308,offset+r,2*span,wall-st.y+.308,tone)
    for(const dir of [-1,1]){
      const angle=-dir*pi/2
      b.box(dir*span,wall+2.77,offset,.265,2.934,22.04,0x12345b)
      lettering(p,'Berlin Ostbahnhof',dir*(span+.16),wall+2.77,offset,19.43,2.217,angle)
      badge(p,dir*(span+.133),wall+2.486,0,4.835,angle)
    }
    for(let i=-5;i<=5;i++){
      const x=i*8.33
      b.box(x,st.y+3.472,offset*.5,.683,10.962,.631,iron)
      for(const dir of [-1,1])b.beam([x,wall-3.37,offset*.5],[x,wall-.13,offset*.5+dir*2.739],.229,tone)
    }
  }
  if(stadts){
    const z=-r-5.287
    curtain(b,0,y,z,52.62,st.y-y+7.147,9.96,3,0x456878,0x73898b)
    b.box(0,y+4.5,z-5.125,36,3.01,.356,iron)
    lettering(p,st.name,0,y+4.46,z-5.34,29.578,2.854,pi)
    badge(p,15.7,y+4.532,z-5.371,3.816,pi)
  }else if(koeln){
    cologneExtension(st,b,{p,gl,clock,badge,lettering})
  }else{
    cornice(b,0,y,-26.55,61.539,13.881,10.471,0xc69972)
    b.at(0,y,-33.595,pi,()=>openings(b,59.823,14,.672,.08,6.665,limestone,true))
    cornice(b,0,y,-27.724,17.288,16.186,15.459,0xc99f79)
    b.at(0,y,-35.889,pi,()=>{
      b.panel(0,4.702,.006,13.964,8.451,glass,.353)
      arch(b,0,8.867,.064,6.983,5.332,.398,limestone)
      for(let i=-3;i<=3;i++)b.box(i*2.245,4.587,.138,.244,8.832,.25,limestone)
    })
    clock(p,0,y+9.452,-36.175,3.866,pi)
    if(dresden){
      b.cylinder(0,y+17.196,-27.7,7.144,2.671,limestone,7.368,20)
      b.orb(0,y+18.217,-27.7,7.324,5.714,7.324,bronze,18,10)
      b.cylinder(0,y+24.015,-27.7,1.144,2.121,iron,1.088)
      b.orb(0,y+25.261,-27.7,1.317,1.382,1.317,bronze)
    }
  }
}
function mountainStation(st:Station,b:Batch,p:Props,black:boolean){
  const big=st.lanes.length===4,y=st.ground+.12,z=big?-26.752:-15.374
  const oak=black?0x553727:0x6e442d,stucco=black?0xf0ddb5:0xffedc8,tile=black?0x4f423b:0x8d4331
  const h=big?8.293:6.577,d=big?4.953:3.648,w=st.code==='DMGP'?22.636:big?15.512:10.051
  const over=black?1.44:1.226,peak=h+(black?5.672:3.667)
  b.box(0,y+h*.5,z,w*2,h,d*2,stucco)
  b.box(0,y+.337,z,2*w+.145,.753,2*d+.218,0x9b876e)
  b.box(0,y+h-.754,z,w*2+.156,1.629,d*2+.115,oak)
  b.extrudeX(-w-over,w+over,[[y+h,z-d-over],[y+peak,z],[y+h,z+d+over]],tile)
  b.box(0,y+peak+.05,z,w*2+over*2.168,.204,.287,oak)
  for(const k of [-1,1]){
    const x=k*(w-3.4)
    b.box(x,y+peak-1.07,z-.9,.974,4.166,.861,0xbc9f82)
    b.box(x,y+peak+1.036,z-.9,1.241,.219,1.178,oak)
    b.at(0,y,z+d*k,k>0?0:pi,()=>{
      const bays=Math.floor(w/3.036),width=w/(bays+.5)
      b.box(0,3.472,.836,2*w+.671,.252,2.432,oak)
      for(let i=-bays;i<=bays;i++){
        const u=i*width
        b.panel(u,1.666,.077,1.844,2.572,0x364754,i%3?.276:.827)
        b.box(u,1.689,.136,.121,2.658,.188,oak)
        b.box(u,2.537,.138,1.874,.132,.192,oak)
        if(!(i%2))b.beam([u,2.527,.066],[u,3.469,1.734],.141,oak)
        if(i===0)continue
        b.panel(u,5.079,.093,1.046,1.597,0x35434c,.572)
        for(const s of [-1,1])b.box(u+s*.806,5.079,.097,.466,1.633,.106,black?0x466050:0x455f63)
        b.box(u,4.193,.253,1.594,.316,.409,oak)
        for(let f=-1;f<=1;f++)b.box(u+.497*f,4.387,.293,.428,.218,.321,f?0xbf353c:0x548542)
      }
      for(let j=0;j<2*w;j+=1.355)b.box(-w+j,h-.194,.665,.147,.28,1.622,oak)
      if(big){
        for(let i=0;i<2*w;i+=.338)b.box(-w+i,h-.638,.182,.083,1.377,.174,0x775237)
        b.box(0,h-1.401,.318,2*w+.581,.179,.727,oak)
      }
    })
    clock(p,0,y+5.182,z+(d+.219)*k,2.154,k>0?0:pi)
    if(big)lettering(p,st.name,0,y+h-.689,z+(d+.438)*k,Math.min(23,w*1.657),1.266,k>0?0:pi)
  }
}

function harzStation(st:Station,b:Batch,p:Props){
  const brick=0xa25a37,trim=0xdeb580,slate=0x42535a,y=st.ground+.165,z=-26.777
  cornice(b,0,y,z,46.082,8.602,6.076,brick,slate)
  b.extrudeX(-23.219,23.219,[[y+6.35,z-4.577],[y+8.083,z],[y+6.35,z+4.577]],slate)
  for(const k of [-1,1]){
    const x=16.97*k
    cornice(b,x,y,z,10.344,10.617,10.977,brick,slate)
    b.at(x,y+11.207,z,pi*.5,()=>b.extrudeX(-5.679,5.679,[[0,-5.382],[5.167,0],[0,5.382]],slate))
    for(const s of [-1,1])b.at(x,y,z+5.356*s,s>0?0:pi,()=>{
      b.face([-5.207,11.094,.357],[5.207,11.094,.357],[0,16.39,.357],null,brick)
      for(const dir of [-1,1]){
        b.beam([0,16.507,.421],[dir*5.369,11.154,.421],.353,trim,.374)
        b.box(4.946*dir,6.193,.276,.622,12.331,.517,brick)
        b.cylinder(dir*4.946,12.739,.319,.444,1.261,slate,.097,4)
      }
      openings(b,9.036,3,.562,.081,2.481,trim,true)
      openings(b,9.409,3,5.368,.081,2.978,trim,true)
      for(let j=-2;j<=2;j++)b.box(j*.964,12.354-Math.abs(j)*.282,.429,.489,2.494-.616*Math.abs(j),.247,0x704030)
    })
    b.at(0,y,z+4.388*k,k>0?0:pi,()=>openings(b,23.775,8,.494,.084,2.734,trim,true))
  }
  b.box(0,y+4.084,z+5.476,25.227,.274,2.695,0x4a5354)
  for(let i=-3;i<=3;i++)b.box(i*3.867,y+2.014,z+6.613,.134,4.027,.143,0x465450)
  lettering(p,st.name,0,y+5.335,z+4.733,12.619,1.382)
  clock(p,-16.97,y+12.346,z+5.998,2.338)
}

// A single-storey entrance below the Ringbahn. The distant silhouette
// and the detailed building must both fit under the upper deck.
export function ringEntrance(st:Station,b:Batch,p?:Props){
  // Leave the crossing platform's two flights and the landing unobstructed.
  const x=st.code==='DBSGR'?0:-18.621
  const y=st.ground+.14,z=st.lanes.length===4?-25.4:-15.22
  b.box(x,y+2.174,z,28.44,4.461,7.89,glass,.242)
  b.box(x,y+4.537,z,30.42,.457,9.31,pearl)
  b.box(x,y+4.828,z,29.23,.229,8.663,0x738b59)
  for(const k of [-1,1]){
    b.box(x+k*11.82,y+2.188,z,5.44,4.441,8.211,0x984936)
    b.box(x,y+3.679,z+k*4.536,18.456,.716,1.438,0x113873)
    for(let i=-3;i<=3;i++)b.box(x+i*2.81,y+1.7,z+k*3.991,.151,3.496,.172,pearl)
    if(!p)continue
    for(const i of [-1,1])b.box(x+i*3.07,y+1.499,z+k*4.042,3.314,3.021,.237,iron)
    badge(p,x-6.463*k,y+2.461,z+k*4.206,1.648,k<0?pi:0)
    const logo=labelTexture(128,128,g=>{
      g.fillStyle='#159057';g.beginPath();g.arc(64,64,63,0,pi*2);g.fill()
      g.fillStyle='#fff';g.font='bold 109px Arial';g.textAlign='center';g.fillText('S',64,103)
    })
    placard(p.root,logo,x+6.652*k,y+2.454,z+k*4.191,1.94,1.94,k<0?pi:0)
    b.box(x,y+3.282,z+k*4.628,17.63,.116,.239,0xffedc1,-.826)
  }
}
function local(st:Station,b:Batch,p:Props){
  if(st.lower?.deck===3)return ringEntrance(st,b,p)
  const plan=germanStation(st)
  if(plan)return germanHall(st,b,plan,p,badge,clock)
  const y=st.ground+.13,big=st.lanes.length===4,z=st.rearAnnex+(big?-26.116:-14.567)
  const brick=['HH','SH','MV','NI','HB','BB','NW'].includes(st.state)
  const col=brick?p.rng.pick([0xaa5c42,0x9c5238,0xbd7555]):p.rng.pick([0xd6b189,0xe3ca9e,0xd1ac91,0xb88461])
  const roof=p.rng.pick([0x614b42,0x7d4335,0x485362,0x99533c])
  const n=big?8:5,w=n*3.336,d=big?10.031:7.591,h=big?10.785:7.271
  const modern=st.state==='BE'||st.state==='HH'||st.state==='NW'&&st.urban||st.code==='DMOP'
  const region=regionAt(st.x,st.z)
  if(st.code==='DLQB')return harzStation(st,b,p)
  if((region==='alps'||region==='black')&&!st.urban||st.code==='DMGP'||st.code==='DRTIT')
    return mountainStation(st,b,p,region==='black')
  if(!big&&!st.rank){
    // Many Haltepunkte have only a weather shelter and a small ticket office.
    b.box(0,y+1.806,z,11.726,3.577,5.35,0xb6ad9b)
    b.box(0,y+3.647,z,13.145,.278,7.183,0x394952)
    b.box(0,y+3.359,z+3.037,11.31,.113,.338,0xfdf0be,-.891)
    for(const k of [-1,1]){
      b.panel(0,y+1.722,z+k*2.692,10.967,2.951,0x4c6872,.279)
      for(let j=-4;j<=4;j++)b.box(j*1.334,y+1.728,z+k*2.734,.118,3.339,.178,0x425763)
      b.box(-4.5,y+1.361,z+2.927*k,1.823,2.624,.676,0x434f55)
      b.box(-4.5,y+1.86,z+3.269*k,1.503,1.08,.153,0x486d83,.832)
    }
    badge(p,-4.5,y+.728,z+3.302,1.068)
    return
  }
  if(modern){
    curtain(b,0,y,z,w+6,h,d,3,0x416777,0xc5c8c2)
    b.box(0,y+3.23,z,w+9,.376,d+3,0xbac5c4)
    b.box(0,y+.37,z,w+6.171,.751,d+.17,iron)
    badge(p,0,y+h*.759,z+.51*d,2.784)
    return
  }
  cornice(b,0,y,z,w,d,h,col,roof)
  b.extrudeX(-w/2-.616,w/2+.616,[[y+h+.382,z-d/2-.611],[y+h+3.686,z],[y+h+.382,z+d/2+.611]],roof)
  for(const k of [-1,1]){
    b.at(0,y,z+k*(d/2+.093),k>0?0:pi,()=>{
      openings(b,w-.74,n,.531,.051,2.094,limestone,true)
      openings(b,w-.74,n,4.759,.051,1.568,limestone)
      if(big)openings(b,w-.74,n,7.841,.051,1.854,limestone)
      b.box(0,3.987,.137,w+.146,.242,.327,limestone)
      for(const a of [-1,1])b.box((w/2-.224)*a,h*.5,.049,.462,h,.196,limestone)
    })
    if(big){
      cornice(b,k*(w/2+4.844),y,z,9.729,d-2.235,5.89,col)
      b.extrudeX(k*w/2,k*(w/2+10.061),[[y+6.15,z-d/2+.796],[y+8.499,z],[y+6.151,z+d/2-.796]],roof)
      b.at(k*(w/2+4.844),y,z+d/2-1.054,0,()=>openings(b,9.34,3,.65,.01,3.156,limestone,true))
    }
    b.box(k*(w/2-1.366),y+h+2.453,z,1.114,4.47,1.031,col)
    b.box(k*(w/2-1.366),y+h+4.62,z,1.325,.233,1.194,limestone)
  }
  const face=z+d*.5
  b.box(0,y+3.732,face+.793,w*.884,.224,2.219,iron)
  for(const a of [-1,1])b.box(a*w*.375,y+1.868,face+1.395,.164,3.736,.183,iron)
  b.box(0,y+1.808,face+.201,2.533,3.55,.274,0x20373b,.13)
  if(big)clock(p,0,y+8.58,face+.388,2.45)
  else badge(p,0,y+5.62,face+.391,2.581)
}
// Dammtor has one glazed train shed spanning the S-Bahn and mainline
// banks. Its long walls and entrance bays are outside both rail fans.
export function dammtor(st:Station,b:Batch,gl?:Batch,p?:Props){
  const sand=0xd6bf9b,bronze=0x416061,light=0xeadcc2
  const y=st.y,h=9.865,r=30.296,mid=10.636
  if(gl)barrel(b,gl,-46.7,46.7,mid,y+h,r,11.764,bronze,'city')
  else for(let j=-6;j<6;j++){
    const at=(i:number,x:number):Pt=>[x,y+h+11.764*(1-(i/6)**2),mid+r*i/6]
    b.face(at(j,-46.7),at(j,46.7),at(j+1,46.7),at(j+1,-46.7),j%4?0x688d9a:0x506970)
  }
  for(const k of [-1,1]){
    const z=mid+r*k,a=k<0?Math.PI:0
    b.box(0,y+h,z,95,.687,.82,bronze)
    b.box(0,y+.274,z,94.5,1.639,1.362,sand)
    for(let j=-6;j<=6;j++){
      const x=7.171*j
      if(Math.abs(j)>1){
        b.box(x,st.ground+2.976,z,7.174,6.151,1.205,sand)
        b.box(x,y+4.69,z,6.819,8.227,.317,0x476575,.263)
        b.box(x,y-.522,z+.633*k,6.327,.461,.294,light)
        if(gl)for(let i=-2;i<=2;i++){
          b.box(x+.972*i,y+5.113,z+k*.211,.118,8.826,.261,bronze)
          b.box(x+1.219*i,st.ground+2.774,z+k*.617,1.074,3.725,.164,0x374a4e,.153)
        }
        if(gl)for(const j of [3.561,6.887,8.98])b.box(x,y+j,z+.163*k,6.817,.173,.266,bronze)
      }
      b.box(x+3.518,y+4.993,z,.819,10.337,1.017,sand)
      b.box(x+3.518,y+h-.177,z,1.287,.741,1.323,light)
    }
    b.box(-46.645,y+4.883,z,.808,10.144,1.033,sand)
    b.box(0,y+6.368,z,21.67,12.517,1.697,sand)
    b.box(0,y+5.722,z+k*.887,17.896,10.93,.42,bronze)
    for(let j=-5;j<=5;j++)b.box(j*1.488,y+6.897,z+k*1.126,.142,7.951,.128,0xa5b1a3)
    for(const j of [-1,1]){
      const x=10.78*j
      b.box(x,st.ground+9.218,z+k*.416,2.785,18.493,3.83,sand)
      b.box(x,y+12.049,z+k*.443,3.195,.756,4.151,light)
      b.at(x,0,z,pi/4,()=>b.cylinder(0,y+13.927,0,2.626,3.385,bronze,.09,4))
      b.orb(x,y+15.741,z,.269,.556,.266,0xc49941,6,4)
    }
    b.box(0,y+12.496,z+k*.214,21.332,.594,2.684,light)
    b.box(0,y+2.385,z+k*1.244,18.343,2.377,.458,0x224052)
    b.box(0,st.ground+5.543,z+k*2.264,19.961,.473,4.918,bronze)
    if(p){
      clock(p,0,y+7.728,z+k*1.355,4.022,a)
      lettering(p,'HAMBURG DAMMTOR',0,y+2.412,z+k*1.514,17.483,1.797,a)
      for(let j=-2;j<=2;j++)b.box(j*4.171,st.ground+2.622,z+k*1.632,.351,5.325,.432,bronze)
    }
  }
}

export function railwayHall(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  if(st.country!=='DE')return false
  if(st.code==='DADF')dammtor(st,b,gl,p)
  else if(st.code==='DBHBF')berlin(st,b,gl,p,board)
  else if(westHall(st))westBuilding(st,b,{p,gl,clock,badge})
  else if(badenStation(st))badenHall(st,b,{p,gl,clock,badge,lettering})
  else if(st.code==='DNN'&&st.wing)nurembergFront(st,b,{p,gl,clock,badge,lettering})
  else if(st.code==='DTS')stuttgart(st,b,gl,p,board,badge)
  else if(['DFF','DMH','DLL'].includes(st.code))terminus(st,b,gl,p,board)
  else if(northernHall(st))northernStation(st,b,{p,gl,clock,badge,lettering})
  else if(germanSheds.has(st.code))through(st,b,gl,p)
  else local(st,b,p)
  return true
}
