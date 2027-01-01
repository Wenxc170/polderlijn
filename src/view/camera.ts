import {urbanProfile} from '../world/stationProfiles.ts'
import * as T from 'three'
import { clamp, lerpAngle, mix, smooth, terrain, type XZ } from '../core/math.ts'
import { Station } from '../core/network.ts'
import { Train } from '../core/sim.ts'
import { landings } from '../world/geography.ts'
import {benelux,germany} from '../data/region.ts'
import { DETAIL_LAYER } from '../world/kit.ts'
import {hallView} from '../core/concourse.ts'
import {sightline,platformLength,platformSide,type Focus} from '../core/fixtures.ts'
import {floors,sectionLens,type Section} from './sections.ts'
export type ViewMode='free'|'follow'|'seat'|'cab'
export type Lens={x:number,z:number,y:number,dist:number,yaw:number,pitch:number}

export class CameraRig {
  camera = new T.PerspectiveCamera(37,1,.25,5000)
  mode:ViewMode='free'
  current: Lens = {x:0,z:0,y:0,dist:198,yaw:0,pitch:.5}
  dest: Lens={...this.current}
  width=1
  height=1
  train:Train
  station:Station|null
  section?:Section
  platform?:{st:Station,lane:number,dir:number,focus?:Focus,access?:'passage'|'lift'}
  zoomLens=0
  featureTrain=true
  side=1
  private windowTrain?:Train
  upper=true
  quiet=false
  lamp=true
  face=0
  tilt=0
  aimFace=0
  aimTilt=0
  auto=false
  shake=0
  focusTravel=0
  lastTrainAngle=0
  smoothFollow=false
  followPitch=true
  tunnelCam=false
  locked=false
  constructor(t:Train) {
    this.camera.layers.enable(DETAIL_LAYER)
    this.train=t;this.station=t.from
    this.toStation(t.from,true,true)
  }
  get inside(){return this.mode==='seat'||this.mode==='cab'}
  get eyeLevel(){return this.inside||!!this.platform}
  get windowOffset(){
    const t=this.train
    if(t.model==='RRX'||t.model==='ODEG'||t.stock.cars===6)return 8.65
    if(t.model==='HSB'||t.model==='SYLT'||t.stock.cars===1)return 0
    return t.stock.cars===4?21.016:t.stock.cars===2?8.66:15.8
  }
  get stationInfo(){
    if(this.mode!=='free'||!this.station)return null
    if(this.featureTrain&&this.train.from===this.station&&this.train.pos<65)return null
    return this.station.main
  }
  get distance(){return this.eyeLevel||this.tunnelCam?18:this.current.dist}
  get overview(){return this.distance>3600}
  get mapMix(){return smooth(3000,22000,this.distance)}
  get center():XZ{return this.eyeLevel||this.tunnelCam?this.camera.position:this.current}
  get yaw(){return this.current.yaw}
  get nightCab(){
    if(this.tunnelCam||this.platform?.st.tunnel)return true
    const t=this.train
    const offset=this.mode==='cab'?t.half-1.9:this.windowOffset
    return this.inside&&t.link.isUnderground(t.trackPos+offset*(t.reversed?-1:1))
  }
  resize(w:number,h:number) {
    this.width=w;this.height=h
    this.camera.aspect=w/h
    if(this.section)this.dest=sectionLens(this.section.st,this.section.q,this)
    if(this.dest.dist>(germany?232000:72000))this.dest.dist=this.countryDistance()
    this.camera.updateProjectionMatrix()
  }
  countryDistance(){return germany?Math.max(301000,311000/this.camera.aspect):benelux?Math.max(149800,134000/this.camera.aspect):Math.max(100900,96000/this.camera.aspect)}
  toMap(snap=false) {
    this.section=undefined
    this.platform=undefined
    this.mode='free';this.station=null
    this.auto=false
    this.dest=germany?{x:46400,y:0,z:28500,dist:this.countryDistance(),yaw:-.032,pitch:1.155}:benelux?{x:-5100,y:0,z:18800,dist:this.countryDistance(),yaw:-.074,pitch:1.122}:
      {x:-1100,y:0,z:3650,dist:this.countryDistance(),yaw:-.177,pitch:1.074}
    if(snap)this.snap()
  }
  toStation(st:Station,snap=false,hero=false){
    this.section=undefined
    st=st.main
    this.platform=undefined
    const angle=Math.atan2(st.axis.z,st.axis.x)
    this.mode='free';this.station=st;this.auto=false
    this.featureTrain=hero
    const o=st.local(hero?8:2,hero?2:-3)
    this.dest={...o,y:st.tunnel?st.ground-1:Math.max(0,st.y)+4,dist:(hero?151:st.rank>=2?206:159)*Math.max(1,1.18/this.camera.aspect),yaw:.63-angle,pitch:hero?.419:st.tunnel?.79:.56}
    if(st.code==='SHL')this.dest={...st.local(-5,-31),y:5.6,dist:373*Math.max(1,1.19/this.camera.aspect),yaw:.48-angle,pitch:.591}
    if(st.code==='GN')this.dest={...st.local(-12,-17),y:10,dist:226*Math.max(1,1.19/this.camera.aspect),yaw:.572-angle,pitch:.462}
    if(st.code==='UTM')this.dest={...st.local(-5,-22),y:4,dist:143*Math.max(1,1.1/this.camera.aspect),yaw:-.78-angle,pitch:.561}
    const visit=(u:number,v:number,height:number,dist:number,yaw:number,pitch:number)=>this.dest={...st.local(u,v),y:st.ground+height,dist:dist*Math.max(1,1.18/this.camera.aspect),yaw:yaw-angle,pitch}
    if(!hero&&urbanProfile(st)){
      const complete=!!urbanProfile(st)?.[5],mid=(st.forecourt+st.rearAnnex)/2
      visit(0,mid-(complete?7:14),9.41,st.forecourt||st.rearAnnex?205:complete?175:148,2.766,.543)
      if(st.code==='DFW')visit(-6,mid,12.114,206,-1.306,.422)
    }
    if(st.code==='DBPAF')visit(0,0,11,184,.578,.489)
    if(st.code==='DZDCJ2'&&!hero)visit(62,11,27,313,-.642,.372)
    if(st.code==='DZKGY'&&!hero)visit(-16,0,6,129,1.14,.362)
    if(st.code==='DMLI'&&!hero)visit(0,48,7,215,-.85,.494)
    if(st.code==='DBHBF')visit(0,-4,24,hero?214:246,hero?.55:.32,hero?.319:.337)
    if(st.code==='DFF')visit(9,32,24,302,.89,.34)
    if(st.code==='DAK'&&st.wing)visit(5,15,9,213,1.17,.53)
    if(st.code==='ASD'&&st.wing&&!hero)visit(-3,st.wing.annex*.5+3,9.6,246,.58,.512)
    if(st.code==='ASDM'&&st.wing)visit(10,-15.9,7.8,175,.772,.419)
    if(st.code==='ASS'&&st.lower)visit(-13,-4,10.6,214,2.136,.523)
    if(st.code==='DTCP')visit(0,0,5.1,134,.51,.443)
    if(st.code==='DT')visit(0,-8,7.2,hero?113:152,-.426,hero?.241:.387)
    if(st.code==='DKDFF')visit(26,27,8,235,-.61,.524)
    if(st.code==='DFFLF')visit(16,12,12,252,.494,.472)
    if(['DBFBB','DMFHM','DFFLU','DKFKB','DAAI','DTFL','DHLGF','DDKTF','DKDF','DLFLU'].includes(st.code))visit(0,-57,6,306,.443,.626)
    if(st.code==='DMMP')visit(-4,-25,9,208,.451,.513)
    if(st.code==='DMKA'||st.code==='DMIT')visit(-1,-4,5,153,.414,.454)
    if(st.code==='DMH')visit(5,20,7,227,.921,.493)
    if(st.code==='DLL')visit(-8,0,8,202,-1.088,.405)
    if(st.code==='DTS')visit(-7,39,7,286,-1.132,.42)
    if(st.code==='DKK')visit(-78,-6,12,309,-.741,.386)
    if(st.code==='DKKDT')visit(75,5,11,268,1.02,.394)
    if(st.code==='DHHB')visit(0,0,9.71,211,.695,.397)
    if(st.code==='UT')visit(-2,st.wing?32:-9,19,st.wing?262:205,.597,.381)
    if(st.code==='GVC')visit(-2,-12,19,232,-.496,.42)
    if(st.code==='LEDN')visit(-6,-14,10,203,.802,.398)
    if(st.code==='EHV')visit(1,-11,11,209,.399,.423)
    if(st.code==='AH')visit(-3,4,7,176,.712,.375)
    if(st.code==='AMF')visit(-6,7,9,201,-.549,.545)
    if(st.code==='RTD')visit(-4,st.wing?29:-9,11,st.wing?272:236,.574,.509)
    if(st.code==='BFN')visit(2,-8,9,188,.508,.379)
    if(st.code==='BFL')visit(0,-4,9,186,-.89,.356)
    if(st.code==='BFGSP')visit(-4,-6,8,182,.596,.42)
    if(st.code==='BFR')visit(-9,-13,9,197,.602,.421)
    if(st.code==='BFBL')visit(-8,-25,15,213,.277,.412)
    if(st.code==='LUX')visit(-3,-9,9,182,.546,.393)
    if(st.code==='DFOST')visit(0,0,23,190,.35,.428)
    if(st.code==='DMRP')visit(0,1,6,143,.317,.493)
    if(st.code==='DTSS'||st.code==='DFOKL')visit(0,0,6.2,157,.358,.541)
    if(st.code==='BLX')visit(0,11,11,164,.198,.361)
    if(st.code==='BFBCO')visit(0,7,5,182,-.322,.507)
    if(st.code==='BFBCL')visit(-11,-23,16,229,-.347,.439)
    if(st.code==='BFBMZ')visit(-3,-9,11,181,.565,.419)
    if(st.code==='BFBN')visit(4,-11,8,175,-.664,.41)
    if(st.code==='BFBSM')visit(0,-24,7,178,.635,.584)
    if(st.code==='BFBNL')visit(-8,-56,4,287,-.44,.614)
    if(st.code==='BFMS')visit(-5,-6,7.63,154,.704,.372)
    if(st.code==='BFLV')visit(1,-8,9.13,169,-.833,.346)
    if(st.code==='BFCR')visit(-8,-15,6.211,176,.533,.437)
    if(st.code==='BFNR')visit(-13,-26,7.55,197,-.324,.369)
    if(st.code==='LCLV')visit(-7,-26,10,184,.535,.361)
    if(st.code==='LWB')visit(-2,-14,6.7,154,.48,.429)
    if(st.code==='LBU')visit(-1,-24,10,204,.564,.412)
    if(st.code==='LPFK')visit(-13,-24,9,196,.598,.399)
    if(st.code==='BFSD')visit(-51,-4,10,192,1.039,.464)
    if(st.code==='BFBK')visit(-79,-11,5,241,.724,.496)
    if(st.code==='BLZS')visit(-65,-12,6,231,.826,.395)
    if(st.code==='DAH')visit(-6,-33,15,177,.412,.397)
    if(st.code==='FLE')visit(0,-27,26,204,-.469,.353)
    if(st.code==='FTH')visit(-4,-34,8,177,.518,.489)
    if(st.country==='NL'&&landings[st.code]){
      const a=landings[st.code][1]
      this.dest={...st.local(Math.cos(a)*38,Math.sin(a)*38),y:3,dist:263*Math.max(1,1.04/this.camera.aspect),yaw:-1.004-angle-a,pitch:.474}
    }
    // Keep the detailed hall and the section button in range when
    // portrait framing would move the camera too far back.
    if(floors(st))this.dest.dist=Math.min(560,this.dest.dist)
    if(snap)this.snap()
  }
  showLevel(st:Station,index:number){
    const q=floors(st)?.[index]
    if(!q)return
    const far=this.eyeLevel||this.station!==st||this.distance>480
    this.mode='free';this.station=st.main;this.platform=undefined
    this.auto=this.featureTrain=false
    this.section={st:st.main,index,q}
    this.dest=sectionLens(st.main,q,this)
    if(far)this.snap()
  }
  lookAt(p:XZ,range?:number){
    this.free()
    this.dest={...this.dest,x:p.x,z:p.z,y:terrain(p.x,p.z)+3,dist:range||this.dest.dist}
  }
  snap(){
    this.current={...this.dest}
    this.face=this.aimFace;this.tilt=this.aimTilt
    this.focusTravel=0
  }
  free(){
    if(this.section){this.toStation(this.section.st);return}
    if(this.platform){this.toStation(this.platform.st,true);return}
    if(this.inside||this.mode==='follow'&&this.tunnelCam){
      const p=this.train.pose()
      this.dest={x:p.x,y:Math.max(p.y,terrain(p.x,p.z))+3,z:p.z,dist:131,yaw:.65-Math.atan2(p.dz,p.dx),pitch:.44}
      this.snap()
    }
    this.mode='free';this.auto=false;this.station=null
  }
  private chaseAngle(t:Train){
    const st=t.pos<t.remaining?t.from:t.target
    const k=1-smooth(53,201,Math.min(t.pos,t.remaining))
    const p=st.code==='EHV'?1.002:st.tunnel?.875:landings[st.code]?.762:st.urban?.631:st.lanes.length===4?.612:.51
    let pitch=mix(.335,p,k)
    // Lift the normal chase over the near retaining wall before the
    // tunnel cut, and stay high until the train has climbed out again.
    if(t.link.tunnels.length&&!st.tunnel){
      const q=t.pose(),depth=terrain(q.x,q.z)-q.y
      pitch=Math.max(pitch,t.link.code==='BREG–DAH'?.51:0,Math.atan2(depth+1.55,4.35))
    }
    return pitch
  }
  view(m:ViewMode,train=this.train,snap=false) {
    if(m==='free'){this.free();return}
    this.section=undefined
    const wasInside=this.eyeLevel
    if(m==='seat'){
      // Boarding on foot keeps the platform window. On a new ride face
      // the opposite running line, then leave manual flips alone.
      if(!this.platform&&train!==this.windowTrain)this.side=-train.link.handed
      this.windowTrain=train
    }
    this.platform=undefined
    this.mode=m;this.train=train;this.station=null
    this.auto=false
    this.face=this.aimFace=0;this.tilt=this.aimTilt=0
    const p=train.pose()
    this.lastTrainAngle=Math.atan2(p.dz,p.dx)
    if(m==='follow'){
      this.followPitch=true
      this.dest={x:p.x,y:p.y+2,z:p.z,dist:119,yaw:.85-this.lastTrainAngle,pitch:this.chaseAngle(train)}
      if(snap||wasInside||train.underground)this.snap()
    }
    this.smoothFollow=true
  }
  stand(st:Station,lane:number,dir:number,focus?:Focus,access?:'passage'|'lift'){
    if(st.passOnly)st=st.main.lower!
    this.section=undefined
    this.mode='free';this.auto=false;this.station=st.main;this.featureTrain=false
    this.platform={st,lane,dir,focus,access}
    this.face=this.aimFace=0;this.tilt=this.aimTilt=0;this.zoomLens=0
  }
  pan(dx:number,dy:number) {
    if(this.eyeLevel){this.orbit(dx,dy);return}
    if(!this.section)this.free()
    const d=this.dest,k=this.current.dist*.67/this.height, c=Math.cos(d.yaw),s=Math.sin(d.yaw)
    const v=dy/Math.max(.37,Math.sin(d.pitch))
    d.x=clamp(d.x-k*(dx*c+v*s),benelux?-43300:-31500,germany?137000:31500)
    d.z=clamp(d.z-k*(v*c-dx*s),germany?-69800:-36000,germany?111500:benelux?63800:36000)
    if(this.section)this.centreSlice()
    else d.y=terrain(d.x,d.z)*(1-smooth(2500,9000,d.dist))+Math.min(3,d.dist*.001)
  }
  private centreSlice(){
    const q=this.section!.q,st=q.frame??this.section!.st,{u,v}=st.coords(this.dest.x,this.dest.z),z=q.z||0
    Object.assign(this.dest,st.local(clamp(u,-q.length,q.length),clamp(v-z,-q.width,q.width)+z))
  }
  orbit(dx:number,dy:number) {
    if(this.platform){
      this.aimFace+=dx*.004
      this.aimTilt=clamp(this.aimTilt+dy*.003,-1.15,1.26)
    }else if(this.inside){
      const lim=this.mode==='seat'?.78:.43
      this.aimFace=clamp(this.aimFace+dx*.004,-lim,lim)
      this.aimTilt=clamp(this.aimTilt+dy*.003,-.23,.29)
    }else {
      this.auto=false
      if(this.mode==='follow'&&Math.abs(dy)>.1)this.followPitch=false
      this.dest.yaw-=dx*.005
      this.dest.pitch=clamp(this.dest.pitch+dy*.004,.07,1.52)
    }
  }
  zoom(amount:number,ndc?:{x:number,y:number}){
    if(this.platform){this.zoomLens=clamp(this.zoomLens+amount*29,-39,13);return}
    if(this.inside)return
    const d=this.dest, prev=d.dist
    d.dist=clamp(d.dist*Math.exp(amount),10,this.section?530:this.countryDistance()*1.34)
    if(ndc && this.mode==='free'){
      const hit=this.ground(ndc)
      if(hit){
        const factor=clamp((1-d.dist/prev)*.9,-.5,.8)
        d.x=clamp(d.x+(hit.x-d.x)*factor,benelux?-43300:-31000,germany?137000:31000)
        d.z=clamp(d.z+(hit.z-d.z)*factor,germany?-69800:-36000,germany?111500:benelux?63800:36000)
        if(!this.section&&Math.abs(amount)>.1&&d.dist>300)this.station=null
      }
    }
    if(this.mode==='follow'&&d.dist>440)this.free()
    d.pitch=clamp(d.pitch+Math.log(d.dist/prev)*.107,.15,1.29)
    if(this.section)this.centreSlice()
    else if(this.mode==='free')d.y=terrain(d.x,d.z)*(1-smooth(2500,9000,d.dist))+Math.min(d.dist*.001,5)
  }
  ground(ndc:{x:number,y:number}){
    const o=this.camera.position
    const v=new T.Vector3(ndc.x,ndc.y,.5).unproject(this.camera).sub(o).normalize()
    if(v.y>-.025)return null
    let d=(this.current.y-o.y)/v.y
    // Intersect the sloping surface beneath the cursor when zooming in.
    // Stay on the section plane in the dollhouse and inside tunnels.
    if(germany&&!this.section&&!this.tunnelCam&&this.distance<16000&&d>0){
      let low=0,high=Math.max(d,-o.y/v.y)
      for(let i=0;i<16;i++){
        const t=(low+high)*.5
        if(o.y+v.y*t>terrain(o.x+v.x*t,o.z+v.z*t))low=t
        else high=t
      }
      d=(low+high)*.5
    }
    return v.multiplyScalar(d).add(o)
  }
  update(dt:number,motion:number,life=0) {
    if(this.section&&(this.station!==this.section.st||this.mode!=='free'))this.section=undefined
    const c=this.camera,a=this.current,d=this.dest,t=this.train
    const portrait=Math.max(0,1-c.aspect)
    this.tunnelCam=false
    if(this.platform){
      const {st,lane,dir,focus,access}=this.platform
      this.face=mix(this.face,this.aimFace,1-Math.exp(-11*dt))
      this.tilt=mix(this.tilt,this.aimTilt,1-Math.exp(-11*dt))
      const along=Math.min(platformLength(st)*.5-2.53,st.streetStop?24.55+portrait*2.14:st.lanes.length===4?38.611+portrait*4.86:32.81+portrait*3.5)
      const side=platformSide(st,lane)
      const sight=focus?sightline(st,lane,dir,focus):null
      let p=sight?.eye||st.local(along*dir,st.railOffset(lane)+side*2.952)
      let ang=Math.atan2(st.axis.z,st.axis.x)+(dir>0?Math.PI:0)+dir*side*(.112+portrait*.12)
      let tilt=st.country==='NL'?-.041:.029,fov=69+portrait*8
      let eye=sight?.height??st.y+2.684
      if(access){
        // Stand outside the walking bands, beside the chosen platform's
        // landing, or ride in the same moving car visible from the hall.
        const view=hallView(st,lane,access==='lift',life,portrait)
        p=view.p;eye=view.eye;ang=view.ang;tilt=view.tilt;fov=view.fov
      }else if(sight){
        const dx=sight.target.x-p.x,dz=sight.target.z-p.z,dist=Math.hypot(dx,dz)
        const span=clamp(c.aspect,.38,1.63)*(c.aspect<1?.851:.62)
        const size=focus==='hall'&&st.country==='LU'?Math.max(3.82,1.76/c.aspect):sight.width/span
        fov=360/Math.PI*Math.atan(size/(2*dist))
        ang=Math.atan2(dz,dx)
        tilt=Math.atan2(sight.y-sight.height,dist)
      }
      ang+=this.face
      c.position.set(p.x,eye,p.z)
      c.up.set(0,1,0)
      c.lookAt(p.x+Math.cos(ang),c.position.y+Math.tan(clamp(this.tilt+tilt,-1.52,1.52)),p.z+Math.sin(ang))
      c.fov=clamp(fov+this.zoomLens,16,focus==='name'?166:149);c.near=.062;c.far=3200
      a.x=p.x;a.z=p.z;a.y=c.position.y;a.yaw=-ang-Math.PI/2;a.dist=18
      c.updateProjectionMatrix();c.updateMatrixWorld()
      return
    }
    if(this.inside){
      const cab=this.mode==='cab', high=t.stock.deck&&this.upper
      const p=t.pose(cab?t.half-1.9:this.windowOffset),side=cab?0:this.side
      this.face=mix(this.face,this.aimFace,1-Math.exp(-8*dt))
      this.tilt=mix(this.tilt,this.aimTilt,1-Math.exp(-8*dt))
      this.shake+=motion*t.speed
      const roll=.012*Math.sin(this.shake*.81)+.005*Math.sin(this.shake*1.13)
      const head=cab?2.86:high?3.52:t.stock.deck?1.43:2.12
      c.position.set(p.x-p.dz*side*1.12,p.y+head+roll,p.z+p.dx*side*1.12)
      const ang=Math.atan2(p.dz,p.dx)+(cab?0:side*(1.14-portrait*.448))+this.face
      const rise=(cab?p.grade-.025:high?-.097:-.018)+this.tilt
      c.up.set(0,1,0)
      c.lookAt(c.position.x+Math.cos(ang),c.position.y+rise,c.position.z+Math.sin(ang))
      c.rotateZ(roll*.18)
      c.fov=(cab?67:64)+portrait*11
      c.near=.065;c.far=3200
      a.x=p.x;a.z=p.z;a.y=p.y;a.yaw=-ang-Math.PI/2;a.dist=25
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      return
    }
    if(this.mode==='follow'){
      const p=t.pose(),ang=Math.atan2(p.dz,p.dx)
      if(this.followPitch)d.pitch=this.chaseAngle(t)+.095*Math.log(this.dest.dist/119)
      const diff=lerpAngle(this.lastTrainAngle,ang,1)-this.lastTrainAngle
      if(Math.abs(diff)<.75 && this.smoothFollow)d.yaw-=diff
      this.lastTrainAngle=ang
      d.x=p.x;d.z=p.z;d.y=p.y+1.9
    }
    if(this.auto)d.yaw+=.055*dt
    const travel=Math.hypot(a.x-d.x,a.z-d.z)
    const k=1-Math.exp(-dt*(travel>1000?4.9:8.4))
    const near=this.mode==='follow'&&travel<10
    a.x=mix(a.x,d.x,near?1:k);a.z=mix(a.z,d.z,near?1:k)
    a.y=mix(a.y,d.y,k)
    a.dist=mix(a.dist,Math.max(d.dist,Math.min(98000,travel*.9)),k)
    a.yaw=lerpAngle(a.yaw,d.yaw,k)
    a.pitch=mix(a.pitch,d.pitch,k)
    // Keep tracking the player's exterior orbit while a low, forward dolly
    // looks back at the locomotive. A straight camera lerp would cut through
    // metres of concrete, so cut between shots at the portals.
    if(this.mode==='follow'&&travel<42){
      const front=t.trackPos+(t.half-2)*(t.reversed?-1:1)
      if(t.underground||t.link.isUnderground(front)){
        const eye=t.pose(t.half+11.57),aim=t.pose(t.half-4.11)
        this.tunnelCam=true
        const side=t.link.mode==='single'?1.84:1.24
        c.position.set(eye.x-eye.dz*side,eye.y+3.46,eye.z+eye.dx*side)
        c.up.set(0,1,0)
        c.lookAt(aim.x-aim.dz*.079,aim.y+2.127,aim.z+aim.dx*.079)
        c.fov=44+portrait*13;c.near=.123;c.far=2400
        c.updateProjectionMatrix();c.updateMatrixWorld()
        return
      }
    }
    const r=Math.cos(a.pitch)*a.dist
    const x=a.x+Math.sin(a.yaw)*r,z=a.z+Math.cos(a.yaw)*r
    let y=Math.max(this.section?a.y+.6:terrain(x,z)+2,a.y+Math.sin(a.pitch)*a.dist)
    if(germany&&!this.section&&a.dist>56&&a.dist<6800){
      // Lift the orbit just enough to see past a ridge. A mountain
      // behind a station can otherwise hide the entire train on a curve.
      for(let i=2;i<16;i++){
        const t=i/16
        const top=terrain(mix(a.x,x,t),mix(a.z,z,t))
        if(top>a.y+1)y=Math.max(y,a.y+(top-a.y+2.1)/t)
      }
    }
    c.position.set(x,y,z)
    c.up.set(0,1,0)
    c.lookAt(a.x,a.y,a.z)
    c.fov=37;c.near=Math.max(.1,a.dist*mix(.013,.16,smooth(1100,16000,a.dist)))
    c.far=Math.max(5200,a.dist*5)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}

