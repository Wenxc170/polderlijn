import * as T from 'three'
import type {Train} from '../core/sim.ts'
import {labelTexture,shared} from './kit.ts'
import {livery} from '../core/identity.ts'
import {european,express,hauled,singleEnd,suburban} from './liveries.ts'

// Three line boards share one atlas row, head, flank and small unit plate.
// Keep the atlas stable between frames even as the dispatcher changes order.
const rows=32,cols=1536,places=rows*32
export class Indicators{
  map=labelTexture(cols,64*rows,g=>g.clearRect(0,0,cols,64*rows))
  signs=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:this.map,alphaTest:.36}),places)
  rect=new T.InstancedBufferAttribute(new Float32Array(places*4),4)
  cache=new Map<Train,{row:number,key:string}>()
  used=new Set<Train>()
  local=new T.Matrix4()
  work=new T.Matrix4()
  scale=new T.Vector3()
  constructor(parent:T.Group){
    const {signs,map}=this
    map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.anisotropy=4
    signs.count=0;signs.frustumCulled=false
    signs.geometry.setAttribute('rect',this.rect)
    signs.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.rect.setUsage(T.DynamicDrawUsage)
    signs.material.onBeforeCompile=sh=>{
      sh.vertexShader='attribute vec4 rect;\n'+sh.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vMapUv=rect.xy+vMapUv*rect.zw;`)
    }
    shared.add(signs.material)
    parent.add(signs)
  }
  begin(){this.signs.count=0;this.used.clear()}
  row(t:Train){
    let line=this.cache.get(t)
    if(!line){
      const occupied=new Set([...this.cache.values()].map(v=>v.row))
      let row=0
      while(occupied.has(row))row++
      if(row>=rows)return -1
      line={row,key:''}
      this.cache.set(t,line)
    }
    this.used.add(t)
    const key=t.number+' '+t.headsign
    if(line.key===key)return line.row
    line.key=key
    const g=(this.map.image as HTMLCanvasElement).getContext('2d')!
    g.save()
    g.translate(0,64*line.row)
    g.textBaseline='middle';g.textAlign='center'
    g.clearRect(0,0,cols,64)
    g.fillStyle='#101a25';g.fillRect(0,0,1024,64)
    const dest=t.headsign.replace(' Centraal',' C.').replace(' Saint-',' St-')
    const blue=t.model==='SBBA'||t.model==='SBHH'
    const trip=t.duties[t.dir>0?0:1],route=trip?.lineName
    g.font='bold 48px "Segoe UI",Arial'
    g.fillStyle=blue?'#f8fce7':'#ffcd64'
    g.fillText(route&&/^(S|RE|RB|MEX|RT|RS)\d/.test(route)?route+'  '+dest:dest,192,31,358)
    g.textAlign='left';g.font='bold 44px "Segoe UI",Arial';g.fillStyle='#fff3d0'
    g.fillText(t.number,402,32,164)
    g.fillStyle='#ffcc5b';g.fillText(dest,593,32,289)
    g.globalAlpha=.29;g.fillStyle='#251e1a'
    for(let j=0;j<64;j+=4)g.fillRect(0,j,896,1)
    g.globalAlpha=1;g.textAlign='center';g.fillStyle='#fcf8db';g.font='bold 43px Arial'
    g.fillText(t.publicId>0?String(t.publicId):route||t.stock.abbr,960,32,111)
    const mark=livery(t)
    g.fillStyle=mark.bg;g.font='900 54px Arial'
    if(mark.mark==='S'){
      g.beginPath();g.arc(1152,32,31,0,Math.PI*2);g.fill()
      g.fillStyle=mark.fg;g.fillText('S',1152,34,48)
    }else if(mark.mark==='DB'){
      g.fillStyle='#fff';g.beginPath();g.roundRect(1109,1,86,62,9);g.fill()
      g.fillStyle=g.strokeStyle=mark.bg;g.lineWidth=5
      g.beginPath();g.roundRect(1114,6,76,52,7);g.stroke()
      g.font='900 51px Arial';g.fillText('DB',1152,34,66)
    }else{
      const name=t.model==='ODEG'?'ODEG':t.model==='ME'?'metronom':t.model==='FLX'?'FLIXTRAIN':t.model==='RJ'?'railjet':mark.mark
      const width=Math.min(244,name.length*34+23)
      g.beginPath();g.roundRect(1152-width/2,3,width,58,8);g.fill()
      g.fillStyle=mark.fg;g.font='italic 800 51px Arial'
      g.fillText(name,1151,35,width-15)
    }
    if(t.model==='PBKA'||t.model==='EUROSTAR'){
      const red=t.model==='PBKA'
      g.clearRect(1024,0,256,64)
      g.font='700 43px "Segoe UI", Arial'
      g.fillStyle=red?'#941735':'#161b58'
      g.fillText('Eurostar',1178,32,185)
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3+.217
        const x=1055,y=32
        g.beginPath()
        g.moveTo(x,y)
        g.lineTo(x+28*Math.cos(angle),y+28*Math.sin(angle))
        g.lineTo(x+9*Math.cos(angle+.76),y+9*Math.sin(angle+.76))
        g.fill()
      }
      g.fillStyle=red?'#fff4d9':'#ffe963';g.font='700 47px "Segoe UI", Arial'
      g.fillText('Eurostar',1434,32,189)
      g.font='58px "Segoe UI Symbol", Arial';g.fillText('✦',1314,31)
    }
    if(express(t.model)){
      g.font='italic 900 78px Arial';g.fillStyle='#536071'
      g.save();g.translate(1408,35);g.scale(1.66,.95)
      g.fillText('ICE',0,0,139);g.restore()
    }
    g.restore()
    this.map.needsUpdate=true
    return line.row
  }
  add(t:Train,row:number,m:T.Matrix4,part:number,front:number,top:number,roofX:number){
    if(row<0)return
    const sign=(x:number,y:number,z:number,yaw:number,w:number,h:number,start:number,end:number)=>{
      const {signs,local,work,scale}=this
      if(signs.count>=signs.instanceMatrix.count)return
      local.makeRotationY(yaw);local.scale(scale.set(w,h,1));local.setPosition(x,y,z)
      signs.setMatrixAt(signs.count,work.multiplyMatrices(m,local))
      this.rect.setXYZW(signs.count++,start/cols,1-(row+.98)/rows,(end-start)/cols,.96/rows)
    }
    const model=t.model,ice=express(model),head=part===1||part===2
    const motor=hauled(model)&&part===1
    if(model==='HSB'&&part===1||model==='SYLT'&&!motor)return
    if(head&&!ice&&roofX>0){
      const icm=model==='ICM'
      sign(icm?7.826:roofX+.319,icm?4.22:top-.283,0,Math.PI*.5,1.511,.233,1,383)
      if(!icm)sign(8.511,1.881,0,Math.PI*.5,.437,.138,898,1022)
    }
    const x=(front-8.495)/2,deck=t.stock.deck&&!singleEnd(model,head)
    for(const s of [-1,1]){
      const yaw=s===1?0:Math.PI
      if(ice&&head)sign(front-3.617,2.427,s*1.635,yaw,2.165,.691,1282,1535)
      else if(model!=='HSB')sign(x+2.15,deck?2.411:3.274,s*1.626,yaw,2.07,.241,386,894)
      if(model==='PBKA'&&head)sign(front-3.35,2.478,s*1.588,yaw,2.71,.68,1282,1535)
      else if(model==='PBKA'||model==='EUROSTAR')sign(x,1.49,s*1.626,yaw,1.904,.457,1027,1277)
      if(european(model)){
        const height=motor?.526:deck?.364:suburban(model)?.548:.406
        const u=motor?front-3.23:suburban(model)?x-1.662:x
        sign(u,motor?2.523:deck?2.421:1.491,s*1.614,yaw,4*height,height,1027,1277)
      }
    }
  }
  end(){
    for(const [train] of this.cache)if(!this.used.has(train))this.cache.delete(train)
    this.signs.visible=this.signs.count>0
    if(this.signs.count){
      this.signs.instanceMatrix.needsUpdate=true;this.rect.needsUpdate=true
    }
  }
}
