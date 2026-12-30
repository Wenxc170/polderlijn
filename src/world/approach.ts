import type {Station} from '../core/network.ts'
import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {bufferStops} from './station.ts'
import {chalet} from './chalets.ts'
import {dinant} from './dinant.ts'
import {leuven} from './canopies.ts'
import {delft} from './delft.ts'
import {capitalSilhouette,capitalRoof} from './capitalStations.ts'
import {boardLocation,islands,platformLength,platformWidth,platformSection} from '../core/fixtures.ts'
import {germanStation} from '../core/stationDesign.ts'
import {germanHall,platformBlock,copingBand} from './localStations.ts'
import {nuremberg,nurembergBase,nurembergPlatform} from './nuernbergPlatforms.ts'
import {stuttgartApproach} from './stuttgart.ts'
import {frankfurtApproach,munichTerminal,sharedBack} from './terminalBanks.ts'
import {munichApproach} from './munich.ts'
import {kielApproach,kielBack} from './kiel.ts'
import {badenStation,badenHall} from './baden.ts'
import {leipzigFront,cologneExtension} from './stationPortals.ts'
import {customYard,frontage,plaza,quayEnd,streetProfile} from './streetPlan.ts'
import {street,quayWalk,water} from './streets.ts'
import {regionAt} from './geography.ts'
import {wohnhaus} from './germanHomes.ts'
import {garden,urbanFront} from './stationPlots.ts'
import {pedestrian,stationFrontages,wohnstrasse} from './germanBlocks.ts'
import {headSquare,prepareSquare} from './headSquare.ts'
import {southLanding} from './munichRoads.ts'
import {scenicVillage} from './moselAlps.ts'
import {northernHall,northernStation} from './northernHalls.ts'
import type {Mouth} from './roadSpace.ts'

import {sloterdijkApproach} from './sloterdijk.ts'
import {stammstreckeApproach} from './stammstrecke.ts'
import {dresdenApproach} from './dresden.ts'
import {muiderpoortApproach,muiderpoortRoof} from './muiderpoort.ts'
function roof(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,color:number,brick:number){
  const a=x-w/2,c=x+w/2,u=z-d/2,v=z+d/2
  b.face([a,y,v],[x,y+h,v],[x,y+h,u],[a,y,u],color)
  b.face([x,y+h,v],[c,y,v],[c,y,u],[x,y+h,u],color)
  b.face([a,y,v],[c,y,v],[x,y+h,v],null,brick)
  b.face([c,y,u],[a,y,u],[x,y+h,u],null,brick)
  b.box(x,y,z,w+.07,.175,d+.09,0xe4d8b9)
}

// The full neighbouring town can overlap the first one's outer streets,
// so retain just its platforms, centre and exact through streets in one draw.
export function approachTown(st:Station,b:Batch,p:Props,w:Batch,lanes:Mouth[]=[]){
  const square=st.country==='DE'?prepareSquare(st,p):undefined
  const {roadRange,connects,avenues,rng:r}=p
  const roads={roadRange,connects,avenues}
  const {lo,hi,front,rear}=frontage(st)
  const wide=st.lanes.length===4,y=st.ground
  const small=st.country==='NL'&&!st.urban&&!st.canal
  const bespoke=customYard(st)
  const spec=plaza(st)
  if(spec)street(b,roads,...spec,y)
  if(!bespoke){
    const de=(z:number)=>st.country==='DE'?{pedestrian:pedestrian(st,p,lanes,z),profile:streetProfile(st,z)}:undefined
    street(b,roads,lo,hi,front,y,0,true,true,de(front))
    if(st.code==='DMMP'){
      street(b,roads,lo,-57,rear,y,0,false,false,de(rear))
      street(b,roads,57,hi,rear,y,0,false,false,de(rear))
      b.slab(0,y+.153,rear,114,12.48,0xbcb2a0)
    }else street(b,roads,small?-99:lo,small?99:hi,rear,y,0,st.country==='NL'||st.language==='nl'||st.country==='DE'&&st.urban,true,de(rear))
    if(st.canal){
      const [a,d]=p.bank!(-110,quayEnd(st),-87,Math.PI/2,24)
      water(b,w,a,d,-87,24,y,Math.PI/2,true)
      quayWalk(b,y,front,rear,true)
      street(b,roads,-147,quayEnd(st),-106,y,Math.PI*.5)
    }
  }
  if(square)headSquare(st,b,p,square,true)
  southLanding(b,p,st,true)
  if(st.country==='DE'&&st.tunnel){
    // Retain the street-facing buildings over the S-Bahn. A cheap pair of
    // stair enclosures leaves the open cut and its entrances legible.
    const w=st.tunnelRadius(0)
    for(const k of [-1,1]){
      const x=-31*k,z=k*w
      b.box(0,y-.071,z+k*2.95,112,.434,5.918,0xc3c0b2,0,false)
      b.box(k*56.71,y+.194,0,2.168,.828,2*w+1.2,0xb6ab96,0,false)
      b.box(x,y+2.295,z,10.53,4.387,5.91,0x718992,0,false)
      b.box(x,y+4.531,z,11.195,.327,6.38,0x4d5964)
      b.box(x,y+3.62,z,10.64,1.194,6.19,0x1e385e)
    }
    return germanApproach(st,b,p,lanes)
  }
  const plan=germanStation(st),dts=st.code==='DTS',nbg=nuremberg(st)
  const trainShed=st.code==='BFLV'||st.code==='DLL'||st.code==='DKK'||st.code==='DDH'||st.code==='DFF'||st.code==='DAK'&&!!st.wing||munichTerminal(st)||badenStation(st)||northernHall(st)
  const sloterdijk=st.code==='ASS'&&!!st.lower,muid=st.code==='ASDM'&&!!st.wing
  if(sloterdijk)sloterdijkApproach(st,b)
  if(st.munichWest)stammstreckeApproach(st,b)
  if(muid)muiderpoortApproach(st,b)
  const layers=sloterdijk?[]:st.groups.filter(q=>q===st||q.annex)
  for(const layer of layers)b.at(0,0,layer.annex,0,()=>{
    const wide=layer.lanes.length===4
    b.box(0,y-.087,0,plan?plan.length+2:layers.length>1?114:91,.36,plan?2*plan.halfWidth+.7:wide?layers.length>1?39.46:38:20.42,0xb5af9e)
    if(layer.passOnly)return
    bufferStops(b,layer)
    if(st.tunnel)return
    const top=layer.y+1.046,h=top-y,profile=platformSection(layer)
    const muidRoof=muid?muiderpoortRoof(layer):undefined
    if(muid){
      b.box(0,layer.y-.74,0,89.24,.76,37.046,0x8a8172)
      for(const k of [-1,1])b.box(k*47.31,layer.y-.74,0,5.38,.76,27.96,0x8a8172)
    }
    for(const z of new Set(islands(layer))){
      const w=platformWidth(layer,z),len=platformLength(layer)
      const smallRoof=st.code==='SGL'||st.code==='BRN'
      const capital=capitalRoof(layer,b,z)
      const canopy=muidRoof?.length??(plan?Math.min(plan.canopy,(boardLocation(st).x-1.16)*2):dts?88.99:wide?54:29)
      const span=muidRoof?.width??(plan?Math.min(w-.256,plan.compact&&(!wide||Math.abs(z)>10)?2.411:4.137):dts?6.047:4.171)
      const centre=dts?-4.004:0,high=muidRoof?.height??(dts?5.164:plan?.compact&&span<3?3.832:4.012)
      if(muid)b.box(0,top-.653,z,len,1.306,w,0xb7b0a2)
      else if(profile)platformBlock(b,profile,0,y+h*.5,z,len,h,w,0xb4b4ae)
      else{
        b.box(0,y+h*.5,z,len,h,w,0x948c80,0,false)
        b.slab(0,top+.013,z,len,w,0xd5cdb8)
      }
      for(const k of [-1,1]){
        if(k*z>0&&kielBack(layer,z)||sharedBack(layer,z,k))continue
        if(profile?.ends)copingBand(b,profile,top+.025,z+k*(w*.5-.39),k,len,.029,.19,0xfff8dc)
        else b.slab(0,top+.041,z+k*(w*.5-.39),len,.19,0xfff8dc)
        if(!nbg&&!trainShed&&!st.munichWest&&!smallRoof&&!capital)b.box(centre+k*canopy*.376,top+high*.5,z,.324,high,.341,0x354c58)
      }
      if(smallRoof){
        b.box(z>0?17.8:-17.8,top+3.51,z,5.1,.193,2.571,0x20564b)
        b.box(z>0?17.8:-17.8,top+1.73,z,3.627,3.439,.169,0x8ec3c9)
        continue
      }
      if(trainShed||capital)continue
      if(nbg){
        nurembergPlatform(b,undefined,undefined,z,top,!!layer.annex)
        continue
      }
      if(st.munichWest)continue
      b.box(centre,top+high,z,canopy,.239,span,dts?0xcbd2cc:0x88a2ac)
      b.box(centre,top+high-.139,z,canopy-.591,.165,1.342,0xecc480,.72)
    }
  })
  if(munichTerminal(st)){
    munichApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.code==='DAK'&&st.wing){
    kielApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(badenStation(st)){
    badenHall(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.code==='DLL'||st.code==='DKK'){
    if(st.code==='DLL')leipzigFront(st,b)
    else cologneExtension(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.code==='DFF'){
    frankfurtApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.code==='DDH'){
    dresdenApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(northernHall(st)){
    northernStation(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(plan||dts||nbg){
    if(nbg)nurembergBase(st,b,true)
    else if(plan)germanHall(st,b,plan)
    else stuttgartApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  const reg=st.country==='DE'?regionAt(st.x,st.z):undefined
  const stationZ=(wide?-25:reg?-14.6:-13.4)+st.rearAnnex,stationH=st.urban?10.55:6.8
  const shell=reg?0xd0ad7f:0xa35239
  if(st.code==='DT')delft(b)
  else if(st.code==='BFLV')leuven(b,y,undefined,undefined,st.forecourt)
  else if(!sloterdijk&&!muid&&!st.munichWest&&!chalet(st,b)&&!capitalSilhouette(st,b)){
    b.box(0,y+stationH*.5,stationZ,st.urban?41:24,stationH,wide?10:7,shell,0,false)
    b.at(0,y+stationH,stationZ,Math.PI/2,()=>roof(b,0,0,0,wide?11:8,st.urban?42:25,reg?4.2:2.93,reg?0x894633:0x344952,shell))
    for(let j=-3;j<=3;j++)b.box(j*3,y+3.8,stationZ,1.75,2.614,wide?10.08:7.08,0x47667c,.53)
  }
  if(bespoke)return
  if(st.code==='BNDT')dinant(b)
  if(st.country==='DE')return germanApproach(st,b,p,lanes)
  for(const k of [-1,1]){
    const z=k>0?front+15:rear-15
    for(let j=-5;j<=5;j++){
      const x=j*9.28
      if(!p.plot!(x,z,8.11)||st.code==='BNDT'&&k<0&&Math.abs(x-39)<11)continue
      if(r.chance(st.urban?.09:.31)){
        b.cylinder(x,y+2.95,z,.24,6,0x6d503a,.19,5)
        b.orb(x,y+5.8,z,2.9,3.4,2.74,r.pick([0x568541,0x9aaa4d,0x8fae38]),6,4)
        continue
      }
      const h=st.urban?r.range(8,17):r.range(5.5,8.9),w=st.urban?9.07:7.6
      const brick=r.pick([0xb9663e,0xbd4a36,0x904b34,0xe3c497])
      b.box(x,y+h*.5,z,w,h,9.53,brick,0,false)
      roof(b,x,y+h,z,w+.19,9.87,2.734,r.pick([0x9a3624,0xc54e32,0x424a58]),brick)
      for(let n=2;n<h-1.17;n+=3.39)for(const u of [-1,0,1])
        b.box(x+u*w*.297,y+n,z,1.434,1.931,9.66,0x415464,r.chance(.49)?.78:0)
    }
  }
}

function germanApproach(st:Station,b:Batch,p:Props,lanes:Mouth[]){
  scenicVillage(st,b,p,true)
  const y=st.ground,{east,west,lots}=stationFrontages(st,p,lanes)
  for(const block of [east,west])if(block)wohnstrasse(b,p,st,block,true,lanes)
  for(const {x,z,lot,garden:site,urban} of lots){
    if(site)garden(b,p,x,y,lot,site,true)
    if(urban){
      urbanFront(b,p,x,y,lot,urban,true)
      if(urban.arcade)continue
    }
    if(lot.glass){
      const h=lot.glass*3.263
      b.box(x,y+h*.5-.439,z,13.382,h,13.272,0x476878)
      for(let f=1;f<=lot.glass;f++)b.box(x,y+f*3.263-.538,z,13.476,.317,13.387,0xb8bfbc)
    }else{
      const start=b.v.length
      b.at(x,y-.127,lot.z,lot.angle,()=>wohnhaus(lot.key,true,b))
      const v=b.v
      for(let n=start+1;n<v.length;n+=3)v[n]=y-.127+(v[n]-y+.127)*lot.height
    }
  }
}

