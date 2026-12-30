import type { Group } from 'three'
import type { Link } from '../core/network.ts'
import type { Pose } from '../core/math.ts'
import { Batch, labelTexture, placard, type Pt } from './kit.ts'
import { roadAt, type RoadRun } from './roadPlan.ts'

const stone=0xd6d2be, steel=0x405e69
// Each sign and landmark has a single owner tile. Its position and the
// cable anchors use the same curved deck and height profile as the cars.
const boards:Record<string,[number,string,string,string][]> = {
  'GDM–ZBM':[[1312,'A2','Utrecht','Zaltbommel']],
  'DDZD–ZLW':[[1080,'A16','Dordrecht','Breda']],
  'BDPB–BNDK':[[2218,'E19','Breda','Antwerpen']],
  'BFLV–BANS':[[6050,'E40','Leuven','Liège']],
  'BFGSP–BFBMZ':[[3580,'E40','Gent','Brussel']],
  'BNK–DB':[[430,'A12','Utrecht','Arnhem']],
  'HDRZ–ANA':[[533,'N99','Den Helder','Den Oever']]
}
const point=(p:Pose,z:number,h:number):Pt=>[p.x-z*p.dz,p.y+h,p.z+z*p.dx]
function routeSign(parent:Group,b:Batch,p:Pose,dir:number,side:number,route:string,dest:string){
  const angle=Math.atan2(p.dz,p.dx)+(dir>0?0:Math.PI)
  const [x,y,z]=point(p,side*.88,0)
  b.at(x,y,z,angle,()=>{
    for(const k of [-1,1]){
      const v=5.485*k
      b.box(0,3.188,v,.228,6.42,.238,steel)
      b.box(0,.417,v,.457,1.295,.484,stone)
      b.box(0,6.24,v,.396,.236,.527,stone)
    }
    for(const d of [-1,1])b.box(0,6.222+d*.255,0,.316,.136,11.214,steel)
    for(let i=-5;i<=5;i++)b.beam([0,5.966,i-.5],[0,6.472,i+.5],.063,steel)
    b.box(-.247,6.37,0,.167,2.198,8.64,0x959c96)
    b.box(-.414,7.53,0,.429,.133,8.78,steel)
    for(const k of [-1,0,1])b.box(-.597,7.498,k*3.314,.111,.11,.873,0xffebca,.9)
  })
  const texture=labelTexture(512,128,g=>{
    g.fillStyle='#104b96';g.fillRect(0,0,512,128)
    g.strokeStyle='#faf9ef';g.lineWidth=4;g.strokeRect(4,4,504,120)
    const n=route.startsWith('N')
    g.fillStyle=route.startsWith('A')?'#be3032':n?'#ffc42c':'#167044'
    g.fillRect(25,27,117,74);g.lineWidth=3;g.strokeRect(25,27,117,74)
    g.fillStyle=n?'#27292a':'#fff';g.textAlign='center';g.font='bold 52px Arial'
    g.fillText(route,83,83,106)
    g.fillStyle='#fff';g.font='bold 54px Arial';g.fillText(dest,291,83,265)
    g.font='bold 77px Arial';g.fillText('↑',463,87)
  })
  placard(parent,texture,x-.34*p.dx*dir,y+6.37,z-.34*p.dz*dir,8.581,2.132,angle+Math.PI/2)
}
// Four upright concrete towers and shallow double fans, inspired by
// the Martinus Nijhoffbrug immediately west of the railway at Zaltbommel.
function waal(b:Batch,run:RoadRun,side:number){
  const {nodes,first,last}=run
  const wet=nodes.slice(first,last+1).filter(p=>p.wet)
  if(wet.length<9)return
  const mid=(wet[0].s+wet.at(-1)!.s)/2
  const span=Math.min(105,wet.at(-1)!.s-wet[0].s+2)
  const height=span*.302
  for(const dir of [-1,1]){
    const at=mid+dir*span*.5,p=roadAt(run,at)
    b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
      b.box(0,-1.051,side*.88,3.54,1.323,14.64,stone)
      for(const k of [-1,1]){
        const z=side*.88+k*6.109
        b.box(0,-4.618,z,3.006,7.08,2.197,0xaba894)
        b.box(0,-5.438,z,4.413,.831,3.201,0x847860)
        b.box(0,height/2,z,2.521,height+1.624,1.398,stone)
        b.box(0,height/2,z+k*.711,.811,height+.332,.098,0xa5aeaa)
        b.box(0,height*.231,z,2.766,.241,1.49,0xb8b5a6)
        b.box(0,height+.7,z,2.636,.33,1.524,steel)
        b.cylinder(0,height+1.17,z,.163,.58,0xff3d23,.151,8,1.8)
      }
    })
    for(const k of [-1,1])for(const direction of [-1,1])for(let j=0;j<9;j++){
      const towardsCentre=direction!==dir
      const anchor=at+direction*span*(.065+j*(towardsCentre?.049:.042))
      const q=roadAt(run,anchor),u=side*.88
      const top=point(p,u+k*6.109,(.567+j*.052)*height)
      const foot=point(q,u+k*5.326,.48)
      b.beam(top,foot,.144,0xf5f1dc,.155)
      b.beam(foot,point(q,u+k*5.326,-.41),.447,steel,.426)
    }
  }
}
export function roadLandmarks(parent:Group,b:Batch,e:Link,run:RoadRun,side:number,start:number,end:number){
  const sites=boards[e.code]
  if(!sites)return
  const {nodes,first,last}=run
  for(const [at,route,from,to] of sites){
    if(nodes[first].d+95>at||nodes[last].d-95<at)continue
    if(route==='A2'&&start<=at&&at<end)waal(b,run,side)
    for(const dir of [-1,1]){
      const mark=at-dir*(route==='A16'?256:route==='A2'?148:route==='N99'?217:81)
      if(mark<start||mark>=end||mark<nodes[first].d+18||mark>nodes[last].d-18)continue
      const p=nodes.find(q=>q.d>=mark)!
      if(p.lift>.52||p.wet)continue
      routeSign(parent,b,p,dir,side,route,dir>0?to:from)
    }
  }
}
