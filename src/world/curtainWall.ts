import * as T from 'three'
import {Batch,modelMat,shared,type Pt} from './kit.ts'

// Fluted, fused glass and smooth vision panels share a draw call. A
// view-dependent sky, roof line and low horizon replace a reflection map.
const curtain=modelMat.clone()
curtain.customProgramCacheKey=()=>'architectural-glass'
curtain.onBeforeCompile=(shader,renderer)=>{
  modelMat.onBeforeCompile(shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 w=normalize(vWp-cameraPosition);
    vec3 r=reflect(w,inverseTransformDirection(normal,viewMatrix));
    float a=dot(r.xz,vec2(.76,-.65))+.017*dot(vWp.xz,vec2(.75,.42));
    float roof=.048+.047*abs(fract(a*8.7+.12)*2.-1.)+.046*sin(floor(a*8.7+.12)*4.26);
    float veil=smoothstep(roof-.043,roof+.025,r.y);
    vec3 c=mix(vec3(.042,.08,.109),vec3(.485,.676,.765),veil);
    c=mix(c,vec3(.123,.267,.394),smoothstep(.135,.716,r.y));
    float cloud=.42+.22*sin(14.*a+r.y*8.24)+.21*sin(18.4*r.y-a*4.)+.13*cos(a*24.12-r.y*36.);
    c+=smoothstep(.42,.85,cloud)*.21*veil;
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight=outgoingLight*.69+c*(.14+.75*daylight)*(.62+.32*edge)*(.71+diffuseColor.rgb*.52);
    #include <opaque_fragment>`)
}
shared.add(curtain)
export type Corner=[x:number,z:number,y:number]
export class CurtainWall {
  glass:Batch
  shell:Batch
  detail:boolean
  constructor(shell:Batch,detail:boolean){
    this.detail=detail;this.shell=shell;this.glass=detail?new Batch():shell
  }
  add(root:T.Object3D){
    if(this.detail)this.glass.add(root,curtain)
  }
  side(a:Corner,d:Corner,low:number,fluted=false,spacing=1.72){
    const g=this.glass,b=this.shell
    const w=Math.hypot(d[0]-a[0],d[1]-a[1]),n=this.detail?Math.max(1,Math.round(w/spacing)):1
    const nx=(a[1]-d[1])/w,nz=(d[0]-a[0])/w
    const pos=(i:number,y?:number,depth=0):Pt=>[a[0]+(d[0]-a[0])*i/n+nx*depth,
      y??a[2]+(d[2]-a[2])*i/n,a[1]+(d[1]-a[1])*i/n+nz*depth]
    for(let i=0;i<n;i++){
      const h=pos(i)[1],end=pos(i+1)[1]
      const row=Math.round(a[0]*11+a[1]*3+i)
      const tint=[0x426887,0x51839a,0x608897,0x4b798c,0x365875,0x416c84][Math.abs(row)%6]
      const lens=this.detail&&fluted&&i%3===1
      if(lens){
        g.face(pos(i,low),pos(i+.5,low,.082),pos(i+.5,undefined,.082),pos(i),0x689daa)
        g.face(pos(i+.5,low,.082),pos(i+1,low),pos(i+1),pos(i+.5,undefined,.082),0x96bdc3)
      }else g.face(pos(i,low),pos(i+1,low),pos(i+1),pos(i),tint,0,.63)
      if(!this.detail)continue
      b.beam(pos(i,low,.026),pos(i,undefined,.026),lens?.134:.075,lens?0xc3d0cb:0x526776)
      for(let y=low+3.5;y<Math.min(h,end)-.211;y+=3.52){
        const lit=Math.sin(row*71+y*34.5)
        if(!lens&&lit>.19){
          const light=lit>.84?1:.295
          g.face(pos(i+.04,y-3.23,.024),pos(i+.96,y-3.23,.024),pos(i+.96,y-.36,.024),pos(i+.04,y-.36,.024),tint,light,.74)
        }
        b.beam(pos(i,y,.041),pos(i+1,y,.041),.139,0x455968)
      }
    }
    b.beam(pos(n,low),pos(n),.104,0x95a9ac)
    b.beam(pos(0),pos(n),.241,0xc4c9c6)
    b.beam(pos(0,low),pos(n,low),.203,0x46555e)
  }
  // Clockwise in plan. The upper skin follows the sloping roof edge.
  wing(points:Corner[],low:number,fluted=false,tone=0x919e9e){
    const b=this.shell
    for(let i=0;i<points.length;i++){
      this.side(points[i],points[(i+1)%points.length],low,fluted)
      if(i>0&&i<points.length-1){
        const at=(j:number,h?:number):Pt=>[points[j][0],h??points[j][2],points[j][1]]
        b.face(at(0),at(i),at(i+1),null,tone)
        b.face(at(0,low),at(i+1,low),at(i,low),null,0x454e55)
      }
    }
  }
}
