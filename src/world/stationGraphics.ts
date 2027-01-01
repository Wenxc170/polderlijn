import * as T from 'three'
import type {Props} from './props.ts'
import {type Batch,daylight,DETAIL_LAYER,labelTexture} from './kit.ts'

// Shared artwork, fully procedural. All the printed surfaces on one station
// tile use one geometry and one material, including the ticket-machine faces.
const sheet={
  ticket:[2,2,124,246],vending:[130,2,126,246],departures:[260,2,311,209],
  alpine:[575,2,146,211],coast:[725,2,146,211],city:[875,2,146,211],
  exit:[2,258,280,74],trains:[2,336,280,74],tunnel:[2,414,280,88],
  directions:[290,258,279,121],map:[575,218,316,245],s:[896,218,124,124],
  help:[290,386,138,112],cycle:[434,386,135,112],
  timetable:[896,347,124,114],uitgang:[575,468,145,41],sortie:[725,468,145,41],both:[875,468,146,41]
} as const
type Print=keyof typeof sheet
let stock:T.MeshBasicMaterial|undefined

function artwork(){
  const map=labelTexture(1024,512,g=>{
    const white='#f5f6f0',blue='#102e61',red='#da252b',yellow='#ffd543'
    const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    const circle=(x:number,y:number,r:number,c:string)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
    const text=(s:string,x:number,y:number,size:number,w:number,c=white)=>{
      g.fillStyle=c;g.font='bold '+size+'px Arial';g.fillText(s,x,y,w)
    }
    const path=(p:number[],c:string,w=0)=>{
      g.beginPath()
      for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
      if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
    }
    for(const [name,[x,y,w,h]] of Object.entries(sheet)){
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
      rect(0,0,w,h,blue)
      if(name==='ticket'){
        rect(0,0,w,h,'#c82932');rect(0,29,w,206,'#50575b')
        text('Fahrkarten',5,21,19,114)
        rect(8,37,108,97,'#263240');rect(16,45,92,79,'#ecf3f2')
        rect(16,45,92,11,blue);text('Tickets',21,54,10,56)
        for(let j=0;j<3;j++)for(let i=0;i<2;i++)rect(20+44*i,60+18*j,40,15,j?'#9eb3c1':'#cf4145')
        rect(14,149,44,6,'#bcd3ce');rect(14,142,44,6,'#19191b')
        rect(72,139,35,49,'#292e35');rect(78,142,22,10,'#d2dc7b')
        for(let i=0;i<12;i++)rect(78+8*(i%3),157+7*Math.floor(i/3),6,5,i===11?'#88c461':white)
        circle(26,172,8,'#bcc5be');circle(26,172,4,'#1e262e')
        rect(10,196,104,32,'#181e21');rect(10,193,104,4,yellow)
      }else if(name==='vending'){
        rect(0,0,w,h,'#303e49');rect(4,5,118,29,'#277576');text('Snacks',19,27,24,92)
        for(let i=0;i<6;i++){
          for(let j=0;j<5;j++){
            const u=11+18*j,v=43+i*23
            rect(u,v+3,13,14,[yellow,'#7db378','#b3ddea','#d96648'][(i+j*j)%4]);rect(u+1,v+7,11,4,white)
          }
          rect(8,61+23*i,87,3,'#b5c0c1')
        }
        rect(101,53,19,53,'#121615');rect(103,57,15,14,'#69c6c6');rect(10,195,85,32,'#181f22')
      }else if(name==='departures'){
        rect(0,0,w,h,white);rect(3,3,196,h-6,'#fbe2a1')
        rect(3,3,196,26,'#ecc261');text('Abfahrt',11,22,20,158,'#192634')
        text('Hinweise',208,21,19,96,blue)
        for(let i=0;i<17;i++){
          const v=35+i*10
          rect(9,v,18,6,'#6e5c42');rect(32,v,24,6,i%4?'#988361':red)
          rect(60,v,117-i*13%41,4,'#988956');rect(184,v,9,5,'#57535b')
        }
        for(let i=0;i<3;i++){
          rect(207,35+i*56,94,8,i?blue:red)
          for(let j=0;j<4;j++)rect(207,49+i*56+j*8,90-j%3*13,3,'#8696a0')
        }
      }else if(name==='uitgang'||name==='sortie'||name==='both'){
        const nl=name==='uitgang'
        if(nl)rect(0,0,w,h,yellow)
        text(nl?'↓  Uitgang':name==='sortie'?'↓  Sortie':'↓ Uitgang / Sortie',7,30,26,w-14,nl?blue:white)
      }else if(name==='timetable'){
        rect(0,18,w,h-18,'#fff4c5');text('00 – 24',7,14,12,74)
        circle(111,9,7,white);path([111,4,111,9,116,11],blue,1.5)
        for(let j=0;j<11;j++){
          const v=22+8*j
          rect(5,v,14,5,blue);rect(21,v,14,5,j%4?blue:red)
          rect(38,v,56-j*9%27,4,'#9c9168');rect(104,v,12,4,'#68665d')
        }
      }else if(name==='map'){
        rect(0,0,w,h,white);rect(0,0,w,36,blue);text('Liniennetz',12,27,26,220)
        const strokes=[[5,132,72,132,119,94,258,94,308,50],[53,230,144,136,144,44],[10,53,79,53,135,109,230,109,302,171],[112,235,172,181,235,181,258,158,312,158],[46,67,46,121,93,169,183,169,233,221,301,221]]
        strokes.forEach((a,i)=>{
          path(a,['#489382','#cb3964','#e6a43e','#4875ab','#7954a6'][i],6)
          for(let j=2;j<a.length-2;j+=2){circle(a[j],a[j+1],6,blue);circle(a[j],a[j+1],4,white)}
        })
      }else if(name==='alpine'||name==='coast'||name==='city'){
        const alpine=name==='alpine',coast=name==='coast'
        rect(0,0,w,h,alpine?'#85c4c8':coast?'#e7a16b':'#d8bb8e')
        circle(104,61,27,'#ffeb9a')
        if(coast){
          rect(0,88,w,77,'#447c98')
          path([0,120,76,95,146,125,146,149,0,155],'#67979c')
          path([51,53,38,125,67,125,57,53],white)
          for(let i=0;i<3;i++)rect(46-i*3,65+i*20,15+i*6,9,'#d74737')
          rect(42,47,23,12,'#253748')
        }else if(alpine){
          path([0,103,41,51,67,81,98,35,153,119],'#486786')
          path([70,76,98,35,121,71,105,62,97,70,87,60],white)
          path([0,69,145,124,146,168,0,172],'#467d65')
          path([0,143,146,86,146,172,0,178],'#24554c')
        }else{
          for(let j=0;j<7;j++){
            const h=65+32*(j%3),x=j*23-7
            path([x,152,x,h,x+12,h-26,x+25,h,x+25,152],j%2?'#703c3f':'#be5537')
            for(let i=0;i<4;i++)rect(x+6+i%2*9,h+5+(i>>1)*14,5,8,'#f9e2a7')
          }
        }
        rect(0,151,w,61,alpine?'#14433c':coast?'#21415e':'#5b292c')
        text(alpine?'Auszeit':coast?'Seeluft':'Stadtluft',9,182,30,128)
        text('Mit der Bahn',11,201,14,131)
      }else if(name==='s'){
        g.clearRect(0,0,w,h);circle(62,62,59,'#15975b');text('S',26,101,109,79)
      }else if(name==='cycle'){
        for(const n of [30,104]){circle(n,76,24,white);circle(n,76,18,blue)}
        path([30,76,55,41,87,41,63,76,30,76,63,76,47,25,37,25,58,25],white,6)
        path([104,76,79,17,97,17],white,6)
      }else if(name==='help'){
        rect(0,0,w,53,red);text('SOS',19,43,45,105);text('Info',24,99,45,93)
      }else if(name==='directions'){
        rect(0,0,w,57,yellow);text('↑  Ausgang',9,44,43,256,'#1b2532')
        text('Bus    Taxi',27,103,42,230)
      }else if(name==='tunnel'){
        text('↓  Mitteltunnel',8,37,36,265);rect(0,47,w,41,yellow)
        text('Ausgang   U   S',17,79,33,242,'#1b2430')
      }else if(name==='exit'){
        rect(0,0,w,h,yellow);text('↑  Ausgang',8,56,54,262,'#172535')
      }else text('↑  Zu den Zügen',7,53,47,264)
      g.restore()
    }
  })
  const m=new T.MeshBasicMaterial({map,alphaTest:.42})
  m.userData.shared=true
  return m
}

class StationGraphics{
  xyz:number[]=[]
  uv:number[]=[]
  index:number[]=[]
  face(b:Batch,key:Print,x:number,y:number,z:number,w:number,h:number,back=false){
    const [u,v,a,c]=sheet[key],i=this.xyz.length/3
    for(const [j,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      this.xyz.push(...b.transform(x+j*w*(back?-.5:.5),y+k*h*.5,z))
      this.uv.push((u+(j<0?1:a-1))/1024,1-(v+(k>0?1:c-1))/512)
    }
    this.index.push(i,i+1,i+2,i,i+2,i+3)
  }
  install(p:Props){
    if(!this.index.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.index)
    const m=stock??=artwork(),mesh=new T.Mesh(geo,m)
    mesh.name='Station prints'
    mesh.onBeforeRender=()=>m.color.setScalar(.39+daylight.value*.61)
    mesh.layers.set(DETAIL_LAYER)
    p.root.add(mesh)
    sheets.delete(p)
  }
}
const sheets=new WeakMap<Props,StationGraphics>()
export function prints(p:Props){
  const existing=sheets.get(p)
  if(existing)return existing
  const sheet=new StationGraphics()
  sheets.set(p,sheet)
  return sheet
}
