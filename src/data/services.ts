import nl from './nl.json' with {type:'json'}
import { additional,german } from './region.ts'

export const stock = {
  VIRM: {name:'Intercity',abbr:'IC',max:140,cars:4,body:0xffc321,band:0x1445a1,deck:true},
  DDZ: {name:'Intercity',abbr:'IC',max:140,cars:4,body:0xffbd20,band:0x154395,deck:true},
  ICM: {name:'Intercity · Koploper',abbr:'IC',max:140,cars:3,body:0xffc527,band:0x163f98,deck:false},
  ICNG: {name:'Intercity direct',abbr:'ICD',max:200,cars:5,body:0xffc224,band:0x123f97,deck:false},
  SLT: {name:'Sprinter',abbr:'SPR',max:140,cars:3,body:0xf4f6f4,band:0x1357ab,deck:false},
  SNG: {name:'Sprinter',abbr:'SPR',max:160,cars:3,body:0xf8f8ef,band:0x124793,deck:false},
  NACHT: {name:'Nachtnet',abbr:'N',max:140,cars:3,body:0xffc11d,band:0x163783,deck:true},
  ICE: {name:'ICE International',abbr:'ICE',max:300,cars:5,body:0xf4f1e7,band:0xd82533,deck:false},
  ICE3: {name:'ICE 3neo · BR 408',abbr:'ICE',max:300,cars:6,body:0xf8f7f2,band:0xe02532,deck:false},
  ICE4: {name:'ICE 4 · BR 412',abbr:'ICE',max:265,cars:6,body:0xf9f8f1,band:0xd62130,deck:false},
  IC2: {name:'Intercity 2 · Twindexx',abbr:'IC',max:160,cars:5,body:0xf8f7ef,band:0xdf2638,deck:true},
  DBIC: {name:'DB Intercity · BR 101',abbr:'IC',max:200,cars:5,body:0xf5f4ef,band:0xe42130,deck:false},
  DBET: {name:'DB Regio · Talent 2',abbr:'RB',max:160,cars:3,body:0xdf202c,band:0x303f50,deck:false},
  DBS: {name:'S-Bahn · ET 423',abbr:'S',max:140,cars:3,body:0xe02733,band:0x303a43,deck:false},
  SBBA: {name:'S-Bahn Berlin · BR 484',abbr:'S',max:100,cars:3,body:0xffc955,band:0xa32024,deck:false},
  SBHH: {name:'S-Bahn Hamburg · BR 490',abbr:'S',max:140,cars:3,body:0xe62835,band:0x303b49,deck:false},
  SBRR: {name:'S-Bahn Rhein-Ruhr',abbr:'S',max:140,cars:3,body:0xebece8,band:0x73a643,deck:false},
  SBMD: {name:'S-Bahn Mitteldeutschland',abbr:'S',max:160,cars:3,body:0xe3e5e5,band:0x267251,deck:false},
  RRX: {name:'Rhein-Ruhr-Express · Desiro HC',abbr:'RE',max:160,cars:4,body:0xe7e8e5,band:0xeb6924,deck:true},
  ODEG: {name:'ODEG · Desiro HC',abbr:'RE',max:160,cars:4,body:0xf4c618,band:0x157553,deck:true},
  NEB: {name:'NEB · Niederbarnimer Eisenbahn',abbr:'RB',max:140,cars:2,body:0xf4f5f1,band:0x236698,deck:false},
  MEX: {name:'bwegt · MEX',abbr:'MEX',max:160,cars:4,body:0xf4f4ed,band:0xffbf20,deck:false},
  ME: {name:'metronom · Doppelstock',abbr:'RE',max:160,cars:4,body:0xfada39,band:0x16498c,deck:true},
  BRB: {name:'Bayerische Regiobahn',abbr:'RB',max:160,cars:3,body:0xf3f5ef,band:0x166bab,deck:false},
  HLB: {name:'Hessische Landesbahn',abbr:'RB',max:160,cars:3,body:0xfce231,band:0xc72c33,deck:false},
  BZB: {name:'Zugspitzbahn · DTw 12',abbr:'RB',max:70,cars:2,body:0xeaeef0,band:0x1c6cb2,deck:false},
  AVG: {name:'Stadtbahn · Tram-Train',abbr:'S',max:100,cars:2,body:0xf8c53e,band:0xc03b34,deck:false},
  CITYLINK: {name:'City-Bahn · Citylink',abbr:'C',max:100,cars:2,body:0xecefea,band:0x18417e,deck:false},
  VARIO: {name:'City-Bahn · Variobahn',abbr:'C',max:80,cars:2,body:0xeef0e7,band:0x275299,deck:false},
  RS1: {name:'City-Bahn · Regio-Shuttle RS1',abbr:'RB',max:120,cars:1,body:0xecf0e9,band:0x274575,deck:false},
  HSB: {name:'Schmalspurbahn · Dampflok',abbr:'P',max:50,cars:3,body:0xa93129,band:0xffdc9e,deck:false},
  SYLT: {name:'Autozug · Sylt',abbr:'AZ',max:100,cars:5,body:0xc6262c,band:0x474f52,deck:false},
  FLX: {name:'FlixTrain · Vectron',abbr:'FLX',max:200,cars:5,body:0x99d826,band:0x3e8320,deck:false},
  RJ: {name:'ÖBB · Railjet',abbr:'RJ',max:230,cars:5,body:0xaf1e2c,band:0x472333,deck:false},
  SBB: {name:'SBB · EuroCity',abbr:'EC',max:250,cars:5,body:0xf7f4ef,band:0x303641,deck:false},
  SBBR: {name:'SBB · Regio-S-Bahn',abbr:'S',max:160,cars:3,body:0xf1f0eb,band:0xc7222d,deck:false},
  PKP: {name:'PKP Intercity · EuroCity',abbr:'EC',max:200,cars:5,body:0xdfe5e7,band:0x0c508f,deck:false},
  DSB: {name:'DSB · EuroCity',abbr:'ECE',max:200,cars:5,body:0xf1f0eb,band:0xd01128,deck:false},
  MAV: {name:'MÁV · EuroNight',abbr:'EN',max:160,cars:5,body:0x123c72,band:0xb4cde1,deck:false},
  HZ: {name:'HŽPP · EuroNight',abbr:'EN',max:160,cars:5,body:0xf1f2e8,band:0x325693,deck:false},
  OEBB: {name:'ÖBB · Cityjet',abbr:'RE',max:160,cars:3,body:0xf3f0ec,band:0xe92735,deck:false},
  CDR: {name:'ČD · EuroCity',abbr:'EC',max:200,cars:5,body:0xdde9f0,band:0x246b9d,deck:false},
  WEST: {name:'WESTbahn · KISS',abbr:'WB',max:200,cars:4,body:0xf4f3f0,band:0x155792,deck:true},
  ECD: {name:'Eurocity Direct',abbr:'ECD',max:200,cars:5,body:0xffc31b,band:0x103b83,deck:false},
  GTW: {name:'Arriva · GTW',abbr:'RE',max:120,cars:2,body:0xf3f0e6,band:0xd4333a,deck:false},
  FLIRT: {name:'Blauwnet · FLIRT',abbr:'RS',max:140,cars:3,body:0x2d81bb,band:0x152e61,deck:false},
  LINT: {name:'Blauwnet · LINT 41',abbr:'RS',max:120,cars:2,body:0x2673b6,band:0x152e61,deck:false},
  FLIRT3: {name:'Drielandentrein',abbr:'RE',max:160,cars:3,body:0xf2ede9,band:0xc51f36,deck:false},
  RR: {name:'Keolis · RRReis',abbr:'RS',max:135,cars:2,body:0x9856ac,band:0x61d1bc,deck:false},
  QBUZZ: {name:'Qbuzz · R-net',abbr:'RS',max:130,cars:2,body:0xd13c37,band:0x474957,deck:false},
  RRA: {name:'Arriva · RRReis',abbr:'RS',max:135,cars:2,body:0x624289,band:0x3ca59a,deck:false},
  DB: {name:'DB Regio',abbr:'RB',max:140,cars:2,body:0xd23231,band:0x384a56,deck:false},
  EUROCITY: {name:'EuroCity · TRAXX + I11',abbr:'EC',max:160,cars:5,body:0xe7e8e4,band:0x284e83,deck:false},
  DBRE: {name:'DB Regio · Doppelstock',abbr:'RE',max:160,cars:4,body:0xd62930,band:0x454955,deck:true},
  VIAS: {name:'VIAS · Rhein-IJssel-Express',abbr:'RE',max:160,cars:3,body:0xecece9,band:0x374562,deck:false},
  EUROBAHN: {name:'Eurobahn · FLIRT',abbr:'RB',max:160,cars:3,body:0xf4f1df,band:0x225385,deck:false},
  TGV: {name:'TGV INOUI · Réseau',abbr:'TGV',max:300,cars:5,body:0xdde1e6,band:0x413657,deck:false},
  TGV2N: {name:'TGV INOUI · Euroduplex',abbr:'TGV',max:320,cars:5,body:0xdde0e4,band:0x403855,deck:true},
  OUIGO: {name:'OUIGO · Train Classique',abbr:'OTC',max:160,cars:5,body:0xef579b,band:0x136ba6,deck:false},
  EUROSTAR: {name:'Eurostar · e320',abbr:'EST',max:320,cars:5,body:0xe6e7ec,band:0x1b395b,deck:false},
  PBKA: {name:'Eurostar · PBKA',abbr:'EST',max:300,cars:5,body:0xa4173a,band:0x770f2a,deck:false},
  M7: {name:'NMBS · Intercity',abbr:'IC',max:200,cars:4,body:0xe8ebec,band:0x244886,deck:true},
  M6: {name:'SNCB · Intercity',abbr:'IC',max:160,cars:4,body:0xd6dbe2,band:0x284580,deck:true},
  AM08: {name:'Desiro ML',abbr:'S',max:160,cars:3,body:0xe1e7ec,band:0x2a588d,deck:false},
  AM96: {name:'SNCB · AM96',abbr:'L',max:160,cars:3,body:0xf0eeeb,band:0x1b4482,deck:false},
  MW41: {name:'Autorail · 41',abbr:'L',max:120,cars:2,body:0xe8e7df,band:0x1b5188,deck:false},
  KISS: {name:'CFL · Série 2300',abbr:'RE',max:160,cars:4,body:0xecebea,band:0xb31833,deck:true},
  CFL2400: {name:'CFL · Coradia Stream',abbr:'RB',max:160,cars:3,body:0xf0efec,band:0xbb1e38,deck:true},
  TER2N: {name:'TER 2N NG',abbr:'TER',max:160,cars:3,body:0xe1e5e7,band:0x2459a0,deck:true},
  NIGHTJET: {name:'ÖBB Nightjet',abbr:'NJ',max:140,cars:5,body:0x293c64,band:0x172842,deck:false},
  SLEEPER: {name:'European Sleeper',abbr:'ES',max:140,cars:5,body:0xe5dbbc,band:0x1c5960,deck:false},
  CARGO: {name:'Rail Cargo',abbr:'F',max:95,cars:5,body:0xb43230,band:0x414557,deck:false}
}
export type Model=keyof typeof stock
// Each reference holds the public train number, one departure minute at
// each calling point and its final arrival minute (local time, may exceed 24h).
export type Reference=number[]
export type Pattern=[number,Model,number,string,string,string,Reference[],Reference[],Record<number,string>?,string?]
const international=(additional as unknown as Pattern[]).map(p=>{
  if(!german||p[1]!=='FLIRT3')return p
  const route=p[3].replace('DAH DAW DHZ','DAH dkasz DAW dkkos DHZ')
  return Object.assign([...p] as Pattern,{3:route})
})
const extensions=new Map(international.filter(p=>p[0]<100000).map(p=>[p[0],p]))
export const patterns: Pattern[]=[
  ...(nl as Pattern[]).map(p=>extensions.get(p[0])??(p[1]==='ICE'?Object.assign([...p] as Pattern,{4:'NS International · DB'}):p)),
  [61000,'CARGO',3,'RTD DDR ZLW BD TB BTL EHV VL','Rail Cargo','F',[],[]],
  [62000,'CARGO',3,'ZD ASD UT AMF APD DV HGL ODZ','Rail Cargo','F',[],[]],
  [64000,'CARGO',2,'RSD BD TB HT NM AH ZV','Rail Cargo','F',[],[]],
  ...international.filter(p=>p[0]>100000),
  ...(german?.services??[])as Pattern[]
]

