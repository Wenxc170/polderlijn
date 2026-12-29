import {clamp, dist, mix, terrain, type XZ} from '../core/math.ts'
import type {Network} from '../core/network.ts'
import type {Geography} from './geography.ts'
import type {RoadNode,RoadRun} from './roadPlan.ts'

// A fork of two railway lines often leaves a natural connection between
// both service streets. Chainages identify the two arms, not world points.
// Each tile evaluates the same curve even if its neighbour is unloaded.
type Turn=[string,number,string,number]
const sites:Turn[]=[
  ['BFZA–BLEM',216,'BFBNL–BFZA',350],
  ['BGWK–BREG',218,'BGWK–BREP',201],
  ['BFLV–BFWG',374,'BFET–BFLV',495],
  ['BFVK–BFLV',1772,'BFLV–BGHE',239],
  ['BFBC–BFCS',343,'BFBC–BFSG',344],
  ['BLK–BFNM',378,'BLK–BMIM',377],
  ['GD–NWK',213,'LLZM–GD',2315],
  ['BFZT–BMNK',243,'BFRD–BFZT',1013],
  ['BLNE–BLML',625,'BLML–BLOL',250],
  ['BFED–BFGRA',405,'BFGRA–BFRD',320],
  ['BFSR–BBUDA',188,'BGHZ–BFSR',209],
  ['BFGSP–BFDO',276,'BFGSP–BFPT',270],
  ['BFNR–BMRN',289,'BFNR–BFEO',287],
  ['BFLV–BANS',307,'BFLV–BGHE',305],
  ['BFRX–BFMR',346,'BFMR–BLFC',336],
  ['BFHT–BFTL',268,'BFHT–BGOL',262],
  ['BFHS–BLZH',243,'BFHS–BGKW',286],
  ['WZ–ZL',1445,'KPNZ–ZL',2292],
  ['BFCR–BBNZ',182,'BFCR–BFMR',182],
  ['BFPN–BFLU',168,'BFXB–BFLU',462],
  ['BFWO–BFGDM',610,'BFVB–BFGDM',1961],
  ['BFUGE–BFGSP',481,'BFKR–BFGSP',692]
]
export const turns=new Map<string,Turn[]>()
for(const site of sites)for(const code of [site[0],site[2]]){
  if(!turns.has(code))turns.set(code,[])
  turns.get(code)!.push(site)
}
function arm(runs:RoadRun[],d:number){
  const run=runs.find(r=>d>=r.nodes[r.first].d-1&&d<=r.nodes[r.last].d+1)
  if(!run)return
  const {nodes,first,last}=run
  const dir=d-nodes[first].d<nodes[last].d-d?-1:1
  if(dir===1?run.openB:run.openA)return
  let i=dir===1?last:first
  while(i-dir>=first&&i-dir<=last){
    const prev=nodes[i-dir]
    if(!prev||Math.abs(prev.d-d)>Math.abs(nodes[i].d-d))break
    i-=dir
  }
  return {run,d,dir,i,p:nodes[i]}
}
type Arm=NonNullable<ReturnType<typeof arm>>
function anchor(a:Arm,back:number){
  const {nodes,first,last}=a.run
  let j=a.i
  while(j-a.dir>=first&&j-a.dir<=last&&Math.abs(nodes[j].s-a.p.s)<back)j-=a.dir
  if(j<=first||j>=last||nodes[j].lift>.1)return
  return {j,p:nodes[j]}
}
const offset=(p:RoadNode,k:number)=>({x:p.x+p.dx*k,z:p.z+p.dz*k})
function curve(p:RoadNode,r:XZ,l:XZ,q:RoadNode,t:number){
  const w=1-t
  const pos=(a:number,b:number,c:number,d:number)=>a*w*w*w+3*w*t*(w*b+t*c)+d*t*t*t
  return {x:pos(p.x,r.x,l.x,q.x),z:pos(p.z,r.z,l.z,q.z)}
}
function fillet(net:Network,geo:Geography,a:Arm,b:Arm,back:number,scale=1){
  const u=anchor(a,back),v=anchor(b,back)
  if(!u||!v)return
  const p=u.p,q=v.p
  // Match position and tangent at both ends. A short control polygon
  // keeps the inner cycle path clear even in a tight hairpin.
  const halfAngle=Math.sqrt(Math.max(0,1-a.dir*b.dir*(p.dx*q.dx+p.dz*q.dz))*.5)
  const factor=clamp(4/3*halfAngle/(1+halfAngle),.218,.667)*scale
  const r=offset(p,a.dir*dist(p,a.p)*factor),l=offset(q,b.dir*dist(q,b.p)*factor)
  const half=Math.ceil(Math.max(7,back*.45,dist(p,q)*.26)),n=2*half
  const samples=Array.from({length:n+1},(_,i)=>curve(p,r,l,q,i/n))
  const road:RoadNode[]=[]
  let s=0
  for(let i=0;i<=n;i++){
    const {x,z}=samples[i],before=samples[i-1]||samples[i],after=samples[i+1]||samples[i]
    if(i)s+=dist(before,samples[i])
    const len=dist(before,after)
    if(len<.51)return
    const dx=(after.x-before.x)/len,dz=(after.z-before.z)/len
    if(!net.clear(x,z,11.32))return
    const ground=terrain(x,z)
    let y=ground
    for(const k of [-5.95,0,5.95]){
      const xx=x-dz*k,zz=z+dx*k
      if(!geo.dry(xx,zz))return
      y=Math.max(y,terrain(xx,zz)-.04)
    }
    if(!i)y=p.y
    if(i===n)y=q.y
    if(i){
      const last=road[i-1],step=s-last.s
      if(Math.abs(y-last.y)>step*.16||Math.hypot(dx-last.dx,dz-last.dz)>step/7.02)return
    }
    road.push({x,z,dx,dz,y,s,d:0,ground,lift:0,wet:false,grade:0,ok:true})
  }
  return {road,half,u,v}
}
// Splice just one side. The open ends meet at an identical midpoint.
// Keep the remaining cumulative distances so cars keep their timing.
export function corner(net:Network,geo:Geography,site:Turn,first:RoadRun[],second:RoadRun[],left:boolean){
  const a=arm(first,site[1]),b=arm(second,site[3])
  if(!a||!b)return
  const cos=a.dir*b.dir*(a.p.dx*b.p.dx+a.p.dz*b.p.dz)
  const len=clamp(11.54*Math.sqrt((1+cos)/Math.max(.01,1-cos)),20,48)
  // Where the approach is already curved the circular approximation
  // can draw in too sharply. Try more room before giving up the join.
  const arc=fillet(net,geo,a,b,len)||fillet(net,geo,a,b,len+16)
    ||fillet(net,geo,a,b,len+18,2.46)
  if(!arc)return
  const {road,half}=arc,{p,j}=left?arc.u:arc.v
  const {dir,run}=left?a:b
  const {nodes,first:lo,last:hi}=run
  const end=nodes[dir===1?hi:lo]
  const branch=Array.from({length:half},(_,i)=>{
    const t=i+1,k=left?t:2*half-t,f=left?dir:-dir
    const q=road[k],s=p.s+dir*Math.abs(q.s-road[left?0:2*half].s)
    return {...q,d:mix(p.d,end.d,t/half),dx:f*q.dx,dz:f*q.dz,s}
  })
  const joined=dir===1?[...nodes.slice(lo,j+1),...branch]:[...branch.reverse(),...nodes.slice(j,hi+1)]
  const code=site[0]+'/'+site[2]
  return {run,bent:{...run,nodes:joined,first:0,last:joined.length-1,
    turnA:dir===-1?code:run.turnA,turnB:dir===1?code:run.turnB}}
}
