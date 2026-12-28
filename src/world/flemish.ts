import * as T from 'three'
import {TAU} from '../core/math.ts'
import {Batch, daylight, nightLight, type Pt} from './kit.ts'
import {gothic,clock} from './architecture.ts'
import {pennant} from './southHalls.ts'
import type {Props} from './props.ts'

const silver=0xdbdfdf,iron=0x76858f,white=0xf5f1dd
const sand=0xd7bc94,cream=0xe9d5b4,brick=0xab6743,copper=0x386963,roof=0x434950

// The polished spheres reflect a stylised skyline. A single instanced draw
// carries the silhouettes, riveted seams and the illuminated observation strip.
function mirrors(p:Props,centres:Pt[]){
  const mat=new T.ShaderMaterial({
    fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),daylight,nightLight},
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 wp,nrm,panel;
      void main(){
        vec4 local=instanceMatrix*vec4(position,1.);
        vec4 mvPosition=modelViewMatrix*local;
        wp=(modelMatrix*local).xyz;
        nrm=normalize(mat3(modelMatrix)*normal);
        panel=normal;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform float nightLight,daylight;
      varying vec3 wp,nrm,panel;
      void main(){
        vec3 n=normalize(nrm),eye=normalize(wp-cameraPosition);
        vec3 r=reflect(eye,n);
        float h=r.y,a=atan(r.z,r.x);
        vec3 sky=mix(vec3(.94,.94,.87),vec3(.175,.454,.747),smoothstep(.01,.91,h));
        sky+=.18*smoothstep(.24,.89,sin(5.2*a+1.7*h)*cos(14.*h))*max(h,0.);
        float street=.03+.082*fract(sin(floor(a*13.))*54.7521);
        vec3 base=mix(vec3(.301,.331,.272),vec3(.044,.093,.11),smoothstep(-.85,.005,h));
        vec3 c=mix(base,sky,smoothstep(street-.014,street+.005,h));
        c+=vec3(.84,.78,.63)*exp(-42.*abs(h+.45-.134*sin(a*6.)))*.52;
        c*=.113+.967*daylight;
        vec3 lo=vec3(.456,.751,.582);
        c+=vec3(1.,.93,.74)*4.2*pow(max(dot(r,normalize(lo)),0.),113.);
        float seam=abs(fract(atan(panel.z,panel.x)*3.82)-.5);
        float band=abs(fract(asin(clamp(panel.y,-1.,1.))*5.1)-.5);
        c*=.78+.22*smoothstep(.006,.047,min(seam,band));
        float glass=1.-smoothstep(.048,.073,abs(panel.y-.049));
        c=mix(c,vec3(.025,.058,.095)+vec3(1.,.548,.172)*nightLight*.95,glass*smoothstep(.039,.095,seam));
        c+=vec3(.89,.92,1.)*(.28+.72*nightLight)*pow(1.-abs(dot(n,eye)),2.);
        c+=vec3(1.,.75,.47)*nightLight*smoothstep(.953,.985,1.-abs(panel.y+.338));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const balls=new T.InstancedMesh(new T.SphereGeometry(4.79,40,26),mat,centres.length)
  const m=new T.Matrix4()
  centres.forEach((q,i)=>balls.setMatrixAt(i,m.makeTranslation(...q)))
  balls.castShadow=true
  p.root.add(balls)
}

// Rotate the (1,1,1) body diagonal of a cube onto the vertical. The other
// two basis vectors lie in a plane orthogonal to that diagonal.
export function atomium(b:Batch,y=0,p?:Props){
  const x=-24,z=-73.91,nodes:Pt[]=[]
  const yaw=.126,d=11.368
  for(let i=0;i<8;i++){
    const a=i&1?1:-1,c=i&2?1:-1,e=i&4?1:-1
    const u=d*(a-c)/Math.SQRT2,v=d*(a+c-2*e)/Math.sqrt(6)
    nodes.push([x+u*Math.cos(yaw)-v*Math.sin(yaw),y+27.48+d*(a+c+e)/Math.sqrt(3),z+u*Math.sin(yaw)+v*Math.cos(yaw)])
  }
  nodes.push([x,y+27.48,z])
  for(let i=0;i<8;i++){
    b.beam(nodes[i],nodes[8],1.284,silver,1.53)
    for(let bit=1;bit<=4;bit*=2)if(!(i&bit))b.beam(nodes[i],nodes[i+bit],1.429,silver,1.453)
  }
  for(const i of [1,2,4]){
    const [u,h,v]=nodes[i],a=Math.atan2(v-z,u-x)
    for(const k of [-1,1]){
      const dx=3.1*k*Math.sin(a),dz=-3.1*k*Math.cos(a)
      b.beam([u+dx,y+.17,v+dz],[u,h,v],1.771,iron,1.378)
      b.beam([u+dx,y+.19,v+dz],[u,h-4.327,v],.312,white,.316,-.172)
      b.box(u+dx,y+.25,v+dz,3.546,.539,3.51,white)
    }
  }
  b.cylinder(x,y+1.92,z,7.41,3.661,0x3e576b,7.05,24,.45)
  b.cylinder(x,y+3.811,z,8.1,.626,white,7.388,24)
  b.cylinder(x,y+.05,z,19.833,.166,0xb7aea1,19.833,24)
  if(p){
    mirrors(p,nodes)
    for(let j=0;j<28;j++){
      const a=j*TAU/28
      if(j%2)p.person(x+12.38*Math.cos(a),y+.162,z+12.38*Math.sin(a),a-.26)
      else p.lamp(x+17.209*Math.cos(a),y+.16,z+17.209*Math.sin(a))
    }
    for(let k=0;k<3;k++){
      const a=k*TAU/3+yaw
      b.at(x,y,z,a,()=>{
        b.slab(13.209,.164,0,12.366,3.417,0xe5d5bc)
        for(const s of [-1,1])b.box(14.02,.264,s*1.811,11.363,.245,.279,0xece0cf)
      })
    }
  }else for(const [u,h,v]of nodes)b.orb(u,h,v,4.79,4.79,4.79,silver,10,6)
}

// The brick cloth hall and the later octagonal sandstone crown of Bruges.
export function belfry(b:Batch,y=0,p?:Props){
  b.at(-27.452,y,-57.65,0,()=>{
    b.box(0,4.672,0,54.248,9.359,10.989,brick)
    b.extrudeX(-27.518,27.518,[[9.27,-5.88],[15.751,0],[9.27,5.88]],roof)
    b.box(0,13.431,.23,11.872,26.83,11.623,0xa96139)
    b.box(0,29.584,.23,10.08,11.641,10.31,0xbb7951)
    for(const h of [12.342,20.675,25.141,33.05,34.27]){
      const w=h<26?12.254:10.87
      b.box(0,h,.23,w,.5,w,cream)
    }
    b.cylinder(0,41,.23,5.94,14.24,sand,5.414,8)
    b.cylinder(0,47.985,.23,5.847,.73,cream,5.942,8)
    if(!p)return
    for(let i=0;i<8;i++){
      b.at(0,0,.23,i*TAU/8+Math.PI/8,()=>{
        for(const x of [-.913,.913]){
          gothic(b,x,41.871,5.37,1.342,6.738,cream,.217)
          for(let k=0;k<5;k++)b.box(x,39.347+1.347*k,5.481,1.136,.188,.162,0x3b4250)
        }
        b.box(0,46.731,5.157,3.841,.652,.247,0xb7976b)
        for(let j=-2;j<=2;j++)b.box(j*.859,48.846,5.25,.538,1.111,.467,sand)
      })
      b.at(0,0,.23,i*TAU/8,()=>{
        b.cylinder(0,41.845,5.448,.429,14.537,cream,.338,6)
        b.cylinder(0,49.597,5.38,.642,1.963,sand,.23,6)
      })
    }
    b.cylinder(0,48.452,.23,4.922,.484,copper,4.922,8)
    pennant(b,0,48.661,.23,false,1.22)
    for(const s of [-1,1]){
      for(const k of [-1,1]){
        b.cylinder(5.693*s,13.616,k*5.363+.23,.913,27.24,0xb97b52,.811,8)
        b.cylinder(5.693*s,28.144,k*5.363+.23,.98,3.549,roof,.06,8)
        b.cylinder(4.746*s,29.806,k*4.836+.23,.462,10.149,sand,.437,8)
        b.cylinder(4.746*s,35.61,k*4.836+.23,.556,1.957,copper,.144,8)
      }
      for(let j=0;j<6;j++){
        const u=s*(8.289+j*3.343)
        gothic(b,u,2.151,5.537,2.67,3.604,cream,.32)
        gothic(b,u,7.161,5.549,1.863,2.361,cream,.54)
        b.box(u,11.13,3.798,1.69,2.557,1.454,brick)
        b.cylinder(u,12.824,3.798,1.437,1.641,roof,.021,4)
      }
      b.box(s*16.484,5.257,5.589,20.551,.339,.29,cream)
      b.box(s*16.484,9.079,5.596,20.551,.339,.29,sand)
      for(const h of [7.428,15.71,22.359])gothic(b,s*3.192,h,6.108,1.376,2.614,sand,.412)
    }
    gothic(b,0,2.37,6.111,4.102,4.553,cream,.231)
    gothic(b,0,9.365,6.11,2.243,3.813,cream,.31)
    for(let i=0;i<4;i++){
      b.at(0,0,.23,i*Math.PI/2,()=>{
        b.ring(0,29.222,5.267,3.641,.419,0xe3ac53,28)
        clock(b,0,29.222,5.328,3.34,i===0?p:undefined)
      })
    }
  })
}
