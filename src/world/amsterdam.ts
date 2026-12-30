import * as T from 'three'
import {islands} from '../core/fixtures.ts'
import type {Station} from '../core/network.ts'
import {Batch,labelTexture,modelMat,placard,type Pt} from './kit.ts'
import {bicycle,person,prefab,type Props} from './props.ts'
import {perforatedSlab,ramp,runEscalators,type Ramp} from './berlin.ts'
import {amsterdamCanopies} from './amsterdamCanopies.ts'

// The Cuypers building in this model looks down on the tracks from −z.
// Westtunnel, IJpassage, Middentunnel and Oosttunnel all connect to the
// long IJhal on the opposite side. Both banks share one concourse.
const pi=Math.PI,sides=[-1,1]
const teal=0x305354,navy=0x0c3479,white=0xf4f0df,rail=0x546467,light=0xfff4da
const brick=0xa55638,stone=0xdcc399,steel=0xc1cacc,windowTint=0x98cee0,yellow=0xffc819
const west=-15.81,gap=4.589,east=9.88,end=17.041
const ukLo=35.608,ukHi=43.021
const stairWidth=1.014
type Rect=[number,number,number,number]
const bikeWell:Rect=[22.78,26.42,7.77,17.55]
const cut=(x:number,u:number,z:number,w=stairWidth):Rect=>[x,u,z-w,z+w]
const wells=(z:number,wing=false)=>[cut(west-.972,west+.972,z,.972),cut(-gap,gap,z),cut(east,end,z,.93),...(!wing&&z>10?[cut(ukLo,ukHi,z,.93)]:[])]
const spans=wells(16.066)
export const amsterdamOpening=(x:number,r=0)=>spans.some(([lo,hi])=>x+r>lo&&x-r<hi)
const platforms=(st:Station)=>st.wing?[...islands(st.wing).map(z=>z+st.wing!.annex),...islands(st)]:islands(st)

export function amsterdamPlatform(b:Batch,surface:number,z:number,length:number,w:number,wing=false){
  const holes=wells(z,wing)
  perforatedSlab(b,surface-.02,1.397,cut(-length/2,length/2,z,w/2),holes,0x85796a)
  perforatedSlab(b,surface+.0005,.165,cut(-length/2-.045,length/2+.045,z,w/2+.047),holes,0xb9b5a8)
}

function amsterdamDeck(st:Station,b:Batch){
  const holes=platforms(st).flatMap(z=>wells(z)),h=st.y-.37,off=st.wing?.annex??0
  perforatedSlab(b,st.ground+.105,.362,[-66,66,off-23,23],[bikeWell],0xbdb6a0)
  perforatedSlab(b,h,.401,[-55.9,55.9,off-18.75,18.75],holes,0x827969)
  // The ballast is confined to the track beds, well clear of the apertures.
  for(const bank of st.wing?[st,st.wing]:[st]){
    for(const z of bank.lanes)b.box(0,h-.031,z+bank.annex,111.8,.132,4.44,0x645f5d)
  }
  for(const z of [off-18.607,18.607]){
    b.box(0,h+.085,z,111.8,.29,.326,stone)
    b.box(0,h+.72,z-Math.sign(z)*.105,89,1.331,.249,brick)
  }
  if(off){
    const width=-off-2*18.381
    b.box(0,h+.703,off*.5,89,1.426,width,0x847e70)
    b.box(0,h+1.35,off*.5,89,.137,width+.012,0xbbb8aa)
    for(const s of sides)b.slab(0,h+1.426,off*.5+.203*s,88.72,.078,white)
  }
}

// One atlas and one opaque draw for the wayfinding, shop fronts and bus bays.
const panels={
  trains:'↑  Treinen',centre:'↑  Centrum',water:'↑  IJ-zijde',buses:'↑  Busstation',lift:'↕  Lift',
  west:'Westtunnel',middle:'Middentunnel',east:'Oosttunnel',passage:'IJpassage',ij:'IJhal',
  bike:'Fietsenstalling',store:'IJboulevard',tickets:'Tickets & Service',info:'Informatie',
  book:'boeken & tijdschriften',coffee:'Koffiebar',bakery:'Brood & banket',shop:'Kiosk',
  board:'Amsterdam Centraal',uk:'UK Terminal',metro:'←  Metro',
  a:'A  •  Bus',c:'C  •  Bus',g:'G  •  Bus',j:'J  •  Bus',park:'P  •  Fiets',
  check:'Inchecken',leave:'Uitchecken',north:'↑  Ponten',ns:'Service',
  cityHall:'Cuypershal',cycle:'Cuyperspassage',lounge:'NS International Lounge',
  lockers:'Bagagekluizen',exit:'↓  Uitgang',royal:'Koninklijk Paviljoen'
}
type Tenancy=keyof typeof panels
const keys=Object.keys(panels) as Tenancy[]
const rows=Math.ceil(keys.length/2)
const fronts:Partial<Record<Tenancy,string>>={
  book:'#ac3030',coffee:'#742c25',bakery:'#806039',shop:'#086960',uk:'#193343',
  a:'#2b4261',c:'#2b4261',g:'#2b4261',j:'#2b4261',store:'#21555f',park:'#21555f',
  cityHall:'#244745',royal:'#7b3228',cycle:'#254a86',lounge:'#1c2b44'
}
class Signs {
  v:number[]=[];uv:number[]=[];idx:number[]=[]
  label(key:Tenancy,x:number,y:number,z:number,w:number,h:number,angle=0){
    const base=this.v.length/3,i=keys.indexOf(key),s=Math.sin(angle),c=Math.cos(angle)
    for(const [u,v]of [[0,0],[1,0],[1,1],[0,1]]){
      this.v.push(x+(u-.5)*c*w,y+(v-.5)*h,z+(u-.5)*s*w)
      this.uv.push((i%2+.005+u*.99)/2,1-((i>>1)+.018+(1-v)*.964)/rows)
    }
    this.idx.push(base,base+1,base+2,base,base+2,base+3)
  }
  suspend(b:Batch,key:Tenancy,back:Tenancy,x:number,y:number,z:number,w:number,ceiling:number,angle=0){
    const h=w*.161,drop=ceiling-y-h/2
    b.at(x,y,z,angle,()=>{
      b.box(0,0,0,w+.094,h+.09,.145,navy)
      for(const k of sides)b.box(k*w*.401,h/2+drop/2,0,.04,drop,.04,rail)
    })
    for(const k of sides)this.label(k>0?key:back,x-k*.08*Math.sin(angle),y,z+k*.08*Math.cos(angle),w,h,k>0?angle:angle+pi)
  }
  add(p:Props){
    const map=labelTexture(1024,rows*80,g=>{
      keys.forEach((key,i)=>{
        const ns=key==='tickets'||key==='ns'||key==='trains'
        const exit=key==='centre'||key==='water'||key==='north'||key==='exit'
        g.save();g.translate((i%2)*512,(i>>1)*80)
        g.fillStyle=exit?'#ffce20':fronts[key]||'#0c367b'
        g.fillRect(0,0,512,80)
        g.fillStyle=exit?'#0b2a63':'white'
        if(ns){
          g.lineWidth=7;g.strokeStyle='#fff'
          for(const k of sides){
            g.save();g.translate(64,40);g.scale(k,k)
            g.beginPath();g.moveTo(-20,0);g.lineTo(23,0);g.lineTo(42,-20);g.lineTo(-13,-20)
            g.moveTo(22,-20);g.lineTo(1,0);g.stroke();g.restore()
          }
        }
        g.textAlign='center';g.textBaseline='middle';g.font='bold 53px Arial'
        g.fillText(panels[key],ns?309:256,43,ns?370:477)
        g.restore()
      })
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.idx)
    p.root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map})))
  }
}

function guard(b:Batch,gl:Batch,x:number,y:number,z:number,w:number,a=0){
  b.at(x,y,z,a,()=>{
    b.box(0,.047,0,w,.104,.098,rail)
    b.box(0,1.084,0,w,.075,.087,teal)
    b.box(0,1.018,0,w,.036,.074,steel)
    const n=Math.ceil(w/2.35)
    for(let i=0;i<=n;i++)b.box((i/n-.5)*w,.54,0,.053,1.059,.056,rail)
  })
  gl.at(x,y,z,a,()=>gl.panel(0,.55,0,w,.912,windowTint))
}

function stairs(b:Batch,x:number,y:number,z:number,a:number,d:number,rise:number,width:number){
  const n=Math.ceil(rise/.174),r=rise/n,t=d/n
  b.at(x,y,z,a,()=>{
    b.beam([0,-.164,0],[d,rise-.164,0],.31,rail,width)
    for(let i=0;i<n;i++){
      const u=(i+.5)*t,h=(i+1)*r
      b.box(u,h-r*.57,0,t+.002,r*1.14,width,0xbeb7a4)
      b.slab(u-t*.397,h+.005,0,t*.195,width-.053,i%6===0?yellow:0x565c59)
    }
    for(const k of sides){
      const side=k*(width/2-.071)
      b.beam([0,.971,side],[d,rise+.971,side],.071,teal)
      b.beam([0,.074,side],[d,rise+.074,side],.16,steel,.1)
      for(let j=0;j<5;j++)b.box(d*j/4,rise*j/4+.523,side,.052,.91,.052,rail)
    }
  })
}

// The western lift line is shared by both sets of platforms.
function lifts(b:Batch,gl:Batch,p:Props,signs:Signs,zones:number[],y:number,top:number){
  const x=west,h=top+2.81-y
  for(const z of zones){
    for(const k of sides){
      gl.panel(x,y+h/2,z+k*.9,1.78,h,windowTint)
      gl.at(x,y,z,k*pi/2,()=>gl.panel(0,h/2,.896,1.81,h,windowTint))
      b.box(x,y+h-.04,z+k*.894,1.891,.181,.126,steel)
      for(const v of sides)b.box(x+k*.9,y+h*.5,z+v*.9,.11,h,.11,rail)
      for(const level of [y,top]){
        b.box(x+.931*k,level+2.323,z,.123,.22,1.8,steel)
        b.box(x+.936*k,level+2.55,z,.145,.359,1.86,navy)
        for(const u of [-1,0,1])b.box(x+.927*k,level+1.118,z+u*.711,.081,2.242,u?.105:.033,steel)
        b.box(x+.992*k,level+1.232,z+.808,.058,.34,.124,navy)
        b.box(x+1.023*k,level+1.291,z+.808,.026,.073,.065,0x61f9ba,-1.6)
        signs.label('lift',x+1.015*k,level+2.55,z,1.757,.332,-k*pi/2)
      }
    }
    b.box(x,y+h,z,1.979,.164,1.992,teal)
    b.box(x,y+h+.12,z,1.71,.09,1.698,steel)
  }
  const car=new T.InstancedMesh(prefab('asd-elevator',()=>{
    const c=new Batch()
    for(const h of [.085,2.13])c.box(0,h,0,1.7,.17,1.7,rail)
    c.box(0,2.018,0,1.65,.055,1.669,light,-1.2)
    c.box(0,.241,0,1.703,.13,1.7,yellow)
    for(const k of sides){
      c.box(0,1.023,k*.806,1.66,.062,.082,steel)
      for(const j of sides)c.box(k*.805,1.11,j*.805,.087,2,.087,steel)
    }
    return c
  }),modelMat,zones.length)
  const matrix=new T.Matrix4()
  const move=(time:number)=>{
    zones.forEach((z,i)=>{
      const t=time*.092+i*.301,f=Math.min(1,Math.max(0,(1-Math.abs((t%2)-1))*1.56-.288))
      car.setMatrixAt(i,matrix.makeTranslation(x,y+(top-y)*f*f*(3-2*f),z))
    })
    car.instanceMatrix.needsUpdate=true
  }
  const lo=Math.min(...zones),hi=Math.max(...zones)
  car.boundingSphere=new T.Sphere(new T.Vector3(x,(top+y+2.2)/2,(lo+hi)/2),(hi-lo)/2+3)
  car.instanceMatrix.setUsage(T.DynamicDrawUsage)
  move(0);p.root.add(car);p.updates.push(sim=>move(sim.sceneTime))
}

function connections(b:Batch,gl:Batch,p:Props,signs:Signs,zones:number[],rows:Ramp[],y:number,top:number){
  lifts(b,gl,p,signs,zones,y,top)
  for(const z of zones){
    ramp(b,gl,rows,gap,z,pi,y,top,gap*2)
    stairs(b,end,y,z,pi,end-east,top-y,1.829)
    for(const [lo,hi,a,d]of wells(z).slice(1,3)){
      for(const v of [a,d])guard(b,gl,(lo+hi)/2,top,v,hi-lo)
      guard(b,gl,hi,top,z,d-a,pi/2)
      b.box(hi+.053,top+.551,z,.088,.391,1.82,navy)
      signs.label('water',hi+.112,top+.551,z,1.777,.33,-pi/2)
      // Enamel exit strips are fixed to the rail, outside the clear way
      // for the two streams of passengers at each stair landing.
      for(const k of sides){
        const u=(lo+hi)/2,v=z+k*((d-a)*.5+.059)
        b.box(u,top+.646,v,2.186,.438,.083,navy)
        signs.label('exit',u,top+.646,v+k*.046,2.087,.369,k>0?0:pi)
      }
    }
  }
}

function gates(b:Batch,gl:Batch,x:number,y:number,z:number){
  for(let j=-2;j<=2;j++){
    const u=x+j*.992
    b.box(u,y+.483,z,.203,.966,1.161,steel)
    b.box(u,y+.978,z,.222,.11,1.182,rail)
    for(const k of sides){
      b.box(u,y+1.097,z+.43*k,.23,.16,.248,yellow)
      b.box(u,y+1.181,z+.43*k,.164,.023,.18,0x113757)
      b.box(u,y+.88,z+.59*k,.118,.121,.031,k*(j+.27)>0?0x3df4ab:0xff5325,-1.5)
    }
    if(j!==2)gl.panel(u+.496,y+.68,z,.763,.945,windowTint)
  }
}

function shop(b:Batch,gl:Batch,s:Signs,key:Tenancy,x:number,y:number,z:number,a:number,w:number){
  const fascia=key==='shop'?0x086960:key==='book'?0xac3030:key==='coffee'?0x742c25:key==='bakery'?0x806039:navy
  b.at(x,y,z,a,()=>{
    b.box(0,1.55,-1.25,w,3.136,1.18,0xa18a68)
    b.panel(0,1.348,-.638,w-.23,1.89,0xe1ac68,-.52)
    for(const k of sides){
      b.box(k*w*.48,1.565,-.297,.177,3.145,.813,stone)
      b.box(k*w*.225,.496,-.293,.396*w,.97,.389,0x84644b)
      b.box(k*w*.225,.998,-.224,.409*w,.072,.482,teal)
      for(let j=0;j<4;j++){
        const u=k*w*(.09+j*.086)
        b.box(u,1.142,-.288,.259,j%2?.267:.177,.264,j%2?0xedd56c:0x9b6030)
      }
      b.box(k*w*.166,1.07,0,.065,2.14,.072,rail)
    }
    b.box(0,2.43,0,w,.595,.177,fascia)
    b.box(0,2.114,.01,w,.047,.196,light,-.98)
    b.box(0,2.966,-.253,w,.49,.469,brick)
    b.box(0,.09,0,w,.183,.104,rail)
  })
  gl.at(x,y,z,a,()=>gl.panel(0,1.066,0,w-.238,2.08,windowTint))
  s.label(key,x-.096*Math.sin(a),y+2.43,z+.096*Math.cos(a),2.92,.453,a)
}

function ticketMachine(b:Batch,x:number,y:number,z:number,a:number){
  b.at(x,y,z,a,()=>{
    b.box(0,.962,0,.941,1.921,.631,navy)
    b.box(0,1.271,.317,.862,1.224,.102,yellow)
    b.box(.031,1.393,.381,.592,.464,.069,0x252e36)
    b.panel(.031,1.39,.421,.521,.397,0xadd2e2,-.55)
    b.panel(.031,1.501,.427,.523,.139,0x214780)
    b.box(-.153,1.014,.411,.346,.068,.09,rail)
    b.box(.202,.956,.399,.151,.217,.09,navy)
    b.box(0,.543,.331,.586,.166,.06,0x202634)
    b.box(0,1.901,0,.976,.116,.714,steel)
  })
}
// A condensed international departure room and west-side service hall.
// The end rooms share the same outside brick piers as the railway viaduct.
function endHall(b:Batch,gl:Batch,p:Props,s:Signs,y:number,h:number,top:number,k:number,expanded:boolean){
  const uk=k>0,paint=uk?0x193343:navy,trim=uk?0xeeba59:yellow
  const cycle=expanded&&!uk
  const wall=(u:number,z:number,w:number,d:number,c:number)=>b.box(k*u,y+h/2,z,w,h,d,c)
  wall(55.683,0,.42,37.44,brick)
  for(const v of sides)wall(cycle?39.56:42.724,v*18.486,cycle?20.01:26.34,.47,brick)
  wall(29.715,4.287,.292,28.496,0xc3b6a5)
  wall(29.715,-16.685,.292,3.816,0xc3b6a5)
  for(const x of [29.555,29.876]){
    const normal=x<29.715?k:-k
    b.box(x*k,y+2.561,-12.378,.109,.776,5.148,paint)
    s.label(uk?'uk':'tickets',k*x-normal*.066,y+2.565,-12.378,4.571,.698,normal*pi/2)
  }
  for(const z of [-14.691,-10.053])wall(29.71,z,.359,.262,paint)
  for(let j=0;j<14;j++)wall(29.719,-8.559+j*1.915,.352,.104,stone)
  for(const u of [32.97,42.38,52.398]){
    if(cycle&&u>49)continue
    b.box(k*u,y+h-.081,0,.152,.133,36.5,light,-1.12)
    for(const z of [-7.985,.7,9.81]){
      const x=k*u
      b.cylinder(x,y+h/2,z,.216,h,steel,.244,8)
      b.cylinder(x,y+.193,z,.273,.387,rail,.23,8)
      b.cylinder(x,y+2.11,z,.252,.18,trim,.252,8)
    }
  }
  for(const z of [-5.264,-.692,3.881,8.453]){
    for(const u of [36.744,cycle?44.824:46.925]){
      const x=k*u
      b.box(x,y+.436,z,5.393,.139,1.259,uk?0xcd9462:0x3c607d)
      b.box(x,y+.83,z,5.38,.745,.104,uk?0xd5a370:0x234867)
      for(const j of sides)b.box(x+j*1.94,y+.216,z,.134,.423,1.083,rail)
      for(let j=-3;j<=3;j++)b.box(x+j*.76,y+.552,z,.055,.166,1.231,steel)
    }
  }
  for(let j=0;j<4;j++){
    const z=-12+j*7.873
    shop(b,gl,s,j%2?'coffee':uk?'book':'shop',k*(cycle?47.615:53.481),y,z,k*pi/2,7.424)
    for(const u of cycle?[31.634,44.349]:[31.634,44.349,49.858])p.person(k*u,y+.022,z+1.792,u*.732)
    p.animate('person'+j,()=>person(j),-15.626,13.951,-k*(40.117+j*.462),y+.024,pi/2,j%2?1:-.856,7.836*j,.04,true)
  }
  if(uk){
    gates(b,gl,36.69,y,-8.017)
    s.suspend(b,'uk','uk',36.69,y+2.473,-8.017,4.245,y+h)
    for(let j=0;j<3;j++){
      const x=43.761+j*2.786
      b.box(x,y+.519,-8.017,1.947,1.064,1.133,paint)
      b.box(x,y+1.093,-8.017,2.11,.092,1.215,trim)
      b.box(x,y+1.388,-8.034,.738,.441,.132,rail)
      b.box(x,y+1.428,-8.107,.68,.316,.041,0x8bb0bc,-.47)
      p.person(x,y+.017,-6.944,-pi/2)
    }
    const z=16.066
    stairs(b,ukLo,y,z,0,ukHi-ukLo,top-y,1.821)
    for(const v of sides)guard(b,gl,(ukLo+ukHi)/2,top,z+v*.93,ukHi-ukLo)
    guard(b,gl,ukLo,top,z,1.86,pi/2)
    s.suspend(b,'uk','uk',34.532,y+2.442,z,2.917,y+h,pi/2)
  }else{
    for(let i=0;i<4;i++)ticketMachine(b,-31.166,y,-6.173+i*1.239,pi/2)
    for(const x of [cycle?-44.95:-46,-37]){
      shop(b,gl,s,x===-46?'ns':'tickets',x,y,15.981,pi,8.516)
      s.suspend(b,'info','ns',x,y+2.448,-9.002,3.489,y+h)
    }
  }
}

const passages=[-18.964,-9.639,6.764,19.403]
function concourse(st:Station,b:Batch,gl:Batch,p:Props,s:Signs,screen:T.Texture,y:number,ceiling:number){
  const g=st.ground,terrazzo=0xcfc4ad,off=st.wing?.annex??0
  // Marble floor, check-in gates and tactile lines in the public passage.
  perforatedSlab(b,y,y-g-.081,[-55.83,55.83,off-20.4,22.11],[bikeWell],terrazzo)
  for(let i=-21;i<=21;i++){
    const x=i*2.095
    if(x<22.7||x>26.5)b.slab(x,y+.004,.851+off/2,.016,42.4-off,0x928c81)
  }
  for(let j=Math.ceil((off-20.4)/2.096);j<=10;j++){
    const z=j*2.096
    if(z<7.7||z>17.6)b.slab(0,y+.005,z,98,.018,0x928c81)
  }
  for(const k of sides){
    endHall(b,gl,p,s,y,ceiling-y,st.y+1.046,k,!!off)
    for(let j=0;j<4;j++){
      const x=k*(31+j*6.323)
      for(const v of sides){
        if(off&&k<0&&j===3)continue
        const o=v<0?off:0
        b.box(x,g+1.766,o+18.767*v,.558,3.311,.429,0xc27b56)
        b.box(x,g+.365,o+18.785*v,.81,.416,.584,stone)
        b.box(x,g+3.159,o+18.784*v,.856,.376,.558,stone)
        b.panel(x+k*2.914,g+1.773,o+18.731*v,3.722,2.413,0x345565,.199)
      }
    }
    // Old station side ticket windows and monitors showing live NS departures.
    const u=k<0?-24.27:12.886
    const a=k<0?-pi/2:0
    shop(b,gl,s,k<0?'tickets':'info',u,y,off+(k<0?-12.22:-19.03),a,5.99)
    const x=k<0?-13.192:1.466
    b.box(x,y+1.877,off-19.377,4.088,1.617,.201,navy)
    placard(p.root,screen,x,y+1.872,off-19.266,3.937,1.477)
    for(const sign of sides)b.box(x+1.704*sign,y+.551,off-19.37,.093,1.1,.096,rail)
  }
  for(let j=0;j<3;j++)ticketMachine(b,-24.047,y,-6.422+j*1.166,-pi/2)
  const rows=[-12.3,-4.1,4.1,12.3]
  for(const v of off?[...rows,...rows.map(z=>z+off)]:rows){
    for(const x of [-22.54,1.536,12.978,22.151]){
      b.cylinder(x,(y+ceiling)/2,v,.243,ceiling-y,0x8a8275,.243,8)
      b.cylinder(x,y+.317,v,.291,.632,0x645d57,.279,8)
      b.cylinder(x,ceiling-.288,v,.268,.59,stone,.778,8)
      b.cylinder(x,y+1.733,v,.247,.156,teal,.247,8)
    }
  }
  const food:Tenancy[]=['bakery','book','coffee','shop']
  for(const k of sides){
    // Ungated IJpassage flanked by vitrines and the food counters.
    for(let j=0;j<4;j++)shop(b,gl,s,food[k>0?j:3-j],-9.638+2.431*k,y,-11.55+j*7.7,k*pi/2,7.41)
    for(let i=0;i<4;i++){
      const x=passages[i],shift=k<0?off:0
      if(i!==1)gates(b,gl,x,y,shift+18.033*k)
      const title:Tenancy=i===0?'west':i===1?'passage':i===2?'middle':'east'
      s.suspend(b,k>0?title:'centre',k>0?'water':title,x,y+2.484,shift+k*17.952,3.523,ceiling)
    }
  }
  for(const x of passages){
    for(const k of sides){
      const route=x+k*.489
      b.slab(route,y+.012,.046+off/2,.153,36.357-off,white)
      for(let j=0;j<(off?6:3);j++){
        const id=(8+j+Math.floor(x+20))%7
        p.animate('person'+id,()=>person(id),off-19.685,19.351,-route,y+.019,pi/2,k*(.853+Math.abs(Math.sin(x))*.241),j*12.924+Math.abs(x),.054,true)
      }
    }
    for(const shift of off?[off,0]:[0])for(const z of [-12.73,-3,6.65,14.837]){
      b.box(x,ceiling-.052,z+shift,3.532,.084,.174,rail)
      b.box(x,ceiling-.107,z+shift,3.4,.056,.149,light,-1.37)
    }
    if(x!==-9.639)s.suspend(b,'trains','trains',x,y+2.484,1.806,2.758,ceiling)
  }
  for(const [u,v]of [[-22.456,-10.33],[-16.53,1.616],[-18.142,6.1],[-22.93,-5.211],[-13.395,-17.263],[7.961,4.193],[8.533,-2.06],[20.636,-9.411],[18.04,14.455],[10.006,-17.94],[-7.729,-10.469],[-10.84,5.617]])p.person(u,y+.018,v,pi*.37)
  s.suspend(b,'uk','metro',24.617,y+2.454,-14.292,3.56,ceiling)
  s.suspend(b,'bike','bike',24.6,y+2.514,7.012,3.384,ceiling)
  if(off)cityConcourse(b,gl,p,s,y,ceiling,off)
}

// Side rooms under the south bank. The four north-south routes stay
// uninterrupted and there is no second gateline between the two banks.
function cityConcourse(b:Batch,gl:Batch,p:Props,s:Signs,y:number,ceiling:number,off:number){
  const h=ceiling-y,center=off*.5
  const wall=(x:number,z:number,w:number,d:number,col=brick)=>b.box(x,y+h/2,z,w,h,d,col)
  for(const k of sides){
    const east=k>0,edge=east?55.68:49.59,accent=east?0x77382c:0x235066
    wall(edge*k,off,.359,37.5)
    wall(k*(edge+29.72)*.5,off-18.529,edge-29.72,.399)
    for(const side of sides)wall(k*29.717,off+side*10.726,.328,15.63,stone)
    b.box(k*29.718,y+2.659,off,.447,.782,5.941,accent)
    s.label(east?'lounge':'lockers',k*29.476,y+2.66,off,5.38,.742,k*pi/2)
    // Inset carpet at the lounge, terrazzo on the lockers side.
    const u=k*(east?43.53:37.855)
    b.slab(u,y+.011,off,12.414,33.211,east?0x9e6554:0x929f99)
    for(const t of sides){
      b.slab(u+t*5.889,y+.016,off,.136,32.439,east?stone:teal)
      b.slab(u,y+.016,off+t*16.293,11.904,.129,east?stone:teal)
      for(const j of [-2,-1,1,2]){
        const x=u+t*5.172,z=off+Math.sign(j)*(Math.abs(j)-.5)*7.019
        b.box(x,y+.335,z,.946,.643,1.449,rail)
        b.box(x,y+.698,z,.998,.091,1.519,stone)
        for(const v of sides)b.orb(x,y+.916,z+v*.303,.445,.546,.474,v<0?0x548150:0x76a358,5,3)
      }
    }
    for(let j=-2;j<=2;j++){
      const v=off+j*6.47
      const x=k*(edge-1.53)
      if(east){
        b.box(x,y+1.667,v,2.453,2.946,5.956,0x79432f)
        b.box(x-1.249,y+1.691,v,.161,1.84,5.244,stone)
        b.box(x-1.341,y+1.691,v,.071,1.681,4.971,0x608397,.56)
        for(const t of [-1,0,1])b.box(x-1.378,y+1.691,v+1.337*t,.127,1.693,.083,rail)
      }else{
        b.box(x,y+1.156,v,1.32,2.306,5.872,rail)
        for(let i=0;i<7;i++)for(let row=0;row<3;row++){
          const z=v+(i-3)*.791,t=y+.427+row*.722
          b.at(x+.666,t,z,-pi/2,()=>{
            b.panel(0,0,0,.746,.674,(i+row)%4?0x73939e:0xdbac37)
            b.panel(.243,.029,.009,.097,.184,navy)
          })
        }
      }
      b.box(u,y+.37,v,5.751,.687,1.469,accent)
      b.box(u,y+.93,v,5.763,.655,.277,accent)
      for(const i of sides)b.box(u,y+.735,v+.473*i,5.771,.089,.541,east?0xe9c385:0x86afbb)
      b.box(u,ceiling-.159,v,9.052,.084,.226,light,-1.331)
      p.person(u+k*3.689,y+.011,v,pi*.16*j)
      p.person(u-k*4.051,y+.011,v+1.636,pi*.4*j)
    }
    // Piers in line with the arches carry the transfer hall over the
    // old viaduct seam, clear of the direct paths to the lifts.
    for(const u of [2.321,14.422,23.543]){
      const x=k*u
      b.box(x,y+h/2,center,.541,h,.541,teal)
      b.box(x,y+.336,center,.881,.67,.864,stone)
      b.box(x,ceiling-.268,center,.889,.532,.924,stone)
      b.box(x,y+1.997,center,.571,.091,.582,yellow)
    }
    for(let i=0;i<4;i++)shop(b,gl,s,(['book','shop','bakery','coffee'] as const)[k<0?i:3-i],-9.639+2.431*k,y,off-11.55+7.7*i,k*pi/2,7.41)
    for(let i=0;i<3;i++)p.animate('person'+i,()=>person(i),-26.458,26.386,center+k*.718,
      y+.032,0,k*.911,18.376*i,.047,true)
  }
  b.slab(0,y+.021,center,55.921,3.48,0xb59b73)
  for(const k of sides)b.slab(0,y+.023,center+k*1.613,55.827,.095,stone)
  for(const [i,x] of passages.entries()){
    const route=(['west','passage','middle','east'] as const)[i]
    s.suspend(b,route,route,x,y+2.515,center,3.574,ceiling)
    if(i!==1)s.suspend(b,'trains','trains',x,y+2.482,off+1.808,3.047,ceiling)
    b.slab(x,y+.027,center,2.835,1.912,0xd7c7aa)
    for(const k of sides)b.slab(x+k*1.574,y+.009,center,.117,36.61-off,i===1?0xac6d46:0x67827b)
    for(const k of sides)b.slab(x+k*.49,y+.032,center,.152,3.517,white)
    for(let j=-1;j<=1;j++)p.person(x+1.561,y+.02,off+j*10.038+.618,pi*.91)
  }
  // The city-side foyer sits beneath the historic brick building.
  b.box(0,y-.166,off-29.444,111.624,.332,18.07,0xbdb29e)
  b.slab(-6.78,y+.011,off-28.526,51.61,14.211,0xd9c4a1)
  for(const v of [-34.254,-30.003,-25.752,-21.501]){
    b.slab(-6.78,y+.025,off+v,51.61,.132,0x876a54)
    for(const u of [-23.491,-14.302,-4.807,2.918,11.765,16.581]){
      const z=off+v
      b.box(u,y+1.713,z,.355,3.447,.373,teal)
      b.box(u,y+.292,z,.549,.591,.554,rail)
      b.box(u,y+2.947,z,.636,.289,.627,stone)
      b.box(u,y+2.714,z,.381,.095,.382,0xe4b454)
      b.slab(u,y+.031,z,1.028,1.032,0xab5736)
    }
  }
  s.suspend(b,'cityHall','trains',-8,y+2.496,off-32.337,5.1,ceiling)
  cuypersRooms(b,gl,p,s,y,ceiling,off)
  for(const x of passages){
    for(const k of sides){
      const u=x+k*.488
      b.slab(u,y+.03,off-27.322,.153,17.912,white)
      const id=Math.floor(Math.abs(x))%5
      p.animate('person'+id,()=>person(id),off-36.09,off-19.693,-u,y+.046,pi/2,k*.91,id*4.188,.014,true)
    }
    b.box(x,ceiling-.104,off-28.156,.193,.162,14.341,light,-.99)
  }
  cuyperspassage(b,p,s,y,ceiling,off)
}

// A pair of entrance rooms in the old building. The royal pavilion
// has a gated vestibule, a patterned runner and gilt wall panelling.
function cuypersRooms(b:Batch,gl:Batch,p:Props,s:Signs,y:number,ceiling:number,off:number){
  const z=off-29.643,h=ceiling-y,gold=0xd7ae60,red=0x883626
  const wall=(x:number,v:number,w:number,d:number,col:number)=>b.box(x,y+h/2,z+v,w,h,d,col)
  for(const k of sides){
    wall(31.903,7.071*k,18.318,.361,red)
    wall(22.68,4.695*k,.389,5.127,brick)
    wall(-36.633,7.053*k,24.975,.356,brick)
    wall(-24.512,4.951*k,.457,4.469,stone)
    b.box(31.878,y+.456,z+6.856*k,18.267,.891,.133,teal)
    b.box(31.878,y+.941,z+6.768*k,18.267,.091,.163,gold)
    for(let i=-2;i<=2;i++){
      const x=31.948+i*3.327
      b.box(x,y+1.871,z+6.843*k,2.328,1.705,.097,gold)
      b.box(x,y+1.87,z+6.781*k,2.146,1.529,.048,0x304d62)
      b.box(x,y+2.07,z+6.737*k,.069,1.103,.052,gold)
      b.box(x,y+2.14,z+6.737*k,1.671,.082,.052,gold)
    }
    b.box(31.901,y+.319,z+k*4.894,9.869,.637,1.144,red)
    b.box(31.901,y+.657,z+k*4.89,9.981,.153,1.236,gold)
    b.box(31.901,y+.874,z+k*5.442,9.967,.956,.212,red)
    b.slab(31.763,y+.036,z+k*2.018,17.904,.135,gold)
    shop(b,gl,s,k<0?'tickets':'shop',-37.219,y,z+5.083*k,k<0?0:pi,11.118)
    for(let j=0;j<4;j++)p.person(-41+j*3.068,y+.018,z+3.613*k,k*pi/2)
    for(let j=0;j<3;j++)ticketMachine(b,-47.823,y,z+k*(1.913+j*1.314),-pi/2)
    b.box(-30.423,y+.493,z+k*4.045,2.035,.967,1.019,teal)
    b.box(-30.423,y+1.015,z+k*4.045,2.125,.132,1.105,stone)
    p.person(-30.09,y+.025,z+k*3.111,pi*.197)
  }
  b.slab(31.763,y+.018,z,18.235,4.701,0x374961)
  // Star inlaid in the floor. All radii are inside the runner edges.
  for(let i=0;i<16;i++){
    const a=i*pi/8
    const pt=(t:number,r:number):Pt=>[31.763+Math.cos(t)*r,y+.041,z+Math.sin(t)*r]
    b.face(pt(0,0),pt(a+.196,.655),pt(a,i%2?1.079:1.861),pt(a-.196,.655),i%2?stone:gold)
  }
  for(let i=-6;i<=6;i++)b.box(22.672,y+1.081,z+i*.339,.058,2.137,.049,teal)
  b.box(22.663,y+2.142,z,.094,.086,4.301,gold)
  s.suspend(b,'royal','royal',22.663,y+2.574,z,4.269,ceiling,pi/2)
  s.suspend(b,'tickets','exit',-24.559,y+2.532,z,4.623,ceiling,-pi/2)
  for(const u of [-46.37,-36.98,-29.77,25.671,38.982])
    b.box(u,ceiling-.109,z,.158,.119,10.856,light,-1.049)
}

// Raised footway, low cycle lane and an original cobalt tile pattern.
// One texture replaces thousands of individual tile meshes.
function cuyperspassage(b:Batch,p:Props,s:Signs,y:number,ceiling:number,off:number){
  const lo=off-37.642,hi=18.733,center=(lo+hi)/2,length=hi-lo,h=ceiling-y
  const road=-53.841,foot=-50.823
  b.box(-55.658,y+h*.5,center,.139,h,length,0x3e5155)
  b.box(-49.589,y+h*.5,center,.164,h,length,stone)
  b.slab(road,y+.031,center,3.514,length,0xb55944)
  b.box(foot,y+.091,center,2.387,.185,length,0xbec5bf)
  b.box(-52.044,y+.127,center,.088,.087,length,light,-1.28)
  for(let z=lo+.8;z<hi;z+=2.041)b.slab(road,y+.044,z,.061,.738,white)
  for(const k of sides){
    const z=k>0?hi-.373:lo+.397
    s.suspend(b,'cycle','cycle',-52.662,y+2.516,z,4.937,ceiling)
    b.box(-52.68+k*2.334,ceiling-.123,center,.133,.088,length,light,-1.12)
    for(let j=0;j<4;j++){
      const id=(j+(k<0?1:4))%6
      if(j<3)p.animate('bike'+id,()=>bicycle(id,true),lo+1.081,hi-1.094,
        -road+k*.804,y+.048,pi/2,k*(3.358+k*.187),j*length/3+k*2.168,.02)
      p.animate('person'+id,()=>person(id),lo+.834,hi-.786,
        -foot+k*.42,y+.197,pi/2,k*(.879+.103*k),j*length/4+k*5.028,.046,true)
    }
  }
  const tiles=labelTexture(2048,128,g=>{
    g.fillStyle='#e9edde';g.fillRect(0,0,2048,128)
    for(let i=0;i<256;i++)for(let j=0;j<16;j++){
      const a=.48+.32*Math.sin(i*.061+j*.177)+.16*Math.cos(i*.131-j*.496)
      if(j<8-2.309*Math.sin(.143*i)-2.641*Math.sin(.063*i+j*.224))continue
      g.fillStyle=a>.63?'#1b467a':a>.47?'#3879aa':'#87bdd5'
      g.fillRect(i*8,j*8,7,7)
    }
    // A changing flotilla above the tiled waves.
    for(let i=0;i<8;i++){
      g.save();g.translate(112+i*249,67+Math.sin(i*3.411)*12);g.scale(i%2?-1:1,1)
      g.fillStyle='#123966'
      g.beginPath();g.moveTo(-89,-3);g.lineTo(87,-3);g.lineTo(54,11);g.lineTo(-53,11);g.fill()
      g.fillRect(-10,-58,4,57)
      for(const k of sides){
        g.fillStyle=k<0?'#31649c':'#79aecc'
        g.beginPath();g.moveTo(-8+k*6,-53);g.lineTo(-8+k*66,-7);g.lineTo(-8+k*6,-7);g.fill()
      }
      g.restore()
    }
    g.fillStyle='rgba(237,242,232,.46)'
    for(let i=0;i<2048;i+=8)g.fillRect(i,0,1,128)
    for(let j=0;j<128;j+=8)g.fillRect(0,j,2048,1)
  })
  placard(p.root,tiles,-49.813,y+1.647,center,length,2.706,pi/2)
}

function cityBus(regional:boolean){
  const b=new Batch(),paint=regional?0xc82c2e:0xe6eaea,accent=regional?0x3a4149:0x1971bc,glass=0x253c47
  b.box(0,1.471,0,11.52,2.338,2.346,paint)
  b.box(0,1.965,0,11.615,1.192,2.376,glass,.213)
  b.box(0,2.705,0,11.548,.269,2.358,paint)
  b.box(-1.38,2.966,0,5.717,.267,1.643,steel)
  for(const k of sides){
    b.box(0,1.218,k*1.18,11.46,.189,.074,accent)
    b.box(0,.533,k*1.18,11.415,.404,.058,accent)
    for(let j=-4;j<=4;j++)b.box(j*1.164,1.961,1.193*k,.081,1.173,.053,0x15272f)
    for(const u of [-3.51,3.449]){
      b.ring(u,.445,1.218*k,.456,.456,0x20252a,15)
      b.ring(u,.445,1.23*k,.266,.266,steel,12)
      b.ring(u,.445,1.24*k,.183,.121,rail,10)
    }
    b.box(5.788,.773,k*.854,.083,.133,.412,0xfff7b5,-1.45)
    b.box(-5.784,.829,k*.997,.088,.494,.159,0xf62023,-.892)
    b.box(5.696,2.197,k*1.239,.258,.388,.103,rail)
  }
  for(const u of [4.877,-.532]){
    b.box(u,1.412,1.224,1.402,2.039,.091,glass,.138)
    for(const k of [-1,0,1])b.box(u+k*.674,1.41,1.276,.053,2.057,.067,0x17242c)
    b.box(u,1.18,1.281,1.397,.072,.05,accent)
  }
  b.box(5.817,2.367,0,.053,.384,2.092,0x0f1c23)
  for(let j=0;j<9;j++)b.box(5.851,2.337+(j%2)*.039,.751-.158*j,.025,.117+(j%2)*.028,.122,0xf5ad25,-1.23)
  return b
}

// The IJsei barrel's orange-red lettering is mapped directly onto the
// curved glass. The steel hoops are separate so the skyline stays open.
function busRoof(b:Batch,gl:Batch,p:Props,y:number){
  const start=-45.8,stop=42.2,base=y+4.098,n=16
  const curve=(x:number,f:number,push=0):Pt=>[x,base+Math.sin(f*pi)*(4.928+push),24.923+Math.cos(f*pi)*(6.067+push)]
  const v:number[]=[],uv:number[]=[],idx:number[]=[]
  for(let i=0;i<n;i++){
    const a=i/n,d=(i+1)/n
    gl.face(curve(start,a),curve(stop,a),curve(stop,d),curve(start,d),0x98c2c9)
    b.beam(curve(start,a),curve(stop,a),i?.052:.211,steel)
    if(i>=9)continue
    const j=v.length/3
    for(const [l,t]of [[0,i],[1,i],[1,i+1],[0,i+1]]){
      v.push(...curve(start+1.7+l*(stop-start-3.4),t/n,.039));uv.push(l,t/9)
    }
    idx.push(j,j+1,j+2,j,j+2,j+3)
  }
  const map=labelTexture(2048,256,g=>{
    const ramp=g.createLinearGradient(0,0,0,256)
    ramp.addColorStop(0,'#ed6824');ramp.addColorStop(.43,'#ef5125');ramp.addColorStop(1,'#c8251b')
    g.fillStyle=ramp;g.textAlign='center';g.textBaseline='middle';g.font='900 298px Arial'
    Array.from('AMSTERDAM',(ch,i)=>g.fillText(ch,(i+.5)*2048/9,134,204))
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  p.root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.34})))
  for(let i=0;i<=32;i++){
    const x=start+i*(stop-start)/32
    for(let j=0;j<n;j++)b.beam(curve(x,j/n,.072),curve(x,(j+1)/n,.072),i%4?.055:.149,i%4?steel:rail)
    if(i%4)continue
    for(const k of sides){
      b.box(x,y+2.036,24.923+k*6.009,.195,4.207,.209,rail)
      b.beam([x,y+2.878,24.923+k*6],[x,y+4.101,24.923+k*5.104],.128,rail)
      b.box(x,y+.348,24.923+k*6.009,.343,.699,.31,steel)
    }
  }
  for(const u of [19.099,30.753]){
    b.box(-1.8,base,u,88,.223,.256,rail)
    b.box(-1.8,base-.162,u,87.945,.084,.124,light,-.78)
  }
}

function ijhal(b:Batch,gl:Batch,p:Props,s:Signs,rows:Ramp[],y:number,top:number){
  const x=12.53,z=20.886,road=top-.212,base=road-.477
  const aperture=cut(x-gap,x+gap,z)
  perforatedSlab(b,road,.477,[-45.8,42.2,18.753,31.149],[aperture],0x798489)
  perforatedSlab(b,top,.213,[-45.8,42.2,18.753,24.084],[aperture],0xcbbca5)
  ramp(b,gl,rows,x-gap,z,0,y,top,gap*2)
  for(const v of [aperture[2],aperture[3]])guard(b,gl,x,top,v,gap*2)
  guard(b,gl,x-gap,top,z,stairWidth*2,pi/2)
  // A cantilever over the road keeps the existing street and bike lane clear.
  for(let i=0;i<=12;i++){
    const u=-45.316+i*7.244
    b.cylinder(u,(y+base)/2,22.526,.197,base-y,steel,.235,8)
    b.box(u,base-.18,26.793,.338,.377,8.587,rail)
    b.beam([u,base-1.549,22.532],[u,base-.28,24.798],.309,rail)
    for(const k of sides){
      b.box(u,base-.022,19.129+k*.09,.369,.142,.31,rail)
      if(u<x-gap-1.1||u>x+gap+1.1){
        const d=u+1.421*k
        b.cylinder(d,base-.113,z,.956,.119,0x829395,1.064,16)
        b.slab(d,base-.182,z,1.062,.115,light,-1.07)
      }
    }
  }
  for(const v of [18.984,30.979]){
    b.box(-1.8,base+.026,v,87.998,.326,.174,steel)
    b.box(-1.8,base-.149,v,87.998,.076,.085,light,-.784)
  }
  for(const u of [-36.652,-25.6,-3.569,2.943,19.51,26.04,37.16]){
    b.box(u,base-.363,19.49,1.512,.36,.675,rail)
    for(let j=0;j<6;j++)b.orb(u-.654+j*.254,base-.437-(j%3)*.097,19.502,.232,.275+(j%3)*.095,.22,j%2?0x638f43:0x40783d,5,3)
  }
  s.suspend(b,'ij','north',-1.37,base-.813,21.479,3.496,base)
  s.suspend(b,'buses','buses',6.763,base-.866,20.872,3.034,base,pi/2)
  b.slab(-1.8,road+.012,27.492,87.992,6.785,0x54585a)
  b.box(-1.8,top-.042,24.036,87.988,.224,.167,white)
  b.box(-1.8,top-.041,30.858,87.99,.227,.287,white)
  guard(b,gl,-1.8,top,30.899,87.988)
  for(let u=-44;u<42;u+=4.16)b.slab(u,road+.023,27.43,2.088,.083,white)
  for(let n=0;n<4;n++){
    const u=-37.631+n*21.348,key:Tenancy=n===0?'a':n===1?'c':n===2?'g':'j'
    b.box(u,top+1.34,23.404,.114,2.684,.123,rail)
    b.box(u,top+2.704,23.404,2.638,.507,.177,navy)
    for(const k of sides)s.label(key,u,top+2.701,23.404+k*.097,2.552,.446,k>0?0:pi)
    for(let j=0;j<4;j++)p.person(u-2.667+j*1.23,top+.029,23.061+.377*(j%2),pi/2)
    for(let j=-5;j<5;j++)b.slab(u+j*1.218,road+.023,24.282,.603,.099,yellow)
  }
  busRamps(b,p,y,road)
  for(let i=0;i<6;i++)p.animate('person'+i,()=>person(i),-41.631,40.379,22.331+.357*(i%2),top+.031,0,i%2?1.024:-.956,12.893*i,.042,true)
  busRoof(b,gl,p,top)
}

// The bus lane leaves the bridge with a shallow S bend. It is already
// beside the main road before the deck drops into the cars' headroom.
function busRamps(b:Batch,p:Props,y:number,road:number){
  const asphalt=0x54585a
  const ease=(u:number)=>u<=0?0:u>=1?1:u*u*(3-2*u)
  const point=(x:number,d=0,h=0):Pt=>{
    const start=x<0?45.8:42.2
    const u=Math.abs(x)-start,f=ease((u-2.7)/(68.8-start-2.7))
    const turn=ease(u/16.368)
    return [x,road+.012-(road-y-.042)*f+h,27.492-5.235*turn+d*(1-.098*turn)]
  }
  const edge=(x:number)=>{
    const u=Math.abs(x)-(x<0?45.8:42.2)
    return 3.393+.224*ease((u-12)/5)+.421*Math.sin(pi*ease(u/16.368))
  }
  const strip=(x:number,u:number,a:number,v:number,h:number,c:number,off=0)=>{
    b.face(point(x,a,h),point(u,v,h),point(u,v+off,h),point(x,a+off,h),c)
  }
  for(const sign of sides){
    const start=sign<0?-45.8:42.2,finish=sign*68.8,n=18
    for(let j=0;j<n;j++){
      const x=start+(finish-start)*j/n,u=start+(finish-start)*(j+1)/n,r=edge(x),s=edge(u)
      b.face(point(x,-r),point(u,-s),point(u,s),point(x,r),asphalt)
      b.face(point(x,-r,-.366),point(u,-s,-.366),point(u,s,-.366),point(x,r,-.366),rail)
      if(j%3!==2)strip(x,u,-.044,-.044,.014,white,.088)
      for(const k of sides){
        b.face(point(x,k*r),point(u,k*s),point(u,k*s,-.366),point(x,k*r,-.366),steel)
        strip(x,u,k*(r-.291),k*(s-.291),.013,white,.063)
        if(j+2>=n)continue
        b.beam(point(x,k*r,.05),point(u,k*s,.05),.157,steel,.177)
        b.beam(point(x,k*r,.69),point(u,k*s,.69),.107,rail,.102)
        b.beam(point(x,k*r,.094),point(x,k*r,.69),.086,rail)
      }
      if(j===5||j===11){
        const [a,h,z]=point(x,-2.497,-.317)
        b.box(a,(h+y)/2,z,.481,h-y,.789,steel)
        b.box(a,h-.1,z+1.981,.586,.299,4.788,rail)
      }
    }
    b.slab(sign*66.738,y+.061,24.982,4.138,1.176,asphalt)
    for(let i=0;i<5;i++)b.slab(sign*(64.94+.87*i),y+.075,25.244,.451,.09,white)
    guardEnd(sign,start)
  }
  function guardEnd(k:number,x:number){
    b.box(x,road+.273,21.417,.188,.49,5.226,steel)
    b.box(x,road+1.139,21.417,.109,.127,5.226,rail)
    for(let j=0;j<5;j++)b.box(x,road+.788,19+j*1.19,.079,.727,.078,rail)
  }
  // Reuse the stop/brake timing used by Arnhem and Eindhoven. Orient each
  // bus by its axles, so it pitches and turns with the two ramps.
  const matrix=new T.Matrix4(),scale=new T.Vector3(),angle=new T.Euler(0,0,0,'YXZ')
  for(const k of sides){
    const key=k<0?'asd-gvb':'asd-rnet',offset=k<0?-1.537:1.509
    p.animate(key,()=>cityBus(k>0),-68.8,68.8,27.492+offset,road+.029,0,k<0?-4.032:4.672,k<0?80.283:45.539,0,false,
      {at:k<0?-16.21:24.816,wait:k<0?12.48:5.29})
    p.updates.push(()=>{
      const mesh=p.moving.get(key)?.mesh
      if(!mesh)return
      mesh.getMatrixAt(0,matrix)
      const x=matrix.elements[12]
      if(x>-41&&x<37.5)return
      const size=matrix.getMaxScaleOnAxis(),half=3.47*size
      const [,ay,az]=point(x-half,offset),[,by,bz]=point(x+half,offset)
      angle.y=-Math.atan2(bz-az,2*half)+(k<0?pi:0)
      angle.z=k*Math.atan2(by-ay,Math.hypot(2*half,bz-az))
      matrix.makeRotationFromEuler(angle).scale(scale.setScalar(size)).setPosition(x,(ay+by)/2+.018,(az+bz)/2)
      mesh.setMatrixAt(0,matrix)
      mesh.instanceMatrix.needsUpdate=true
    })
  }
}

// A section through the IJboulevard bicycle garage. Its roof stays below
// the quay and the running water, and the pedestrian connector underpasses
// the existing road. Only the stairwell in the concourse breaks the paving.
function bicycleStore(b:Batch,gl:Batch,p:Props,s:Signs,y:number,g:number){
  const base=g-4.68,ceiling=g-.772,h=ceiling-base
  const [left,right,lo,hi]=bikeWell,x=(left+right)/2,width=right-left
  stairs(b,x,base,hi,-pi/2,hi-lo,y-base,width-.272)
  for(const k of sides){
    const u=x+k*(width/2-.115)
    guard(b,gl,x+k*width/2,y,(lo+hi)/2,hi-lo,pi/2)
    b.box(x+k*(width/2+.067),base+(y-base)/2,(lo+hi)/2,.174,y-base,hi-lo,0xd5cdbb)
    b.beam([u,base+.188,hi],[u,y+.188,lo],.151,rail,.183)
    b.box(x+k*(width/2+.068),base+h/2,(hi+37.41)/2,.181,h,37.41-hi,0xd1c6ad,-.18)
    b.box(u,ceiling-.195,(hi+37.4)/2,.097,.109,37.4-hi,light,-1.33)
    b.box(u,base+.978,(hi+37.4)/2,.071,.091,37.4-hi,teal)
    b.box(u,base+.133,(hi+37.4)/2,.072,.266,37.4-hi,rail)
  }
  guard(b,gl,x,y,hi,width)
  b.box(x,base+(y-base)/2,lo-.035,width,y-base,.111,0x656760)
  b.box(x,base-.098,(hi+37.4)/2,width+.188,.196,37.4-hi,0xb5b7a8)
  b.box(x,ceiling+.1,(hi+37.4)/2,width+.188,.2,37.4-hi,0x899295)
  s.suspend(b,'ij','store',x,ceiling-.832,29,3,ceiling)
  for(const k of sides)p.animate('person'+(k+2),()=>person(k+2),18.36,40,-x+k*.55,base+.026,pi/2,k*.839,k*9.7,.037,true)
  b.box(0,base-.108,46.55,56,.216,18.3,0x999c91,-.15)
  b.box(0,ceiling+.151,46.55,56.4,.302,18.52,0xd8d2bf)
  b.box(-2.609,base+h/2,37.32,50.778,h,.184,0xa57951)
  b.box(27.26,base+h/2,37.32,1.68,h,.184,0xa57951)
  for(const k of sides){
    b.box(k*28,base+h/2,46.54,.231,h,18.49,0x805e42,-.16)
    for(let j=0;j<39;j++)b.box(27.859*k,base+h/2,37.591+j*.467,.128,h,.202,0xc59064,-.22)
    b.box(k*27.671,base+.271,46.53,.266,.576,18.25,0xdcd9c5)
    b.box(k*27.641,ceiling-.18,46.53,.211,.115,18.24,light,-1.32)
    b.box(k*27.484,base+2.234,46.55,.188,1.014,6.04,teal)
    s.label('store',k*27.377,base+2.238,46.55,5.943,.902,k*pi/2)
  }
  b.box(0,base+h/2,55.73,56,h,.181,0xa57951)
  for(let i=0;i<122;i++){
    const u=-27.612+i*.454
    b.box(u,base+h/2,55.538,.228,h,.142,0xc48b5f,-.22)
    if(u<22.52)b.box(u,base+h/2,37.541,.23,h,.13,0xb9865c,-.19)
  }
  for(const k of sides){
    b.slab(0,base+.013,46.55+k*1.26,55,.113,white,-.29)
    b.box(0,ceiling-.089,46.55+k*1.79,55.41,.128,.135,light,-1.34)
    b.box(0,ceiling-.089,46.55+k*7.015,55.41,.128,.135,light,-1.34)
  }
  for(let i=-4;i<=4;i++){
    const u=i*5.711
    b.slab(u,base+.022,46.55,2.421,.067,white,-.29)
    for(const k of sides){
      const z=46.55+k*3.21
      b.cylinder(u,base+1.254,z,.189,2.51,0xeae9d8,.262,8,-.17)
      b.cylinder(u,base+2.978,z,.262,.945,0xeae9d8,.573,10,-.19)
      b.cylinder(u,ceiling-.258,z,.572,.517,0xeae9d8,1.152,12,-.33)
      b.cylinder(u,base+.217,z,.283,.431,rail,.258,8)
    }
  }
  for(const k of sides){
    const z=46.55+k*5.05
    for(let j=0;j<4;j++){
      const u=-19.73+j*11.32
      for(const v of sides)b.box(u+v*4.314,base+1.323,z,.105,2.64,.111,rail)
      b.box(u,base+2.65,z,8.74,.152,.154,rail)
      b.box(u,base+2.533,z,8.52,.066,.126,light,-1.27)
      for(let n=0;n<2;n++){
        const height=base+.125+n*1.232
        b.box(u,height-.047,z,8.818,.105,1.779,0x65757b,-.15)
        for(let i=0;i<12;i++){
          const x=u+(i-5.5)*.724
          b.box(x,height+.021,z,.136,.047,1.891,steel)
          if((5*i+3*j+2*k+n)%7===0)continue
          const id=(i+5*j+n+2+k)%5
          p.place('park'+id,()=>bicycle(id,false),x,height+.053,z,k*pi/2,.963)
        }
      }
    }
  }
  for(const u of [-20,0,17])s.suspend(b,'park','store',u,base+2.792,46.56,3.231,ceiling,pi/2)
  for(let i=0;i<4;i++)p.animate('person'+i,()=>person(i),-25.25,25.386,46.55+(i%2?-.68:.68),base+.024,0,i%2?-.85:.975,10.97*i,.064,true)
}

export function amsterdam(st:Station,b:Batch,gl:Batch,p:Props,screen:T.Texture){
  const y=st.ground+.224,top=st.y+1.046,ceiling=st.y-.771
  const rows:Ramp[]=[],signs=new Signs()
  amsterdamDeck(st,b)
  amsterdamCanopies(st,b,gl)
  concourse(st,b,gl,p,signs,screen,y,ceiling)
  connections(b,gl,p,signs,platforms(st),rows,y,top)
  ijhal(b,gl,p,signs,rows,y,top)
  bicycleStore(b,gl,p,signs,y,st.ground)
  const start=p.root.children.length
  runEscalators(p,rows)
  if(st.wing){
    const center=st.wing.annex/2
    for(const mesh of p.root.children.slice(start))if(mesh instanceof T.InstancedMesh){
      mesh.boundingSphere=new T.Sphere(new T.Vector3(5,(top+y)/2,center),46.51)
    }
  }
  signs.add(p)
}

