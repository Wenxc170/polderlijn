import * as T from 'three'
import { CameraRig } from './camera.ts'
import {Exhibit} from './sections.ts'
import { LensPass } from './lens.ts'
import { RailMap } from './railmap.ts'
import { Landscape } from '../world/landscape.ts'
import { Atlas } from '../world/atlas.ts'
import { Geography } from '../world/geography.ts'
import { StationDistricts } from '../world/district.ts'
import { Countryside } from '../world/countryside.ts'
import { Railway } from '../world/rails.ts'
import { RollingStock } from '../world/trains.ts'
import { Glow } from '../world/lights.ts'
import { Batch, beginStreamFrame, glassMat, modelMat } from '../world/kit.ts'
import { walkingMat } from '../world/props.ts'
import { carriageMat, walkMat } from '../world/boarding.ts'
import { Network, type Station } from '../core/network.ts'
import { Simulation } from '../core/sim.ts'
import { secondsPerTick } from '../core/weather.ts'
import { Quality } from '../core/quality.ts'

export class World {
  renderer:T.WebGLRenderer
  scene=new T.Scene()
  geography=new Geography()
  net=new Network((x,z)=>!this.geography.dry(x,z))
  sim=new Simulation(this.net)
  camera=new CameraRig(this.sim.initial)
  map=new RailMap(this.sim)
  landscape:Landscape
  atlas:Atlas
  trains:RollingStock
  roads:Railway
  districts:StationDistricts
  country:Countryside
  lens=new LensPass()
  lights=new Glow(this.scene)
  exhibit?:Exhibit
  canvas:HTMLCanvasElement
  budget=new Quality()
  get quality(){return this.budget.level}
  set quality(value:number){this.budget.set(value)}
  frozen=false
  focus=1
  pixel=1
  life=0
  wind=0
  fps=0
  last=performance.now()
  frames=0
  constructor(canvas:HTMLCanvasElement) {
    this.canvas=canvas
    this.renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.renderer.info.autoReset=false
    this.landscape=new Landscape(this.scene,this.geography,this.net)
    this.atlas=new Atlas(this.net,this.sim,this.scene,this.geography)
    this.districts=new StationDistricts(this.net,this.scene,this.landscape,this.geography)
    this.country=new Countryside(this.scene,this.net,this.geography,this.landscape.canalMat)
    this.roads=new Railway(this.net,this.scene,this.geography,this.landscape.canalMat)
    this.trains=new RollingStock(this.scene)
    this.resize()
    this.camera.toStation(this.sim.initial.from,true,true)
    this.prewarm()
  }
  private prewarm(){
    const st=this.sim.initial.from
    this.camera.update(0,0)
    this.landscape.update(this.camera,this.sim.weather,0,this.quality)
    const warm=new T.Group()
    warm.position.set(st.x,st.y+2,st.z)
    const b=new Batch()
    b.box(0,0,0,.1,.1,.1,0xffffff)
    const boxGeo=b.geometry()
    const coachGeo=boxGeo.clone()
    coachGeo.setAttribute('leaf',new T.BufferAttribute(new Int8Array(boxGeo.attributes.position.count),1))
    coachGeo.setAttribute('opening',new T.InstancedBufferAttribute(new Float32Array(1),1))
    const walkGeo=boxGeo.clone()
    walkGeo.setAttribute('stride',new T.InstancedBufferAttribute(new Float32Array(2),2))
    const tiny=new T.Matrix4().makeScale(.0001,.0001,.0001)
    const disposables:{dispose():void}[]=[boxGeo,coachGeo,walkGeo]
    const addMesh=(geo:T.BufferGeometry,mat:T.Material,cast=true)=>{
      const m=new T.Mesh(geo,mat);m.scale.setScalar(.0001);m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false
      warm.add(m)
    }
    const addInst=(geo:T.BufferGeometry,mat:T.Material,colored:boolean,cast=true)=>{
      const im=new T.InstancedMesh(geo,mat,1)
      im.setMatrixAt(0,tiny)
      if(colored)im.setColorAt(0,new T.Color(0xffffff))
      im.castShadow=cast;im.receiveShadow=true;im.frustumCulled=false
      warm.add(im);disposables.push(im)
    }
    addMesh(boxGeo,modelMat,true)
    addMesh(boxGeo,glassMat,false)
    addMesh(boxGeo,this.landscape.canalMat,false)
    addInst(boxGeo,modelMat,false,true)
    addInst(boxGeo,modelMat,true,true)
    addInst(boxGeo,modelMat,true,false)
    addInst(boxGeo,walkingMat,false,true)
    addInst(coachGeo,carriageMat,false,true)
    addInst(walkGeo,walkMat,false,false)
    this.scene.add(warm)
    this.renderer.shadowMap.autoUpdate=true
    this.renderer.setRenderTarget(this.lens.target)
    this.renderer.render(this.scene,this.camera.camera)
    this.renderer.setRenderTarget(null)
    this.scene.remove(warm)
    for(const d of disposables)d.dispose()
  }
  resize(){
    const w=window.innerWidth,h=window.innerHeight
    const cap=this.budget.mode===-1?this.budget.pixels:[960000,2260000,3900000][this.quality]
    this.pixel=Math.min(window.devicePixelRatio,[1,1.3,2][this.quality],Math.sqrt(cap/(w*h)))
    this.renderer.setPixelRatio(this.pixel)
    this.renderer.setSize(w,h,false)
    this.camera.resize(w,h)
    const size=this.renderer.getDrawingBufferSize(new T.Vector2())
    this.landscape.resize(size.x,size.y)
    this.lens.resize(size.x,size.y,this.quality)
  }
  update(dt:number,motion:number){
    beginStreamFrame(this.frozen||this.frames<2)
    const {renderer:r,scene,landscape,sim,camera,quality}=this
    if(camera.train.hidden&&!camera.train.clock?.waiting){
      const st=camera.train.from
      if(camera.mode!=='free')camera.toStation(st,true)
      camera.train=sim.board(st,1)[0]?.train||sim.running[0]||sim.initial
      sim.notice('列车已回库 · '+st.name)
    }
    camera.update(dt,motion,sim.sceneTime)
    this.map.update(camera)
    const diagram=this.map.active
    landscape.uniforms.diagram.value=diagram?1:0
    const speed=motion/secondsPerTick
    this.life=sim.sceneTime
    this.wind+=speed*(.48+sim.weather.wind*2.18)
    r.info.reset()
    landscape.update(camera,sim.weather,speed,quality)
    this.districts.update(camera,this.life,this.wind,sim,quality)
    // The distant rail ribbons use a world shader without section planes.
    // Detailed sleepers and moving trains already cover the entire exhibit.
    this.atlas.root.visible=!diagram&&!camera.section
    if(this.atlas.root.visible)this.atlas.update(sim,camera,this.pixel,this.wind,this.life,landscape.sea.position.y,this.districts)
    this.country.update(camera,this.wind,this.quality,this.life)
    this.roads.update(sim,camera,this.life,this.districts)
    this.trains.update(sim,camera)
    this.lights.update(camera,sim,this.districts,this.pixel,landscape.fog.density,this.roads.traffic)
    const c=camera.camera
    const shadows=camera.distance<1050&&quality>0
    r.shadowMap.autoUpdate=shadows
    let nearby:Station|undefined
    for(const st of this.districts.visible.keys())if(st.canal){nearby=st;break}
    if(camera.section)this.exhibit??=new Exhibit(this)
    this.exhibit?.update(this)
    if(!camera.section&&this.budget.reflect&&(nearby||!this.geography.dry(camera.center.x,camera.center.z)))landscape.reflect(r,scene,c,nearby?.ground??-.42)
    else landscape.uniforms.reflectPower.value=0
    this.lens.render(r,scene,camera,sim.weather,this.life,quality,camera.section?.24:this.focus,diagram||!!camera.section)
    this.frames++
    const now=performance.now()
    if(now>this.last+660){
      this.fps=Math.round(1000*this.frames/(now-this.last))
      if(!document.hidden&&now-this.last<1370&&this.budget.sample(this.fps))this.resize()
      this.last=now;this.frames=0
    }
  }
  stats(){
    const {sim,camera:rig,net,renderer}=this
    const t=rig.train
    return {stations:net.stations.length,links:net.links.length,bridges:net.links.reduce((a,e)=>a+e.bridges.length,0),
      services:net.services.length,trains:sim.trains.length,active:sim.running.length,ride:t.id,at:t.from.code,to:t.target.code,
      adaptation:this.budget.pressure,pixels:this.canvas.width*this.canvas.height,
      pos:Math.round(t.pos),mode:rig.mode,range:Math.round(rig.distance),fps:this.fps,quality:this.quality,weather:sim.weather.mode,
      draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometry:renderer.info.memory.geometries,
      textures:renderer.info.memory.textures,issues:sim.issues.length}
  }
}
