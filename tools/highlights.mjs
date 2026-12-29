// Optional review artefact. Input files are actual game captures and are
// deliberately excluded from the Vite distribution and offline game.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {root} from './browser.mjs'
const review=join(root,'review'),runs=join(review,'runs'),sound=join(runs,'file-13audio')
const video=join(review,'Overweg-1.3.mp4')
const visits=[
  ['road_GDM-ZBM_1314_214_63_29_16','瓦尔河双桥','Zaltbommel  /  A2','白色拉索后面是铁路钢拱。两座桥各有桥面、桥墩和引道。'],
  ['road_MT-MTBL_145_244_31_105','南部弯道','Maastricht  /  Brightlands','两站之间只留了一小段坡道。街道从站前就开始转弯，车流沿着铁路驶向下一站。'],
  ['road_HVS-BRN_494_302_55_50','林间高架','Hilversum  /  A27','高速公路跨过铁路，分开的上下行车道沿引桥降回地面。'],
  ['road_ASDZ-RAI_126_210_35_94','短站距','Amsterdam Zuid  /  RAI','相邻两站共用一段街区。车站在镜头边缘简化时，站前路仍然接在一起。'],
  ['road_BFLV-BANS_307_243_37_61','比利时岔口','Leuven  /  Ans','道岔旁，支路沿外侧转弯，为驶离主线的列车留出空间。'],
  ['road_UTLR-UT_509_472','枢纽入口','Utrecht Leidsche Rijn  /  Utrecht Centraal','站房旁的主街顺着屋前空地拐向铁路，给密集的进站线路留出空间。'],
  ['road_DDZD-ZLW_1064_363_78_17','水上干线','Dordrecht Zuid  /  Moerdijk','近处是公路桥。沿着红色自行车道向对岸看，汽车在钢拱旁驶过水面。'],
  ['road_HFD-RTD_3768_165_5_106','圩田道口','Leiden Lammenschans  /  Alphen a/d Rijn','原来悬在田边的路接上了道口和十字路。切到「过车实录」看栏杆如何随车开合。']
]
if(process.argv.includes('--views')){
  console.log(visits.map(([k])=>k).join(' '))
  process.exit(0)
}
const ffmpeg=(args)=>execFileSync(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{maxBuffer:32*1024**2})
const picture=file=>'data:image/jpeg;base64,'+execFileSync('magick',[file,'-gravity','center','-crop','1264x648+0-28','+repage','-strip','-sampling-factor','4:2:0','-quality','87','jpg:-'],{maxBuffer:5*1024**2}).toString('base64')
const pics=visits.map(([key,title,place,caption])=>{
  const [before,after]=['before-13','file-13gallery'].map(tag=>picture(join(runs,tag,key+'.png')))
  return {title,place,caption,before,after}
})
const clips=JSON.parse(readFileSync(join(sound,'clips.json'),'utf8'))
const audio={}
for(const name of [...Object.keys(clips),'horn']){
  const gain=name==='horn'?7:name.startsWith('station-')?5.5:3.25
  const data=ffmpeg(['-i',join(sound,name+'.webm'),'-af','volume='+gain+'dB','-ac','1','-ar','32000','-b:a','80k','-f','mp3','pipe:1'])
  audio[name]={lines:clips[name]?.lines.map(l=>[l.voice,l.text]),src:'data:audio/mpeg;base64,'+data.toString('base64')}
}
ffmpeg(['-i',join(sound,'samples.webm'),'-af','volume=3.25dB','-ac','1','-ar','32000','-b:a','96k','-metadata','title=Polderlijn · 车内广播',join(review,'Broadcasts-1.3.mp3')])
if(!process.argv.includes('--keep-video')){
  ffmpeg(['-i',join(runs,'crossing','crossing.webm'),'-vf','fps=30,scale=1280:720:in_range=pc:out_range=tv:flags=lanczos,format=yuv420p',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-preset','medium','-crf','21',
    '-af','volume=10dB,afade=t=in:st=0:d=0.25,afade=t=out:st=23.2:d=0.75','-ac','1','-c:a','aac','-b:a','96k',
    '-movflags','+faststart','-metadata','title=Polderlijn · SPR 4731',video])
}
const shell=readFileSync(join(root,'tools','highlights.html'),'utf8')
const result=join(review,'Highlights-1.3.html')
writeFileSync(result,shell.replace('/* CAPTURES */null',()=>JSON.stringify({pics,audio}).replaceAll('<','\\u003c')))
console.log('Preview',Math.round(statSync(result).size/1024),'KiB','Movie',Math.round(statSync(video).size/1024),'KiB')
