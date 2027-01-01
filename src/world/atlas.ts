import * as T from 'three'
import type { Geography } from './geography.ts'
import {AtlasScenery} from './atlasScenery.ts'
import { Regional } from './regional.ts'
import type {StationDistricts} from './district.ts'
import { clamp, dist2, Rng, smooth, terrain, type XZ } from '../core/math.ts'
import type { Simulation, Train } from '../core/sim.ts'
import type { Link, Network, Station } from '../core/network.ts'
import type { CameraRig } from '../view/camera.ts'
import { Batch, Instances, nightLight } from './kit.ts'
import {livery} from '../core/identity.ts'

const fogVert=`
uniform float spanNL, heightNL, distant;
varying float vFog;
`
const fogFrag=`
varying float vFog;
uniform vec3 mistNL;
uniform float nightLight;
`
type Marker={link:Link,from:Station,finished:boolean,pos:number,platform:number,entry:number,
  x:number,y:number,z:number,angle:number,hex:number}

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
  marked:Train[]=[]
  private markers:Marker[]=[]
  private markerMatrix=new T.Matrix4()
  private scale=new T.Vector3()
  private fade=new T.Vector3()
  private paint=new T.Color()
  private frame=new T.Frustum()
  private bound=new T.Sphere()
  private width=-1
  private light=-1
  relief:AtlasScenery
  uniforms={spanNL:{value:1},heightNL:{value:900},distant:{value:0},atlasMix:{value:0},tunnelMix:{value:0},overview:{value:0},nightLight,mistNL:{value:new T.Color()}}
  constructor(net:Network,sim:Simulation,scene:T.Scene,geo:Geography){
    this.relief=new AtlasScenery(net,geo)
    this.root.add(this.relief.root)
    const pts:number[]=[],offset:number[]=[],index:number[]=[],kinds:number[]=[]
    for(const l of net.routes.concat([...net.outlets.values()])){
      const start=index.length
      let prior=-1
      for(let j=0;j<l.pointCount;j++){
        if(j%4!==0 && j!==l.pointCount-1 && !l.tunnels.length)continue
        const p=l.sample(j)
        const i=pts.length/3
        const y=Math.max(.25,p.y-.2)
        const lift=Math.max(0,terrain(p.x,p.z)+1.27-y)
        const bore=l.isUnderground(p.s)?1:0
        for(const k of [-1,1]){
          pts.push(p.x,y,p.z)
          offset.push(-p.dz*k,p.dx*k,k*(1+p.s))
          kinds.push(l.mode==='single'?0:l.mode==='double'?1:2,lift,bore)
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
    g.setAttribute('kind',new T.Float32BufferAttribute(kinds,3))
    this.complete=new Uint32Array(index)
    g.setIndex(new T.BufferAttribute(this.complete.slice(),1).setUsage(T.DynamicDrawUsage))
    g.computeBoundingSphere()
    this.rails=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:this.uniforms,
      side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:fogVert+`
        attribute vec3 side;
        attribute vec3 kind;
        uniform float atlasMix,tunnelMix;
        varying float across,lineKind,vScale,chainage,subsurface;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float wpp=max(0.,-p.z)*.67/heightNL;
          vScale=smoothstep(770.,4700.,-p.z);
          float w=mix(4.9,max(4.,wpp*(kind.x==0.?1.84:2.46)),vScale);
          if(kind.z>.5)w*=mix(.51,1.,smoothstep(.04,.84,vScale));
          // Switch to surface-projected notation as the physical tiles fade.
          float map=max(atlasMix,smoothstep(629.,844.,-p.z));
          // A tunnel is already below the terrain. Fade the projected
          // line in place rather than moving a line up through the soil.
          float rise=kind.z>.5?1.:map;
          vec3 coord=position+vec3(side.x*w,max(.036,wpp*.59)+kind.y*rise,side.y*w);
          across=sign(side.z);lineKind=kind.x;
          chainage=abs(side.z)-1.;subsurface=kind.z;
          vFog=smoothstep(320.,690.,-p.z);
          if(kind.z>.5)vFog=tunnelMix;
          else if(kind.y>1.)vFog*=map;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(coord,1.);
        }`,
      fragmentShader:fogFrag+`
        varying float across,lineKind,vScale,chainage,subsurface;
        void main(){
          float d=abs(across);
          vec3 stroke=lineKind<.5?vec3(.036,.188,.229):vec3(.013,.066,.155);
          if(lineKind>1.5)stroke=vec3(.606,.183,.079);
          stroke=mix(stroke,vec3(.86,.63,.18),nightLight*.76);
          vec3 edge=mix(vec3(.94,.927,.759),vec3(.049,.107,.18),nightLight);
          vec3 mapped=mix(stroke,edge,smoothstep(.38,.582,d));
          vec3 col=mix(vec3(.135,.132,.123)*(1.-.7*nightLight),mapped,vScale);
          float a=vFog*(1.-smoothstep(.76,1.,d));
          if(subsurface>.5){
            // A broad grey dash over the streets looks like a broken road.
            // Introduce underground routes as fine blue lines on the map.
            float wide=smoothstep(.04,.84,vScale);
            col=mix(mix(vec3(.018,.078,.16),vec3(.127,.309,.378),nightLight),col,wide);
            a*=mix(mix(.29,.87,smoothstep(.23,.37,fract(chainage/35.))),1.,wide);
          }
          if(a<.012)discard;
          gl_FragColor=vec4(col,a);
          #include <colorspace_fragment>
        }`
    }))
    this.rails.renderOrder=3
    const nodes=new T.BufferGeometry()
    nodes.setAttribute('position',new T.Float32BufferAttribute(net.stations.flatMap(s=>[s.x,Math.max(1,s.y)+1.4,s.z]),3))
    nodes.setAttribute('rank',new T.Float32BufferAttribute(net.stations.map(s=>s.tram?-1:s.rank),1))
    this.nodes=new T.Points(nodes,new T.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:fogVert+`
        attribute float rank;varying float R;
        uniform float overview;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vFog=smoothstep(1000.,2600.,-p.z);
          if(rank<0.)vFog*=1.-smoothstep(4600.,6800.,-p.z);
          R=rank;
          gl_Position=projectionMatrix*p;
          float mainLine=mix(1.12,.89,distant);
          float fade=overview*(1.-smoothstep(.4,2.8,rank));
          vFog*=1.-fade*.808;
          gl_PointSize=(rank>2.5?13.7:rank>1.5?9.3:rank>.5?6.6:5.1)*spanNL*mainLine*(1.-fade*.43);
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
    const capacity=sim.day?6144:sim.trains.length+6
    this.little=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({transparent:true}),capacity)
    this.little.count=0
    this.little.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.little.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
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
    uniforms.overview.value=smooth(35400,139000,d)
    uniforms.atlasMix.value=smooth(493,751,d)
    uniforms.tunnelMix.value=smooth(950,1700,d)
    this.nodes.visible=d>950
    ;(this.rails.material as T.Material).depthTest=d<7400
    this.limit(rig.camera)
    this.regional.update(rig,districts)
    this.little.visible=d>568
    if(!this.little.visible){this.marked.length=0;return}
    ;(this.little.material as T.Material).depthTest=d<7400
    const matrix=this.markerMatrix,c=rig.camera,width=clamp(d*.00231,3.8,185)
    const scale=this.scale.set(Math.max(37,width*2.7),width*.9,width*1.2)
    const light=1.26+nightLight.value*3
    this.frame.setFromProjectionMatrix(matrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    let n=0,placed=false,painted=false
    for(const t of sim.running){
      if(d>29000&&!t.line.fast&&t.id%4!==0)continue
      const link=t.link
      if(t.pos>=0&&t.pos<=link.length){
        // A point on the curve is at most half its length from the midpoint
        // of the two deck endpoints (triangle inequality). Allow for raised
        // terrain, the marker and both platform fans before rejecting it.
        const a=link.floorA,b=link.floorB
        this.bound.center.set((a.x+b.x)*.5,40+width,(a.z+b.z)*.5)
        this.bound.radius=link.length*.5+128+scale.x+Math.max(12,Math.abs(t.platform),Math.abs(t.entry))
        if(!this.frame.intersectsSphere(this.bound))continue
      }
      if(d<=694&&!t.underground)continue
      // Keep the exact pose inputs at each instance slot. A paused seek,
      // replatforming or a camera cut must invalidate the right instances.
      const from=t.from,replaced=this.marked[n]!==t
      const m=this.markers[n]??={link,from,finished:false,pos:NaN,platform:0,entry:0,x:0,y:0,z:0,angle:0,hex:-1}
      const moved=replaced||m.link!==link||m.from!==from||m.finished!==t.finished||
        m.pos!==t.pos||m.platform!==t.platform||m.entry!==t.entry
      if(moved){
        const p=t.pose()
        m.link=link;m.from=from;m.pos=t.pos;m.finished=t.finished;m.platform=t.platform;m.entry=t.entry
        m.x=p.x;m.y=Math.max(p.y,terrain(p.x,p.z)+1);m.z=p.z;m.angle=-Math.atan2(p.dz,p.dx)
      }
      if(moved||width!==this.width){
        matrix.makeRotationY(m.angle).scale(scale).setPosition(m.x,m.y+width,m.z)
        if(t.line.onward&&t.visibleFraction<1)matrix.scale(this.fade.setScalar(t.visibleFraction))
        this.little.setMatrixAt(n,matrix)
        placed=true
      }
      const hex=livery(t).hex
      if(replaced||m.hex!==hex||light!==this.light){
        this.little.setColorAt(n,this.paint.setHex(hex).multiplyScalar(light))
        m.hex=hex;painted=true
      }
      this.marked[n]=t
      n++
    }
    this.width=width;this.light=light
    this.marked.length=this.little.count=n
    if(placed){
      const m=this.little.instanceMatrix
      m.clearUpdateRanges();m.addUpdateRange(0,n*16);m.needsUpdate=true
    }
    if(painted){
      const color=this.little.instanceColor!
      color.clearUpdateRanges();color.addUpdateRange(0,n*3);color.needsUpdate=true
    }
  }
}

