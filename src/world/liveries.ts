import { stock, type Model } from '../data/services.ts'
import { type Batch, type Pt } from './kit.ts'
import type { Entrances } from './boarding.ts'
import { dbPlate, headlights, wipers } from './stockDetails.ts'

const white=0xf7f5ee,red=0xce202d,steel=0x808991,ink=0x28374a
export const express=(m:Model)=>m==='ICE'||m==='ICE3'||m==='ICE4'
export const suburban=(m:Model)=>m==='DBS'||m==='SBBA'||m==='SBHH'||m==='SBRR'||m==='SBMD'||m==='SBBR'||m==='AVG'||m==='BZB'||m==='CITYLINK'||m==='VARIO'||m==='RS1'
export const regional=(m:Model)=>suburban(m)||['DBET','DB','RRX','ODEG','NEB','MEX','BRB','HLB','OEBB'].includes(m)
export const hauled=(m:Model)=>['DBIC','IC2','DBRE','ME','RJ','DSB','PKP','CDR','FLX','MAV','HZ','SYLT'].includes(m)
export const european=(m:Model)=>express(m)||regional(m)||hauled(m)||m==='SBB'||m==='WEST'||m==='HSB'
export const singleEnd=(m:Model,head:boolean)=>head&&(m==='RRX'||m==='ODEG')
export const conventional=(m:Model)=>['PKP','CDR','FLX','HZ','MAV','HSB'].includes(m)
export const enginePaint:Partial<Record<Model,number>>={
  IC2:white,DBIC:red,DBRE:red,RJ:0xa8182a,MAV:0x174886,CDR:0x163c6c,PKP:0x1b4d88,
  HZ:0x29568b,ME:0x194a91,SYLT:0xb61a2b,FLX:0x76c228,DSB:0xbb1b2d
}
export const entrances:Partial<Record<Model,number>>={
  DBET:0xe4e9e9,DBRE:0xf0eee6,DB:0xdce0e0,DBS:0xd4d8d7,SBBA:0x464344,SBHH:white,SBMD:0x227c6a,
  BZB:0xaccde6,AVG:0x303c44,CITYLINK:0x24467b,VARIO:0x394c70,RS1:0x224879,IC2:0xf4f5ec,DBIC:white,SBRR:0x7ca23a,RRX:0xea7528,ODEG:0x174938,ME:0xd2d8dd,
  MEX:0x414954,HLB:red,SBB:red,SBBR:red,BRB:0x2395cf,NEB:0x4d8cae,FLX:0xf3a321,CDR:0x1a72ba,
  WEST:0x63a939,PKP:0xd65d36,RJ:0x9c1b2f,OEBB:0xce2d34,HZ:0x356ba7,DSB:red,MAV:0x7292ae,HSB:0x812427
}
export function cabPaint(m:Model){
  if(m==='SBBA')return 0xae2430
  if(m==='DBRE'||m==='DB'||m==='DBET'||m==='DBS'||m==='SBHH')return 0xd92032
  if(m==='ODEG')return 0xf8c935
  if(m==='SBB'||m==='SBBR'||m==='OEBB')return red
  return regional(m)?stock[m].band:stock[m].body
}

// Thin inlaid body bands, adjusted to the two saloon heights. The nose,
// doors and gangway are separate meshes in the same carriage instance.
export function sides(b:Batch,m:Model,x:number,z:number,span:number,deck:boolean,head:boolean){
  const d=stock[m],s=Math.sign(z),end=x+span/2
  const stripe=(y:number,h:number,c:number,k=0)=>b.panel(x,y,z+s*k,span,h,c)
  if(m==='HSB'){
    stripe(2.52,1.52,0xf3d7a9)
    stripe(1.714,.072,0xd8ab76,.008)
    return
  }
  if(deck){
    const c=m==='DBRE'?0x293640:m==='RRX'?0x383a40:ink
    for(const h of [1.793,3.18])stripe(h,h>2?.985:.843,c)
    stripe(2.429,.448,m==='IC2'?white:m==='RRX'?0x585a5b:m==='ME'?0xf9d633:d.body,.006)
    stripe(1.193,.19,m==='DBRE'?white:d.band,.008)
    stripe(3.757,.113,m==='DBRE'?0xe6e3d9:m==='ODEG'?0x127658:d.band,.008)
    if(m==='IC2')stripe(2.429,.195,d.band,.012)
    if(m==='RRX'){
      for(let i=0;i<41;i++){
        const a=x-span*.49+i*span*.0245
        b.panel(a,2.428,z+s*.016,.073,.259,i%3?0xf88430:0xf0f1eb)
      }
    }
    if(m==='ODEG'||m==='ME'||m==='WEST')stripe(1.144,.279,m==='WEST'?0x63953d:d.band,.014)
    return
  }

  const berlin=m==='SBBA',city=berlin||m==='DBS'||m==='SBHH'||m==='DBET'||m==='DB'
  if(berlin){
    stripe(1.442,.872,0xa3292d)
    stripe(1.91,.056,0xf3db93)
    stripe(3.157,.193,0xa02630)
    if(head)b.panel(end-.217,2.417,z+s*.013,.427,1.532,0x841f29)
    return
  }
  const window=m==='PKP'?0x234975:m==='CDR'?0x1e5183:m==='RJ'?0x2e242a:m==='MAV'?0x9fc4e0:
    m==='HZ'?d.band:city?0x2e353b:m==='FLX'?0x245e43:0x243342
  stripe(2.477,1.257,window)
  if(m==='BZB'){
    stripe(1.357,.654,d.band)
    stripe(1.726,.108,0x61c7e0)
    stripe(3.17,.162,d.band)
    for(let i=0;i<5;i++){
      const x=end-1.65-i*1.29,h=i%2?.32:.44
      b.beam([x-.67,1.09,z+s*.022],[x,1.09+h,z+s*.022],.075,white,.029)
      b.beam([x,1.09+h,z+s*.022],[x+.67,1.09,z+s*.022],.075,white,.029)
    }
    return
  }
  if(m==='CITYLINK'||m==='VARIO'||m==='RS1'){
    stripe(1.231,.487,d.band)
    stripe(3.172,.15,d.band)
    if(m==='CITYLINK'){
      stripe(1.624,.115,0xc5283f)
      if(head)b.beam([end-2.192,1.626,z+s*.021],[end-.114,2.076,z+s*.021],.117,0xc5283f,.023)
    }
    return
  }
  if(express(m)||m==='DBIC'){
    stripe(1.479,.191,d.band)
    stripe(3.146,.077,0x465360)
    if(head&&m==='ICE4')stripe(3.202,.061,0x8b9398)
  }else if(city){
    stripe(1.129,.182,0xebebed)
    stripe(1.014,.083,0x9aa5ad)
    if(m==='SBHH')stripe(3.141,.072,0xf0eee1)
  }else if(m==='RJ'){
    stripe(1.404,.521,0x642633)
    stripe(1.727,.107,0xe42139)
    stripe(3.125,.082,0xfb3344)
  }else if(m==='SBB'||m==='SBBR'||m==='OEBB'){
    stripe(1.175,.347,0x333c4a)
    stripe(3.191,.17,red)
    if(head)b.panel(end-.724,2.14,z+s*.017,1.437,2.127,red)
  }else{
    stripe(1.31,.497,m==='MAV'?0x163971:d.band)
    stripe(3.172,.126,m==='PKP'?0xe77039:m==='DSB'?red:d.band)
    if(m==='PKP'||m==='HZ'||m==='CDR')stripe(1.628,.109,m==='PKP'?0xf58439:m==='CDR'?0x87cbe3:0xe63b39)
    if(m==='FLX'||m==='RRX'||m==='ODEG'||m==='BRB'||m==='NEB'||m==='MEX'){
      for(const u of [-1,1]){
        const a=x+u*(span*.5-.535)
        b.beam([a-u*.833,1.133,z+s*.021],[a,3.189,z+s*.021],.289,m==='FLX'?0x558225:d.band,.025)
      }
    }
  }
}

// Cross-sections of the ICE family. Width, windscreen rake and the step
// from windscreen to cab roof differ between the 3neo and the squarer 412.
export function iceCab(b:Batch,m:Model,cut:number,top:number,tail:boolean,gates:Entrances){
  const smooth=m!=='ICE4',d=stock[m],shell=d.body
  const shape:[number,number,number,number][]=[
    [.536,7.864,.836,0x39434a],[.776,8.287,1.124,shell],[1.083,8.497,1.28,shell],
    [1.407,8.485,1.362,shell],[1.604,8.383,1.424,shell],[1.835,8.232,1.49,shell],
    [2.169,smooth?7.618:7.946,1.486,shell],[2.385,smooth?7.101:7.655,1.447,0x172632],
    [3.154,smooth?5.78:6.562,1.382,0x17354c],[3.411,smooth?5.334:6.239,1.277,shell],
    [3.671,smooth?4.878:5.816,1.145,shell],[top,smooth?4.588:5.201,.811,steel]
  ]
  function point(j:number,i:number):Pt{
    const [y,x,w]=shape[j],v=Math.abs(i)
    return [x+(cut-x)*[0,.018,.072,.18,.386,1][v],y,Math.sign(i)*w*[0,.354,.643,.82,.955,1][v]]
  }
  for(let j=0;j<shape.length-1;j++)for(let k=-5;k<5;k++){
    const window=(j===7||j===8)&&Math.max(Math.abs(k),Math.abs(k+1))<=4
    const col=window?shape[j][3]:j>=7&&j<=8?0x273640:j===3&&(k===-5||k===4)?d.band:shape[j][3]
    const start=b.v.length/3
    b.face(point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1),col)
    if(window)gates.slides.push([start,b.v.length/3,3])
  }
  for(let i=-5;i<5;i++)b.face([cut,top,0],point(11,i+1),point(11,i),null,steel)
  b.box(8.494,1.113,0,.053,.21,.642,0x879097)
  b.box(8.508,1.113,0,.061,.185,.615,shell)
  b.box(8.45,.928,0,.088,.042,.467,0x4f5964)
  dbPlate(b,8.327,1.719,.416,.654)
  headlights(b,m,point,tail)
  wipers(b,point,7,2.76)
  for(const side of [-1,1]){
    const start=b.v.length/3
    b.face([cut,2.334,side*1.516],[cut,3.156,side*1.494],point(8,side*4),point(7,side*4),0x1b3043)
    gates.slides.push([start,b.v.length/3,3])
    b.beam([cut,3.157,side*1.506],point(8,side*4),.062,0x252f3a)
  }
  const roof=shape[9][1]
  gates.roof=roof
  b.box(roof,3.48,0,.213,.159,.428,0x313940)
  if(!tail)b.box(roof+.114,3.491,0,.036,.073,.301,0xfffae1,-1.75)
}
