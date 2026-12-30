import {type Batch,labelTexture,placard} from './kit.ts'
import {person,type Props} from './props.ts'
import {Rng} from '../core/math.ts'
import {islands} from '../core/fixtures.ts'
import type {Station} from '../core/network.ts'

const blue=0x193b64,slate=0x384e59,metal=0x8b9da0,pale=0xd7dedc,light=0xffefc7,amber=0xf8ad16
export type Hall=ReturnType<typeof hall>
export function hall(st:Station,b:Batch,g:Batch,p:Props){
  const rows=st.groups.filter(t=>!t.below).sort((a,c)=>a.annex-c.annex)
  const banks=rows.map(t=>t.annex),platforms=rows.flatMap(t=>islands(t).map(z=>t.annex+z))
  const far=banks.at(-1)!,front=far+20
  return {b,g,p,banks,platforms,far,front,deck:st.y+8.76,rail:st.y,y:st.ground,r:new Rng(st.code+'/hall')}
}

// A transparent type layer keeps the station's glazing visible between
// the letters. Both approaches have their own outward-facing lettering.
export function lettering(h:Hall,text:string,x:number,y:number,z:number,w:number,d:number,side:number,logo=false){
  const tex=labelTexture(1024,110,ctx=>{
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle='#fdfdf9'
    ctx.shadowColor='#122737';ctx.shadowBlur=5;ctx.shadowOffsetY=4
    ctx.font=logo?'bold 83px Arial':'bold 90px Arial'
    ctx.fillText(text,logo?584:512,58,logo?856:1008)
    if(!logo)return
    ctx.shadowBlur=0;ctx.shadowOffsetY=0
    ctx.beginPath();ctx.strokeStyle='#ffd43d';ctx.lineWidth=12
    ctx.lineCap='square';ctx.lineJoin='round'
    ctx.moveTo(39,25);ctx.lineTo(9,55);ctx.lineTo(39,85)
    ctx.moveTo(118,25);ctx.lineTo(148,55);ctx.lineTo(118,85)
    ctx.moveTo(12,55);ctx.lineTo(47,55);ctx.lineTo(76,26);ctx.lineTo(112,26)
    ctx.moveTo(145,55);ctx.lineTo(110,55);ctx.lineTo(81,84);ctx.lineTo(45,84)
    ctx.stroke()
  })
  const sign=placard(h.p.root,tex,x,y,z,w,d,side===1?0:Math.PI)
  sign.renderOrder=3
}

export function passengers(h:Hall,n:number,x1:number,x2:number,z1:number,z2:number){
  const {r,p,deck}=h
  for(let j=0;j<n;j++){
    const id=r.int(0,7)
    p.animate('person'+id,()=>person(id),z1,z2,-r.range(x1,x2),deck+.035,Math.PI/2,
      (j%2?1:-1)*r.range(.89,1.37),r.range(0,z2-z1),.028,true)
  }
}

// The same narrow lift footprint fits between a departure display and
// the bench in all twelve independent passenger islands.
function lift(h:Hall,z:number){
  const {b,g,rail,deck}=h,x=9.95,start=rail+1.054
  const height=deck-start
  b.box(x,start+height/2,z,2.42,height,1.45,slate)
  for(const side of [-1,1]){
    const v=z+side*.749
    b.box(x,start+height/2,v,2.22,height,.055,0x506d7b)
    for(const k of [-1,1]){
      b.box(x+k*1.18,start+height/2,v,.098,height,.111,pale)
      b.panel(x+k*.494,start+1.2,v+side*.038,.948,2.34,0xb9cacb)
      b.panel(x+k*.494,start+1.585,v+side*.047,.647,.726,0x30485d)
    }
    b.box(x,start+2.69,v+side*.05,2.31,.416,.1,blue)
    b.box(x,start+2.69,v+side*.116,.665,.157,.043,light,-.7)
  }
  b.box(x,deck+1.29,z,2.526,2.614,1.637,metal)
  g.box(x,deck+1.443,z,2.58,2.208,1.687,0x71a8bf)
  b.box(x,deck+2.656,z,2.772,.217,1.83,slate)
  b.box(x-1.28,deck+1.18,z,.038,2.351,1.236,slate)
  for(const k of [-1,1])b.box(x-1.31,deck+1.16,z+k*.299,.054,2.255,.57,pale)
  b.box(x-1.31,deck+2.46,z,.054,.125,.55,amber,-.46)
}

// Escalators rise in the narrow longitudinal gap *between* the banks.
// The first treads and waiting landing sit clear of both coping stripes.
function escalator(h:Hall,z:number,left:number){
  const {b,g,rail,deck}=h,low=rail+1.047,run=14.2,begin=-28.1,end=begin+run
  b.box(-30.86,(low+h.y)/2,z,5.57,low-h.y,4.016,0xb8b6a3)
  b.beam([begin,low-.26,z],[end,deck-.26,z],.48,slate,2.373)
  for(let i=0;i<29;i++){
    const x=begin+run*(i+.5)/29,y=low+(deck-low)*(i+1)/29
    b.box(x,y-.138,z,.499,.276,1.793,0x6d7a7e)
    if(i%3===0)b.slab(x-.205,y+.008,z,.051,1.79,amber)
  }
  const span=left-end
  if(span>.02)b.box(end+span/2,deck-.23,z,span+.034,.46,2.45,0xa8b3b6)
  for(const k of [-1,1]){
    const v=z+k*1.054
    b.beam([begin,low+.105,v],[end,deck+.105,v],.336,pale,.258)
    b.beam([begin,low+.988,v],[end,deck+.988,v],.121,slate,.183)
    g.face([begin,low+.16,v],[begin,low+.99,v],[end,deck+.99,v],[end,deck+.16,v],0x8bc7d6)
    if(span>.02){
      b.box(end+span/2,deck+.998,v,span,.121,.183,slate)
      g.box(end+span/2,deck+.5,v,span,.96,.057,0x8bc7d6)
    }
  }
  for(const x of [-23.2,-16.7]){
    const depth=(deck-low)*(x-begin)/run+low-h.y-.31
    b.box(x,h.y+depth*.5,z,.455,depth,.781,metal)
  }
}

export function traverse(h:Hall,left:number,right:number,lo:number,hi:number){
  const {b,deck,platforms,banks}=h,w=right-left,d=hi-lo,x=(right+left)/2,z=(lo+hi)/2
  b.box(x,deck-.446,z,w,.779,d,0x75848a)
  b.box(x,deck-.062,z,w+.28,.132,d+.06,0xb8b7a8)
  for(const u of [left,right]){
    b.box(u,deck-.44,z,.26,.86,d,pale)
    b.box(u,deck-.817,z,.324,.11,d,slate)
    b.box(u,deck-.907,z,.211,.082,d,light,-.47)
  }
  for(const row of platforms){
    b.box(x,deck-.996,row,w,.392,.686,slate)
    b.box(x,deck-1.22,row,w-.15,.096,.236,light,-.62)
    lift(h,row)
  }
  for(let i=1;i<banks.length;i++)escalator(h,(banks[i]+banks[i-1])/2,left)
}

