import * as T from 'three'
import {mountainStop} from './alpineRail.ts'
import {neuschwanstein} from './neuschwanstein.ts'
import {onLandmark,castleSite} from './sightSites.ts'
import {germanTown} from './germanDistricts.ts'
import { Rng, TAU, clamp, dist2, terrain, smooth } from '../core/math.ts'
import { Network, Station } from '../core/network.ts'
import { ordinaryStation } from '../core/stationDesign.ts'
import { CameraRig } from '../view/camera.ts'
import type { Simulation } from '../core/sim.ts'
import { Batch, glassMat, release, zone, deck, canStreamBuild, recordStreamBuild } from './kit.ts'
import { Props } from './props.ts'
import {duivendrechtSquare} from './duivendrecht.ts'
import {stadsbalkon} from './studentCities.ts'
import {houtenSquare} from './houten.ts'
import {tuDelft,campusSquare} from './tuDelft.ts'
import {oudeStation,tramSquare} from './delft.ts'
import { church, cityRow, house } from './architecture.ts'
import { buildStation } from './station.ts'
import {stationGround} from './subsurface.ts'
import {busplein,castalia,cubes,deValk,domplein,koppelpoort,lichttoren} from './centres.ts'
import { port } from './port.ts'
import { veluwe } from './provinces.ts'
import { museum, northTower } from './heritage.ts'
import {brusselsForecourt} from './airportCity.ts'
import { airport } from './airport.ts'
import { subway } from './subway.ts'
import { regionAt, Geography,landings } from './geography.ts'
import { coast } from './coastal.ts'
import { bulbCountry } from './polder.ts'
import { Landscape } from './landscape.ts'

import {street, water, archBridge, quayWalk} from './streets.ts'
import {southernTown} from './southTowns.ts'
import {customYard,frontage,quayEnd} from './streetPlan.ts'
import {districtStreets} from './districtStreets.ts'
import {stationAccess} from './neighbourhood.ts'
import {crosses} from './roadSpace.ts'
import {adjacentStreets} from './districtLinks.ts'
import {approachTown} from './approach.ts'

function tulips(b:Batch,p:Props,x:number,y:number,z:number,length:number,width:number,angle:number){
  const r=p.rng
  const colors=[0xee2936,0xffb70f,0xeb5386,0xffeb66,0xf5eae0,0xb351ad,0xf2602d,0x99294b]
  b.at(x,y,z,angle,()=>{
    b.box(0,.135,0,length,.312,width,0x517733)
    for(let j=0;j<width-1;j+=2.31){
      const c=colors[Math.floor(j/5.4)%colors.length]
      b.box(0,.42,j-width/2+1.12,length-.611,.346,1.95,c)
      for(let k=0;k<4;k++)b.box(0,.617,j-width/2+.313+k*.499,length-.769,.095,.333,c)
      for(let k=-length/2+.7;k<length/2-.7;k+=1.28){
        const point=b.transform(k,.659,j-width/2+r.range(.316,1.806))
        const v=r.int(0,1)
        p.place('smallpetal'+c+v,()=>{
          const flower=new Batch()
          flower.orb(0,0,0,.189,.161,.179,c,5,3)
          return flower
        },...point)
      }
    }
  })
}
function city(st:Station,b:Batch,w:Batch,p:Props){
  const y=st.ground,metro=st.code==='ASD',r=p.rng
  const big=st.lanes.length===4
  const modern=['RTD','GVC','UT','EHV','ASDZ','ASS','ASDM','ASB','ALM','SHL'].includes(st.code)
  const harbour=st.code==='RTD'||st.code==='SDM'
  const buses=st.code==='AH'||st.code==='EHV'
  const green=st.code==='HLM'||st.code==='ZD'||st.code==='AMR'||st.code==='HN'
  const ground=0xbdb6a0
  const left=st.rearAnnex,right=st.forecourt
  const transfer=st.code==='UT'||st.code==='RTD'
  const raised=st.code==='ASS'&&!!st.wing||st.raisedConcourse
  if(!st.tunnel&&!metro&&!ordinaryStation(st))b.box(0,y-.076,(left+right)/2,big?132:104,.362,(big?46:28)+right-left,ground)
  for(const side of [-1,1]){
    if(st.canal&&!metro){
      const height=st.y-y-.85
      const shift=side<0?left:right
      b.box(-3,y+height*.499,shift+side*18.426,108,height,.371,0x965d3c)
      b.box(-3,y+height,shift+side*18.426,108,.24,.63,0xd8cfbb)
      for(let i=-9;i<=7;i++){
        const x=i*6.24
        if(transfer&&side===1&&Math.abs(x)<31.5)continue
        b.box(x,y+height*.51,shift+side*18.571,.47,height*1.12,.521,0xa97452)
        b.box(x,y+height+.099,shift+side*18.57,.774,.281,.752,0xe6d6b8)
      }
    }
  }
  const {front:road,rear:north,lo,hi}=frontage(st)
  if(st.code==='DT')tramSquare(b,p,y,road)
  else street(b,p,lo,hi,road,y)
  street(b,p,lo,hi,north,y,0,true,metro)
  if(st.centreIsland)return houtenSquare(st,b,p)
  if(big&&!ordinaryStation(st)){
    b.slab(-8,y+.12,left-37.4,129,7.7,0xc1bba8)
    if(metro)b.slab(-6,y+.119,left-23,128,4.32,0xaea994)
  }
  if(st.canal){
    const end=quayEnd(st)
    const [s1,e1]=p.bank!(-197,st.code==='GVC'?end:211,-87,Math.PI/2,24)
    const [s2,e2]=p.bank!(lo,75,road+18.6,0,21)
    const limit=harbour?-83:s1
    water(b,w,limit,e1,-87,24,y,Math.PI/2,true)
    p.boat(limit,e1,-87,y+.135,Math.PI/2,false,6)
    if(!buses){
      water(b,w,s2,e2,road+18.602,21,y,0,true)
      p.boat(s2,e2,road+18.6,y+.135,0,false,4)
      if(st.code==='AMF')koppelpoort(b,p,-53,y,road+18.6)
      else if(s2<-56)archBridge(b,-53,y,road+20.15,4.5,19.389,Math.PI/2,4.431)
      if(e2>46)archBridge(b,43,y,road+20.15,5.33,19.389,Math.PI/2,4.431)
    }
    quayWalk(b,y,road,north)
    b.slab(65,y+.034,1+(left+right)/2,18,131+right-left,0xbdb3a2)
    b.slab(103,y+.022,(left+right)/2,6,166+right-left,0xa59e7e)
    street(b,p,-147,end,-106,y,Math.PI/2,true)
    p.cycle(-154,Math.min(103,end),-71,y+.17,Math.PI/2,5)
    for(let j=-6;j<8;j++){
      if(j===0||j===-3||j===3)continue
      for(const x of [70.65,101.19]){
        const z=j*11.81
        if(z>left-14&&z<right+18||z>road+4&&z<road+30||z>end||Math.abs(z-road)<5||Math.abs(z-north)<5)continue
        p.lamp(x,y+.086,z-.957)
        if(j%2===0)p.tree(x,y+.085,z+2.97,r.range(5.7,9.6))
      }
    }
    cityRow(p,119,-99,y,11,Math.PI/2,7.5)
    cityRow(p,119,25,y,st.code==='GVC'?5:12,Math.PI/2,7.36)
  }
  const frontZ=road+(st.canal?35.6:13.4)
  const stop=st.canal?74:st.tunnel?96:137
  for(let i=st.tunnel?-99:-146;i<stop;i+=9.8){
    const h=r.range(5.73,9.59)
    if(st.code!=='DT'&&(!st.canal||Math.abs(i-45)>6&&Math.abs(i+53)>6)){
      p.tree(i,y+.16,road+6.41,h,i%13>10?'pink':'park')
      p.lamp(i+2.8,y+.24,road+5.788)
    }
    if(st.code!=='DT'&&!raised&&(metro?i<-76:i<-60||i>44))p.tree(i,y+.15,road-5.765,r.range(4.3,7.734))
    const gate=st.code==='UT'?i>=-68&&i<=35:st.code==='RTD'?Math.abs(i)<41:metro?Math.abs(i+8)<58:false
    if(!(st.code==='DT'&&i>80&&i<98)&&!gate&&(!st.tunnel&&Math.abs(i)>20||Math.abs(i)>47))p.tree(i,y+.16,north+5.878,r.range(5.57,9.49))
    if(Math.floor(i)%3===0)p.lamp(i,y+.16,north-5.559)
    if(i>-119){
      p.person(i+1.743,y+.18,road+5.622,r.next()*TAU)
      p.person(i-.61,y+.18,north-5.713,r.next()*TAU)
    }
  }
  if(st.code==='DT'){
    tuDelft(st,b,p)
    const [u,v]=p.bank!(-110,103,44.37,0,11.724)
    water(b,w,u,v,44.37,11.724,y,0,true)
    if(v-u>45)p.boat(u,v,44.37,y+.146,0,false,3)
    for(const x of [-43.75,29.8])if(x>u+5&&x<v-5)archBridge(b,x,y-.21,44.37,3.871,14.352,Math.PI/2,4.15)
    b.slab(0,y+.094,53.986,185.8,6.117,0xb88d77)
    p.cycle(-84,84,54.4,y+.113,0,6)
    for(let j=-7;j<=7;j++){
      const x=12.36*j
      if(Math.abs(x-29.8)<4||Math.abs(x+43.75)<4)continue
      p.tree(x,y+.14,51.984,5.64+Math.sin(j)*.73)
      p.lamp(x+3.571,y+.154,52.422)
    }
    cityRow(p,-83,63.814,y,24,Math.PI,7.319)
  }else if(buses)busplein(b,p,y,st.code==='AH')
  else if(st.code==='RTD'){
    cubes(b,p,y,right)
    cityRow(p,-81,frontZ,y,7,Math.PI,7.33)
    cityRow(p,68.77,frontZ,y,5,Math.PI,7.28)
  }else{
    if(st.code==='AMF'){
      cityRow(p,-14,frontZ,y,4,Math.PI,7.33)
      cityRow(p,-74,frontZ,y,9,Math.PI,7.33)
    }else if(st.code==='GVC'){
      cityRow(p,-14,frontZ,y,3,Math.PI,7.33)
      cityRow(p,-57,frontZ,y,11,Math.PI,7.33)
    }else cityRow(p,-14,frontZ,y,17,Math.PI,7.33)
    cityRow(p,68.77,frontZ,y,9,Math.PI,7.28)
  }
  if(st.code==='ED'){
    veluwe(st,b,p)
  }else if(!harbour){
    const z=north-12.412
    if(st.code==='UT')domplein(b,p,y)
    else if(st.code==='GVC')castalia(b,p,y)
    else if(st.code==='EHV')lichttoren(b,p,y)
    else if(st.code==='LEDN')deValk(b,p,y)
    else if(st.code==='DT'){
      oudeStation(b,p)
      cityRow(p,-137,z,y,12,0,7.358)
      cityRow(p,52,z,y,8,0,7.35)
      cityRow(p,-119,z-20.78,y,28,0,7.44,true)
      if(p.plot!(-41,z-19,12))church(b,-41,y,z-31,0)
    }else if(st.code==='GN'){
      stadsbalkon(b,p,y)
      northTower(st,b,p,-60.26,y,z-.523)
      cityRow(p,-151,z,y,11,0,7.38)
      cityRow(p,-142,z-29,y,17,0,7.46,true)
      cityRow(p,23,z-29,y,6,0,7.46,true)
      b.box(0,y-.074,z-29,39.87,.423,18.332,0xb6ac92)
      for(const side of [-1,1]){
        b.box(13.39*side,y+.173,z-29,8.693,.114,13.169,0x82934f)
        for(let i=-1;i<=1;i++)p.tree(13.39*side,y+.215,z-29+i*4.317,4.41+Math.cos(i),i?'park':'pink')
        p.lamp(7.17*side,y+.16,z-25)
        p.person(3.9*side,y+.152,z-27+side*4.171,side*1.47)
      }
      cityRow(p,50.94,z,y,3,0,7.45)
    }
    else if(!modern){
      cityRow(p,-156,z,y,12,0,7.42)
      if(st.code!=='RTB')cityRow(p,-49.761,z,y,16,0,7.43)
      if(st.code==='LW')northTower(st,b,p,-60.26,y,z-.523)
      else if(p.plot!(-60.26,z-.523,13))church(b,-60.26,y,z-.523,.01)
      cityRow(p,-146,z-27,y,12,0,7.546,true)
      cityRow(p,-42,z-(st.code==='RTB'?39:27),y,15,0,7.41,true)
      street(b,p,-148,68,z-(st.code==='RTB'?26.545:13.145),y,0,false,false)
    }else{
      cityRow(p,-109,z-2,y,12,0,14.052,false,true)
      cityRow(p,-137,z-26,y,14,0,14.873,false,true)
    }
  }else{
    water(b,w,-246,100,-117,65,y)
    port(b,p,y,st.code==='RTD')
    cityRow(p,-119,-166,y,15,0,15.073,true,true)
  }
  if(green||metro){
    p.windmill(-95,y,left-32,.03,1.17)
    tulips(b,p,-119,y,left-29,25,15,-.052)
  }
  if(raised||st.code==='DT')return
  if(!modern&&!st.tunnel)for(let j=0;j<4;j++)p.tree(-72+j*4.2,y,left-26.214,r.range(5.968,9.82),'poplar')
  for(const k of [-1,1]){
    const x=k*35.074
    const dz=right
    b.box(x,y+.292,20.955+dz,11.119,.464,1.79,0x84786a)
    for(let n=0;n<11;n++){
      p.shrub(x-5.041+n,y+.39,20.923+dz,r.range(.719,1.11))
      b.box(x-5.09+n,y+1.041,21.312+dz,.919,.39,.51,k===1?0xd3453b:0xeeb137)
    }
    if(big&&!metro&&!transfer){
      // Keep the transfer entrance and the glass wall clear. Den Haag's
      // west pier is at -43, immediately beyond the flower bed.
      const entry=st.code==='GVC'||st.code==='EHV'&&k>0
      p.tree(entry?(k>0?43.818:-50.174):k*20.003,y+.11,20.34+dz,5.92)
      p.lamp(entry?(k>0?46.93:-53.117):k*27.475,y+.12,20.649+dz)
    }
  }
}
function village(st:Station,b:Batch,w:Batch,p:Props,net:Network,geo:Geography){
  const r=p.rng,y=st.ground
  const region=regionAt(st.x,st.z)
  const bulb=region==='bulb'||region==='noord'
  const fries=region==='fries'||region==='gron'||region==='flevo'
  const woods=region==='vel'||region==='east'
  const big=st.lanes.length===4,south=region==='hills'
  const {front:z,rear,lo,hi}=frontage(st)
  if(!ordinaryStation(st))b.box(0,y-.061,0,87,.36,big?39:28,0xb8b29a)
  street(b,p,lo,hi,z,y,0,true,false)
  street(b,p,-99,99,rear,y,0,true,false)
  if(st.centreIsland)return houtenSquare(st,b,p)
  if(st.code==='DTCP'&&st.deck)return campusSquare(b,w,y,z,rear,p)
  for(let j=0;j<8;j++){
    const x=-53+j*13.723
    if(Math.abs(x)>12||j%2===0)p.tree(x,y,z+5.95,r.range(4.37,7.3),r.pick(['pink','park','park']))
    p.lamp(x+3.75,y,z-5.811)
    p.tree(x-1.46,y,big?-36.415:-21.5,r.range(5.36,8.15))
    p.person(x+1.883,y+.27,z+5.621,.252)
  }
  if(!south)for(let i=0;i<12;i++){
    const x=-82+i*13.26
    if(i===4)continue
    house(p,r.int(0,15),x,y,BigSide(big),.038,1.28,true)
  }
  if(!south&&p.plot!(-29.733,BigSide(big)-6.33,13))church(b,-29.733,y,BigSide(big)-6.33,-.12)
  if(!woods&&!south){
    const canal=z+11.249
    const [a,d]=p.bank!(-102,106,canal,0,7.933)
    if(d-a>18)water(b,w,a,d,canal,7.933,y,0,true)
    if(a<-32&&d>-26)archBridge(b,-29,y,canal+1.113,3.081,7.681,Math.PI/2,2.665)
    if(bulb)tulips(b,p,9,y,z+33.509,138,34,0)
    else for(let j=0;j<4;j++)house(p,r.int(0,15),-55+18*j,y,z+27.73,Math.PI,1.173,true)
    const tilt=r.range(-.32,.45)
    if(p.plot!(59.25,-67,6.3))p.windmill(59.25,y,-67,tilt,1.493)
    if(bulb)tulips(b,p,-47,y,-69,113,30,0)
    if(fries){
      for(let i=0;i<3;i++){
        const x=146-i*69,z=-174+i*29,h=r.range(.85,1.37)
        if(p.plot!(x,z,4.3))p.windmill(x,y,z,.248,h,true)
      }
    }
  }
  const count=woods?174:south?183:93
  for(let i=0;i<count;i++){
    const x=r.range(-142,147),z=r.pick([-1,1])*r.range(64,143)
    if(Math.abs(x)<60&&Math.abs(z)<81)continue
    if(st.code==='VK'&&z<0&&(Math.abs(x-17)<44||x< -40&&x> -101))continue
    const pos=st.local(x,z)
    if(net.clear(pos.x,pos.z,11.7)&&geo.dry(pos.x,pos.z))p.tree(x,terrain(pos.x,pos.z),z,r.range(4.9,12.1),woods&&r.chance(.74)?'pine':'park')
  }
  if(south||woods)for(const k of [-1,1])for(let i=0;i<8;i++){
    if(st.code==='VK'&&k<0)continue
    const x=-80+22*i,z=(r.range(41,65))*k,pos=st.local(x,z)
    if(geo.dry(pos.x,pos.z)&&net.clear(pos.x,pos.z,16))house(p,r.int(0,15),x,terrain(pos.x,pos.z)-.17,z,TAU*r.next(),1.28,true)
  }
}
const BigSide=(large:boolean)=>large?-54.6:-40.77
interface District{root:T.Group,props:Props,tick:number,lower?:Props,wing?:Props,outer?:Props}
export class StationDistricts {
  net:Network
  scene:T.Scene
  landscape:Landscape
  geo:Geography
  tiles=new Map<Station,District>()
  approaches=new Map<Station,District>()
  visible=new Map<Station,District>()
  private palace?:{root:T.Group,tick:number}
  tick=0
  constructor(net:Network,scene:T.Scene,landscape:Landscape,geo:Geography){
    this.net=net;this.scene=scene;this.landscape=landscape;this.geo=geo
  }
  private lower(tile:District,st:Station){
    const root=new T.Group()
    root.rotation.y=-Math.atan2(st.axis.z,st.axis.x)-tile.root.rotation.y
    const pos=st.main.coords(st.x,st.z)
    root.position.set(pos.u,0,pos.v)
    tile.root.add(root)
    const b=new Batch(),glass=new Batch(),props=new Props(root,st.code+':lower')
    buildStation(st,b,glass,props,this.net)
    b.add(root)
    glass.add(root,glassMat,false)
    props.complete()
    if(st.main.outer===st)tile.outer=props
    else if(st.main.wing===st)tile.wing=props
    else tile.lower=props
    return props
  }
  build(st:Station,light=false){
    const root=new T.Group()
    root.position.set(st.x,0,st.z)
    root.rotation.y=-Math.atan2(st.axis.z,st.axis.x)
    const b=new Batch(),glass=new Batch(),water=new Batch(),p=new Props(root,st.code)
    p.bank=(start,end,z,angle,w)=>{
      const c=Math.cos(angle),s=Math.sin(angle)
      const last=(dir:number,stop:number)=>{
        for(let d=0;d<stop*dir;d+=1.8){
          // Stop a decorative canal before a bending exit, neighbouring
          // street or another railway. The perpendicular quay still runs
          // below the railway's dedicated girder.
          if(!angle&&!p.plot!(d*dir,z,w*.5+.273))return Math.max(0,d-1.5)*dir
          for(const side of [z-w*.5,z,z+w*.5]){
            const pt=st.local(d*dir*c-side*s,d*dir*s+side*c)
            if(!this.geo.dry(pt.x,pt.z))return (d+.4)*dir
          }
        }
        return stop
      }
      return [last(-1,start),last(1,end)]
    }
    const {plot,roadRange,connects,freePlot,exits}=districtStreets(this.net,this.geo,st)
    p.plot=plot;p.roadRange=roadRange;p.connects=connects
    // Break the kerb at a quay junction. Continue the red cycle path
    // between the two dashed borders and mark priority for through traffic.
    if(st.canal)for(const {u,z} of exits)if(u>0){
      const y=st.ground
      b.slab(u+4.631,y+.262,z,5.351,7.116,0x545b5c)
      b.slab(u+4.291,y+.273,z,1.944,7.084,0xad5946)
      for(let i=-3;i<=3;i++)for(const j of [3.25,5.33])
        b.slab(u+j,y+.284,z+i,.165,.541,0xfff6db)
      for(let i=0;i<4;i++){
        const v=z-.493-i*.725
        b.face([u+6.41,y+.28,v-.25],[u+6.41,y+.28,v+.25],[u+6.98,y+.28,v],null,0xf4ebd8)
      }
    }
    const lanes=st.country==='DE'?stationAccess(this.net,this.geo,st):[]
    if(st.country==='DE'&&!mountainStop(st))adjacentStreets(this.net,this.geo,st,b,p,light)
    if(light){
      approachTown(st,b,p,water,lanes)
      b.add(root)
      water.add(root,this.landscape.canalMat,false)
      this.scene.add(root)
      const tile={root,props:p,tick:this.tick}
      this.approaches.set(st,tile)
      return tile
    }
    const local=ordinaryStation(st)
    p.stands=(key,x,z,width,depth,angle)=>{
      const office=key.startsWith('office'),house=key.startsWith('gable')||key.startsWith('zaan')
      if(!office&&!house&&!key.startsWith('tree')&&!key.startsWith('brush')&&!key.startsWith('lamp')&&!key.startsWith('local'))return true
      const pt=st.local(x,z)
      if(!this.geo.dry(pt.x,pt.z))return false
      const r=house?6.31*Math.max(width,depth):office?8.675*Math.max(width,depth):key.startsWith('tree')?2.017*width:.57
      if(onLandmark(st.code,x,z,r)||!freePlot(x,z,r)||lanes.some(m=>crosses(m,pt.x,pt.z,r)))return false
      if(key.startsWith('local')&&Math.abs(x)<46&&(!local||Math.abs(z)<local.halfWidth))return true
      if(local&&(house||office)&&!plot(x,z,r))return false
      if(local&&!house&&!office){
        const {hallX,hallZ,hallWidth,hallDepth}=local
        if(Math.abs(x-hallX)<hallWidth/2+r&&Math.abs(z-hallZ)<hallDepth/2+r+.91)return false
        if(!local.paired&&Math.abs(x+(z>0?hallX:-hallX))<1.79+r&&Math.abs(z)<local.halfWidth+3.53+r)return false
      }
      if(!house&&!office&&Math.abs(x)<59&&Math.abs(z)>(st.lanes.length===2?9.5:17.8)){
        // Beside the platform our own tracks are safely behind the kerb.
        // A neighbouring curve can still cut through the trees or a lamp.
        return !local&&st.country!=='DE'&&st.code!=='ASS'&&!st.raisedConcourse||this.net.clear(pt.x,pt.z,r+4.7)
      }
      const spread=st.lanes.length===4?9.1*(1-smooth(44,124,Math.abs(x))):0
      if(!this.net.clear(pt.x,pt.z,4.436+spread+r))return false
      if(house||office){
        for(const k of [-1,1])for(const q of [-1,1]){
          const u=(house?3.405:6.285)*k*width,v=(house?5.21:6.236)*q*depth
          const corner=st.local(x+Math.cos(angle)*u-Math.sin(angle)*v,z+Math.sin(angle)*u+Math.cos(angle)*v)
          if(!this.geo.dry(corner.x,corner.z))return false
        }
      }
      return true
    }
    buildStation(st,b,glass,p,this.net)
    if(st.tunnel)stationGround(st,b,p,glass)
    if(st.tunnel&&st.country!=='DE')subway(st,b,p)
    if(st.code==='SHL'||st.code==='BFBNL'){
      airport(b,p,st.code==='BFBNL')
      if(st.code==='BFBNL')brusselsForecourt(b,p)
    }
    else if(st.crossingDeck)duivendrechtSquare(st,b,p)
    else if(st.code==='UTM')museum(st,b,p)
    else if(st.country==='NL'&&landings[st.code])coast(st,b,p)
    else if(st.code==='HIL'||st.code==='ZZS')bulbCountry(st,b,glass,water,p)
    else if(st.country==='DE'&&st.code!=='DAH'){if(!mountainStop(st))germanTown(st,b,glass,water,p,lanes,this.net)}
    else if(st.country!=='NL')southernTown(st,b,glass,water,p,this.net,this.geo)
    else if(st.urban||st.canal)city(st,b,water,p)
    else village(st,b,water,p,this.net,this.geo)
    b.add(root)
    water.add(root,this.landscape.canalMat,false)
    const g=glass.add(root,glassMat,false)
    if(g)g.renderOrder=2
    p.complete()
    this.scene.add(root)
    const tile={root,props:p,tick:this.tick}
    this.tiles.set(st,tile)
    return tile
  }
  update(rig:CameraRig,life:number,wind:number,sim:Simulation,quality:number){
    this.tick++
    const c=rig.center,d=rig.distance
    this.visible.clear()
    const fuessen=this.net.byCode.DMFSN
    if(fuessen&&d<2410&&dist2(c,castleSite)<2130**2){
      if(!this.palace&&canStreamBuild()){
        const t0=performance.now(),root=neuschwanstein(fuessen)
        this.scene.add(root)
        this.palace={root,tick:this.tick}
        recordStreamBuild(t0)
      }
      if(this.palace){this.palace.tick=this.tick;this.palace.root.visible=true}
    }else if(this.palace){
      this.palace.root.visible=false
      if(this.palace.tick<this.tick-300){release(this.palace.root);this.palace=undefined}
    }
    zone.value.set(100000,100000,1,0)
    deck.value.set(0,0,0,0)
    if(d<835){
      const list:Station[]=[]
      const reach=d>=712?0:rig.eyeLevel?438:Math.min(407,Math.max(257,d+119))
      const fra=this.net.byCode.DFFLF,terminal=this.net.byCode.DFFLU
      const dus=this.net.byCode.DKDFF,regional=this.net.byCode.DKDF
      const main=!!(reach&&fra&&terminal&&Math.min(dist2(fra,c),dist2(terminal,c))<reach**2)
      const sky=!!(reach&&dus&&regional&&Math.min(dist2(dus,c),dist2(regional,c))<reach**2)
      const airport=main||sky
      const linked=(s:Station)=>main&&(s===fra||s===terminal)||sky&&(s===dus||s===regional)
      const far=rig.eyeLevel?632:Math.min(700,Math.max(airport?555:372,d+216))
      this.net.stationGrid.visit(c.x,c.z,far,s=>{
        if(dist2(c,s)<far*far)list.push(s)
      })
      list.sort((a,b)=>dist2(a,c)-dist2(b,c))
      // Over the P4 bend, Unterrath can be marginally closer than either
      // airport stop. It must not evict the tile that owns the monorail.
      if(sky&&!rig.inside&&!rig.eyeLevel){
        const at=regional.coords(c.x,c.z)
        if(at.u>90&&at.u<225&&at.v<0&&at.v> -315)
          list.sort((a,b)=>Number(linked(b))-Number(linked(a)))
      }
      // The subject of a view can be closer to the neighbouring station
      // than to its own concourse, e.g. the mining museum at Bochum.
      if(!rig.inside&&!rig.eyeLevel&&d<460){
        const i=list.findIndex(s=>{
          const {u,v}=s.coords(c.x,c.z)
          return onLandmark(s.code,u,v,9)
        })
        if(i>0)list.unshift(...list.splice(i,1))
      }
      // Around a hairpin the station behind the observer may still be
      // nearer. Bring the next underground hall into view before its mouth.
      if((rig.inside||rig.tunnelCam)&&rig.train.remaining<214&&rig.train.pos>96){
        const next=rig.train.target
        const i=next&&list.indexOf(next)
        if(i>0&&rig.train.link.floor(next).tunnel)list.unshift(...list.splice(i,1))
      }
      // Dinant's hilltop cable station is across the river. Keep its moving
      // cars and their supports together when looking down from the citadel.
      // In Delft the campus sits between the two station tiles.
      const detailed=(s:Station)=>{
        const small=s.country==='DE'&&s!==rig.station&&ordinaryStation(s)?.infill
        const bound=linked(s)?555:small?Math.min(reach,rig.eyeLevel?284:216):(s.code==='BNDT'||s.code==='DT'||s.code==='DTCP')&&reach?Math.max(344,reach):reach
        return dist2(s,c)<bound**2
      }
      if(list.length&&detailed(list[0])){
        const top=list[0],under=top.lower
        const st=under?.tunnel&&under.below&&(
          rig.section?.q.frame===under||rig.nightCab&&rig.camera.position.y<top.ground-.54
        )?under:top
        const mid=(st.forecourt+st.rearAnnex)/2,half=(st.forecourt-st.rearAnnex)/2
        zone.value.set(st.x-mid*st.axis.z,st.z+mid*st.axis.x,st.axis.x,st.axis.z)
        deck.value.set(st.ground,st.y,frontage(st).front+5.788-mid,half)
      }
      const use:Station[]=[]
      for(const s of list){
        if(use.length>=3||!reach||dist2(s,c)>=Math.max(reach,airport?555:344)**2)break
        if(!detailed(s))continue
        // The two passenger terminals share a bridge and an apron. Their
        // land reservations already exclude overlapping houses and roads.
        if(use.some(u=>dist2(s,u)<302**2&&!(linked(s)&&linked(u))))continue
        let tile=this.tiles.get(s)
        if(!tile){
          if(!canStreamBuild(use.length===0))continue
          const t0=performance.now()
          tile=this.build(s)
          recordStreamBuild(t0)
        }
        tile.tick=this.tick
        tile.root.visible=true
        const pos=rig.camera.position
        tile.props.detail((pos.x-s.x)**2+(pos.y-s.y)**2+(pos.z-s.z)**2<(quality===0?76:quality===1?118:195)**2)
        tile.props.move(life,wind)
        for(const part of tile.props.indoor)part.visible=rig.eyeLevel||rig.tunnelCam
        for(const update of tile.props.updates)update(sim)
        for(const layer of ['wing','outer'] as const){
          const bank=s[layer]
          if(!bank)continue
          const props=tile[layer]||this.lower(tile,bank)
          props.detail(rig.eyeLevel||d<155)
          props.move(life,wind)
          for(const update of props.updates)update(sim)
        }
        if(s.lower&&(!s.lower.below||s.code==='DBHBF'||s.code==='BFN'||rig.section?.st===s||rig.platform?.st===s.lower||(rig.eyeLevel||rig.tunnelCam)&&pos.y<s.ground-1.25)){
          const props=tile.lower||this.lower(tile,s.lower)
          props.root.visible=true
          props.detail(rig.eyeLevel||d<155)
          for(const part of props.indoor)part.visible=rig.eyeLevel||rig.tunnelCam
          props.move(life,wind)
          for(const update of props.updates)update(sim)
        }else if(tile.lower)tile.lower.root.visible=false
        use.push(s)
        this.visible.set(s,tile)
      }
      // Connect incoming roads even when the next full-size district
      // would overlap this one. Never delay the near station for these.
      for(const s of list){
        if(this.visible.has(s)||s.tunnel&&customYard(s))continue
        let tile=this.approaches.get(s)
        if(!tile){
          if(!canStreamBuild())continue
          const begin=performance.now()
          tile=this.build(s,true)
          recordStreamBuild(begin)
        }
        tile.tick=this.tick
        tile.root.visible=true
        this.visible.set(s,tile)
      }
    }
    for(const [s,t] of this.approaches)if(t.tick!==this.tick){
      t.root.visible=false
      if(t.tick<this.tick-300||this.approaches.size>16){
        release(t.root);this.approaches.delete(s)
      }
    }
    for(const [s,t]of this.tiles)if(t.tick!==this.tick){
      t.root.visible=false
      if(t.tick<this.tick-300||this.tiles.size>7){
        release(t.root);this.tiles.delete(s)
      }
    }
  }
}

