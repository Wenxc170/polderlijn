import type {Station} from '../core/network.ts'
import {Rng} from '../core/math.ts'
import {labelTexture,type Batch} from './kit.ts'
import {person,type Props} from './props.ts'
import {BoardFaces} from './platforms.ts'

// One sheet for three shop interiors and their transoms. At eye level
// the illuminated shelves sit behind real mullions and a projecting sill.
export function passage(st:Station,b:Batch,p:Props,y:number,r:number){
  const rand=new Rng(st.code+st.bankSuffix+' passage'),rtd=st.code==='RTD'
  const de=st.language==='de',be=st.country==='BE',fr=st.language==='fr'
  const signs=st.code==='XATSG'?['Bäckerei','Lebensmittel','ÖBB Reisezentrum']:de?['Bäckerei','Bücher & Presse','Reisezentrum']:
    st.bilingual?['Café • Koffie','Presse • Kranten','Tickets • Billets']:
    fr?['Boulangerie','Presse','Billets']:['Koffie & brood','Boeken','Service & Tickets']
  const stripe=de?rand.pick([0x8d3830,0x425873,0x637672]):be?0x0a608b:rtd?0xa25931:0x54677a
  const colors=[rand.pick(['#9d3831','#a15028','#815329']),rand.pick(['#1a625b','#395261','#42646a']),de?'#b51f32':be?'#075c95':'#153879']
  const fronts=new BoardFaces()
  const sheet=labelTexture(544,672,g=>{
    const bar=(x:number,v:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,v,w,h)}
    for(let i=0;i<3;i++){
      g.save();g.translate(0,224*i)
      bar(0,0,544,224,colors[i])
      g.textAlign='center';g.font='bold 30px Arial';g.fillStyle='white'
      g.fillText(signs[i],272,32,449)
      bar(0,43,544,181,i===2?'#93acb4':i?'#5e493c':'#765039')
      for(let j=0;j<4;j++){
        const left=j*136
        if(i===2){
          bar(left+4,54,128,73,'#d1d9d6')
          bar(left+19,72,53,32,'#183659')
          for(let l=0;l<4;l++)bar(left+24,77+l*6,rand.int(22,41),2,'#cedcde')
          bar(left+55,127,58,26,'#243543')
          bar(left+9,152,121,44,colors[i])
        }else for(let h=0;h<3;h++){
          const v=103+34*h
          for(let k=0;k<10;k++){
            const height=i?rand.int(15,30):rand.int(4,14)
            bar(left+6+12*k,v-height,10,height,rand.pick(i?
              ['#e8d184','#ece1c5','#4c858b','#b84936','#fdf5d9']:['#efc38c','#e7a954','#c88437']))
          }
          bar(left+3,v,130,4,'#ead4ad')
          bar(left+3,v+4,130,3,'#332c32')
        }
        bar(left,53,136,6,i===2?'#eaf7f7':'#ffe9ae')
        bar(left,43,5,181,'#39404a')
        bar(left+115,43,10,181,'rgba(245,252,255,.18)')
      }
      bar(0,177,544,43,i===2?'#d7d8d3':'#a07b59')
      bar(0,175,544,5,'#ead5a9')
      bar(0,197,544,27,'#353c42')
      g.restore()
    }
  })
  const order=rand.int(0,2),span=rtd?19.704:Math.min(r+.23,19.7)
  for(let j=-1;j<=1;j++){
    const z=j*(rtd?11.54:.593*r),width=rtd?j?5.92:10.17:r*.57
    const i=(j+order+3)%3
    fronts.plane(0,y+(rtd?1.779:1.653),z,width-.54,rtd?3.191:2.499,.007,(224*i+46)/672,.986,170/672,rtd?-13.067:-12.484)
    fronts.plane(0,y+(rtd?3.696:3.204),z,Math.min(width-.66,rtd?7.8:6.52),rtd?.53:.37,.006,(224*i+2)/672,.988,38/672,rtd?-12.97:-12.31)
    for(const k of [-1,1]){
      const x=k*(rtd?13.03:12.46)
      for(let a=-1;a<=1;a++)b.box(x,y+(rtd?1.706:1.59),z+a*(width-.427)*.25,.078,rtd?3.171:2.742,.065,0x414b51)
      b.box(x-k*.08,y+.278,z,.254,.344,width-.469,stripe)
      const id=rand.int(0,7)
      p.place('local'+id,()=>person(id),x-k*1.197,y+.027,z+rand.range(-1.32,1.32),k*Math.PI/2,rand.range(.917,1.018))
    }
  }
  fronts.finish(p,sheet)
  const trim=de?0xafa397:be?0xa3a8a7:0xc2bbad
  // Shallow grouting and glazed borders, kept inside the existing slab.
  for(const k of [-1,1]){
    b.slab(k*10.724,y+.011,0,2.975,2*span,trim)
    b.slab(k*9.21,y+.013,0,.093,2*span,stripe)
    for(let j=0;j<6;j++)b.slab(k*(1.09+j*1.888),y+.015,0,.022,2*span,0x908f88)
    for(let j=-Math.floor(span/1.545);j<=Math.floor(span/1.545);j++)
      b.slab(k*8.931,y+.018,j*1.545,6.623,.018,0x918f88)
  }
  if(rtd)return
  const length=Math.min(span,r)
  for(const k of [-1,1])for(let j=0;j<(r>13?6:3);j++){
    const id=rand.int(0,7)
    p.animate('person'+id,()=>person(id),-length,length,-k*rand.range(7.18,8.88),y+.025,Math.PI/2,
      (j%2?1:-1)*rand.range(.85,1.29),rand.range(0,2*length),.028,true)
  }
}
