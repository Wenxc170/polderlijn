import * as T from 'three'
import { nightLight, eerie, DETAIL_LAYER, type Pt } from './kit.ts'
import { type CameraRig } from '../view/camera.ts'
import { carLength, type Train, type Simulation } from '../core/sim.ts'
import { headLamp, tailLamp } from './stockDetails.ts'
import type { StationDistricts } from './district.ts'
import type { RoadTraffic } from './roadside.ts'
import {frontage} from './streetPlan.ts'

const max=2048
export class Glow {
  geo=new T.BufferGeometry()
  points:T.Points
  positions=new T.BufferAttribute(new Float32Array(max*3),3)
  colors=new T.BufferAttribute(new Float32Array(max*3),3)
  radius=new T.BufferAttribute(new Float32Array(max),1)
  count=0
  uniforms={nightLight,eerie,height:{value:1},density:{value:0},live:{value:0}}
  constructor(scene:T.Scene){
    this.geo.setAttribute('position',this.positions)
    this.geo.setAttribute('tone',this.colors)
    this.geo.setAttribute('radius',this.radius)
    const mat=new T.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`
        attribute vec3 tone;
        attribute float radius;
        uniform float height,density,nightLight,eerie,live;
        varying vec3 rgb;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float dist=-p.z;
          float blink=1.-eerie*step(.72,sin(live*24.+position.x*.013))*.96;
          rgb=tone*nightLight*blink*exp(-density*dist*.46)*smoothstep(.6,6.,dist);
          p.z+=clamp(radius*.086,.06,.49);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(radius*height/max(.1,dist),1.,142.);
        }`,
      fragmentShader:`
        varying vec3 rgb;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float h=1.-smoothstep(.0,1.,r);
          float glow=.136*pow(h,3.)+.34*exp(-r*10.)+.57*exp(-r*26.);
          gl_FragColor=vec4(rgb*glow,1.);
          #include <colorspace_fragment>
        }`
    })
    this.points=new T.Points(this.geo,mat)
    this.points.layers.set(DETAIL_LAYER)
    this.points.frustumCulled=false;this.points.renderOrder=7
    scene.add(this.points)
  }
  put(x:number,y:number,z:number,size:number,r=1,g=.55,b=.156){
    const i=this.count
    if(i>=max)return
    this.positions.setXYZ(i,x,y,z)
    this.colors.setXYZ(i,r,g,b)
    this.radius.setX(i,size)
    this.count++
  }
  // Same bogie chord and pitch as the rigid car instance. The track
  // tangent at the train tip diverges from the body on a curve.
  private mounted(t:Train,socket:Pt|undefined,tail:boolean){
    if(!socket)return
    const dir=tail?-1:1,s=dir*(t.half-carLength*.5)
    const f=t.pose(s+5.75),b=t.pose(s-5.75)
    const dx=f.x-b.x,dz=f.z-b.z,length=Math.hypot(dx,dz)||1
    const grade=(f.y-b.y)/11.5,c=1/Math.sqrt(1+grade*grade)
    const reach=(dir*socket[0]-socket[1]*grade)*c/length
    const x=(f.x+b.x)*.5+reach*dx,z=(f.z+b.z)*.5+reach*dz
    const y=(f.y+b.y)*.5+.017+(dir*socket[0]*grade+socket[1])*c
    const side=socket[2]/length
    for(let k=-1;k<=1;k+=2)this.put(x-k*side*dz,y,z+k*side*dx,tail?5.4:7.4,1,tail?.031:.81,tail?.014:.59)
  }
  update(rig:CameraRig,sim:Simulation,districts:StationDistricts,pixel:number,fog:number,traffic:RoadTraffic){
    this.count=0
    this.points.visible=nightLight.value>.021&&rig.distance<873
    if(!this.points.visible)return
    this.uniforms.height.value=rig.height*pixel/(2*Math.tan(rig.camera.fov*Math.PI/360))
    this.uniforms.density.value=fog
    this.uniforms.live.value=sim.sceneTime
    for(const [st,tile]of districts.tiles){
      if(!tile.root.visible)continue
      const {props}=tile
      const shine=(u:number,h:number,v:number,size:number,r=1,g=.53,b=.173)=>{
        const q=st.local(u,v)
        this.put(q.x,h,q.z,size,r,g,b)
      }
      const {front:road,rear}=frontage(st)
      for(const layer of st.groups){
        if(layer.below)continue
        for(const z of layer.lanes.length===4?[-16,-7,7,16]:[-6.7,6.7]){
          const v=z+layer.annex
          for(const x of z>10?[-19,35]:[-35,-18,18,35])shine(x,layer.y+5.423,v,7.61,1,.71,.362)
          if(z<10)for(let j=-17;j<23;j+=7)shine(j,layer.y+4.92,v+1.1,4.26,.7,.78,.64)
        }
      }
      if(st.canal||st.urban)for(let x=-143.2;x<(st.canal?71:135);x+=9.8){
        if(!st.canal||Math.abs(x-47.8)>6&&Math.abs(x+50.2)>6)shine(x,st.ground+4.4,road+5.788,10.61)
        if((Math.floor(x-2.8)%3)===0)shine(x-2.8,st.ground+4.4,rear-5.559,8.52)
      }
      if(st.code==='ASD'){
        for(const x of [-28,12]){
          shine(x,st.ground+18.1,st.rearAnnex-20.18,13.55,.78,.42,.11)
          shine(x,st.ground+30.3,st.rearAnnex-28.5,3.22)
        }
        for(let j=-50;j<34;j+=4.3)shine(j,st.y+7.16,3.17,6.33,.66,.61,.35)
      }
      const matrix=new T.Matrix4(),pt=new T.Vector3()
      for(const [key,group] of props.moving){
        if(!key.startsWith('auto'))continue
        group.items.forEach((m,i)=>{
          group.mesh!.getMatrixAt(i,matrix)
          for(const sign of [-1,1]){
            pt.set(2,.81,sign*.56).applyMatrix4(matrix)
            shine(pt.x,pt.y,pt.z,3.52,1,.81,.53)
            pt.set(-2,.852,sign*.53).applyMatrix4(matrix)
            shine(pt.x,pt.y,pt.z,2.9,1,.063,.016)
          }
        })
      }
    }
    for(const p of traffic.lights){
      for(const k of [-1,1]){
        this.put(p.x+p.dx*2-k*p.dz*.54,p.y,p.z+p.dz*2+k*p.dx*.54,5.68,1,.87,.6)
        this.put(p.x-p.dx*2-k*p.dz*.54,p.y,p.z-p.dz*2+k*p.dx*.54,4.17,1,.051,.013)
      }
    }
    const cx=rig.center.x,cz=rig.center.z
    for(const t of sim.running){
      if(rig.inside&&rig.train===t)continue
      const a=t.from,lim=600+t.link.length
      if(Math.abs(a.x-cx)>lim||Math.abs(a.z-cz)>lim)continue
      const p=t.pose(t.half)
      if(Math.abs(p.x-cx)>540||Math.abs(p.z-cz)>540)continue
      this.mounted(t,headLamp[t.model],false)
      this.mounted(t,tailLamp[t.model],true)
    }
    this.positions.needsUpdate=this.colors.needsUpdate=this.radius.needsUpdate=true
    this.geo.setDrawRange(0,this.count)
  }
}
