import * as T from 'three'
import { Batch, type Pair, type Pt, shade } from './kit.ts'
import { stock, type Model } from '../data/services.ts'
import { carLength, Simulation, type Train } from '../core/sim.ts'
import type { CameraRig } from '../view/camera.ts'
import { Rng } from '../core/math.ts'
import { Boarding, carriageMat, doorPhase, Entrances } from './boarding.ts'
import { Indicators } from './indicators.ts'

const black=0x15232e,slate=0x455361,glass=0x15324c,white=0xeaf6f5,yellow=0xffbd0b
const belgian=(model:Model)=>['M7','M6','MW41','AM96','AM08'].includes(model)
const luxembourg=(model:Model)=>model==='CFL2400'||model==='KISS'
const claret=0xbb1e38
const inoui=(m:Model)=>m==='TGV'||m==='TGV2N'
const overnight=(m:Model)=>m==='NIGHTJET'||m==='SLEEPER'
const locomotive=(m:Model)=>overnight(m)||m==='EUROCITY'||m==='OUIGO'||m==='DBRE'
const streamline=(m:Model)=>inoui(m)||['ICE','ICNG','ECD','EUROSTAR','PBKA'].includes(m)
function bogie(b:Batch,x:number){
  b.box(x,.55,0,3,.52,2.56,0x23282d)
  for(const s of [-1,1]){
    b.box(x,.53,s*1.31,2.9,.26,.19,0x404548)
    for(const pos of [-.92,.92]){
      b.ring(x+pos,.425,s*.783,.43,.42,0x373639,12)
      b.ring(x+pos,.425,s*.79,.425,.056,0x948a78,12)
      b.ring(x+pos,.425,s*1.414,.207,.19,0x20252a,8)
      b.box(x+pos,.425,s*1.42,.26,.26,.08,0x686960)
    }
    b.box(x,.54,s*1.437,1.1,.125,.085,0x272c34)
  }
}
function windowPane(b:Batch,x:number,y:number,z:number,w:number,h:number,rng:Rng){
  const s=Math.sign(z)
  const glow=rng.chance(.87)?rng.range(.83,1.34):.17
  b.panel(x,y,z,w,h,0x0d202e)
  b.panel(x,y,z+s*.008,w-.08,h-.07,rng.pick([0x19384f,0x203e57,0x1f405a,0x274864]),glow)
  b.panel(x,y+h*.31,z+s*.012,w-.105,h*.145,0x38617b,glow*.92)
  if(rng.chance(.5)){
    const u=x+rng.range(-.2,.2)
    b.panel(u,y-h*.22,z+s*.016,.31,.31,0x1b3042,glow*.15)
    b.panel(u,y+.015,z+s*.018,.198,.23,0x162a3e,glow*.17)
  }
}
function symbol(b:Batch,x:number,y:number,z:number,color:number){
  const m=Math.sign(z)
  for(const s of [-1,1]){
    b.panel(x,y+s*.068,z,.72,.055,color)
    b.beam([x-m*s*.57,y-s*.08,z],[x-m*s*.36,y+s*.068,z],.061,color,.01)
  }
}
function roofGear(b:Batch,top:number,panto:boolean){
  b.box(.32,top+.076,0,3.94,.22,1.62,slate)
  for(let i=-6;i<=6;i++)b.box(.35+.26*i,top+.213,0,.123,.073,1.34,0x75838b)
  b.box(-4.8,top+.069,0,1.76,.16,1.29,0x6c7474)
  if(panto){
    const hi=5.76,mid=(hi+top)*.5
    for(const z of [-.53,.53]){
      b.cylinder(4.11,top+.12,z,.12,.24,0x433433)
      b.beam([4.12,top+.23,z],[5.44,mid,z],.073,0x393b3d)
      b.beam([5.44,mid,z],[3.79,hi,z*.62],.066,0x393b3d)
    }
    b.box(3.8,hi+.07,0,.19,.126,2.06,0x303439)
    for(const k of [-1,1])b.beam([3.8,hi+.07,1*k],[3.8,hi-.23,1.28*k],.062,black)
  }
}
function nose(b:Batch,model:Model,cut:number,top:number,tail:boolean,gates:Entrances){
  const data=stock[model],body=data.body
  const ice=model==='ICE',sng=['SNG','SLT','FLIRT','FLIRT3','LINT','GTW','RR','RRA','DB','QBUZZ','VIAS','EUROBAHN'].includes(model)
  const be=belgian(model),lu=luxembourg(model)
  const angular=locomotive(model)||['ICM','DDZ','AM96','MW41','M6','TER2N'].includes(model)
  const long=streamline(model)
  const face=model==='EUROSTAR'||be||model==='EUROCITY'?0xffcb12:lu?claret:sng||model==='PBKA'||inoui(model)?data.band:body
  const shape:[number,number,number,number][]=[
    [.54,8.23,1.16,black],[.86,8.47,1.37,face],[1.37,8.42,1.5,face],
    [1.88,8.29,1.526,face],[2.25,long?7.82:8.1,1.52,face],
    [2.42,long?7.55:8.05,1.48,black],[3.29,long?6.33:angular?7.89:7.38,1.36,0x10273a],
    [3.5,long?6.05:angular?7.84:7.19,1.28,0x203f58],
    [top-.18,long?5.85:angular?7.56:6.82,1.17,be?black:face],[top,long?5.7:angular?7.44:6.68,.96,slate],
  ]
  const outline=(j:number,k:number):Pt=>{
    const [y,x,w]=shape[j]
    const ix=Math.abs(k)
    const u=ix===0?0:ix===1?.59:ix===2?.88:ix===3?1:1
    const curve=ix===0?0:ix===1?.035:ix===2?.146:ix===3?.374:1
    return [x+(cut-x)*curve,y,Math.sign(k)*u*w]
  }
  for(let j=0;j<shape.length-1;j++)for(let k=-4;k<4;k++){
    const screen=j===5||j===6
    const lab=screen?0x142536:shape[j][3]
    const begin=b.v.length/3
    b.face(outline(j,k),outline(j+1,k),outline(j+1,k+1),outline(j,k+1),lab)
    if(screen)gates.slides.push([begin,b.v.length/3,3])
  }
  const end=shape.length-1
  for(let k=-4;k<4;k++)b.face([cut,top,0],outline(end,k+1),outline(end,k),null,slate)
  const center=(i:number):Pt=>{const a=outline(i,0);return [a[0]+.03,a[1],0]}
  if(!ice)b.beam(center(5),center(7),.054,0x08131c)
  for(const s of [-1,1]){
    b.orb(8.291,1.57,s*.908,.139,.192,.366,0x293339,9,5)
    b.orb(8.415,1.58,s*.882,.052,.121,.154,0x7f8580,8,4)
    b.orb(8.46,1.58,s*.882,.034,.087,.122,tail?0xff1a13:0xfffee5,8,4,-2.14)
    b.orb(8.396,1.551,s*1.104,.048,.047,.052,tail?0xff3930:0xffdb70,6,3,-.78)
    const a=center(5),v=center(6)
    a[2]=.124*s;v[2]=.859*s
    a[0]+=.034;v[0]+=.034
    b.beam(a,v,.023,0x11161a)
    b.beam([a[0]-.099,a[1]+.161,s*.27],v,.048,0x16242a,.026)
    for(const boundary of [5,7]){
      for(let j=0;j<3;j++)b.beam(outline(boundary,s*j),outline(boundary,s*(j+1)),.062,black)
    }
    b.beam(outline(5,3*s),outline(7,3*s),.084,black)
    b.beam([8.473,1.139,.43*s],[8.207,1.139,1.234*s],.038,shade(face,.57))
    b.box(8.402,.913,s*.567,.183,.102,.195,black)
    for(let j=0;j<3;j++)b.box(8.499,.874+j*.039,s*.567,.023,.014,.086,0xa1aa9d)
    b.box(8.473,.672,s*.299,.132,.051,.165,0xffc43c)
    b.beam([8.379,.766,.391*s],[8.463,.569,.498*s],.047,0x2b363c)
    b.beam([8.463,.569,.498*s],[8.441,.529,.665*s],.047,0x313a45)
    b.beam([8.441,.529,.665*s],[8.311,.827,.823*s],.047,0x262b31)
  }
  b.box(8.46,.91,0,.196,.414,.672,0x252c32)
  b.box(8.524,.898,0,.2,.252,.499,0x575957)
  b.box(8.621,.861,0,.044,.101,.363,0x2a3338)
  b.orb(8.638,.927,.131,.042,.065,.078,0xa3a490,7,4)
  if(model!=='ICM')b.box(8.433,1.881,0,.124,.161,.478,0x193143)
  const roofFront=shape[8][1]
  gates.roof=roofFront
  if(model!=='ICM'){
    b.box(roofFront+.139,top-.284,0,.342,.307,1.59,black)
    b.box(roofFront+.319,top-.104,0,.193,.059,1.693,slate)
    if(model!=='M7'&&!lu){
      b.box(roofFront+.323,top-.492,0,.061,.112,.298,black)
      if(!tail)b.box(roofFront+.359,top-.495,0,.037,.073,.214,0xfff8dc,-1.481)
    }
  }
  if(model==='ICM'){
    b.box(7.895,1.83,0,.985,1.85,1.1,0x273748)
    b.box(8.46,1.72,0,.22,1.52,.96,0x313d41)
    b.box(6.33,4.13,0,2.63,.55,2.51,yellow)
    b.box(7.663,3.838,0,.19,.47,2.14,glass)
    b.box(7.692,4.22,0,.245,.307,1.575,black)
  }
  // AM96 gangway front. The heavy black surround folds aside when units couple.
  if(model==='AM96'){
    for(const k of [-1,1]){
      b.beam([8.4,1.23,k*1.219],[7.874,3.44,k*1.207],.221,0x262b30,.274)
      b.beam([8.38,1.35,k*.512],[7.938,3.44,k*.514],.083,0x292c30,.089)
    }
    b.box(7.897,3.49,0,.248,.25,2.53,0x282c30)
    b.box(8.45,1.17,0,.183,.195,2.516,0x282c30)
    b.box(8.441,1.843,0,.086,.941,.856,0xf5bb25)
  }
  if(be||lu){
    for(const s of [-1,1]){
      const v=s*1.459
      b.beam([cut,2.089,v],[7.97,1.317,s*1.223],.33,be?data.band:black,.099)
    }
    if(model==='M7'||lu){
      b.box(6.259,top+.033,0,.792,.213,1.76,slate)
      b.box(6.68,top+.079,0,.046,.098,.45,0xfff8d1,-1.2)
    }
  }
}
function operatorMark(b:Batch,x:number,y:number,z:number,belgianMark:boolean){
  const s=Math.sign(z)
  if(belgianMark){
    for(let i=0;i<18;i++){
      const a=Math.PI*i/9,d=Math.PI*(i+1)/9
      const at=(t:number):Pt=>[x+.439*Math.cos(t),y+.216*Math.sin(t),z]
      b.beam(at(a),at(d),.032,white,.027)
    }
    b.panel(x-.095*s,y,z,.042,.255,white)
    for(const k of [-1,1])b.ring(x+.035*s,y+.064*k,z+.004*s,.084,.038,white,9)
  }else{
    for(let i=0;i<3;i++)b.beam([x-.45+i*.273,y-.09,z],[x-.11+i*.273,y+.098,z],.073,white,.034)
  }
}
function freight(b:Batch,locomotive:boolean,tail:boolean,n:number){
  b.box(0,.96,0,16.67,.32,2.75,0x5a4540)
  if(locomotive){
    b.box(0,2.33,0,15.55,2.91,2.94,0xc43832)
    b.box(0,3.83,0,14.86,.24,2.76,slate)
    for(const s of [-1,1]){
      b.box(7.82*s,2.98,0,.15,.91,2.57,glass, .07)
      b.box(7.82*s,1.43,0,.15,.37,2.95,white)
      for(const k of [-1,1])b.box(7.93*s,1.27,k,.11,.196,.22,tail?0xff2e1f:0xffebc4,-2)
      b.box(0,2.41,s*1.49,9.28,1.72,.126,0x424951)
      for(let j=-5;j<=5;j++)b.box(0,2.41+j*.129,s*1.57,9.21,.052,.07,0x727473)
    }
    roofGear(b,4,true)
  }else{
    const colors=[0x388488,0xb94832,0x35517c,0xe2aa3a,0x99a59e]
    for(const s of [-1,1]){
      const color=colors[(n+(s===1?0:2))%colors.length]
      b.box(4*s,2.44,0,7.76,2.62,2.57,color)
      for(const k of [-1,1]){
        for(let i=-8;i<=8;i++)b.box(4*s+i*.426,2.44,k*1.31,.106,2.44,.071,shade(color,1.17))
        b.panel(4*s-.77,3.17,k*1.37,2.77,.37,0xdcd7c3)
      }
    }
  }
}
// A full power car on both ends of a TGV and PBKA. Push–pull sets
// have one locomotive and a driving trailer. No passengers board a motor.
function motor(b:Batch,m:Model,front:number,top:number,tail:boolean,gates:Entrances){
  const french=inoui(m),red=m==='PBKA',ec=m==='EUROCITY',db=m==='DBRE'
  const skin=m==='NIGHTJET'?0xb6293c:m==='SLEEPER'?0x1b5556:red?0x9e2447:ec?0x264970:stock[m].body
  const length=front+8.454,mid=front-length/2
  const band=overnight(m)?0xffd490:french?0xc32948:red?0xdfd6ca:ec?yellow:db?white:0x405282
  b.extrudeX(-8.454,front,[[.78,1.3],[1.1,1.54],[top-.58,1.54],[top-.2,1.29],[top,.78],
    [top,-.78],[top-.2,-1.29],[top-.58,-1.54],[1.1,-1.54],[.78,-1.3]],skin)
  b.box(mid,.873,0,length,.392,2.64,0x3b4655)
  b.box(mid,top-.08,0,length,.17,1.78,slate)
  b.box(-8.5,2.129,0,.34,2.93,2.61,black)
  for(const sign of [-1,1]){
    const z=1.558*sign,delta=.012*sign
    b.panel(mid,1.233,z,length,.172,band)
    b.panel(mid,3.334,z,length,.073,band)
    b.panel(front-.49,2.977,z,.943,.704,glass)
    b.panel(front-1.514,2.162,z,.815,2.19,french?claret:shade(skin,.91))
    b.panel(front-1.514,2.829,z+delta,.54,.717,glass)
    b.panel(front-1.24,1.797,z+delta,.06,.32,white)
    for(const h of [1.51,1.698,1.88])b.panel(front-1.599,h,z+delta,.5,.04,slate)
    for(let i=0;i<3;i++){
      const x=-6.771+i*2.174
      b.panel(x,2.614,z,2.085,.998,0x25364d)
      for(let j=0;j<7;j++)b.panel(x,2.202+j*.134,z+delta,2.063,.052,0x607083)
      b.panel(x,1.754,z,1.91,.26,shade(skin,.7))
    }
    const x=front-3.23
    b.panel(x,2.523,z,1.66,.557,french?claret:ec?yellow:white)
    for(let i=-1;i<=1;i++)b.beam([x-.163+i*.378,2.387,z+delta],[x+.12+i*.378,2.673,z+delta],.103,french?white:skin,.027)
    b.panel(mid+2.15,stock[m].deck?2.411:3.274,z+delta,2.154,.283,black)
  }
  nose(b,m,front,top,tail,gates)
  roofGear(b,top,true)
}
function coach(model:Model,part:number,electric:boolean,gates:Entrances) {
  const d=stock[model],head=part===1||part===2,tail=part===2
  const be=belgian(model),lu=luxembourg(model),ter=model==='TER2N'
  const b=new Batch(),rng=new Rng(model+part)
  const length=carLength-.31,back=-length*.5
  const width=1.545,deck=d.deck,ice=model==='ICE',long=streamline(model)
  const powered=head&&(inoui(model)||model==='PBKA'||locomotive(model)&&!tail)
  const top=powered?3.977:deck?4.52:model==='ICM'?4.06:3.898,front=head?(long?5.34:model==='ICM'?7.0:6.38):length*.5
  gates.front=front;gates.top=top
  if(model==='CARGO')freight(b,head,tail,part)
  else if(powered)motor(b,model,front,top,tail,gates)
  else{
    const section:Pair[]=[[.79,width-.2],[1.06,width],[top-.68,width],[top-.22,width-.22],[top-.07,width-.52],[top,.77],[top,-.77],[top-.07,-width+.52],[top-.22,-width+.22],[top-.68,-width],[1.06,-width],[.79,-width+.2]]
    b.extrudeX(back,front,section,d.body)
    const centre=(front+back)/2,span=front-back
    b.box(centre,.81,0,span,.44,2.78,0x394350)
    b.box(centre,top-.105,0,span,.191,1.954,0x596474)
    b.box(0,.6,0,7.8,.49,2.18,0x424e56)
    const access=model==='NIGHTJET'?0xb43442:model==='SLEEPER'?0x357577:inoui(model)||model==='EUROCITY'?0xc72c48:be?0xcc3435:lu||model==='DBRE'?0xebecdf:
      model==='EUROBAHN'||model==='VIAS'?0xedb523:ter?0x3d70a8:ice?0xf3f1e7:deck||model==='ICM'?d.body:(model==='SNG'||model==='SLT'||model==='EUROSTAR'?yellow:d.band)
    for(const s of [-1,1]){
      const z=s*(width+.012)
      if(deck&&(be||lu||ter)){
        for(const h of [1.808,3.18])b.panel(centre,h,z,span,lu?1.071:1.017,lu?0x313944:0x253d54)
        b.panel(centre,2.421,z+s*.009,span,.424,d.band)
        b.panel(centre,1.155,z+s*.006,span,.273,d.band)
        b.panel(centre,3.748,z+s*.007,span,.149,model==='M6'?0xe2bf24:d.band)
        if(lu){
          b.box(centre,top-.135,s*.74,span,.179,.71,claret)
          if(head)b.panel(front-1.059,2.324,z+s*.018,2.114,2.791,claret)
        }
      }else if(deck){
        b.panel(centre,2.553,z,span,2.39,d.band)
        b.panel(centre,2.408,z+s*.012,span,.127,shade(d.band,1.4))
      }else{
        b.panel(centre,2.45,z,span,1.32,ice||be?0x303e50:d.band)
        if(be){
          b.panel(centre,3.168,z+s*.011,span,.079,model==='MW41'?0xd1262b:0x1c4d8c)
          b.panel(centre,1.46,z+s*.011,span,.109,0x1c4d8c)
          if(head)b.panel(front-.31,1.491,z+s*.022,.618,.95,yellow)
        }
        if(ice)b.panel(centre,1.47,z,span,.182,0xe32737)
        else if(d.body!==yellow)b.panel(centre,1.27,z,span,.21,d.band)
      }
      if(overnight(model)){
        const ink=model==='NIGHTJET'?0xdb5963:0xf4c065
        b.panel(centre,1.304,z+s*.042,span,.12,ink)
        b.panel(centre,3.144,z+s*.04,span,.055,ink)
        if(model==='NIGHTJET')for(let i=0;i<21;i++){
          const x=centre-4.995+i*.5,h=1.542+.164*Math.sin(i*1.65),d=i%3===0?.108:.043
          b.panel(x,h,z+s*.066,d,d*.46,0xf8dfaa)
          if(i%3===0)b.panel(x,h,z+s*.066,d*.46,d*1.54,0xfffceb)
        }
      }
      if(inoui(model)||model==='VIAS'||model==='EUROBAHN'||model==='DBRE'||model==='EUROCITY'){
        const colour=inoui(model)?0xba2549:model==='DBRE'?white:model==='EUROCITY'?0x2767a2:0xf2b72c
        b.panel(centre,1.239,z+s*.032,span,.14,colour)
        b.panel(centre,deck?3.76:3.182,z+s*.032,span,.083,colour)
        if(model==='VIAS')b.panel(centre,1.521,z+s*.041,span,.307,0x6ebdc5)
      }
      b.panel(centre,1.038,z+s*.01,span,.118,deck?d.body:slate)
      const left=back+1.6,right=front-1.37
      const count=Math.round((right-left-1.18)/1.475)
      const step=(right-left-1.56)/count
      for(let j=0;j<count;j++){
        const x=left+.78+step*(j+.5)
        const begin=b.v.length/3
        if(deck){
          windowPane(b,x,1.793,z+s*.025,step-.178,.68,rng)
          windowPane(b,x,3.18,z+s*.025,step-.178,.826,rng)
        }else if(overnight(model)){
          windowPane(b,x,2.47,z+s*.026,step-.35,.918,rng)
          const cloth=j%4===2?.878:j%3===1?.522:.115
          b.panel(x,2.925-cloth*.5,z+s*.055,step-.336,cloth,model==='NIGHTJET'?0x79778a:0xa19476)
          b.panel(x,2.904-cloth,z+s*.06,step-.311,.042,0xe2c99d)
        }else windowPane(b,x,2.47,z+s*.026,step-.137,1.058,rng)
        gates.slides.push([begin,b.v.length/3,3])
      }
      for(const x of [left,right]){
        gates.build(b,x,z+s*.063,access,deck)
        const xu=x+(x<centre?1:-1)*.989
        b.panel(xu,2.589,z+s*.071,.049,.282,white)
        b.panel(xu,2.713,z+s*.075,.124,.041,white)
        if(deck)b.panel(x,3.586,z+s*.045,1.7,.596,d.body)
      }
      if(be||lu){
        if(!deck)b.panel(centre,1.52,z+s*.032,1.47,.474,d.band)
        operatorMark(b,centre,deck?2.41:1.52,z+s*.056,be)
      }else if(overnight(model)||inoui(model)||model==='PBKA'||model==='DBRE'||model==='DB'||model==='OUIGO'||model==='VIAS'||model==='EUROBAHN'||model==='EUROCITY'||ice||model==='EUROSTAR'||ter){
        const h=deck?2.406:1.545,ink=motorInk(model)
        b.panel(centre,h,z+s*.057,1.02,.35,ink)
        for(let j=-1;j<2;j++)b.panel(centre+j*.22,h,z+s*.069,.099,.18,white)
      }else symbol(b,centre,deck?2.408:1.56,z+s*.05,deck?white:d.band)
      b.panel(centre+2.15,deck?2.411:3.274,z+s*.045,2.154,.283,black)
      if(deck&&!be&&!lu)b.panel(centre,3.768,z+s*.05,span,.063,d.body)
    }
    if(head)nose(b,model,front,top,tail,gates)
    else b.box(8.5,2.129,0,.34,2.93,2.61,black)
    b.box(-8.5,2.129,0,.34,2.93,2.61,black)
    roofGear(b,top,electric&&!inoui(model)&&!locomotive(model)&&model!=='PBKA'&&(part===0||part===1&&d.cars<3))
  }
  bogie(b,-5.7);bogie(b,5.5)
  return b.geometry(true)
}
function motorInk(m:Model){return inoui(m)||m==='DB'||m==='ICE'||m==='DBRE'?0xc42045:stock[m].band}
type SetPiece={mesh:T.InstancedMesh,n:number,opening:T.InstancedBufferAttribute,gates:Entrances}
export class RollingStock {
  group=new T.Group()
  store=new Map<string,SetPiece>()
  boarding=new Boarding(this.group)
  indicators=new Indicators(this.group)
  seen:Train[]=[]
  private view=new T.Frustum()
  private matrix=new T.Matrix4()
  private bounds=new T.Sphere(new T.Vector3(),57)
  constructor(scene:T.Scene) {
    scene.add(this.group)
  }
  private template(model:Model,part:number,electric:boolean){
    const key=model+part+(electric?'e':'d')
    let result=this.store.get(key)
    if(!result){
      const gates=new Entrances(),g=coach(model,part,electric,gates)
      const mesh=new T.InstancedMesh(g,carriageMat,84)
      const opening=gates.attach(g,84)
      mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
      result={mesh,n:0,gates,opening}
      this.store.set(key,result);this.group.add(mesh)
    }
    return result
  }
  update(sim:Simulation,rig:CameraRig){
    const hide=rig.distance>750
    this.seen.length=0
    this.group.visible=!hide
    if(hide)return
    this.boarding.begin()
    this.indicators.begin()
    const camera=rig.camera
    this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const o of this.store.values())o.n=0
    const center=rig.center,matrix=new T.Matrix4(),rot=new T.Matrix4()
    for(const t of sim.trains){
      if(t.hidden)continue
      const p=t.pose()
      const distance=(p.x-center.x)**2+(p.z-center.z)**2
      if(distance>800**2)continue
      const fromSeat=rig.inside&&t===rig.train
      const opening=doorPhase(t,sim)
      if(!fromSeat)this.seen.push(t)
      else if(!opening)continue
      this.bounds.center.set(p.x,p.y+2.4,p.z)
      if(distance>Math.max(165,rig.distance*.94)**2&&!this.view.intersectsSphere(this.bounds))continue
      const row=!fromSeat&&t.model!=='CARGO'&&distance<267**2&&rig.distance<301?this.indicators.row(t):-1
      const count=t.stock.cars
      for(let j=0;j<count;j++){
        const tail=j===count-1,part=j===0?1:tail?2:t.model==='CARGO'?j+3:0
        const piece=this.template(t.model,part,t.line.electric)
        if(piece.n>=piece.mesh.instanceMatrix.count)continue
        const s=(count*.5-.5-j)*carLength
        if(opening&&distance<246**2&&rig.distance<340)this.boarding.add(t,sim,j,s,tail,piece.gates.locations)
        if(fromSeat)continue
        piece.opening.setX(piece.n,tail?-opening:opening)
        const f=t.pose(s+5.75),b=t.pose(s-5.75)
        matrix.makeRotationY(-Math.atan2(f.z-b.z,f.x-b.x))
        matrix.multiply(rot.makeRotationZ(Math.atan((f.y-b.y)/11.5)))
        if(tail)matrix.multiply(rot.makeRotationY(Math.PI))
        matrix.setPosition((f.x+b.x)*.5,(f.y+b.y)*.5+.017,(f.z+b.z)*.5)
        piece.mesh.setMatrixAt(piece.n++,matrix)
        if(row>=0){
          const g=piece.gates
          this.indicators.add(t,row,matrix,part,g.front,g.top,g.roof)
        }
      }
    }
    this.boarding.end()
    this.indicators.end()
    for(const o of this.store.values()){
      o.mesh.count=o.n;o.mesh.visible=o.n>0
      if(o.n){o.mesh.instanceMatrix.needsUpdate=true;o.opening.needsUpdate=true}
    }
  }
}

