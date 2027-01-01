import type { Entry } from './almanac.ts'
import type { Station } from './network.ts'
import type { Model } from '../data/services.ts'

// GTFS identifies the working and the operator. Rolling stock is a visual
// representative of its fleet, not a claim about the dispatch of a unit.
export function germanStock(e:Entry,nodes:Station[],wired:boolean):Model{
  const {kind,op,lineName:line=''}=e
  if(kind==='ICE'){
    if(/International/.test(op))return 'ICE'
    return /^(ICE(3|4|11|41|42|43|45|47|49|77|78|79|82))$/.test(line)?'ICE3':'ICE4'
  }
  if(kind==='TGV')return 'TGV2N'
  if(kind==='EST')return 'PBKA'
  if(kind==='ES')return 'SLEEPER'
  if(kind==='EN'&&op.includes('MÁV'))return 'MAV'
  if(kind==='EN'&&op.includes('HŽ'))return 'HZ'
  if(kind==='EN'&&op.includes('PKP'))return 'PKP'
  if(kind==='NJ'||kind==='EN')return 'NIGHTJET'
  if(kind==='FLX')return 'FLX'
  if(kind==='RJ'||kind==='RJX')return 'RJ'
  if(kind==='WB')return 'WEST'
  if(kind==='AZ')return 'SYLT'
  if(kind==='ECE')return line.includes('75')||nodes.some(s=>s.code==='DASW')?'DSB':'SBB'
  if(kind==='EC'){
    if(nodes.some(s=>s.code==='DBFP'||s.code==='DBHW'))return 'PKP'
    if(nodes.some(s=>s.code==='DDH'||s.code==='DDSA'))return 'CDR'
    return 'RJ'
  }
  if(kind==='IC')return /IC ?(17|35|55|56|87)/.test(line)?'IC2':'DBIC'
  if(/RE18/.test(op)&&op.includes('Arriva'))return 'FLIRT3'
  if(op.includes('Arriva'))return 'GTW'
  if(op.includes('CFL'))return kind==='RE'?'KISS':'CFL2400'
  if(op.includes('SNCB'))return 'AM08'
  if(op.includes('SNCF'))return 'TER2N'
  if(op.includes('S-Bahn Berlin'))return 'SBBA'
  if(op.includes('S-Bahn Hamburg'))return 'SBHH'
  if(op.includes('ÖBB'))return 'OEBB'
  if(op.includes('SBB')||op.includes('THURBO'))return kind==='S'?'SBBR':'SBB'
  if(/Harzer|Molli|SOEG|SDG|Dampf|Weißeritz|Pressnitztalbahn/.test(op))return 'HSB'
  if(op.startsWith('City-Bahn Chemnitz'))return kind==='RB'?'RS1':line==='C11'?'VARIO':'CITYLINK'
  if(op.includes('Zugspitzbahn'))return 'BZB'
  if(/Stadtbahn|RegioTram|AVG|KVV|Wendelstein/.test(op))return 'AVG'
  if(/National Express/.test(op)&&line.startsWith('RE'))return 'RRX'
  if(/ODEG/.test(op))return kind==='RE'?'ODEG':'NEB'
  if(/Metronom/i.test(op))return 'ME'
  if(/NEB/.test(op))return 'NEB'
  if(/Eurobahn/i.test(op))return 'EUROBAHN'
  if(op.includes('VIAS'))return 'VIAS'
  if(op.includes('Hessische Landesbahn'))return 'HLB'
  if(op.includes('Bayerische Regiobahn'))return 'BRB'
  if(kind==='MEX'||/SWEG|Arverio Baden|VVS/.test(op))return 'MEX'
  if(kind==='S'){
    if(/RheinRuhrBahn|Regiobahn|NordWestBahn/i.test(op))return 'SBRR'
    if(/Mitteldeutschland|Leipzig/.test(op)||nodes.some(s=>s.code==='DLL'))return 'SBMD'
    return 'DBS'
  }
  if(!op.startsWith('DB')){
    if(/nordbahn|NordWest|WestfalenBahn|RheinRuhr|Arverio|erixx|cantus|ČD|Vogtland/i.test(op))return 'BRB'
    return 'NEB'
  }
  return kind==='RE'||kind==='FEX'?'DBRE':wired?'DBET':'DB'
}
const networks:Record<string,string>={
  DMH:'München',DMP:'München',DMOP:'München',DHHB:'Hamburg',DBHBF:'Berlin',DNN:'Nürnberg',DTS:'Stuttgart',
  DFF:'Rhein-Main',DFHAU:'Rhein-Main',DKK:'Köln',DKKDT:'Köln',DEDG:'Rhein-Ruhr',DEE:'Rhein-Ruhr',DKD:'Rhein-Ruhr',DEDO:'Rhein-Ruhr',
  DHB:'Bremen / Niedersachsen',DHH:'Hannover',DWR:'Rostock',DRM:'Rhein-Neckar',DDH:'Dresden',DLL:'Mitteldeutschland',
  DLH:'Mitteldeutschland',DLM:'Mittelelbe',DRF:'Breisgau',DSSH:'Saar',DRK:'Karlsruhe'
}
export function operatorName(e:Entry,nodes:Station[]){
  if(/^(?:AVG|KVV|City-Bahn Chemnitz|RegioTram Kassel) /.test(e.op))return e.op
  if(e.kind!=='S'||e.op.includes('S-Bahn'))return e.op.replace(/^[0-9]{4}[0-9A-Z]{2} (?=DB )/,'')
  const city=nodes.map(n=>networks[n.code]).find(Boolean)
  if(!city)return e.op
  return e.op.split(' · ')[0]+' · S-Bahn '+city+(e.lineName&&e.lineName!=='S'?' · '+e.lineName:'')
}

