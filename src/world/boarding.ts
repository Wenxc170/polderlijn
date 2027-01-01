import * as T from 'three'
import {clamp,smooth} from '../core/math.ts'
import {doorCutoff,type Train,type Simulation} from '../core/sim.ts'
import {islands,platformLength,platformSide,platformSection} from '../core/fixtures.ts'
import {copingInset,ordinaryStation} from '../core/stationDesign.ts'
import {Batch,modelMat,shared} from './kit.ts'
import {person} from './props.ts'

// A single instance attribute per carriage drives all pairs of plug doors.
// Its sign picks the platform side. The last coach is modelled in reverse.
export const carriageMat=modelMat.clone()
carriageMat.customProgramCacheKey=()=>'platform-doors'
carriageMat.onBeforeCompile=(shader,r)=>{
  modelMat.onBeforeCompile(shader,r)
  shader.vertexShader='attribute float leaf; attribute float opening; attribute float visibilityFactor; varying float trainAlpha; varying float glazing;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      trainAlpha=visibilityFactor;
      glazing=step(2.5,leaf)*(1.-step(3.5,leaf));
      if(leaf>3.5){
        float a=opening+step(0.,position.z)*1.570796;
        float c=cos(a),s=sin(a);
        if(leaf>4.5){
          vec2 axle=vec2(-3.05+(leaf-5.)*1.528,.717);
          transformed.xy=axle+mat2(c,-s,s,c)*(position.xy-axle);
        }else transformed.xy+=vec2(s,c-1.)*.343;
      }
      if(leaf!=0.&&leaf<2.5&&position.z*opening>0.){
        float a=abs(opening);
        if(abs(leaf)<1.5){
          transformed.x+=leaf*.767*smoothstep(.14,1.,a);
          transformed.z+=sign(opening)*.092*smoothstep(0.,.22,a);
        }else{
          transformed.z+=sign(opening)*.741*smoothstep(0.,.58,a);
        }
      }`)
  shader.fragmentShader='varying float trainAlpha; varying float glazing;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    // Screen-door dissolve keeps the opaque, instanced material and
    // its depth writes. The cars in a train share a single fade curve.
    if(trainAlpha<.9999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=trainAlpha) discard;
    if(glazing>.5){
      vec3 normalW=inverseTransformDirection(normal,viewMatrix);
      vec3 ray=reflect(normalize(vWp-cameraPosition),normalW);
      float cosView=abs(dot(ray,normalW));
      float power=pow(1.-cosView,3.);
      vec2 st=vec2(dot(ray.xz,vec2(.8,.6)),ray.y);
      float m=sin(st.x*6.2+vWp.x*.021)+.33*cos(st.x*18.4);
      float h=smoothstep(.015,.05,st.y+.079*m);
      float light=daylight*smoothstep(-5.,.4,vWp.y);
      float band=smoothstep(.0,.18,st.y+.032*m)*(1.-smoothstep(.118,.315,st.y+.083*m));
      vec3 tint=mix(vec3(.031,.054,.087),vec3(.102,.226,.331)+.144*band,h);
      vec3 reflection=tint*light*(.183+.374*power);
      outgoingLight+=reflection+light*vec3(.082,.123,.187)*pow(max(0.,dot(ray,normalize(vec3(-.34,.62,.76)))),8.);
    }
    #include <opaque_fragment>`)
}
shared.add(carriageMat)
export class Entrances{
  slides:[number,number,number][]=[]
  locations:number[]=[]
  top=0
  roof=0
  front=0
  build(b:Batch,x:number,z:number,col:number,deck:boolean){
    const s=Math.sign(z)
    if(s>0)this.locations.push(x)
    // Vector-drawn vestibule, inner step, grab rails and backlit lintel.
    b.panel(x,2.08,z,1.63,2.57,0x1a2430)
    b.panel(x,2.01,z+s*.003,1.34,2.11,0x554a40,.161)
    b.panel(x,2.45,z+s*.005,.91,.831,0x2c4150,.028)
    b.panel(x,3.057,z+s*.006,1.21,.092,0xffe5a4,-1.377)
    b.panel(x,1.099,z+s*.006,1.48,.126,0xb6944e)
    for(const k of [-1,1]){
      b.panel(x+.647*k,1.967,z+s*.008,.058,1.709,0xeac25c)
      const u=x+.387*k,start=b.v.length/3
      b.panel(u,2.08,z+s*.011,.738,2.47,col)
      b.panel(u,2.47,z+s*.023,.486,1.18,0x142a3f,.51)
      b.panel(u,2.85,z+s*.035,.452,.23,0x345a74,.61)
      b.panel(u,1.63,z+s*.04,.18,.18,0x252d31)
      b.panel(u,1.63,z+s*.044,.093,.09,0xa6de3a,-.5)
      this.slides.push([start,b.v.length/3,k])
    }
    const start=b.v.length/3
    b.box(x,.962,s*1.199,1.536,.106,.811,0x5b666c)
    b.box(x,1.015,s*1.528,1.534,.029,.131,0xffca3f)
    this.slides.push([start,b.v.length/3,2])
    b.box(x,.85,z+s*.03,1.76,.098,.12,deck?0xf5c440:0xaeb4ad)
    b.panel(x,3.24,z+s*.046,.65,.09,0xffc736,-.54)
  }
  attach(g:T.BufferGeometry,capacity:number){
    const leaf=new Int8Array(g.attributes.position.count)
    for(const [a,b,k] of this.slides)leaf.fill(k,a,b)
    g.setAttribute('leaf',new T.BufferAttribute(leaf,1))
    const opening=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
    opening.setUsage(T.DynamicDrawUsage)
    g.setAttribute('opening',opening)
    return opening
  }
}
export function doorPhase(t:Train,sim:Simulation){
  if(!t.calling||t.model==='CARGO')return 0
  const a=sim.elapsed-t.callTime,b=sim.readyIn(t)
  const along=t.link.port(t.from)*(t.finished?-1:1)
  return smooth(doorCutoff,4.4,Math.min(a,b))*platformSide(t.floor,t.platform)*along
}

// The same people are used by all stations. Their gait is tied to distance
// along a short path, so it also pauses and changes speed with the trains.
export const walkMat=modelMat.clone()
walkMat.customProgramCacheKey=()=>'boarding'
walkMat.onBeforeCompile=(shader,r)=>{
  modelMat.onBeforeCompile(shader,r)
  shader.vertexShader='attribute vec2 stride; varying float visibility;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float side=sign(position.z),wave=sin(stride.x)*side;
      if(position.y<.848&&abs(position.z)<.235){
        transformed.x+=.319*wave*(.846-position.y);
        transformed.y+=.068*max(0.,cos(stride.x)*side)*(1.-smoothstep(.09,.579,position.y));
      }
      if(position.y>.848&&abs(position.z)>.205)transformed.x-=.293*wave*max(0.,1.336-position.y);
      transformed.y+=.032*abs(sin(stride.x));
      visibility=stride.y;`)
  shader.fragmentShader='varying float visibility;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(visibility<.998&&fract(dot(gl_FragCoord.xy,vec2(.75487767,.56984029)))>visibility)discard;`)
}
shared.add(walkMat)
function retractableStep(){
  const b=new Batch()
  b.box(0,-.031,0,1.413,.073,1,0x676d71)
  for(const s of [-1,1])b.box(s*.646,.011,0,.068,.024,1,0xf5bd24)
  const m=new T.InstancedMesh(b.geometry(),modelMat,64)
  m.count=0;m.frustumCulled=false;m.receiveShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
}
export class Boarding {
  private step=retractableStep()
  pool=Array.from({length:10},(_,i)=>{
    const g=person(i).geometry(true)
    const stride=new T.InstancedBufferAttribute(new Float32Array(64*2),2)
    stride.setUsage(T.DynamicDrawUsage)
    g.setAttribute('stride',stride)
    const m=new T.InstancedMesh(g,walkMat,64)
    m.receiveShadow=true;m.frustumCulled=false;m.count=0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return {m,stride}
  })
  matrix=new T.Matrix4()
  constructor(parent:T.Group){
    parent.add(this.step)
    for(const {m} of this.pool)parent.add(m)
  }
  begin(){this.step.count=0;for(const {m} of this.pool)m.count=0}
  add(t:Train,sim:Simulation,index:number,centroid:number,tail:boolean,positions:number[]){
    const left=sim.readyIn(t),elapsed=sim.elapsed-t.callTime,side=platformSide(t.floor,t.platform)
    const origin=t.from===t.origin,access=t.usage(t.from)
    const along=t.link.port(t.from)*(t.finished?-1:1)
    const plan=ordinaryStation(t.floor),section=platformSection(t.floor),z=t.floor.railOffset(t.platform)+side*1.215
    // The stopping point is the physical bank, which may be offset from the
    // parent station or one storey below it. Keep both feet on the platform.
    const st=t.floor,max=platformLength(st)*.5-.681
    const island=section?.rhine?islands(st)[st.lanes.indexOf(t.platform)]:0
    for(const [door,offset] of positions.entries()){
      const seed=t.id+index*13+door*23+t.stops*31
      const x=along*(centroid+offset*(tail?-1:1))
      if(Math.abs(x)>max-.4)continue
      // On a chamfered platform the outermost vestibule can be beyond
      // the standard plug step. Extend it only while that door is open.
      const gap=copingInset(section,x,island,-side)
      if(gap>.058&&this.step.count<this.step.instanceMatrix.count){
        const depth=(.347+gap)*smooth(.04,.598,Math.abs(doorPhase(t,sim)))
        const p=st.local(x,st.railOffset(t.platform)+side*(1.941+depth*.5))
        this.matrix.makeRotationY(-Math.atan2(st.axis.z,st.axis.x))
        this.matrix.elements[8]*=depth
        this.matrix.elements[10]*=depth
        this.matrix.setPosition(p.x,st.y+1.035,p.z)
        this.step.setMatrixAt(this.step.count++,this.matrix)
      }
      const go=along*(tail?-1:1)*(offset>0?-1:1)
      // Load and unload in separate waves. Respect pick-up / set-down only stops.
      for(const out of [true,false]){
        if(out&&(access===2||origin&&!t.stops)||!out&&(access===1||t.finished))continue
        const available=elapsed+left
        const secs=(out?elapsed:left)-4-(seed%9)*.132
        const phase=secs/Math.min(3,available/7.33)
        if(phase<0||phase>8)continue
        const id=(seed+(out?7:2))%this.pool.length
        const {m,stride}=this.pool[id]
        if(m.count>=m.instanceMatrix.count)continue
        const sign=out?1:-1
        const a=clamp(phase*.53)
        const turn=smooth(.947,2.38,phase)
        const u=clamp(x+go*Math.max(0,phase-1.09)*turn*.789,-max,max)
        const v=z+side*((plan?.paired?2.027:(plan?1.856:2.385)+copingInset(section,u,island,-side))*a+.049*turn)
        const p=st.local(u,v)
        const facing=sign*side*Math.PI*.5
        const angle=Math.atan2(st.axis.z,st.axis.x)+facing*(1-go*sign*turn)
        const vis=smooth(.04,.422,phase)*(1-smooth(6.61,7.917,phase))
        this.matrix.makeRotationY(-angle)
        this.matrix.setPosition(p.x,st.y+1.048+.027*a,p.z)
        stride.setXY(m.count,phase*5.616*sign,vis)
        m.setMatrixAt(m.count++,this.matrix)
      }
    }
  }
  end(){
    this.step.visible=this.step.count>0
    if(this.step.visible)this.step.instanceMatrix.needsUpdate=true
    for(const {m,stride} of this.pool){
      m.visible=m.count>0
      if(m.count){m.instanceMatrix.needsUpdate=true;stride.needsUpdate=true}
    }
  }
}

