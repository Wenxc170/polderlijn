import type {Station} from '../core/network.ts'
import {islands,longConcourse} from '../core/fixtures.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {clock,badge} from './germanHalls.ts'
import {guide,cabinet} from './platformFurniture.ts'
import {prints} from './stationGraphics.ts'
import {joinIslands,surfaceBanks} from './terminalBanks.ts'

// München Hbf, looking east along the tracks. Preserve the historic twin
// Krupp shed with transverse trapezoidal box girders and two side-lit roof
// spans. Nearby Starnberger and Holzkirchner are lower open-air stations.
// https://www.bahnhof.de/downloads/station-plans/4234.pdf
// https://www.blfd.bayern.de/mam/information_und_service/publikationen/denkmalpflege_informationen_163.pdf
const pi=Math.PI,navy=0x1b3854,pane=0x28506a,steel=0x506372,zinc=0x82959d
const enamel=0xe3e6dc,ash=0xbbbdb7,cream=0xe0c694,brick=0x974d3d,light=0xffedbf
const centre=39.46,half=19.73,south=centre*2
const start=-49.64,step=8.127,bays=13,end=start+step*bays

function mainShed(st:Station,b:Batch,gl?:Batch){
  const c=centre,r=half,y=st.y,high=y+11.263,walk=y+1.043,profile=gl??b
  // A single row of intermediate columns divides the full width into two
  // equal spans. Exterior supports land on the joint passenger islands.
  for(const k of [-1,0,1]){
    const z=c+k*r,base=k?walk-.127:y-.363
    b.box((start+end)*.5,high-.165,z,end-start,.558,.476,steel)
    for(let i=1;i<=bays;i+=2){
      // Clear the first crossover by landing on the second girder. The last
      // bay cantilevers above the head indicators without a centre post.
      if(!k&&i===bays)continue
      const x=i===bays?end-2.872:start+(i===1&&!k?2:i)*step
      b.box(x,(high+base)*.5,z,.538,high-base,.413,enamel)
      if(!gl)continue
      b.box(x,base+.524,z,.71,1.083,.664,0x756f67)
      b.box(x,high-.738,z,.799,1.086,.662,steel)
      for(const d of [-1,1])b.beam([x,high-2.73,z],[x+2.877*d,high-.213,z],.321,ash,.284)
      if(!k&&(i===1||i===bays-2)){
        const dir=i===1?-1:1
        b.beam([x,high-3.079,z],[x+dir*step,high-.179,z],.287,enamel,.307)
      }
    }
    if(!k)continue
    for(let i=0;i<bays;i++){
      const x=start+i*step
      // Above the wing roofs this is a continuous glazed clerestory.
      profile.face([x,high-3.497,z],[x+step,high-3.497,z],[x+step,high,z],[x,high,z],0x83aebf)
      if(!gl)continue
      for(let j=0;j<3;j++)b.box(x+step*j/3,high-1.783,z,.116,3.568,.146,zinc)
    }
    b.box((start+end)*.5,high-3.582,z,end-start,.286,.371,steel)
  }
  // Lateral skylights, shallow folded metal field and the deep box sections
  // run across the tracks. They stay separate even in the middle-distance mesh.
  b.at(0,high,c,pi*.5,()=>{
    for(let i=0;i<=bays;i++){
      const v=-(start+i*step)
      b.extrudeX(-r-.376,r+.376,[[-.287,v-.676],[-.287,v+.676],[2.149,v+1.171],[2.149,v-1.171]],zinc)
      b.box(0,2.192,v,2*r+.963,.127,2.519,0xc2cccc)
      if(!gl)continue
      for(const k of [-1,1]){
        b.box(r*k*.5,-.326,v,r-.187,.136,1.463,steel)
        b.box(r*k*.5,-.452,v,r-1.9,.126,.193,light,-.846)
      }
    }
  })
  for(let i=0;i<bays;i++){
    const x=start+step*(i+.5)
    b.box(x,high+.268,c,3.75,.245,2*r+.286,0xb8c2c2)
    for(const k of [-1,1]){
      const a=x+1.814*k,d=x+(step*.5-1.041)*k
      const A=(z:number):Pt=>[a,high+.365,z],D=(z:number):Pt=>[d,high+1.98,z]
      profile.face(A(c-r),D(c-r),D(c+r),A(c+r),0x82b6cc)
      if(!gl)continue
      b.box(a,high+.352,c,.167,.132,2*r+.483,steel)
      b.box(a+.335*k,high+.308,c,.106,.079,2*r-.92,light,-.368)
      for(let j=-8;j<=8;j++)b.beam(A(c+j*r/8),D(c+j*r/8),j%8===0?.182:.092,steel)
    }
  }
  for(const z of [c-r,c+r])b.box((start+end)*.5,high+.983,z,end-start+1.882,2.473,.187,0x728890)
  for(const x of [start,end]){
    profile.face([x,high-3.624,c-r],[x,high-3.624,c+r],[x,high,c+r],[x,high,c-r],0x8db8c7)
    b.box(x,high-3.631,c,.49,.433,r*2+.404,steel)
    for(let j=-6;j<=6;j++)b.box(x,high-1.789,c+r*j/6,.197,3.594,.128,zinc)
  }
}

// The roof of the Starnberger platforms folds up towards a ridge. At the
// south wing it folds into a central gutter, with terracotta-coloured trim.
function shelter(st:Station,b:Batch,z:number,gl?:Batch){
  const isNorth=!st.annex,a=isNorth?-44.231:-37.342,d=47.135
  const w=d-a,x=(d+a)*.5,top=st.y+(isNorth?6.95:6.514),floor=st.y+1.045
  const tone=isNorth?0x6397a4:brick,slope=isNorth?-.628:.534
  if(!gl)b.box(x,top,z,w,.291,5.414,isNorth?0x8ba4aa:0xb5b8b2)
  else{
    for(const k of [-1,1]){
      const h=top+slope
      b.beam([x,top,z],[x,h,z+k*2.781],.218,isNorth?0x9bb0b6:0xb8b7ab,w)
      b.box(x,h,z+k*2.763,w,.342,.169,tone)
      b.box(x,top+slope*.57-.155,z+k*1.562,w-.19,.079,.175,light,-.876)
    }
    b.box(x,top+.032,z,w,.234,.206,steel)
  }
  for(const u of [-36.305,-25.681,-10.231,10.231,25.681,36.305,45.333]){
    const h=top-floor
    if(!gl&&Math.abs(u)>26)continue
    b.box(u,floor+h*.5,z,.219,h,.233,steel)
    if(!gl)continue
    b.box(u,floor+.338,z,.352,.682,.358,tone)
    for(const k of [-1,1])b.beam([u,top-1.482,z],[u,top+slope*.844-.095,z+k*2.479],.149,steel)
  }
}

function caption(p:Props,title:string,x:number,y:number,z:number,w:number,h:number,angle:number,bg='#142d47'){
  const tex=labelTexture(768,76,g=>{
    g.fillStyle=bg;g.fillRect(0,0,768,76)
    g.textAlign='center';g.font='bold 57px Arial'
    g.fillStyle='#f7f5e9';g.fillText(title,384,58,731)
  })
  placard(p.root,tex,x,y,z,w,h,angle)
}

function gate(b:Batch,w:number,street=false){
  b.panel(0,2.133,.052,w,4.218,pane,.356)
  const n=Math.round(w/1.575)
  for(let i=0;i<=n;i++)b.box(w*(i/n-.5),2.109,.131,.113,4.22,.143,zinc)
  b.box(0,2.717,.172,w+.088,.174,.213,steel)
  b.panel(0,1.367,.207,w-.113,.117,enamel)
  b.box(0,4.29,street?.366:.726,w+.617,.268,street?.787:1.632,steel)
  b.box(0,4.114,street?.627:1.321,w-.278,.091,.17,light,-.877)
}

function wing(st:Station,b:Batch,gl?:Batch,p?:Props){
  const a=st.annex,side=a?1:-1,y=st.ground+.162,walk=st.y+1.032
  const h=a?8.83:11.67,tone=a?brick:0x8fa1a7,angle=a?0:pi
  const edge=a?south+19.97:-19.97,door=a?23:24
  const title=a?'Holzkirchner Flügelbahnhof':'Starnberger Flügelbahnhof'
  for(const z of islands(st))shelter(st,b,z+a,gl)
  // Each wing opens directly onto its respective city street. Keep the
  // retaining course behind the outer platform, away from transfer routes.
  const zOut=edge+side*1.449,zIn=edge-side*1.449
  b.at(17.183,y,edge,angle,()=>{
    b.box(0,h*.5,0,86.307,h,2.898,tone,0,false)
    b.box(0,h+.116,0,86.915,.266,3.182,steel)
    b.box(0,h-.168,0,86.811,.246,3.124,a?cream:enamel)
    b.box(0,1.116,0,86.39,2.223,2.946,ash)
    for(let i=-10;i<=10;i++){
      const x=i*4.049,underDoor=Math.abs(17.183+side*x-door)<7.57
      if(!underDoor)b.panel(x,h*.307,1.494,2.873,h*.41,pane,i%4?.187:.357)
      b.panel(x,h*.753,1.511,2.802,h*.228,pane,i%3?.253:.163)
      if(!p)continue
      b.box(x,h*.764,1.563,.124,h*.231,.126,zinc)
      b.box(x,h*.623,1.548,3.128,.189,.23,a?cream:ash)
      if(underDoor)continue
      b.box(x,h*.31,1.55,.141,h*.404,.153,zinc)
      b.panel(x,walk-y+1.951,-1.504,3.032,3.262,pane,.25)
      b.box(x,walk-y+3.632,-1.565,3.207,.142,.158,ash)
    }
    if(a)b.extrudeX(-43.189,43.189,[[h+.212,-1.59],[h+1.684,0],[h+.212,1.59]],0x934131)
    else b.box(0,6.453,1.542,86.412,.278,.271,0x476a8e)
    for(const i of [-1,1])b.box(i*42.794,h*.496,0,.752,h,3.317,a?cream:enamel)
  })
  b.at(door,y,zOut,angle,()=>{
    b.box(0,3.324,.102,14.079,6.638,.428,a?cream:ash)
    b.box(0,5.431,.451,13.911,1.715,.306,navy)
    if(!p)return
    b.at(0,0,.321,0,()=>gate(b,12.737,true))
    caption(p,title,...b.transform(0,5.436,.623),13.656,1.458,angle)
    if(!a){
      b.box(-8.317,5.422,.214,2.411,2.462,.451,enamel)
      prints(p).face(b,'s',-8.317,5.423,.473,2.216,2.216)
    }
  })
  if(!p)return
  b.at(door,walk,zIn,angle+pi,()=>{
    gate(b,12.614)
    guide(b,p,'directions',0,3.44,.232,2.446,1.06)
    if(!a)prints(p).face(b,'s',-2.141,3.425,.279,1.047,1.047)
    for(const k of [-1,1])cabinet(b,p,k===side?'map':'departures',k*4.684,1.533,.281,1.476,1.049)
  })
}

function head(st:Station,b:Batch,p?:Props){
  const y=st.ground+.153,top=st.y+1.032,h=top-y
  joinIslands(st,b,longConcourse,!!p)
  b.box(57.675,y+h*.5,centre,5.673,h,118.161,0xb2afa3)
  const x=63.317
  b.at(x,y,centre,-pi*.5,()=>{
    for(const s of [-1,1]){
      const u=s*centre,H=s>0?12.827:10.223,colour=s>0?0xaabbae:0xb18964
      b.box(u,H/2,0,40.449,H,6.602,colour,0,false)
      b.box(u,H+.061,0,40.521,.292,6.926,steel)
      b.box(u,2.491,3.332,39.71,4.837,.26,pane,.274)
      b.box(u,4.89,4.082,40.041,.226,1.961,steel)
      for(let j=-5;j<=5;j++){
        const q=u+j*3.486
        b.panel(q,H*.716,3.339,2.743,H*.291,pane,j%3?.173:.326)
        if(!p)continue
        b.box(q,H*.72,3.413,.093,H*.304,.147,steel)
        b.box(q+1.739,2.482,3.676,.278,4.838,.447,enamel)
        b.box(q,2.506,3.471,.078,4.573,.125,zinc)
      }
      if(p)for(const k of [-1,1]){
        const v=u+9.624*k
        b.box(v,H+.55,-.431,4.628,.798,2.271,ash)
        for(let i=-3;i<=3;i++)b.box(v+i*.533,H+.954,-.428,.27,.054,1.894,zinc)
        b.box(v+4.166,H+.447,-.531,3.726,.357,.848,zinc)
      }
    }
    // Blue-grey folded aluminium fins frame the classic post-war entrance.
    b.box(0,7.251,0,41.839,14.537,6.821,pane,.233,false)
    b.box(0,14.64,0,42.471,.384,7.357,steel)
    b.box(0,9.229,3.583,41.925,3.196,.693,navy)
    b.box(0,5.413,3.984,42.753,.424,2.018,enamel)
    for(let i=-9;i<=9;i++){
      const u=i*2.217
      b.box(u,2.766,3.635,.16,5.366,.456,zinc)
      b.box(u,12.547,3.722,.182,3.518,.628,ash)
      if(Math.abs(i)>5)b.box(u,9.212,3.993,.964,2.671,.171,i%2?0x527793:0x355376)
    }
    if(!p)return
    for(const k of [-1,1]){
      b.box(0,14.968,k*3.508,42.481,.348,.223,ash)
      b.box(k*21.02,14.954,0,.21,.338,7.219,ash)
    }
    b.box(0,2.651,3.598,41.828,.174,.346,steel)
    b.panel(0,1.437,3.894,41.835,.112,enamel)
    b.box(0,5.158,4.631,41.489,.112,.261,light,-.834)
    for(let i=-4;i<=4;i++)b.box(i*4.502,2.602,4.618,.243,5.241,.263,enamel)
    caption(p,'München Hauptbahnhof',...b.transform(1.392,9.23,3.97),20.711,2.266,-pi*.5)
    badge(p,...b.transform(-10.594,9.231,3.992),3.19,-pi*.5)
    b.box(0,12.653,4.023,3.166,3.173,.174,steel)
    clock(p,...b.transform(0,12.653,4.132),2.917,-pi*.5)
  })
}

function concourse(st:Station,b:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  const top=st.y+1.032
  b.box(56.33,top+.016,centre,.341,.024,117.533,0xf5edd4)
  for(const q of surfaceBanks(st)){
    const z=q.annex,main=q===st.wing,s7=q===st,ceiling=main?9.776:6.963
    // Public platform numbers can move between the compressed banks during
    // regulation. The live board, not a permanent wall panel, carries them.
    const title=s7?'Starnberger Flügelbahnhof':main?'Haupthalle':'Holzkirchner Flügelbahnhof'
    b.at(59.945,top,z,pi*.5,()=>{
      b.box(0,ceiling/2,-.168,39.536,ceiling,.491,main?steel:s7?zinc:0x96513b)
      for(const i of [-1,0,1]){
        b.at(i*12.294,0,.146,0,()=>{
          gate(b,10.521)
          if(i===0)guide(b,p,'exit',0,3.482,.214,2.233,.632)
          else{
            cabinet(b,p,i>0?'departures':'map',0,1.387,.281,1.487,1.087)
            guide(b,p,'directions',0,3.516,.219,2.351,.976)
            if(s7&&i<0){
              prints(p).face(b,'s',-2.345,3.516,.245,1.073,1.073)
              b.box(0,2.531,.241,7.331,.801,.211,navy)
              caption(p,'S7   Wolfratshausen   ·   36',...b.transform(0,2.531,.365),7.218,.714,pi*.5,'#7d3426')
            }
          }
        })
      }
      b.box(0,4.96,.44,39.388,.236,.871,enamel)
      b.box(0,5.964,.352,38.813,1.686,.614,navy)
      if(main)caption(p,title,...b.transform(0,5.952,.686),8.935,1.346,pi*.5)
      else for(const k of [-1,1])caption(p,title,...b.transform(k*11.944,5.952,.686),13.786,1.436,pi*.5)
      // One board in each span keeps both legible beyond the central row.
      for(const u of main?[-9.865,9.865]:[0]){
        for(const k of [-1,1])b.box(u+k*4.26,(ceiling+6.779)*.5,1.824,.153,ceiling-6.704,.175,steel)
        b.box(u,5.041,1.831,9.634,3.718,.342,navy)
        placard(p.root,board,...b.transform(u,5.032,2.016),9.387,3.524,pi*.5)
      }
      if(main){
        b.panel(0,8.314,.111,38.357,2.722,pane,.278)
        for(let i=-8;i<=8;i++)b.box(i*2.287,8.289,.169,.132,2.813,.177,zinc)
      }
    })
    for(let j=0;j<18;j++)p.person(p.rng.range(55.347,58.681),top+.011,z-17.73+j*2.021+p.rng.range(-.392,.392),p.rng.range(0,6))
  }
  prints(p).install(p)
}

function buildings(st:Station,b:Batch,gl?:Batch,p?:Props){
  const top=st.y+1.032
  head(st,b,p)
  mainShed(st,b,gl)
  for(const q of [st,st.outer!]){
    wing(q,b,gl,p)
    const z=q.annex
    b.box(53.298,top+7.065,z,14.208,.299,39.617,0xb4c1c3)
    b.box(46.288,top+6.864,z,.226,.526,39.486,q===st?0x5c90a7:brick)
    for(const v of islands(q))b.box(45.334,top+6.228,z+v,.291,1.837,.28,steel)
    if(p)for(let i=-2;i<=2;i++)b.box(52.938,top+6.872,z+i*7.694,13.134,.079,.247,light,-.863)
  }
  b.box(57.993,top+9.848,centre,4.718,.278,39.635,zinc)
}

export function munichApproach(st:Station,b:Batch){
  buildings(st,b)
}

export function munich(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  buildings(st,b,gl,p)
  concourse(st,b,p,board)
}

