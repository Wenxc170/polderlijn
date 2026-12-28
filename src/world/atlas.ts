import * as T from 'three'
import type { Geography } from './geography.ts'
import {AtlasScenery} from './atlasScenery.ts'
import { Regional } from './regional.ts'
import type {StationDistricts} from './district.ts'
import { clamp, dist2, Rng, smooth, type XZ } from '../core/math.ts'
import type { Simulation } from '../core/sim.ts'
import type { Network, Station } from '../core/network.ts'
import type { CameraRig } from '../view/camera.ts'
import { Batch, Instances, nightLight } from './kit.ts'

const fogVert=`
uniform float spanNL, heightNL, distant;
varying float vFog;
`
const fogFrag=`
varying float vFog;
uniform vec3 mistNL;
uniform float nightLight;
`
export class Atlas {
  root=new T.Group()
  rails:T.Mesh
  private sections:{x:number,z:number,r:number,start:number,end:number}[]=[]
  private complete:Uint32Array
  private eye=new T.Vector3(1e6,1e6,1e6)
  private coverage=-1
  nodes:T.Points
  regional:Regional
  little:T.InstancedMesh
  relief:AtlasScenery
  uniforms={spanNL:{value:1},heightNL:{value:900},distant:{value:0},nightLight,mistNL:{value:new T.Color()}}
  constructor(net:Network,sim:Simulation,scene:T.Scene,geo:Geography){
    this.relief=new AtlasScenery(net,geo)
    this.root.add(this.relief.root)
    const pts:number[]=[],offset:number[]=[],index:number[]=[],kinds:number[]=[]
    for(const l of net.links){
      const start=index.length
      let prior=-1
      for(let j=0;j<l.pts.length;j++){
        const p=l.pts[j]
        if(j%4!==0 && j!==l.pts.length-1)continue
        const i=pts.length/3
        for(const k of [-1,1]){
          pts.push(p.x,Math.max(.25,p.y-.2),p.z)
          offset.push(-p.dz*k,p.dx*k,k)
          kinds.push(l.mode==='single'?0:l.mode==='double'?1:2)
        }
        if(prior>=0)index.push(prior,prior+1,i,i,prior+1,i+1)
        prior=i
      }
      const p=l.point(l.length*.5)
      this.sections.push({x:p.x,z:p.z,r:l.length*.5+85,start,end:index.length})
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setAttribute('side',new T.Float32BufferAttribute(offset,3))
    g.setAttribute('kind',new T.Float32BufferAttribute(kinds,1))
    this.complete=new Uint32Array(index)
    g.setIndex(new T.BufferAttribute(this.complete.slice(),1).setUsage(T.DynamicDrawUsage))
    g.computeBoundingSphere()
    this.rails=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:this.uniforms,
      side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:fogVert+`
        attribute vec3 side;
        attribute float kind;
        varying float across,lineKind,vScale;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float wpp=max(0.,-p.z)*.67/heightNL;
          vScale=smoothstep(770.,4700.,-p.z);
          float w=mix(4.9,max(4.,wpp*(kind==0.?1.84:2.46)),vScale);
          vec3 coord=position+vec3(side.x*w,max(.036,wpp*.59),side.y*w);
          across=side.z;lineKind=kind;
          vFog=smoothstep(320.,690.,-p.z);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(coord,1.);
        }`,
      fragmentShader:fogFrag+`
        varying float across,lineKind,vScale;
        void main(){
          float d=abs(across);
          vec3 stroke=lineKind<.5?vec3(.036,.188,.229):vec3(.013,.066,.155);
          if(lineKind>1.5)stroke=vec3(.606,.183,.079);
          stroke=mix(stroke,vec3(.86,.63,.18),nightLight*.76);
          vec3 edge=mix(vec3(.94,.927,.759),vec3(.049,.107,.18),nightLight);
          vec3 mapped=mix(stroke,edge,smoothstep(.38,.582,d));
          vec3 col=mix(vec3(.135,.132,.123)*(1.-.7*nightLight),mapped,vScale);
          float a=vFog*(1.-smoothstep(.76,1.,d));
          if(a<.012)discard;
          gl_FragColor=vec4(col,a);
          #include <colorspace_fragment>
        }`
    }))
    this.rails.renderOrder=3
    const nodes=new T.BufferGeometry()
    nodes.setAttribute('position',new T.Float32BufferAttribute(net.stations.flatMap(s=>[s.x,Math.max(1,s.y)+1.4,s.z]),3))
    nodes.setAttribute('rank',new T.Float32BufferAttribute(net.stations.map(s=>s.rank),1))
    this.nodes=new T.Points(nodes,new T.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:fogVert+`
        attribute float rank;varying float R;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vFog=smoothstep(1000.,2600.,-p.z);
          R=rank;
          gl_Position=projectionMatrix*p;
          float mainLine=mix(1.12,.89,distant);
          gl_PointSize=(rank>2.5?13.7:rank>1.5?9.3:rank>.5?6.6:5.1)*spanNL*mainLine;
        }`,
      fragmentShader:fogFrag+`
        varying float R;
        void main(){
          float d=length(gl_PointCoord-.5);
          if(d>.49)discard;
          vec3 col=mix(R>2.5?vec3(1.,.63,.005):vec3(.975,.975,.93),vec3(.016,.07,.14),smoothstep(.21,.32,d));
          col=mix(col,vec3(1.),smoothstep(.4,.46,d));
          gl_FragColor=vec4(col,vFog*(1.-smoothstep(.41,.49,d)));
          #include <colorspace_fragment>
        }`
    }))
    this.nodes.renderOrder=6
    this.regional=new Regional(net,this.root)
    this.little=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({transparent:true}),sim.trains.length+6)
    this.little.renderOrder=5
    this.little.frustumCulled=false
    this.root.add(this.rails,this.nodes,this.little)
    scene.add(this.root)
  }
  // Only the part of the atlas that fits in the distant clipping plane can
  // contribute to the view through a cab window. Compact its indices in place.
  private limit(c:T.PerspectiveCamera){
    const radius=c.far*Math.hypot(1,Math.tan(c.fov*Math.PI/360)*Math.hypot(1,c.aspect))
    const range=radius>18000?0:Math.ceil(radius/1600)*1600
    if(this.coverage===range&&(!range||this.eye.distanceToSquared(c.position)<800**2))return
    this.coverage=range
    this.eye.copy(c.position)
    const g=this.rails.geometry,attr=g.index!,out=attr.array
    let count=0
    if(!range){
      out.set(this.complete)
      count=this.complete.length
    }else for(const v of this.sections){
      if((v.x-this.eye.x)**2+(v.z-this.eye.z)**2>(range+v.r+880)**2)continue
      out.set(this.complete.subarray(v.start,v.end),count)
      count+=v.end-v.start
    }
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,count)
    attr.needsUpdate=true
    g.setDrawRange(0,count)
  }
  update(sim:Simulation,rig:CameraRig,pixelScale:number,wind:number,time:number,sea:number,districts:StationDistricts){
    const d=rig.distance,uniforms=this.uniforms
    this.relief.update(d,wind,time,sea)
    uniforms.heightNL.value=rig.height*pixelScale
    uniforms.spanNL.value=pixelScale
    uniforms.distant.value=rig.mapMix
    this.nodes.visible=d>950
    ;(this.rails.material as T.Material).depthTest=d<7400
    this.limit(rig.camera)
    this.regional.update(rig,districts)
    this.little.visible=d>694
    if(!this.little.visible)return
    ;(this.little.material as T.Material).depthTest=d<7400
    const matrix=new T.Matrix4(),color=new T.Color()
    let n=0
    for(const t of sim.trains){
      if(t.hidden)continue
      if(d>29000&&!t.line.fast&&t.id%4!==0)continue
      const p=t.pose()
      const width=clamp(d*.00231,3.8,185)
      matrix.makeRotationY(-Math.atan2(p.dz,p.dx))
      matrix.scale(new T.Vector3(Math.max(37,width*2.7),width*.9,width*1.2))
      matrix.setPosition(p.x,p.y+width,p.z)
      this.little.setMatrixAt(n,matrix)
      const c=t.stock.body
      this.little.setColorAt(n,color.setHex(c).multiplyScalar(1.26+nightLight.value*3))
      n++
    }
    this.little.count=n;this.little.instanceMatrix.needsUpdate=true
    if(this.little.instanceColor)this.little.instanceColor.needsUpdate=true
  }
}

