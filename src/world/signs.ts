import { clock, HHMMSS, TAU } from '../core/math.ts'
import { destinationName, displayTrack, stationName, type Departure } from '../core/departures.ts'
import type { Station } from '../core/network.ts'
import {haltName,compactDisplay,boardLocation,namePanels} from '../core/fixtures.ts'
import { labelTexture } from './kit.ts'

type Ctx=CanvasRenderingContext2D
const white='#f5fcff',light='#cbe7ff',navy='#0b2251',dark='#111822'
const box=(g:Ctx,c:string,x:number,y:number,w:number,h:number)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
function text(g:Ctx,value:string,x:number,y:number,w:number,size:number,col=white,weight=600,align:CanvasTextAlign='left'){
  g.fillStyle=col;g.textAlign=align;g.textBaseline='middle'
  g.font=weight+' '+size+'px "Arial",sans-serif'
  g.fillText(value,x,y+size*.038,w)
}
function frame(g:Ctx,x:number,y:number,w:number,h:number,r:number,c:string,stroke?:string,sw=3){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
  if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke()}
}
const circle=(g:Ctx,x:number,y:number,r:number,col:string)=>{
  g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
}
function db(g:Ctx,x:number,y:number,w:number){
  frame(g,x,y,w,w*.695,w*.105,white)
  frame(g,x+3,y+3,w-6,w*.695-6,w*.09,white,'#d41121',w*.062)
  text(g,'DB',x+w/2,y+w*.343,w*.768,w*.556,'#d41121',900,'center')
}
function bel(g:Ctx,x:number,y:number,r:number){
  g.strokeStyle=white;g.lineWidth=r*.12;g.beginPath();g.ellipse(x,y,r*1.41,r,0,0,TAU);g.stroke()
  text(g,'B',x,y,r*1.6,r*2.01,white,800,'center')
}
export function stationPanel(st:Station){
  const be=st.country==='BE',de=st.country==='DE'||st.code==='XCHBB',lu=st.country==='LU',fr=st.country==='FR'
  const alpine=!de&&(st.country==='CH'||st.country==='AT')
  const {dual,legend,width,height}=namePanels(st)
  const color=st.tram?0x424f53:lu?0xd08818:be?0x121e44:de||alpine?0x0c2252:0x174889
  const texture=labelTexture(1024,Math.round(height*1024/width),g=>{
    const h=g.canvas.height
    if(st.tram){
      box(g,'#f8faf7',0,0,1024,h)
      const x=Math.min(93,h*.49)
      circle(g,x,h*.47,x*.84,'#0b6939')
      circle(g,x,h*.47,x*.702,'#ffde31')
      text(g,'H',x,h*.457,x*1.22,x*1.21,'#0b6939',900,'center')
      text(g,legend[0],x*2+13,h*.435,978-x*2,h*.588,'#1c2e40',700)
      box(g,st.state==='SN'?'#2879bd':'#bf2636',0,h*.907,1024,h)
    }else if(lu){
      frame(g,1,1,1022,h-2,h*.147,'#fffdf0','#ca8f29',7)
      g.letterSpacing='4px'
      text(g,st.name.toLocaleUpperCase('fr'),512,h*.504,890,h*.745,'#0e5792',700,'center')
    }else if(be){
      frame(g,1,1,1022,h-2,h*.095,'#0d2154')
      frame(g,h*.06,h*.06,1024-h*.12,h*.88,h*.065,'#0d2154',white,h*.039)
      g.letterSpacing='2.4px'
      legend.forEach((s,i)=>text(g,s.toUpperCase(),512,h*(dual?(.306+i*.39):.504),936,h*(dual?.423:.746),white,700,'center'))
    }else if(alpine){
      box(g,st.country==='CH'?'#003064':'#122b56',0,0,1024,h)
      text(g,st.name,512,h*.5,969,h*.708,white,st.country==='CH'?600:500,'center')
    }else{
      box(g,de?'#0b2155':fr?'#26396d':'#17458b',0,0,1024,h)
      const title=st.name.replace(/\s*\(tief\)$/,'')
      text(g,title,fr?586:512,h*.49,fr?818:950,h*(de?.714:.67),white,de?500:700,'center')
      if(fr){
        frame(g,18,h*.22,138,h*.56,10,'#be155e')
        text(g,'SNCF',86,h*.5,120,h*.34,white,800,'center')
      }
    }
  })
  return {width,height,color,texture}
}

export function clockFace(g:Ctx,x:number,y:number,r:number,t:number,ink=dark,second=true){
  g.save();g.translate(x,y);g.scale(r/100,r/100)
  circle(g,0,0,100,'#f7faf5')
  for(let j=0;j<60;j++){
    const m=j%5===0,w=m?7:2.3
    box(g,ink,-w*.5,-95,w,m?22:8)
    g.rotate(TAU/60)
  }
  for(const [span,w,l] of [[43200,10,55],[3600,7,82]]){
    g.save();g.rotate(TAU*(t%span)/span)
    box(g,ink,-w*.5,-l,w,l+19);g.restore()
  }
  if(second){
    g.rotate(TAU*(t%60)/60);box(g,'#b02a31',-1.32,-86,2.64,111)
    circle(g,0,-57,9,'#b02a31');circle(g,0,-57,6,white)
  }
  circle(g,0,0,5.9,ink);g.restore()
}
function sPill(g:Ctx,line:string,x:number,y:number,w:number,h:number,st:Station){
  const colors:Record<string,string>=st.state==='HH'?{S1:'#008b47',S2:'#c42643',S3:'#574898',S5:'#009ac5'}:
    {S1:'#cd4e9a',S2:'#168568',S25:'#148765',S26:'#118273',S3:'#146ab8',S41:'#9e4244',S42:'#c66737',
      S45:'#b1693c',S46:'#b1693c',S47:'#b1693c',S5:'#e06117',S7:'#7960ac',S8:'#55973c',S9:'#9c2647'}
  const col=(st.state==='HH'||st.state==='BE')&&colors[line]||'#087c4e'
  frame(g,x,y,w,h,h*.49,col,'#a3cae6',2.1)
  text(g,line.replace(/^S(\d)/,'S $1'),x+w/2,y+h*.48,w*.86,h*.83,white,700,'center')
}
const via=(d:Departure,lang:string,n=3)=>d.via.slice(0,d.headsign===d.to.name?-1:undefined).slice(0,n).map(s=>stationName(s,lang))
function dbVia(d:Departure,st:Station){
  const home=st.name.split(/[ -]/)[0]
  const next=via(d,'de',2).map(s=>s.replace(home+' ','').replace(home+'-','').replace(' Hauptbahnhof',' Hbf'))
  return next.join(' – ').length<21?next.join(' – '):next[0]||''
}
const digits=(s:string)=>s.split(' ').at(-1)||''
const short=(d:Departure)=>/^(S|RE|RB|MEX|RS|RT|IRE|A)\s*\d/.test(d.line)?d.line:d.number
function consist(g:Ctx,d:Departure,x:number,y:number,width:number,h:number,lu=false){
  // Actual *model* car count, with no invented future composition.
  if(!d.cars)return
  const count=d.cars,reverse=d.dir<0,step=Math.min(width/count,h*(lu?1.55:2.64))
  const start=x+(width-step*count)/2
  for(let i=0;i<count;i++){
    const a=start+step*i
    const coach=reverse?count-i:i+1
    const front=coach===1,cab=i===0||i===count-1
    const first=front&&!lu&&/^(ICE|IC|EC|TGV)/.test(d.number)
    frame(g,a+1,y,step-3,h,cab?h*.32:1,first?light:lu?'#075bcc':'#113c83',light,2.5)
    if(lu&&d.deck){
      box(g,light,a+2,y+h*.485,step-6,2)
      for(const k of [.247,.75])text(g,front?'1  2':'2',a+step*.5,y+h*k,step-9,h*.46,white,500,'center')
    }else text(g,lu?front?'1  2':'2':String(coach),a+step*.5,y+h*.508,step-8,h*.8,first?navy:white,600,'center')
    if(!lu)text(g,'ABCDEFGH'[i]||'',a+step*.5,y-h*.48,step,h*.715,light,400,'center')
    else if(i%2===0){
      const cx=a+step*.5,cy=y+h+18
      for(const side of [-1,1]){circle(g,cx+side*10,cy,7,white);circle(g,cx+side*10,cy,5,'#055fcc')}
      g.beginPath();g.moveTo(cx-10,cy);g.lineTo(cx-2,cy-11);g.lineTo(cx+10,cy);g.lineTo(cx,cy);g.closePath()
      g.lineWidth=2;g.strokeStyle=white;g.stroke()
    }
  }
  if(d.dir)text(g,reverse?'←':'→',reverse?start-34:start+step*count+28,y+h*.348,57,h*1.43,white,500,'center')
}
const timeLeft=(d:Departure)=>d.wait<40?'jetzt':Math.ceil(d.wait/60)+' Min'
function germanPlatform(g:Ctx,st:Station,rows:Departure[],t:number){
  const d=rows[0],sBahn=d&&/^S\s*\d/.test(d.line),blue='#0755a2'
  if(st.tram){
    const amber='#ffb637'
    box(g,'#161f22',0,0,1024,212)
    text(g,haltName(st.name),26,64,964,73,amber,700)
    text(g,st.tramLines,26,153,964,58,'#f7d889',600)
    return
  }
  if(compactDisplay(st)&&!sBahn){
    // Two at-a-glance lines at a rural German halt.
    box(g,'#06152e',0,0,1024,212)
    if(!d){
      text(g,st.name,21,64,974,71,white,500)
      text(g,'Keine Abfahrt',21,154,825,49,light,400)
      return
    }
    text(g,d.scheduled,14,58,187,71,white,500)
    text(g,short(d),228,58,187,58,light,600)
    text(g,d.headsign,434,58,573,58,white,500)
    if(d.changed||d.late){
      text(g,d.changed?'Gleisänderung · Gleis '+displayTrack(d.track):'Heute ca. '+d.expected+' Uhr',16,161,990,53,'#ffdc85',500)
    }else if(rows[1]){
      const q=rows[1]
      text(g,q.expected+'    '+short(q)+'   '+q.headsign,16,161,988,53,white,400)
    }else text(g,dbVia(d,st)||st.name,16,161,984,53,light,400)
    return
  }
  if(compactDisplay(st))g.scale(1,212/320)
  box(g,sBahn?'#061f4a':blue,0,0,1024,320)
  if(!d){
    text(g,st.name,35,138,819,79)
    text(g,'Keine Abfahrt',37,237,700,53,light,400);db(g,878,40,108)
  }else if(sBahn){
    sPill(g,d.line,16,34,115,56,st)
    text(g,d.headsign,145,64,435,66)
    text(g,d.wait<40?'jetzt':'in '+timeLeft(d),145,142,419,56,d.late?light:white,500)
    if(d.via.length>1){
      text(g,'Via',18,219,166,27,white,600)
      text(g,dbVia(d,st),18,273,282,34,white,400)
    }
    if(d.cars)text(g,'Zuglänge',325,209,221,24)
    consist(g,d,344,257,186,26)
    box(g,'#92b1d3',592,0,2,320);box(g,'#92b1d3',593,172,431,2)
    text(g,clock(t)+' Uhr',1005,20,288,30,white,500,'right')
    for(const [i,q] of rows.slice(1,3).entries()){
      const y=102+i*142
      if(/^S\d/.test(q.line))sPill(g,q.line,607,y-18,88,39,st)
      else text(g,short(q),607,y,88,30)
      text(g,q.headsign,708,y,185,41)
      text(g,q.wait>3600?q.expected:timeLeft(q),1007,y,99,40,white,400,'right')
    }
  }else{
    box(g,'#062150',0,143,1024,13);box(g,'#114582',219,0,3,143)
    text(g,short(d),15,36,192,43,white,500)
    text(g,d.scheduled,14,99,190,67)
    const w=d.late?577:757
    const route=via(d,'de').map(s=>s.replace(st.name.split(' ')[0]+' ','')).join(' – ')
    text(g,route.length>46?dbVia(d,st):route,247,36,w,37,white,400)
    text(g,d.headsign,244,99,w,69)
    if(d.late){
      box(g,white,842,43,168,68)
      text(g,d.expected,926,77,153,49,navy,700,'center')
    }
    consist(g,d,95,185,834,33)
    if(!d.cars)text(g,d.number===short(d)?'':d.number,28,191,360,30,light)
    box(g,light,0,229,1024,2)
    for(const [i,q] of rows.slice(1,3).entries()){
      const y=253+i*43
      text(g,q.scheduled,35,y,107,36,white,400)
      if(q.late){box(g,white,152,y-18,105,39);text(g,q.expected,156,y,96,33,navy)}
      text(g,short(q),277,y,166,35,white,500)
      text(g,q.headsign,455,y,545,36,white,500)
    }
  }
}

function cflPlatform(g:Ctx,st:Station,rows:Departure[],t:number){
  // AURIS. A deep bezel separates the 16:9 TFT from the enamel Voie panel.
  const d=rows[0]
  box(g,'#075fd7',0,0,1024,576)
  box(g,'#063692',766,0,258,94)
  text(g,HHMMSS(t),897,46,241,53,white,400,'center')
  if(!d){
    text(g,st.name,27,208,966,85)
    text(g,'Pas de départ',28,330,968,67,white,400);return
  }
  text(g,d.scheduled,17,48,213,76)
  if(d.late){
    frame(g,269,11,214,78,5,white)
    text(g,d.expected,376,54,199,66,navy,700,'center')
  }
  text(g,d.line,701,33,118,55,white,500,'center')
  if(d.number!==d.line)text(g,digits(d.number),701,77,141,31,white,500,'center')
  const list=via(d,'fr',6),name=destinationName(d,'fr')
  const w=Math.min(name.length*42+44,list.length?674:977)
  text(g,name,17,165,w,84)
  if(list.length>2)text(g,'via '+list[0],w+32,170,972-w,39)
  text(g,list.join(' • '),18,291,982,48,white,400)
  if(d.cars){
    consist(g,d,150,382,724,66,true)
    box(g,white,230,537,560,3)
    for(let i=0;i<4;i++){
      const x=253+164*i
      box(g,'#033887',x-19,521,37,35)
      text(g,(d.dir>0?'DCBA':'ABCD')[i],x,539,32,27,white,500,'center')
    }
  }else if(rows[1]){
    const next=rows[1]
    box(g,'#093d98',0,467,1024,110)
    text(g,'Ensuite',22,520,187,43,light,400)
    text(g,next.scheduled,236,521,170,53)
    text(g,destinationName(next,'fr'),432,520,562,53)
  }
}
function belgianPlatform(g:Ctx,st:Station,rows:Departure[],t:number,language:string){
  const d=rows[0],nl=language==='nl',de=language==='de'
  const title=de?'Abfahrt':nl?'Vertrek':'Départ'
  box(g,'#0b1824',0,0,1024,512)
  text(g,clock(t),23,42,180,51,white,500)
  text(g,title,657,42,436,45,white,600,'right')
  bel(g,956,40,29)
  if(!d){
    text(g,stationName(st,language),26,232,945,77)
    text(g,de?'Keine Abfahrt':nl?'Geen vertrek':'Pas de départ',27,338,819,48,light);return
  }
  box(g,'#047cbc',0,86,1024,237)
  text(g,d.scheduled,19,141,211,70)
  if(d.late){
    frame(g,250,105,140,62,4,'#d23531')
    text(g,'+'+d.late+'′',321,136,122,46,white,700,'center')
    text(g,d.expected,410,137,185,52)
  }
  text(g,d.line,848,138,212,54,white,600,'right')
  text(g,displayTrack(d.track),1006,138,128,56,white,700,'right')
  text(g,destinationName(d,language),18,224,983,78)
  const line=via(d,language,5)
  if(line.length)text(g,(nl?'via ':de?'über ':'via ')+line.join(' · '),20,294,985,35,white,400)
  for(const [i,q] of rows.slice(1,3).entries()){
    const y=329+92*i
    box(g,i?'#006caa':'#064879',0,y,1024,87)
    text(g,q.expected,18,y+42,152,49)
    text(g,destinationName(q,language),184,y+43,500,52)
    text(g,q.line,708,y+42,184,43)
    text(g,displayTrack(q.track),1007,y+42,91,45,white,600,'right')
  }
}
function defaultPlatform(g:Ctx,st:Station,d:Departure|undefined,t:number,lang:string){
  const fr=lang==='fr'
  const blue=fr?'#203c67':'#123875'
  box(g,blue,0,0,1024,256)
  box(g,fr?'#c92762':'#ffc910',0,0,1024,9)
  text(g,fr?'Voie':'Spoor',101,51,177,44,white,500,'center')
  text(g,displayTrack(d?.track||''),101,159,181,126,white,700,'center')
  box(g,'#fffef6',200,19,595,224)
  if(d){
    text(g,d.scheduled,222,70,183,61,blue)
    text(g,d.line==='IC'?'Intercity':d.line==='SPR'?'Sprinter':d.line,427,70,d.late?231:340,50,blue)
    text(g,destinationName(d,lang),222,144,551,70,blue)
    text(g,via(d,lang).join(' · '),224,211,548,37,blue,400)
    if(d.late)text(g,'+'+d.late,773,72,85,38,'#bd1835',700,'right')
  }else{
    text(g,st.name,221,98,551,64,blue)
    text(g,fr?'Pas de départ':'Geen vertrek',224,183,544,44,blue,400)
  }
  clockFace(g,908,131,99,t,blue,false)
}
// The cross-border services only publish a track once assigned. Do not
// display the first road of the inventory as though it were scheduled.
function alpinePlatform(g:Ctx,st:Station,d:Departure|undefined,t:number){
  const at=st.country==='AT',blue=at?'#132956':'#052c5b',accent=at?'#d51e33':'#235892'
  box(g,blue,0,0,1024,256)
  box(g,accent,0,0,1024,10)
  box(g,at?'#244273':'#16467e',0,10,189,246)
  text(g,at?'Bahnsteig':'Gleis',94,56,163,39,white,500,'center')
  text(g,displayTrack(d?.track||''),94,155,162,120,white,700,'center')
  if(d){
    text(g,d.scheduled,213,59,174,62)
    const late=d.late>0
    if(late){
      box(g,white,407,31,117,55)
      text(g,d.expected,465,59,107,39,blue,600,'center')
    }
    text(g,short(d),774,58,late?234:341,49,white,600,'right')
    text(g,destinationName(d,'de'),212,137,559,65)
    const route=via(d,'de').join(' – ')
    text(g,d.changed?'Gleisänderung':route,213,213,562,40,d.changed?'#ffe698':light,500)
  }else{
    text(g,st.name,213,94,556,60)
    text(g,'Keine Abfahrt',216,179,556,43,light,500)
  }
  clockFace(g,904,133,96,t,dark,false)
}
export const languageAt=(st:Station,t:number)=>st.bilingual?(Math.floor(t/9)%2?'fr':'nl'):st.language
export function paintPlatform(g:Ctx,st:Station,rows:Departure[],t:number,odd:boolean){
  const lang=languageAt(st,t),c=st.country
  g.save()
  if(rows[0]?.terminal&&['BE','DE','LU','CH','AT'].includes(c)){
    const h=boardLocation(st).height
    const color=lang==='de'?'#0a2860':c==='LU'?'#073492':'#0968aa'
    const alert=c==='DE'||lang==='de'?'Bitte nicht einsteigen':lang==='nl'?'Niet instappen':'Ne pas monter'
    box(g,color,0,0,1024,h)
    box(g,c==='BE'?dark:navy,0,0,1024,h*.31)
    text(g,rows[0].number,30,h*.156,286,Math.min(60,h*.216))
    text(g,stationName(st,lang),988,h*.156,649,Math.min(60,h*.216),white,500,'right')
    text(g,alert,512,h*.649,953,Math.min(124,h*.362),white,600,'center')
  }
  else if(c==='DE')germanPlatform(g,st,rows,t)
  else if(st.code==='XCHBB'){g.scale(1,.8);germanPlatform(g,st,rows,t)}
  else if(c==='CH'||c==='AT')alpinePlatform(g,st,rows[0],t)
  else if(c==='LU')cflPlatform(g,st,rows,t)
  else if(c==='BE')belgianPlatform(g,st,rows,t,lang)
  else defaultPlatform(g,st,rows[0],t,lang)
  g.restore()
  if(odd){
    const h=boardLocation(st).height
    box(g,'#0b1727',0,0,1024,h)
    text(g,'03:17',33,h*.51,271,98,'#ffe6ad')
    text(g,lang==='de'?'Gleis 0':lang==='fr'?'Voie 0':'Perron 0',405,h*.51,559,99,'#ffe6ad')
  }
}

function auris(g:Ctx,st:Station,rows:Departure[],t:number,odd:boolean){
  // Full enamel surround. Include the intercom face and inset speaker on
  // the same atlas page so two-sided signs don't multiply draw calls.
  const finish=g.createLinearGradient(0,0,736,0)
  finish.addColorStop(0,'#142f80');finish.addColorStop(.22,'#163b9d')
  finish.addColorStop(.91,'#284291');finish.addColorStop(1,'#122b74')
  g.fillStyle=finish;g.fillRect(0,0,736,1536)
  g.save();g.transform(1,0,-.38,1,198,64)
  text(g,'CFL',8,31,217,88,'#edf4ff',900)
  for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(197,15+j*12);g.lineTo(239,15+j*12)
    g.lineTo(279,48+j*12);g.lineTo(333,48+j*12)
    g.strokeStyle=white;g.lineWidth=8;g.stroke()
  }
  g.restore()
  frame(g,39,204,658,1089,10,'#10141f','#758598',4)
  box(g,'#0835af',51,217,634,1058)
  box(g,'#052692',51,217,634,83)
  text(g,'Départ / Abfahrt',68,258,440,45)
  text(g,clock(t),666,258,161,43,white,500,'right')
  for(const [i,d] of rows.slice(0,10).entries()){
    const y=302+i*91
    const track=displayTrack(d.track)
    if(i%2)box(g,'#0c40be',51,y,634,91)
    box(g,'#a2c7fa',51,y,634,2)
    text(g,d.scheduled,65,y+23,100,37)
    const plate=d.line.startsWith('RE')?'#bde279':d.line.startsWith('RB')?'#91d3fe':'#f8bf58'
    box(g,plate,67,y+49,94,32)
    text(g,d.line,114,y+65,83,26,navy,700,'center')
    text(g,destinationName(d,'fr'),184,y+25,d.late?276:372,37)
    const list=via(d,'fr',3)
    const key=list.length?list.join(' · '):d.number===d.line?'':d.number
    text(g,key,185,y+64,446,26,'#cedfff',400)
    if(d.late){
      box(g,white,471,y+6,94,38)
      text(g,d.expected,518,y+25,90,31,navy,600,'center')
    }
    if(d.changed)box(g,white,577,y+6,94,38)
    text(g,track,661,y+23,80,35,d.changed?navy:white,600,'right')
  }
  if(!rows.length)text(g,st.name,368,694,559,57,white,500,'center')
  const soon=rows.find(r=>r.changed||r.late>1)
  box(g,'#ffe139',51,1215,634,60)
  text(g,odd?'03:17     Voie 0':soon?soon.number+'  ·  '+(soon.changed?'Voie '+displayTrack(soon.track):'Retard +'+soon.late+' min'):
    st.name+'   ·   Information voyageurs',68,1243,600,30,'#141e38',600)
  for(const [r,c] of [[43,'#182851'],[39,'#f0e964'],[34,'#40b665'],[25,'#fefff1']] as const)circle(g,366,1387,r,c)
  text(g,'i',366,1387,30,41,navy,800,'center')
  circle(g,569,1387,63,'#1a2641');circle(g,569,1387,57,'#9ca3a8')
  for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)if(a*a+b*b<39)circle(g,569+8*a,1387+8*b,2.58,'#363c4c')
}

// Station-wide departures. The model's small repeaters share this canvas.
export function paintHall(g:Ctx,st:Station,rows:Departure[],t:number,odd:boolean){
  if(st.tram){
    box(g,'#202d31',0,0,1024,384)
    box(g,'#ffd139',0,0,1024,18)
    text(g,haltName(st.name),42,104,938,84,white,700)
    text(g,'Linien',44,210,248,48,'#d7e5e3',500)
    text(g,st.tramLines,41,298,934,76,'#ffd139',700)
    return
  }
  const be=st.country==='BE',lu=st.country==='LU',de=st.country==='DE'||st.code==='XCHBB',nl=st.country==='NL'
  if(lu)return auris(g,st,rows,t,odd)
  const lang=languageAt(st,t),fr=lang==='fr',du=lang==='nl'
  const titles=lang==='de'?'Abfahrt':fr?'Départs':'Vertrek'
  const flap=['BFBMZ','BFBCL','BFGSP','BFN'].includes(st.code)
  const bg=de?'#0a2252':lu?'#0545af':be?'#053974':'#123568'
  box(g,flap?'#111512':bg,0,0,1024,384)
  if(flap){
    text(g,du?'TIJD    BESTEMMING':'HEURE    DESTINATION',17,36,513,29,'#cfcec4',400)
    text(g,titles.toUpperCase(),529,36,221,35,white,500,'center')
    text(g,du?'TREIN     SPOOR   INFO':'TRAIN      VOIE    INFO',700,36,310,28,'#cfcec4',400)
    for(const [i,d] of rows.slice(0,6).entries()){
      const y=63+i*53,led='#fbec65'
      box(g,'#302911',12,y,685,49);box(g,'#1d3515',700,y,220,49);box(g,'#431914',910,y,104,49)
      g.textBaseline='middle'
      g.textAlign='left';g.font='bold 42px Consolas, monospace';g.fillStyle=led
      g.fillText(d.scheduled,18,y+26,123)
      g.fillText(destinationName(d,lang),168,y+26,505)
      g.fillText(d.line,710,y+26,119)
      g.fillText(displayTrack(d.track),847,y+26,55)
      if(d.late){g.fillStyle='#ff9462';g.fillText('+'+d.late,918,y+26,89)}
      for(let j=0;j<40;j++)box(g,'#0b0e0d70',12+j*25.2,y,2,52)
      box(g,'#090d1650',12,y+24,1000,1.6)
    }
  }else{
    const rowsShown=nl?3:5
    const hh=nl?72:de?84:62,ht=(384-hh)/rowsShown
    const head=nl?navy:white
    box(g,nl?'#ffcc18':de?'#0b2657':be?'#058cd3':st.country==='CH'?'#044987':st.country==='AT'?'#bc1730':'#a2285d',0,0,1024,hh)
    text(g,clock(t),19,31,172,45,head,500)
    text(g,de?'Abfahrt   Departure':lu?'Départs   Departures':titles,511,32,540,de?36:47,head,600,'center')
    if(be)bel(g,970,30,25)
    if(!de&&lang==='de')text(g,st.country==='AT'?'Bahnsteig':'Gleis',961,37,107,26,white,500,'center')
    if(de){
      db(g,939,8,65)
      for(const [x,k] of [[16,'Zeit'],[224,'Zug'],[397,'Über'],[650,'Ziel'],[924,'Gleis']] as const)
        text(g,k,x,69,93,23,light,400)
    }
    for(const [i,d] of rows.slice(0,rowsShown).entries()){
      const y=hh+i*ht,m=y+ht/2
      if(i%2)box(g,be?'#07467e':lu?'#0a5ec0':'#143670',0,y,1024,ht)
      box(g,'#8db4ea',0,y,1024,2.1)
      text(g,d.scheduled,17,m,nl?172:112,nl?55:40)
      if(nl){
        text(g,destinationName(d,lang),200,m,534,58)
        text(g,d.line,757,m,137,43)
        box(g,white,906,y+11,99,ht-19)
        text(g,displayTrack(d.track),955,m,90,53,navy,700,'center')
      }else{
        if(d.late){
          box(g,be?'#db3839':white,139,y+7,be?110:79,ht-13)
          text(g,be?'+'+d.late+'′':d.expected,be?194:179,m,be?101:73,35,be?white:navy,600,'center')
        }
        if(de){
          frame(g,226,y+7,154,ht-14,4,'#103060',light,2)
          text(g,short(d),303,m,140,34,white,600,'center')
          text(g,dbVia(d,st),397,m,236,30,light,400)
          text(g,d.headsign,650,m,260,38)
        }else{
          text(g,destinationName(d,lang),263,m,445,44,be?'#ffdc4a':white)
          text(g,d.line,743,m,163,37)
        }
        if(d.changed)box(g,white,923,y+6,89,ht-12)
        text(g,displayTrack(d.track),967,m,85,43,d.changed?navy:white,700,'center')
      }
    }
  }
  if(!rows.length)text(g,stationName(st,lang),512,222,954,73,white,600,'center')
  if(odd){
    box(g,dark,0,82,1024,82)
    text(g,'03:17     '+(fr?'Voie':du?'Perron':'Gleis')+' 0',19,123,932,62,'#ffcd61')
  }
}
