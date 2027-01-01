import { publicNumber,type Entry } from './almanac.ts'
import type { Train } from './sim.ts'

// The operator stays the same across a border. The dispatch district, in
// contrast, follows the train. All monograms are drawn locally at UI size.
const swatch=(mark:string,bg:string,fg='#fff',dot=bg)=>({mark,bg,fg,dot,hex:parseInt(dot.slice(1),16)})
const palette={
  bzb:swatch('BZB','#0072ad','#fff','#72c6db'),avg:swatch('AVG','#f8c832','#7e1a20','#d67a1e'),kvv:swatch('KVV','#ad2231','#fff','#d33137'),
  cb:swatch('C','#183e74','#fff','#087ec5'),rt:swatch('RT','#087377','#fff','#147d84'),
  ns:swatch('NS','#ffd13a','#072e69','#ffc320'),
  b:swatch('B','#0066a0','#fff','#137fcd'),cfl:swatch('CFL','#97254f','#fff','#c73771'),
  db:swatch('DB','#d8182b','#fff','#ea2132'),s:swatch('S','#007d4c','#fff','#00975a'),
  sncf:swatch('SNCF','#8e1c71','#fff','#cf288b'),es:swatch('✦','#232260','#ffe34b','#5856c9'),
  redStar:swatch('✦','#951535','#ffe58c','#bd254d'),ec:swatch('EC','#25486d','#fff','#4381b3'),
  obb:swatch('ÖBB','#a01423'),nj:swatch('nj','#183c70','#ffda84','#5b72c4'),
  sbb:swatch('SBB','#cf143f'),cd:swatch('ČD','#045497'),pkp:swatch('PKP','#253989','#ffeacf','#ee6c2e'),
  dsb:swatch('DSB','#bd192d'),
  mav:swatch('MÁV','#0b4a93','#fff1ac'),hz:swatch('HŽ','#145a85'),
  euro:swatch('ES','#26405a','#e5dfaf'),flix:swatch('FLIX','#b7e043','#233629','#73bc21'),
  west:swatch('W','#03509d'),arr:swatch('a','#007981'),rr:swatch('RR','#535197'),
  qb:swatch('Q','#a54511'),me:swatch('me','#ffdc57','#122950'),rrx:swatch('RRX','#ff923f','#1f2e40'),
  ode:swatch('O','#22683f','#ffed9a'),neb:swatch('NEB','#164f7c'),brb:swatch('BRB','#095b90'),
  eb:swatch('e','#0e508d','#fbea48'),vias:swatch('VIAS','#725121','#fce695'),hsb:swatch('HSB','#461e29','#ffdb9c'),
  hlb:swatch('HLB','#f4bf19','#252c46'),ag:swatch('a','#387245'),mex:swatch('bw','#ffca12','#212228'),
  nw:swatch('NWB','#0d597c'),tr:swatch('TRX','#653587'),reg:swatch('DE','#435971'),
  cargo:swatch('F','#394850','#ffcdb4','#954831')
}
export type Livery=ReturnType<typeof swatch>
type LabelSource=Entry|Train
function identify(x:LabelSource){
  const e='line' in x?x.duties[x.dir>0?0:1]:x
  const kind=e?.kind||('line'in x?x.line.category:'')
  const op=e?.op||('line'in x?x.line.operator:'')
  const country=e?.calls[0].st.country||('line'in x?x.origin.country:'')
  if(kind==='F'||'line'in x&&x.model==='CARGO')return palette.cargo
  if(kind==='EST'||op.includes('Eurostar')){
    const blue='line'in x?x.model==='EUROSTAR':!!e&&e.number>0&&e.number<9200
    return blue?palette.es:palette.redStar
  }
  if(kind==='EC'&&(op.includes('NS International')||op.includes('NMBS')))return palette.ec
  if(kind==='ES')return palette.euro
  if(kind==='FLX')return palette.flix
  if(kind==='NJ')return palette.nj
  if(kind==='RJ'||kind==='RJX'||/ÖBB/.test(op))return palette.obb
  if(kind==='WB')return palette.west
  if(/MÁV/.test(op))return palette.mav
  if(/HŽ/.test(op))return palette.hz
  if(/PKP/.test(op)||kind==='EC'&&e?.calls.some(c=>c.st.code==='DBFP'||c.st.code==='DBHW'))return palette.pkp
  if(/ČD/.test(op)||kind==='EC'&&e?.calls.some(c=>c.st.code==='DDH'||c.st.code==='DDSA'))return palette.cd
  if(kind==='ECE'&&(e?.lineName?.includes('75')||e?.calls.some(c=>c.st.code==='DASW')))return palette.dsb
  if(kind==='EC'&&e?.calls.some(c=>c.st.code==='XATSG'))return palette.obb
  if(/SBB|THURBO/.test(op)||kind==='ECE')return palette.sbb
  if(kind==='TGV'||kind==='TER'||kind==='OTC'||op.includes('SNCF'))return palette.sncf
  if(kind==='ICE')return palette.db
  if(op.includes('CFL'))return palette.cfl
  if(/NMBS|SNCB/.test(op))return palette.b
  if(/Arriva/.test(op))return palette.arr
  if(/Qbuzz/.test(op))return palette.qb
  if(/RRReis|Blauwnet/.test(op))return palette.rr
  if(/NS\b/.test(op))return palette.ns
  if(op.startsWith('City-Bahn Chemnitz'))return palette.cb
  if(op.includes('Zugspitzbahn'))return palette.bzb
  if(op.startsWith('AVG '))return palette.avg
  if(op.startsWith('KVV '))return palette.kvv
  if(op.startsWith('RegioTram Kassel'))return palette.rt
  if(/S-Bahn/.test(op)||kind==='S'&&country==='DE')return palette.s
  if(/National Express/.test(op))return palette.rrx
  if(/metronom/i.test(op))return palette.me
  if(/ODEG/.test(op))return palette.ode
  if(/NEB/.test(op))return palette.neb
  if(/Bayerische Regiobahn/.test(op))return palette.brb
  if(/Eurobahn/i.test(op))return palette.eb
  if(/VIAS/.test(op))return palette.vias
  if(/Harzer|Molli|SDG|SOEG/.test(op))return palette.hsb
  if(/Hessische Landesbahn/.test(op))return palette.hlb
  if(/agilis/i.test(op))return palette.ag
  if(/SWEG|Arverio Baden|bwegt/.test(op))return palette.mex
  if(/NordWestBahn/i.test(op))return palette.nw
  if(/trilex/i.test(op))return palette.tr
  if(/DB\b|DB Regio/.test(op))return palette.db
  return country==='LU'?palette.cfl:country==='BE'?palette.b:country==='NL'?palette.ns:country==='AT'?palette.obb:
    country==='CH'?palette.sbb:country==='FR'?palette.sncf:palette.reg
}
const cache=new WeakMap<LabelSource,Livery>()
export function livery(x:LabelSource){
  const e='line'in x?x.duties[x.dir>0?0:1]||x:x
  let p=cache.get(e)
  if(!p){p=identify(x);cache.set(e,p)}
  return p
}
export function district(t:Train){
  return (t.finished||t.pos<t.link.length*.5?t.from:t.target).country
}
export function stockLabel(t:Train){
  if(t.model==='VIRM')return 'VIRM · 双层城际'
  if(t.model==='DDZ')return 'DDZ · 双层城际'
  if(['ICM','ICNG','SLT','SNG','M6','M7','AM08','KISS'].includes(t.model))return t.model+' · '+t.stock.name
  return t.stock.name
}
export function badge(x:LabelSource,number?:string){
  const {mark,bg,fg}=livery(x)
  const logo=mark==='NS'?'<svg viewBox="0 0 30 14" width="23" height="13" aria-hidden="true"><path d="M9 1 2 7l7 6h8l5-6h6m-7 6 7-6-7-6h-8L8 7H2" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>':
    '<i class="insignia" data-mark="'+mark+'">'+mark+'</i>'
  const no=number||('line'in x?x.number:publicNumber(x))
  return '<span class="train-tag" style="--ink:'+fg+';--coat:'+bg+'">'+logo+'<span>'+no+'</span></span>'
}

