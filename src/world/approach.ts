import type {Station} from '../core/network.ts'
import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {bufferStops} from './station.ts'
import {stationGround} from './subsurface.ts'
import {chalet} from './chalets.ts'
import {dinant} from './dinant.ts'
import {leuven} from './canopies.ts'
import {delft} from './delft.ts'
import {capitalSilhouette,capitalRoof} from './capitalStations.ts'
import {boardLocation,islands,platformLength,platformWidth,platformSection,sidePlatform} from '../core/fixtures.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import {lowlandStop} from './lowlandStops.ts'
import {germanHall,platformBlock,copingBand} from './localStations.ts'
import {nuremberg,nurembergBase,nurembergPlatform} from './nuernbergPlatforms.ts'
import {stuttgartApproach} from './stuttgart.ts'
import {frankfurtApproach,munichTerminal,sharedBack} from './terminalBanks.ts'
import {munichApproach} from './munich.ts'
import {kielApproach,kielBack} from './kiel.ts'
import {badenStation,badenHall} from './baden.ts'
import {leipzigFront,cologneExtension} from './stationPortals.ts'
import {cityStation} from './cityStations.ts'
import {fullCover} from './stationProfiles.ts'
import {customYard,frontage,plaza,quayEnd,streetProfile} from './streetPlan.ts'
import {street,quayWalk,water} from './streets.ts'
import {regionAt} from './geography.ts'
import {wohnhaus} from './germanHomes.ts'
import {garden,urbanFront} from './stationPlots.ts'
import {pedestrian,stationFrontages,wohnstrasse} from './germanBlocks.ts'
import {headSquare,prepareSquare} from './headSquare.ts'
import {southLanding} from './munichRoads.ts'
import {germanSight} from './germanSights.ts'
import {scenicVillage} from './moselAlps.ts'
import {northernHall,northernStation} from './northernHalls.ts'
import {westHall,westBuilding,hamburgDeck,wavy,linearRoof,longCanopy} from './hubHalls.ts'
import {liege} from './southHalls.ts'
import type {Mouth} from './roadSpace.ts'

import {hagueApproach} from './denHaag.ts'
import {duivendrechtApproach} from './duivendrecht.ts'
import {sloterdijkApproach} from './sloterdijk.ts'
import {stammstreckeApproach} from './stammstrecke.ts'
import {dresdenApproach} from './dresden.ts'
import {bijlmer} from './bijlmer.ts'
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
import {dammtor,ringEntrance} from './germanHalls.ts'
import {mountainStop,mountainStation} from './alpineRail.ts'
import {borderInterchange,borderSquare} from './borderSquares.ts'
import {houtenSquare} from './houten.ts'
import {tuDelft,campusSquare} from './tuDelft.ts'
import {raisedDeck} from './raised.ts'
export function approachTown(st:Station,b:Batch,p:Props,w:Batch,lanes:Mouth[]=[]){
  const square=st.country==='DE'?prepareSquare(st,p):undefined
  const {roadRange,connects,avenues,rng:r}=p
  const roads={roadRange,connects,avenues}
  const {lo,hi,front,rear}=frontage(st)
  const wide=st.lanes.length===4,y=st.ground
  const small=st.country==='NL'&&!st.urban&&!st.canal
  const bespoke=customYard(st)||mountainStop(st)
  const spec=plaza(st)
  if(spec)street(b,roads,...spec,y)
  if(!bespoke){
    const de=(z:number)=>st.country==='DE'?{pedestrian:pedestrian(st,p,lanes,z),profile:streetProfile(st,z)}:undefined
    street(b,roads,lo,hi,front,y,0,true,true,de(front))
    if(st.code==='DMMP'){
      street(b,roads,lo,-57,rear,y,0,false,false,de(rear))
      street(b,roads,57,hi,rear,y,0,false,false,de(rear))
      b.slab(0,y+.153,rear,114,12.48,0xbcb2a0)
    }else if(st.code!=='XCHBS')street(b,roads,small?-99:lo,small?99:hi,rear,y,0,st.country==='NL'||st.language==='nl'||st.country==='DE'&&st.urban,true,de(rear))
    if(st.canal){
      const [a,d]=p.bank!(-110,quayEnd(st),-87,Math.PI/2,24)
      water(b,w,a,d,-87,24,y,Math.PI/2,true)
      quayWalk(b,y,front,rear,true)
      street(b,roads,-147,quayEnd(st),-106,y,Math.PI*.5)
    }
  }
  if(square)headSquare(st,b,p,square,true)
  southLanding(b,p,st,true)
  if(st.tunnel)stationGround(st,b)
  if(st.code==='DT')tuDelft(st,b)
  if(borderInterchange(st))borderSquare(st,b)
  if(st.country==='DE'&&st.tunnel){
    // Stair enclosures over the covered S-Bahn concourse.
    const w=st.tunnelRadius(0)
    for(const k of [-1,1]){
      const x=-31*k,z=k*w
      b.box(0,y-.071,z+k*2.95,112,.434,5.918,0xc3c0b2,0,false)
      b.box(x,y+2.295,z,10.53,4.387,5.91,0x718992,0,false)
      b.box(x,y+4.531,z,11.195,.327,6.38,0x4d5964)
      b.box(x,y+3.62,z,10.64,1.194,6.19,0x1e385e)
    }
    return germanApproach(st,b,p,lanes)
  }
  const plan=ordinaryStation(st),dts=st.code==='DTS',nbg=nuremberg(st)
  const trainShed=st.centreIsland||fullCover(st)||st.code==='DTCP'&&!!st.deck||st.code==='DADF'||st.code==='DBHF'||st.code==='BFL'||st.code==='DHHB'||wavy(st)||st.code==='GVC'||st.code==='BFLV'||st.code==='DLL'||st.code==='DKK'||st.code==='DDH'||st.code==='DFF'||st.code==='DAK'&&!!st.wing||munichTerminal(st)||badenStation(st)||northernHall(st)
  if(st.crossingDeck)return duivendrechtApproach(st,b)
  if(st.code==='ASB'&&st.raisedConcourse){
    for(const q of st.groups)b.at(0,0,q.annex,0,()=>bijlmer(q,b))
    return
  }
  const sloterdijk=st.code==='ASS'&&!!st.lower,muid=st.code==='ASDM'&&!!st.wing
  if(sloterdijk)sloterdijkApproach(st,b)
  if(st.munichWest)stammstreckeApproach(st,b)
  if(muid)muiderpoortApproach(st,b)
  const layers=sloterdijk?[]:st.groups.filter(q=>q===st||q.annex||q.deck===3)
  for(const layer of layers)b.at(0,0,layer.annex,layer.deck===3?Math.atan2(layer.axis.z,layer.axis.x)-Math.atan2(st.axis.z,st.axis.x):0,()=>{
    const wide=layer.lanes.length===4
    if(!plan)b.box(0,y-.087,0,layers.length>1?114:91,.36,wide?layers.length>1?39.46:38:20.42,0xb5af9e)
    if(layer.deck)raisedDeck(layer,b)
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
      const ribbon=!trainShed&&linearRoof(layer)
      const canopy=muidRoof?.length??(plan?Math.min(plan.canopy,(boardLocation(st).x-1.16)*2):dts?88.99:wide?54:29)
      const span=muidRoof?.width??(plan?Math.min(w-.256,plan.compact&&sidePlatform(layer,z)?2.411:4.137):dts?6.047:4.171)
      const centre=dts?-4.004:0,high=muidRoof?.height??(dts?5.164:plan?.compact&&span<3?3.832:4.012)
      if(muid||layer.deck)b.box(0,top-.653,z,len,1.306,w,0xb7b0a2)
      else if(profile)platformBlock(b,profile,0,y+h*.5,z,len,h,w,0xb4b4ae)
      else{
        b.box(0,y+h*.5,z,len,h,w,0x948c80,0,false)
        b.slab(0,top+.013,z,len,w,0xd5cdb8)
      }
      for(const k of [-1,1]){
        if(k*z>0&&kielBack(layer,z)||sharedBack(layer,z,k))continue
        if(profile?.ends)copingBand(b,profile,top+.025,z+k*(w*.5-.39),k,len,.029,.19,0xfff8dc)
        else b.slab(0,top+.041,z+k*(w*.5-.39),len,.19,0xfff8dc)
        if(!ribbon&&!nbg&&!trainShed&&layer.deck!==3&&!st.munichWest&&!smallRoof&&!capital)b.box(centre+k*canopy*.376,top+high*.5,z,.324,high,.341,0x354c58)
      }
      if(ribbon){longCanopy(layer,b,z);continue}
      if(smallRoof){
        b.box(z>0?17.8:-17.8,top+3.51,z,5.1,.193,2.571,0x20564b)
        b.box(z>0?17.8:-17.8,top+1.73,z,3.627,3.439,.169,0x8ec3c9)
        continue
      }
      if(trainShed||capital||layer.deck===3)continue
      if(nbg){
        nurembergPlatform(b,undefined,undefined,z,top,!!layer.annex)
        continue
      }
      if(st.munichWest)continue
      b.box(centre,top+high,z,canopy,.239,span,dts?0xcbd2cc:0x88a2ac)
      b.box(centre,top+high-.139,z,canopy-.591,.165,1.342,0xecc480,.72)
    }
  })
  if(mountainStop(st))return mountainStation(st,b)
  if(munichTerminal(st)){
    munichApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.code==='DBHF'&&st.wing){
    for(const layer of layers){
      const h=layer.y+9.03,z=layer.annex
      for(let j=-6;j<6;j++){
        const a=j*3.228,c=a+3.228,rise=(v:number)=>7.85*(1-v*v/375)
        b.face([-47,h+rise(a),z+a],[47,h+rise(a),z+a],[47,h+rise(c),z+c],[-47,h+rise(c),z+c],0x7da5b1)
        b.box(0,h+rise(a),z+a,94.1,.144,.252,0x425f70)
      }
      for(const k of [-1,1])b.box(0,h-4.54,z+k*19.347,94,9.126,.23,0x507889,.35)
    }
    b.box(0,y+6.78,-24.678,52.62,13.657,9.96,0x476878,.22)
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
  if(st.code==='DADF'){
    dammtor(st,b)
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
  if(westHall(st)||st.code==='DHHB'){
    if(st.code==='DHHB')hamburgDeck(st,b)
    else westBuilding(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(plan&&st.country==='DE'||dts||nbg){
    if(nbg)nurembergBase(st,b,true)
    else if(plan){if(!cityStation(st,b))germanHall(st,b,plan)}
    else stuttgartApproach(st,b)
    return germanApproach(st,b,p,lanes)
  }
  if(st.lower?.deck===3){
    ringEntrance(st,b)
    return germanApproach(st,b,p,lanes)
  }
  const reg=st.country==='DE'?regionAt(st.x,st.z):undefined
  const stationZ=(wide?-25:reg?-14.6:-13.4)+st.rearAnnex,stationH=st.urban?10.55:6.8
  const shell=reg?0xd0ad7f:0xa35239
  if(st.centreIsland)return houtenSquare(st,b)
  if(cityStation(st,b)){
    // Retain the roof profile across the change in detail.
  }else if(st.code==='GVC')hagueApproach(st,b)
  else if(st.code==='BFL')liege(st,b)
  else if(plan){if(st.code!=='DTCP'||!st.deck)lowlandStop(st,b,plan,p)}
  else if(st.code==='DT')delft(b)
  else if(st.code==='BFLV')leuven(b,y,undefined,undefined,st.forecourt)
  else if(!sloterdijk&&!muid&&!st.munichWest&&!chalet(st,b)&&!capitalSilhouette(st,b)&&!st.tunnel){
    b.box(0,y+stationH*.5,stationZ,st.urban?41:24,stationH,wide?10:7,shell,0,false)
    b.at(0,y+stationH,stationZ,Math.PI/2,()=>roof(b,0,0,0,wide?11:8,st.urban?42:25,reg?4.2:2.93,reg?0x894633:0x344952,shell))
    for(let j=-3;j<=3;j++)b.box(j*3,y+3.8,stationZ,1.75,2.614,wide?10.08:7.08,0x47667c,.53)
  }
  if(borderInterchange(st))return
  if(st.code==='DTCP'&&st.deck)return campusSquare(b,w,y,front,rear)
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
  germanSight(st,b,p)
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

