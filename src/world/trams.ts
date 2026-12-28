import {Batch, type Pt} from './kit.ts'
import {person, type Props} from './props.ts'
import {inscription} from './southHalls.ts'
import type {Station} from '../core/network.ts'

type City='lux'|'mivb'|'lijn'|'tec'
const lines:Record<string,City>={LUX:'lux',BFBMZ:'mivb',BFBN:'mivb',BFSR:'mivb',BFJT:'mivb',
  BFN:'lijn',BFCV:'lijn',BFSD:'lijn',BFBK:'lijn',BFGSP:'lijn',BFL:'tec',BFCR:'tec'}
const accents={lux:0xbf2138,mivb:0xac7745,lijn:0xfac02a,tec:0xd83736}
const word={lux:'Luxtram',mivb:'STIB • MIVB',lijn:'De Lijn',tec:'TEC'}
const steel=0x364449,glass=0x163049,cream=0xf2efe3

export function carriage(line:City){
  const b=new Batch(),colour=accents[line]
  const shell=line==='mivb'?0xb9b7ae:line==='tec'?0xdbdcd4:0xf1f3ee
  const front=line==='lux'?0xe8e6df:line==='mivb'?0x957144:colour
  const doors=[0xa03a66,0xc75b3a,0xc59946,0x488d77,0x4b7ca9]
  b.box(0,.584,0,24.84,.738,1.848,steel)
  for(let j=-2;j<=2;j++){
    const x=j*5.147
    b.box(x,1.654,0,4.902,2.713,2.433,shell)
    b.box(x,2.21,0,4.936,1.397,2.477,glass,.245)
    b.box(x,3.029,0,4.916,.317,2.487,line==='lijn'?shell:front)
    b.box(x,.592,0,4.91,.472,2.457,line==='tec'?0xffcc27:colour)
    b.box(x,3.267,0,3.529,.362,1.841,0x71787b)
    if(j<2)for(let u=0;u<4;u++)b.box(x+2.467+.07*u,1.871,0,.064,2.491,2.414,u%2?0x666d6d:steel)
    for(const s of [-1,1]){
      const dx=x-1.14*Math.sign(j)
      const door=line==='lux'?doors[j+2]:line==='lijn'?0x3d474a:front
      b.box(dx,1.59,1.24*s,1.653,2.613,.07,door)
      for(const k of [-1,1]){
        b.panel(dx+k*.377,1.885,s*1.285,.638,1.828,line==='lux'?doors[j+2]:glass,.2)
        b.box(dx+k*.702,1.881,s*1.296,.052,1.784,.023,steel)
        if(line==='lux')b.box(dx+.708*k,1.646,s*1.286,.044,2.409,.062,cream)
      }
      b.panel(dx,1.622,1.298*s,.076,2.452,steel)
      for(const k of [-2,-1,0,1,2])if(Math.abs(x+k-dx)>.847)b.panel(x+k,2.189,s*1.255,.097,1.431,steel)
      if(j%2===0){
        for(const k of [-1,1])b.ring(x+k*.837,.358,s*1.061,.353,.317,0x22303b,9)
      }
    }
  }
  for(const s of [-1,1]){
    const base=12.707
    const f=(h:number,d:number,v:number):Pt=>[s*(base+d),h,v]
    const bands=[[.363,.325,1],[.603,.719,1.059],[1.329,.883,1.132],[1.529,.864,1.127],[2.877,.121,1.057],[3.18,-.011,1.064]]
    for(let i=1;i<bands.length;i++){
      const [y,d,w]=bands[i],[a,e,q]=bands[i-1]
      const colour=i===3||i===4?glass:i===2?shell:front
      b.face(f(a,e,q),f(a,e,-q),f(y,d,-w),f(y,d,w),colour,i===4?.08:0)
      for(const k of [-1,1])b.face(f(a,e,q*k),f(a,-.112,1.22*k),f(y,-.112,1.22*k),f(y,d,w*k),colour)
    }
    for(const k of [-1,1])b.box(s*13.572,1.224,k*.793,.18,.193,.489,s>0?0xffe4a5:0xff3438,-2.7)
    b.box(s*12.947,2.746,0,.09,.257,1.435,0x171b1f)
    for(let j=-6;j<=5;j++)b.box(s*13.039,2.716,j*.081,.127,.086,.054,0xf8a52e,-1.4)
  }
  for(const s of [-1,1]){
    b.beam([-1.17,3.413,s*.461],[.375,4.295,s*.461],.075,steel)
    b.beam([.375,4.295,s*.461],[-.941,5.234,s*.461],.075,steel)
  }
  b.box(-.941,5.234,0,.149,.083,1.673,steel)
  return b
}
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
    const speed=line==='lux'?7.1:6.635
    p.animate('urban-'+line,()=>carriage(line),start,end,v,y+.202,0,s*speed,
      (s>0?-start+17.1:end*.675),0,false,{at:u,wait:5.3})
  }
  for(let j=0;j<3;j++)p.animate('walker'+j,()=>person(j),-45,54,z+6.676,y+.146,0,j%2?1.22:-1.169,j*26,.08,true)
  return 13
}
