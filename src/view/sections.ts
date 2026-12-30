import * as T from 'three'
import type {Station} from '../core/network.ts'
import type {World} from './renderer.ts'
import type {CameraRig} from './camera.ts'

// Local dimensions, in exhibition metres. Clipping takes place after the
// moving rolling stock, platform signs and escalators have been updated.
export type Level={
  tag:string,title:string,subtitle:string,y:number,base:number,cut:number,
  length:number,width:number,z?:number,turn?:boolean,bank?:'main'|'lower'|'wing'
}
const rooms:Record<string,Level[]>={
  DDH:[
    {tag:'+1',title:'南北侧厅 · 高位站场',subtitle:'Dresden Hbf · 沙盘以高差表现双层站场',y:3.546,base:-11.971,cut:10.417,length:49.61,width:18.476,bank:'main'},
    {tag:'0',title:'中厅 · 低位站场',subtitle:'实站位于地面 · 沙盘以高差示意',y:-9.774,base:-11.971,cut:-3.238,length:45.69,width:18.477,bank:'lower'}
  ],
  ASD:[
    {tag:'+1',title:'铁路站台与公交站',subtitle:'NS · 11 条站台股道 / IJ 河侧公交站',y:5.2,base:-.46,cut:10.32,length:55.82,width:24.92,z:6.12,bank:'main'},
    {tag:'0',title:'旅客通道',subtitle:'西通道 · IJpassage · 中通道 · 东通道',y:.23,base:-.44,cut:3.03,length:55.77,width:21.65,z:1.65},
    {tag:'−1',title:'水下自行车库',subtitle:'IJboulevard · 河岸地下通道',y:-4.68,base:-5.16,cut:-1.21,length:28.27,width:12.27,z:43.71}
  ],
  BFN:[
    {tag:'+1',title:'高架尽端站台',subtitle:'Spoor 1–6 · 往 Berchem',y:8.59,base:-20.31,cut:13.97,length:51.63,width:19.53,bank:'main'},
    {tag:'0',title:'地面站厅',subtitle:'拱廊 · 票务亭 · 自动扶梯',y:.15,base:-20.31,cut:6.17,length:51.61,width:19.52},
    {tag:'−1',title:'地下尽端站台',subtitle:'Spoor 11–14 · 往 Berchem',y:-8.31,base:-20.31,cut:-.96,length:51.63,width:19.52,bank:'wing'},
    {tag:'−2',title:'南北贯通站台',subtitle:'Spoor 21–24 · 北接安特卫普隧道',y:-18.18,base:-20.31,cut:-11.02,length:51.63,width:19.52,bank:'lower'}
  ],
  DBHBF:[
    {tag:'+2',title:'东西向高架站台',subtitle:'Stadtbahn · 11–14 道 / S-Bahn 15–16 道',y:7.84,base:-11.84,cut:13.79,length:55.04,width:36.95,bank:'main'},
    {tag:'+1',title:'上层商业回廊',subtitle:'长途列车 · 地区列车换乘',y:3.02,base:-11.84,cut:5.14,length:30.46,width:23.57},
    {tag:'0',title:'十字中庭',subtitle:'Europaplatz ↔ Washingtonplatz',y:.19,base:-11.84,cut:2.39,length:29.82,width:30.22},
    {tag:'−1',title:'地下换乘大厅',subtitle:'南北向站台入口 · 地下商业街',y:-3.16,base:-11.84,cut:-.71,length:19.29,width:39.91,turn:true},
    {tag:'−2',title:'南北向地下站台',subtitle:'Berlin Hbf (tief) · 1–8 道',y:-9.77,base:-11.84,cut:-4.09,length:19.3,width:51.61,turn:true,bank:'lower'}
  ]
}

// A second bank is on the same level. Keep one section for the whole
// railway and one for the continuous passages beneath it. The cycle
// garage is still under the quay, so its cut and lens do not move.
const amsterdamRooms=new WeakMap<Station,Level[]>()
function expandedAmsterdam(st:Station){
  const cached=amsterdamRooms.get(st)
  if(cached)return cached
  const offset=st.wing!.annex
  const [rail,hall,bikes]=rooms.ASD
  const levels:Level[]=[
    {...rail,title:'双站场与公交站',subtitle:'城市侧 · IJ 河侧 · 水岸公交站',width:24.96-offset/2,z:6.19+offset/2,base:st.y-st.ground-.783},
    {...hall,title:'库珀斯大厅与旅客通道',subtitle:'西通道 · IJpassage · 中通道 · 东通道',width:30.291-offset/2,z:-7.719+offset/2},
    bikes
  ]
  amsterdamRooms.set(st,levels)
  return levels
}
export function floors(st?:Station|null){
  if(st?.code==='ASD'&&st.main.wing?.annex)return expandedAmsterdam(st.main)
  if(st&&(st.code==='ASD'||st.main.lower))return rooms[st.code]
}
export function sectionLens(st:Station,q:Level,rig:CameraRig){
  const aspect=rig.camera.aspect,small=aspect<.89
  const angle=Math.atan2(st.axis.z,st.axis.x),a=q.turn?Math.PI/2:0
  const twin=st.code==='ASD'&&!!st.wing?.annex&&q.tag!=='−1'
  const yaw=a-angle+(small?twin?1.481:1.227:twin?.194:.328)
  const levels=q.cut-q.base,deep=levels>22,ant=st.code==='BFN'
  const pitch=small?1.1:twin?(q.tag==='+1'?.678:1.006):deep?(ant?.346:.498):ant&&levels>17?.496:q.tag==='+1'&&st.code==='ASD'?.534:.86
  const l=q.turn?q.width:q.length,w=q.turn?q.length:q.width
  const h=(small?l*.99+w*(twin?.127:.35):l*(twin?.203:.365)+w*.97)*Math.sin(pitch)+Math.max(3.4,levels*.534*Math.cos(pitch))
  const r=small?l*(twin?.139:.389)+w*.98:l*.995+w*(twin?.213:.363)
  const fit=twin&&!small?(q.tag==='+1'?1.125:1.066):1
  const dist=Math.max(66,3.29*fit*Math.max(h*(small?1.427:rig.height<558?1.292:1.19),r/aspect*1.117))
  const target=st.local(0,q.z||0)
  const y=deep||ant&&levels>17?(q.cut+q.base)*.5:q.y+1.24
  return {...target,y:st.ground+y,yaw,pitch,dist}
}
export type Section={st:Station,index:number,q:Level}
export function sliceContains({st,q}:Section,x:number,y:number,z:number){
  const pos=st.coords(x,z)
  return y>st.ground+q.base&&y<st.ground+q.cut&&Math.abs(pos.u)<q.length&&Math.abs(pos.v-(q.z||0))<q.width
}

// The six planes are shared by the whole scene. No geometry copies, meshes
// per level or extra rendering of trains. The plinth and backdrop only exist
// while an exhibit is open.
export class Exhibit {
  private planes=Array.from({length:6},()=>new T.Plane())
  private root=new T.Group()
  private active?:Section
  private plinth=new T.Group()
  private shoulders=new T.Group()
  private card:T.ShaderMaterial
  private mat=new T.MeshBasicMaterial({color:0x1a384c})
  constructor(world:World){
    this.root.add(this.plinth)
    this.card=new T.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{aspect:{value:1},day:{value:1}},
      vertexShader:`
        varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}
      `,fragmentShader:`
        varying vec2 st;
        uniform float aspect,day;
        void main(){
          vec2 p=st-.5;
          p.x*=aspect;
          float focus=exp(-dot(p,p)*3.2);
          vec3 tint=mix(vec3(.029,.065,.125),vec3(.055,.146,.212),day);
          tint+=vec3(.051,.136,.159)*focus;
          vec2 m=abs(fract(p*26.+.5)-.5);
          float gr=1.-smoothstep(.004,.029,min(m.x,m.y));
          tint+=vec3(.016,.028,.03)*gr*(.35+.65*focus);
          vec2 h=abs(fract(p*5.2+.5)-.5);
          tint+=vec3(.049,.068,.08)*(1.-smoothstep(.004,.012,length(h)));
          tint+=vec3(.012)*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
          gl_FragColor=vec4(tint,1.);
        }
      `
    })
    const pad=new T.Mesh(new T.PlaneGeometry(2,2),this.card)
    pad.frustumCulled=false;pad.renderOrder=-997
    this.root.add(pad)
    const cube=new T.BoxGeometry()
    for(const [y,h,color] of [[.07,.18,0x122535],[.23,.16,0xeaac36],[.701,.812,0x1a384c],[1.119,.085,0x739298]]){
      const box=new T.Mesh(cube,color===0x1a384c?this.mat:new T.MeshBasicMaterial({color}))
      box.position.y=y;box.scale.y=h
      this.plinth.add(box)
    }
    // Berlin's north–south box is narrower than its east–west concourse.
    // Continue the cut substrate under the two ends of the surface deck.
    this.plinth.add(this.shoulders)
    for(const [lo,hi,color] of [[1.13,2,0x2b4658],[2,5.77,0x516677],[5.77,5.87,0xbb9350],
      [5.87,12.31,0x637886],[12.31,13.09,0x3d5566]]){
      const mat=new T.MeshBasicMaterial({color})
      for(const side of [-1,1]){
        const end=new T.Mesh(cube,mat)
        end.position.set(side*.5,(lo+hi)*.5,0)
        end.scale.y=hi-lo
        this.shoulders.add(end)
      }
    }
    world.scene.add(this.root)
  }
  update(w:World){
    const {camera:rig,renderer,landscape,sim}=w
    const cut=rig.section
    if(cut||this.active){
      this.root.visible=!!cut
      landscape.land.visible=landscape.sea.visible=landscape.sky.visible=landscape.canalMat.visible=!cut
      renderer.clippingPlanes=cut?this.planes:[]
      if(cut)landscape.sun.shadow.intensity*=.34
    }
    const last=this.active;this.active=cut
    if(!cut)return
    w.lights.points.visible=false
    this.card.uniforms.aspect.value=rig.camera.aspect
    this.card.uniforms.day.value=sim.weather.day
    if(last===cut)return
    const {st,q}=cut,origin=st.local(0,q.z||0)
    const {x,z}=st.axis
    const height=st.ground+q.base
    const dot=origin.x*x+origin.z*z,cross=-origin.x*z+origin.z*x
    this.planes[0].setComponents(0,-1,0,st.ground+q.cut)
    this.planes[1].setComponents(0,1,0,1.4-height)
    this.planes[2].setComponents(x,0,z,q.length-dot)
    this.planes[3].setComponents(-x,0,-z,q.length+dot)
    this.planes[4].setComponents(-z,0,x,q.width-cross)
    this.planes[5].setComponents(z,0,-x,q.width+cross)
    this.plinth.rotation.y=-Math.atan2(z,x)
    this.plinth.scale.set(2*q.length-.028,1,2*q.width-.028)
    this.plinth.position.set(origin.x,height-1.32,origin.z)
    this.shoulders.visible=st.code==='DBHBF'&&q.length>19.46
    if(this.shoulders.visible){
      const fraction=(q.length-19.46)/(2*q.length)
      for(const slab of this.shoulders.children){
        slab.position.x=Math.sign(slab.position.x)*(.5-fraction*.5)
        slab.scale.x=fraction
      }
    }
  }
}
