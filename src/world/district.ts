import * as T from 'three'
import { Grid, Rng, TAU, clamp, dist2, terrain, smooth, type XZ } from '../core/math.ts'
import { Network, Station } from '../core/network.ts'
import { CameraRig } from '../view/camera.ts'
import type { Simulation } from '../core/sim.ts'
import { Batch, glassMat, release, zone, deck, canStreamBuild, recordStreamBuild } from './kit.ts'
import { Props } from './props.ts'
import { church, cityRow, house } from './architecture.ts'
import { buildStation } from './station.ts'
import {busplein,castalia,cubes,deValk,domplein,koppelpoort,lichttoren} from './centres.ts'
import { port } from './port.ts'
import { veluwe } from './provinces.ts'
import { museum, northTower } from './heritage.ts'
import { airport } from './airport.ts'
import { subway } from './subway.ts'
import { regionAt, Geography,landings } from './geography.ts'
import { coast } from './coastal.ts'
import { bulbCountry } from './polder.ts'
import { Landscape } from './landscape.ts'

import {street, water, archBridge} from './streets.ts'
import {southernTown} from './southTowns.ts'
import {customYard,frontage,quayEnd,streetExtent} from './streetPlan.ts'
import {streetsAt} from './roadPlan.ts'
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
  const modern=['RTD','GVC','UT','EHV','ASDZ','ALM','SHL'].includes(st.code)
  const harbour=st.code==='RTD'||st.code==='SDM'
  const buses=st.code==='AH'||st.code==='EHV'
  const green=st.code==='HLM'||st.code==='ZD'||st.code==='AMR'||st.code==='HN'
  const ground=0xbdb6a0
  if(!st.tunnel)b.box(0,y-.076,0,big?132:104,.362,big?46:28,ground)
  for(const side of [-1,1]){
    if(st.canal){
      const height=st.y-y-.85
      b.box(-3,y+height*.499,side*18.426,108,height,.371,0x965d3c)
      b.box(-3,y+height,side*18.426,108,.24,.63,0xd8cfbb)
      for(let i=-9;i<=7;i++){
        const x=i*6.24
        b.box(x,y+height*.51,side*18.571,.47,height*1.12,.521,0xa97452)
        b.box(x,y+height+.099,side*18.57,.774,.281,.752,0xe6d6b8)
      }
    }
  }
  const {front:road,rear:north,lo,hi}=frontage(st)
  street(b,p,lo,hi,road,y)
  street(b,p,lo,hi,north,y,0,true,metro)
  if(big){
    b.slab(-8,y+.12,-37.4,129,7.7,0xc1bba8)
    if(metro)b.slab(-6,y+.119,-23,128,4.32,0xaea994)
  }
  if(st.canal){
    const end=quayEnd(st)
    const [s1,e1]=p.bank!(-197,st.code==='GVC'?end:211,-87,Math.PI/2,24)
    const [s2,e2]=p.bank!(lo,75,road+18.6,0,21)
    const limit=harbour?-83:s1
    water(b,w,limit,e1,-87,24,y,Math.PI/2)
    p.boat(limit,e1,-87,y+.135,Math.PI/2,false,6)
    if(!buses){
      water(b,w,s2,e2,road+18.602,21,y)
      p.boat(s2,e2,road+18.6,y+.135,0,false,4)
      if(st.code==='AMF')koppelpoort(b,p,-53,y,road+18.6)
      else archBridge(b,-53,y,road+18.6,4.5,25.061,Math.PI/2)
      archBridge(b,43,y,road+18.6,5.33,25.061,Math.PI/2)
    }
    archBridge(b,87,y,-57,5.45,27.997)
    archBridge(b,87,y,road,5.284,27.99)
    b.slab(65,y+.034,1,18,131,0xbdb3a2)
    b.slab(103,y+.022,0,6,166,0xa59e7e)
    street(b,p,-147,end,-106,y,Math.PI/2,true)
    p.cycle(-154,Math.min(103,end),-71,y+.17,Math.PI/2,5)
    for(let j=-6;j<8;j++){
      if(j===0||j===-3||j===3)continue
      for(const x of [70.65,101.19]){
        const z=j*11.81
        if(Math.abs(z)<13||z>32&&z<58||z>end)continue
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
    if(!st.canal||Math.abs(i-45)>6&&Math.abs(i+53)>6){
      p.tree(i,y+.16,road+6.41,h,i%13>10?'pink':'park')
      p.lamp(i+2.8,y+.24,road+5.788)
    }
    if(i<-60||i>44) p.tree(i,y+.15,road-5.765,r.range(4.3,7.734))
    if(!st.tunnel&&Math.abs(i)>20||Math.abs(i)>47)p.tree(i,y+.16,north+5.878,r.range(5.57,9.49))
    if(Math.floor(i)%3===0)p.lamp(i,y+.16,north-5.559)
    if(i>-119){
      p.person(i+1.743,y+.18,road+5.622,r.next()*TAU)
      p.person(i-.61,y+.18,north-5.713,r.next()*TAU)
    }
  }
  if(buses)busplein(b,p,y,st.code==='AH')
  else if(st.code==='RTD'){
    cubes(b,p,y)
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
    else if(!modern){
      cityRow(p,-156,z,y,12,0,7.42)
      if(st.code!=='RTB')cityRow(p,-49.761,z,y,16,0,7.43)
      if(st.code==='LW'||st.code==='GN')northTower(st,b,p,-60.26,y,z-.523)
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
    p.windmill(-95,y,-32,.03,1.17)
    tulips(b,p,-119,y,-29,25,15,-.052)
  }
  if(!modern&&!st.tunnel)for(let j=0;j<4;j++)p.tree(-72+j*4.2,y,-26.214,r.range(5.968,9.82),'poplar')
  for(const k of [-1,1]){
    const x=k*35.074
    b.box(x,y+.292,20.955,11.119,.464,1.79,0x84786a)
    for(let n=0;n<11;n++){
      p.shrub(x-5.041+n,y+.39,20.923,r.range(.719,1.11))
      b.box(x-5.09+n,y+1.041,21.312,.919,.39,.51,k===1?0xd3453b:0xeeb137)
    }
    if(big){
      p.tree(k*20.003,y+.11,20.34,5.92)
      p.lamp(k*27.475,y+.12,20.649)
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
  b.box(0,y-.061,0,87,.36,big?39:28,0xb8b29a)
  street(b,p,lo,hi,z,y,0,true,false)
  street(b,p,-99,99,rear,y,0,true,false)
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
    water(b,w,-102,106,z+11.249,7.933,y)
    archBridge(b,-29,y,z+11.249,3.081,10.594,Math.PI/2)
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
interface District{root:T.Group,props:Props,tick:number}
export class StationDistricts {
  net:Network
  scene:T.Scene
  landscape:Landscape
  geo:Geography
  tiles=new Map<Station,District>()
  approaches=new Map<Station,District>()
  visible=new Map<Station,District>()
  tick=0
  constructor(net:Network,scene:T.Scene,landscape:Landscape,geo:Geography){
    this.net=net;this.scene=scene;this.landscape=landscape;this.geo=geo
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
          for(const side of [z-w*.5,z,z+w*.5]){
            const pt=st.local(d*dir*c-side*s,d*dir*s+side*c)
            if(!this.geo.dry(pt.x,pt.z))return (d+.4)*dir
          }
        }
        return stop
      }
      return [last(-1,start),last(1,end)]
    }
    const exits:{u:number,z:number}[]=[],paving=new Grid<XZ>(24),curbs:XZ[]=[]
    // The line alongside a village can be a through line with no stop.
    // Query the existing track index too, not just this station's edges.
    const nearby=new Set(st.edges)
    this.net.proximity.visit(st.x,st.z,282,q=>{if(dist2(q,st)<282**2)nearby.add(q.link)})
    for(const link of nearby)for(const road of streetsAt(this.net,this.geo,link)){
      const gate=link.a===st?road.a:link.b===st?road.b:undefined
      if(gate)exits.push({u:gate.port*gate.u,z:gate.z})
      for(const {nodes,first,last} of road.runs){
        for(let i=first;i<=last;i++)if(dist2(st,nodes[i])<254**2){
          const q=nodes[i],{u,v}=st.coords(q.x,q.z)
          paving.insert(u,v,{x:u,z:v})
          if(Math.abs(v)<104&&Math.abs(u)<189&&q.y-st.ground<4.25)curbs.push({x:u,z:v})
        }
      }
    }
    const freePlot=(x:number,z:number,r:number)=>{
      let clear=true
      paving.visit(x,z,r+9,q=>{if((q.x-x)**2+(q.z-z)**2<(r+5.42)**2+10)clear=false})
      return clear
    }
    p.plot=(x,z,r)=>{
      const w=st.local(x,z)
      return freePlot(x,z,r)&&this.net.clear(w.x,w.z,r+4.7)&&this.geo.dry(w.x,w.z)
    }
    const neighbours:XZ[]=[]
    this.net.stationGrid.visit(st.x,st.z,375,q=>{
      if(st===q||dist2(st,q)>375**2)return
      const {u,v}=st.coords(q.x,q.z)
      neighbours.push({x:u,z:v})
    })
    p.roadRange=(start,end,z,angle,r)=>{
      let [lo,hi]=streetExtent(this.net,this.geo,st,start,end,z,angle,r)
      if(!angle){
        let left=false,right=st.canal
        for(const gate of exits){
          if(st.canal&&gate.u>0||gate.z!==z)continue
          if(gate.u<0){lo=Math.max(lo,gate.u);left=true}
          else{hi=Math.min(hi,gate.u);right=true}
        }
        if(r>5&&(!left||!right)){
          for(const q of curbs)if(Math.abs(q.z-z)<11.84){
            if(!left&&q.x<0)lo=Math.max(lo,q.x+9.61)
            else if(!right&&q.x>=0)hi=Math.min(hi,q.x-9.61)
          }
          // Leave space between two unconnected forecourts on a tight turn.
          for(const q of neighbours)if(Math.abs(q.x)>64){
            const limit=(q.x*q.x+q.z*q.z-2*q.z*z)/(2*q.x)
            if(q.x<0&&!left)lo=Math.max(lo,limit+4)
            if(q.x>0&&!right)hi=Math.min(hi,limit-4)
          }
        }
      }
      return [lo,hi]
    }
    p.connects=(u,z,angle)=>{
      if(angle)return
      if(st.canal&&Math.abs(u-74)<1)return 'foot'
      if(exits.some(g=>Math.abs(g.u-u)<1&&g.z===z))return 'through'
    }
    if(light){
      approachTown(st,b,p)
      b.add(root)
      this.scene.add(root)
      const tile={root,props:p,tick:this.tick}
      this.approaches.set(st,tile)
      return tile
    }
    p.stands=(key,x,z,width,depth,angle)=>{
      const office=key.startsWith('office'),house=key.startsWith('gable')||key.startsWith('zaan')
      if(!office&&!house&&!key.startsWith('tree')&&!key.startsWith('brush')&&!key.startsWith('lamp')&&!key.startsWith('local'))return true
      const pt=st.local(x,z)
      if(!this.geo.dry(pt.x,pt.z))return false
      const r=house?6.31*Math.max(width,depth):office?8.675*Math.max(width,depth):key.startsWith('tree')?2.017*width:.57
      if(!freePlot(x,z,r))return false
      if(key.startsWith('local')&&Math.abs(x)<46)return true
      if(!house&&!office&&Math.abs(x)<59&&Math.abs(z)>(st.lanes.length===2?9.5:17.8))return true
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
    buildStation(st,b,glass,p)
    if(st.tunnel)subway(st,b,p)
    if(st.code==='SHL'||st.code==='BFBNL')airport(b,p,st.code==='BFBNL')
    else if(st.code==='UTM')museum(st,b,p)
    else if(st.country==='NL'&&landings[st.code])coast(st,b,p)
    else if(st.code==='HIL'||st.code==='ZZS')bulbCountry(st,b,glass,water,p)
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
    zone.value.set(100000,100000,1,0)
    if(d<835){
      const list:Station[]=[]
      const reach=d>=712?0:rig.eyeLevel?438:Math.min(407,Math.max(257,d+119))
      const far=rig.eyeLevel?632:Math.min(700,Math.max(372,d+216))
      this.net.stationGrid.visit(c.x,c.z,far,s=>{
        if(dist2(c,s)<far*far)list.push(s)
      })
      list.sort((a,b)=>dist2(a,c)-dist2(b,c))
      if(list.length&&dist2(list[0],c)<reach*reach){
        const st=list[0]
        zone.value.set(st.x,st.z,st.axis.x,st.axis.z)
        deck.value.set(st.ground,st.y,st.lanes.length===4?34.87:25.04)
      }
      const use:Station[]=[]
      for(const s of list){
        if(use.length>=3||dist2(s,c)>=reach*reach)break
        if(use.some(u=>dist2(s,u)<302**2))continue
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
        for(const part of tile.props.indoor)part.visible=rig.eyeLevel
        for(const update of tile.props.updates)update(sim)
        use.push(s)
        this.visible.set(s,tile)
      }
      // Connect incoming roads even when the next full-size district
      // would overlap this one. Never delay the near station for these.
      for(const s of list){
        if(this.visible.has(s)||customYard(s))continue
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

