import type { Station } from './network.ts'
import type { BoardEntry, Train } from './sim.ts'

export const voices={nl:'nl-NL',vl:'nl-BE',fr:'fr-FR',de:'de-DE'}
export type Voice=keyof typeof voices
export type Sentence={voice:Voice,text:string,clips:string[]}
export type Bulletin={zone:'cabin'|'platform',chime:'saloon'|'concourse'|'four',number:string,lines:Sentence[]}
const nl={next:'Beste reizigers, het volgende station is',arrive:'We komen aan op station',track:'Spoor',train:'De trein naar',safety:'Blijf achter de gele lijn.'}
export const phrases={
  nl,vl:nl,
  fr:{next:'Mesdames et messieurs, prochain arrêt,',arrive:'Nous arrivons à',track:'Voie',train:'Train à destination de',safety:'Veuillez vous éloigner du bord du quai.'},
  de:{next:'Meine Damen und Herren, nächster Halt,',arrive:'Wir erreichen',track:'Gleis',train:'Zug nach',safety:'Bitte bleiben Sie hinter der weißen Linie.',
    delay:'Meine Damen und Herren, unser Zug hat voraussichtlich',minutes:'Minuten Verspätung.',hour:'über eine Stunde Verspätung.'}
}
type Stop=Pick<Station,'bilingual'|'country'|'code'|'language'|'name'|'aliases'>
// Keep the same speaker for German through services on the Dutch and
// Belgian sides of the border. The timetable keeps its original names.
const germanCalls=new Set('BFN BFBNL BFLV BFL ES ESE GBR ASD HVS AMF APD DV HGL UT AH LUX LSWC LWB VL ZV ODZ BFBMZ BFBN'.split(' '))
const germanNames:Record<string,string>={BFBMZ:'Brüssel Süd',BFBN:'Brüssel Nord',BFL:'Lüttich-Guillemins',LUX:'Luxemburg'}
export function localVoices(st:Stop):Voice[]{
  if(st.bilingual)return ['fr','vl']
  return [st.language==='nl'&&st.country==='BE'?'vl':st.language]
}
// Use the appropriate endonym for each half of a bilingual announcement.
// Only actual bilingual variants are translated, never a fuzzy search alias.
export function stopName(st:Stop,voice:Voice){
  if(voice==='de'&&germanNames[st.code])return germanNames[st.code]
  const alt=st.country==='BE'&&st.aliases.length&&(voice==='vl'||voice==='nl'?st.language==='fr':voice==='fr'&&st.language==='nl')
  return alt?st.aliases[0]:st.name
}
export function nameClip(st:Stop,voice:Voice){
  if(voice==='de'&&germanCalls.has(st.code))return 'de:'+st.code
  if(st.bilingual&&voice!=='de')return (voice==='nl'?'vl':voice)+':'+st.code
  const primary=localVoices(st).find(v=>stopName(st,v)===st.name)||localVoices(st)[0]
  const v=stopName(st,voice)===st.name?primary:voice==='fr'?'fr':'vl'
  return v+':'+st.code
}
// The Netherlands-only test map treats five Benelux stops as out of bounds.
const beyondNL:Record<string,string>={
  'Bruxelles-Midi':'fr:BFBMZ','Liège-Guillemins':'fr:BFL','Emmerich':'de:DEMM','Gronau (Westf)':'de:DGR','Aachen Hbf':'de:DAH'
}
// Destinations beyond the playable boundary still appear on through trains.
export function outsideClip(name:string){
  if(beyondNL[name])return beyondNL[name]
  const v=/Hbf|Frankfurt|Berlin|Hamm |Trier|Leer |Köln|Zürich/.test(name)?'de':name.startsWith('London')?'nl':'fr'
  return v+'@'+name
}
export function onBoard(t:Pick<Train,'line'|'number'>,st:Station,arriving=false):Bulletin{
  const op=t.line.operator
  const french=op.includes('SNCF')||op.includes('TER Fluo')
  const german=/\bDB\b|Eurobahn|VIAS/.test(op)
  const ns=op.startsWith('NS')&&!op.includes('NMBS')
  const list:Voice[]=french?['fr']:german?['de']:ns?['nl']:localVoices(st)
  const event=arriving?'arrive':'next'
  return {zone:'cabin',number:t.number,chime:french?'four':'saloon',
    lines:list.map(voice=>({voice,text:phrases[voice][event]+' '+stopName(st,voice)+'.',clips:[voice+':'+event,nameClip(st,voice)]}))}
}
export function lateNotice(t:Pick<Train,'line'|'number'|'delay'>):Bulletin|undefined{
  const minutes=Math.floor(t.delay/60)
  if(minutes<3||!(/\bDB\b/.test(t.line.operator)))return
  const de=phrases.de,over=minutes>60
  const text=de.delay+' '+(over?de.hour:minutes+' '+de.minutes)
  return {zone:'cabin',number:t.number,chime:'saloon',lines:[{voice:'de',text,clips:over?['de:delay','de:hour']:['de:delay','de:'+minutes,'de:minutes']}]}
}
export function atPlatform(st:Station,row?:BoardEntry):Bulletin{
  return {zone:'platform',chime:st.country==='FR'?'four':'concourse',number:row?.number||'',lines:localVoices(st).map(voice=>{
    const words=phrases[voice],key=voice+':'
    if(!row)return {voice,text:words.safety,clips:[key+'safety']}
    // Provisional faces and unresolved pairs must not sound like assignments.
    const track=/^(\d+|[A-F])([ab])?(?: |$)/.exec(row.road)
    const clips:string[]=[]
    let text=''
    if(track){
      text=words.track+' '+row.road+'. '
      clips.push(key+'track',key+track[1])
      if(track[2])clips.push(key+track[2].toUpperCase())
    }
    const abroad=row.headsign!==row.to.name
    text+=words.train+' '+(abroad?row.headsign:stopName(row.to,voice))+'.'
    clips.push(key+'train',abroad?outsideClip(row.headsign):nameClip(row.to,voice))
    return {voice,text,clips}
  })}
}
