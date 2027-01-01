import type {Station} from '../core/network.ts'
import {copingInset,edgeRun,type GermanStation,type PlatformSection} from '../core/stationDesign.ts'
import {boardLocation,hallPosition,namePanels,platformLength,platformSection,sidePlatform} from '../core/fixtures.ts'
import {frontage} from './streetPlan.ts'
import type {Props} from './props.ts'
import {Batch} from './kit.ts'
import {prints} from './stationGraphics.ts'
import {cabinet,dispenser,guide,seat,type Poster} from './platformFurniture.ts'
import {regionAt} from './geography.ts'

const iron=0x43525b,glass=0x385467,pale=0xebe1c8,steel=0x7e9296,wood=0x704533
const pi=Math.PI
type Badge=(p:Props,x:number,y:number,z:number,w:number,angle?:number)=>void

// Use the same materials and outline in approachTown and the full detail tile.
// The two levels must not depend on which neighbouring block consumed RNG first.
function house(st:Station,p:GermanStation){
  const {style,seed,compact,bridge}=p
  const region=regionAt(st.x,st.z)
  const mountain=region==='alps'||region==='black'
  const north=['HH','SH','MV','NI','HB','BB','NW'].includes(st.state)
  const kiosk=style==='halt',urban=style==='suburban'&&!mountain,station=style==='regional'
  const halfTimber=mountain||region==='harz'||st.state==='HE'&&seed%4===2
  const brick=north&&!halfTimber
  const walls=brick?[0xa55a40,0xac6043,0x994c35,0xb47550]:[0xd7bb8c,0xddcda6,0xd5aa8f,0xc79e7b]
  const wall=halfTimber?0xe5d7b4:urban?0x99a7a4:walls[(seed>>5)&3]
  const roof=urban||kiosk?iron:mountain||st.state==='SN'?0x50505a:[0x884535,0xa44932,0x494246,0x714237][(seed>>9)&3]
  const floors=compact||bridge||urban||kiosk?1:station&&!p.tight?3:2
  const h=kiosk?2.785:urban?(compact?3.811:5.266):3.919+(floors-1)*2.946
  const lift=urban||kiosk?0:Math.min(bridge?1.938:3.63,p.hallDepth*(mountain?.314:.393))
  const poster:Poster=mountain||halfTimber?'alpine':north?'coast':'city'
  return {wall,roof,urban,kiosk,halfTimber,brick,h,lift,floors,poster}
}

function hut(b:Batch,w:number,d:number,a:ReturnType<typeof house>,st:Station,p?:Props){
  const {h,halfTimber:timber,brick,poster,wall,roof}=a
  const f=timber?wood:brick?0x43636b:iron
  const pitched=timber||brick||st.state==='SN'
  b.box(0,h-.171,0,w-.134,.23,d-.143,f)
  b.box(0,h,0,w,.152,d,brick?0xe7d5b2:0xbabeb5)
  if(pitched)b.extrudeX(-w*.5,w*.5,[[h+.069,-d*.5],[h+(brick?.644:.881),0],[h+.069,d*.5]],timber?wood:brick?0x813d31:roof)
  b.box(0,h*.456,-.786,w-.523,h*.895,.172,timber?0xbb8052:brick?wall:glass,.174)
  for(const k of [-1,1]){
    b.box(k*(w/2-.296),h*.479,0,brick?.321:.117,h*.968,d-.42,pitched?wall:steel)
    if(brick)b.box(k*(w/2-.296),.33,0,.374,.661,d-.377,0x867766)
  }
  if(!p)return
  for(const k of [-1,1])for(const s of [-1,1]){
    const x=k*(w/2-.294),z=s*(d*.5-.191)
    b.box(x,h*.45,z,.137,h*.953,.128,f)
    if(timber)b.beam([x,h-.917,z],[x-k*.673,h-.229,z],.134,wood)
  }
  // The centre of the platform stair falls between the machine and the
  // seating bay. Keep both the machine and the badge on solid backing.
  for(const x of [-2.49,-1.507,1.155,2.448])b.box(x,h*.466,-.651,.111,h*.911,.136,f)
  b.box(0,h-.318,.531,w-.511,.098,.251,0xfff2cc,-.778)
  b.box(-2.04,2.211,-.579,1.188,.809,.221,f)
  cabinet(b,p,'departures',-.266,1.393,-.591,1.887,1.283)
  cabinet(b,p,poster,-1.416,1.357,-.921,1.057,1.472,true)
  cabinet(b,p,st.urban?'map':'departures',.459,1.357,-.921,1.849,1.347,true)
  dispenser(b,p,1.857,-.272)
  seat(b,-1.99,0,-.204,-1,1.337,timber||brick)
  if(!pitched)for(const k of [-1,1])b.box(0,h+.111,k*.648,w-.624,.051,1.164,0x40576b)
}

// One elevation for both the station and its simplified neighbouring tile.
// Keep the staff windows clear of the return walls and give the platform
// entrance and street door the same axis through the block.
export function germanHall(st:Station,b:Batch,d:GermanStation,p?:Props,badge?:Badge,clock?:Badge){
  const {hallX:x,hallZ:z,hallWidth:w,hallDepth:depth,halfWidth,apron,length,compact,bridge}=d
  const design=house(st,d)
  const {wall,roof,urban,kiosk,halfTimber,brick,h,lift,floors,poster}=design
  const base=st.ground+.129,lot=Math.min(length-2*Math.abs(x)-1,w+(compact?8.12:14.79))
  b.box(x,base-.183,-(apron+halfWidth)/2,lot,.366,apron-halfWidth+.117,compact?0xbfb8a5:0xb7ad9c)
  b.box(0,base-.217,-halfWidth-1.416,length,.395,3.051,0xacaba0)
  if(!d.paired)b.box(0,base-.217,halfWidth+1.57,length,.395,3.23,0xacaba0)
  const path=x>0?1:-1,wing=x+path*(w*.5+1.021)
  if(p){
    // Accessible route around the side of the hall, between the door,
    // ticket machine, and bicycle stands. Stairs and street stay open.
    const a=-apron,c=-halfWidth-3.434
    b.slab(wing,base+.004,(a+c)/2,1.685,c-a,0xd1cbb8)
    b.slab((wing+x)/2,base+.006,c,Math.abs(wing-x)+1.501,.748,0xd1cbb8)
    b.slab(wing,base+.009,(a+c)/2,.236,c-a,0xebe5ce)
    b.slab((wing+x)/2,base+.012,c,Math.abs(wing-x),.236,0xebe5ce)
    if(!kiosk)b.slab(x,base+.007,(a+z-depth*.5)*.5,3.246,z-depth*.5-a,0xdbd3ba)
  }
  b.at(x,base,z,0,()=>{
    if(kiosk)return hut(b,w,depth,design,st,p)
    const body=w-.983,deep=depth-.979,frame=halfTimber?wood:brick?0xe3be92:0xf1dfbb
    b.box(0,h*.5-.018,0,body,h+.03,deep,wall,0,false)
    b.box(0,.224,0,body+.109,.449,deep+.116,0x7f776e)
    if(lift>0){
      b.box(0,h+.049,0,w-.041,.185,depth-.035,frame)
      b.extrudeX(-w*.5,w*.5,[[h+.121,-depth/2],[h+lift,0],[h+.121,depth/2]],roof)
      b.box(0,h+lift-.003,0,w+.037,.156,.168,roof)
    }else{
      b.box(0,h,0,w,.239,depth,iron)
      b.box(0,h+.145,0,w-.152,.126,depth-.132,steel)
      b.box(0,h+.281,0,w*.921,.163,depth*.448,0x566d78)
      if(p){
        // Daylit strip between the two banks of tilted solar collectors.
        for(const k of [-1,1]){
          b.box(0,h-.235,k*(depth*.5-.134),w-.127,.238,.221,0x266658)
          if(!compact)b.box(0,h-.443,k*(depth*.5-.095),w*.838,.057,.139,0xffe7b2,-.804)
          b.box(0,h+.36,k*depth*.311,w*.911,.137,depth*.281,0x334960)
          for(let u=-w*.44;u<w*.47;u+=1.488)b.slab(u,h+.432,k*depth*.311,.036,depth*.283,steel)
        }
      }
    }
    // Odd bay counts centre the public entrance.
    const n=Math.max(3,Math.floor(body/5.56)*2+1),step=body/n
    if(!p){
      b.box(0,2.15,0,body-.81,2.034,deep+.056,glass,.31)
      if(floors>1)b.box(0,5.253,0,body-.974,1.49,deep+.067,glass,.164)
      return
    }
    for(const s of [-1,1]){
      b.at(0,0,s*deep/2,s>0?0:pi,()=>{
        b.box(0,h-.148,.052,body+.243,.213,.184,frame)
        for(let j=0;j<floors;j++){
          const y=2.131+j*2.93
          if(j)b.box(0,y-1.362,.041,body+.084,.168,.184,frame)
          for(let i=0;i<n;i++){
            const u=(i-(n-1)*.5)*step
            const door=!u&&!j
            const fine=urban?step-.23:door?Math.min(2.479,step*.826):step*.513
            const height=urban?h-.71:door?3.112:j?1.623:2.126
            const v=urban?h*.5+.067:door?1.57:y
            b.box(u,v,.046,fine+.168,height+.186,.146,urban?steel:frame)
            const open=(d.seed+i+3*j)%5
            const jamb=urban?steel:halfTimber?0xd0b48e:0x9daba8
            b.panel(u,v,.126,fine,height,door?0x345260:open?0x435d68:0x63777a,door?.455:open?.159:.456)
            b.box(u,v,.146,.071,height,.103,jamb)
            b.box(u,v+height*.261,.165,fine,.08,.129,jamb)
            if(!j&&urban)b.panel(u,v-.281,.206,fine,.087,0xe8dec7)
            if(!j&&!door&&!urban&&open===1)b.panel(u,v-.476,.146,fine,.38,0xc2b39a,.158)
            if(door){
              b.box(u,1.182,.189,.311,.061,.115,0xdcc691)
              b.box(u,3.208,.412,fine+1.12,.138,.997,iron)
              b.box(u,3.117,.634,fine+.385,.073,.112,0xfce3b1,-.855)
            }else if(!urban)b.box(u,v-height*.5-.047,.115,fine+.216,.147,.278,frame)
            if(halfTimber&&i<n-1)b.box(u+step*.5,y-.21,.104,.123,3.127,.156,wood)
            if(j===0&&brick&&!door)b.box(u,v+height*.5+.128,.145,fine+.373,.173,.273,0xe4c892)
            if(halfTimber&&!door&&j===floors-1){
              for(const k of [-1,1])b.panel(u+k*(fine/2+.239),v,.15,.295,height,0x315943)
              b.box(u,v-height*.5-.056,.234,fine+.193,.216,.362,wood)
              b.box(u,v-height*.5+.069,.269,fine+.094,.124,.244,0x5e7849)
              for(const k of [-1,0,1])b.panel(u+k*fine*.337,v-height*.5+.124,.402,.179,.092,0xb6443b)
            }
          }
        }
        if(!urban&&floors>1)for(const side of [-1,1])b.box(side*(body/2-.163),h*.5,.049,.306,h,.227,frame)
      })
      b.at(body*.5*s,0,0,-s*pi/2,()=>{
        for(let j=0;j<floors;j++)for(const k of [-1,1]){
          const u=k*deep*.219,y=2.143+j*2.957
          b.panel(u,y,.028,deep*.217,1.68,glass,.15)
          b.box(u,y-.861,.091,deep*.239,.106,.179,frame)
        }
      })
    }
    // The public facade faces the street (-z). An enclosed projecting
    // entrance is used in taller buildings, a lit suspended fascia at halts.
    const entrance=floors>1?-depth*.463-.584:-deep*.5-.934
    guide(b,p,'trains',0,3.531,entrance,2.054,.496,true)
    if(floors>1||urban){
      const u=(d.seed&1?1:-1)*step*(urban?(n-1)/2:(n-2)/2)
      const width=urban?1.024:Math.min(1,step*.487-.377)
      b.box(u,1.485,-deep*.5-.266,width+.143,1.839,.261,iron)
      cabinet(b,p,urban?'map':poster,u,1.469,-deep*.5-.424,width,urban?.872:1.366,true)
    }
    if(halfTimber){
      // Paired diagonal timber braces in the end bays and a protected
      // threshold improve the single-storey alpine silhouette.
      for(const k of [-1,1]){
        const v=-deep*.5-.127
        b.beam([k*(body/2-.13),.619,v],[k*(body/2-.637),3.287,v],.133,wood)
        if(floors===1)b.beam([k*1.57,2.449,v],[k*1.57,3.157,v-.751],.146,wood)
      }
    }else if(brick){
      for(const k of [-1,1]){
        b.box(k*(body/2-.146),h*.5,0,.345,h+.193,deep+.224,wall)
        b.box(k*(body/2-.146),h-.462,0,.414,.213,deep+.281,frame)
      }
    }
    if(lift>0&&!bridge){
      const chim=-body*.338
      b.box(chim,h+lift*.711,.177,.787,lift+.39,.674,wall)
      b.box(chim,h+lift*1.211+.224,.177,.966,.149,.812,frame)
      if(floors>1)for(const side of [-1,1]){
        const v=side*depth*.265
        b.box(w*.22,h+lift*.465,v,2.149,lift*.59,depth*.231,frame)
        b.panel(w*.22,h+lift*.61,v+side*depth*.119,1.61,lift*.243,glass,.236)
        b.box(w*.22,h+lift*.786,v,2.353,.145,depth*.267,roof)
      }
      // A projecting clock gable over the town-side entrance. The roof
      // meets the main ridge and the clock sits on the actual end wall.
      if(floors>1){
        const r=Math.min(w*.166,2.773),peak=h+lift+.496
        b.box(0,h*.5,-depth*.463,r*2,h,.824,wall)
        b.panel(0,h*.784,-depth*.463-.419,2*r-.31,h*.391,wall)
        b.face([-r,h,-depth*.463-.421],[r,h,-depth*.463-.421],[0,peak,-depth*.463-.421],null,wall)
        for(const k of [-1,1]){
          b.face([0,peak+.072,-depth*.463-.613],[k*(r+.199),h,-depth*.463-.613],[k*(r+.199),h,-.081],[0,peak+.072,-.081],roof)
          b.beam([0,peak+.056,-depth*.463-.609],[k*(r+.228),h-.061,-depth*.463-.609],.174,frame,.125)
          b.box(k*(r-.122),h*.5,-depth*.463-.467,.243,h,.11,frame)
          b.panel(k*r*.422,h*.686,-depth*.463-.512,r*.536,1.701,0x475f6c,.323)
          b.panel(k*r*.422,h*.686+.324,-depth*.463-.53,r*.537,.083,0xc5c2a9)
          b.box(k*r*.422,h*.686-.891,-depth*.463-.504,r*.562,.102,.22,frame)
          b.box(k*.145,1.166,-depth*.463-.619,.073,.339,.062,0xb99054)
        }
        b.box(0,1.527,-depth*.463-.469,2.271,3.047,.131,glass,.382)
        b.box(0,1.502,-depth*.463-.569,.079,2.986,.093,0xbdc1b7)
        b.panel(0,2.526,-depth*.463-.582,2.268,.119,0xb9bcb4)
        b.panel(0,1.417,-depth*.463-.567,2.268,.058,0xccc2a7)
        b.box(0,3.197,-depth*.463-.711,3.44,.164,1.178,iron)
        if(halfTimber){
          b.box(0,h-.104,-depth*.463-.467,r*2,.223,.134,wood)
          for(const k of [-1,1])b.beam([k*(r-.274),h-.079,-depth*.463-.491],[k*.917,peak-1.527,-depth*.463-.491],.14,wood)
        }else if(brick){
          for(const k of [-1,1]){
            const u=k*(r-.127)
            b.box(u,h+.187,-depth*.463-.216,.343,.77,.617,wall)
            b.box(u,h+.601,-depth*.463-.216,.451,.118,.762,frame)
          }
        }
      }
    }
  })
  if(!p||!badge)return
  if(clock&&floors>1)clock(p,x,base+h+.472,z-depth*.463-.601,1.817,pi)
  if(d.suburban){
    const pole=x-w/2-1.473
    b.cylinder(pole,base+2.148,z,.083,4.296,iron)
    b.box(pole,base+4.484,z,.097,1.432,.072,iron)
    for(const side of [-1,1])prints(p).face(b,'s',pole,base+4.55,z+side*.053,1.538,1.538,side<0)
  }
  const fw=kiosk?1.093:urban?1.212:.96
  if(kiosk)badge(p,x-2.04,base+2.226,z-.441,fw)
  else{
    b.box(x,base+3.527,z+depth*.5+.356,fw+.133,fw*.737,.121,iron)
    badge(p,x,base+3.527,z+depth*.5+.428,fw)
    b.at(x,base,z+depth*.5-.101,0,()=>{
      dispenser(b,p,-w*.339,0)
      if((urban&&d.peak>=3||d.crowd>158)&&!bridge)dispenser(b,p,w*.339,.03,true)
    })
  }
  // The bus stop and the through street are owned by the district. All
  // fittings here stay on the apron of the actual station entrance.
  if(!compact&&!bridge){
    const sign=x>0?-1:1,offset=x+sign*(w/2+2.799)
    b.box(offset,base+.158,z+1.025,2.488,.324,2.492,0x8b877d)
    b.slab(offset,base+.341,z+1.025,2.268,2.258,0x708654)
    p.tree(offset,base+.356,z+1.025,5.85,halfTimber?'pine':'park')
  }
  // Low planting and seating break up the grass between a short railway
  // yard and its access street. Never place a tree inside a bridge opening.
  if(!bridge){
    for(const side of [-1,1]){
      const a=x+side*(w*.5+7.916),end=side*(length*.5-2.262)
      if((end-a)*side<3.312)continue
      const len=Math.min(10.236,Math.abs(end-a)),u=a+side*len*.5,v=-halfWidth-3.7
      b.box(u,base-.003,v,len,.266,1.39,0xb6b29e)
      b.box(u,base+.329,v,len-.237,.539,1.192,0x5f884b)
      for(let j=1;j<len;j+=1.178)b.orb(u-len*.5+j,base+.637,v,.753,.287,.617,j%3<1?0x76994f:0x6b944d,6,3)
      if(len>5.19)p.tree(end,base-.091,v-2.166,compact?4.561:5.664,halfTimber?'pine':'park')
    }
  }
}

// All of the end faces share this profile, including the tactile strip and
// the abbreviated station mesh seen from the neighbouring station.
export function platformBlock(b:Batch,d:PlatformSection|undefined,x:number,y:number,z:number,len:number,h:number,w:number,tone:number){
  if(!d?.ends){b.box(x,y,z,len,h,w,tone);return}
  const limit=d.length*.5,left=x-len*.5,right=x+len*.5,f=w/2
  const run=(k:number)=>Math.max(edgeRun(d,k,z,1),edgeRun(d,k,z,-1))
  const a=Math.max(left,-limit+run(-1)),c=Math.min(right,limit-run(1))
  if(c-a>1e-4)b.box((a+c)*.5,y,z,c-a,h,w,tone)
  for(const k of [-1,1]){
    if(k<0&&left> -limit+.1||k>0&&right<limit-.1)continue
    const lo=y-h*.5,hi=y+h*.5
    const profile=(u:number,s:number)=>z+s*(f-copingInset(d,u,z,s))
    const near=Math.min(edgeRun(d,k,z,1),edgeRun(d,k,z,-1))
    let u=k*(limit-run(k))
    // Most tips are a single trapezoid. At the Rhine crossover each
    // edge begins its taper independently, creating one extra section.
    const xs=near===run(k)?[k*limit]:[k*(limit-near),k*limit]
    for(const v of xs){
      b.face([u,hi,profile(u,k)],[v,hi,profile(v,k)],[v,hi,profile(v,-k)],[u,hi,profile(u,-k)],tone)
      for(const s of [-1,1]){
        const p=profile(u,s),q=profile(v,s)
        b.face([u,lo,p],[v,lo,q],[v,hi,q],[u,hi,p],tone)
      }
      u=v
    }
    const j=profile(u,k),m=profile(u,-k)
    b.face([u,lo,j],[u,lo,m],[u,hi,m],[u,hi,j],tone)
  }
}
export function copingBand(b:Batch,d:PlatformSection|undefined,y:number,z:number,side:number,len:number,h:number,w:number,tone:number){
  if(!d?.ends){b.box(0,y,z,len,h,w,tone);return}
  const l=-len*.5+edgeRun(d,-1,z,side),r=len*.5-edgeRun(d,1,z,side)
  b.box((r+l)*.5,y,z,r-l,h,w,tone)
  for(const s of [-1,1]){
    const x=s*len*.5
    b.beam([s<0?l:r,y,z],[x,y,z-side*copingInset(d,x,z,side)],h,tone,w)
  }
}

// The stairwell really interrupts the platform surface. Both sides keep a
// clear coping for the two trains serving the same island.
export function localIsland(b:Batch,st:Station,z:number,surface:number){
  const d=platformSection(st)
  const h=surface-st.ground,w=4.63,cut=2.594,r=.726,sgn=Math.sign(z),span=platformLength(st)
  const block=(x:number,z:number,len:number,width:number)=>{
    platformBlock(b,d,x,surface-h*.5-.023,z,len,h,width,0x82807b)
    platformBlock(b,d,x,surface-.082,z,len,.165,width,0xb4b4ae)
  }
  for(const k of [-1,1]){
    block(k*(span*.25+cut*.5),z,span/2-cut,w)
    block(0,z+k*(w*.25+r*.5),cut*2,w*.5-r)
  }
  b.at(0,surface,z,sgn>0?0:pi,()=>{
    b.box(0,-h+.1,0,2*cut,.192,r*2,0x424447)
    for(let i=0;i<12;i++)b.box(-cut+.176+i*.352,-.142-i*.158,0,.355,.246,1.445,0xa7a296)
    b.box(cut-.093,-.893,0,.183,1.789,1.408,iron)
    for(const k of [-1,1]){
      b.box(0,.976,k*.785,5.464,.097,.082,iron)
      b.box(0,.128,k*.785,5.481,.242,.132,0x8b8b7e)
      for(let j=-2;j<=2;j++)b.box(j*1.326,.563,k*.785,.068,.871,.089,steel)
      b.beam([-cut,.937,k*.616],[1.593,-.931,k*.616],.062,0xbe9b5f)
    }
    b.box(cut+.022,.535,0,.112,1.026,1.647,0xb5bcc0)
    b.box(cut+.038,.947,0,.116,.111,1.702,iron)
  })
}

// Side-platform access does not run through the entrance building. An
// opening in the perimeter railing follows the stair, also on a shifted lot.
export const entranceX=(plan:GermanStation,z:number)=>z<0?plan.hallX:-plan.hallX
export function localSteps(b:Batch,st:Station,d:GermanStation,z:number,surface:number){
  const side=Math.sign(z),x=entranceX(d,z),edge=side*d.halfWidth
  const h=surface-st.ground-.105
  for(let j=0;j<12;j++){
    const rise=h*(12-j)/12
    b.box(x,st.ground+.101+rise*.5,edge+side*(.127+j*.257),2.968,rise,.269,0xb2ada0)
    b.box(x,st.ground+.103+rise,edge+side*(.229+j*.257),2.947,.024,.047,pale)
  }
  for(const k of [-1,1]){
    const u=x+k*1.463
    b.beam([u,surface+1.053,edge],[u,surface-h+1.067,edge+side*3.117],.091,iron)
    for(let j=0;j<=3;j++)b.box(u,surface+.452-j*h/3,edge+side*(.018+j*1.019),.081,1.244,.081,steel)
  }
  if(z>0&&st.country==='DE'){
    const reach=frontage(st).front-5.918-d.halfWidth
    b.box(x,st.ground-.084,edge+side*reach*.5,3.638,.381,reach+.025,0xb5b0a4)
  }
}

// Keep an actual 3.32 m gateway for the stairs. An offset entrance may
// leave only one useful bay. The longer return takes the waiting seats.
export function windbreaks(d:GermanStation,z:number,half:number){
  const gate=entranceX(d,z),r=half-.167
  const spans=[[-r,Math.min(r,gate-1.66)],[Math.max(-r,gate+1.66),r]]
  return spans.filter(([a,c])=>c-a>.58).sort(([a,b],[x,y])=>y-x-(b-a))
}

function windscreen(st:Station,b:Batch,gl:Batch,p:Props,d:GermanStation,z:number,w:number,half:number,surface:number,h:number,tint:number){
  const spans=windbreaks(d,z,half),k=Math.sign(z),back=z+k*(w*.5-.34)
  const top=surface+h,warm=house(st,d),timber=warm.halfTimber
  const trim=timber?wood:warm.brick?0x2d5755:tint
  const timetable=st.country==='DE'?'departures':'timetable'
  const radius=w*.5-.177
  b.box(0,top,z,half*2,.133,radius*2,0xbac4bf)
  if(timber||d.slope===2){
    b.extrudeX(-half,half,[[top+.048,z-radius],[top+.473,z],[top+.048,z+radius]],timber?0x714236:0x485b60)
  }else{
    b.box(0,top+.056,z,half*2+.053,.115,radius*2+.106,trim)
    if(warm.brick)b.box(0,top+.143,z,half*2-.216,.078,radius*2-.132,0x898c86)
  }
  b.box(0,top-.091,z-k*radius,half*2+.07,.209,.147,trim)
  b.box(0,top-.146,z-k*.744,half*2-.51,.122,.178,0xffefc3,-.871)
  p.bulb(0,top-.219,z-k*.744,4.8)
  for(let i=0;i<spans.length;i++){
    const [a,c]=spans[i],n=Math.max(1,Math.round((c-a)/1.788)),l=(c-a)/n
    const ready=timber?wood:steel
    for(let j=0;j<=n;j++){
      const u=a+j*l
      b.box(u,surface+h*.5,back,.093,h,.112,ready,0,false)
      if(j===0||j===n){
        b.beam([u,top-.679,back],[u,top-.095,z-k*.864],.109,trim)
        b.box(u,surface+.155,back,.164,.311,.193,trim,0,false)
      }
    }
    const mid=(a+c)*.5
    // One sheet per bay, with separate metal glazing bars. No post or
    // seat crosses the landing even when the building is centred.
    gl.box(mid,surface+h*.5,back,c-a-.055,h-.268,.041,0x91bdbb)
    b.box(mid,surface+1.324,back,c-a,.071,.056,pale)
    b.box(mid,surface+1.469,back,c-a,.046,.056,trim)
    b.box(mid,surface+.156,back,c-a,.112,.064,ready)
    if(!i&&c-a>1.174){
      const available=c-a-.296,len=Math.min(1.977,available)
      const left=k>0?c:a
      const bench=available>3.59?left-k*(len*.5+.243):mid
      seat(b,bench,surface,back-k*.456,k,len,timber||d.country||warm.brick)
      if(available>3.59){
        const x=k>0?a+.947:c-.947
        cabinet(b,p,timetable,x,surface+1.704,back-k*.133,1.511,1.071,k>0)
      }else if(d.crowd>24&&available>1.37){
        cabinet(b,p,timetable,mid,surface+1.899,back-k*.133,1.24,.853,k>0)
      }
    }else if(st.country==='DE'&&c-a>1.413&&(d.suburban||d.crowd>15)){
      cabinet(b,p,d.suburban?'map':warm.poster,mid,surface+1.675,back-k*.131,1.057,d.suburban?.889:1.481,k>0)
    }
  }
}

// The access stair opens towards -x on positive-z islands. The sign bridge
// carries the roof instead of putting a centre column at the top step.
export function stairPortal(b:Batch,p:Props,z:number,surface:number,height:number,tunnel=false,compact=false,st?:Station){
  const k=Math.sign(z),x=-k*2.738
  b.at(x,surface,z,k*pi*.5,()=>{
    for(const side of [-1,1])b.box(.785*side,height*.5,0,.106,height,.127,steel)
    b.box(0,height-.118,0,1.742,.129,.136,iron)
    const local=st&&st.country!=='DE'?(st.bilingual?'both':st.language==='fr'?'sortie':st.language==='nl'?'uitgang':undefined):undefined
    guide(b,p,local??(tunnel?'tunnel':compact?'exit':'directions'),0,2.693,.093,1.764,local?.505:tunnel?.532:compact?.453:.733)
    b.box(0,3.123,.113,1.945,.086,.239,iron)
  })
}

export function localShelter(b:Batch,gl:Batch,p:Props,st:Station,d:GermanStation,z:number,w:number,surface:number,inside:boolean){
  const sign=boardLocation(st),panels=namePanels(st,z),sub=d.suburban,side=Math.sign(z)
  const outer=sidePlatform(st,z),low=d.compact&&outer
  const len=Math.max(st.deck?12.39:0,Math.min(d.canopy,(sign.x-1.16)*2)),half=len*.5
  const tint=st.country==='NL'?0x144881:st.country==='LU'?0x902843:st.country==='BE'?0x1d546a:sub?0x1d6c5a:d.country?0x4c6266:0x334b62
  const top=surface+4.041,reach=Math.min(w*.5-.133,2.088)
  if(low&&!st.deck){
    const h=half>hallPosition(st)-2.025?3.856:3.131
    windscreen(st,b,gl,p,d,z,w,half,surface,h,tint)
  }else{
    if(inside)stairPortal(b,p,z,surface,4.058,false,d.compact,st)
    const slope=d.country?.214:.348
    for(const k of [-1,1]){
      const edge=z+k*reach
      b.box(0,top+slope,edge,len,.247,.194,tint)
      b.box(0,top+.149,z+k*reach*.386,len,.201,reach*.881,0xa7b7b3)
      gl.face([-half,top,z],[half,top,z],[half,top+slope,edge],[-half,top+slope,edge],0x8cbabb)
      b.box(0,top-.04,z+k*reach*.506,len-.476,.109,.187,0xf7efd1,-.831)
      for(let u=-half+3;u<half;u+=8.2)p.bulb(u,top-.11,z+k*reach*.506,4.21)
    }
    const posts=[st.deck?Math.min(half-.173,5.672):2.992]
    // The repeater moves outboard on a raised platform, past the lift.
    for(let a=Math.max(9.653,hallPosition(st)+2.071);a<half-.349;a+=6.641){
      const n=panels.points.at(-1)!
      // Never plant a canopy column through a station name or its posts.
      if(Math.abs(a-n)<panels.width*.5+.25)continue
      posts.push(a)
    }
    for(const k of [-1,1])for(const a of posts){
      const portal=inside&&k===-side&&a===posts[0]
      const gate=entranceX(d,z)
      let x=portal?k*2.738:a*k
      if(!st.deck&&outer&&Math.abs(x-gate)<1.775){
        // On a short platform the screen is only 5.17 m from the centre.
        // If the outer end of the landing meets it, use the other end.
        const side=x<gate?-1:1,first=gate+side*1.793
        x=Math.abs(Math.abs(first)-hallPosition(st))<2.018?gate-side*1.793:first
      }
      if(!portal){
        b.box(x,surface+2.078,z,.123,4.169,.147,steel)
        b.box(x,surface+.291,z,.278,.567,.266,tint)
      }
      for(const s of [-1,1])b.beam([x,top-.836,z],[x,top+slope-.113,z+s*reach],.123,tint)
    }
  }
  if(inside&&(d.crowd>=91||d.peak>=3)&&!d.compact){
    // A call point uses the canopy post behind the stair, leaving both
    // platform edges and the entrance clear for luggage and wheelchairs.
    const x=side*2.992
    b.box(x,surface+1.003,z,.338,1.879,.349,0xced2c7)
    for(const k of [-1,1]){
      guide(b,p,'help',x,surface+1.71,z+k*.221,.309,.245,k<0)
      b.panel(x,surface+1.228,z+k*.187,.196,.26,iron)
      b.panel(x,surface+1.225,z+k*.202,.115,.121,0xcf3c2d)
    }
  }
  // On a tiny platform the canopy carries all the lighting.
  if(d.length>48)for(const k of [-1,1]){
    const x=k*(d.length/2-1.391)
    b.cylinder(x,surface+2.206,z,.071,4.422,steel,.06)
    b.box(x,surface+4.433,z,1.699,.157,.478,tint)
    b.box(x,surface+4.326,z,1.527,.089,.297,0xfff1cc,-1.25)
    p.bulb(x,surface+4.278,z)
  }
  if(outer&&!low&&d.length>=40){
    const gate=entranceX(d,z),x=Math.abs(gate)>2.847?0:gate?-Math.sign(gate)*1.253:side*2.688
    const span=gate?2.417:1.624
    seat(b,x,surface,z+side*(w*.5-.714),side,span,d.country||!d.suburban)
  }
  if(d.length>=56){
    // Small high-backed seats near the ends, kept outside the board sightline.
    for(const k of [-1,1]){
      const x=k*(d.length/2-3.835)
      b.box(x,surface+.463,z,2.171,.176,.571,0x8b6251)
      for(const a of [-1,1])b.box(x+a*.754,surface+.236,z,.122,.472,.436,iron)
    }
  }
}

