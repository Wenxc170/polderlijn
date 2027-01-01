import * as T from 'three'
import {dist2,type Grid,type Pose,type XZ} from '../core/math.ts'
import type {Link,Network,Station} from '../core/network.ts'
import type {CameraRig} from '../view/camera.ts'
import type {StationDistricts} from './district.ts'
import type {Geography} from './geography.ts'
import {canStreamBuild,nightLight,recordStreamBuild} from './kit.ts'
import {streetsAt} from './roadPlan.ts'
import {covered} from './roadProfile.ts'
import {frontage,plaza,quayEnd,streetExtent,streetProfile} from './streetPlan.ts'
import {districtStreets} from './districtStreets.ts'
import {streetJoins} from './districtLinks.ts'
import {stationAccess} from './neighbourhood.ts'
import {airportDE} from '../core/network.ts'

type Tile=XZ & {e:Link,start:number,end:number,seen:number}
type Entry={mesh?:T.Mesh,last:number}
class Ribbon {
  private german:boolean
  constructor(german=false){this.german=german}
  xyz:number[]=[]
  uv:number[]=[]
  index:number[]=[]
  pair(p:Pose,d:number,side:number){
    for(const w of [-4.13,5.88]){
      this.xyz.push(p.x-p.dz*w*side,p.y+.207,p.z+p.dx*w*side)
      this.uv.push(w+(this.german?20:0),d)
    }
  }
  join(){
    const i=this.xyz.length/3-4
    this.index.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  geometry(){
    if(!this.index.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.index)
    return g
  }
}

// Stream a single ribbon per tile in the gap between the detailed railway
// and the national diagram. Use exactly the same seams as the near meshes.
export class RoadHorizon {
  private used=new Map<Tile|Station,Entry>()
  private mat=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),nightLight,center:{value:new T.Vector2()},zoom:{value:0},radius:{value:0}},
    fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec2 center;
      varying vec2 stripe;
      varying float range;
      #include <fog_pars_vertex>
      void main(){
        stripe=uv;range=distance(center,position.xz);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float nightLight,zoom,radius;
      varying vec2 stripe;
      varying float range;
      #include <fog_pars_fragment>
      void main(){
        float a=(1.-smoothstep(1370.,2660.,zoom))*(1.-smoothstep(radius*.78,radius,range));
        if(a<.025)discard;
        bool german=stripe.x>9.;float w=stripe.x-(german?20.:0.);
        vec3 surface=vec3(.112,.124,.127);
        surface=mix(surface,vec3(.47,.404,.311),smoothstep(3.24,3.68,abs(w)));
        surface=mix(surface,german?vec3(.173,.182,.163):vec3(.44,.121,.072),smoothstep(3.73,4.19,w));
        float paint=(1.-smoothstep(.04,.37,abs(abs(w)-3.1)))+.59*(1.-smoothstep(.02,.39,abs(w)))*step(.46,fract(stripe.y*.083));
        surface=mix(surface,vec3(.79,.784,.708),paint*.47*(1.-smoothstep(600.,1600.,zoom)));
        gl_FragColor=vec4(surface*mix(1.,.229,nightLight),a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  private line(net:Network,geo:Geography,t:Tile){
    const line=new Ribbon(t.e.a.country==='DE')
    for(const {side,runs} of streetsAt(net,geo,t.e)){
      for(const {nodes,first,last,work} of runs){
        if(nodes[first].d>=t.end||nodes[last].d<t.start)continue
        let start=true
        for(let i=first;i<last;i++){
          const p=nodes[i],q=nodes[i+1],d=(p.d+q.d)*.5
          if(d<t.start)continue
          if(d>=t.end)break
          if(work&&covered(work)&&i>=work.lo&&i<work.hi){start=true;continue}
          if(start)line.pair({...p,y:Math.max(p.y,p.ground)},p.s,side)
          line.pair({...q,y:Math.max(q.y,q.ground)},q.s,side)
          line.join()
          start=false
        }
      }
    }
    return line.geometry()
  }
  private town(net:Network,geo:Geography,st:Station){
    const line=new Ribbon(st.country==='DE')
    const {front,rear,lo,hi}=frontage(st),spec=plaza(st)
    if(spec){
      const [a,b,z]=spec
      for(const u of [a,b])line.pair({...st.local(u,z),dx:st.axis.x,dz:st.axis.z,y:st.ground,grade:0},u,1)
      line.join()
      return line.geometry()
    }
    const gates=st.edges.flatMap(e=>streetsAt(net,geo,e).map(p=>e.a===st?p.a:p.b))
    const strip=(a:number,b:number,z:number,angle=0)=>{
      let [left,right]=streetExtent(net,geo,st,a,b,z,angle,6.935)
      if(!angle)for(const g of gates){
        if(!g||g.st!==st||g.z!==z||st.canal&&g.port>0)continue
        if(g.port<0)left=-g.u
        else right=g.u
      }
      // At a fork the tracks can clip the apron to one side of the
      // entrance. Don't draw a motor road over its footpath or garden
      // when the detailed station streams out.
      if(st.country==='DE'&&!angle&&(left> -21||right<21||airportDE.has(st.code)||st.code==='DMMHG')){
        const plan=districtStreets(net,geo,st)
        const span=plan.roadRange(a,b,z,0,6.935)
        left=span[0];right=span[1]
        if(right-left<18)return
        if(!plan.connects(left,z,0)&&!plan.connects(right,z,0)&&
          !streetJoins(net,geo,st).some(j=>j.a.v===z)&&
          !stationAccess(net,geo,st).some(m=>st.coords(m.x,m.z).v*z>0))return
      }
      if(right-left<18)return
      const {x,z:v}=st.axis,dx=angle?-v:x,dz=angle?x:v
      const profile=streetProfile(st,z),count=profile?Math.ceil((right-left)/8):1
      for(let i=0;i<=count;i++){
        const d=i===count?right:left+(right-left)*i/count
        const p=angle?st.local(-z,d):st.local(d,z)
        line.pair({...p,dx,dz,y:profile?profile(d):st.ground,grade:0},d,z>0?1:-1)
        if(i)line.join()
      }
    }
    strip(lo,hi,front)
    const short=st.country==='NL'&&!st.urban&&!st.canal
    strip(short?-99:lo,short?99:hi,rear)
    if(st.canal)strip(-147,quayEnd(st),-106,Math.PI/2)
    return line.geometry()
  }
  update(parent:T.Group,net:Network,geo:Geography,rig:CameraRig,districts:StationDistricts,grid:Grid<Tile>,frame:number){
    const c=rig.center,d=rig.distance
    if(!rig.section&&d<2660){
      const radius=Math.min(2540,Math.max(rig.eyeLevel?1390:1030,d*1.25))
      const u=this.mat.uniforms
      u.center.value.set(c.x,c.z);u.zoom.value=d;u.radius.value=radius
      const want:(Tile|Station)[]=[],reach=radius+175
      grid.visit(c.x,c.z,reach,t=>{if(t.seen!==frame&&dist2(t,c)<reach*reach)want.push(t)})
      net.stationGrid.visit(c.x,c.z,reach,st=>{
        if(!districts.visible.has(st)&&dist2(st,c)<reach*reach)want.push(st)
      })
      want.sort((a,b)=>dist2(a,c)-dist2(b,c))
      for(const t of want){
        let entry=this.used.get(t)
        if(!entry){
          if(!canStreamBuild())continue
          const start=performance.now()
          const g='e' in t?this.line(net,geo,t):this.town(net,geo,t)
          entry={last:frame}
          if(g){
            const mesh=entry.mesh=new T.Mesh(g,this.mat)
            mesh.renderOrder=-1
            parent.add(mesh)
          }
          this.used.set(t,entry)
          recordStreamBuild(start)
        }
        if(entry.mesh)entry.mesh.visible=true
        entry.last=frame
      }
    }
    for(const [t,entry] of this.used)if(entry.last!==frame){
      if(entry.mesh)entry.mesh.visible=false
      if(frame-entry.last>177||this.used.size>280){
        entry.mesh?.geometry.dispose();entry.mesh?.removeFromParent()
        this.used.delete(t)
      }
    }
  }
}
