import {type Pt,shade} from './kit.ts'
import {TAU} from '../core/math.ts'
import {clock} from './architecture.ts'
import {type Hall,lettering,passengers,traverse} from './stationTransfer.ts'

const white=0xe9edeb,silver=0xc9d5d7,slate=0x364e5d,stone=0xbdb6a6,blue=0x1b4978,light=0xfff1c8
const east=-13.89,west=21.36,mid=(east+west)/2
// Benthem Crouwel's steel roof rises above both ends and again over the
// trains. Straight glazed strips separate the standing seams. The long
// lens at the centre is a second, curved layer above the open roof.
function roof(h:Hall){
  const {b,g,deck,front}=h
  const low=-39.36,high=front+1.36,n=44,m=14
  const point=(j:number,i:number):Pt=>{
    const f=j/m,t=i/n,u=f*2-1
    const z=low+(high-low)*t
    const wave=2.154*Math.cos(TAU*(2.54*t-.264+.118*u))-.44*Math.sin(t*TAU*2)
    return [mid+22.91*u,deck+8.3+wave+1.46*(1-u*u),z]
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=point(j,i),c=point(j+1,i),d=point(j+1,i+1),e=point(j,i+1)
    const skylight=(j===2||j===11)&&i>1&&i<n-2
    const eye=(i>=16&&i<28&&j>=6&&j<=7)
    const small=j%3===1&&(i+j)%5===1
    if(!eye)(skylight||small?g:b).face(e,d,c,a,skylight||small?0x7eb2c0:shade(0xdadfdf,.952+(j%3)*.036))
    if(j===0||j===m-1){
      const [r,s]=j===0?[a,e]:[c,d]
      b.beam(r,s,.84,white,.58)
      b.beam([r[0],r[1]-.477,r[2]],[s[0],s[1]-.477,s[2]],.143,light,.341,-.632)
    }
    if(j>0&&!(eye&&j===7)){
      const main=j%3===1
      b.beam(a,e,main?.292:.095,main?white:0xadb9bf,main?.204:.084)
    }
    if(i===0)b.beam(a,c,.619,white)
    if(i===n-1)b.beam(e,d,.629,white)
  }
  // High centre strip with a slender rib binding each pair of panes.
  const lens=(j:number,i:number):Pt=>{
    const a=point(j,16+i)
    if(j===7)a[1]+=1.836*Math.sin(Math.PI*i/12)
    return a
  }
  for(let i=0;i<12;i++)for(const j of [6,7]){
    const a=lens(j,i),c=lens(j+1,i),d=lens(j+1,i+1),e=lens(j,i+1)
    g.face(e,d,c,a,0x80bbc8)
    b.beam(a,c,.112,silver)
    b.beam(a,e,.173,white)
  }
  for(const side of [-1,1]){
    const x=side<0?east:west,j=(x-mid)/22.91*m/2+m/2
    for(let i=0;i<n;i++){
      const a=point(j,i),e=point(j,i+1)
      const lo=Math.max(a[2],-36.79),hi=Math.min(e[2],front-.39)
      if(hi<=lo)continue
      const gate=side<0&&h.banks.slice(1).some((z,k)=>Math.abs((z+h.banks[k])/2-(lo+hi)/2)<2.69)
      const base=deck+(gate?2.87:.09)
      g.face([x,base,lo],[x,base,hi],[x,e[1]-.12,hi],[x,a[1]-.12,lo],0x9bc2cf)
      b.beam(a,e,.451,white,.262)
      b.beam([x,a[1]-.312,a[2]],[x,e[1]-.312,e[2]],.165,light,.217,-.684)
      if(!gate)b.box(x,(deck+a[1])/2,lo,.132,a[1]-deck,.132,silver)
      if(i%4===2){
        const z=(lo+hi)/2,foot:Pt=[x-side*1.359,deck+.03,z]
        const top:Pt=[x-side*.205,a[1]-.1,lo]
        if(!gate)b.beam(foot,top,.393,white)
        b.beam([x-side*1.89,a[1]-.45,lo],[x+side*3.29,a[1]-.27,lo],.328,silver)
      }
    }
    for(const rise of [3.17,4.52])b.box(x,deck+rise,(front-37.18)/2,.124,.105,front+36.4,white)
    b.box(x-side*.078,deck+3.076,(front-37.18)/2,.134,.113,front+36.4,light,-.469)
  }
  for(const k of [0,n]){
    const v=k?front-.78:-36.61
    for(let j=1;j<=12;j++){
      const a=point(j,k),c=point(j+1,k)
      const x=Math.max(east,a[0]),end=Math.min(west,c[0])
      if(end<=x)continue
      const height=a[1]-deck
      g.face([x,deck,v],[end,deck,v],[end,c[1],v],[x,a[1],v],0x89b1c2)
      b.box(x,deck+height/2,v,.156,height,.237,white)
    }
  }
}

function platformCanopies(h:Hall){
  const {b,g,rail,platforms,banks,deck}=h
  // Fanned glazing and a radiused end close each gutter above the island.
  for(const z of platforms)for(const side of [-1,1]){
    const end=side*43.77,start=side<0?east:west+3.98
    const y=rail+6.347,center=(start+end)/2,length=Math.abs(end-start)
    for(const x of side<0?[-39.67,-17.14]:[38.65,25.83]){
      const depth=y-rail-1.054
      b.box(x,y-depth/2,z,.228,depth,.248,slate)
      for(const k of [-1,1])b.beam([x,y-1.23,z],[x,y+.279,z+k*1.934],.154,0x95a7a9)
    }
    b.box(center,y-.163,z,length,.368,.348,slate)
    b.box(center,y-.396,z,length-.45,.132,.29,light,-.74)
    for(const k of [-1,1]){
      const corner=(x:number,w:number):Pt=>[x,y+w*.163,z+k*w]
      const edge=[corner(start,2.565),corner(end-side*1.319,2.565),corner(end-side*.41,2.247),corner(end,1.451)]
      for(let i=1;i<edge.length;i++){
        const a=edge[i-1],c=edge[i]
        g.face([a[0],y,z],[c[0],y,z],c,a,0x73b6ce)
        b.beam(a,c,.214,0xcce2e6,.174)
      }
      b.beam([end,y,z],edge[3],.226,0x88a9b4)
      const n=Math.ceil(length/4.085)
      for(let j=0;j<n;j++){
        const u=start+(end-start)*j/n
        b.beam([u,y-.049,z],corner(u,2.56),.116,white)
      }
    }
  }
  // Thin, glazed escalator hoods slope up between the low platform wings.
  for(let i=1;i<banks.length;i++){
    const z=(banks[i]+banks[i-1])/2,x=-28.1,lo=rail+4.06,hi=deck+3.006
    for(const k of [-1,1]){
      const v=z+k*.958
      const a:Pt=[x,lo,v],c:Pt=[east,hi,v]
      b.beam(a,c,.152,white)
      b.beam([x,lo-.123,v],[east,hi-.123,v],.102,light,.144,-.72)
      g.face([x,lo-.102,z],[east,hi-.102,z],c,a,0x8bbbd6)
      for(const t of [0,.41,.79]){
        const u=x+(east-x)*t,y=lo+(hi-lo)*t
        b.box(u,y-1.389,v,.105,2.826,.118,silver)
        b.beam([u,y-.117,z],[u,y,v],.128,silver)
      }
    }
  }
}

function facade(h:Hall,side:number){
  const {b,g,p,y,front,deck}=h,inside=side>0
  const z=inside?front+.52:-37.88,depth=inside?2.08:17.2
  const x=mid,width=inside?45.9:58.45
  const tall=deck-y,base=z-side*depth/2
  b.box(x,y+.106,base,width+.92,.247,depth+.28,stone)
  b.box(x,deck-.424,base,width,.749,depth,0x7b929a)
  // Recessed commercial fronts under the upper-level public concourse.
  const bays=inside?12:16
  for(let i=0;i<bays;i++){
    const step=width/bays,u=x+(i+.5-bays/2)*step
    b.box(u,y+tall*.485,base,step-.043,tall*.949,depth-.19,i%3?0x355a6d:0x44697b,.094)
    b.box(u-step/2,y+tall*.49,z,.156,tall,.198,silver)
    for(let j=0;j<3;j++){
      const pane=side*(.017+j*.033)
      b.panel(u,y+2.24+j*3.523,z+pane,step-.248,3.083,j?0x4c7d8a:0x356579,(i+j)%3?.321:.692)
    }
    b.box(u,y+4.201,z,step,.26,.461,i%7?white:0xf2ba27)
  }
  b.box(x,y+4.375,z+side*.419,width+.928,.299,inside?1.44:2.103,white)
  b.box(x,y+4.159,z+side*.941,width-.31,.115,.178,light,-.679)
  for(const k of [-1,1]){
    for(let j=0;j<(inside?3:5);j++){
      const u=x+k*(11.871+j*3.608)
      b.box(u,y+3.516,z+side*.386,3.382,.708,.711,[0x177b89,blue,0xd28932][j%3])
      b.panel(u,y+3.524,z+side*.759,1.906,.215,light,-.763)
      b.panel(u,y+1.503,z+side*.165,2.924,.382,0x96c0ca,.367)
    }
  }
  for(const k of [-1,1])b.box(x+k*width*.487,y+tall/2,base,.691,tall,depth,silver)
  // Frame the street side as well as the view looking across the tracks.
  const f=z+side*.432
  b.box(x,deck+2.266,f,34.79,4.19,.499,slate)
  b.box(x,deck+4.441,f-side*.819,35.18,.154,2.338,silver)
  lettering(h,'Utrecht Centraal',x-2.14*side,deck+2.34,f+side*.288,26.7,2.68,side,true)
  b.at(x+14.84*side,deck+2.308,f+side*.319,side>0?0:Math.PI,()=>clock(b,0,0,0,1.767,p))
  b.box(x,deck-.07,f,width+.41,.361,.469,white)
  b.box(x,deck-.317,f+side*.21,width-.14,.083,.24,light,-.763)
  for(let i=0;i<6;i++){
    const u=x+(i-2.5)*3.273
    b.box(u,y+1.94,z+side*.154,3.17,3.79,.263,0x264961)
    for(const k of [-1,1]){
      b.box(u+k*.746,y+1.93,z+side*.325,1.398,3.323,.101,0x71a5b2,.416)
      b.panel(u+k*.746,y+1.598,z+side*.392,1.391,.199,0xf9c22b,-.317)
    }
    b.box(u,y+3.861,z+side*.325,2.846,.094,.119,light,-.85)
  }
  for(const k of [-1,1]){
    const u=x+20.066*k
    b.box(u,deck+1.425,f,.228,2.879,.231,white)
    b.box(u,deck+2.875,f,5.376,.155,.185,silver)
    g.box(u,deck+1.386,f,5.375,2.796,.096,0x73a7bb)
  }
  if(!inside){
    const v=z+depth+.089
    for(let i=-7;i<=7;i++){
      b.box(x+i*3.67,deck*.475,v,.177,deck*.939,.192,white)
      b.box(x+i*3.67,deck*.686,v,3.12,2.91,.088,0x5b8089,.418)
    }
    b.box(x,deck*.48,v,53.9,.318,.322,white)
    b.box(x,deck+.43,v,55.4,.897,.194,silver)
    for(const k of [-1,1]){
      const end=x+k*width*.5
      b.at(end,y,base,-k*Math.PI/2,()=>{
        for(let j=-2;j<=2;j++){
          const u=j*3.337
          b.box(u,tall*.474,0,3.191,tall*.916,.122,0x406678,.113)
          b.box(u-1.658,tall*.477,0,.177,tall*.935,.241,silver)
          for(const d of [2.49,6.128,9.931])b.panel(u,d,.073,2.943,3.18,0x5b889b,j%3?.339:.541)
        }
        for(const d of [4.374,8.025])b.box(0,d,.035,depth+.073,.266,.258,white)
      })
    }
  }
}

function interior(h:Hall){
  const {b,g,deck,front,platforms,far}=h,z0=-36.86,len=front-z0,center=(front+z0)/2
  // Outside the western curtain wall a separate, publicly accessible
  // passage links the two plazas even when the fare gates are shut.
  b.box(west+2.03,deck-.389,center,4.076,.756,len,0x91a5aa)
  b.box(west+4,deck-.047,center,.364,.283,len,white)
  g.box(west+3.913,deck+.684,center,.075,1.366,len,0xa9c7cf)
  b.box(west+3.913,deck+1.358,center,.119,.11,len,slate)
  for(let z=z0+.35;z<front;z+=3.695)b.box(west+3.913,deck+.624,z,.093,1.505,.118,silver)
  for(let i=0;i<platforms.length;i++){
    const z=platforms[i]
    for(const k of [-1,1])b.box(mid+5.31*k,deck-.879,z,1,.131,.113,light,-.89)
    if(i%2===0){
      const c=mid-8.46
      b.box(c,deck+1.607,z,5.53,3.217,4.727,0x326479,.245)
      b.box(c,deck+3.304,z,5.96,.236,4.915,i%4?0xf3a021:0x317d83)
      b.box(c,deck+.582,z,5.88,1.138,4.869,slate)
      b.box(c,deck+2.865,z,5.78,.157,4.86,light,-.65)
    }
    b.box(13.419,deck+3.425,z,4.254,.886,.147,blue)
    b.box(13.419,deck+3.581,z,3.286,.093,.181,light,-.74)
    for(const s of [-1,1])b.box(13.419+1.94*s,deck+1.742,z,.076,3.49,.085,slate)
  }
  for(const u of [1.18,6.18])b.slab(u,deck+.014,center,.337,len-.6,0xdcdcbb)
  for(const z of [-18.91,far+17.8])for(let j=0;j<8;j++){
    const x=1+j*1.42
    b.box(x,deck+.632,z,.322,1.249,1.389,0x7e959c)
    b.box(x,deck+1.278,z,.341,.134,1.127,blue)
    b.slab(x,deck+1.353,z+.363,.22,.218,0x82ed95,-.69)
  }
  passengers(h,36,1.41,8.261,-18.05,far+16.96)
  passengers(h,17,22.084,23.982,z0+1,front-1)
}

export function utrechtHall(h:Hall){
  traverse(h,east,west,-36.86,h.front-.39)
  platformCanopies(h)
  roof(h)
  interior(h)
  facade(h,-1)
  facade(h,1)
}

