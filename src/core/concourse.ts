import {germany} from '../data/region.ts'
import type {Station} from './network.ts'
import {islands,deckRadius,liftPhase,liftX,wellAt} from './fixtures.ts'
import {mix,smooth} from './math.ts'

// Heights are relative to the actual deck or the plaza, never sea level.
// The viewer and the corresponding lift model share the very same stop cycle.
export const mezzanine=(st:Station)=>st.tunnel&&st.code!=='BFN'&&st.code!=='DBHBF'&&st.ground-st.y>10.72
export const concourseY=(st:Station)=>mezzanine(st)?st.y+(st.ground-st.y>12?8.39:8.034):
  st.ground+(st.crossingDeck?9.37:st.deck===3?4.486:st.code==='DDH'?10.556:st.code==='DT'?.748:st.code==='SHL'?.769:st.code==='ASDM'?.19:st.code==='ASB'?.217:st.tunnel?st.country==='DE'?.193:.729:.246)

export function amsterdamCar(time:number,index:number){
  const t=time*.092+index*.301
  const f=Math.min(1,Math.max(0,(1-Math.abs((t%2)-1))*1.56-.288))
  return f*f*(3-2*f)
}
export function antwerpCar(time:number,z:number,h:number[]){
  const i=(time/9.68+(z>0?3:0))%6,j=Math.floor(i),k=j>2?5-j:j
  const a=smooth(.29,.93,i-j)
  return mix(h[k],h[k+1],j>2?1-a:a)
}
const stops=[0,1,2,3,4,3,2,1]
export function berlinCar(time:number,k:number,h:number[]){
  const phase=time/7.6+(k>0?0:3.71),i=Math.floor(phase)%8
  const t=Math.min(1,(phase%1)*1.7)
  return mix(h[stops[i]],h[stops[(i+1)%8]],t*t*(3-2*t))
}

export type Gallery='azure'|'glass'|'diamond'|'arcade'|'ring'|'tile'|'truss'|'wood'|'passage'|'civic'|'airport'|'city'|'u'|'local'
type Note=[Gallery,string,string]
const notes:Record<string,Note>={
  XATSG:['glass','站下步行街','Südtiroler Platz ↔ Schallmoos'],
  DVD:['glass','两层铁道之间','NS · Metro ↔ Stationsplein'],
  DDH:['truss','东侧接待厅','Wiener Platz · Mittelhalle'],
  DBOK:['glass','环线换乘平台','Ringbahn · Ostkreuz'],
  DBPAF:['glass','环线换乘厅','Ringbahn · Südkreuz'],
  DBWKR:['truss','环线楼梯厅','Ringbahn · Stadtbahn'],
  DBSGR:['tile','高架换乘厅','Ringbahn · Wannseebahn'],
  DFFW:['tile','西站高架站厅','S-Bahn · Kasseler Straße'],
  DABTS:['truss','高架线下通道','Bergedorf · Berliner Tor'],
  DBALE:['arcade','砖拱站厅','Alexanderplatz · Fernsehturm'],
  DBBEV:['arcade','高架桥下的站厅','Bellevue · Spree'],
  DBCHB:['tile','高架换乘通道','Stuttgarter Platz · S-Bahn'],
  DBHF:['passage','东站换乘大厅','Ostbahnhof · Stralauer Platz'],
  DBHKM:['arcade','市集拱廊','Hackescher Markt'],
  DBJB:['truss','桥头换乘厅','Spree · U8'],
  DBSAP:['arcade','高架铁道拱廊','Savignyplatz · Bleibtreustraße'],
  DBTGN:['wood','公园入口','Tiergarten · S-Bahn'],
  DBWRS:['glass','车站连廊','Warschauer Straße · U-Bahn'],
  DBZOO:['tile','动物园站厅','Hardenbergplatz · U2 · U9'],
  RTB:['glass','圆顶入口','Blaak · Markthal · Kubuswoningen'],
  BFBSM:['diamond','欧盟区换乘厅','Schuman · Métro / Metro'],
  DAHRF:['tile','市政厅入口','Harburg Rathaus · S-Bahn'],
  DFOMP:['glass','市集入口','Marktplatz · Innenstadt'],
  DKFKB:['airport','航站楼连桥','Terminal 1 · Terminal 2'],
  RTD:['wood','地面站厅','Stationsplein ↔ Provenierswijk'],
  DT:['azure','瓷蓝拱顶站厅','Centrum · Busplein → TU Delft'],
  DTCP:['glass','步行与自行车下穿通道','Tanthof ↔ TU Delft Campus'],
  ASB:['truss','高架桥下的站厅','ArenAPoort · Bijlmerplein'],
  ASDM:['tile','两线之间的门厅','Oosterspoorplein · Wijttenbachstraat'],
  ASD:['arcade','西通道与换乘厅','Centrum ↔ IJhal'],
  BFN:['arcade','拱廊站厅','Astridplein · Kievitplein'],
  DBHBF:['glass','十字中庭','Europaplatz ↔ Washingtonplatz'],
  LEDN:['truss','白色钢架长廊','Centrum ↔ LUMC · Bio Science Park'],
  HLM:['tile','彩釉砖客运通道','Stationsplein · Kennemerplein'],
  EHV:['tile','站下通廊','Centrum ↔ Neckerspoel'],
  BD:['arcade','红砖通廊','Centrum ↔ Belcrum'],
  GV:['tile','荷兰车站通道','Stationsplein ↔ Laakhaven'],
  TB:['wood','木饰面换乘通廊','Centrum ↔ Spoorzone'],
  ALM:['wood','车站广场入口','Stationsplein · Mandelaplein'],
  ASDZ:['truss','南部商务区通道','WTC · Zuidplein ↔ Gustav Mahlerplein'],
  LLS:['truss','彩色钢架站厅','Stationsplein · Stadshart'],
  RAI:['glass','会展中心通道','Europaplein · RAI'],
  SDM:['passage','换乘通道','Centrum · Metro'],
  HGL:['tile','铁路广场通道','Stationsplein · Hart van Zuid'],
  BFM:['glass','代尔河畔换乘厅','Koning Albertplein ↔ Arsenaal'],
  BFCV:['passage','南侧换乘通道','Posthoflei · Tram'],
  BFVV:['arcade','砖券通道','Stationsplein · Centrum'],
  BLB:['diamond','林荫大道入口','Luchtbal · Noorderlaan'],
  BFGSP:['truss','贯通换乘厅','Koningin Maria-Hendrikaplein · Sint-Denijslaan'],
  BFR:['tile','布鲁日站厅','Stationsplein · Sint-Michiels'],
  BFBMZ:['passage','南站国际换乘廊','Eurostar · Midi / Zuid'],
  BFBN:['arcade','北站中央大厅','Rogier · Bruxelles-Nord / Brussel-Noord'],
  BFSN:['glass','站下换乘厅','Sint-Niklaas · Stationsplein'],
  DHHB:['tile','北侧地下换乘厅','S-Bahn · Wandelhalle · Kirchenallee'],
  DAA:['truss','阿尔托纳换乘厅','S-Bahn · Paul-Nevermann-Platz'],
  DAHAR:['diamond','哈尔堡换乘厅','S-Bahn · Harburger Ring'],
  DHH:['passage','站下购物长廊','Ernst-August-Platz ↔ Raschplatz'],
  DHB:['arcade','砖拱通廊','Bahnhofsplatz ↔ Bürgerweide'],
  DKK:['glass','大教堂一侧的站厅','Dom · Bahnhofsvorplatz ↔ Breslauer Platz'],
  DEDO:['truss','进站通道','City · Nordstadt'],
  DADF:['arcade','旧站桥拱廊','Theodor-Heuss-Platz ↔ Messe'],
  DKKDT:['arcade','展馆方向通道','Kölnmesse · Deutz · LANXESS arena'],
  DNF:['tile','巴伐利亚站厅','Bahnhofplatz · Innenstadt'],
  DDM:['arcade','拱下换乘厅','Weißeritzstraße · Jahnstraße'],
  DEBO:['glass','城市换乘大厅','Kurt-Schumacher-Platz · U-Bahn'],
  DRM:['passage','换乘长廊','Willy-Brandt-Platz · Lindenhof'],
  DEE:['tile','站下通道','Innenstadt · Freiheit'],
  DKM:['diamond','莱茵区换乘厅','Europaplatz · Bahnhofstraße'],
  DDFS:['glass','进站通道','Freiberger Straße · World Trade Center Dresden'],
  SHL:['airport','Schiphol Plaza','Treinen · Arrivals · Departures'],
  BFBNL:['airport','机场铁路站厅','Terminal · Treinen / Trains'],
  DFFLU:['airport','区域铁路换乘厅','Terminal 1 · Fernbahnhof'],
  DMFHM:['airport','机场中心','Terminal 1 · MAC · Terminal 2'],
  DBFBB:['airport','航站楼下的换乘厅','Flughafen BER · Terminal 1–2'],
  DTFL:['airport','机场与展馆通道','Flughafen · Messe'],
  DAAI:['airport','机场广场入口','Airport Plaza · Terminal 1+2'],
  BFBCL:['civic','中央站检票厅','Carrefour de l’Europe · Europakruispunt'],
  BLX:['diamond','欧洲区换乘大厅','Place du Luxembourg · Europees Parlement'],
  BFBCO:['tile','国会站通道','Boulevard Pacheco · Pachecolaan'],
  HAD:['glass','玻璃楼梯厅','Zandvoortselaan · Heemstede ↔ Aerdenhout'],
  WT:['arcade','高堤下客运通道','Stationsplein · Weert'],
  DAELB:['glass','易北桥换乘层','S-Bahn · U4 · HafenCity'],
  DRLSM:['glass','城市高架通道','Berliner Platz · Rhein'],
  DDKTF:['airport','机场地下站厅','Dresden Airport · Terminal'],
  DHLGF:['airport','C 航站楼站厅','Hannover Airport · Terminal C'],
  DKDF:['airport','候机楼地下入口','Düsseldorf Airport · Terminal C'],
  DFFGG:['glass','机场商务区地下站厅','Gateway Gardens · Thea-Rasche-Straße'],
  DEDDP:['truss','多斯特菲尔德换乘层','Dorstfeld · S1 ↔ S2 / S4'],
  DEDDS:['tile','城铁通道','Dorstfeld Süd · Wittener Straße'],
  DKKCN:['tile','北侧地下通道','Chorweiler Nord · S-Bahn'],
  DLHN:['city','新城站厅','Halle-Neustadt · Neustadt Centrum'],
  DMUFG:['wood','下弗灵地下站厅','Unterföhring · Medienallee'],
  DFMT:['glass','区域列车与高速列车换乘通道','Montabaur · ICE-Park'],
  DKKR:['arcade','砖砌进站通道','Hansastraße · Kölner Straße'],
  HTN:['glass','自行车换乘大厅','Onderdoor · Fietstransferium'],
  HTNC:['tile','下沉式步行通廊','Castellum · Fietsenstalling'],
  DLL:['city','城市隧道换乘厅','Willy-Brandt-Platz · Hauptbahnhof'],
  DLLMK:['city','集市地下站厅','Markt · Altes Rathaus'],
  DMMP:['ring','玛利亚广场夹层','Rathaus · U3 · U6'],
  DMH:['ring','地下换乘厅','Hauptbahnhof · U-Bahn'],
  DMKA:['ring','地下步行街','Stachus Passagen'],
  DMIT:['ring','伊萨尔门站厅','Isartor · Deutsches Museum'],
  DMRP:['ring','地下通廊','Rosenheimer Platz · Gasteig'],
  DFF:['u','地下换乘层','S-Bahn · Hauptbahnhof'],
  DFHAU:['u','地下换乘层','Hauptwache · Zeil'],
  DFKON:['u','地下换乘层','Konstablerwache · Zeil'],
  DTS:['truss','城铁换乘层','Hauptbahnhof · Klett-Passage']
}
export function hallNote(st:Station):Note{
  if(st.code==='DEDDP'&&st.deck)return ['glass','高架站台下通道','Dorstfeld · S2 / S4 ↔ S1']
  if(notes[st.code])return notes[st.code]
  if(st.deck===1){
    const style=st.country==='BE'?'arcade':st.country==='NL'?'tile':st.state==='BY'||st.state==='BW'?'wood':
      st.state==='SN'||st.state==='TH'?'arcade':st.state==='NW'||st.state==='HE'?'truss':'local'
    return [style,'站下人行通道',st.name]
  }
  if(st.tunnel){
    if(st.code.startsWith('DB'))return ['tile','地下换乘层',st.name]
    if(st.code.startsWith('DLL'))return ['city','城市隧道站厅',st.name]
    if(st.code.startsWith('DA'))return ['diamond','地下站厅',st.name]
    if(st.code.startsWith('DT'))return ['truss','地下站厅',st.name]
    return ['u','地下站厅',st.name]
  }
  return [st.country==='NL'?'wood':st.country==='BE'?'tile':'truss','站下通道',st.name]
}
const streetLevel=new Set(['RTB','BFBSM','DAHRF','DFOMP','DKFKB'])
export const directHall=(s:Station)=>s.tunnel&&(s.code==='DT'||s.code==='SHL'||germany&&streetLevel.has(s.code))
export const hasFoyer=(s:Station)=>directHall(s)||mezzanine(s)
export const rampEnd=(s:Station)=>s.code==='DT'?3.38:s.code==='SHL'?2.192:hallNote(s)[0]==='ring'?2.73:2.363
export const rampRun=(s:Station)=>s.code==='DT'?9.92:s.code==='SHL'?11.42:10.811
export const shaftX=(s:Station)=>s.code==='DT'?-10.482:s.code==='RTB'?-6:s.code==='SHL'?-5.92:hallNote(s)[0]==='ring'?-6.84:-5.91
export const accessZones=(st:Station)=>st.code==='DT'?[-16.066]:st.code==='DKFKB'?[-7.019,7.019]:[...new Set(islands(st))]
export const gallerySpan=(st:Station)=>st.tunnelRadius(0)+(st.jonction?1.91:st.annex||st.wing?1.321:-.19)
export const floorTag=(st:Station)=>st.code==='DBHBF'?'−2 ↔ +2':st.code==='BFN'?'−2 ↔ +1':
  st.code==='DDH'?'0 ↔ 厅':st.crossingDeck||st.deck===3?'厅 ↔ +1':
  mezzanine(st)?'−2 ↔ −1':directHall(st)?'−1 ↔ 0':'0 ↔ +1'

const berlinStops=(m:Station)=>[m.lower!.y+1.046,m.ground-3.16,m.ground+.19,m.ground+3.02,m.y+1.046]
const antwerpStops=(m:Station)=>[m.lower!.y+1.046,m.wing!.y+1.046,m.ground+.149,m.y+1.046]
// The indicator follows the physical car, including individual phase
// offsets and intermediate stops. No separate timer to drift on pause.
export function liftReadout(st:Station,lane:number,time:number){
  const m=st.main,berlin=m.code==='DBHBF',antwerp=m.code==='BFN'
  const labels=berlin?['−2','−1','0','+1','+2']:antwerp?['−2','−1','0','+1']:floorTag(st).split(' ↔ ')
  const heights=berlin?berlinStops(m):antwerp?antwerpStops(m):[st.y+1.046,concourseY(st)].sort((a,b)=>a-b)
  const label=(i:number)=>labels[i]==='厅'?'站厅':labels[i]+' 层'
  const y=hallView(st,lane,true,time,0).eye-1.484
  const at=heights.findIndex(h=>Math.abs(y-h)<.019)
  if(at!==-1)return '已到 '+label(at)
  const up=hallView(st,lane,true,time+.08,0).eye>y+1.484
  const to=up?heights.findIndex(h=>h>y):heights.findLastIndex(h=>h<y)
  return (up?'↑ 上行至 ':'↓ 下行至 ')+label(Math.max(0,to))
}

// Camera coordinates use the same longitudinal axis as the procedural
// models. In a cross station the public vestibule uses the parent frame.
export function hallView(st:Station,lane:number,ride:boolean,time:number,portrait:number){
  const main=st.main,code=st.code,ground=st.ground,pi=Math.PI
  const zones=islands(st),v=zones[Math.max(0,st.platform(lane)-1)],k=v>0?1:-1
  const pose=(s:Station,u:number,z:number,h:number,a:number,t=.034,f=81)=>({
    p:s.local(u,z),eye:h+(ride?1.484:1.635),ang:Math.atan2(s.axis.z,s.axis.x)+a,
    tilt:t,fov:f+portrait*14
  })
  const top=st.y+1.046,level=concourseY(st)
  if(st.crossingDeck){
    if(ride)return pose(st,liftX,v,mix(level,top,liftPhase(st,k>0?1:0,time)),.073,-.056)
    return pose(main,-.523,-18.781,level,1.544,.065)
  }
  if(code==='DDH'){
    if(ride)return pose(main,46.771,v,mix(top,level,liftPhase(st,zones.indexOf(v),time)),pi-.135,-.064)
    return pose(main,40.71,.19,level,pi-.089,.137,87)
  }
  if(st.deck===3){
    if(ride)return pose(st,wellAt(st)+liftX,v,mix(level,top,liftPhase(st,zones.indexOf(v),time)),.155,-.039)
    return pose(st,wellAt(st)+1.215,-4.877,level,1.834,.148)
  }
  if(code==='ASD'){
    if(!ride)return pose(main,-9.639,main.rearAnnex-12.38,ground+.224,pi*.5,.014)
    const order=zones.indexOf(v)+(st===main&&main.wing?islands(main.wing).length:0)
    return pose(st,-15.81,v,mix(ground+.224,top,amsterdamCar(time,order)),pi-.13,-.059,85)
  }
  if(code==='DBHBF'){
    if(!ride)return pose(main,-7.24,1.427,ground+.19,.581,-.125,87)
    const stops=berlinStops(main)
    return pose(main,16.066*k,16.066*k,berlinCar(time,k,stops),k>0?pi+.117:.117,.041,88)
  }
  if(code==='BFN'){
    if(!ride)return pose(main,-33.997,-4.022,ground+.149,.148,-.042,84)
    const stops=antwerpStops(main)
    return pose(main,k*16.066,k*16.066,antwerpCar(time,k,stops),-k*pi*.5+.112)
  }
  if(hasFoyer(st)){
    if(ride){
      const lifts=accessZones(st),z=lifts.includes(v)?v:lifts.find(u=>Math.sign(u)===k)??lifts[0]
      return pose(st,shaftX(st),z,mix(top,level,liftPhase(st,lifts.indexOf(z),time)),.069,-.034,83)
    }
    if(code==='DKFKB')return pose(main,-3.698,-16.41,level,1.345,.033,87)
    if(code==='RTB')return pose(main,4.534,-7.812,level,-2.413,.233,88)
    if(code==='BFBSM')return pose(main,-2.321,14.257,level,-1.382,.175)
    if(code==='DAHRF'||code==='DFOMP')return pose(main,-1.216,-14.289,level,1.473,.088)
    if(code==='DT')return pose(main,1.195,-5.118,level,-pi*.5-.096,.298,87)
    if(code==='SHL')return pose(main,-1.687,13.611,level,-pi*.5+.064,.108,82)
    const bank=main.tunnel?main:st
    const radius=bank.tunnelRadius(0)
    if(hallNote(st)[0]==='ring')return pose(bank,.41,-radius+2.43,level,1.562,.087,86)
    if(code==='BFBCL')return pose(bank,-1.511,-radius+1.57,level,1.579,.069)
    return pose(bank,-.775,-radius+1.61,level,1.555,ground-level<3?-.087:.053,83)
  }
  if(ride){
    const index=[...new Set(zones)].indexOf(v)
    return pose(st,liftX,v,mix(level,top,liftPhase(st,index,time)),k*.063,-.046,76)
  }
  if(st.centreIsland)return pose(main,5.522,-11.75,level,1.914,.1,85)
  if(code==='DTCP')return pose(main,-4.148,-13.551,level,1.531,.069)
  if(code==='ASDM')return pose(main,6.012,main.rearAnnex-13.34,level,1.545,.11)
  const start=code==='DFFW'||code==='DABTS'?-deckRadius(st):main.groups.reduce((a,s)=>Math.min(a,s.annex-deckRadius(s)),0)
  if(code==='RTD')return pose(main,6.041,main.rearAnnex-12.881,level,1.531-portrait*.344,.072)
  const [style]=hallNote(st)
  const left=style==='arcade'||style==='truss'&&code!=='BFGSP'||style==='tile'&&code!=='EHV'
  const side=left?-1:1,from=st.deck===1?5.481:style==='glass'||style==='passage'?6.644:6.232
  const z=start+(st.deck===1?1.081:2.029)
  return pose(code==='DFFW'||code==='DABTS'?st:main,side*from,z,level,pi*.5-(.129+portrait*.146)*side,style==='truss'?.131:.103,83)
}
