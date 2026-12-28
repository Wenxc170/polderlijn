import * as T from 'three'
import { Batch, glassMat, labelTexture, placard, type Pt } from './kit.ts'
import { bicycle, person, Props } from './props.ts'
import { centralHall, localHall } from './architecture.ts'
import { hubs } from './centraal.ts'
import { specialHall } from './provinces.ts'
import { northHall } from './heritage.ts'
import {monumental,southernHall} from './southHalls.ts'
import {gatewayHall} from './gateways.ts'
import {brussels} from './brussels.ts'
import {PlatformBoards} from './platforms.ts'
import { Station } from '../core/network.ts'
import { TAU,clock,Rng } from '../core/math.ts'

const ink=0x174889,steel=0x53676b,teal=0x22585c,cream=0xf9f4db
function departureDisplay(p:Props,st:Station,perron:PlatformBoards){
  const screen=labelTexture(768,222,()=>{})
  const g=(screen.image as HTMLCanvasElement).getContext('2d')!
  let prev=''
  p.updates.push(sim=>{
    const now=clock(sim.weather.clock), key=now+' '+sim.eventsOpen+' '+sim.issues.length+' '+sim.weather.odd+
      st.lanes.map(v=>{const t=sim.platforms.get(st)?.get(v);return t?t.number+(sim.tracks.at(st).get(t)?.track||''):''}).join('|')
    if(prev===key)return
    prev=key
    g.fillStyle='#102958'
    g.fillRect(0,0,768,222)
    g.fillStyle=st.country==='BE'?'#95d9f3':st.country==='LU'||st.country==='DE'?'#dc2036':st.country==='FR'?'#a21251':'#ffca1a'
    g.fillRect(0,0,768,45)
    g.font='bold 32px Arial'
    g.fillStyle=['LU','DE','FR'].includes(st.country)?'#ffffff':'#102958'
    g.fillText(st.name.startsWith('Bruxelles')?'Départs  ·  Vertrek':st.language==='fr'?'Départs':st.language==='de'?'Abfahrt':'Vertrek',18,34)
    g.fillText(now,646,34)
    const rows=sim.board(st,16)
    perron.draw(st,rows,sim.weather.clock,sim.weather.odd)
    for(const [i,row] of rows.slice(0,3).entries()){
      const y=89+56*i
      const odd=sim.weather.odd&&i===0
      g.fillStyle=i%2?'#16457f':'#102958'
      g.fillRect(0,y-43,768,55)
      g.fillStyle=odd?'#ffd680':'#f6fbff';g.font='bold 39px Arial'
      g.fillText(odd?'03:17':row.time,16,y)
      g.fillText(odd?'Perron 0':row.headsign,143,y,502)
      g.fillRect(660,y-39,92,48)
      g.fillStyle='#132e66'
      g.textAlign='center';g.fillText(odd?'0':row.road||'–',706,y,83);g.textAlign='left'
    }
    if(!rows.length){
      g.font='bold 46px Arial'
      g.fillStyle='#fbfbf4';g.fillText(st.language==='fr'?'Pas de trains':st.language==='de'?'Keine Züge':'Geen treinen',34,147)
    }
    screen.needsUpdate=true
  })
  return screen
}
function namePlate(st:Station){
  return labelTexture(768,136,g=>{
    g.fillStyle=st.country==='LU'?'#fcf8ef':st.country==='BE'?'#13558d':st.country==='DE'?'#172e5b':st.country==='FR'?'#2b4066':'#19458f'
    g.fillRect(0,0,768,136)
    if(st.country==='LU'){g.fillStyle='#c61a38';g.fillRect(0,119,768,17)}
    if(st.country==='BE'){g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(7,7,754,122)}
    g.fillStyle=st.country==='LU'?'#1b2b48':'#fffdf2';g.font='bold 84px Arial'
    g.textAlign='center';g.textBaseline='middle'
    const other=st.country==='DE'||st.country==='FR'
    g.fillText(st.name,other?432:384,st.country==='LU'?65:75,other?623:718)
    if(other){
      g.fillStyle=st.country==='DE'?'#d6283d':'#b21b51';g.fillRect(18,32,103,72)
      g.fillStyle='#ffffff';g.font='bold 48px Arial';g.fillText(st.country==='DE'?'DB':'SNCF',70,70,86)
    }
  })
}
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
function shelter(b:Batch,glass:Batch,y:number,z:number,wide:boolean,modern=false){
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
    for(let j=-len*.48;j<len*.5;j+=8.55)b.box(j,top-.017,z+k*1.087,4.173,.089,.13,0xffffcc,-.72)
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
function platform(b:Batch,glass:Batch,p:Props,st:Station,z:number,id:number,texture:T.Texture,screen:T.Texture){
  const big=st.lanes.length===4
  const length=big?89:st.code==='AMFS'||st.code==='ALMB'?81:77
  const w=big?4.63:4.18
  const surface=st.y+1.046
  const modern=['RTD','GVC','UT','AH','SHL','LEDN','EHV'].includes(st.code)
  const wall=st.tunnel?1.144:surface-st.ground
  const front=z>10
  const outer=!big||Math.abs(z)>10
  b.box(0,surface-wall*.5-.02,z,length,wall,w,st.canal?0x877667:0x77736d)
  b.box(0,surface-.082,z,length+.09,.165,w+.094,0xb6b3a2)
  for(const s of [-1,1]){
    if(outer&&z*s>0){
      // At a street edge the waiting area ends at a railing. Leave the
      // stairs at either end, and a gap to the station building.
      const fence=z+s*(w*.5-.085)
      b.box(0,surface+.053,fence,length,.132,.207,0xc8c2ad)
      if(st.tunnel)continue
      const end=length/2-1.13,begin=z>0&&big?-28:-end
      const segments=z>0?[[begin,end]]:[[begin,-4.25],[4.25,end]]
      for(const [start,stop] of segments){
        const bars=Math.ceil((stop-start)/2.15),metal=modern?0x637985:0x315258
        for(let j=0;j<=bars;j++)b.box(start+(stop-start)*j/bars,surface+.54,fence,.062,1.06,.062,metal)
        for(const h of [.36,.665,1.05])b.box((start+stop)*.5,surface+h,fence,stop-start+.06,h>1?.076:.042,.068,metal)
      }
      continue
    }
    b.box(0,surface+.018,z+s*(w*.5-.17),length,.059,.316,0xeae5cb)
    b.box(0,surface+.027,z+s*(w*.5-.512),length,.044,.11,0xffda6c)
    b.box(0,surface+.024,z+s*(w*.5-.663),length,.031,.036,0x796f63)
    for(let i=0;i<length*.5;i++)b.slab(i*2-length*.5+1,surface+.051,z+s*(w*.5-.17),.087,.307,0x646361)
  }
  for(let x=1;x<length-1;x+=3.21)b.slab(x-length/2,surface+.014,z,.034,w-.744,0x8b9084)
  for(const x of big?front?[-22,39.5]:[-23,4,30]:[-25,24]){
    if(front&&x===4)continue
    const signWidth=Math.max(3.69,Math.min(7.84,st.name.length*.365+.87))
    const h=front?2.151:2.753
    for(const sign of [-1,1])b.box(x+sign*(signWidth/2-.298),surface+h*.498,z,.088,h,.098,0x667073)
    b.box(x,surface+h,z,signWidth+.12,.965,.139,ink)
    for(const sign of [-1,1])placard(p.root,texture,x,surface+h,z+.078*sign,signWidth,.917,sign===1?0:Math.PI)
  }
  if(!front&&st.code!=='AH'&&st.code!=='ED'&&!monumental(st)&&(!['ASD','HLM','GN','AMF','UT','RTD','GVC','LEDN'].includes(st.code)||z>0)&&!(z< -10&&['LUX','BFGSP'].includes(st.code))&&!st.tunnel)shelter(b,glass,st.y,z,big,modern)
  const poleAt=front?[-19,35]:[-35,-18,18,35]
  if(!st.tunnel){
    for(const x of poleAt){
      b.box(x,surface+2.279,z,.109,4.568,.14,steel)
      b.box(x,surface+4.58,z,1.544,.224,.356,steel)
      b.box(x,surface+4.434,z,1.446,.141,.265,0xfff3cb,-.98)
    }
  }
  for(let i=0;i<(big?5:3);i++){
    const x=13*i-(big?26:13)
    b.box(x,surface+.42,z,2.701,.157,.69,0x92532b)
    for(const k of [-1,1])b.box(x+.992*k,surface+.28,z,.159,.576,.336,steel)
    b.box(x,surface+.839,z-.273,2.7,.436,.117,0x9a6236)
    b.box(x+2.367,surface+.55,z,.43,1.086,.451,0x3f5257)
    b.box(x+2.367,surface+1.09,z,.449,.12,.463,0xa4b2af)
  }
  for(const x of [-12,12]){
    if(front)continue
    b.box(x,surface+2.774,z,2.808,.986,.312,ink)
    for(const side of [-1,1])placard(p.root,screen,x,surface+2.774,z+.177*side,2.667,.856,side===1?0:Math.PI)
    b.box(x+1.598,surface+2.778,z,.934,.954,.245,ink)
    b.box(x-1.364,surface+1.74,z,.089,3.47,.118,steel)
    b.ring(x+1.615,surface+2.78,z+.14,.403,.403,0xfaf2de,16,.549)
    b.beam([x+1.62,surface+2.768,z+.18],[x+1.754,surface+3.047,z+.18],.056,ink)
    b.beam([x+1.62,surface+2.768,z+.18],[x+1.466,surface+2.713,z+.18],.056,ink)
  }
  const r=new Rng(st.code+'passengers'+id)
  const places:{x:number,k:number}[]=[]
  const n=st.special?0:big?26:9
  for(let i=0;i<n*4&&places.length<n;i++){
    const x=r.range(-length*.467,length*.467),k=r.pick([-1,1])
    if(big&&Math.abs(z)>10&&x<-28||front&&st.code==='ASD'&&x>13&&x<23&&k<0)continue
    if(k*z<0&&Math.abs(x)>(big?35.32:30.41))continue
    if(places.some(q=>q.k===k&&Math.abs(q.x-x)<1.39))continue
    places.push({x,k})
    const toward=outer?-Math.sign(z):k
    const waiting=outer&&k*z>0&&i%4===1?k*1.52:toward*Math.PI/2
    p.person(x,surface+.025,z+k*r.range(1.301,1.49),waiting+r.range(-.71,.71))
  }
  for(let j=0;j<(st.special?0:big?4:2);j++){
    const k=r.int(0,6),side=j%2?1:-1
    const start=big&&Math.abs(z)>10?-27:-length*.46
    const offset=(j*.227+.084)*length
    p.animate('person'+k,()=>person(k),start,length*.456,z+side*.712,surface+.023,0,side*(.96+side*.086),offset,.026,true)
  }
}
function concourse(b:Batch,p:Props,st:Station,name:T.Texture){
  const radius=st.tunnelRadius(0)
  const indoor=new Batch(),y=st.y
  const isAirport=st.code==='SHL'
  const stripe=isAirport?0xffc31e:st.code==='DT'?0x2b9ad7:0xe45d32
  const sign=labelTexture(768,117,g=>{
    g.fillStyle=isAirport?'#ffc914':'#153d74'
    g.fillRect(0,0,768,117)
    g.fillStyle=isAirport?'#191f2c':'#fafaf7'
    g.font='bold 69px Arial'
    g.textAlign='center'
    g.fillText(isAirport?'↑   Schiphol Plaza':st.code==='BFBNL'?'↑   Airport • Terminal':st.country==='BE'?'↑   Sortie • Uitgang':'↑   Uitgang • Centrum',384,84,715)
  })
  b.box(0,y-.819,0,113,.521,2*radius+1.964,0x45484a)
  indoor.box(0,y+8.071,0,128,.925,2*radius+2,0x464e51)
  for(let j=-7;j<=7;j++){
    const x=j*7.89
    indoor.box(x,y+7.328,0,.829,.577,2*radius,0x7a8282)
    for(const k of [-1,1]){
      if(Math.abs(j)<6&&radius>12){
        b.box(x,y+4.161,k*7.554,.494,6.354,.496,0x858e96)
        b.box(x,y+5.28,k*7.554,.523,.565,.541,stripe,-.07)
        b.box(x,y+7.395,k*7.554,1.318,.88,1.134,metalCap)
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
    b.box(0,y+3.991,z,111,9.59,1.34,0x8c969b)
    b.box(0,.303,z,111.467,.661,1.948,0xd1d0bc)
    b.box(0,.941,z,.128,.14,.122,steel)
    b.box(0,1.66,z,111,.135,.136,steel)
    b.box(0,1.143,z,111,.081,.075,steel)
    for(let j=-17;j<=17;j++)b.box(j*3.23,1.116,z,.104,1.09,.104,steel)
    for(let i=-6;i<=6;i++){
      const x=i*8.248
      b.box(x,y+3.966,z-s*.689,8.19,5.672,.072,i%2?0xbfc7c4:0xabbbc6)
      for(let j=0;j<6;j++)b.box(x,y+1.7+.864*j,z-s*.746,8.19,.018,.032,0x677983)
      b.box(x,y+3.621,z-s*.765,8.298,.261,.067,stripe,-.157)
      b.box(x,y+6.634,z-s*1.033,7.213,.137,.426,0xfbf6cd,-1.753)
      if(i%3===0){
        b.box(x,y+3.65,z-s*.86,6.57,1.175,.175,ink)
        placard(p.root,name,x,y+3.65,z-s*.963,6.472,1.104,side)
      }else if(i%2===0){
        b.box(x,y+3.511,z-s*.881,5.42,1.011,.207,steel)
        placard(p.root,sign,x,y+3.511,z-s*1.0,5.332,.923,side)
      }else{
        b.box(x,y+3.173,z-s*.826,2.707,3.966,.166,0x4a5a67)
        for(let j=0;j<4;j++)b.box(x,y+1.641+.943*j,z-s*.953,2.583,.881,.12,[0x36739e,0x3ea7a6,0xf6b343,0xc75638][j],-.439)
      }
    }
    if(radius>12){
      // Stair flights lead from the outer platform to the edge of the cut.
      const a=s>0?-39.4:41.4
      const z0=s*16.97
      for(let j=0;j<23;j++)b.box(a+s*.517*j,y+1.14+j*.333,z0,.547,.348,1.854,0xadaea9)
      for(const k of [-1,1]){
        b.beam([a,y+1.094,z0+k*.959],[a+s*11.664,.02,z0+k*.959],.62,steel,.139)
        b.beam([a,y+2.144,z0+k*.959],[a+s*11.664,1.08,z0+k*.959],.114,stripe)
        for(let j=0;j<6;j++)b.box(a+s*j*2.249,y+1.57+j*1.446,z0+k*.959,.134,1.196,.106,steel)
      }
      b.box(a+s*13.47,.026,s*17.93,3.721,.42,4.74,metalCap)
    }
  }
}
const metalCap=0xb1b5af
function bufferStops(b:Batch,st:Station){
  const port=st.edges[0].port(st)
  if(st.edges.some(e=>e.port(st)!==port))return
  const out=-port
  const wide=st.lanes.length>2
  const y=st.y
  const h=Math.max(1.12,st.y-st.ground+.22)
  const len=49.1
  b.box(out*len*.5,y-.31-h*.5,0,len,h,wide?27.86:9.56,0x978e7b)
  b.box(out*len*.5,y-.44,0,len,.21,wide?27.4:9.26,0x645f5d)
  for(const z of st.lanes){
    for(const sign of [-1,1]){
      const u=z+sign*.758
      b.box(out*len*.5,y-.107,u,len,.154,.146,0x63534a)
      b.box(out*len*.5,y-.019,u,len,.111,.054,0xd8d2bc)
      b.beam([out*45.171,y+.063,u],[out*47.348,y+1.327,u],.222,0x3a464b)
      b.beam([out*48.672,y+.05,u],[out*47.346,y+1.327,u],.286,0x54453b)
      b.box(out*46.984,y+1.245,u,.206,.397,.582,0xf6edcf)
      b.box(out*46.855,y+1.252,u,.141,.395,.294,0xc0291f,-.781)
    }
    b.box(out*47.28,y+1.231,z,.461,.422,2.658,0xca3128)
    b.box(out*47.371,y+1.989,z,.143,1.568,.138,steel)
    b.box(out*47.371,y+2.647,z,.239,.326,.398,0xe64934,-2.07)
    for(let j=0;j<62;j++)b.box(out*(.381+j*.786),y-.247,z,.235,.18,2.83,0x908b81)
    if(st.edges.some(e=>e.wired)){
      b.box(out*23.102,y+5.912,z,46.217,.039,.035,0x424951)
      b.box(out*23.102,y+6.351,z,46.217,.033,.034,0x394b59)
    }
  }
  b.box(out*51.19,(st.ground+y+.93)/2-.07,0,4.34,y-st.ground+1.07,wide?37.232:18.616,0x988d7e)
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
export function buildStation(st:Station,b:Batch,glass:Batch,p:Props){
  const big=st.lanes.length===4
  const wide=st.rank>=2
  const metro=st.code==='ASD'
  const sign=namePlate(st)
  bufferStops(b,st)
  const places=big?[-16.066,-7.019,7.019,16.066]:[-6.72,6.72]
  const screen=departureDisplay(p,st,new PlatformBoards(st,places,b,p))
  places.forEach((z,id)=>platform(b,glass,p,st,z,id,sign,screen))
  const modern=['RTD','GVC','UT','SHL','AH','LEDN','EHV','ALM','LLS','ASDZ','ZL'].includes(st.code)
  const y=st.ground+.01
  if(metro){
    centralHall(b,p,y,st.name)
    vault(b,glass,st.y,-53,38,-6.641,11.913,false)
  }else if(st.tunnel){
    concourse(b,p,st,sign)
    brussels(st,b,glass,p)
  }else if(hubs[st.code]){
    hubs[st.code](st,b,glass,p)
  }else{
    if(!st.special&&!gatewayHall(st,b,glass,p)&&!specialHall(st,b,glass,p)&&!northHall(st,b,p)&&!brussels(st,b,glass,p)&&!southernHall(st,b,glass,p))localHall(b,y,big,modern)
    if(['HLM','GN','AMF','UT'].includes(st.code))vault(b,glass,st.y,-37,34,-6.048,11.204,modern)
  }
  if(big&&!st.tunnel&&!monumental(st)&&st.code!=='UT'&&st.code!=='GVC'&&st.code!=='AMF'){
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
  if(!st.tunnel){
    const length=big?115:88
    for(const x of [-length/2,length/2]){
      const w=big?18.685:7.983,base=st.y-.482
      for(const j of [-1,1]){
        const depth=base-st.ground
        b.box(x,st.ground+depth*.5-.141,j*w,.554,depth+.31,.646,0x99a096)
        b.box(x,base+.021,j*w,.642,.215,.696,0xc0c5b5)
        b.box(x,base+4.613,j*w,.18,9.227,.22,0x627574)
        b.beam([x,base+6.875,j*w],[x,base+8.903,j*(w-1.974)],.159,0x627574)
      }
      b.box(x,base+9.127,0,.284,.293,2*w+.481,0x465d61)
      for(const z of st.lanes)b.box(x,base+7.75,z,.074,2.632,.109,0x3a4345)
    }
    bikeParking(b,p,big?st.code==='ASD'?54:st.country==='NL'?45:47:23,y+.203,big?-23.13:-13.32,.03,big?18:9,true)
    if(st.code!=='LBU')bikeParking(b,p,st.code==='BFMS'?-23:big?-7:0,y+.202,st.code==='BFL'?28.247:big?21.26:12.11,0,big?18:8,false)
  }
}

