import type {Group} from 'three'
import {Batch, labelTexture, placard} from './kit.ts'
import type {Props} from './props.ts'
import type {Station} from '../core/network.ts'
import type {Pose} from '../core/math.ts'

const pi=Math.PI,metal=0x858b88,deep=0x28464d,kerb=0xc4bfb4
const shops=[
  ['BÄCKEREI',0xa2442e],['APOTHEKE',0x12625d],['BUCHHANDLUNG',0x254d71],
  ['KAFFEEHAUS',0x754432],['FAHRRÄDER',0x3c5660],['BLUMEN',0x5a7136]
] as const

// German sign 357. Keep the post behind the turning head, facing traffic.
export function deadEndSign(b:Batch,x:number,y:number,z:number,angle:number){
  b.at(x,y,z,angle,()=>{
    b.box(0,1.31,0,.094,2.62,.083,metal)
    b.box(0,2.321,0,.85,.864,.095,0xf2f0e5)
    b.panel(0,2.32,.054,.779,.79,0x27579c)
    b.panel(0,2.287,.067,.169,.527,0xf4f1e6)
    b.panel(0,2.502,.074,.539,.188,0xf1f0e5)
    b.panel(0,2.502,.087,.489,.143,0xc03431)
  })
}
// Shallow shopfronts for the town-facing side of a Gründerzeit block.
export function shopfront(b:Batch,p:Props,id:number,x:number,y:number,z:number,face:number,angle=face>0?0:pi,terrace=false){
  const [label,colour]=shops[id%shops.length]
  b.at(x,y,z,angle,()=>{
    b.box(0,.042,7.623,13.88,.271,4.616,kerb)
    b.box(0,1.836,5.673,11.872,3.565,.685,colour)
    for(const k of [-1,1]){
      b.panel(3.139*k,1.494,6.032,4.335,2.271,0x465d64,.548)
      b.box(3.142*k,1.482,6.088,.118,2.28,.128,deep)
      b.box(3.142*k,2.133,6.095,4.341,.094,.123,deep)
    }
    b.box(0,1.459,6.045,1.438,2.479,.119,0x23404e,.189)
    b.box(0,3.073,6.078,11.919,.899,.249,colour)
    b.box(0,2.666,6.39,11.431,.078,.317,0xffe9c4,-.713)
    if(id%3===0)for(let j=-10;j<=10;j++){
      const shade=j%2?colour:0xf1d8a7
      const edge=terrace?6.819:7.733
      b.beam([j*.54,2.644,6.211],[j*.54,2.324,edge],.126,shade,.543)
      b.box(j*.54,2.23,edge,.541,.182,.119,shade)
    }
    for(const i of [-1,1]){
      b.box(5.641*i,.432,6.974,.837,.611,.845,0x996446)
      b.orb(5.641*i,1.077,6.974,.489,.664,.472,0x4c7234,7,5)
    }
    const board=terrace?-5.692:-2.737,z0=terrace?8.587:7.872
    b.beam([board,.19,z0-.5],[board,1.267,z0],.107,0x8b6542,.847)
    b.beam([board,.19,z0+.5],[board,1.267,z0],.107,0x4d4d42,.847)
  })
  const t=labelTexture(512,64,g=>{
    g.font='bold 54px Arial';g.textAlign='center';g.fillStyle='#fff7df'
    g.fillText(label,256,51,482)
  })
  const c=Math.cos(angle),s=Math.sin(angle)
  placard(p.root,t,x-s*6.237,y+3.108,z+c*6.237,6.482,.807,angle)
  const u=terrace?1.152:3
  p.person(x+u*c-s*8.119,y+.192,z+u*s+c*8.119,angle)
}

function cityName(st:Station){
  return st.name.replace(/(?:\s+(?:Hbf|Hauptbahnhof|Bahnhof|Bf|Hp|Pbf|tief|Messe|West|Ost|Nord|Süd)\b.*|\s*\((?:S|tief)\).*)$/i,'')
    .replace(/^(Berlin|Hamburg|München|Düsseldorf|Stuttgart|Köln|Hannover|Leipzig|Bremen|Dresden|Dortmund|Nürnberg|Essen)[ -].*$/,'$1')
}
// Ortstafel (Zeichen 310/311). Front and reverse are separate faces on
// the same mounting, with the actual adjacent locality in the schedule.
export function locality(parent:Group,b:Batch,p:Pose,dir:number,st:Station){
  const name=cityName(st)
  if(!name||name.length>40)return
  const w=Math.min(3.58,Math.max(1.58,name.length*.148+.57)),h=1.057
  const angle=Math.atan2(p.dz,p.dx)+dir*pi/2
  b.at(p.x,p.y,p.z,angle,()=>{
    for(const s of [-1,1])b.cylinder(s*w*.277,1.294,0,.042,2.49,metal,.042,6)
    b.box(0,2.459,0,w+.047,h+.044,.102,0x323c3b)
  })
  for(const sign of [-1,1]){
    const tex=labelTexture(384,144,g=>{
      g.fillStyle='#ffc71a';g.fillRect(0,0,384,144)
      g.strokeStyle='#151912';g.lineWidth=6
      g.beginPath();g.roundRect(7,7,370,130,9);g.stroke()
      g.fillStyle='#171812';g.textAlign='center';g.font='700 59px Arial';g.fillText(name,192,91,340)
      if(sign<0){
        g.strokeStyle='#bd251b';g.lineWidth=11
        g.beginPath();g.moveTo(21,129);g.lineTo(360,15);g.stroke()
      }
    })
    placard(parent,tex,p.x-dir*sign*.063*p.dx,p.y+2.459,p.z-dir*sign*.063*p.dz,w,h,angle+(sign<0?pi:0))
  }
}

export function reflector(b:Batch,p:Pose,dir:number){
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx)+(dir>0?0:pi),()=>{
    b.box(0,.597,0,.122,1.122,.159,0xefece1)
    b.box(0,.927,0,.133,.314,.173,0x191f23)
    b.box(-.07,.932,0,.025,.162,.058,0xfcf8ec,-.53)
    for(const y of [.866,.991])b.box(.07,y,0,.021,.057,.056,0xefebe0,-.36)
  })
}

export function bus(id:string){
  const b=new Batch(),shell=id==='BE'?0xfbca25:id==='BY'?0x2f88b2:id==='HH'?0xe6ebe9:id==='NW'?0xb93d30:0xf1ebd7
  const red=id==='BE'?0xe9b918:id==='BY'?0x105c88:0xe43831
  b.box(0,1.624,0,11.876,2.627,2.478,shell)
  b.box(.17,2.986,0,11.553,.228,2.392,shell)
  b.box(-1.47,3.172,0,4.371,.372,1.92,0xceccc0)
  for(const side of [-1,1]){
    b.box(0,1.966,side*1.244,11.894,1.568,.08,0x1d323d,.072)
    b.box(0,.749,side*1.244,11.819,.337,.071,red)
    for(let j=-3;j<=3;j++)b.box(j*1.493-.461,1.997,side*1.298,.111,1.611,.063,0x191f24)
    for(const x of [-3.412,3.223]){
      b.ring(x,.511,side*1.28,.493,.501,0x252825,12)
      b.ring(x,.511,side*1.289,.271,.276,metal,9)
    }
    b.box(side*5.967,1.967,0,.068,1.497,2.327,0x263538)
    b.box(side*5.983,2.651,0,.063,.352,2.337,0x18201e)
    b.box(6.032,.817,side*.878,.071,.218,.471,0xfaefcc,-.961)
    b.box(-6.012,.933,side*.938,.072,.363,.316,0xef2a24,-.76)
  }
  for(const x of [4.888,.254,-4.806]){
    b.box(x,1.484,1.318,1.422,2.337,.076,0x1b282b)
    for(const side of [-1,1])b.box(x+side*.373,1.59,1.363,.581,1.988,.027,0x375264,.167)
  }
  for(let i=-6;i<=6;i++)b.box(6.039,2.649,i*.128,.042,i%3?.178:.121,.091,0xffb135,-.98)
  return b
}

// Bus bay on the station-side service strip. The continuous cycle track
// passes behind the waiting area. Neither lane of the through road is blocked.
export function bahnplatz(b:Batch,gl:Batch,p:Props,st:Station,road:number){
  const y=st.ground,x=st.code==='DHHB'||st.code==='DBHBF'?33.762:16.728
  const z=road+4.881
  if(!p.plot!(x,z,5.2)||!p.plot!(x+8,z,4.45)||!p.plot!(x-8,z,4.45))return
  b.box(x,y+.073,z+1.66,30.45,.307,7.422,kerb)
  b.slab(x,y+.239,z,21.47,3.423,0x51565b)
  for(const s of [-1,1]){
    const u=x+s*10.72
    b.face([u,y+.237,z-1.71],[u+s*3.71,y+.237,z-1.71],[u,y+.237,z+1.71],null,0x51565b)
    b.box(u,y+.397,z+1.913,.245,.387,.318,0x878a88)
  }
  for(let i=0;i<18;i++)b.slab(x-10.324+i*1.219,y+.249,z-1.439,.682,.128,0xe6e4da)
  b.box(x,y+.237,z+1.862,22,.184,.154,0xe3dad0)
  const bx=x+4.98,bz=z+2.081
  b.cylinder(bx,y+1.877,bz,.078,3.37,0x719455,.078,8)
  b.box(bx,y+2.322,bz,.891,.317,.137,0xf2f1d9)
  const t=labelTexture(160,160,g=>{
    g.fillStyle='#f7d622';g.beginPath();g.arc(80,80,78,0,pi*2);g.fill()
    g.lineWidth=9;g.strokeStyle='#00663b';g.beginPath();g.arc(80,80,70,0,pi*2);g.stroke()
    g.fillStyle='#00663b';g.font='900 118px Arial';g.textAlign='center';g.fillText('H',80,122)
  })
  for(const k of [-1,1])placard(p.root,t,bx,y+3.293,bz+k*.078,1.013,1.013,k>0?0:pi)
  b.box(x-2,y+3.239,z+3.744,8.966,.191,3.075,deep)
  b.box(x-2,y+3.127,z+3.588,6.177,.083,.251,0xfff5d0,-.884)
  for(const i of [-1,0,1])b.box(x-2+i*4.096,y+1.742,z+4.797,.121,3.009,.123,deep)
  gl.panel(x-2,y+1.689,z+4.797,8.224,2.904,0x89b5c3)
  b.box(x-2,y+.75,z+4.355,6.383,.131,.655,0x945a35)
  for(const i of [-1,1])b.box(x-2+i*2.536,y+.495,z+4.354,.17,.551,.417,metal)
  const paint=['BE','HH','BY','NW'].includes(st.state)?st.state:'DB'
  p.place('Stadtbus'+paint,()=>bus(paint),x,y+.259,z,0)
  for(let j=0;j<5;j++)p.person(x-5.216+j*1.918,y+.24,z+2.642+Math.sin(9.13*j)*.193,pi)
  return x
}


