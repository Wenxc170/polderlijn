import type {Station} from '../core/network.ts'
import {platformWidth,platformLength,deckRadius,publicPassage,wellAt} from '../core/fixtures.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import {Batch,placard,labelTexture,type Pt} from './kit.ts'
import {person,type Props} from './props.ts'
import {passage} from './passage.ts'
import {interior,shopping} from './galleries.ts'
import {houtenDeck} from './houten.ts'
import {campusRoof,campusPassage} from './delft.ts'
import {sign} from './hubDetails.ts'
import {platformAccess} from './muiderpoort.ts'

// The shared deck meets the track tiles on the same plane 50 m from
// the datum. Keep the centre open all the way across multiple banks.
const stone=0xb6b2a3,soffit=0xd9d6ca,beam=0x526673,pale=0xe8e6d9,light=0xfff4ce
const sides=[-1,1]
function cityArches(st:Station,b:Batch,p:Props|undefined,r:number){
  const market=st.code==='DBHKM',cream=market?0xe6ac79:0xceb896,brick=market?0xb65838:0x925137
  const y=st.ground+.24,h=st.y-y-1.145
  for(const k of sides)for(const s of sides){
    const z=s*(r-.307)
    // Keep the middle two spans open all the way through the concourse.
    b.box(31.044*k,y+h*.5,z,36.814,h,.672,brick)
    for(let j=0;j<4;j++){
      const x=k*(17.368+9.146*j),v=z+s*.428
      b.box(x,y+1.387,v,7.47,2.799,.211,0x283c46,.341)
      if(p)for(let i=-2;i<=2;i++){
        b.box(x+i*1.451,y+1.453,v+s*.132,1.257,2.619,.118,0x364958,.291+(j+i+4)%3*.331)
        b.box(x+i*1.451,y+2.236,v+s*.209,1.356,.119,.073,0xbfbfa8)
      }
      for(let i=0;i<12;i++){
        const tip=(j:number):Pt=>[x+3.728*Math.cos(Math.PI*j/12),y+2.719+2.343*Math.sin(Math.PI*j/12),v]
        const a=tip(i),c=tip(i+1)
        b.face(a,c,[x,y+2.669,v],null,0x314c59,.394)
        b.beam(a,c,.446,i===5||i===6?0xe2c493:cream,.299)
        if(p&&i%2===0)b.beam(a,[x,y+2.719,v],.083,beam)
      }
      b.box(x,y+2.732,v,7.472,.195,.487,beam)
      if(!market||j===0)continue
      for(let a=-3;a<=3;a++){
        const u=x+a*.967
        b.beam([u,y+3.136,v],[u,y+2.562,v+s*2.325],.958,a%2===0?0x9e432e:pale,.164)
      }
      if(p)for(const a of sides){
        const u=x+1.865*a,q=v+s*1.962
        b.cylinder(u,y+.541,q,.062,1.036,beam)
        b.cylinder(u,y+1.117,q,.759,.136,cream,.754,9)
        p.person(u+1.184,y,q,Math.PI)
      }
    }
  }
}

// The two pre-war Ringbahn crossings have short glazed steel halls.
// Schöneberg has a curved screen over its lattice bridge. Westkreuz
// uses a low pitched span with a continuous clerestory along the ridge.
function ringShed(st:Station,b:Batch,r:number,gl?:Batch,p?:Props){
  const west=st.code==='DBWKR',y=st.y,w=r+.266,H=y+(west?8.637:8.237)
  const edge=west?41.82:35.76,accent=west?0x884c3a:0x47726b,paint=west?0xc2bbb0:0x9cafa6
  const wall=gl||b,n=west?12:10,span=2*edge/n
  const at=(x:number,u:number):Pt=>[x,H+(west?1-Math.abs(u):1-u*u)*(west?2.713:3.107),u*w]
  for(const k of sides){
    const z=k*w
    b.box(0,y+.57,z,2*edge,1.789,.461,accent)
    b.box(0,y+1.418,z,2*edge,.269,.674,pale)
    b.box(0,H-.343,z,2*edge,.749,.482,accent)
    wall.panel(0,(y+H)/2+.426,z,2*edge,H-y-1.959,0x79a9b4)
    for(let i=0;i<3;i++)b.box(0,y+2.918+1.614*i,z,2*edge,.132,.219,paint)
    for(let i=0;i<n;i++){
      const x=i*span-edge
      if(!west){
        b.beam([x,y-.512,z],[x+span,y+1.254,z],.289,accent)
        b.beam([x,y+1.254,z],[x+span,y-.512,z],.289,paint)
      }
      if(p)for(let j=1;j<4;j++)b.box(x+span*.25*j,(y+H)/2+.421,z,.084,H-y-1.687,.178,paint)
    }
    if(p)sign(b,p,west?'Westkreuz':'Schöneberg',0,y+4.06,z+k*.29,11.39,1.69,k<0?Math.PI:0,0x174270)
    if(west){
      b.box(0,H+2.823,k*1.934,2*edge,.763,.191,0x6797a1,.335)
      b.box(0,H+3.255,k*.995,2*edge,.295,2.245,paint)
    }
  }
  for(let i=0;i<=n;i++){
    const x=i*span-edge
    for(const k of sides){
      b.box(x,(y+H)/2,k*w,.242,H-y,.324,accent)
      b.beam([x,H-1.912,k*w],[x,H-.157,k*(w-2.176)],.209,accent)
      if(p)b.box(x,H-.554,k*w*.707,.183,.088,2.496,light,-1.284)
    }
    b.box(x,H-.326,0,.249,.324,2*w,accent)
    for(let j=-6;j<6;j++){
      const a=at(x,j/6),d=at(x,(j+1)/6)
      b.beam(a,d,.32,accent)
      if(p)b.beam([x,H-.417,a[2]],d,.115,paint)
      if(!i||i===n)wall.face(a,d,[x,H-.288,d[2]],[x,H-.288,a[2]],0x77a5ad)
      if(i===n)continue
      const roof=(west?(j===0||j===-1):Math.abs(j+.5)<2.1)?wall:b
      roof.face(a,d,at(x+span,(j+1)/6),at(x+span,j/6),roof===b?0x85918e:0x84b1b9)
    }
  }
}
export function raisedDeck(st:Station,b:Batch,gl?:Batch,p?:Props){
  const base=st.ground+.246,under=st.y-1.145,h=under-base,r=deckRadius(st)
  const ring=st.deck===3,short=st.deck===1,rtd=st.code==='RTD',de=st.country==='DE'
  const opening=ring?26:rtd?26:short?9.74:12.5
  const masonry=de?0x945740:st.country==='NL'?0x995c45:0x8b634c
  const detail=!!p&&!!gl
  if(detail)platformAccess(st,b,gl,p,base,r)
  else b.box(0,under+.394,0,100,.788,2*r,0x737978)
  for(const k of sides){
    b.box(0,under+.49,k*(r-.127),100,.81,.324,soffit)
    b.box(0,under+.706,k*(r+.052),100,.233,.094,beam)
    if(ring||!short)continue
    b.box(k*(opening+49)*.5,base+h/2-.113,0,49-opening,h+.226,2*r-.24,stone)
  }
  // Transverse caps carry the outside girders. A Ringbahn crossing
  // reserves the entire span over the railway below, including its roof.
  const posts=ring?[-45,-29,45]:rtd?[-45,-29,-14,27,43]:[-44,-28,-opening,opening,28,44]
  for(const x of posts){
    if(short&&Math.abs(x)>opening)continue
    b.box(x,under-.24,0,1.118,.491,2*r-.43,beam)
    for(const z of (r>12?[.77*r,0,-.77*r]:[r*.682,-r*.682])){
      b.box(x,base+h*.5-.179,z,.81,h+.396,.904,short?masonry:stone)
      if(!detail)continue
      b.box(x,under-.51,z,1.091,.66,1.341,soffit)
      b.box(x,base+.415,z,.956,.879,1.03,beam)
      for(const k of sides)b.beam([x,under-1.362,z],[x+1.429*k,under-.159,z],.396,stone,.55)
    }
  }
  for(const k of st.runningLanes){
    const v=st.railOffset(k)
    b.box(0,st.y-.37,v,100,.113,3.822,0x695f56)
    if(detail)for(const side of sides)b.box(0,under-.174,v+side*1.16,99.93,.367,.255,beam)
  }
  if(!ring){
    b.box(0,base-.186,0,2*opening+.306,.371,st.forecourt||st.annex?39.46:2*r+.87,0xbab5a8)
    for(const k of sides){
      const x=k*(rtd?8.12:7.63)
      b.slab(x,base+.007,0,.29,2*r+.852,rtd?0xe1c287:0xdfd8bd)
      if(!detail)continue
      for(let z=-r+2.76;z<r;z+=5.48){
        b.box(x,under-.294,z,.336,.089,4.869,beam)
        b.box(x,under-.358,z,.174,.054,4.68,light,-1.066)
      }
    }
  }
  if(ring&&detail){
    // Put the concourse on the existing intermediate landing. The lower
    // tracks must remain open all the way to the outside edge of the fan.
    const y=base+4.24,w=r-.272,x=wellAt(st)-.291
    const south=st.code==='DBPAF',east=st.code==='DBOK',green=st.code==='DBSGR'
    const accent=south?0x335b80:east?0x848f8d:green?0x276e57:0x783b32
    b.box(x,y-.263,0,9.832,.471,2*w,beam)
    b.slab(x,y+.018,0,9.764,2*w,green?0xd0c8b1:0xc4c5bc)
    for(const s of sides){
      const z=w*s
      b.box(x,y+.423,z,9.778,.883,.286,accent)
      gl.panel(x,y+2.457,z,9.714,3.359,0x7b9eaf)
      for(let i=-2;i<=2;i++)b.box(x+2.284*i,y+2.749,z,.193,5.534,.218,accent)
      b.box(x,y+5.178,z,9.742,.746,.252,accent)
      b.box(x+4.789*s,y+.447,0,.146,.911,10.449,accent)
      b.box(x+4.789*s,y+1.091,0,.105,.095,10.507,pale)
      for(const q of sides)b.box(x+4.81*s,y+1.011,4.991*q,.099,.638,.111,beam)
      b.box(x+3.88*s,y+4.851,0,.311,.173,2*w,light,-1.237)
      for(let j=0;j<7;j++)b.slab(x+3.171*s,y+.026,(j-3)*2.32,1.91,.067,pale)
      for(let j=0;j<4;j++)p.person(x-3.851+(j%2)*1.026,y+.039,(j+.15)*1.44*s,1.6*s)
    }
    for(let j=-4;j<=4;j++){
      const z=1.96*j
      b.box(x,y+5.418,z,10.082,.452,.277,accent)
      b.box(x,y+5.219,z,6.322,.122,.177,light,-1.44)
    }
    const label=south?'Südkreuz   ·   Fernbahn':east?'Ostkreuz   ·   Regionalbahn':green?'Schöneberg   ·   S1':'Westkreuz   ·   Stadtbahn'
    for(const s of sides)sign(b,p,label,x+.024,y+3.14,s*.16,6.426,.842,s<0?Math.PI:0)
    for(const s of sides)b.box(x+.024+s*2.369,y+4.273,0,.083,2.127,.083,beam)
  }
  if(st.code==='DBBEV'||st.code==='DBHKM')cityArches(st,b,p,r)
  if(ring&&(st.code==='DBWKR'||st.code==='DBSGR'))ringShed(st,b,r,gl,p)
  if(ring&&st.code==='DBPAF'){
    // Südkreuz. V-pairs between the glass curtain and the steel edge
    // beams leave the full width of the Ringbahn platforms unobstructed.
    const y=st.y,R=r+.218,c=0x305678
    for(const k of sides){
      const z=R*k
      b.box(0,y+1.084,z,94,1.633,.379,beam)
      b.box(0,y+9.865,z,94.97,.868,.672,c)
      if(gl)gl.panel(0,y+5.767,z,93.723,7.766,0x6fa1b9)
      else b.box(0,y+5.767,z,93.723,7.766,.167,0x608492)
      for(let j=-4;j<=4;j++){
        const x=10.328*j
        for(const v of sides)b.beam([x,y+1.317,z],[x+5.08*v,y+9.702,z],.329,c,.453)
        if(detail)for(let m=-1;m<=1;m++)b.box(x+3.433*m,y+5.558,z,.146,8.22,.194,soffit)
      }
      b.box(0,y+10.27,.778*z,96.96,.276,R*.69,0x95a3ae)
      b.box(0,y+10.383,1.105*z,97,.447,.303,c)
      for(const v of sides){
        b.box(v*44,y+7.239,z+.258*k,4.6,3.333,.278,c)
        if(detail)for(let i=0;i<3;i++)b.box(v*44,y+6.514+.654*i,z+.44*k,3.55,.207,.128,light,1.34)
      }
      if(detail){
        b.box(0,y+6.215,z+k*.383,21.626,2.411,.319,0x173775)
        const tex=labelTexture(1024,128,g=>{
          g.fillStyle='#fff';g.font='bold 99px Arial';g.textAlign='center';g.fillText('Berlin Südkreuz',512,99,947)
        })
        placard(p.root,tex,0,y+6.215,z+k*.566,21.04,2.251,k>0?0:Math.PI)
      }
    }
    for(let j=-9;j<=9;j++){
      const x=j*5.164
      b.box(x,y+9.701,0,.314,.441,2.16*R,beam)
      b.box(x,y+10.116,0,.172,.379,.913*R,soffit)
      if(gl&&j<9)gl.box(x+2.582,y+10.211,0,5.14,.153,.92*R,0x9cc8d8)
      if(detail)for(const k of sides){
        b.box(x,y+9.456,k*.67*R,.143,.128,.461*R,light,1.37)
        b.box(x,y+10.433,k*.716*R,4.89,.158,.45*R,0x3c5771)
      }
    }
  }
  if(ring&&st.code==='DBOK'){
    const y=st.y,z=r+.114
    for(const k of sides){
      b.box(0,y+.327,k*z,85.411,.724,.45,beam)
      b.box(0,y+1.402,k*z,85.445,1.094,.463,soffit)
      b.box(0,y+8.59,k*z,85.455,.772,.534,soffit)
      if(gl)gl.panel(0,y+5.165,k*z,85.424,6.512,0x7fadbe)
      else b.box(0,y+5.165,k*z,85.424,6.512,.149,0x638595)
      for(let i=-8;i<=8;i++)b.box(i*5.332,y+4.544,k*z,.273,8.97,.394,soffit)
      if(detail){
        b.box(0,y+4.795,k*z,85.463,.248,.275,beam)
        b.box(0,y+6.059,k*(z+.32),12.42,2.42,.255,0x183674)
        const t=labelTexture(768,120,c=>{
          c.fillStyle='#183674';c.fillRect(0,0,768,120)
          c.fillStyle='white';c.font='bold 92px Arial';c.textAlign='center';c.fillText('Ostkreuz',384,94,710)
        })
        placard(p.root,t,0,y+6.029,k*(z+.463),12.26,1.932,k>0?0:Math.PI)
      }
      b.box(0,y+9.016,k*z*.659,86.49,.317,.74*z,0xc6cfcb)
      for(let i=-4;i<=4;i++)b.box(0,y+9.216,k*z*.663+i*.643,86.49,.11,.083,soffit)
    }
    for(let i=-8;i<=8;i++){
      b.box(i*5.332,y+8.644,0,.311,.352,2*z,beam)
      if(gl&&i!==8)gl.box(i*5.332+2.666,y+8.937,0,5.344,.119,z*.625,0x96c2d7)
    }
  }
  if(st.centreIsland)return houtenDeck(st,b,r,p,gl)
  if(st.code==='DTCP'){
    campusRoof(b,st.y,p)
    if(detail)campusPassage(b,p,base,r)
    return
  }
  const hall=publicPassage(st)
  const stores=shopping(st)
  if(detail&&hall){
    if(stores)passage(st,b,p,base,r)
    interior(st,b,p,base,r)
  }
  if(!detail||ring||rtd||st.code==='DDH')return
  // Faceted brick spandrels and acoustic baffles on isolated approaches,
  // small glazed retail fronts facing the concourse on city viaducts.
  for(const k of sides){
    if(short)for(const sign of sides){
      const z=sign*(r-.112)
      b.box(29.34*k,base+h*.5,z,39.198,h,.294,masonry)
      for(let i=0;i<6;i++){
        const x=(13.1+i*6.43)*k
        b.box(x,base+h*.437,z+sign*.137,5.06,h*.875,.117,0x774a3b)
        b.box(x,under-.568,z+sign*.239,5.38,.302,.218,stone)
        for(const j of sides)b.beam([x+j*2.57,under-1.45,z+sign*.211],[x+j*1.553,under-.684,z+sign*.211],.271,stone)
      }
    }
    if(short||hall&&!stores)continue
    for(let i=-1;i<=1;i++){
      const z=i*r*.593,w=.57*r
      b.box(k*16.239,base+h*.5,z,7.12,h,w,0x7c7167)
      b.box(k*12.649,base+1.602,z,.163,2.895,w-.426,0x4d6268)
      for(let j=-1;j<=1;j++)b.box(k*12.543,base+1.638,z+j*(w-.387)/3,.067,2.626,(w-.87)/3,0x426578,(i+j)%2?.484:.849)
      b.box(k*12.461,base+3.202,z,.264,.387,w-.248,i===0?0x204775:0xb4854c)
      b.box(k*12.367,base+2.951,z,.242,.07,w-.547,light,-.719)
    }
  }
  const logo=st.country==='AT'?'ÖBB':de?'S':st.country==='BE'?'B':'NS'
  const tint=st.country==='AT'?'#be1731':de?'#16804b':'#103668'
  const face=labelTexture(128,128,c=>{
    c.fillStyle=tint;c.fillRect(0,0,128,128)
    c.fillStyle='#ffffff';c.font='bold '+(logo.length===3?53:logo.length===2?65:92)+'px Arial';c.textAlign='center';c.fillText(logo,64,logo.length===3?88:94,124)
  })
  const entry=st.annex?1:-1
  placard(p.root,face,8.35,under-.782,entry*(r+.19),1.412,1.412,entry>0?0:Math.PI)
  if(!hall&&!st.annex)for(const k of sides){
    const count=st.rank>1?5:2
    for(let j=0;j<count;j++)p.animate('person'+j,()=>person(j),-r-.61,r+.61,-k*(7.124+j%2*1.22),
      base+.009,Math.PI/2,(j%2?1:-1)*(1+j*.066),j*3.697,.028,true)
  }
}

export function deckCanopy(st:Station,b:Batch,z:number,base:number){
  if(ordinaryStation(st))return
  const width=platformWidth(st,z)-.186,span=Math.min(49.62,platformLength(st)-8.45)
  const paint=st.country==='DE'?0x284768:0x39667a
  for(const k of sides){
    const x=k*span*.32
    b.box(x,base+2.19,z,.203,4.384,.246,paint)
    for(const s of sides)b.beam([x,base+3.394,z],[x,base+4.297,z+width*.401*s],.118,beam)
    const a=z+width*.5*k,top=base+4.561
    b.face([-span/2,top-.154,z],[span/2,top-.154,z],[span/2,top,a],[-span/2,top,a],0xb9c4bf)
    b.box(0,top,a,span,.213,.122,paint)
    b.box(0,top-.236,z+width*.352*k,span-.418,.109,.172,light,-.806)
  }
}
