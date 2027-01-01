import profiles from '../data/hub-banks.json' with {type:'json'}
import type {Station,Link} from './network.ts'

// Route banks are geometric and interlocked, independent of the public
// platform numbers. A bank only exists when a working uses its approach.
// The generated rows hold weekday calls, preferred public tracks per bank,
// demand class and the number of miniature lanes on the new approach.
type Row=[number,string,string,number,number]
const table=profiles as unknown as Record<string,Row>
const entries=Object.entries(table)
export const hubWings=new Set(Object.keys(table))
export const shortWings=new Set(entries.filter(([,r])=>r[4]===2).map(([k])=>k))
export const parallelHall=(k:string)=>!!table[k]?.[2]&&k!=='DLL'&&k!=='DHHB'
const assigned=new Map(entries.map(([k,r])=>[k,new Map([
  ...r[1].split(' ').map(n=>[n,'+'] as const),
  ...r[2].split(' ').map(n=>[n,'-'] as const)
])]))
export function hubBand(code:string,road:string){
  return assigned.get(code)?.get(road)||''
}
export function hubScale(st:Station,roads:number){
  const s=st.main,tiles=s.groups.filter(g=>!g.passOnly)
  const physical=tiles.reduce((n,q)=>n+q.lanes.length,0)
  const grade=table[s.code]?.[3]??(roads>=12||physical>=10?3:roads>=8||physical>=8?2:1)
  return {physical,tier:['','L','XL','XXL'][grade],banks:tiles.length}
}

// In these compressed approaches the neighbouring station sits inside
// the fan. Run the branch around its platform, keeping the original
// tangents at both ends. Coordinates are local to the expanded yard.
export function steerHubApproach(link:Link){
  const {floorA:a,floorB:b,knots}=link
  const from=(u:number,v:number)=>a.main.local(u,v)
  const to=(u:number,v:number)=>b.main.local(u,v)
  if(link.code==='DEDBA–DEDO'&&b.annex)link.knots=[to(-347,319),to(-207,194),to(-167,95)]
  // The three Wiesbaden branches curve away on opposite sides of
  // the Ost approach. Preserve a common fan, not a second shared throat
  // 600 m away where Biebrich begins to turn back to the west.
  if(link.code==='DFW–QJ076')link.knots=[from(184,-34),from(346,-78)]
  if(link.code==='DFW–DFWB')link.knots=[from(197,75),from(357,103),from(456,164)]
  if(a!==a.main.wing&&b!==b.main.wing)return
  switch(link.code){
    case 'BMM–BLT':link.knots=[to(478,37),to(286,23)];break
    case 'LBSR–LUX':link.knots=[to(-331,-393),to(-183,-71)];break
    case 'DEDO–DEDWH':link.knots=[from(-187,83),from(-284,71),from(-348,115),
      from(-386,219),from(-388,327),from(-320,449)];break
    case 'DLL–DLSEH':link.knots=[from(170,59),from(245,161),from(177,356)];break
    case 'DLH–DLHAD':link.knots=[knots[0],from(502,57),from(669,161)];break
    case 'DLH–QJ126':link.knots=[from(-267,44),from(-366,-37)];break
    case 'DNF–DNFUF':link.knots=[from(-174,101),from(-272,151),from(-383,94)];break
    case 'DEDG–QJ043':link.knots=[from(173,125),knots[1]];break
  }
}

// Keep the same route on the same pair at both ends of its stop. Select
// corridors, not individual trains or platform numbers that vary by day.
export function hubWing(code:string,prev:string,next:string,kind:string,tracks:string[]){
  const via=(k:string)=>prev===k||next===k
  switch(code){
    // Keep a corridor together in both directions even where departure
    // board numbers alternate by direction. Otherwise the fan creates
    // two opposing flat crossings on every ordinary through movement.
    // End the turning sets at Breda on their own pair, leaving the
    // east-west path to Tilburg available for through workings.
    case 'BD':return via('BDPB')&&(!prev||!next)
    case 'GN':return via('ZH')
    case 'LW':return via('GW')
    case 'HLM':return via('BLL')
    case 'MT':return via('BDE')&&(!prev||!next)
    case 'ASB':return via('RAI')
    case 'DFK':return via('DFNV')
    case 'DFHOE':return kind==='S'
    // Retain the continuous inner main line and outer S-Bahn pair
    // along the Stadtbahn. Terminating trains turn on separate roads.
    case 'DBHF':case 'DBCHB':return !prev||!next
    case 'HT':return via('TB')||via('HTO')&&!via('VG')
    case 'EHV':return via('GP')
    case 'D04440':return via('DKNSD')||via('DKHOZ')||via('QJ115')
    case 'DKM':return !prev||!next
    case 'LEDN':return via('LDL')
    case 'SHL':return kind==='SPR'&&via('ASDL')
    case 'ZL':return via('DL')||via('HNO')||via('WZ')
    case 'BFCV':return via('BFNZD')
    case 'BFM':return via('BFIZ')||via('BFKP')||via('BFWB')||kind.startsWith('S')
    case 'BFGSP':return via('BFKR')||via('BFUGE')&&kind.startsWith('S')||via('BFPT')&&via('BFBMZ')
    case 'DNN':return false // Existing regional and Nightjet route rules.
    default:{
      if(!table[code]?.[1])return false
      const known=tracks.filter(Boolean)
      return !!known.length&&known.filter(r=>hubBand(code,r)==='+').length*2>=known.length
    }
  }
}
