// Optional asset preparation. Not part of the game, Vite build or CI.
import {mkdirSync,writeFileSync} from 'node:fs'
import {Network} from '../src/core/network.ts'
import {almanac} from '../src/core/almanac.ts'
import {voices,phrases,nameClip,stopName,outsideClip} from '../src/core/announcements.ts'

const net=new Network()
const script={}
const say=(key,v,text)=>{script[key]=[v,text]}
const numbers={
  nl:'nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig eenentwintig tweeëntwintig drieëntwintig vierentwintig',
  fr:'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt vingt-et-un vingt-deux vingt-trois vingt-quatre',
  de:'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig einundzwanzig zweiundzwanzig dreiundzwanzig vierundzwanzig'
}
for(const v of Object.keys(voices)){
  const lang=voices[v].slice(0,2),num=numbers[lang].split(' ')
  for(const [id,text] of Object.entries(phrases[v]))say(v+':'+id,v,text.endsWith('.')?text:text.replace(/,$/,'')+',')
  if(v==='de'){
    for(let n=25;n<=60;n++){
      const ones=n%10
      num[n]=(ones?(ones===1?'ein':num[ones])+'und':'')+['zwanzig','dreißig','vierzig','fünfzig','sechzig'][Math.floor(n/10)-2]
    }
  }else{
    const extra=lang==='nl'?['vijfendertig','drieënveertig','vierenveertig','vijfenveertig','zesenveertig','vijfenvijftig']:['trente-cinq','quarante-trois','quarante-quatre','quarante-cinq','quarante-six','cinquante-cinq']
    ;[35,43,44,45,46,55].forEach((k,i)=>num[k]=extra[i])
  }
  num.forEach((s,i)=>say(v+':'+i,v,s+'.'))
  for(const l of 'ABCDEF')say(v+':'+l,v,l+'.')
}
const full=s=>s.replace('St. Gerlach','Sint Gerlach').replace('St. Pancras Int.','Sint Pancras')
  .replace('Laan v NOI','Laan van Nieuw Oost-Indië').replace('Den Haag HS','Den Haag Hollands Spoor')
  .replace('a/d','aan den').replace('Frankfurt(Main)','Frankfurt am Main ').replace('Frankfurt(M)','Frankfurt am Main')
  .replace(/ Fernbf?$/,' Fernbahnhof').replace(/Hbf| HB$/,' Hauptbahnhof').replace(/ ?\((FR|Westf\.?|Ostfriesl)\)/,'')
  .replace(/[()]/g,' ').replace(/-/g,' ').replace(/\s+/g,' ').trim()+'.'
for(const st of net.stations){
  for(const v of Object.keys(voices)){
    const key=nameClip(st,v)
    if(!script[key])say(key,key.split(':')[0],full(stopName(st,v)))
  }
}
for(const trip of almanac(net).entries){
  const dest=trip.after.at(-1)?.name
  if(dest){
    const key=outsideClip(dest)
    if(!script[key])say(key,key.slice(0,2),full(dest))
  }
}
mkdirSync('.cache/voices',{recursive:true})
writeFileSync('.cache/voices/script.json',JSON.stringify(script,null,1))
console.log(Object.keys(script).length+' clips')
