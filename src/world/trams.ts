import type {Batch} from './kit.ts'
import {person, type Props} from './props.ts'
import {inscription} from './southHalls.ts'
import type {Station} from '../core/network.ts'

type City='lux'|'mivb'|'lijn'|'tec'
const lines:Record<string,City>={LUX:'lux',BFBMZ:'mivb',BFBN:'mivb',BFSR:'mivb',BFJT:'mivb',
  BFN:'lijn',BFCV:'lijn',BFSD:'lijn',BFBK:'lijn',BFGSP:'lijn',BFL:'tec',BFCR:'tec'}
const word={lux:'Luxtram',mivb:'STIB • MIVB',lijn:'De Lijn',tec:'TEC'}
const steel=0x364449,cream=0xf2efe3

export function tramway(st:Station,b:Batch,gl:Batch,p:Props,z:number){
  const line=lines[st.code]
  if(!line)return 0
  const y=st.ground
  const limit=st.code==='BFSD'?-50:st.code==='BFBK'?-59:-146
  const [start,end]=p.roadRange!(limit,148,z,0,5.997)
  if(start>-42||end<52)return 0
  const mid=(start+end)/2,length=end-start
  b.box(mid,y-.023,z,length,.282,8.61,0x88936d)
  for(const s of [-1,1]){
    const v=z+s*1.742
    b.slab(mid,y+.132,v,length,2.093,0x9d9e85)
    for(const k of [-1,1])b.box(mid,y+.153,v+k*.687,length,.08,.119,0x676e6c)
    b.box(mid,y+5.423,v,length,.052,.052,steel)
    const outside=z+s*3.823
    for(let u=8.72;u<Math.max(-start,end);u+=18.923)for(const k of [-1,1]){
      const x=k*u
      if(x<start+.5||x>end-.5)continue
      b.cylinder(x,y+2.744,outside,.084,5.621,steel,.067,6)
      b.box(x,y+5.512,z+s*2.478,.12,.104,3.026,steel)
      b.beam([x,y+4.416,outside],[x,y+5.515,v],.053,steel)
    }
    const u=15.357*s,z0=z+s*4.686
    b.box(u,y+.247,z0,31.237,.44,2.788,0xc8bbaa)
    b.slab(u,y+.48,z0-s*1.156,30.842,.243,cream)
    for(const k of [-1,1])b.box(u+k*4.02,y+1.901,z0+s*.706,.139,2.94,.133,steel)
    gl.box(u,y+1.835,z0+s*.765,8.071,2.611,.077,0x8eb8bd)
    b.box(u,y+3.382,z0,9.263,.231,2.457,0x425257)
    b.box(u,y+3.267,z0,8.873,.096,.097,0xffebb3,-1.016)
    b.box(u,y+1.112,z0+s*.431,4.519,.278,.644,0x926a4c)
    for(let j=0;j<6;j++)p.person(u-4.373+1.639*j,y+.478,z0-.193*s+p.rng.range(-.27,.2),-1.455*s)
    inscription(p,word[line],u,y+3.731,z0+.271,5.355,.802,'#21394a','#f7ebcc')
    b.box(u,y+3.721,z0,5.593,.773,.441,steel)
    // Keep the stop and transfer signage as part of the diorama.
  }
  for(let j=0;j<3;j++)p.animate('walker'+j,()=>person(j),-45,54,z+6.676,y+.146,0,j%2?1.22:-1.169,j*26,.08,true)
  return 13
}
