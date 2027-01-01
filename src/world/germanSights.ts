import type {Station} from '../core/network.ts'
import {Batch,placard,labelTexture,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {lindau} from './lindau.ts'
import {ruhrMuseum,bergbau,landschaft,wolfsburg} from './industry.ts'
import {landmarks} from './sightSites.ts'
import {CurtainWall} from './curtainWall.ts'

const pi=Math.PI,brick=0x9e4d38,slate=0x36404a,teal=0x408077,stone=0xc5ad88,cream=0xe4d3ae
const white=0xe6e3d7,gold=0xd8ad53,soot=0x2e3231,red=0xa54127
type Place={b:Batch,p:Props,full:boolean}
function tier(b:Batch,x:number,z:number,y:number,lo:number,h:number,hi:number,c:number,n=16){
  b.cylinder(x,y+h/2,z,lo,h,c,hi,n)
}
function spire(b:Batch,x:number,z:number,y:number,r:number,h:number,c:number){
  tier(b,x,z,y,r,.417,r*1.026,soot)
  tier(b,x,z,y+.4,r*1.045,h*.186,r*.652,c)
  tier(b,x,z,y+.4+h*.186,r*.652,h*.814,.066,c)
  b.orb(x,y+h+.511,z,.206,.306,.206,gold,6,5)
}
function arch(b:Batch,x:number,y:number,z:number,r:number,top:number,depth:number,col:number){
  const at=(k:number,v:number,h?:number):Pt=>[x+r*Math.cos(pi*k/12),h??y+r*Math.sin(pi*k/12),z+v*depth*.5]
  for(let i=0;i<12;i++){
    b.face(at(i,-1),at(i+1,-1),at(i+1,1),at(i,1),col)
    for(const s of [-1,1]){
      b.face(at(i,s),at(i+1,s),at(i+1,s,top),at(i,s,top),col)
      b.beam(at(i,s),at(i+1,s),.216,stone)
    }
  }
  b.box(x,top,z,r*2+.208,.159,depth+.07,stone)
}
function lettering(d:Place,text:string,x:number,y:number,z:number,w:number,h:number,color='#fff3cc',angle=0){
  if(!d.full)return
  const face=labelTexture(1024,128,g=>{
    g.fillStyle=color;g.font='bold 98px Georgia';g.textAlign='center'
    g.fillText(text,512,97,1000)
  })
  placard(d.p.root,face,...d.b.transform(x,y,z),w,h,angle)
}
function people(d:Place,x:number,z:number,h:number,w:number,n:number){
  if(!d.full)return
  for(let i=0;i<n;i++){
    const a=i*1.681
    d.p.person(...d.b.transform(x+w*(i/n-.5),h,z+Math.cos(a)*1.184),a)
  }
}
function avenue(d:Place,z:number,w:number,n:number,y=0){
  const {b,p}=d
  for(let j=0;j<n;j++){
    const x=w*(j/(n-1)-.5)
    b.box(x,y+.217,z,3.188,.392,2.907,0x888577)
    b.box(x,y+.416,z,2.75,.091,2.49,0x749157)
    if(d.full)p.tree(...b.transform(x,y+.401,z),5.822+(j%3)*.728,'park')
    else b.orb(x,y+3.191,z,2.281,3.233,2.284,0x609048,5,4)
  }
}

// Holstentor. The two unequal roofs stand forward of the stepped gable.
// Build the passage as a real opening, with bands of glazed brick.
function holsten(d:Place){
  const {b,full}=d
  b.box(0,-.241,0,56.51,.86,54.71,0x92a759)
  b.slab(0,.192,25.353,56.51,3.94,0xc7beab)
  for(const k of [-1,1])b.slab(k*27.3,.201,.01,1.97,54.48,0xbda984)
  b.box(0,.159,0,8.24,.138,55.812,0xc5bfa7)
  for(const k of [-1,1]){
    b.at(0,0,k*17,.144*k,()=>b.slab(0,.239,0,55,.912,0xc4b39c))
    const x=k*9.46,h=18.721+k*.273
    b.box(k*5.852,5.083,-1.491,5.901,10.191,9.45,brick)
    tier(b,x,.716,0,5.11,h,4.826,brick)
    for(const z of [2.61,7.11,12.179,16.698]){
      tier(b,x,.716,z,5.051,.629,5.073,0x423f36)
      tier(b,x,.716,z+.129,5.084,.318,5.072,0xaf743e)
    }
    if(full)for(let j=-4;j<=4;j++)b.at(x,0,.716,j*pi/7,()=>{
      for(let i=0;i<3;i++){
        const v=4.111+4.63*i
        b.box(0,v,5.012-i*.066,.879,1.623,.21,0x422f2b)
        b.box(0,v+.052,5.147-i*.066,.416,1.295,.197,0x202524,j%3===2?.51:.052)
      }
      b.box(0,h-.924,4.801,.438,1.81,.369,0x784130)
    })
    spire(b,x,.716,h,5.412,14.518,teal)
    b.cylinder(x,h+15.92,.716,.057,2.31,soot)
    b.box(x+.712,h+16.44,.716,1.437,.603,.112,gold)
    for(let j=0;j<6;j++){
      const u=4.24-j*.777
      b.box(x+k*u,1.34,-6.73-j*1.996,.675,2.68,2.225,brick)
    }
  }
  arch(b,0,4.251,-1.491,2.987,8.116,9.45,brick)
  b.box(0,12.785,-1.491,13.085,9.366,9.45,brick)
  for(let i=0;i<6;i++){
    const w=12.79-i*2.017
    b.box(0,18.188+i*1.531,-1.491,w,1.612,9.459,brick)
    b.box(0,19.017+i*1.531,-1.491,w+.231,.171,9.731,0x7a4634)
  }
  for(let i=-3;i<=3;i++){
    const h=6.722-Math.abs(i)*1.575
    b.box(i*1.529,18.537+h*.5,3.337,.812,h,.211,0xd8caba)
    b.box(i*1.529,18.466+h*.5,3.468,.44,h-.325,.103,0x343333)
    b.box(i*1.336,14.701,3.325,.624,2.245,.168,0x432f27)
  }
  for(const x of [-4.3,4.3])b.box(x,4.19,3.365,2.56,8.48,.306,0x7f3c2e)
  b.box(0,10.592,3.382,10.12,3.504,.387,0xd0b18c)
  b.box(0,10.64,3.628,9.547,3.056,.154,0x57453a)
  lettering(d,'CONCORDIA DOMI',0,11.375,3.712,8.78,1.196)
  lettering(d,'FORIS PAX',0,9.932,3.712,6.001,1.196)
  avenue(d,-23,44,8,.171)
  people(d,-.4,9.6,.223,7.29,7)
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const u=side*(8+j*2.7)
    b.box(u,.568,16.11,1.696,.71,4.348,0x527738)
    for(let f=0;f<6;f++)b.orb(u,1.014,14.456+.63*f,.631,.436,.528,f%2?0xf7c541:0xdf5c42,5,3)
  }
}

// Hamburg. Two different outlines: brick Kaispeicher below a public
// terrace, then a concert hall of bowed panes and a scalloped skyline.
function elbe(d:Place,w?:Batch){
  const {b,p,full}=d
  const [x,z]=landmarks.DHHB
  // The mouth of the basin tapers into the surveyed Elbe. Lower its
  // outer edge to the sea plane once the shore is behind the quay.
  const apron=(surface:Batch,tone:number)=>{
    const low:Pt=[-41,.115,-3.1],high:Pt=[40,.115,-3.1]
    const m:Pt=[40,.115,25],n:Pt=[-41,.115,46]
    surface.face(n,m,high,low,tone)
    surface.face([-41,-.477,81],[40,-.477,36],m,n,tone)
  }
  if(w){
    w.at(x,0,z,0,()=>apron(w,0xffffff))
    p.boat(x-38,x+38,z+24,.178,0,false,1)
  }else apron(b,0x4c98a8)
  for(const k of [-1,1]){
    const u=k*41.136,edge=k>0?25.4:68.631
    b.box(u,.304,(edge-3)*.5,.672,1.118,edge+3.22,0x86644b)
    b.box(u,.896,(edge-3)*.5,.79,.14,edge+3.484,0xdbc4a5)
    for(let j=-1;j<edge;j+=5.229){
      b.box(u-k*.343,.208,j,.271,1.691,.352,0x625344)
      b.box(u-k*.343,1.103,j,.294,.174,.381,0xe8dbcf)
    }
  }
  b.box(0,.036,-18.819,82.4,.503,32,0xa88769)
  b.box(0,.298,-18.558,82.746,.179,31.789,0xbeb2a5)
  b.box(-39.54,.039,26.456,3.47,.661,61.447,0x918777)
  for(let i=0;i<4;i++){
    b.box(29.683,.241-i*.092,6.1+i*1.391,5.53,.544,1.716,0x6b5e4a)
  }
  b.box(30.662,.264,12.117,13.462,.441,2.367,0xbba47e)
  for(let i=-1;i<=1;i++)b.box(30.621+i*5.83,.6,12.482,.431,1.967,.477,soot)
  for(let r=0;r<5;r++)b.box(30,.246,-2.189+r*1.597,3.512,.33,2.122,stone)
  for(const k of [-1,1]){
    const u=31.542*k
    b.box(u,.581,-14.167,7.49,.63,9.375,0x8d8776)
    b.box(u,.882,-14.167,7.244,.131,8.873,0x466142)
    if(full)for(const s of [-1,1])p.tree(...b.transform(u,.993,-14.167+s*2.759),6.311,'park')
  }
  b.box(-6,.051,-8.721,62,.565,44.15,0x948e85)
  b.box(-6,.36,-8.721,61.63,.102,43.795,0xbcb4a8)
  b.box(-4,7.63,-5,48.16,14.524,23.049,0x8b402d)
  const corners=[[20,6.54,33.5],[-28,6.54,44.9],[-28,-16.54,31.6],[20,-16.54,40.4]]
  const cw=new CurtainWall(b,full)
  // The glass batch uses world-of-station coordinates. Ribs and edge
  // trims go through the district batch (which already has the offset).
  const [ox,oy,oz]=b.transform(0,0,0)
  const draw=()=>{
    for(let j=0;j<4;j++){
      const [ax,az,ah]=corners[j],[bx,bz,bh]=corners[(j+1)%4]
      const len=Math.hypot(ax-bx,az-bz),n=full?Math.round(len/1.61):8
      const rise=(f:number)=>ah+(bh-ah)*f-(j%2?7.02:9.718)*Math.sin(f*pi)**.69+
        (j%2?0:5.705*Math.sin(pi*f)*Math.cos((f-.5)*pi*4))
      const point=(i:number,h?:number,bump=0):Pt=>[ax+(bx-ax)*i/n+(bz-az)*bump/len,
        h??rise(i/n),az+(bz-az)*i/n-(bx-ax)*bump/len]
      for(let i=0;i<n;i++){
        const a=point(i),c=point(i+1)
        b.face(a,c,[-3.7,24.68,-4.98],null,0xc4cccf)
        b.beam(a,c,.341,white)
        if(full){
          const strips=[17.352,21.36,25.46,29.155,32.621,36.61,40.624,45.14]
          for(let q=0;q<strips.length-1;q++){
            const y=strips[q]
            if(y>=Math.max(a[1],c[1]))break
            const v=(pos:number,at:number,m=0)=>point(pos,Math.min(rise(pos/n),at),m)
            const c0=(i+j+q*7)%9===4
            const tone=[0x527993,0x496e87,0x7196a6,0x87adba,0x446983][(i+2*q*j+q)%5]
            const cap=strips[q+1],lit=(i+q*31)%17===5?.722:.06
            if(!c0)cw.glass.face(v(i,y),v(i+1,y),v(i+1,cap),v(i,cap),tone,lit)
            else{
              const m=i+.5
              cw.glass.face(v(i,y),v(m,y,.278),v(m,cap,.278),v(i,cap),tone,lit)
              cw.glass.face(v(m,y,.278),v(i+1,y),v(i+1,cap),v(m,cap,.278),0x93b2be,lit)
            }
            b.beam(v(i,y),v(i+1,y),.069,0x647f8c)
          }
          b.beam(point(i,17.356),a,.067,0x94a4a8)
          if(i%3===1){
            b.beam(point(i,.467,.071),point(i,14.279,.071),.171,0x6b3429)
            for(let r=0;r<5;r++)b.beam(point(i+.18,2.618+2.466*r,.116),point(i+.81,2.618+2.466*r,.116),.61,0x30343a)
          }
          if(i%2===1)b.beam(point(i,15.128,-.591),point(i,17.402,-.59),.273,0xd6e5e3)
        }else b.face(point(i,17),point(i+1,17),c,a,0x7696a6)
      }
    }
  }
  if(full){cw.glass.at(ox,oy,oz,0,draw);cw.add(p.root)}
  else draw()
  b.box(-4,15.058,-5,48.39,.502,23.349,0xd2c3b6)
  b.box(-4,16.229,-5,45.595,2.047,20.215,0x416071,.402)
  b.box(-4,17.204,-5,48.597,.422,23.687,white,.12)
  b.box(-4,17.005,6.842,48.51,.137,.135,0xffdaa5,-1.08)
  for(let i=-7;i<=5;i++)b.box(i*3.449,.833,12.955,.47,.804,.59,0x645442)
  for(const k of [-1,1]){
    const u=-4+k*15.692
    b.box(u,4.234,6.821,1.317,7.875,.716,0x48423e)
    b.beam([u,7.28,6.814],[u,10.67,13.49],.716,slate)
    b.beam([u,13.261,6.814],[u,10.67,13.49],.081,slate)
    b.beam([u,10.67,13.49],[u,7.411,13.49],.079,slate)
  }
  avenue(d,-26,45,10,.422);people(d,-3,10,.413,40,18)
}

// Ostkreuz: the glazed clinker shaft supports the tank inside the roof.
function waterTower(d:Place){
  const {b,full}=d
  b.box(0,-.092,0,58.12,.382,50.761,0x8b9d61)
  b.box(0,-.174,0,21.4,.734,24.5,0x828975)
  b.slab(0,.119,0,4.026,50.819,0xb89b79)
  for(const s of [-1,1]){
    b.slab(0,.124,14.127*s,57.72,3.413,0xc6b598)
    b.slab(13.23*s,.129,0,3.523,38.739,0xbbaa8e)
    if(!full)continue
    for(let i=-3;i<=3;i++){
      const x=s*(21.142+1.465*Math.sin(i*3.17)),z=i*6.392
      d.p.tree(...b.transform(x,.086,z),6.199+.784*Math.cos(i),i===0?'pink':'park')
      d.p.shrub(...b.transform(x+2.711,.083,z+3.288),1.342)
    }
    people(d,0,s*13.939,.135,42,7)
  }
  b.slab(0,.21,.875,2.493,24.361,0xa69d8d)
  for(const k of [-1,1]){
    b.box(k*9,.532,1.137,1.274,1.153,18.256,0x557644)
    b.box(k*5,.547,11.47,7.37,.927,.783,0x775645)
    if(full)d.p.lamp(...b.transform(k*6.939,.21,7.723))
  }
  tier(b,0,0,.02,6.51,1.477,6.438,0x493537)
  tier(b,0,0,1.472,5.752,20.71,5.255,0x673e3b)
  for(const y of [5.171,5.531,20.016,20.527])tier(b,0,0,y,5.866-y*.021,.161,5.871-y*.021,0x98705a)
  tier(b,0,0,22,5.237,1.812,6.914,0x705041)
  tier(b,0,0,23.742,7.118,3.393,7.306,0x433539)
  tier(b,0,0,27.005,7.522,.618,7.566,stone)
  if(full)for(let i=0;i<16;i++)b.at(0,0,0,i*pi/8,()=>{
    b.box(0,25.49,7.089,1.587,2.626,.315,0x8298a1,.47)
    b.box(0,25.341,7.291,.16,2.943,.131,soot)
    b.box(0,25.987,7.291,1.554,.11,.099,white)
    b.box(0,21.31,5.318,.42,2.372,.47,0x8b573f)
    if(i%2)return
    b.box(0,13.193,5.442,.804,4.089,.31,0x262e38)
    b.box(0,13.281,5.61,.626,3.989,.174,0x658493,.223)
  })
  tier(b,0,0,27.515,7.989,2.156,7.612,slate)
  tier(b,0,0,29.571,7.655,4.477,4.661,slate)
  tier(b,0,0,33.974,4.715,1.98,1.916,slate)
  tier(b,0,0,35.935,1.928,.304,1.294,teal)
  tier(b,0,0,36.235,1.231,2.338,1.26,soot)
  spire(b,0,0,38.564,1.534,2.971,teal)
  b.box(0,2.16,5.736,2.03,4.111,.494,0x302524)
  avenue(d,-10,14,4,.203)
}

function frauenkirche(d:Place){
  const {b,full}=d
  const pale=0xe2cda8,sand=0xc9aa7b
  b.box(0,-.186,0,66,.734,64,0xc6b99f)
  for(const k of [-1,1])for(let j=0;j<14;j++)b.slab(j*4.732-30.74,.192,k*20.37,.064,22.79,0xb4a693)
  for(const i of [0,1,2])tier(b,0,0,.132+i*.193,17.92-.65*i,.243,17.92-.65*i,pale,8)
  tier(b,0,0,.664,14.872,15.12,14.931,sand,8)
  for(const i of [3.23,5.821,11.17,15.706])tier(b,0,0,i,15.171,.375,15.23,pale,8)
  const chime=(x:number,y:number,z:number,r:number,h:number)=>{
    tier(b,x,z,y,r,h,r*.9,sand,8)
    for(let j=0;j<8;j++)b.at(x,y,z,pi*j/4,()=>{
      b.box(0,h*.58,r*.878,r*.436,h*.613,.193,slate,.09)
      b.cylinder(r*.351,h*.5,r*.836,r*.086,h,pale)
    })
    tier(b,x,z,y+h,r*1.039,h*.118,r*1.076,cream,8)
    tier(b,x,z,y+h*1.115,r*1.089,h*.36,r*.419,sand,8)
    tier(b,x,z,y+h*1.463,r*.431,h*.147,r*.713,pale,8)
    tier(b,x,z,y+h*1.609,r*.721,h*.291,.16,sand,8)
  }
  for(let i=0;i<8;i++)b.at(0,0,0,i*pi/4+pi/8,()=>{
    for(const k of [-1,1]){
      b.box(k*4.88,8.004,13.799,.837,15.217,1.136,pale)
      b.box(k*4.88,14.58,13.944,1.214,1.446,1.437,stone)
    }
    for(const k of full?[-1,0,1]:[0]){
      const x=k*2.836
      for(const y of [8.566,13.157]){
        b.box(x,y,13.877,1.531,y>12?2.164:3.846,.164,0x465561,.286)
        b.box(x,y,13.993,.086,y>12?2.34:4,.118,cream)
        b.box(x,y+.24,14.002,1.708,.156,.147,cream)
        b.orb(x,y+(y>12?1.061:1.921),13.924,.79,.536,.086,0x435868,7,4)
      }
    }
    if(i%2===0)return
    b.box(0,2.522,14.025,4.253,4.761,1.531,pale)
    b.box(0,2.36,14.893,3.115,4.225,.456,0x4f382e)
    b.box(0,4.976,14.406,5.066,.423,1.832,stone)
  })
  for(const x of [-9.32,9.32])for(const z of [-9.32,9.32]){
    tier(b,x,z,.5,2.853,15.67,2.778,pale,8)
    chime(x,15.96,z,2.563,4.771)
  }
  // Die steinerne Glocke, lantern and the gilded cross above it.
  const rings=[[15.84,12.83],[17.19,11.83],[19.731,10.387],[21.672,10.023],[23.311,10.664],[25.895,10.828],
    [28.3,10.321],[31.289,9.079],[33.879,7.313],[35.842,4.288],[36.201,3.259]]
  const n=full?32:16
  const point=(i:number,j:number):Pt=>[Math.cos(2*pi*i/n)*rings[j][1],rings[j][0],Math.sin(2*pi*i/n)*rings[j][1]]
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    b.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),(i*71+j*41)%11<3?0xc1a379:0xd5bd95)
    if(i%(n/8)===0)b.beam(point(i,j),point(i,j+1),.273,pale)
    if(j===0||j===3||j===5||j===9)b.beam(point(i,j),point(i+1,j),.229,cream)
  }
  if(full)for(let j=0;j<8;j++)b.at(0,0,0,pi*j/4+pi/8,()=>{
    for(const [y,z] of [[19.72,10.51],[25.642,10.788],[30.17,9.659]]){
      b.orb(0,y,z,1.092,1.452,.545,pale,10,6)
      b.orb(0,y,z+.233,.846,1.193,.477,0x405160,10,6,.148)
      b.box(0,y,z+.711,.081,2.409,.081,pale)
      b.box(0,y,z+.711,1.628,.089,.081,pale)
    }
  })
  chime(0,36.135,0,3.385,4.969)
  b.orb(0,45.757,0,.577,.618,.578,gold,8,5)
  b.cylinder(0,47.295,0,.146,3.31,gold)
  b.box(0,47.929,0,2.241,.279,.254,gold)
  avenue(d,-26,48,9,.184)
  for(const k of [-1,1])for(let i=-2;i<=2;i++){
    const u=k*26.915,v=i*9.716,h=10.239+((i+3)*13+k)%4
    b.box(u,h/2,v,9.787,h,9.561,i%2?0xb79571:0xe0c7a3)
    b.extrudeX(u-5,u+5,[[h,v-4.77],[h+4.098,v],[h,v+4.77]],i%2?slate:0x935743)
    if(full)for(const j of [-1,0,1])for(let f=2;f<h-.5;f+=3.376)
      b.box(u,f,v+j*2.73,9.876,1.848,1.21,0x414a4c,(i+f%7)>3?.793:.138)
  }
  people(d,0,22.16,.183,43,21)
}

// Elbe sandstone. The deck is built arch by arch, joining the high
// shoulders on either side of the ravine. A kink in the middle follows
// the line of the rocks, instead of cutting across the outcrop.
function bastei(d:Place){
  const {b,p,full}=d
  const rock=(x:number,z:number,r:number,h:number,i:number)=>{
    const n=full?9:6
    const pt=(j:number,t:number):Pt=>{
      const a=j*2*pi/n+.967*i,w=r*(1+.17*Math.sin(15.41*j+i*.772)-.38*t+.066*Math.cos(24.79*t))
      return [x+Math.cos(a)*w,h*t-.241,z+Math.sin(a)*w*.835]
    }
    const layers=full?8:3
    for(let j=0;j<n;j++){
      for(let q=0;q<layers;q++){
        const t=q/layers,e=(q+1)/layers
        const color=q===0?0x7c8064:[0x978879,0xb4a28b,0xb6a486,0x8a7e6f,0xb29b7a][(j*17+q+5)%5]
        b.face(pt(j,t),pt(j+1,t),pt(j+1,e),pt(j,e),color)
      }
      b.face(pt(j,1),pt(j+1,1),[x,h-.241,z],null,0x7b8861)
    }
    if(full&&r>6)p.tree(...b.transform(x,h-.379,z),r*.614,'pine')
  }
  b.orb(0,-1.33,0,57.97,4.97,37.168,0x698346,16,6)
  for(let i=0;i<8;i++)rock(-35.6+i*10.24,-.4+3.14*Math.sin(i),5.76,6.2+4.1*Math.abs(Math.cos(i)),17+i)
  for(let i=0;i<15;i++){
    const r=7.186+2.289*Math.sin(i*4.191)
    rock((i-7)*6.74,-17+5*Math.sin(i*4.1),r,24+11*Math.sin(i*1.035),i)
  }
  for(const k of [-1,1])for(let i=0;i<6;i++){
    rock(k*(40.7+4.23*Math.cos(i)),i*6.37-12.485,9.711,22.8+Math.sin(i)*2.7,i*17)
    rock(k*(25.45+i*4.219),13.244+i*1.132,6.657,7+i*2.171,i+8)
  }
  let x=-35,z=-2.6
  for(let i=0;i<7;i++){
    const a=[-.151,-.075,.072,.278,.277,.084,-.122][i],u=x+10*Math.cos(a),v=z+10*Math.sin(a)
    b.at((x+u)/2,0,(z+v)/2,a,()=>{
      for(const k of [-1,1]){
        b.box(k*4.456,11.825,0,1.367,22.35,4.125,0x948574)
        b.box(k*4.458,15.441,0,1.721,.461,4.57,stone)
        b.box(0,23.843,k*1.784,10.143,.167,.184,0x493f39)
        if(full)for(let j=-4;j<=4;j++)b.box(j*1.074,23.367,k*1.781,.091,.957,.091,slate)
      }
      arch(b,0,15.823,0,3.849,22.461,4.115,0xaba18d)
      b.box(0,22.677,0,10.312,.461,4.416,0xc7b79d)
      people(d,0,0,22.924,6.41,2)
    })
    x=u;z=v
  }
  if(full)for(let j=0;j<46;j++){
    const a=j*1.81,r=.69+.246*Math.cos(j*3.463)
    if(Math.sin(a)<.12)continue
    p.tree(...b.transform(Math.cos(a)*r*56,Math.sqrt(1-r*r)*4.97-1.32,Math.sin(a)*r*36),4.543+j%7,'pine')
  }
}

// Red sandstone terraces, Friedrichsbau gables and the split tower.
function heidelberg(d:Place){
  const {b,full,p}=d
  const rose=0xaf705b,shadow=0x744537,trim=0xd89a72
  // Retaining walls hide the cut face of the hill. Keep the
  // hillside behind, rather than passing it through the terraces.
  const hill=(j:number,v:number):Pt=>{
    const a=j*pi/12,dx=Math.sin(a),dz=Math.cos(a)
    const r=1-v*.32
    return [dx*44.9*r,v*16.7-.296,Math.min(dz*39.55*r,33.8-18.7*v)]
  }
  for(let j=0;j<24;j++)for(let i=0;i<4;i++)
    b.face(hill(j,i/4),hill(j+1,i/4),hill(j+1,(i+1)/4),hill(j,(i+1)/4),j%3?0x718848:0x658348)
  for(let i=0;i<24;i++)b.face(hill(i,1),hill(i+1,1),[0,16.491,0],null,0x668052)
  for(let j=0;j<3;j++){
    const v=30.725-j*4.314,h=9.462+j*3.076
    b.box(0,h/2-.545,v,52-j*2.827,h,5.316,0x905945)
    b.box(0,h-.418,v,53-j*2.81,.383,5.822,stone)
    for(let m=-5;m<=5;m++)b.box(m*3.976,h-.111,v+1.276,3.716,.292,1.734,0x63733f)
    for(let k=-4;k<=4;k++)b.box(k*5,h-2,v+2.658,1.209,2.73,.613,0x754d41)
  }
  b.box(-4,9,-2,49,18,35,rose)
  b.box(-4,18.211,-2,49.45,.522,35.823,0xcfb99a)
  b.box(-5.9,25.49,-7,38.99,14.419,12.56,rose)
  b.extrudeX(-25.813,14,[[32.647,-13.823],[40.32,-6.951],[32.647,-.184]],0x873f33)
  for(let f=0;f<4;f++){
    const y=18.671+f*3.481
    b.box(-5.67,y,-.472,39.567,.38,1.073,trim)
    for(let i=-6;i<=6;i++){
      const x=i*2.939-5.812
      b.box(x,y+1.864,-.564,1.437,2.17,.504,0x423833,(i*f+43)%5===0?.557:.08)
      if(!full)continue
      b.box(x,y+1.921,-.272,.141,2.321,.198,trim)
      b.box(x,y+2.137,-.264,1.605,.194,.215,trim)
      b.box(x+1.319,y+1.78,-.445,.422,3.611,1.133,trim)
      b.box(x,y+3.052,-.044,1.927,.244,.281,stone)
    }
  }
  for(const x of [-16.226,4.683]){
    for(let j=0;j<5;j++){
      const w=11.94-j*2.328
      b.box(x,33.496+1.38*j,-3.682,w,1.427,7.614,rose)
      b.box(x,34.226+1.38*j,-.156,w+.378,.187,.894,trim)
      for(const k of [-1,1])b.orb(x+k*w*.46,34.64+1.38*j,-.156,.333,.51,.331,stone,6,4)
    }
    for(const k of [-1,0,1])b.box(x+2.884*k,34.448,.213,1.18,2.29,.287,shadow)
    b.box(x,37.022,.213,1.049,1.44,.29,shadow)
  }
  tier(b,-23,9,12.619,5.266,16.1,5.266,0x975a46)
  spire(b,-23,9,28.71,5.812,9.206,slate)
  for(let k=0;k<2;k++)b.at(7+k*7.7,0,8+k*4.783,-.26,()=>{
    const x=k*5.569
    for(let j=-1;j<=1;j++)b.box(x,21.409,j*4.037,1.784,11.297+1.736*j,2.213,rose)
    b.box(x,25.318,0,1.611,2.376,10.392,rose)
  })
  for(let j=0;j<2;j++){
    const x=22.7+j*5.22,z=7+j*7.779
    const pt=(i:number,h:number,r:number):Pt=>[x+r*Math.cos(pi*(i/10+j)),h,z+r*Math.sin(pi*(i/10+j))]
    for(let i=0;i<10;i++){
      const h=29.878-11.93*j+Math.sin(i*2.8)
      b.face(pt(i,4,6.192),pt(i+1,4,6.192),pt(i+1,h,6.192),pt(i,h,6.192),0x975643)
      b.face(pt(i,4,3.782),pt(i+1,4,3.782),pt(i+1,h,3.782),pt(i,h,3.782),shadow)
      b.face(pt(i,h,3.782),pt(i+1,h,3.782),pt(i+1,h,6.192),pt(i,h,6.192),stone)
      if(!i||i===9){
        const l=i===9?10:0
        b.face(pt(l,4,3.782),pt(l,4,6.192),pt(l,h,6.192),pt(l,h,3.782),stone)
      }
    }
  }
  if(full)for(let j=0;j<33;j++){
    const a=j*pi*2/33
    if(Math.sin(a)>.65)continue
    p.tree(...b.transform(36.59*Math.cos(a),8.551,32.36*Math.sin(a)),6.739+j%5,'park')
  }
  people(d,-6,9.28,18.477,21.126,12)
}

// Keep the monument on the landward tip of the point. The real river
// mask already supplies the water and the two rail lines on its banks.
function koblenz(d:Place){
  const {b}=d
  const granite=0x968879,bronze=0x3c4741
  for(let i=0;i<6;i++)b.box(0,.164+i*.308,0,33-2*i,.376,30-i*2.06,granite)
  b.box(-1.682,5.641,0,16.515,8.16,12.16,granite)
  b.box(-1.682,10.146,0,17.968,1.232,13.68,stone)
  b.box(-1.682,11.529,0,14.721,1.65,11.937,granite)
  for(const k of [-1,1]){
    for(let i=-2;i<=2;i++){
      b.box(-1.639+i*2.781,5.491,6.29*k,2.077,6.129,.382,0x524e48)
      b.box(-2.957+i*2.781,5.599,6.621*k,.866,7.715,.982,granite)
    }
    b.box(0,.07,k*20.68,51.37,.226,5.51,0xb8aa8f)
    for(let i=-3;i<=3;i++){
      const x=7.466*i
      b.cylinder(x,3.789,k*20.71,.084,7.44,white)
      const palette=[[0x34312e,0xb43629,0xeab54b],[0xe7e6d5,0xb23a31],[0xece8df,0x5a89a5]]
      const colors=palette[(i+4+k)%3]
      colors.forEach((c,j)=>b.box(x+1.242,7.286-(j+.5)*1.554/colors.length,k*20.71,2.483,1.58/colors.length,.106,c))
    }
  }
  // Small bronze equestrian group.
  b.orb(-2,16.38,0,4.35,1.85,1.43,bronze)
  b.beam([.822,16.477,0],[2.366,19.613,0],1.86,bronze)
  b.orb(3.407,19.427,0,1.747,.873,.723,bronze)
  b.beam([-5.531,16.845,0],[-7.858,13.782,0],.684,bronze)
  for(const s of [-1,1])for(const k of [-1,1]){
    b.beam([-1.771+k*2.926,16.178,s*.82],[-1.725+k*3.198+s*.511,12.293,s*.932],.547,bronze)
  }
  b.orb(-1.861,19.271,0,1.385,2.251,1.295,bronze)
  b.orb(-1.615,21.883,0,.785,.967,.804,bronze)
  b.beam([-1.369,19.675,0],[1.953,18.656,0],.538,bronze)
  b.face([-1.87,20.636,-1.048],[-2.01,20.49,1.09],[-5.172,17.021,1.416],[-5.343,17.113,-1.32],bronze)
  people(d,0,16.95,.165,37,13)
}

function zollverein(d:Place){
  const {b,full}=d
  const iron=0x9f3d23
  b.box(0,-.28,0,80,.9,66,0x888174)
  b.slab(0,.185,14,76,15,0xb7aa91)
  for(let i=0;i<3;i++){
    const x=i*24-23,h=[12,18.362,14.49][i]
    b.box(x,h*.5,-17.216,22.46,h,23.726,0x85402d)
    for(let j=0;j<3;j++){
      b.box(x,h*(.221+j*.302),-5.291,22.471,2.813,.264,0x364851,.164)
      if(full)for(let k=-8;k<=8;k++)b.box(x+k*1.268,h*(.221+j*.302),-5.19,.16,3.071,.271,soot)
    }
    for(let k=-3;k<=3;k++)b.box(x+k*3.677,h*.5,-5.123,.281,h,.681,iron)
    b.box(x,h+.249,-17.261,22.98,.537,24.675,slate)
    for(let j=-2;j<=2;j++)b.box(x,h+.689,-17.33+j*4.114,20.764,.841,2.635,0x667679)
  }
  for(const s of [-1,1]){
    const z=3.511+s*3.931
    for(const k of [-1,1]){
      b.box(k*14.649,1.02,z,3.348,2.001,2.913,stone)
      b.beam([k*14.657,1.48,z],[k*2.388,32.352,z],1.694,iron)
      b.beam([k*12.512,1.48,z],[k*1.347,31.834,z],.551,iron)
      b.beam([k*8.631,16.993,z],[-k*3.911,29.347,z],.422,red)
      b.box(k*2.214,13.85,z,.595,27.421,.581,iron)
    }
    for(let f=0;f<4;f++)b.box(0,4.155+f*5.694,z,5.313,.396,.442,iron)
    b.box(0,30.442,z,14.305,.746,1.721,iron)
    for(const k of [-1,1]){
      const x=k*3.873
      b.ring(x,33.732,z,3.438,.481,slate,24)
      b.orb(x,33.732,z,.547,.547,.724,soot,8,5)
      for(let i=0;i<6;i++){
        const u=3.207*Math.sin(pi*i/6),v=3.207*Math.cos(pi*i/6)
        b.beam([x-u,33.732-v,z],[x+u,33.732+v,z],.204,iron)
      }
      b.beam([x+k*2.601,36.068,z],[k*33.547,11.421,z],.109,soot)
    }
    b.box(26*s,6.035,4.223,16.679,11.7,15.911,brick)
    b.box(26*s,12.051,4.223,17.143,.529,16.285,soot)
    b.box(26*s,7.18,12.271,13.981,4.383,.434,0x39535a,.253)
    if(full)for(let k=-4;k<=4;k++)b.box(26*s+1.483*k,7.184,12.484,.133,4.581,.249,iron)
  }
  for(const h of [28.415,37.247])b.box(0,h,3.569,15.713,.913,9.907,iron)
  b.box(0,24.931,8.341,15.006,2.919,.422,0x762f21)
  lettering(d,'Z O L L V E R E I N',0,24.919,8.591,13.421,1.693,undefined)
  ruhrMuseum(d)
  avenue(d,27.142,68,10,.201);people(d,0,17.916,.197,42,16)
}

const builders:Record<string,(d:Place,w?:Batch)=>void>={
  DAL:holsten,DHHB:elbe,DDH:frauenkirche,DBOK:waterTower,
  DDRAT:bastei,DRHKA:heidelberg,DKKSM:koblenz,DEEKB:zollverein,
  DMLI:lindau,DEBO:bergbau,DEDME:landschaft,DHWOB:wolfsburg
}
export function germanSight(st:Station,b:Batch,p:Props,w?:Batch){
  const pad=landmarks[st.code]
  if(!pad||!builders[st.code])return
  const seed=p.rng.state,stands=p.stands
  p.stands=undefined
  b.at(pad[0],st.ground,pad[1],0,()=>builders[st.code]({b,p,full:!!w},w))
  p.rng.state=seed;p.stands=stands
}
