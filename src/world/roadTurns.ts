import {clamp, dist, mix, terrain, type XZ} from '../core/math.ts'
import {ramp,roadClear,type CivilWork} from './roadProfile.ts'
import type {Network} from '../core/network.ts'
import type {Geography} from './geography.ts'
import type {RoadNode,RoadRun} from './roadPlan.ts'
import {german} from '../data/region.ts'

// A fork of two railway lines often leaves a natural connection between
// both service streets. Chainages identify the two arms, not world points.
// Each tile evaluates the same curve even if its neighbour is unloaded.
type Crossing='subway'|'over'
type Turn=[string,number,string,number,(Crossing|'ramp')?]
const sites:Turn[]=[
  ['ASS–ASDL',182,'HWZB–ASS',1013],
  ['UTO–UTM',150,'UTO–BHV',157],
  ['BFKP–BFM',1507,'BFWE–BFM',716],
  ['BFZA–BLEM',216,'BFBNL–BFZA',350],
  ['BGWK–BREG',218,'BGWK–BREP',201],
  ['BFLV–BFWG',374,'BFET–BFLV',495],
  ['BFVK–BFLV',1772,'BFLV–BGHE',239],
  ['BFBC–BFCS',343,'BFBC–BFSG',344],
  // Kortrijk's outer street changes sides with the extra through tracks.
  ['BLK–BFNM',german?476:439,'BLK–BMIM',german?436:430],
  ['GD–NWK',213,'LLZM–GD',2315],
  ['BFZT–BMNK',243,'BFRD–BFZT',1013],
  ['BLNE–BLML',625,'BLML–BLOL',250],
  ['BFED–BFGRA',405,'BFGRA–BFRD',320],
  ['BFSR–BBUDA',188,'BGHZ–BFSR',209],
  ['BFGSP–BFDO',276,'BFGSP–BFPT',270],
  ['BFNR–BMRN',289,'BFNR–BFEO',287],
  ['BFLV–BANS',307,'BFLV–BGHE',305],
  ['BFRX–BFMR',341,'BFMR–BLFC',348],
  ['BFHT–BFTL',268,'BFHT–BGOL',262],
  ['BFHS–BLZH',243,'BFHS–BGKW',286],
  ['WZ–ZL',1445,'KPNZ–ZL',2292],
  ['BFCR–BBNZ',182,'BFCR–BFMR',182],
  ['BFPN–BFLU',168,'BFXB–BFLU',462],
  ['BFWO–BFGDM',603,'BFVB–BFGDM',1969],
  ['BFUGE–BFGSP',481,'BFKR–BFGSP',692],
  ['BLGD–BFRST',438,'BFRST–BGBD',285],
  // The two outer roads turn back through the hill or over the junction.
  // A surface bend here would cut across both railway branches.
  ['BFNR–BFEO',239,'BFNR–BMRN',240,'subway'],
  ['BFMR–BLFC',299,'BFRX–BFMR',383,'subway'],
  ['BFVB–BFGDM',1998,'BFWO–BFGDM',647,'over'],
  ['BFED–BFGRA',460,'BFGRA–BFRD',264,'subway'],
  ['BFGSP–BFDO',228,'BFGSP–BFPT',228,'subway'],
  ['BLML–BLOL',201,'BLNE–BLML',674,'subway'],
  ['BFHT–BFTL',226,'BFHT–BGOL',225,'over'],
  ['BFBC–BFCS',270,'BFBC–BFSG',270,'subway'],
  ['BFPN–BFLU',216,'BFXB–BFLU',510,'subway'],
  ['BFRMB–BFDD',447.8,'BLWE–BFDD',169.3,'subway'],
  ['BLMZ–BLVRS',676.9,'BLVRS–BLVL',126,'subway'],
  ['GVC–VB',182,'LAA–GV',161,'ramp']
]
export const turns=new Map<string,Turn[]>()
// These early junctions also fix which side of the track the road uses.
export const fixedTurns=new Set(sites.flatMap(t=>[t[0],t[2]]))
// Join the remaining forks only after the station approaches have been
// selected. This leaves existing through streets and both ramps intact.
const approaches:Turn[]=[
  ['BFTE–BLKN',192,'BGSO–BLKN',347],
  ['BFBNL–BGHT',296,'BFM–BFBNL',2699],
  ['BFM–BFBNL',311,'BFM–BFSR',323],
  ['BFIH–BFMS',757,'BLNM–BFMS',216],
  ['BFMN–BFFM',162,'BFFM–BLVR',358],
  ['BLVRS–BLVL',384,'BLMZ–BLVRS',414],
  ['BFHS–BGDP',231,'BFAK–BFHS',979.32],
  ['BLVR–BLVRS',188,'BLVRS–BLBQ',219],
  ['LEDN–LDL',214,'LEDN–DVNK',231],
  ['BFOE–BFNZD',622,'BFNZD–BFTF',187],
  // Secondary German branches whose forecourts leave the inside of
  // the fork open. Join the two free arms using the same swept bend.
  ['DERES–DEWAN',613.95,'DEHER–DEWAN',525.79],
  ['DTCW–DZCU89',223.87,'DTCW–DTHI',216.11],
  ['DFNI–DFSP',269.71,'DFFS–DFSP',861.49],
  // Turn the two overlapping cul-de-sacs at Frankfurt-Louisa into a
  // continuous street with a shared centreline and cycle path.
  ['DFLS–DFSP',206.34,'DFF–DFNIS',1000.25],
  ['QJ017–QJ020',2759.58,'DBMAH–QJ020',304.1],
  ['D04440–QJ115',232.6,'D04440–DKNAK',235.72],
  ['DHDEM–DHWOH',1574.71,'DHBSM–DHWOH',1973.02],
  ['DEBLA–DEDMS',335.56,'DEBLA–DEDK',338.28],
  ['DMLIA–DMLIR',167.63,'DMLI–DMLIR',268.39],
  ['DFFLU–QJ063',215.28,'DFFLU–DFKCH',224.77],
  ['DZ2MVP–DZD31N',150.67,'DZ2MVP–DZ9YC7',161.29],
  ['QJ060–QJ068',97.7,'DFGL–QJ060',796.68],
  ['DFK–DFNV',206.37,'DFK–DFKW',214.73],
  ['DDC–DZ92S9',373.93,'DDC–DDCKI',346.44],
  ['DUAR–QJ088',554.04,'DHEBG–QJ088',157.71],
  ['DFH–DFWFG',331.72,'DFH–DFHN',432.86],
  ['DHKLG–DHL',241.8,'DHHIS–DHKLG',749.65],
  ['DUGS–DUGZ',290.32,'DDRON–DUGS',1458.26],
  ['DEDMG–DEDO',1524.51,'DEDDP–DEDO',324.02],
  ['DFRH–QJ061',503.63,'DFFND–QJ061',495.32],
  ['DESRT–QJ042',317.46,'DEFOE–QJ042',2564.03],
  ['QJ023–QJ029',979.92,'DBWUS–QJ029',431.46],
  ['DHMSU–DHR',1144.83,'DHHTL–DHR',2077.52],
  ['DFRH–DFFME',140.05,'DFFW–DFRH',206.18]
]
for(const site of [...sites,...approaches,...german?.turns??[]])for(const code of [site[0],site[2]]){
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
function anchor(a:Arm,back:number,limit=.1){
  const {nodes,first,last}=a.run
  let j=a.i
  while(j-a.dir>=first&&j-a.dir<=last&&Math.abs(nodes[j].s-a.p.s)<back)j-=a.dir
  if(j<=first||j>=last||Math.abs(nodes[j].lift)>limit)return
  return {j,p:nodes[j]}
}
const offset=(p:RoadNode,k:number)=>({x:p.x+p.dx*k,z:p.z+p.dz*k})
function curve(p:RoadNode,r:XZ,l:XZ,q:RoadNode,t:number){
  const w=1-t
  const pos=(a:number,b:number,c:number,d:number)=>a*w*w*w+3*w*t*(w*b+t*c)+d*t*t*t
  return {x:pos(p.x,r.x,l.x,q.x),z:pos(p.z,r.z,l.z,q.z)}
}
function fillet(net:Network,geo:Geography,a:Arm,b:Arm,back:number,scale=1,kind?:Turn[4]){
  // At Laan van NOI descend from the Voorburg ramp into the space
  // under an existing rail viaduct. The two tangents are unequal.
  const down=kind==='ramp'
  const u=anchor(a,back,down?3.2:.1),v=anchor(b,down?21:back)
  if(!u||!v)return
  const p=u.p,q=v.p
  // Match position and tangent at both ends. A short control polygon
  // keeps the inner cycle path clear even in a tight hairpin.
  const halfAngle=Math.sqrt(Math.max(0,1-a.dir*b.dir*(p.dx*q.dx+p.dz*q.dz))*.5)
  const factor=clamp(4/3*halfAngle/(1+halfAngle),.218,.667)*scale
  const handle=kind?dist(p,q)*(halfAngle>.85?.41:.6):0
  const r=offset(p,a.dir*(down?11:handle||dist(p,a.p)*factor))
  const l=offset(q,b.dir*(down?19:handle||dist(q,b.p)*factor))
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
    if(!kind&&!net.clear(x,z,11.32))return
    const ground=terrain(x,z)
    let y=ground
    for(const k of [-5.95,0,5.95]){
      const xx=x-dz*k,zz=z+dx*k
      if(!geo.dry(xx,zz))return
      y=Math.max(y,terrain(xx,zz)-.04)
    }
    if(down)y+=p.lift*(1-i/n)**1.52
    if(!i)y=p.y
    if(i===n)y=q.y
    if(i){
      const last=road[i-1],step=s-last.s
      if(Math.abs(y-last.y)>step*.16||Math.hypot(dx-last.dx,dz-last.dz)>step/7.02)return
    }
    const node={x,z,dx,dz,y,s,d:0,ground,lift:down?y-ground:0,wet:false,grade:0,ok:true}
    if(down&&!roadClear(net,undefined,node,false))return
    road.push(node)
  }
  return {road,half,u,v}
}
// Both independently streamed tiles derive a common deck height and a
// level crown. Only the approaches differ in slope and available length.
function separate(net:Network,kind:Crossing,arc:RoadNode[],nodes:RoadNode[],dir:number):CivilWork|undefined{
  const high=kind==='over',last=nodes.length-1,end=dir===1?last:0
  const level=high?Math.max(...arc.map(p=>p.ground))+11.66:Math.min(...arc.map(p=>p.ground))-6.51
  let flat=end
  for(let i=end;i>=0&&i<=last;i-=dir){
    const p=nodes[i]
    if(!net.clear(p.x,p.z,13.84))flat=i-dir
    // A distant second railway on the straight already has a profile.
    // Do not bury that street continuously back to this junction.
    else if(Math.abs(p.s-nodes[flat].s)>48)break
  }
  if(flat<=0||flat>=last)return
  let foot=flat
  while(foot-dir>0&&foot-dir<last&&Math.abs(nodes[foot].s-nodes[flat].s)<(high?137:94))foot-=dir
  const length=Math.abs(nodes[flat].s-nodes[foot].s)
  if(length<Math.abs(level-nodes[foot].y)*6.22)return
  for(let i=foot;i>=0&&i<=last;i+=dir){
    const p=nodes[i],u=clamp((p.s-nodes[foot].s)*dir/length)
    const y=mix(nodes[foot].y,level,ramp(u))
    if(high?y<p.ground-.17:y>p.ground+.17)return
    nodes[i]={...p,y,lift:y-p.ground}
  }
  return {kind,left:Math.min(foot,end),lo:Math.min(flat,end),hi:Math.max(flat,end),right:Math.max(foot,end)}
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
  // The high branch now occupies the airspace above these two forks.
  const kind=site[4]==='over'&&(site[0]==='DERES–QJ055'||site[0]==='DFDA–QJ059')?'subway':site[4]
  const span=kind&&kind!=='ramp'?kind:undefined
  const arc=kind?fillet(net,geo,a,b,kind==='ramp'?27:21,1,kind):fillet(net,geo,a,b,len)||fillet(net,geo,a,b,len+16)
    ||fillet(net,geo,a,b,len+18,2.46)
  if(!arc)return
  const splice=(left:boolean)=>{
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
    const code=site[0]+'/'+site[2]+(kind?'/'+kind:'')
    const cut=run.work,shift=dir===1?-lo:half-j
    const work=span?separate(net,span,road,joined,dir):
      cut?{...cut,left:cut.left+shift,right:cut.right+shift,lo:cut.lo+shift,hi:cut.hi+shift}:undefined
    if(span&&!work)return
    return {run,match:-a.dir*b.dir,bent:{...run,work,nodes:joined,first:0,last:joined.length-1,
      turnA:dir===-1?code:run.turnA,turnB:dir===1?code:run.turnB}}
  }
  // Both decks have to fit, even if only one tile is currently loaded.
  if(span&&!splice(!left))return
  return splice(left)
}
