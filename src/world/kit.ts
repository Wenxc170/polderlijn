import * as T from 'three'
import { TAU } from '../core/math.ts'

export type Pt=[number,number,number]
export type Pair=[number,number]
const col=new T.Color()
const palette=new Map<number,Pt>()
export function linear(c:number):Pt{
  let t=palette.get(c)
  if(t)return t
  col.setHex(c);t=[col.r,col.g,col.b]
  palette.set(c,t)
  return t
}
export function shade(c:number,strength:number){
  return col.setHex(c).multiplyScalar(strength).getHex()
}
export const daylight={value:1}
export const nightLight={value:0}
export const snowCover={value:0}
export const eerie={value:0}
export const zone={value:new T.Vector4(1e5,1e5,1,0)}
export const deck={value:new T.Vector4(0,0,0,0)}
export const modelMat = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
modelMat.shadowSide=T.DoubleSide
modelMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{daylight,nightLight,snowCover,eerie,zone,deck})
  shader.vertexShader='attribute float lamp; varying float vLamp; varying vec3 vWp; varying float vUp;\n'+shader.vertexShader
    .replace('#include <project_vertex>', `#include <project_vertex>
        vLamp=lamp;
        vec4 wp=vec4(transformed,1.);
        vec3 wn=normal;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
          wn=mat3(instanceMatrix)*wn;
        #endif
        vWp=(modelMatrix*wp).xyz;
        vUp=normalize(mat3(modelMatrix)*wn).y;`)
  shader.fragmentShader='varying float vLamp; varying vec3 vWp; varying float vUp; uniform float daylight,nightLight,snowCover,eerie; uniform vec4 zone,deck;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      if(vLamp > -0.1 && vLamp < 0.1 && vUp>.48)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),snowCover*smoothstep(.48,.92,vUp)*.91);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(nightLight>.001||deck.y<-.1||deck.y<deck.x-3.){
        vec2 delta=vWp.xz-zone.xy;
        vec2 p=vec2(dot(delta,zone.zw),dot(delta,vec2(-zone.w,zone.z)));
        float l=abs(p.y)-deck.w;
        float apron=(1.-smoothstep(37.,61.,abs(p.x)))*(1.-smoothstep(14.,21.,l));
        float fall=1.-smoothstep(4.5,11.,abs(vWp.y-deck.y));
        float shaft=abs(fract(p.x/13.)-.5)*2.;
        float spot=apron*fall*(.48+.61*pow(shaft,2.));
        float st=(1.-smoothstep(.6,7.,abs(p.y-deck.z)))*(1.-smoothstep(94.,132.,abs(p.x)))*max(0.,1.-.12*abs(vWp.y-deck.x));
        float wall=(1.-smoothstep(2.,11.,abs(p.y+23.+deck.w)))*(1.-smoothstep(38.,64.,abs(p.x)))*(1.-smoothstep(9.,33.,vWp.y-deck.x));
        vec3 local=vec3(1.,.64,.29)*(spot*1.15+st*(.15+.41*pow(shaft,2.)))+vec3(1.,.63,.35)*wall*.54;
        // A gallery in Munich is below the square but above sea level.
        // Only the station spotlights extend this far below local grade.
        float gallery=step(deck.y+3.,deck.x)*step(vWp.y,deck.x-.53);
        float lit=max(nightLight,step(vWp.y,-.1));
        totalEmissiveRadiance+=diffuseColor.rgb*(local*lit+vec3(1.,.83,.65)*spot*.81*gallery*(1.-lit));
      }
      if(vLamp>.001) {
        float on = smoothstep(0.25,1.0,vLamp);
        totalEmissiveRadiance+=mix(vec3(1.,.46,.117),vec3(1.,.73,.297),fract(vLamp*2.2))*vLamp*max(nightLight,step(vWp.y,-.1))*(1.34+.78*on);
        totalEmissiveRadiance.r+=eerie*vLamp*.38;
      } else if(vLamp<-.001) {
        totalEmissiveRadiance += diffuseColor.rgb*(-vLamp)*(.48+nightLight*1.28);
      }`)
}
export const glassMat = new T.MeshPhongMaterial({vertexColors:true,color:0xd4ecfa,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,specular:0xafcedc,shininess:50})
export const flatMat = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
export const shared=new Set<T.Material>([modelMat,glassMat,flatMat])
export function release(obj:T.Object3D) {
  obj.traverse(o=>{
    if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
      if(!o.geometry.userData.shared)o.geometry.dispose()
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!shared.has(m)&&!m.userData.shared){
          if(m.map&&!m.map.userData.shared)m.map.dispose()
          m.dispose()
        }
      }
      if(o instanceof T.InstancedMesh)o.dispose()
    }
  })
  obj.removeFromParent()
}

export const DETAIL_LAYER=1

let streamSpent=0
let streamImmediate=true
const STREAM_BUDGET_MS=5.5
export function beginStreamFrame(immediate:boolean){
  streamSpent=0
  streamImmediate=immediate
}
export function canStreamBuild(urgent=false){
  return urgent||streamImmediate||streamSpent<STREAM_BUDGET_MS
}
export function recordStreamBuild(startMs:number){
  streamSpent+=performance.now()-startMs
}

type BufferPack={v:Float32Array,n:Float32Array,rgb:Float32Array,light:Float32Array,idx:Uint32Array}
const packPool:BufferPack[]=[]
const emptyPack=():BufferPack=>({
  v:new Float32Array(2048*3),
  n:new Float32Array(2048*3),
  rgb:new Float32Array(2048*3),
  light:new Float32Array(2048),
  idx:new Uint32Array(4096)
})

// Small, indexed modelling toolkit. All static details in a district share one
// vertex buffer and one draw call. Local x runs along the rails and z to the right.
export class Batch {
  private vBuf:Float32Array
  private nBuf:Float32Array
  private rgbBuf:Float32Array
  private lightBuf:Float32Array
  private idxBuf:Uint32Array
  private vc=0
  private lc=0
  private ic=0
  ox=0
  oy=0
  oz=0
  c=1
  s=0
  constructor(){
    const p=packPool.pop()||emptyPack()
    this.vBuf=p.v;this.nBuf=p.n;this.rgbBuf=p.rgb;this.lightBuf=p.light;this.idxBuf=p.idx
  }
  get v(){return this.vBuf.subarray(0,this.vc)}
  get light(){return this.lightBuf.subarray(0,this.lc)}
  get index(){return this.idxBuf.subarray(0,this.ic)}
  private ensureV(addVerts:number){
    const need=this.lc+addVerts
    if(need<=this.lightBuf.length)return
    let cap=this.lightBuf.length*2
    while(cap<need)cap*=2
    const grow3=(src:Float32Array,used:number)=>{const out=new Float32Array(cap*3);out.set(src.subarray(0,used));return out}
    this.vBuf=grow3(this.vBuf,this.vc)
    this.nBuf=grow3(this.nBuf,this.vc)
    this.rgbBuf=grow3(this.rgbBuf,this.vc)
    const l=new Float32Array(cap);l.set(this.lightBuf.subarray(0,this.lc));this.lightBuf=l
  }
  private ensureI(addIdx:number){
    const need=this.ic+addIdx
    if(need<=this.idxBuf.length)return
    let cap=this.idxBuf.length*2
    while(cap<need)cap*=2
    const out=new Uint32Array(cap);out.set(this.idxBuf.subarray(0,this.ic));this.idxBuf=out
  }
  private recycle(){
    if(packPool.length<10&&this.lightBuf.length<=131072){
      packPool.push({v:this.vBuf,n:this.nBuf,rgb:this.rgbBuf,light:this.lightBuf,idx:this.idxBuf})
    }
    this.vc=this.lc=this.ic=0
  }
  transform(x:number,y:number,z:number):Pt{
    return [x*this.c-z*this.s+this.ox,y+this.oy,x*this.s+z*this.c+this.oz]
  }
  at(x:number,y:number,z:number,angle:number,f:()=>void){
    const {ox,oy,oz,c,s}=this
    this.ox=ox+x*c-z*s;this.oy=oy+y;this.oz=oz+x*s+z*c
    const a=Math.cos(angle),b=Math.sin(angle)
    this.c=c*a-s*b;this.s=s*a+c*b
    f()
    this.ox=ox;this.oy=oy;this.oz=oz;this.c=c;this.s=s
  }
  private vertex(p:Pt,nx:number,ny:number,nz:number,r:number,g:number,b:number,emit:number){
    this.ensureV(1)
    const k=this.vc,{c,s}=this
    const v=this.vBuf,n=this.nBuf,rgb=this.rgbBuf
    v[k]=this.ox+p[0]*c-p[2]*s;v[k+1]=this.oy+p[1];v[k+2]=this.oz+p[0]*s+p[2]*c
    n[k]=nx*c-nz*s;n[k+1]=ny;n[k+2]=nx*s+nz*c
    rgb[k]=r;rgb[k+1]=g;rgb[k+2]=b
    this.lightBuf[this.lc++]=emit
    this.vc=k+3
  }
  face(a:Pt,b:Pt,c:Pt,d:Pt|null,color:number,emit=0,fade=1){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
    const xx=y*w-z*v,yy=z*u-x*w,zz=x*v-y*u
    // A cycle strip tapering to a point can collapse the first
    // triangle. Shade the remaining triangle with its own normal.
    if(xx===0&&yy===0&&zz===0){
      if(d)this.face(a,c,d,null,color,emit,fade)
      return
    }
    const k=1/Math.sqrt(xx*xx+yy*yy+zz*zz)
    const nx=xx*k,ny=yy*k,nz=zz*k
    const [r,g,l]=linear(color)
    const i=this.lc
    this.ensureV(d?4:3)
    this.ensureI(d?6:3)
    this.vertex(a,nx,ny,nz,r*fade,g*fade,l*fade,emit)
    this.vertex(b,nx,ny,nz,r*fade,g*fade,l*fade,emit)
    this.vertex(c,nx,ny,nz,r,g,l,emit)
    const idx=this.idxBuf
    let p=this.ic
    idx[p++]=i;idx[p++]=i+1;idx[p++]=i+2
    if(d){
      this.vertex(d,nx,ny,nz,r,g,l,emit)
      idx[p++]=i;idx[p++]=i+2;idx[p++]=i+3
    }
    this.ic=p
  }
  // An open bottom is sufficient for most objects sitting directly on the ground.
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,emit=0,bottom=true){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,n=z-d*.5,f=z+d*.5
    const A:Pt=[l,b,f],B:Pt=[r,b,f],C:Pt=[r,t,f],D:Pt=[l,t,f]
    const E:Pt=[l,b,n],F:Pt=[r,b,n],G:Pt=[r,t,n],H:Pt=[l,t,n]
    const shade=emit!==0?1:h>2?.8:.93
    this.face(A,B,C,D,color,emit,shade)
    this.face(F,E,H,G,color,emit,shade)
    this.face(B,F,G,C,color,emit,shade)
    this.face(E,A,D,H,color,emit,shade)
    this.face(D,C,G,H,color,emit)
    if(bottom)this.face(E,F,B,A,color,emit)
  }
  slab(x:number,y:number,z:number,w:number,d:number,color:number,emit=0){
    const l=x-w*.5,r=x+w*.5,n=z-d*.5,f=z+d*.5
    this.face([l,y,f],[r,y,f],[r,y,n],[l,y,n],color,emit)
  }
  panel(x:number,y:number,z:number,w:number,h:number,color:number,emit=0) {
    const a=x-w*.5,b=x+w*.5,u=y-h*.5,v=y+h*.5
    this.face([a,u,z],[b,u,z],[b,v,z],[a,v,z],color,emit)
  }
  beam(a:Pt,b:Pt,w:number,color:number,depth=w,emit=0){
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2]
    const len=Math.sqrt(x*x+y*y+z*z)
    if(len<.0001)return
    const k=Math.sqrt(x*x+z*z)||1
    const tx=Math.abs(x)+Math.abs(z)>.0001?-z/k:1, tz=x/k
    const rx=-y*tz/len,ry=(tz*x-tx*z)/len,rz=y*tx/len
    const p=(base:Pt,m:number,n:number):Pt=>[base[0]+m*tx*depth*.5+n*rx*w*.5,base[1]+n*ry*w*.5,base[2]+m*tz*depth*.5+n*rz*w*.5]
    const A=p(a,1,-1),B=p(b,1,-1),C=p(b,1,1),D=p(a,1,1),E=p(a,-1,-1),F=p(b,-1,-1),G=p(b,-1,1),H=p(a,-1,1)
    this.face(A,B,C,D,color,emit);this.face(F,E,H,G,color,emit)
    this.face(B,F,G,C,color,emit);this.face(E,A,D,H,color,emit)
    this.face(D,C,G,H,color,emit);this.face(E,F,B,A,color,emit)
  }
  cylinder(x:number,y:number,z:number,r:number,h:number,col:number,top=r,sides=10,emit=0){
    const bot=y-h*.5,hi=y+h*.5
    const start:Pt=[x,hi,z]
    let a:Pt=[x+r,bot,z],d:Pt=[x+top,hi,z]
    for(let j=1;j<=sides;j++){
      const ang=-j*TAU/sides,s=Math.sin(ang),c=Math.cos(ang)
      const b:Pt=[x+c*r,bot,z+s*r],e:Pt=[x+c*top,hi,z+s*top]
      this.face(a,b,e,top?d:null,col,emit,.78)
      if(top)this.face(d,e,start,null,col,emit)
      a=b;d=e
    }
  }
  orb(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number,n=7,m=4,emit=0){
    const start=this.lc,[r,g,b]=linear(col)
    this.ensureV((m+1)*n)
    this.ensureI(m*n*6)
    for(let i=0;i<=m;i++){
      const t=Math.PI*i/m,u=Math.sin(t),v=Math.cos(t),k=.77+.23*v
      for(let j=0;j<n;j++){
        const a=(j+i*.36)*TAU/n,p=u*Math.cos(a),q=u*Math.sin(a)
        this.vertex([x+rx*p,y+ry*v,z+rz*q],p,v,q,r*k,g*k,b*k,emit)
        if(i>0){
          const a0=start+i*n+j,d=start+i*n+(j+1)%n
          if(i>1){this.idxBuf[this.ic++]=a0;this.idxBuf[this.ic++]=a0-n;this.idxBuf[this.ic++]=d-n}
          if(i<m){this.idxBuf[this.ic++]=a0;this.idxBuf[this.ic++]=d-n;this.idxBuf[this.ic++]=d}
        }
      }
    }
  }
  ring(x:number,y:number,z:number,r:number,width:number,color:number,n=12,emit=0){
    let a:Pt=[x+r,y,z],b:Pt=[x+r-width,y,z]
    for(let j=1;j<=n;j++){
      const s=Math.sin(j*TAU/n),c=Math.cos(j*TAU/n)
      const u:Pt=[x+c*r,y+s*r,z],v:Pt=[x+c*(r-width),y+s*(r-width),z]
      this.face(a,u,v,b,color,emit);a=u;b=v
    }
  }
  // Convex section in the Y-Z plane, looking along the length of a vehicle.
  extrudeX(x0:number,x1:number,section:Pair[],color:number,emit=0,caps=true){
    const p=(x:number,i:number):Pt=>[x,section[i][0],section[i][1]]
    for(let j=0;j<section.length;j++){
      const k=(j+1)%section.length
      this.face(p(x0,j),p(x1,j),p(x1,k),p(x0,k),color,emit)
      if(caps&&j>=2){
        this.face(p(x0,0),p(x0,j-1),p(x0,j),null,color,emit)
        this.face(p(x1,0),p(x1,j),p(x1,j-1),null,color,emit)
      }
    }
  }
  geometry(share=false){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(this.vBuf.slice(0,this.vc),3))
    geo.setAttribute('normal',new T.BufferAttribute(this.nBuf.slice(0,this.vc),3))
    geo.setAttribute('color',new T.BufferAttribute(this.rgbBuf.slice(0,this.vc),3))
    geo.setAttribute('lamp',new T.BufferAttribute(this.lightBuf.slice(0,this.lc),1))
    const idxSlice=this.lc<=65535?new Uint16Array(this.idxBuf.subarray(0,this.ic)):this.idxBuf.slice(0,this.ic)
    geo.setIndex(new T.BufferAttribute(idxSlice,1))
    geo.userData.shared=share
    geo.computeBoundingSphere()
    this.recycle()
    return geo
  }
  mesh(mat:T.Material=modelMat,cast=true,receive=true) {
    const m=new T.Mesh(this.geometry(),mat)
    m.castShadow=cast
    m.receiveShadow=receive
    return m
  }
  add(parent:T.Object3D,mat:T.Material=modelMat,shadow=true){
    if(this.ic){
      const m=this.mesh(mat,shadow)
      parent.add(m)
      return m
    }
    this.recycle()
  }
}
export class Instances {
  geometry:T.BufferGeometry
  private matBuf=new Float32Array(64*16)
  private colBuf?:Float32Array
  private n=0
  constructor(geom:T.BufferGeometry){this.geometry=geom}
  put(x:number,y:number,z:number,angle=0,w=1,h=w,d=w,c?:number){
    const i=this.n
    if((i+1)*16>this.matBuf.length){
      const next=new Float32Array(this.matBuf.length*2)
      next.set(this.matBuf)
      this.matBuf=next
      if(this.colBuf){
        const nc=new Float32Array((next.length/16)*3)
        nc.set(this.colBuf)
        this.colBuf=nc
      }
    }
    const ca=Math.cos(-angle),sa=Math.sin(-angle),o=i*16,m=this.matBuf
    m[o]=ca*w;m[o+1]=0;m[o+2]=-sa*w;m[o+3]=0
    m[o+4]=0;m[o+5]=h;m[o+6]=0;m[o+7]=0
    m[o+8]=sa*d;m[o+9]=0;m[o+10]=ca*d;m[o+11]=0
    m[o+12]=x;m[o+13]=y;m[o+14]=z;m[o+15]=1
    if(c!==undefined){
      if(!this.colBuf)this.colBuf=new Float32Array((this.matBuf.length/16)*3)
      const [r,g,b]=linear(c),co=i*3
      this.colBuf[co]=r;this.colBuf[co+1]=g;this.colBuf[co+2]=b
    }
    this.n=i+1
  }
  add(parent:T.Object3D,mat:T.Material=modelMat,cast=true){
    const n=this.n
    if(!n)return
    const m=new T.InstancedMesh(this.geometry,mat,n)
    m.instanceMatrix.array.set(this.matBuf.subarray(0,n*16))
    m.instanceMatrix.needsUpdate=true
    if(this.colBuf){
      m.instanceColor=new T.InstancedBufferAttribute(this.colBuf.slice(0,n*3),3)
    }
    m.castShadow=cast;m.receiveShadow=true
    parent.add(m)
    return m
  }
}
export function labelTexture(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d')!)
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function placard(parent:T.Object3D,texture:T.Texture,x:number,y:number,z:number,w:number,h:number,angle=0) {
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.16}))
  sign.position.set(x,y,z)
  sign.rotation.y=-angle
  parent.add(sign)
  return sign
}
