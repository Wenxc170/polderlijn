import * as T from 'three'
import type {Train} from '../core/sim.ts'
import {labelTexture,shared} from './kit.ts'

// Three line boards share one atlas row, head, flank and small unit plate.
// Keep the atlas stable between frames even as the dispatcher changes order.
const rows=32
export class Indicators{
  map=labelTexture(1024,64*rows,g=>g.clearRect(0,0,1024,64*rows))
  signs=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:this.map}),rows*14)
  rect=new T.InstancedBufferAttribute(new Float32Array(rows*14*4),4)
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
    const key=t.number+' '+t.to.name
    if(line.key===key)return line.row
    line.key=key
    const g=(this.map.image as HTMLCanvasElement).getContext('2d')!
    g.save()
    g.translate(0,64*line.row)
    g.textBaseline='middle';g.textAlign='center'
    g.fillStyle='#101a25';g.fillRect(0,0,1024,64)
    const dest=t.to.name.replace(' Centraal',' C.').replace(' Saint-',' St-')
    g.font='bold 48px "Segoe UI",Arial'
    g.fillStyle='#ffcd64'
    g.fillText(dest,192,31,358)
    g.textAlign='left';g.font='bold 44px "Segoe UI",Arial';g.fillStyle='#fff3d0'
    g.fillText(t.number,402,32,164)
    g.fillStyle='#ffcc5b';g.fillText(dest,593,32,289)
    g.globalAlpha=.29;g.fillStyle='#251e1a'
    for(let j=0;j<64;j+=4)g.fillRect(0,j,896,1)
    g.globalAlpha=1;g.textAlign='center';g.fillStyle='#fcf8db';g.font='bold 43px Arial'
    g.fillText(String(t.publicId),960,32,111)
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
      this.rect.setXYZW(signs.count++,start/1024,1-(row+.98)/rows,(end-start)/1024,.96/rows)
    }
    if(part){
      const icm=t.model==='ICM'
      sign(icm?7.826:roofX+.319,icm?4.22:top-.283,0,Math.PI*.5,1.511,.233,1,383)
      if(!icm)sign(8.511,1.881,0,Math.PI*.5,.437,.138,898,1022)
    }
    for(const s of [-1,1]){
      sign((front-8.495)/2+2.15,t.stock.deck?2.411:3.274,s*1.626,s===1?0:Math.PI,2.07,.241,386,894)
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
