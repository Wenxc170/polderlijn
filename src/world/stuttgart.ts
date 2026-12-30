import type {Station} from '../core/network.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import {islands} from '../core/fixtures.ts'
import {joinIslands,surfaceBanks} from './terminalBanks.ts'
import type {Props} from './props.ts'

// The Bonatz head house and today's buffer-stop station, not the future
// Stuttgart 21 through station. The ground-level banks meet at one Querbahnsteig.
const pi=Math.PI,stone=0xcbb89b,light=0xe6d3ae,tan=0xb5a182,roof=0x536168
const steel=0x526067,iron=0x35434a,glass=0x273841,ivory=0xe6e6dc
const brass=0xc9ab6a,strip=0xffedc1
const baseX=-62.17,towerZ=1.14,towerSize=9.68
// Keep each end fixed to its own wall. The extra length belongs to the
// open colonnade: neither the clock nor a ticket hall should be stretched.
function housePlan(st:Station){
  const mid=st.forecourt*.5,offset=mid-19.73
  const span=st.forecourt+39.26,n=Math.round((span-47)/3.19)
  const length=32.04+2*offset
  return {mid,offset,span,n,length,shift:33.08+offset}
}
export const bufferFace=54.76
const head=-(bufferFace+1.82)
export const towerCentre=(st:Station)=>st.local(baseX-towerZ,st.forecourt+13.35)

// The neighbouring district previously substituted a single gabled house
// for the entire terminus. Keep the silhouette, cross-hall and all its banks
// visible all the way through the transition to the detailed tile.
export function stuttgartApproach(st:Station,b:Batch){
  const {mid,offset,span,length,n,shift}=housePlan(st),y=st.ground+.113
  joinIslands(st,b,head)
  b.box(-58.728,st.y-.713,mid,4.816,3.533,span,stone)
  b.box(-52.823,st.y+9.932,mid,13.764,.532,span+.111,0x87a8ac)
  for(const s of [-1,1])b.box(-52.823,st.y+10.316,mid+s*(span/2-.438),13.842,.451,.396,iron)
  b.at(baseX,y,mid,pi/2,()=>{
    b.box(-11.666,5.983,.938,80.569+2*offset,12.045,4.575,stone)
    b.box(-11.666,12.072,.938,80.679+2*offset,.242,4.692,roof)
    b.panel(-12.606,4.102,3.259,length-.316,8.088,glass,.273)
    for(let i=0;i<=n;i++)b.box(-28.5-offset+i*(length-.38)/n,4.251,4.173,.699,8.533,2.096,stone)
    for(const [x,w,h,z] of [[11.924+offset,17.512,18.237,5.476],[-34.575-offset,12.359,14.141,4.311]]){
      b.box(x,h*.5,z-3.163,w,h,6.313,light)
      b.box(x,h+.076,z-3.163,w+.162,.213,6.38,roof)
      b.panel(x,h*.35,z+.027,w*.763,h*.701,glass,.264)
    }
    b.panel(11.924+offset,9.12,5.563,3.687,2.566,0xe30613)
    b.box(shift,16.127,towerZ,towerSize,32.337,towerSize,stone)
    b.box(shift+5.578,4.182,0,1.738,8.365,4.363,stone)
    for(let k=0;k<4;k++)b.at(shift,0,towerZ,pi*.5*k,()=>{
      b.ring(0,26.56,4.912,3.271,3.271,0x914029,16)
      b.ring(0,26.56,4.97,3.381,.206,brass,16)
      for(const j of [-1,0,1])b.panel(1.967*j,15.67,4.902,.721,11.711,glass,.146)
    })
    b.box(shift,33.579,towerZ,.281,2.634,.254,steel)
    b.ring(shift,37.304,towerZ,2.554,.154,ivory,16,-.431)
    for(const [x,w,l,h] of [[-46.172-offset,10.984,50.127,10.867],[40.781+offset,2.807,36.216,8.371]]){
      b.box(x,h*.5,-l*.5,w,h,l,stone)
      b.box(x,h+.076,-l*.5,w+.144,.223,l,roof)
      for(let j=3;j<l-1;j+=3)b.box(x,4.694,-j,w+.087,5.811,1.431,glass,.181)
    }
  })
}

function clock(p:Props){
  // A single clock texture serves all four walls and only changes once per minute.
  const paint=(g:CanvasRenderingContext2D,time:number)=>{
    g.save()
    g.translate(128,128)
    function disk(r:number,ink:string){
      g.fillStyle=ink;g.beginPath();g.arc(0,0,r,0,pi*2);g.fill()
    }
    disk(127,'#453526');disk(124,'#d1b98a');disk(119,'#562b1e');disk(113,'#974125')
    const fade=g.createLinearGradient(0,-115,0,115)
    fade.addColorStop(0,'#602919');fade.addColorStop(1,'#b1542f')
    g.fillStyle=fade;g.beginPath();g.arc(0,0,111,0,pi*2);g.fill()
    for(let j=0;j<60;j++){
      const h=j%5===0
      g.fillStyle=h?'#ffdf97':'#e5b072'
      g.fillRect(h?-4:-1.3,-110,h?8:2.6,h?21:7)
      g.rotate(pi/30)
    }
    for(const [a,l,w] of [[time*pi/21600,68,11],[time*pi/1800,93,8]]){
      g.save();g.rotate(a)
      g.fillStyle='#39211a';g.fillRect(2-w*.5,2-l,w,l+16)
      g.fillStyle='#ffe8ab';g.fillRect(-w*.5,-l,w,l+16)
      g.restore()
    }
    disk(9,'#e3bf74');disk(4,'#674132')
    g.restore()
  }
  const tex=labelTexture(256,256,g=>paint(g,0))
  let last=-1
  p.updates.push(sim=>{
    const minute=Math.floor(sim.weather.clock/60)
    if(minute===last)return
    last=minute
    paint(tex.image.getContext('2d')!,minute*60)
    tex.needsUpdate=true
  })
  return tex
}

function cornice(b:Batch,x:number,z:number,w:number,d:number,h:number,tone=stone){
  b.box(x,h*.5-.08,z,w,h+.16,d,tone,0,false)
  b.box(x,.278,z,w+.094,.56,d+.094,tan)
  b.box(x,h-.131,z,w+.296,.246,d+.287,light)
  b.box(x,h+.051,z,w+.346,.134,d+.332,iron)
  b.box(x,h+.119,z,w-.316,.075,d-.312,roof)
  for(const s of [-1,1]){
    b.box(x,h+.254,z+s*(d*.5-.094),w,.313,.19,tan)
    b.box(x+s*(w*.5-.096),h+.263,z,.193,.334,d,stone)
  }
}

function tower(b:Batch,p:Props,shift:number){
  const size=towerSize,r=size*.5,h=32.34,face=clock(p)
  cornice(b,shift,towerZ,size,size,h,0xc6ae8b)
  for(let j=0;j<4;j++){
    const a=pi*.5*j
    b.at(shift,0,towerZ,a,()=>{
      const z=r+.014
      // Local transform includes the quarter turn of the street façade.
      // Clock and masonry therefore rotate and translate together.
      const point=(j:number):Pt=>[3.347*Math.cos(pi*j/20),26.56+3.347*Math.sin(pi*j/20),z+.15]
      for(let i=0;i<40;i++)b.beam(point(i),point(i+1),.131,brass,.293)
      placard(p.root,face,...b.transform(0,26.56,z+.298),6.63,6.63,a+pi*.5)
      b.box(0,30.956,z,size,.123,.149,light)
      for(let i=-1;i<=1;i++){
        const x=i*1.967
        b.box(x,15.67,z,.761,11.67,.084,0x876e56)
        b.panel(x,15.64,z+.052,.581,11.412,glass,.147)
        for(let l=0;l<4;l++)b.box(x,11.621+l*2.71,z+.093,.657,.086,.119,iron)
        b.box(x,9.863,z+.079,.944,.195,.28,light)
        if(j!==0&&j!==3)continue
        b.box(x,3.449,z,1.27,5.646,.127,iron)
        b.panel(x,3.433,z+.088,1.071,5.311,glass,.328)
        b.box(x,4.086,z+.132,1.225,.13,.156,brass)
      }
      for(let row=1;row<=18;row++)b.panel(0,row*1.214+.11,z-.003,size-.06,.021,tan)
    })
  }
  b.box(shift,h+.147,towerZ,4.958,.661,4.776,iron)
  b.cylinder(shift,h+1.363,towerZ,.189,2.387,iron,.127)
  for(const s of [-1,1])b.beam([shift+s*1.63,h+.37,towerZ],[shift,h+2.332,towerZ],.112,steel)
  const ring=new Batch()
  const v=(i:number):Pt=>[2.55*Math.sin(pi*i/24),2.55*Math.cos(pi*i/24),0]
  for(let i=0;i<48;i++)ring.beam(v(i),v(i+1),.189,ivory,.196,-.675)
  for(let i=0;i<3;i++)ring.beam([0,0,0],v(i*16),.29,ivory,.255,-.55)
  const emblem=ring.mesh()
  emblem.position.set(...b.transform(shift,h+4.964,towerZ))
  p.root.add(emblem)
  p.updates.push(sim=>emblem.rotation.y=-pi*.5-sim.sceneTime*pi/24)
}

// A deep recessed glazed arch between the sandstone pylons of each ticket hall.
function portal(b:Batch,x:number,w:number,h:number,major:boolean){
  const z=major?5.476:4.311,depth=major?5.973:4.867,r=w*.392
  const crown=h-(major?2.191:1.732),spring=crown-r
  cornice(b,x,z-depth*.5-.64,w,depth,h,light)
  b.box(x,spring*.5,z-.542,2*r,spring,.163,glass,.227)
  const v=(i:number,s:number,d:number):Pt=>[x+Math.cos(i*pi/24)*s,spring+Math.sin(i*pi/24)*s,z+d]
  for(let i=0;i<24;i++){
    b.face([x,spring,z-.469],v(i,r,-.469),v(i+1,r,-.469),null,glass,.207)
    b.face(v(i,r,-.485),v(i,r,.072),v(i+1,r,.072),v(i+1,r,-.485),tan)
    b.face(v(i,r,.072),v(i,r+.618,.072),v(i+1,r+.618,.072),v(i+1,r,.072),i%3?stone:0xd2bc96)
    if(i%2===0)b.beam([x,spring,z-.301],v(i,r,-.301),.109,iron)
  }
  for(const s of [-1,1]){
    const d=w*.5-r
    b.box(x+s*(r+d*.5),spring*.5,z-.317,d,spring,.779,stone)
    b.box(x+s*(r+.357),spring*.5,z,.627,spring,.16,light)
    b.box(x+s*(w*.5-.29),h*.5,z-.207,.591,h,.568,stone)
    b.box(x+s*(w*.5-.29),1.039,z-.155,.672,2.087,.699,tan)
  }
  for(let i=-5;i<=5;i++)b.box(x+r*i/6,spring*.5,z-.382,.133,spring,.214,iron)
  for(const y of [3.714,spring])b.box(x,y,z-.298,2*r,.296,.35,brass)
  for(let i=-2;i<=2;i++){
    b.box(x+i*r*.39,1.828,z-.2,r*.349,3.576,.204,iron)
    b.panel(x+i*r*.39,1.821,z-.087,r*.294,3.136,0x334d5a,.436)
  }
  b.box(x,3.934,z+.26,2*r+.412,.224,1.402,iron)
  b.box(x,3.808,z+.79,r*1.83,.09,.147,strip,-.787)
}

function gallery(b:Batch,length:number,n:number){
  const step=(length-.31)/n,edge=-12.67-step*n*.5
  cornice(b,-12.67,1.03,length,4.276,11.97)
  b.box(-12.674,9.089,3.91,length-.217,1.691,2.676,stone)
  b.box(-12.674,9.896,3.89,length+.192,.139,2.857,light)
  b.box(-12.674,4.094,3.912,length-.004,.232,2.234,roof)
  for(let i=0;i<n;i++){
    const x=edge+(i+.5)*step
    b.panel(x,4.252,3.197,2.646,7.823,glass,.326)
    b.panel(x,10.916,3.199,1.543,1.145,iron,.149)
    b.box(x,4.103,3.27,2.69,.203,.214,tan)
    b.box(x,4.25,3.274,.122,7.79,.21,steel)
    b.box(x,8.116,4.361,1.961,.123,.238,strip,-.782)
  }
  for(let i=0;i<=n;i++){
    const x=edge+i*step
    b.box(x,4.194,4.735,.691,8.388,.998,stone)
    b.box(x,.548,4.739,.777,1.119,1.145,tan)
    b.box(x,7.986,4.746,.834,.371,1.174,light)
  }
}

function stationWing(b:Batch,x:number,w:number,end:number,h:number){
  const start=2.17,depth=start+end
  cornice(b,x,start-depth/2,w,depth,h)
  for(const s of [-1,1]){
    b.at(x,0,start-depth/2,s*pi/2,()=>{
      const n=Math.floor(depth/3.189),z=w*.5+.046
      for(let i=0;i<n;i++){
        const u=(i+.5-n*.5)*depth/n
        for(const y of [2.372,6.079,9.156]){
          if(y+1.27>h)continue
          b.panel(u,y,z,1.679,y<4?2.963:1.947,glass,i%3?.237:.111)
          b.box(u,y,z+.04,.112,y<4?2.965:1.957,.148,roof)
          b.box(u,y+.569,z+.063,1.767,.091,.144,roof)
          b.box(u,y+(y<4?-1.491:-1.012),z+.069,1.932,.165,.201,light)
        }
      }
      b.box(0,4.268,z,depth,.213,.22,light)
      b.box(0,h-.828,z,depth,.156,.167,tan)
    })
  }
  for(let j=0;j<Math.floor(depth/10);j++){
    b.box(x,h+.357,-j*10-3.31,w*.59,.455,4.226,iron)
    b.box(x,h+.601,-j*10-3.31,w*.557,.114,4.121,0x7e9295)
  }
}

function crossHall(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>,exit:ReturnType<typeof labelTexture>){
  const {mid:m,span,shift}=housePlan(st),banks=surfaceBanks(st)
  const base=st.ground+.106,top=st.y+1.046,h=top+8.86
  // Continue every platform past the buffer beams. The clear ends are behind
  // the longest six-car train, where the passenger routes can meet safely.
  b.box(-58.92,(base+top)/2-.061,m,4.914,top-base+.115,span,0xd2c8b7)
  joinIslands(st,b,head,true)
  // A continuous inner façade backs the departure indicators. Its base
  // leaves a full strip of floor between the buffer ends and the shops.
  b.at(-60.737,top,m-5.719,-pi/2,()=>{
    const w=span-11.444,n=Math.round(w/4.443)
    b.box(0,4.123,-.114,w,8.294,.676,stone)
    for(let j=0;j<n;j++){
      const x=(j-(n-1)*.5)*(w-1.076)/n
      b.panel(x,2.244,.249,3.979,4.47,glass,j%3?.348:.157)
      b.box(x,2.164,.33,.112,4.352,.146,steel)
      b.box(x,4.304,.374,4.123,.415,.299,j%3?0x26425b:0x853b2e)
      b.box(x,4.058,.496,3.479,.111,.102,strip,-.931)
      b.box(x,2.322,.471,3.71,.126,.177,brass)
      b.panel(x,6.452,.252,3.576,2.811,glass,.236)
      for(const k of [-1,1])b.box(x+k*.59,6.469,.314,.112,2.823,.157,tan)
    }
    b.box(0,4.812,.843,w-.039,.238,1.482,steel)
    b.box(0,8.323,.584,w-.044,.584,1.762,roof)
  })
  // The projecting tower narrows the path. Return the inner wall into
  // the stonework here, with a recessed way down towards the city platforms.
  const faceX=baseX-towerZ+towerSize*.5,corner=m+shift-towerSize*.5
  b.box(-59.458,top+4.156,corner-.135,2.795,8.396,.568,stone)
  b.at(faceX,top,m+shift,-pi/2,()=>{
    b.panel(0,2.379,.042,7.792,4.674,glass,.291)
    for(let i=-3;i<=3;i++){
      b.box(i*1.292,2.369,.113,.108,4.661,.142,steel)
      if(i%2===0)b.box(i*1.292,1.142,.217,.653,.074,.071,brass)
    }
    b.panel(0,1.412,.191,7.597,.081,ivory)
    b.box(0,2.623,.114,7.826,.112,.161,brass)
    b.box(0,4.823,.29,8.271,.272,.785,light)
    b.box(0,4.647,.501,7.621,.109,.109,strip,-.828)
    b.box(0,3.671,.191,3.486,1.112,.285,iron)
    placard(p.root,exit,...b.transform(0,3.671,.348),3.381,.978,-pi/2)
    for(const k of [-1,1])b.box(k*3.968,2.364,.125,.279,4.748,.303,tan)
  })
  // A stair down the north edge connects the transverse platform to the
  // forecourt without crossing any of the dead-end tracks.
  const step=(top-base)/17
  for(let j=0;j<17;j++){
    const rise=step*(17-j)
    b.box(-56.532+j*.347,base+rise*.5,-19.643,.36,rise,2.036,0xb5b0a4)
  }
  for(const z of [-20.601,-18.667]){
    b.beam([-56.567,top+1.089,z],[-50.626,base+1.076,z],.086,iron)
    for(let j=0;j<6;j++)b.box(-56.516+j*1.153,top+.501-j*(top-base)/5,z,.077,1.225,.083,iron)
  }
  for(const {annex:z} of banks){
    b.box(-59.528,top+4.513,z,.311,3.686,9.633,iron)
    placard(p.root,board,-59.359,top+4.513,z,9.351,3.504,-pi/2)
    for(let j=-1;j<=1;j++)b.box(-59.533,top+7.54,z+j*4.559,.17,2.638,.206,iron)
    for(let j=0;j<18;j++){
      const v=z-16.18+j*1.89+p.rng.range(-.486,.486)
      p.person(p.rng.range(v>corner-.816?faceX+.846:-59.327,-56.991),top+.009,v,p.rng.range(0,6))
    }
  }
  const face=-52.822,n=6*banks.length,bay=span/n
  for(let i=0;i<=n;i++){
    const z=m+(i-n*.5)*bay
    b.box(face,h-.284,z,13.743,.44,.293,steel)
    for(const s of [-1,1]){
      b.beam([face,h+1.907,z],[face+6.83*s,h-.013,z],.227,0xb1bbb6)
      b.beam([face,h+1.872,z],[face+3.491*s,h-.102,z],.15,steel)
    }
    if(i===n)break
    const v=z+bay*.5
    gl.face([face,h+1.978,z],[face,h+1.978,z+bay],[face+6.871,h,z+bay],[face+6.871,h,z],0xa2c3c7)
    b.beam([face-6.779,h+.059,v],[face,h+1.958,v],.194,0xa2afa8,bay+.022)
    b.box(face,h-.522,v,4.764,.113,.232,strip,-.88)
    for(const d of [0,1.71,3.42,5.13])b.box(face+d,h+1.94-d*.279,v,.142,.116,bay+.02,ivory)
  }
  for(const a of [-1,1]){
    b.box(face+6.781*a,h-.319,m,.421,.614,span+.105,iron)
    b.box(face+6.732*a,h-.494,m,.544,.116,span-.072,0xd2cbb4)
  }
  for(const bank of banks)for(const dz of new Set(islands(bank))){
    const z=bank.annex+dz
    b.box(-48.613,top+4.311,z,.394,8.613,.415,steel)
    for(const s of [-1,1])b.beam([-48.613,top+6.241,z],[-46.25,h-.377,z+3.132*s],.174,steel)
  }
}

// A row of island roofs with a narrow lantern above the passenger path.
// Set the trusses clear of the clocks, poles, seats and display boards.
export function stuttgartCanopy(b:Batch,gl:Batch,y:number,z:number){
  const a=-48.497,d=40.49,m=(a+d)*.5,w=d-a,top=y+6.266
  const columns=[-40.811,-35.26,-17.079,-10.781,-4.235,4.235,10.112,17.185,25.084,35.554,39.279]
  for(const s of [-1,1]){
    b.box(m,top,z+s*2.014,w,.221,2.065,0xcbd2cc)
    b.box(m,top-.126,z+s*2.983,w,.309,.193,steel)
    b.box(m,top-.148,z+s*1.307,w-.173,.124,.228,strip,-.842)
    gl.face([a,top+.094,z+s*1.015],[d,top+.094,z+s*1.015],[d,top+.564,z],[a,top+.564,z],0xa6d1d0)
  }
  b.box(m,top+.541,z,w,.141,.151,steel)
  for(const x of columns){
    b.box(x,y+3.675,z,.159,5.259,.206,steel)
    b.box(x,y+1.335,z,.334,.585,.349,0xbdb6ab)
    b.box(x,top-.155,z,.167,.204,5.818,iron)
    for(const k of [-1,1]){
      b.beam([x,top-1.496,z],[x,top-.183,z+k*2.532],.137,steel)
      b.beam([x,top+.109,z+k*1.027],[x,top+.553,z],.094,ivory)
    }
  }
}

export function stuttgart(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>,logo:(p:Props,x:number,y:number,z:number,w:number,angle:number)=>void){
  const y=st.ground+.116,{mid,offset,shift,length,n}=housePlan(st)
  const exit=labelTexture(294,85,g=>{
    g.fillStyle='#164677';g.fillRect(0,0,294,85)
    g.fillStyle='#168351';g.beginPath();g.arc(45,42,37,0,2*pi);g.fill()
    g.font='bold 62px Arial';g.fillStyle='white';g.fillText('S',24,65)
    g.fillText('U',100,65);g.fillText('↓',206,62)
  })
  crossHall(st,b,gl,p,board,exit)
  b.at(baseX,y,mid,pi/2,()=>{
    // Retain the asymmetry of the Bonatzbau: north ticket hall, open
    // colonnade, high Königstraße arch and tower at the Schlossgarten end.
    stationWing(b,-46.172-offset,10.984,50.127,10.867)
    stationWing(b,40.781+offset,2.807,36.216,8.371)
    cornice(b,shift+5.578,0,1.738,4.363,8.371)
    for(const x of [-46.17-offset,24.474+offset]){
      const w=x<0?11.043:7.513
      cornice(b,x,1.127,w,5.188,x<0?11.741:12.785)
      for(let j=-1;j<=1;j++)for(let k=0;k<3;k++){
        const u=x+j*w*.31,v=2.237+k*3.646
        b.panel(u,v,3.753,w*.186,k?2.018:3.077,glass,.281)
        b.box(u,v,3.801,.101,k?2.022:3.096,.117,iron)
        b.box(u,v+.457,3.827,w*.191,.103,.122,iron)
      }
    }
    gallery(b,length,n)
    portal(b,-34.575-offset,12.359,14.141,false)
    portal(b,11.924+offset,17.512,18.237,true)
    tower(b,p,shift)
    logo(p,...b.transform(11.924+offset,9.122,5.354),3.683,pi/2)
    const name=labelTexture(784,74,g=>{
      g.fillStyle='#f9efd8';g.textAlign='center';g.font='bold 62px Arial'
      g.fillText('STUTTGART   HAUPTBAHNHOF',392,59,764)
    })
    b.box(-12.67,8.917,5.287,25.948,1.637,.168,iron)
    placard(p.root,name,...b.transform(-12.67,8.912,5.382),25.761,1.534,pi/2)
    placard(p.root,exit,...b.transform(-34.575-offset,5.197,4.567),4.271,1.234,pi/2)
    // Glass access pavilion on Arnulf-Klett-Platz. The adjoining bicycle
    // shelter uses exactly the same finish. Keep the flagpoles unobstructed.
    b.at(-35.231-offset,0,15.213,0,()=>{
      b.box(0,.116,0,8.67,.231,4.674,0x918c81)
      b.box(0,1.657,0,7.973,3.02,3.966,glass,.16)
      b.box(0,3.315,0,8.735,.323,4.839,0xc1c7bf)
      b.box(0,3.112,0,8.416,.118,4.647,steel)
      for(const k of [-1,1]){
        b.panel(0,1.692,k*2.002,7.89,2.866,0x425f68,.231)
        for(let j=-3;j<=3;j++)b.box(j*1.299,1.669,k*2.059,.103,2.943,.157,steel)
        b.box(0,3.234,k*2.173,3.086,1.034,.213,iron)
        placard(p.root,exit,...b.transform(0,3.239,k*2.29),2.941,.913,k>0?pi/2:-pi/2)
      }
    })
  })
}
