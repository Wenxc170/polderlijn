import {clock,dist2,TAU} from '../core/math.ts'
import {climates} from '../core/weather.ts'
import {benelux,germany} from '../data/region.ts'
import type {World} from './renderer.ts'
import type {Markers} from './markers.ts'
import {icon} from './icons.ts'

const ink='#102c4c',yellow='#ffc52c',paper='#fffae9',red='#ad422b',sky='#a7ced3'
type G=CanvasRenderingContext2D
function line(g:G,a:number,b:number,c:number,d:number,width:number,color:string){
  g.lineWidth=width;g.strokeStyle=color;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
}
function disc(g:G,x:number,y:number,r:number,fill:string,stroke='',w=1){
  g.beginPath();g.arc(x,y,r,0,TAU)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function box(g:G,x:number,y:number,w:number,h:number,r:number,col:string){
  g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function type(g:G,s:string,x:number,y:number,sz:number,width:number,c=ink,weight=700,font='"Segoe UI",Arial,sans-serif',align:CanvasTextAlign='left'){
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.font=weight+' '+sz+'px '+font
  if(g.measureText(s).width>width)g.font=weight+' '+Math.max(.69*sz,sz*width/g.measureText(s).width)+'px '+font
  g.fillText(s,x,y,width)
}
function seal(g:G,x:number,y:number,code:string,time:string,s:number,color:string) {
  g.save()
  g.translate(x,y);g.rotate(-.19);g.scale(s,s)
  g.globalAlpha=.91
  disc(g,0,0,75,'',color,3.7)
  disc(g,0,0,69,'',color,1.2)
  for(let i=0;i<44;i++){
    const dx=Math.cos(i*TAU/44),dy=Math.sin(i*TAU/44)
    line(g,dx*62,dy*62,dx*66,dy*66,1.77,color)
  }
  type(g,code,0,2,35,118,color,900,'Consolas,monospace','center')
  type(g,time,0,38,18,79,color,700,'Consolas,monospace','center')
  for(const k of [-1,1])line(g,-54,k*21,54,k*21,1.8,color)
  for(let j=0;j<3;j++){
    const v=j*24-24
    g.beginPath();g.moveTo(-63,v)
    g.bezierCurveTo(-95,v+24,-112,v-21,-152,v+4)
    g.lineWidth=2.3;g.strokeStyle=color;g.stroke()
  }
  for(let j=0;j<4;j++){
    const v=j*TAU*.25+.514
    line(g,0,-41,Math.cos(v)*15,-41+Math.sin(v)*15,3,color)
  }
  disc(g,0,-41,3.2,color)
  g.restore()
}
// A side-on miniature train printed with two inks on the reverse of the stub.
function treintje(g:G,x:number,y:number,col:string){
  g.save();g.translate(x,y)
  for(let j=0;j<3;j++){
    const start=j*69
    box(g,start,0,66,22,j===0||j===2?8:2,col)
    box(g,start+8,4,50,6,1,ink)
    box(g,start+2,15,62,3,0,ink)
    for(let i=1;i<5;i++)line(g,start+i*10+8,4,start+i*10+8,11,2,col)
    for(const u of [13,54])disc(g,start+u,24,3.6,col)
  }
  line(g,-5,29,210,29,1.6,col)
  g.restore()
}
function portrait(w:World) {
  const {camera:rig,sim,map}=w,t=map.train||rig.train,m=sim.weather
  const rider=!map.active&&(rig.inside||rig.mode==='follow'||rig.featureTrain&&rig.station===t.from&&t.pos<64)
  const special=rig.inside&&m.midnightPass>=-8&&m.midnightPass<=48
  const national=rig.overview&&!map.train
  let st=rider||map.train?t.atStation||t.pos<t.link.length/2?t.from:t.target:rig.platform?.st??rig.station
  if(!national&&!rider&&!map.train&&(!st||dist2(rig.center,st)>470**2)){
    let best=Infinity
    for(const q of w.net.stations){
      const d=dist2(rig.center,q)
      if(d<best){st=q;best=d}
    }
  }
  st??=t.from
  const code=special?'0':national?germany?'EUR':benelux?'BNL':'NL':st.code
  const heading=special?'Perron 0':national?germany?'Europa':benelux?'Benelux':'Nederland':st.name
  const onLine=rider||!!map.train
  const id=special?'00 0317':onLine?t.number:rig.platform?'SPOOR '+st.platform(rig.platform.lane):code
  const where=national?w.net.stations.length+' stations':st.lat.toFixed(4)+'° N    '+st.lon.toFixed(4)+'° E'
  const time=clock(m.clock)
  const way=special?'—  ·  —  ·  —':onLine?t.model+'    /    '+t.origin.name+'   →   '+t.to.name:where
  const country=national?germany?'DE · NL · BE · LU':benelux?'NL · BE · LU':'NL':st.country
  const detail=special?'Geen bestemming':onLine?t.line.operator:national?'Spoorwegen':country+'   /   '+code
  const view=rig.mode==='cab'?'Cabine':rig.mode==='seat'?rig.quiet?'Stiltezone':t.stock.deck?rig.upper?'Bovendek':'Onderdek':'Raamplaats':map.active?'Spoorkaart':'Miniatuur'
  const route=special?'— — —':onLine?t.to.name:national?country:climates[m.mode].en
  return {heading,code,id,detail,where,time,way,country,special,view,route,weather:climates[m.mode].en,seat:rig.mode==='seat'}
}

type ImageInfo=ReturnType<typeof portrait>
function frame(g:G,w:number,h:number){
  const unit=Math.min(w,h)
  const gradient=g.createLinearGradient(0,0,0,h)
  ;['#504d46','#a8a49b','#f4e8d2','#b1ac9c','#514a3f'].forEach((c,i)=>gradient.addColorStop(i*.25,c))
  g.beginPath();g.roundRect(0,0,w,h,unit*.14)
  g.shadowColor='#000d';g.shadowBlur=unit*.034
  g.strokeStyle='#17212b';g.lineWidth=unit*.053;g.stroke();g.shadowBlur=0
  g.strokeStyle=gradient;g.lineWidth=unit*.032;g.stroke()
}
function compose(src:HTMLCanvasElement,out:HTMLCanvasElement,d:ImageInfo,style:number){
  const g=out.getContext('2d')!
  if(!style){out.width=src.width;out.height=src.height;g.drawImage(src,0,0);return}
  const long=src.width/src.height<.828
  const stub=style===2,side=stub&&!long
  const width=long?964:1440,margin=32
  const h=Math.ceil(width*src.height/src.width)
  const W=width+2*margin+(side?378:0),H=h+2*margin+(stub?side?0:434:long?238:201)
  const scale=Math.max(.8,Math.min(2.2,src.width/width,3300/Math.max(W,H)))
  out.width=Math.round(W*scale);out.height=Math.round(H*scale)
  g.scale(out.width/W,out.height/H)
  const base=d.special?'#efe5d2':paper,pigment=d.special?'#303643':ink,ruby=d.special?'#8d3830':red
  box(g,0,0,W,H,12,base)
  g.save()
  g.translate(margin,margin)
  g.beginPath();g.roundRect(0,0,width,h,d.seat?Math.min(width,h)*.14:5);g.clip()
  g.drawImage(src,0,0,width,h)
  if(d.seat)frame(g,width,h)
  g.restore()
  if(!stub){
    const y=h+margin,face='"Georgia","Times New Roman",serif'
    const free=W-(long?285:408)
    type(g,'P O L D E R L I J N    /    '+d.country,margin+8,y+44,long?22:20,free,ruby,800)
    type(g,d.heading,margin+6,y+(long?109:103),long?64:69,free,pigment,700,face)
    box(g,margin+8,y+(long?163:151),164,45,7,d.special?ruby:yellow)
    type(g,d.id,margin+90,y+(long?186:174),26,145,d.special?paper:ink,800,'Consolas,monospace','center')
    type(g,d.way,margin+193,y+(long?186:174),long?26:25,free-181,pigment,600)
    if(!long){
      g.save();g.globalAlpha=.79
      type(g,d.view.toUpperCase(),W-390,y+49,17,142,ruby,700)
      type(g,d.weather.toUpperCase(),W-390,y+78,17,132,pigment,600)
      g.restore()
    }
    seal(g,W-132,y+101,d.code,d.time,long?1.09:1.159,ruby)
  }else{
    const w=side?378:W,b=side?H:434
    g.save();g.translate(W-w,H-b)
    g.fillStyle=pigment;g.fillRect(0,0,w,b)
    const vertical=side&&b>694
    const tight=side&&b<490
    const y=vertical?73:48
    for(let k=0;k<7;k++){
      g.beginPath()
      g.moveTo(w-160,b+100)
      g.bezierCurveTo(w-50,b*.6+13*k,-200,b*.19+13*k,w+80,25*k)
      g.strokeStyle='#f5f5df12';g.lineWidth=2;g.stroke()
    }
    type(g,'欧洲铁路模拟',35,y,38,241,paper,800)
    type(g,d.country,w-37,y+2,21,84,yellow,800,'Consolas,monospace','right')
    line(g,35,y+32,w-35,y+32,1.7,'#94b7c2')
    const z=y+(vertical?101:78)
    box(g,34,z-23,161,46,7,d.special?ruby:yellow)
    type(g,d.id,114,z,25,144,d.special?paper:ink,800,'Consolas,monospace','center')
    type(g,d.time,w-37,z,30,116,paper,800,'Consolas,monospace','right')
    const k=side?1:2
    type(g,d.heading,35,z+73,38*k,w-66,paper,700,'Georgia,serif')
    type(g,(d.special?'→   ':'')+d.route,35,z+(long?149:127),27*k,w-70,sky)
    if(b>=490||!side)type(g,d.detail,35,z+(long?211:173),long?29:21,w-69,paper,600)
    if(vertical){
      type(g,d.view+'    /    '+d.weather,35,z+214,20,287,sky,600)
      type(g,d.where,35,z+249,19,290,paper,500)
      if(b>786)seal(g,w-119,b-263,d.code,d.time,1.025,yellow)
    }
    if(!tight&&side&&b>519)treintje(g,36,b-138,yellow)
    line(g,35,b-81,w-35,b-81,1.6,sky)
    type(g,'SOUVENIR   ·   GEEN VERVOERBEWIJS',35,b-44,long?23:15,w-74,paper,600)
    g.globalCompositeOperation='destination-out'
    const n=Math.round((side?b:w)/27)
    for(let i=0;i<=n;i++)disc(g,side?0:w*i/n,side?b*i/n:0,i===0||i===n?21:3.39,'#000')
    g.restore()
  }
}
// WebGL drawing buffers are transient. Copy once, in the very frame that
// finishes the lens pass. The preview and exports re-use that frozen image.
export class PhotoBooth {
  dialog=document.createElement('dialog')
  original=document.createElement('canvas')
  print=document.createElement('canvas')
  info?:ImageInfo
  pending=false
  style=1
  constructor(){
    const dialog=this.dialog
    dialog.id='souvenir'
    dialog.setAttribute('aria-label','旅行相机')
    dialog.innerHTML='<div class="album"><header><b>'+icon('camera',22)+' 旅行相机</b><span>沙盘已暂停</span><button aria-label="关闭相机" data-action="photo-close">'+icon('close',22)+'</button></header>'+
      '<div class="proof"></div><footer><div>'+['原图','明信片','纪念票'].map((name,i)=>'<button data-action="photo-'+i+'">'+name+'</button>').join('')+'</div>'+
      '<button class="save" data-action="photo-save">保存 PNG</button></footer></div>'
    dialog.querySelector('.proof')!.appendChild(this.print)
    dialog.addEventListener('cancel',e=>{e.preventDefault();this.close()})
    dialog.addEventListener('click',e=>{if(e.target===dialog)this.close()})
    document.body.appendChild(dialog)
  }
  close(){
    this.dialog.close()
    this.original.width=this.print.width=1
    this.info=undefined
  }
  handle(action:string){
    if(!this.dialog.open){
      if(action!=='photo')return false
      this.pending=true;return true
    }
    if(action==='photo-save')this.save()
    else if(/^photo-[012]$/.test(action))this.show(+action.at(-1)!)
    else if(['escape','photo','photo-close'].includes(action))this.close()
    return true
  }
  expose(world:World,markers:Markers){
    this.pending=false
    const {canvas}=world,copy=this.original
    copy.width=canvas.width;copy.height=canvas.height
    const g=copy.getContext('2d')!
    g.drawImage(canvas,0,0)
    if(world.map.active||world.camera.overview)g.drawImage(markers.canvas,0,0,copy.width,copy.height)
    this.info=portrait(world)
    this.show(this.style)
    this.dialog.showModal()
  }
  private show(i:number){
    this.style=i
    for(const btn of this.dialog.querySelectorAll('footer div button')){
      btn.setAttribute('aria-pressed',String(btn.getAttribute('data-action')==='photo-'+i))
    }
    compose(this.original,this.print,this.info!,i)
  }
  private save(){
    const d=this.info!,name='Polderlijn-'+d.code+'-'+d.time.replace(':','')+'-'+['foto','kaart','ticket'][this.style]+'.png'
    this.print.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement('a')
      a.download=name;a.href=URL.createObjectURL(blob)
      document.body.append(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    },'image/png')
  }
}

