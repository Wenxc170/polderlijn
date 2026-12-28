import * as T from 'three'
import {KM,Rng,TAU,terrain,project} from '../core/math.ts'
import type {Network} from '../core/network.ts'
import {marsh,waterways,dikes} from '../data/coast.ts'
import {mapX,mapZ,mapWidth,mapDepth,parse,regionAt,wood} from './geography.ts'
import {frontiers,southernWater} from '../data/basins.ts'
import {benelux} from '../data/region.ts'

// A second, coarser level of the procedural ground texture. The river banks
// are widened on this layer to keep the delta legible at national scale.
export function printedLandscape(net:Network){
  const cv=document.createElement('canvas')
  cv.width=benelux?1584:1280;cv.height=Math.round(cv.width*mapDepth/mapWidth)
  const g=cv.getContext('2d')!,r=new Rng(2454)
  const s=cv.width/mapWidth
  g.fillStyle='#92bc71';g.fillRect(0,0,cv.width,cv.height)
  g.translate(cv.width*.5,cv.height*.5);g.scale(s,s)
  g.translate(-mapX,-mapZ)
  const grass=['#96c373','#93bf77','#9bc470','#a5c969','#8bb770','#94be61','#a8c86c','#b5ce77','#a6c576']
  const dry=['#b9ca78','#c7c56f','#deb972','#acbe69','#bfca72','#8db565','#acd080']
  const wet=['#7ab178','#80b373','#90bc77','#87ba79','#71ab74','#aac578','#98c068']
  const strip=2470
  for(let i=benelux?-17:-13;i<13;i++)for(let j=-14;j<(benelux?27:14);j++){
    const x=i*strip,z=j*strip,reg=regionAt(x,z)
    const polder=['flevo','fries','noord','gron','rand','hague','dam','rot'].includes(reg)
    const forest=wood(x,z)
    g.save()
    g.beginPath();g.rect(x-1244,z-1244,2488,2488);g.clip()
    g.translate(x,z);g.rotate(reg==='flevo'?.49:reg==='noord'?-.09:reg==='bulb'?.32:r.range(-.64,.64))
    for(let a=-2200;a<2160;a+=600){
      for(let y=-1900;y<1750;){
        const h=r.range(161,polder?337:529)
        g.fillStyle=r.pick(polder?wet:r.chance(.46)?dry:grass)
        g.fillRect(a,y,615,h+15)
        if(reg==='bulb'&&r.chance(.46)){
          g.fillStyle=r.pick(['#f9ca4c','#f0714c','#f8aa92','#d44c63','#ffda62'])
          g.fillRect(a+16,y+3,558,h-21)
        }
        if(polder&&r.chance(.31)){
          g.fillStyle='rgba(26,106,108,.54)'
          g.fillRect(a,y,602,28.4)
        }
        y+=h
      }
    }
    g.restore()
    if(forest>.16){
      for(let k=0;k<19;k++){
        g.fillStyle=r.pick(['#568c58ad','#417f55a6','#529356bb','#669f5db4'])
        g.beginPath();g.ellipse(x+r.range(-1180,1180),z+r.range(-1120,1120),r.range(506,1714)*forest,r.range(296,1084)*forest,r.next()*TAU,0,TAU);g.fill()
      }
    }
  }
  const draw=(path:string,width:number,color:string)=>{
    g.beginPath()
    for(const p of parse(path))g.lineTo(p.x,p.z)
    g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  g.lineCap='round';g.lineJoin='round'
  // Diffuse, warm ground underneath the brick towns and quays.
  for(const st of net.stations){
    const radius=[142,274,613,1120][st.rank]
    const grad=g.createRadialGradient(st.x,st.z,0,st.x,st.z,radius)
    grad.addColorStop(0,'#dab483ce');grad.addColorStop(.63,'#ecd29891');grad.addColorStop(1,'#ebd6af00')
    g.fillStyle=grad;g.fillRect(st.x-radius,st.z-radius,radius*2,radius*2)
  }
  for(let i=0;i<waterways.length;i++){
    const [width,path]=waterways[i]
    const wide=i<4?1.45:i<11?.97:.58
    draw(path,KM*(width+wide+.37),'#b2c48f')
    draw(path,KM*(width+wide),i<4?'#397f9e':'#589cab')
  }
  for(const [w,p] of dikes)draw(p,w*KM,'#d9cd8c')
  for(const [w,p] of southernWater)draw(p,(w+.542)*KM,'#498fa0')
  for(const p of frontiers){
    g.setLineDash([286,216])
    draw(p,85,'#fff1ba')
    draw(p,32,'#926945')
  }
  const t=new T.CanvasTexture(cv)
  t.flipY=false;t.anisotropy=4
  return t
}
