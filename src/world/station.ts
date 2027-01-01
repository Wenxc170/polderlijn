import * as T from 'three'
import { Batch, glassMat, labelTexture, placard, type Pt } from './kit.ts'
import {cityStation} from './cityStations.ts'
import {fullCover,urbanRoof,urbanProfile} from './stationProfiles.ts'
import { bicycle, person, Props } from './props.ts'
import { centralHall, localHall } from './architecture.ts'
import {raisedDeck,deckCanopy} from './raised.ts'
import { hubs } from './centraal.ts'
import { specialHall } from './provinces.ts'
import { northHall } from './heritage.ts'
import {monumental,southernHall} from './southHalls.ts'
import {gatewayHall} from './gateways.ts'
import {brussels} from './brussels.ts'
import {capitalRoof} from './capitalStations.ts'
import {transfer} from './foyer.ts'
import {hasFoyer} from '../core/concourse.ts'
import {porcelain} from './delft.ts'
import {concourseStyle} from './subsurface.ts'
import {germanSheds,railwayHall,berlinTief} from './germanHalls.ts'
import {berlinPlatform} from './berlin.ts'
import {bufferFace,stuttgartCanopy} from './stuttgart.ts'
import {sharedBack,munichTerminal} from './terminalBanks.ts'
import {munich} from './munich.ts'
import {kiel,kielBack} from './kiel.ts'
import {antwerpPlatform,antwerpDeck} from './antwerpen.ts'
import {amsterdam,amsterdamOpening,amsterdamPlatform} from './amsterdam.ts'
import {bijlmer} from './bijlmer.ts'
import {muiderpoort,muiderpoortPlatform} from './muiderpoort.ts'
import {sloterdijk} from './sloterdijk.ts'
import {stammstrecke,stammstreckePlatform} from './stammstrecke.ts'
import {dresden} from './dresden.ts'
import {nuremberg,nurembergBase,nurembergPlatform} from './nuernbergPlatforms.ts'
import {prints} from './stationGraphics.ts'
import {guide} from './platformFurniture.ts'
import {duivendrecht} from './duivendrecht.ts'
import {PlatformBoards} from './platforms.ts'
import {islands,sidePlatform,hallPosition,hallHeight,kioskHeight,namePanels,platformLength,platformWidth,platformSection,longBufferFace,wellAt} from '../core/fixtures.ts'
import {mountainStop,mountainStation} from './alpineRail.ts'
import {bankEdges,edgeRun,ordinaryStation,copingInset} from '../core/stationDesign.ts'
import {lowlandStop} from './lowlandStops.ts'
import {entranceX,localIsland,localSteps,localShelter,platformBlock,copingBand,stairPortal} from './localStations.ts'
import {hubWalk,linearRoof,longCanopy,subwayStairs,wavy} from './hubHalls.ts'
import {carLength} from '../core/sim.ts'
import { Station, type Network } from '../core/network.ts'
import { fouls } from '../core/gauge.ts'
import { TAU,Rng } from '../core/math.ts'
import { stationPanel } from './signs.ts'

const ink=0x174889,steel=0x53676b,teal=0x22585c,cream=0xf9f4db
function column(b:Batch,x:number,y:number,z:number,h:number,f:number) {
  b.box(x,y+h*.5,z,.215,h,.247,f)
  b.box(x,y+.34,z,.375,.68,.387,0x807974)
  b.box(x,y+h-.127,z,.49,.268,.578,0x8b9384)
}
function vault(b:Batch,glass:Batch,y:number,start:number,end:number,z:number,r:number,newer:boolean){
  const iron=newer?0x9daeb1:0x284d51
  const n=16,base=y+7.89,lift=r*.56
  const curve=(a:number,x:number,d=0):Pt=>[x,base+Math.sin(a)*(lift+d),z+Math.cos(a)*(r+d)]
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,t=a+Math.PI/n
    const target=i===0||i===n-1||i===7||i===8?b:glass
    target.face(curve(a,start),curve(a,end),curve(t,end),curve(t,start),target===b?iron:0x9fd2dc)
    b.beam(curve(a,start),curve(a,end),i===0?.346:.108,iron,.146)
  }
  const bays=Math.round((end-start)/6.6)
  for(let j=0;j<=bays;j++){
    const x=start+j*(end-start)/bays,solid=j===0||j===bays||j%3===0
    for(const k of [-1,1]){
      column(b,x,y+1.02,z+k*r,6.956,iron)
      b.beam([x,base-2.33,z+k*r],[x,base-.09,z+k*(r-1.776)],.174,iron)
    }
    if(solid)b.box(x,base-.13,z,.193,.171,r*2,iron)
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n,t=(i+1)*Math.PI/n
      b.beam(curve(a,x),curve(t,x),solid?.22:.127,iron)
      if(solid){
        b.beam(curve(a,x,-.662),curve(t,x,-.662),.13,iron)
        b.beam(curve(a,x),curve(t,x,-.662),.095,iron)
        if((j===bays||j===0)&&i%2===0){
          const p=curve(a,x,-.662)
          b.beam(p,[x,base,p[2]],.094,iron)
        }
      }
    }
  }
  for(const k of [-1,1]){
    b.box((start+end)/2,base-.382,z+k*r,end-start,.415,.351,iron)
    b.box((start+end)/2,base-.663,z+k*(r-.69),end-start,.105,.132,0xffe4a7,-.593)
  }
}
function shelter(b:Batch,glass:Batch,p:Props,y:number,z:number,wide:boolean,modern=false){
  const len=wide?54:26
  const top=y+5.17
  for(let j=-len/2+2;j<len/2;j+=7.1){
    column(b,j,y+1,z,4.161,modern?0xa5b1af:teal)
    for(const k of [-1,1])b.beam([j,top-1.138,z],[j,top+.166,z+k*1.779],.119,steel)
  }
  for(const k of [-1,1]){
    glass.face([-len/2,top,z],[len/2,top,z],[len/2,top+.338,z+k*2.226],[-len/2,top+.338,z+k*2.226],0x99c8d1)
    b.box(0,top+.318,z+k*2.27,len,.241,.18,modern?0xd9dcd3:steel)
    b.box(0,top+.131,z+k*1.037,len,.209,1.05,0xa2bbbc)
    for(let j=-len*.48;j<len*.5;j+=8.55){
      b.box(j,top-.017,z+k*1.087,4.173,.089,.13,0xffffcc,-.72)
      if(k===1)p.bulb(j,top-.069,z+k*1.087,4.22)
    }
  }
}
function bikeParking(b:Batch,p:Props,x:number,y:number,z:number,angle:number,n:number,roof:boolean){
  const len=.765*n
  b.at(x,y,z,angle,()=>{
    for(let j=0;j<2;j++){
      b.box(0,.417,(j-.5)*1.54,len,.126,.098,0x899496)
      for(let k=0;k<n;k++){
        const d=.764*(k-n*.5)+.336
        if(p.rng.next()>.125){
          const i=p.rng.int(0,4)
          p.place('park'+i,()=>bicycle(i,false),...b.transform(d,p.rng.range(.045,.237),(j-.5)*2.03),angle+Math.PI*.46)
        }
      }
    }
    if(roof){
      for(const i of [-1,1])for(const j of [-1,1])b.box(len*.472*i,1.329,j*1.788,.096,2.695,.104,steel)
      b.box(0,2.774,0,len+.689,.16,4.469,0x93aeb3)
      for(let j=0;j<4;j++)b.box(0,2.878,-1.652+1.12*j,len+.736,.087,.083,0xd9e0dc)
    }
    b.box(len*.526,1.215,1.56,.096,2.43,.107,steel)
    b.box(len*.526,2.359,1.56,.822,.767,.13,ink)
    for(const i of [-1,1])b.ring(len*.526+i*.186,2.316,1.633,.127,.034,0xffffff,9)
    b.beam([len*.526-.168,2.316,1.633],[len*.526+.171,2.467,1.633],.044,0xffffff)
  })
}
// A short street island with a windbreak and a pair of curb connections.
// A shared right of way still needs the full railway clearances.
function tramShelter(b:Batch,glass:Batch,st:Station,z:number,y:number,outer:boolean){
  const side=Math.sign(z),trim=st.state==='SN'?0x286994:0xb63430,rail=0x46585d
  const back=z+side*.375
  if(!st.tunnel){
    for(let i=-2;i<=2;i++){
      b.box(i*2.162,y+1.51,back,.088,3.04,.1,rail)
      if(i<2){
        const x=i*2.162+1.081
        glass.box(x,y+1.44,back,2.06,2.558,.034,0x92b8be)
        for(const h of [1.025,1.189])b.box(x,y+h,back,2.102,.051,.063,h<1.1?0xe8ebdd:trim)
      }
    }
    b.box(0,y+3.038,z,9.437,.189,2.769,rail)
    b.box(0,y+3.147,z,9.487,.087,2.815,trim)
    b.box(0,y+2.902,z-.615*side,7.99,.107,.17,0xfff2ce,-1.12)
    for(const i of [-1,1])b.beam([i*4.324,y+2.179,back],[i*4.324,y+3.01,z-1.113*side],.085,rail)
    if(outer)for(const end of [-1,1]){
      const h=y-st.ground
      for(let j=0;j<11;j++){
        const depth=h*(11-j)/11
        b.box(end*(28.696+j*.351),st.ground+depth*.5,z,.364,depth,2.976,0xb9b7a6)
      }
      for(const n of [-1,1]){
        const v=z+n*1.429
        for(let j=0;j<=2;j++){
          const a=j*.5
          b.cylinder(end*(28.696+a*3.51),y-h*a+.519,v,.046,1.06,rail)
        }
        b.beam([end*28.696,y+1.043,v],[end*32.206,st.ground+1.043,v],.083,rail)
      }
    }
  }
  for(const k of [-1,1]){
    b.box(k*1.647,y+.444,z-side*.133,2.659,.132,.507,0xa96b3b)
    for(const i of [-1,1])b.box(k*1.647+i*.955,y+.223,z-side*.133,.107,.432,.368,rail)
  }
  const machine=st.state==='SN'?0x245e94:0xca3337
  b.box(-3.481,y+.966,z,.764,1.932,.541,machine)
  for(const k of [-1,1]){
    b.box(-3.481,y+1.354,z+.282*k,.561,.45,.038,0x142d38)
    b.box(-3.481,y+1.354,z+.307*k,.46,.362,.019,0xaddbde,-.36)
    b.box(-3.481,y+1,z+.282*k,.51,.078,.052,0xd1d7d4)
    b.box(-3.481,y+.75,z+.282*k,.49,.144,.044,0x2b3539)
  }
}

function platform(b:Batch,glass:Batch,p:Props,st:Station,z:number,id:number,panel:ReturnType<typeof stationPanel>,screen:T.Texture,net:Network){
  const big=st.lanes.length===4
  const length=platformLength(st)
  const w=platformWidth(st,z),plan=ordinaryStation(st),profile=platformSection(st)
  const surface=st.y+1.046
  const modern=['RTD','GVC','UT','AH','SHL','LEDN','EHV'].includes(st.code)
  const de=st.language==='de',lu=st.country==='LU',be=st.country==='BE'
  const {width:signWidth,height:signHeight,texture}=panel
  const west=st.crossingDeck||st.code==='ASS'&&!!st.main.lower,muid=st.raisedConcourse||!!st.deck||st.crossingDeck&&st===st.main
  const bespokeAccess=muid||west||st.munichWest||st.code==='DDH'
  const wall=st.tunnel||st.code==='DBHBF'||st.code==='ASD'||st.code==='BFN'||st.westtak||st.crossingDeck&&st===st.main?1.144:surface-st.ground
  const front=z>10
  const outer=sidePlatform(st,z)
  const nbg=nuremberg(st)
  const underpass=!st.deck&&subwayStairs(st)
  const access=underpass||nbg||!!plan&&!outer&&length>=40
  const dutchHall=st.code==='RTD'||st.code==='UT'
  const lift=dutchHall?9.95:underpass||nbg?Infinity:hubWalk(st)||st.main.lower?.annex&&!st.main.tunnel?interchangeX(st.main):Infinity
  const ber=st.code==='DBHBF',asd=st.code==='ASD',ant=st.code==='BFN'&&!!st.main.lower
  const stairs=ant||ber&&(st.below||outer)
  const westTunnel=st.munichWest&&(st.code==='DML'||st.code==='DMP')
  if(westTunnel)stammstreckePlatform(st,b,surface,z,length,w)
  else if(muid){
    const run=profile?.ends&&st.deck?Math.max(edgeRun(profile,-1,z,1),edgeRun(profile,1,z,1)):0
    muiderpoortPlatform(b,surface,z,run?length-2*run-.09:length,w,st)
    if(run&&profile)for(const s of [-1,1]){
      const x=s*(length-run-.06)*.5
      platformBlock(b,profile,x,surface-.73,z,run+.06,1.42,w,0x817c70)
      platformBlock(b,profile,x,surface-.082,z,run+.06,.165,w,0xbab5a6)
    }
  }
  else if(asd)amsterdamPlatform(b,surface,z,length,w,!!st.annex)
  else if(ant||ber&&outer){
    // Keep the custom openings for the lifts and escalators. Only the
    // two end pieces narrow to clear the swept corner of a long ICE.
    const run=profile?.ends?Math.max(edgeRun(profile,-1,z,1),edgeRun(profile,1,z,1)):0
    const centre=run?length-2*run-.09:length
    if(ant)antwerpPlatform(st,b,z,centre,w)
    else berlinPlatform(st,b,z,centre,w)
    if(profile?.ends)for(const k of [-1,1]){
      const x=k*(length-run-.061)*.5,h=ant?1.395:1.144
      platformBlock(b,profile,x,surface-h*.5-.02,z,run+.061,h,w,ant?0x8a7c6e:0x77736d)
      platformBlock(b,profile,x,surface-.082,z,run+.061,.165,w,ant?0xb99d87:0xadaeac)
    }
  }
  else if(access)localIsland(b,st,z,surface)
  else if(profile){
    platformBlock(b,profile,0,surface-wall*.5-.023,z,length,wall,w,plan?0x82807b:0x77736d)
    platformBlock(b,profile,0,surface-.082,z,length,.165,w,plan?0xb4b4ae:de?0xadaeac:0xb99d87)
  }
  else{
    b.box(0,surface-wall*.5-.02,z,length,wall,w,st.canal?0x877667:0x77736d)
    b.box(0,surface-.082,z,length+.09,.165,w+.094,de?0xadaeac:be?0xb99d87:lu?0xb6a798:0xb6b3a2)
  }
  for(const s of [-1,1]){
    if(outer&&z*s>0){
      // The facing backs of the expanded terminal banks share a paved island.
      if(sharedBack(st,z,s)||kielBack(st,z))continue
      // At a street edge the waiting area ends at a railing. Leave the
      // stairs at either end, and a gap to the station building.
      const fence=z+s*(w*.5-.085)
      if(!plan)copingBand(b,profile,surface+.053,fence,s,length,.132,.207,0xc8c2ad)
      if(st.tunnel)continue
      const end=length/2-1.13,begin=z>0&&big&&!st.streetStop?-28:-end
      const gate=plan?entranceX(plan,z):0
      const segments=munichTerminal(st)?[[-end,16.78],[31.2,end]]:st.code==='DAK'&&st.main.wing?[[-end,-.48]]:nbg||bespokeAccess?[[-end,end]]:plan?[[-end,gate-1.625],[gate+1.625,end]]:z>0?[[begin,end]]:
        dutchHall&&st.annex&&z< -10?[[begin,-33.6],[-27.6,-4.25],[4.25,end]]:[[begin,-4.25],[4.25,end]]
      if(plan&&!st.deck)localSteps(b,st,plan,z,surface)
      for(const [start,stop] of segments){
        if(plan&&!plan.ends)b.box((start+stop)*.5,surface+.053,fence,stop-start,.132,.207,0xc8c2ad)
        const bars=Math.ceil((stop-start)/2.15),metal=modern?0x637985:0x315258
        let open=false
        for(let j=0;j<bars;j++){
          const u=start+(stop-start)*j/bars,v=start+(stop-start)*(j+1)/bars
          const a=fence-s*copingInset(profile,u,z,s),c=fence-s*copingInset(profile,v,z,s)
          const point=st.local((u+v)/2,(a+c)*.5)
          if(fouls(net,point.x,surface,point.z,1.27)){open=false;continue}
          if(!open)b.box(u,surface+.54,a,.062,1.06,.062,metal)
          b.box(v,surface+.54,c,.062,1.06,.062,metal)
          if(plan?.ends)b.beam([u,surface+.053,a],[v,surface+.053,c],.132,0xc8c2ad,.207)
          for(const h of [.36,.665,1.05]){
            if(a===c)b.box((u+v)*.5,surface+h,a,v-u+.043,h>1?.076:.042,.068,metal)
            else b.beam([u,surface+h,a],[v,surface+h,c],h>1?.076:.042,metal,.068)
          }
          open=true
        }
      }
      continue
    }
    copingBand(b,profile,surface+.018,z+s*(w*.5-.17),s,length,.059,.316,0xeae5cb)
    copingBand(b,profile,surface+.027,z+s*(w*.5-.512),s,length,.044,de?.298:be?.183:.11,de||be?0xfaf8ec:0xffda6c)
    copingBand(b,profile,surface+.024,z+s*(w*.5-(de?.734:.663)),s,length,.031,.036,0x796f63)
    if(de)for(const d of [.429,.512,.598])copingBand(b,profile,surface+.05,z+s*(w*.5-d),s,length,.024,.023,0xd0cfc0)
    for(let i=0;i<length*.5;i++){
      const x=i*2-length*.5+1
      b.slab(x,surface+.051,z+s*(w*.5-.17-copingInset(profile,x,z,s)),.087,.307,0x646361)
    }
  }
  for(let x=1;x<length-1;x+=3.21){
    if(access&&Math.abs(x-length/2)<2.74)continue
    if(asd&&amsterdamOpening(x-length/2,.02))continue
    if((muid||westTunnel)&&Math.abs(x-length/2)<4.91)continue
    if(ant&&(Math.abs(x-length/2)<7.9||outer&&Math.abs(x-length/2-z)<1.15))continue
    if(ber&&outer&&(Math.abs(x-length/2)<4.75||Math.abs(x-length/2-(st.below?-z:z))<1.1))continue
    const u=x-length/2,a=copingInset(profile,u,z,-1),c=copingInset(profile,u,z,1)
    b.slab(u,surface+.014,z+(a-c)*.5,.034,w-.744-a-c,0x8b9084)
  }
  const {points,y:h}=namePanels(st,z)
  for(const x of points){
    if((stairs||asd||nbg||bespokeAccess||underpass)&&!x||st.code==='RTD'&&x>9&&x<25)continue
    const post=lu?0xd19021:be&&st.name==='Namur'?0xba332c:de?0x788189:0x576571
    const outer=be||lu,offset=signWidth/2+(outer?.115:-.298)
    const full=h+(lu?.893:be?signHeight*.49:de?.378:0)
    for(const k of [-1,1]){
      const u=x+k*offset
      b.cylinder(u,surface+full*.5,z,lu?.082:.056,full,post)
      b.cylinder(u,surface+.088,z,.115,.179,steel)
      if(outer){
        b.box(u-k*.102,surface+h,z,.258,.126,.095,post)
        if(be)b.cylinder(u,surface+full+.038,z,.076,.117,0xdac393,.052)
        else b.beam([u,surface+full,z],[u-k*.125,surface+full+.12,z],.153,post)
      }
    }
    if(lu)b.box(x,surface+full+.12,z,offset*2-.173,.15,.15,post)
    b.box(x,surface+h,z,signWidth+.066,signHeight+.056,.128,panel.color)
    if(de)b.box(x,surface+h+signHeight*.5+.04,z,signWidth+.083,.045,.166,0x727b84)
    for(const sign of [-1,1])placard(p.root,texture,x,surface+h,z+.073*sign,signWidth,signHeight,sign===1?0:Math.PI)
  }
  const covered=fullCover(st)
  if(covered){
    // The full span is built once from all station banks.
  }else if(st.code==='SGL'||st.code==='BRN'){
    // Keep the sightline to the timber hall and the balcony. Put the
    // smaller weather shelters by the outer waiting areas.
    const x=z>0?17.8:-17.8
    const roof=surface+3.51
    for(const u of [x-1.78,x+1.78]){
      b.box(u,surface+1.739,z,.139,3.48,.162,teal)
      b.beam([u,roof-.67,z],[u,roof,z+1.163],.086,steel)
      b.beam([u,roof-.67,z],[u,roof,z-1.163],.086,steel)
    }
    b.box(x,roof,z,5.1,.193,2.571,teal)
    b.box(x,roof-.105,z,3.713,.098,.174,0xffebbc,-.65)
    glass.box(x,surface+1.718,z,3.526,3.379,.043,0x8ec3c9)
  }else if(st.streetStop)tramShelter(b,glass,st,z,surface,outer)
  else if(st.code==='DTS'&&!st.below)stuttgartCanopy(b,glass,st.y,z)
  else if(nbg)nurembergPlatform(b,glass,p,z,surface,!!st.annex)
  else if(plan&&!st.centreIsland&&!(st.code==='DTCP'&&st.deck))localShelter(b,glass,p,st,plan,z,w,surface,!st.deck&&access)
  else if(linearRoof(st))longCanopy(st,b,z,glass)
  else if(!wavy(st)&&!capitalRoof(st,b,z,glass)&&!st.deck&&!dutchHall&&!asd&&!front&&!bespokeAccess&&st.code!=='AH'&&st.code!=='ED'&&!monumental(st)&&!germanSheds.has(st.code)&&(!['HLM','GN','AMF','GVC','LEDN'].includes(st.code)||z>0)&&!(z< -10&&st.code==='BFGSP')&&!st.tunnel)shelter(b,glass,p,st.y,z,big,modern)
  if(!covered&&st.deck&&!plan&&!dutchHall&&st.code!=='DDH'&&st.deck!==3&&!wavy(st)&&!linearRoof(st)&&!monumental(st)&&!germanSheds.has(st.code)&&!['LEDN','HLM','BFGSP','EHST','EHV','BFR','BFBMZ','BFBN'].includes(st.code))deckCanopy(st,b,z,surface)
  if(underpass)stairPortal(b,p,z,surface,3.227,true)
  const longRoof=st.code==='BFBN'||st.code==='BFBMZ'||st.code==='LUX'
  const poleAt=plan||st.code==='DTS'||west?[]:longRoof?[-36.45,38.966]:bespokeAccess||nbg&&st.annex||st.code==='DFF'?[-35,35]:st.streetStop?[-27.1,27.1]:big?[-35,-16,16,35]:[-29,29]
  if(!st.tunnel){
    for(const x of poleAt){
      if(st.code==='BRN'&&x===(z>0?16:-16))continue
      if(Math.abs(x-lift)<1.862||asd&&amsterdamOpening(x,.13))continue
      if((ber||ant)&&outer&&Math.abs(x-z)<1.1)continue
      b.box(x,surface+2.279,z,.109,4.568,.14,steel)
      b.box(x,surface+4.58,z,1.544,.224,.356,steel)
      b.box(x,surface+4.434,z,1.446,.141,.265,0xfff3cb,-.98)
      p.bulb(x,surface+4.397,z)
    }
  }
  for(const x of plan||st.streetStop?[]:big?[-31,-13.8,12.7,30.5]:[-24,0,24]){
    if(hasFoyer(st)&&Math.abs(x)<17)continue
    if(asd&&amsterdamOpening(x,1.36)||(west||st.deck)&&!x||st.code==='RTD'&&x===12.7||st.deck===3&&x>20)continue
    if(ant&&outer&&Math.abs(x-z)<4)continue
    if(ber&&outer&&Math.abs(x-(st.below?-z:z))<4)continue
    b.box(x,surface+.42,z,2.701,.157,.69,0x92532b)
    for(const k of [-1,1])b.box(x+.992*k,surface+.28,z,.159,.576,.336,steel)
    b.box(x,surface+.839,z-.273,2.7,.436,.117,0x9a6236)
    b.box(x+2.367,surface+.55,z,.43,1.086,.451,0x3f5257)
    b.box(x+2.367,surface+1.09,z,.449,.12,.463,0xa4b2af)
  }
  // Timetable repeaters face the windows of passing trains.
  const arm=hallPosition(st)
  for(const x of arm?[-arm,arm]:[0]){
    if(lu){
      const center=st.y+kioskHeight
      // Two-sided AURIS cabinet with a foot, top lip and recessed front.
      b.box(x,center,z,1.512,3.162,.328,0x122755)
      b.box(x,surface+.08,z,1.554,.163,.379,0x38465a)
      b.box(x,center+1.61,z,1.585,.073,.441,steel)
      for(const side of [-1,1]){
        placard(p.root,screen,x,center,z+.169*side,1.464,3.106,side===1?0:Math.PI)
        for(const edge of [-1,1])b.box(x+.744*edge,center,z+side*.173,.036,3.161,.023,0x344a86)
        b.box(x,surface+.207,z+.18*side,1.553,.025,.044,steel)
      }
      continue
    }
    const w=de||be?3.547:2.667,h=w*.375,center=st.y+hallHeight
    const edge=de?0x122447:be?0x282d33:ink
    b.box(x,center,z,w+.167,h+.163,.27,edge)
    b.box(x,center+h*.5+.107,z,w+.229,.074,.373,steel)
    for(const side of [-1,1]){
      placard(p.root,screen,x,center,z+.141*side,w,h,side===1?0:Math.PI)
      if(stairs){
        // Leave the landing clear at both ends of the moving stairs.
        const top=ant?st.y+(st.below?8.74:8.42):st.below?st.ground-3.61:st.y+8.82
        b.box(x+side*1.09,(top+center)/2,z,.053,top-center,.061,steel)
      }else b.box(x+side*(w*.5+.028),surface+1.212,z,.094,2.443,.103,steel)
    }
  }
  const r=new Rng(st.code+st.bankSuffix+'passengers'+id)
  const places:{x:number,k:number}[]=[]
  const n=plan?Math.min(Math.floor(length*.273),Math.max(2,Math.ceil(plan.crowd/17+plan.peak))):st.special?0:st.streetStop?6:big?26:9
  for(let i=0;i<n*4&&places.length<n;i++){
    const x=r.range(-length*.467,length*.467),k=r.pick([-1,1])
    if(big&&Math.abs(z)>10&&x<-28||front&&st.code==='ASD'&&x>13&&x<23&&k<0)continue
    if(hasFoyer(st)&&x> -12.5&&x<15.2)continue
    if(st.deck&&(Math.abs(x-wellAt(st))<5.52||st.code==='RTD'&&x>11&&x<24))continue
    if(Math.abs(x-lift)<1.952||lu&&Math.abs(Math.abs(x)-arm)<1.574)continue
    if(plan){
      if(Math.abs(x)>length*.5-6.47||outer&&Math.abs(x-entranceX(plan,z))<1.767)continue
      if(outer&&k*z>0&&Math.abs(x)<plan.canopy/2+.3)continue
    }
    // Both camera positions on the inner island face along the coping.
    // Keep the first few metres free of waiting passengers.
    if(Math.abs(x)>(st.streetStop?21.34:big?33.48:28.68)&&(!outer||k*z<0))continue
    if(!plan&&profile&&Math.abs(x)>length*.5-6.428)continue
    if(places.some(q=>q.k===k&&Math.abs(q.x-x)<1.39))continue
    places.push({x,k})
    const toward=outer?-Math.sign(z):k
    const waiting=outer&&k*z>0&&i%4===1?k*1.52:toward*Math.PI/2
    p.person(x,surface+.025,z+k*(plan?w*.5-r.range(.591,.842):stairs||asd||bespokeAccess?r.range(1.43,1.57):r.range(1.301,1.49)),waiting+r.range(-.71,.71))
  }
  for(let j=0;j<(plan?plan.crowd<25?0:plan.compact?1:2:st.special?0:big?4:2);j++){
    const k=r.int(0,6),side=plan&&outer?-Math.sign(z):j%2?1:-1
    const start=!plan&&big&&Math.abs(z)>10&&!st.streetStop?-27:lift<0?lift+2.018:-length*.46
    const offset=(j*.227+.084)*length
    p.animate('person'+k,()=>person(k),start,length*.456,z+side*(access?1.367:plan?.693:asd||bespokeAccess?1.398:dutchHall?1.44:stairs?1.36:st.streetStop?1.09:.712),surface+.023,0,side*(.96+side*.086),offset,.026,true)
  }
}
function concourse(b:Batch,glass:Batch,p:Props,st:Station,name:T.Texture){
  const radius=st.tunnelRadius(0)
  const indoor=new Batch(),y=st.y
  const isAirport=st.code==='SHL'
  const {wall,accent:stripe,poster,munich}=concourseStyle(b,st,radius)
  const exit=(msg:string)=>labelTexture(768,117,g=>{
    g.fillStyle=isAirport?'#ffc914':'#153d74'
    g.fillRect(0,0,768,117)
    g.fillStyle=isAirport?'#191f2c':'#fafaf7'
    g.font='bold 69px Arial'
    g.textAlign='center'
    g.fillText(msg,384,84,715)
  })
  const sign=exit(st.code==='DKFKB'?'↑  Terminal 1  ·  Terminal 2':isAirport?'↑   Schiphol Plaza':st.code==='DT'?'↑  Centrum  ·  TU Delft':st.code==='BFBNL'?'↑   Airport • Terminal':st.country==='BE'?'↑   Sortie • Uitgang':st.language==='de'?'↑   Ausgang   ·   S   U':'↑   Uitgang • Centrum')
  b.box(0,y-.819,0,113,.521,2*radius+1.964,0x45484a)
  const open=hasFoyer(st)
  if(open)transfer(st,b,indoor,glass,p,radius)
  else if(st.code==='DKFKB'){
    for(const s of [-1,1])indoor.box(54.303*s,y+8.071,0,19.419,.925,2*radius+2,0x464e51)
  }else indoor.box(0,y+8.071,0,128,.925,2*radius+2,0x464e51)
  for(let j=-7;j<7;j++){
    const x=(j+.5)*7.5
    if(open&&Math.abs(x)<14)continue
    if(st.code==='DFFGG'){
      // Express the in-situ concrete vault between the access openings.
      for(let i=-10;i<10;i++){
        const h=(j:number)=>y+7.914-2.097*(j/10)**4
        const z=(j:number)=>j*(radius-.642)/10
        indoor.beam([x,h(i),z(i)],[x,h(i+1),z(i+1)],.594,0xd4d8d1,.375)
      }
    }else indoor.box(x,y+7.328,0,.829,.577,2*radius,0x7a8282)
    for(const k of [-1,1]){
      if(Math.abs(x)<42&&radius>12&&(!st.tram||Math.abs(Math.abs(x)-15)>6)){
        if(st.code==='DT')porcelain(b,x,y+1.036,k*7.554,6.297,.257,true)
        else{
          b.box(x,y+4.161,k*7.554,.494,6.354,.496,0x858e96)
          b.box(x,y+5.28,k*7.554,.523,.565,.541,stripe,-.07)
          b.box(x,y+7.395,k*7.554,1.318,.88,1.134,metalCap)
        }
      }
      const z=radius>12?16:6.3
      for(const d of radius>12?[z,6.37]:[z]){
        indoor.box(x,y+7.047,k*d,6.322,.17,.822,0x879398)
        indoor.box(x,y+6.911,k*d,6.156,.141,.46,0xfff7d5,-2.2)
      }
    }
  }
  const covered=indoor.mesh()
  p.indoor.push(covered)
  p.root.add(covered)
  for(const s of [-1,1]){
    const z=radius*s,side=s<0?0:Math.PI
    const direction=munich?exit('←   S   '+(s>0?'Ostbahnhof':st.code==='DMH'?'Pasing':'Hauptbahnhof')):undefined
    b.box(0,y+3.84,z,111,9.31,1.34,0x8c969b)
    for(let i=-6;i<=6;i++){
      const x=i*8.248
      b.box(x,y+3.966,z-s*.689,8.19,5.672,.072,wall[Math.abs(i)%2])
      for(let j=0;j<6;j++)b.box(x,y+1.7+.864*j,z-s*.746,8.19,.018,.032,0x677983)
      b.box(x,y+3.621,z-s*.765,8.298,.261,.067,stripe,-.157)
      b.box(x,y+6.634,z-s*1.033,7.213,.137,.426,0xfbf6cd,-1.753)
      if(i%3===0){
        b.box(x,y+3.65,z-s*.86,6.57,1.175,.175,ink)
        placard(p.root,name,x,y+3.65,z-s*.963,6.472,1.104,side)
      }else if(i%2===0){
        b.box(x,y+3.511,z-s*.881,5.42,1.011,.207,steel)
        placard(p.root,Math.abs(i)===2&&direction?direction:sign,x,y+3.511,z-s*1.0,5.332,.923,side)
      }else{
        b.box(x,y+3.173,z-s*.826,2.707,3.966,.166,0x4a5a67)
        if(poster)placard(p.root,poster,x,y+3.173,z-s*.93,2.549,3.761,side)
        else for(let j=0;j<4;j++)b.box(x,y+1.641+.943*j,z-s*.953,2.583,.881,.12,[0x36739e,0x3ea7a6,0xf6b343,0xc75638][j],-.439)
      }
    }
    if(radius>12&&!open){
      // Railings end inside the headhouse or in the underground mezzanine.
      const a=s>0?-39.4:41.4
      const z0=s*16.97,landing=st.below?y+8.47:st.ground+.02,rise=landing-y-1.14
      for(let j=0;j<23;j++)b.box(a+s*.517*j,y+1.14+j*rise/22,z0,.547,.348,1.854,0xadaea9)
      for(const k of [-1,1]){
        b.beam([a,y+1.094,z0+k*.959],[a+s*11.664,landing,z0+k*.959],.62,steel,.139)
        b.beam([a,y+2.144,z0+k*.959],[a+s*11.664,landing+1.06,z0+k*.959],.114,stripe)
        for(let j=0;j<6;j++)b.box(a+s*j*2.264,y+1.57+j*rise/5,z0+k*.959,.134,1.196,.106,steel)
      }
      b.box(a+s*13.47,landing+.006,s*17.93,3.721,.42,4.74,metalCap)
    }
  }
}
const metalCap=0xb1b5af
export function bufferStops(b:Batch,st:Station){
  if(st.openEnd)return
  const edges=bankEdges(st)
  if(!edges.length)return
  const port=edges[0].port(st)
  if(edges.some(e=>e.port(st)!==port))return
  const out=-port
  const wide=st.lanes.length>2
  const y=st.y
  const h=Math.max(1.12,st.y-st.ground+.22)
  const dts=st.code==='DTS'&&!st.below
  const plan=ordinaryStation(st)
  const extended=!plan&&(platformLength(st)>=97||st.code==='DAK'&&!!st.main.wing||munichTerminal(st))&&!dts
  // The inclined shoe reaches 2.20 m in front of the buffer beam.
  const face=dts?bufferFace:plan?Math.max(plan.length/2+2.44,plan.cars*carLength/2+2.44):extended?longBufferFace:47.28
  const extra=face-47.28,len=49.1+extra
  const gallery=st.deck||st.code==='BFN'&&st.main.lower
  if(!gallery){
    b.box(out*len*.5,y-.31-h*.5,0,len,h,wide?27.86:9.56,0x978e7b)
    b.box(out*len*.5,y-.44,0,len,.21,wide?27.4:9.26,0x645f5d)
  }
  for(const z of st.lanes){
    for(const sign of [-1,1]){
      const u=z+sign*.758
      b.box(out*len*.5,y-.107,u,len,.154,.146,0x63534a)
      b.box(out*len*.5,y-.019,u,len,.111,.054,0xd8d2bc)
      b.beam([out*(45.171+extra),y+.063,u],[out*(47.348+extra),y+1.327,u],.222,0x3a464b)
      b.beam([out*(48.672+extra),y+.05,u],[out*(47.346+extra),y+1.327,u],.286,0x54453b)
      b.box(out*(46.984+extra),y+1.245,u,.206,.397,.582,0xf6edcf)
      b.box(out*(46.855+extra),y+1.252,u,.141,.395,.294,0xc0291f,-.781)
    }
    b.box(out*(47.28+extra),y+1.231,z,.461,.422,2.658,0xca3128)
    b.box(out*(47.371+extra),y+1.989,z,.143,1.568,.138,steel)
    b.box(out*(47.371+extra),y+2.647,z,.239,.326,.398,0xe64934,-2.07)
    for(let j=0;j<Math.floor(len/.786);j++)b.box(out*(.381+j*.786),y-.247,z,.235,.18,2.83,0x908b81)
    if(!st.streetStop&&st.edges.some(e=>e.overhead)){
      b.box(out*(23.102+extra/2),y+5.912,z,46.217+extra,.039,.035,0x424951)
      b.box(out*(23.102+extra/2),y+6.351,z,46.217+extra,.033,.034,0x394b59)
    }
  }
  if(dts||plan||extended){
    const from=platformLength(st)/2,width=len-from,level=st.y+1.046
    const depth=gallery?1.395:st.tunnel?1.144:level-st.ground
    for(const z of new Set(islands(st))){
      const w=platformWidth(st,z)
      b.box(out*(from+width/2),level-depth*.5-.007,z,width+.043,depth,w,0xb7b5a9)
      for(const k of [-1,1])if(!sharedBack(st,z,k)&&!(z*k>0&&kielBack(st,z)))b.box(out*(from+width/2),level+.023,z+k*(w/2-.512),width,.044,.297,0xfaf8ec)
    }
    if(plan||extended&&!gallery&&!['DFF','DMH','DLL','DAK'].includes(st.code)){
      const extent=plan?plan.halfWidth:wide?18.614:9.307
      b.box(out*(len+1.522),level-depth*.5-.005,0,3.056,depth,2*extent,0xc6bda9)
      b.box(out*(len+2.94),level+.539,0,.158,1.114,2*extent,steel)
    }
    return
  }
  if(gallery)return
  const level=st.tunnel?y-.15:st.ground
  b.box(out*51.19,(level+y+.93)/2-.07,0,4.34,y-level+1.07,wide?37.232:18.616,0x988d7e)
  b.box(out*51.19,y+.985,0,4.354,.174,wide?37.298:18.671,0xd5cdbb)
  if(!wide)for(const s of [-1,1])b.box(out*43.78,y+.457,s*6.72,11.194,1.174,4.232,0xb6b3a2)
  else for(const z of [-16.066,-7.019,7.019,16.066])b.box(out*46.74,y+.461,z,4.661,1.17,4.684,0xb6b3a2)
  for(let j=0;j<6;j++){
    const z=-4.1+j*1.67
    b.box(out*51.586,y+1.491,z,.639,.854,.254,0x49729a)
    b.box(out*51.586,y+1.969,z,.693,.244,.272,ink)
    b.box(out*51.586,y+2.103,z,.181,.044,.176,j<4?0x69fda6:0xff4c30,-.79)
  }
}
// A glazed footbridge ties parallel banks. Position the lifts on the
// shortest participating platform, including two-track outer bays.
function interchangeX(st:Station){
  return Math.max(-41.18,2.88-Math.min(...st.groups.filter(g=>g===st||g.annex).map(platformLength))*.5)
}
function interchange(st:Station,b:Batch,gl:Batch,p:Props){
  const supports=st.groups.filter(g=>g===st||g.annex).flatMap(q=>[...new Set(islands(q))].map(z=>z+q.annex))
  const lo=Math.min(...supports)-2.257,hi=Math.max(...supports)+2.257
  const h=st.y+8.186,x=interchangeX(st),mid=(lo+hi)*.5,span=hi-lo
  const frame=st.country==='NL'?0xd9d6c7:0x798c97
  b.box(x,h,mid,4.411,.558,span,0x75858b)
  for(const k of [-1,1])b.box(x+k*1.788,h+3.683,mid,2.044,.314,span+.91,frame)
  gl.slab(x,h+3.779,mid,1.551,span+.91,0x84b4bf)
  const step=Math.ceil(span/7.51)
  for(const k of [-1,1]){
    const u=x+k*2.067
    gl.box(u,h+1.939,mid,.095,3.277,span,0x85b6c2)
    gl.box(x,h+1.932,mid+k*span*.5,4.169,3.277,.116,0x85b6c2)
    for(let j=-step;j<=step;j++){
      const v=mid+span*j/(2*step)
      b.box(u,h+1.85,v,.157,3.63,.158,frame)
      if(k>0)b.box(x,h+3.789,v,1.62,.118,.128,frame)
      if(j%2===0)b.box(x,h+3.36,v,3.96,.117,.201,0xfff5d8,-.84)
    }
    for(const y of [.43,1.356,3.276])b.box(u,h+y,mid,.127,.108,span,frame)
    b.box(x+2.719*k,h+3.622,mid,.197,.119,span+.916,st.country==='NL'?0xe2b52a:0x224767)
  }
  for(let j=-step;j<=step;j++){
    const v=mid+j*span/(2*step+1)
    p.person(x+1.288*Math.sin(29.492*j),h+.29,v,j%2?0:Math.PI)
  }
  for(const z of supports){
    b.box(x,st.y+4.52,z,2.742,7.027,1.925,frame)
    b.box(x+1.391,st.y+4.366,z,.107,6.72,1.651,0x456470)
    b.box(x+1.442,st.y+2.282,z,.087,2.442,1.467,0xadc4c3)
    b.box(x+1.509,st.y+2.282,z,.039,2.442,.028,steel)
    b.box(x+1.495,st.y+3.771,z,.06,.268,.735,0xfbd562,-.51)
  }
}
export function buildStation(st:Station,b:Batch,glass:Batch,p:Props,net:Network){
  if(st.passOnly)return stammstrecke(st,b,glass,p)
  const big=st.lanes.length===4
  const plan=ordinaryStation(st)
  const wide=st.rank>=2
  const metro=st.code==='ASD'
  const panel=stationPanel(st)
  bufferStops(b,st)
  const places=islands(st)
  const screens=new PlatformBoards(st,places,b,p)
  p.departures=screens.hall
  places.forEach((z,id)=>{
    if(places.indexOf(z)===id)platform(b,glass,p,st,z,id,panel,screens.hall,net)
  })
  if(st.deck)raisedDeck(st,b,glass,p)
  if(st.deck===3||st.centreIsland||st.code==='DTCP'&&st.deck)return
  if(st.code==='ASB'&&st.raisedConcourse)return bijlmer(st,b,glass,p)
  if(st.munichWest)return stammstrecke(st,b,glass,p)
  if(st.crossingDeck)return duivendrecht(st,b,glass,p)
  if(st.code==='DDH')return dresden(st,b,glass,p,screens.hall)
  if(st.code==='BFN'&&st.main.lower){
    antwerpDeck(st,b,glass,p)
    if(st.below)return
  }
  if(st.below){
    if(st.code==='DBHBF')berlinTief(st,b,glass,p)
    else concourse(b,glass,p,st,panel.texture)
    return
  }
  if(!st.deck&&!st.lower?.deck&&st===st.main&&urbanRoof(st)!=='bridge'&&st.code!=='ZL'&&st.code!=='DFW'&&(hubWalk(st)||st.lower?.annex&&!st.tunnel&&!subwayStairs(st)&&!['UT','RTD','DNN'].includes(st.code)))interchange(st,b,glass,p)
  const modern=['RTD','GVC','UT','SHL','AH','LEDN','EHV','ALM','LLS','ASDZ','ZL'].includes(st.code)
  const y=st.ground+.01
  const muid=st.raisedConcourse
  if(st.code==='ASS'&&st.main.lower)return sloterdijk(st,b,glass,p)
  if(muid)muiderpoort(st,b,glass,p)
  else if(st.annex){
    if(!metro)b.box(0,st.ground+.033,0,114,.245,big?39.46:22.71,0xb5ac96)
  }else if(metro){
    centralHall(b,p,y,st.name,st.rearAnnex)
    if(!st.wing){
      vault(b,glass,st.y,-53,38,-6.641,11.913,false)
      vault(b,glass,st.y,-46.5,38,12.029,6.583,false)
    }
    amsterdam(st,b,glass,p,screens.hall)
  }else if(st.tunnel){
    concourse(b,glass,p,st,panel.texture)
    brussels(st,b,glass,p)
  }else if(st.streetStop){
    for(const s of [-1,1]){
      const z=s*(big?20.375:10.82)
      b.box(0,y+.093,z,68,.206,3.94,0xbfb8a7)
      for(const x of [-21,21])for(const i of [-1,1])b.box(x+i*1.45,y+.438,z,.68,.53,1.342,steel)
    }
  }else if(munichTerminal(st)){
    munich(st,b,glass,p,screens.hall)
  }else if(st.code==='DAK'&&st.wing){
    kiel(st,b,glass,p,screens.hall)
  }else if(mountainStop(st)){
    mountainStation(st,b,p)
  }else if(cityStation(st,b,glass,p)){
    // Facade and complete roof are shared by every non-tunnel bank.
  }else if(hubs[st.code]){
    hubs[st.code](st,b,glass,p)
  }else if(plan&&st.country!=='DE'){
    lowlandStop(st,b,plan,p,panel.texture)
  }else{
    if(!st.special&&st.code!=='DBYOR'&&!gatewayHall(st,b,glass,p)&&!railwayHall(st,b,glass,p,screens.hall)&&!specialHall(st,b,glass,p)&&!northHall(st,b,p)&&!brussels(st,b,glass,p)&&!southernHall(st,b,glass,p))localHall(b,y,big,modern)
    if(['HLM','GN','AMF'].includes(st.code))vault(b,glass,st.y,-37,34,-6.048,11.204,modern)
  }
  if(nuremberg(st)){
    if(!st.annex)nurembergBase(st,b)
    prints(p).install(p)
  }
  if(big&&!fullCover(st)&&urbanRoof(st)!=='bridge'&&!st.deck&&!st.lower?.deck&&!plan&&!st.streetStop&&!st.tunnel&&!st.annex&&!st.forecourt&&!germanSheds.has(st.code)&&!monumental(st)&&!metro&&!muid&&st.code!=='UT'&&st.code!=='GVC'&&st.code!=='AMF'){
    // Public footbridge and the yellow stair treads.
    const h=st.y+8.28
    const x=-30.54
    b.box(x,h,0,3.32,.457,39,0x616e6b)
    for(const m of [-1,1]){
      b.box(x+m*1.604,h+.931,0,.132,1.531,39,0x9cb1b5)
      b.box(x+m*1.657,h+1.668,0,.104,.116,39,modern?0xfbcc31:0x284d51)
    }
    for(const z of [-16.138,16.138]){
      b.box(x,st.y+4.168,z,2.27,8.201,1.936,0x5a6c74)
      for(const k of [-1,1]){
        b.box(x+k*1.14,st.y+4.578,z,.075,6.81,1.81,0x596a6f)
        b.box(x+k*1.186,st.y+2.313,z,.04,2.43,1.58,0x99a9a9)
        b.box(x+k*1.213,st.y+2.313,z,.031,2.43,.038,0x455865)
        b.box(x+k*1.226,st.y+3.786,z,.058,.339,1.61,ink)
        b.box(x+k*1.261,st.y+3.796,z,.037,.107,.824,0xffcd3c,-.711)
        for(let j=0;j<3;j++)b.box(x+k*1.17,st.y+4.58+j,z,.061,.776,1.51,0x304957,.073)
      }
      for(let i=0;i<20;i++)b.box(x-1.7-i*.489,h-i*.364,z,.51,.42,1.946,0xb3b7ae)
      for(const k of [-1,1])b.beam([x-1.32,h+1.34,z+k],[x-11.28,h-5.811,z+k],.116,0xe2a431)
    }
  }
  // Kiel suspends its catenary from the train shed. The street-side
  // cycle parking is by the bus stops on Sophienblatt.
  if(st.code==='DAK'&&st.main.wing)return
  if(!st.tunnel){
    const length=plan?plan.length+3.274:big?115:88
    for(const x of [-length/2,length/2]){
      if(st.code==='DTS'&&x<0||(st.code==='DFF'||munichTerminal(st))&&x>0)continue
      const w=plan?plan.halfWidth+.484:big?18.685:7.983,base=st.y-.482
      if(plan&&(!st.edges.some(e=>e.overhead&&e.port(st)===Math.sign(x))||[-w,w].some(z=>{
        const q=st.local(x,z)
        return fouls(net,q.x,base,q.z,.391,9.433,-1.22)
      })))continue
      for(const j of [-1,1]){
        if(muid&&x>0&&j===(st.annex?1:-1))continue
        const depth=base-st.ground
        b.box(x,st.ground+depth*.5-.141,j*w,.554,depth+.31,.646,0x99a096)
        b.box(x,base+.021,j*w,.642,.215,.696,0xc0c5b5)
        b.box(x,base+4.613,j*w,.18,9.227,.22,0x627574)
        b.beam([x,base+6.875,j*w],[x,base+8.903,j*(w-1.974)],.159,0x627574)
      }
      b.box(x,base+9.127,0,.284,.293,2*w+.481,0x465d61)
      for(const lane of st.lanes)b.box(x,base+7.75,st.railOffset(lane),.074,2.632,.109,0x3a4345)
      if(st.fastPair)for(const k of [-1,1])b.box(x,base+7.75,k*2.46,.074,2.632,.109,0x3a4345)
    }
    if(munichTerminal(st))return
    if(st.code==='DTS'){
      if(!st.annex)bikeParking(b,p,-78.372,st.ground+.137,st.forecourt+11.01,Math.PI*.5,13,true)
      return
    }
    if(plan){
      const station=urbanProfile(st)
      if(station){
        const x=station[4]-station[2]/2-4.337,z=st.lanes.length===4?-27.31:-16.587
        const pos=st.local(x,z)
        if(Math.abs(x)<46&&!fouls(net,pos.x,st.ground,pos.z,4.33,4.16,-.43))bikeParking(b,p,x,st.ground+.216,z,0,8,true)
        prints(p).install(p)
        return
      }
      const {hallX:x,hallZ:z,hallWidth:w,compact,length}=plan
      const count=compact?4:plan.crowd>=120?11:7
      const side=x>0?1:-1,extent=count*.384+.327
      const centre=x+side*(w*.5+extent+2.146)
      const spot=st.local(centre,z)
      if(Math.abs(centre)+extent<length/2-1&&!plan.bridge&&!fouls(net,spot.x,st.ground,spot.z,Math.hypot(extent+.15,2.51),4.16,-.33)){
        b.box(centre,st.ground+.007,z,2*extent+.236,.249,4.986,0xb3ae9d)
        bikeParking(b,p,centre,st.ground+.161,z,0,count,!compact&&plan.crowd>=79)
        if(count>4){
          const edge=centre-side*(extent-.097)
          b.box(edge,st.ground+1.241,z-2.227,.086,2.244,.083,steel)
          guide(b,p,'cycle',edge,st.ground+2.424,z-2.294,.577,.464,true)
        }
      }
      prints(p).install(p)
      return
    }
    if(st.streetStop){bikeParking(b,p,-9,y+.2,big?-20.65:-11.09,0,6,false);return}
    if(st.annex||st.code==='DHHB'||st.code==='UT'||muid)return
    const at=metro?54:st.code==='RTD'?52:st.country==='NL'?45:47
    bikeParking(b,p,big?at:23,y+.203,big?-23.13+st.rearAnnex:-13.32,.03,big?18:9,true)
    if(st.code!=='LBU'&&!st.forecourt&&st.code!=='DBHBF')bikeParking(b,p,st.code==='BFMS'?-23:big?-7:0,y+.202,st.code==='BFL'?28.247:big?21.26:12.11,0,big?18:8,false)
  }
}

