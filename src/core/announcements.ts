import type { Station } from './network.ts'
import type { BoardEntry, Train } from './sim.ts'
import {stateCodes} from '../data/germany.ts'
import termini from '../data/de-termini.json' with {type:'json'}

export const voices={nl:'nl-NL',vl:'nl-BE',fr:'fr-FR',de:'de-DE'}
export type Voice=keyof typeof voices
const phrasesKey=(v:Voice)=>(v==='nl'||v==='vl'?'du':v)+':'
export type Sentence={voice:Voice,text:string,clips:string[]}
export type Stage='next'|'arrival'|'delay'|'halt'|'departure'|'safety'|'welcome'
export type Signal='ns'|'rotterdam'|'db'|'four'|'belgian'|'eurostar'|'lux'|'saloon'|'concourse'|'none'
export type Bulletin={zone:'cabin'|'platform',stage:Stage,chime:Signal,number:string,lines:Sentence[]}
export const stageName:Record<Stage,string>={next:'下一站',arrival:'进站',delay:'晚点',halt:'临停',departure:'发车',safety:'提醒',welcome:'欢迎乘车'}
declare const __FIELD_NC__:boolean
export const fieldNC=typeof __FIELD_NC__==='undefined'||__FIELD_NC__
const nl={
  next:'Beste reizigers, het volgende station is',arrive:'We komen aan op station',
  hello:'Beste reizigers',train:'De trein naar',ic:'De Intercity naar',spr:'De Sprinter naar',
  direct:'De Intercity direct naar',ice:'De ICE International naar',est:'De Eurostar naar',
  euro:'De EuroCity naar',ecd:'De Eurocity Direct naar',night:'De nachttrein naar',
  local:'De stoptrein naar',regio:'De sneltrein naar',tgv:'De TGV naar',
  classic:'Dames en heren',belgianic:'De IC-trein naar',belgianice:'De ICE naar',sb:'De S-trein naar',
  soon:'vertrekt zo meteen.',enter:'komt zo aan.',late:'heeft vertraging.',terminal:'Dit is het eindpunt van deze trein.',
  ready:'staat voor u klaar.',expected:'wordt hier verwacht.'
}
export const phrases={
  nl,vl:nl,
  fr:{next:'Mesdames et messieurs, prochain arrêt,',arrive:'Nous arrivons à',
    train:'Le train pour',ic:'Le train IC pour',tgv:'Le TGV pour',ter:'Le TER pour',
    est:'L’Eurostar pour',ice:'Le train ICE pour',euro:'L’EuroCity pour',
    ecd:'L’Eurocity Direct pour',night:'Le train de nuit pour',regio:'Le train régional pour',sb:'Le train S pour',
    soon:'va bientôt partir.',enter:'entre en gare.',late:'a du retard.',terminal:'Terminus de ce train.',
    ready:'est prêt au départ.',expected:'est attendu en gare.',
    welcome:'Bienvenue à bord de ce TER.',halt:'Notre train est arrêté en pleine voie. Merci de rester à bord.'},
  de:{next:'Nächster Halt,',arrive:'Wir erreichen',
    train:'Der Zug nach',ice:'Der ICE nach',regio:'Der Regionalexpress nach',local:'Die Regionalbahn nach',
    ic:'Der Intercity nach',est:'Der Eurostar nach',night:'Der Nachtzug nach',
    soon:'fährt in Kürze ab.',enter:'fährt in Kürze ein.',late:'hat Verspätung.',terminal:'Dieser Zug endet hier.',
    ready:'steht zur Abfahrt bereit.',expected:'wird hier erwartet.',
    halt:'Wir halten außerplanmäßig. Bitte bleiben Sie im Zug.',
    luggage:'Bitte vergessen Sie beim Aussteigen Ihr Gepäck nicht. Auf Wiedersehen!',
    delay:'Meine Damen und Herren, unser Zug hat voraussichtlich',minutes:'Minuten Verspätung.',hour:'über eine Stunde Verspätung.'}
}
type Stop=Pick<Station,'bilingual'|'country'|'code'|'language'|'name'|'aliases'>&{state?:string}
const originalDE=new Set('DAH DAW DHZ DELT DEMM DGR DBH DKN'.split(' '))
const germanNames:Record<string,string>={BFBMZ:'Brüssel Süd',BFBN:'Brüssel Nord',BFL:'Lüttich-Guillemins',LUX:'Luxemburg'}
// Reading out "Hbf" with a French voice sounds like three unrelated
// letters. Use the same city and station name in speech and in subtitles.
const frenchCities:Record<string,string>={Aachen:'Aix-la-Chapelle',Köln:'Cologne',München:'Munich',Trier:'Trèves',
  Saarbrücken:'Sarrebruck','Frankfurt(Main)':'Francfort-sur-le-Main','Frankfurt (Main)':'Francfort-sur-le-Main'}
export function foreignName(name:string,v:Voice){
  if(v==='fr'){
    if(/Hbf$/.test(name)){
      const city=name.replace(/ *Hbf$/,'')
      return (frenchCities[city]||city)+', gare centrale'
    }
    if(name==='London St. Pancras Int.')return 'Londres Saint-Pancras'
  }
  if(v==='nl'||v==='vl'){
    if(name==='Bruxelles-Midi')return 'Brussel-Zuid'
    if(name==='Liège-Guillemins')return 'Luik-Guillemins'
  }
  return name
}
export function localVoices(st:Stop):Voice[]{
  if(st.bilingual)return ['fr','vl']
  return [st.language==='nl'&&st.country==='BE'?'vl':st.language]
}
// Use the appropriate endonym for each half of a bilingual announcement.
// Only actual bilingual variants are translated, never a fuzzy search alias.
export function stopName(st:Stop,voice:Voice){
  if(voice==='de'&&germanNames[st.code])return germanNames[st.code]
  const alt=st.country==='BE'&&st.aliases.length&&(voice==='vl'||voice==='nl'?st.language==='fr':voice==='fr'&&st.language==='nl')
  return alt?st.aliases[0]:foreignName(st.name,voice)
}
export function nameClip(st:Stop,voice:Voice){
  // Choose the speaker of this sentence first. State banks contain German
  // readings only. Foreign destinations get a second reading at build time.
  if(voice==='de'&&(st.country==='AT'||st.country==='CH'))return 'gp:'+st.code
  if(voice==='de'&&st.country==='DE'&&st.state&&!originalDE.has(st.code)){
    const i=stateCodes.indexOf(st.state)
    if(i>=0)return 'g'+i.toString(16)+':'+st.code
  }
  if(voice==='nl'||voice==='vl')return (st.country==='BE'?'vl:':'nl:')+st.code
  return voice+':'+st.code
}
// The Netherlands-only test map treats five Benelux stops as out of bounds.
const beyondNL:Record<string,string>={
  'Bruxelles-Midi':'fr:BFBMZ','Liège-Guillemins':'fr:BFL','Emmerich':'de:DEMM','Gronau (Westf)':'de:DGR','Aachen Hbf':'de:DAH'
}
// Destinations beyond the playable boundary still appear on through trains.
export function outsideClip(name:string,voice:Voice){
  const v=voice==='vl'?'nl':voice
  if(beyondNL[name]?.startsWith(v+':'))return beyondNL[name]
  if(v==='de'&&Object.hasOwn(termini,name))return (termini as Record<string,string>)[name]
  return v+'@'+name
}
const isFrench=(op:string)=>/SNCF|TER Fluo/.test(op)
// Joint SNCF · DB services use French on board, including safety notices.
const db=(op:string)=>/\bDB\b/.test(op)&&!isFrench(op)
type Service=Pick<Train,'line'|'number'>&Partial<Pick<Train,'model'>>

function nsCall(t:Service,st:Station,arriving:boolean):Sentence|undefined{
  const sprinter=t.model==='SLT'||t.model==='SNG'
  const address=!arriving&&!sprinter
  const opening=arriving?'Station':(address?'Dames en heren, het':'Het')+' volgende station is'
  const text=opening+' '+stopName(st,'nl')+'.'
  const first=address?['nc:address']:[]
  if(sprinter&&!arriving&&st.code==='CPS')return {voice:'nl',text,clips:['nc:sprinter']}
  if(st.code==='RTD'||st.code==='RTB'){
    const clip='nc:'+(arriving?'at':'next')+st.code
    return {voice:'nl',text,clips:[...first,clip]}
  }
  // Only join recordings by the same conductor. A missing name sends
  // the complete sentence, including the greeting, to the Dutch voice.
  if(st.code!=='DT'&&st.code!=='GVC')return
  const name=st.code==='DT'?'nc:DT':'nc:cabGVC'
  return {voice:'nl',text,clips:[...first,arriving?'nc:station':'nc:next',name]}
}

export function onBoard(t:Service,st:Station,arriving=false,terminal=false):Bulletin{
  const op=t.line.operator
  const french=isFrench(op),german=db(op)||/Eurobahn|VIAS|S-Bahn/.test(op)
  const ns=op.startsWith('NS')&&!op.includes('NMBS')&&!german
  const list:Voice[]=french?['fr']:german?['de']:ns?['nl']:localVoices(st)
  const event=arriving?'arrive':'next'
  const chime=french?'four':german?'db':ns?'ns':op.includes('Eurostar')?'eurostar':
    /NMBS|SNCB/.test(op)?'belgian':op.includes('CFL')?'lux':'saloon'
  return {zone:'cabin',stage:arriving?'arrival':'next',number:t.number,chime,
    lines:list.map(voice=>{
      const take=ns&&fieldNC&&!terminal?nsCall(t,st,arriving):undefined
      if(take)return take
      const opening=phrases[voice][event],cue=phrasesKey(voice)+event
      const name=stopName(st,voice),text=opening+' '+name+(name.endsWith('.')?'':'.')
      const clips=[cue,nameClip(st,voice)]
      if(terminal)clips.push(phrasesKey(voice)+'terminal')
      return {voice,text:terminal?text+' '+phrases[voice].terminal:text,clips}
    })}
}
export function lateNotice(t:Service&Pick<Train,'delay'>):Bulletin|undefined{
  const minutes=Math.floor(t.delay/60)
  if(minutes<3||!db(t.line.operator))return
  const de=phrases.de,over=minutes>60
  const text=de.delay+' '+(over?de.hour:minutes+' '+de.minutes)
  return {zone:'cabin',stage:'delay',number:t.number,chime:'db',lines:[{voice:'de',text,clips:over?['de:delay','de:hour']:['de:delay','de:'+minutes,'de:minutes']}]}
}
// Safety messages must not include a destination, number or delay from
// another trip. Every German message uses the same voice as the stop names.
export function serviceNote(t:Service,terminal:boolean):Bulletin|undefined{
  const op=t.line.operator
  const note=(voice:Voice,clip:string,text:string):Bulletin=>({
    zone:'cabin',stage:terminal?'safety':'halt',chime:'none',number:t.number,
    lines:[{voice,clips:[clip],text}]
  })
  if(terminal){
    if(db(op))return note('de','de:luggage',phrases.de.luggage)
    if(/^NS(?: R-net)?$/.test(op))return note('nl','fx:checkOut','Reist u met de OV-chipkaart? Vergeet dan niet om uit te checken.')
  }else{
    if(isFrench(op))return fieldNC?
      note('fr','nc:halt','Notre train vient de s’arrêter inopinément. Il est susceptible de repartir d’un moment à l’autre.'):
      note('fr','fr:halt',phrases.fr.halt)
    if(db(op))return note('de','de:halt',phrases.de.halt)
  }
}
export function welcome(t:Service):Bulletin|undefined{
  if(t.model==='TER2N'&&t.number.startsWith('TER ')&&isFrench(t.line.operator))return {
    zone:'cabin',stage:'welcome',number:t.number,chime:'four',
    lines:[{voice:'fr',text:fieldNC?'L’équipe TER vous souhaite la bienvenue à bord de ce TER.':phrases.fr.welcome,
      clips:[fieldNC?'nc:ter':'fr:welcome']}]
  }
}
// Use the public category of this departure. A train can already have
// changed number at its terminus while we are reading the departure board.
const services:Record<string,string>={
  IC:'ic',SPR:'spr',ICD:'direct',ICE:'ice',EC:'euro',ECD:'ecd',EST:'est',TGV:'tgv',TER:'ter',
  NJ:'night',N:'night',ES:'night',EN:'night',RS:'local',L:'local',RB:'local',RE:'regio',
  S:'sb',FLX:'flx',RJ:'rj',RJX:'rj',ECE:'euro',FEX:'airport',MEX:'express'
}
const localGerman:Record<string,string>={sb:'Die S-Bahn nach',euro:'Der Eurocity nach',flx:'Der Flixtrain nach',
  rj:'Der Railjet nach',tgv:'Der TGV nach',express:'Der Express nach',airport:'Der Flughafenexpress nach'}

// Track assignment belongs on the departure display. A platform call needs
// only the advertised train and destination, including off-map destinations.
type Departure=Pick<BoardEntry,'number'|'to'|'headsign'>&Partial<Pick<BoardEntry,'train'|'wait'|'estimated'>>
function departureState(st:Station,row:Departure){
  const t=row.train,wait=row.wait??0
  // A returning train can already appear on this board under a new
  // number. Its previous working's delay does not belong in this call.
  if(t&&(!row.estimated||t.number===row.number)){
    const blocked=t.status==='red'||t.hold
    if(t.delay>=180&&(blocked||wait>90))return 'late'
    if(blocked)return row.estimated?'expected':'ready'
    if(row.estimated&&t.departed&&t.next===(st.main||st)&&wait<=135)return 'enter'
  }
  if(wait>150)return row.estimated?'expected':'ready'
  return 'soon'
}
export function atPlatform(st:Station,row:Departure):Bulletin{
  const be=st.country==='BE',dutch=st.country==='NL'
  const chime=st.country==='FR'?'four':be?'belgian':dutch?'rotterdam':
    st.country==='DE'?'db':st.country==='LU'?'lux':'concourse'
  const code=/^[A-Z]+/.exec(row.number)?.[0]||''
  const kind=code==='FEX'&&row.train?.line.operator.startsWith('AVG ')?'express':
    code==='S'&&st.tram?'train':services[code]||'train'
  const abroad=row.headsign!==row.to.name,end=departureState(st,row)
  return {zone:'platform',stage:'departure',chime,number:row.number,lines:localVoices(st).map(voice=>{
    const destination=abroad?foreignName(row.headsign,voice):stopName(row.to,voice)
    const name=abroad?outsideClip(row.headsign,voice):nameClip(row.to,voice)
    const bank=phrasesKey(voice)
    const words:Record<string,string>=phrases[voice]
    const local=voice==='de'&&localGerman[kind]
    const label=be&&voice==='vl'&&(kind==='ic'||kind==='ice')?'belgian'+kind:
      (local||Object.hasOwn(words,kind))?kind:'train'
    const lead=local||words[label],intro=(local?'gp:':bank)+label
    const clips=[intro,name,bank+end],tail=' '+destination+' '+words[end]
    if(dutch){
      const greeting=kind==='ic'||kind==='spr'?'classic':'hello'
      return {voice,text:words[greeting]+', '+lead[0].toLowerCase()+lead.slice(1)+tail,clips:[bank+greeting,...clips]}
    }
    return {voice,text:lead+tail,clips}
  })}
}
