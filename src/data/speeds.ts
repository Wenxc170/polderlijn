import dutch from './nl-speeds.json' with {type:'json'}
import belgian from './be-speeds.json' with {type:'json'}
/** Nominal corridor limits in km/h for the model. Temporary orders,
 * vehicle capability, braking, and signal constraints are applied later.
 * German lines carry individual speed classes in the network pack. */
const sections=new Map<string,number>()
const references=new Map<string,string>()
const regional=new Map<string,number>()
function line(limit:number,pattern:string,source='走廊模拟',slow?:number){
  const names=pattern.split(' ')
  for(let i=1;i<names.length;i++){
    const a=names[i-1],b=names[i]
    for(const key of [a+' '+b,b+' '+a]){
      sections.set(key,limit)
      references.set(key,source)
      if(slow)regional.set(key,slow)
    }
  }
}
for(const [code,limit] of Object.entries(dutch.limits))line(limit,code.replace('–',' '),'ProRail · 区间参考')
// DB InfraGO PEK Knoten München, section 2. Express pair 5503 and
// conventional pair between Augsburg-Hochzoll and Olching. The lines
// share part of the approach to Pasing after the Nordring diverges.
const augsburg='DMAHZ DMKIS DMSAF DMMR DMAHB DMHMR DMMAM DMMAG DMMA DMGLD DMESG DMOL'
line(230,augsburg,'DB 5503 · 区间参考',160)
line(200,'DMOL DMGRZ DMLO','DB 5503 · 区间参考')
line(160,'DMLO DMLW DMP','DB 5503 · 区间参考')
export function regionalSpeed(a:string,b:string){return regional.get(a+' '+b)}
// HSL-Zuid, HSL 4 and the connection from Breda into Belgium.
line(300,'HFD RTD')
line(300,'RLB BDPB BNDK BLB')
line(200,'BD BNDK')
// Lille – Halle, Leuven – Ans and the Soumagne tunnel east of Liège.
line(300,'FLE BFH')
line(300,'BFLV BANS')
line(260,'BFCH BREG')
line(160,'BFL BMGR BFCH')
line(160,'BFH BFGU BLOT BFRB')
line(160,'BFM BFSR')
line(160,'BFKI BFDF BFWA BLNK BFM')
line(160,'BFLV BFET BFEM BMRP BFTB BLEM BFZA')
line(130,'BDPB BD')

// Luxembourg ACF, DRR 2027 annexe 2A. Group successive speed changes
// into one representative value per station pair on the Nordstreck.
function cfl(n:string,v:number,path:string){line(v,path,'CFL '+n+' · 区间参考')}
cfl('1',90,'LUX LPFK LDG')
cfl('1',120,'LDG LWA LHE LLW LLNT LME')
cfl('1',110,'LME LCR LCB LSC LETT')
cfl('1',95,'LETT LMIC LGML LKBN')
cfl('1',90,'LKBN LWW LDRF LCLV LTRV')
cfl('1a',80,'LETT LDK')
cfl('1b',55,'LKBN LMKH LPAR LWT')
cfl('3',120,'LUX LCH LSWC LOE')
cfl('3',100,'LOE LMB LRS LBZ LWE LMAN LMRT LWB')
cfl('5',130,'LUX LBSR LML LMAM LCPL LKB BBLL')
cfl('6',60,'LUX LHOW')
cfl('6',120,'LHOW LBER LBT')
cfl('6a',100,'LBT LNZ LSF LES')
cfl('6b',80,'LBT LDB LDV LDC LDU')
cfl('6c',75,'LNZ LKY LTE LRU')
cfl('6f',90,'LES LBU LBL LBR LBSL LOB LDIF LNK LPT')
cfl('6j',100,'LPT LLM LRD BMH')
cfl('7',60,'LUX LHO')
cfl('7',140,'LHO LLE LDR LSW LBS LPT')

// Compressed terminal approaches, the Brussels junction and urban tunnels.
line(100,'BFBMZ BFBCK BFBCL BFBCO BFBN')
line(100,'BFO BFBMZ')
line(100,'BLB BFN BFCV')
// Match the Belgian operating-point identifiers to ERA sections. Mark
// archive-only stretches separately from the reference-day records.
for(const [key,value]of Object.entries(belgian)){
  const [v,id,year]=value
  line(+v,key.replace('–',' '),'RINF '+id+(year?' · '+year+' 存档':' · 区间参考'))
}
line(100,'ASD ASDM')
line(100,'RTD RTB')
line(120,'BREG DAH')
export function corridorSpeed(a:string,b:string){return sections.get(a+' '+b)}
export function speedSource(a:string,b:string,ref?:number,registered?:number){
  const id=a+'–'+b
  if(id==='SHL–HFD')return '机场接入 · 分段模拟'
  if(id==='LBSR–LUX')return 'CFL 5 · 分段模拟'
  if(speedZones[id])return '高速线 · 分段模拟'
  const source=references.get(a+' '+b)
  if(source)return source
  if(registered&&ref)return 'RINF · DB '+ref
  if(ref!==undefined)return ref>0?'DB '+ref+' · 分级估算':'走廊模拟'
  return ''
}

/** End fraction and nominal speed. Fractions follow Link.a → Link.b.
 * The model keeps the high-speed part of the alignment separate from
 * its turnouts and terminal approach. They apply in both directions. */
export const speedZones:Record<string,[number,number][]>={
  'LBSR–LUX':[[.774,130],[1,60]],
  'SHL–HFD':[[.24,90],[1,130]],
  'HFD–RTD':[[.052,130],[.126,200],[.811,300],[.894,220],[.963,160],[.987,100],[1,65]],
  'RLB–BDPB':[[.071,140],[.186,220],[1,300]],
  'BNDK–BLB':[[.638,300],[.844,200],[1,120]],
  'BD–BNDK':[[.1,100],[.22,160],[1,200]],
  'BFH–FLE':[[.064,160],[.884,300],[.949,220],[.982,160],[1,90]],
  'BFLV–BANS':[[.048,120],[.13,200],[.87,300],[.953,200],[1,140]],
  'BFCH–BREG':[[.26,160],[.88,260],[1,160]]
}

