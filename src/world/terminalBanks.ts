import type {Station} from '../core/network.ts'
import {islands,longConcourse,platformLength} from '../core/fixtures.ts'
import type {Batch,Pair} from './kit.ts'

// Transverse coordinates are always expressed in the frame of the head
// house. Do not include the separate subterranean S-Bahn in a train shed.
export function surfaceBanks(st:Station){
  return [st,st.wing,st.outer].filter((s):s is Station=>!!s&&!s.below)
}

export const munichTerminal=(st:Station)=>st.code==='DMH'&&!!st.main.outer&&!st.below

export function sharedBack(st:Station,z:number,side:number){
  return z*side>10&&!st.below&&(st.code==='DFF'||st.code==='DTS'||munichTerminal(st))&&(z<0?st.annex>0:st.annex<st.main.forecourt)
}

// A pair of back-to-back outside platforms with no track in between makes
// one broad passenger island. The infill overlaps the tapered backs by a
// few centimetres even at Frankfurt's sharpest approach. Keep its face
// below both paving slabs, and stop at the end of the shorter platform.
export function joinIslands(st:Station,b:Batch,head:number,detail=false){
  const banks=surfaceBanks(st),top=st.y+1.036,base=st.ground+.106
  for(let i=1;i<banks.length;i++){
    const a=banks[i-1],d=banks[i],z=(a.annex+d.annex)*.5
    // Set the end back slightly so its face and the two platform end walls
    // cannot flicker against each other when viewed down the track.
    const end=-Math.sign(head)*(Math.min(platformLength(a),platformLength(d))*.5-.086)
    const x=(head+end)*.5,w=Math.abs(head-end)
    b.box(x,(base+top)*.5,z,w,top-base,4.296,0xb7b4a8)
    if(!detail)continue
    for(const k of [-1,1])b.box(x,top+.011,z+k*1.15,w-.146,.018,.063,0x938f84)
    const edge=end-.24*Math.sign(end)
    for(let k=-2;k<=2;k++)b.box(edge,top+.566,z+k*2.118,.084,1.136,.083,0x315258)
    for(const h of [.36,.73,1.111])b.box(edge,top+h,z,.084,.063,8.553,0x315258)
    b.box(edge-.215*Math.sign(edge),top+.039,z,.143,.037,8.553,0xf2e8cd)
  }
}

// Frankfurt has three wide central vaults and two smaller flank vaults.
// Each valley rests on a real platform centre, never on the running tracks.
export function frankfurtBays(st:Station){
  const mid=st.forecourt*.5,half=mid+19.66
  const banks=surfaceBanks(st)
  const first=banks[0],last=banks.at(-1)!
  const a=banks.length===3?mid+islands(banks[1])[0]:mid-13.611
  return [mid-half,islands(first)[1],a,2*mid-a,last.annex+islands(last)[2],mid+half]
}

export function frankfurtApproach(st:Station,b:Batch){
  const bays=frankfurtBays(st),mid=st.forecourt*.5,w=st.forecourt+39.32
  const ground=st.ground+.174,walk=st.y+1.032,wall=st.y+8.92
  const stone=0xc49b71,iron=0x52656a,cream=0xd9c1a2
  joinIslands(st,b,longConcourse)
  b.box((longConcourse+58.273)/2,(walk+ground)*.5,mid,58.273-longConcourse,walk-ground,w,0xc3b8a5)
  b.box(56.11,wall+.889,mid,5.106,.21,w,iron)
  for(let i=0;i<5;i++){
    const a=bays[i],r=(bays[i+1]-a)*.5,lift=r*(i&&i<4?.915:.705)
    const skin:Pair[]=[]
    for(let j=0;j<=10;j++)skin.push([wall+lift*Math.sin(j*Math.PI*.1),a+r*(1+Math.cos(j*Math.PI*.1))])
    b.extrudeX(-54,54,skin,0x8ba8ae,0,false)
    b.box(0,wall+lift,a+r,108.24,.213,.39,iron)
    for(const x of [-54,54]){
      for(let j=0;j<10;j++)b.face([x,...skin[j]],[x,...skin[j+1]],[x,wall,skin[j+1][1]],[x,wall,skin[j][1]],0x6e8b95)
    }
  }
  for(const z of bays){
    b.box(0,wall,z,108,.241,.361,iron)
    if(z===bays[0]||z===bays[5])b.box(0,(wall+ground)*.5,z,108,wall-ground,.356,0x688288)
    else for(const x of [-42.8,-17.17,17.17,42.8])b.box(x,(wall+walk)*.5,z,.357,wall-walk,.471,iron)
  }
  b.at(61.391,ground,mid,-Math.PI/2,()=>{
    b.box(0,6.39,0,w,12.78,7.31,stone,0,false)
    b.box(0,12.814,0,w+.22,.571,7.573,iron)
    b.box(0,9.165,1,18.764,18.315,8.518,stone)
    b.box(0,6.102,5.358,16.982,11.738,.264,0x446273)
    b.box(0,5.715,5.916,17.73,1.743,.39,iron)
    b.orb(0,21.698,1.785,1.839,1.839,1.839,0x528987,8,6)
    b.box(0,19.841,1.501,1.21,3.236,1.204,iron)
    for(const k of [-1,1]){
      b.box(k*11.16,9.875,1,3.746,19.754,8.919,stone)
      b.box(k*(w*.5-1.936),7.24,.219,4.513,14.48,8.476,stone)
      for(const y of [2.73,6.05,9.315])b.box(k*(w*.25+6.4),y,3.796,w*.5-12.72,.251,.276,cream)
      for(let i=15;i<w*.5-2;i+=3.84)b.panel(k*i,5.936,3.724,2.17,9.436,0x395564,.241)
    }
  })
}
