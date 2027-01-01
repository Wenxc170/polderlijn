import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import type {Station} from '../core/network.ts'
import {car,type Props} from './props.ts'
import {CurtainWall} from './curtainWall.ts'
import {cityDeck} from './cityDecks.ts'
import {airportBus,schipholPlaza} from './schiphol.ts'
import {sign as waymark} from './hubDetails.ts'
import {wells} from './foyer.ts'
import {directHall} from '../core/concourse.ts'
import {perforatedSlab} from './berlin.ts'
import {clock} from './architecture.ts'
import {TAU} from '../core/math.ts'

const pi=Math.PI,white=0xefefe6,stone=0xb1afa3,steel=0x536674,slate=0x304252
const blue=0x153a70,gold=0xf9c222,glass=0x4d7383,brick=0xa95c43,teal=0x337971
const air=new Set(['DFFLU','DMFHM','DBFBB','DAAI','DTFL','DKFKB','DHLGF','DKDF','DDKTF'])
const metro=new Set(['DMMP','DMKA','DMIT','DMRP'])
const sign=(p:Props,b:Batch,x:number,y:number,z:number,w:number,title:string,bg=blue,fg='#f8f8ee')=>{
  const tex=labelTexture(768,100,g=>{
    g.fillStyle='#'+bg.toString(16).padStart(6,'0');g.fillRect(0,0,768,100)
    g.fillStyle=fg;g.textAlign='center';g.font='700 72px Arial';g.fillText(title,384,75,721)
  })
  b.box(x,y,z,w+.19,w*.133+.15,.223,slate)
  placard(p.root,tex,...b.transform(x,y,z+.119),w,.131*w,Math.atan2(b.s,b.c))
}
function planter(b:Batch,p:Props,x:number,y:number,z:number,crown='park',h=6.75){
  b.box(x,y+.223,z,3.671,.465,3.194,stone)
  b.slab(x,y+.475,z,3.181,2.739,0x728547)
  b.box(x,y+.514,z+1.432,3.426,.146,.487,0x9c6140)
  p.tree(x,y+.462,z,h,crown)
}
function stripe(b:Batch,x:number,y:number,z:number,w:number,col:number){
  for(let i=-4;i<=4;i++)b.slab(x+i*.695,y,z,.368,w,col)
}

// Glass huts over the outer stair flights. The upper landing meets the
// existing stairs at (+29,−17) and (−28,+17).
function entrance(b:Batch,p:Props|undefined,x:number,y:number,z:number,accent:number,title:string){
  b.box(x,y+1.536,z,9.938,3.076,3.928,glass,.178)
  b.box(x,y+3.149,z,11.345,.259,4.911,accent)
  if(!p)return
  for(const k of [-1,1]){
    for(let i=-3;i<=3;i++)b.box(x+1.553*i,y+1.536,z+k*1.982,.084,3.085,.138,white)
    b.box(x,y+2.644,z+k*2.021,10.077,.127,.186,0xe5ded5)
    b.box(x+5.046*k,y+1.47,z,.147,2.929,2.917,slate,.2)
    b.box(x+5.194*k,y+1.198,z,.121,2.447,2.676,0x739291,.287)
    b.box(x+5.109*k,y+2.836,z,.189,.108,3.766,0xffedbe,-.944)
  }
  sign(p,b,x,y+2.553,z+2.144,7.172,title,accent,accent===gold?'#16283e':'#fffef3')
}

// White barrel canopies facing the railway exits at Zaventem.
function zaventemPlaza(b:Batch,p:Props|undefined,y:number){
  const band=0x963453
  const rib=(i:number,q:number,x:number):Pt=>[x,y+4.84+1.13*Math.sin(i*pi/6),q+i*1.19]
  for(const k of [-1,1]){
    const x=k*28,z=k*6.682
    b.box(x,y+.126,z,39.38,.245,4.921,0xd3d1c5)
    b.slab(x,y+.259,z-k*2.04,38.17,.139,gold)
    for(let i=0;i<6;i++)b.face(rib(i,z-3.552,x-18.241),rib(i,z-3.552,x+18.241),
      rib(i+1,z-3.552,x+18.241),rib(i+1,z-3.552,x-18.241),i===1||i===4?0x93aeb7:white)
    for(const s of [-1,1])b.box(x,y+4.891,z+s*3.578,36.724,.225,.231,white)
    if(!p)continue
    for(let j=-3;j<=3;j++){
      const u=x+j*5.968
      b.box(u,y+2.693,z,.222,4.964,.227,steel)
      for(const s of [-1,1])b.beam([u,y+3.415,z],[u,y+4.967,z+s*3.573],.133,white)
      for(let i=0;i<6;i++)b.beam(rib(i,z-3.552,u),rib(i+1,z-3.552,u),.146,steel)
      b.box(u,y+4.545,z+1.223,4.71,.093,.164,0xffefc3,-.974)
      if(Math.abs(j)%2===1)b.box(u+1.348,y+.624,z-k*.669,2.468,.739,.536,0x90674c)
      p.person(u-.72,y+.249,z-k*1.453,p.rng.range(0,TAU))
      p.person(u+1.176,y+.249,z+k*1.614,p.rng.range(0,TAU))
    }
    sign(p,b,x,y+4.559,z+3.728,12.98,'Bus  ·  De Lijn',blue)
    if(k>0)airportBus(b,x-6.187,y+.038,1.923,0xeab641)
    if(k<0)airportBus(b,x+9.109,y+.038,-1.924,0xe5e2d3)
    for(const j of [-1,1])planter(b,p,30*k+j*16.68,y,k*14.285,'park',6.572)
  }
  for(const z of [-10.214,10.214]){
    b.slab(0,y+.026,z,111,1.164,stone)
    b.slab(0,y+.051,z,111,.168,white)
  }
  if(!p){
    b.box(0,y+5.542,-41.213,118.245,10.643,26.142,0x597782)
    b.box(0,y+10.994,-41.213,120.285,.717,28.357,white)
    return
  }
  b.slab(0,y+.037,0,111.47,7.756,0x666e73)
  for(let i=-13;i<=13;i++)if(Math.abs(i)>1)b.slab(i*4.091,y+.052,0,2.581,.133,white)
  stripe(b,0,y+.064,0,7.504,white)
  for(let j=-2;j<=2;j++)for(const k of [-1,1]){
    b.cylinder(j*1.312,y+.525,k*4.897,.126,1.068,steel,.126,7)
    b.cylinder(j*1.312,y+.958,k*4.897,.134,.093,0xfbefaf,.134,7,-.39)
  }
  for(let i=0;i<17;i++){
    const x=p.rng.range(-41.6,41.6),z=-p.rng.range(12.516,14.303)
    p.person(x,y,z,p.rng.range(0,TAU))
    if(i%2===0)b.box(x+.404,y+.395,z,.393,.733,.482,[0xa66034,0x315a7b,0x963342][i%3])
  }
  b.box(-6.72,y+2.22,-12.797,.16,4.461,.195,steel)
  b.box(-6.72,y+3.344,-12.797,1.046,2.766,.457,band)
  clock(b,-6.72,y+5.538,-12.526,1.107,p)
  b.box(5.827,y+3.454,-12,.361,6.915,.434,blue)
  for(let j=0;j<4;j++)b.beam([4.921,y+5.68+j*.357,-11.756],[6.76,y+6.671+j*.362,-11.756],.266,j%2?0xb23347:blue)
}

function fietsen(b:Batch,p:Props,x:number,y:number,z:number){
  const tone=[0x314858,0x9b3d3d,0x487973,0x88857e]
  b.box(x,y+.046,z,12.173,.097,3.062,stone)
  for(let j=0;j<12;j++){
    const u=x-5.229+j*.948
    b.at(u,y+.091,z,1.27,()=>{
      for(const q of [-.668,.668])b.ring(q,.36,0,.346,.052,steel,9)
      const a:Pt=[-.314,.819,0],d:Pt=[.136,.354,0]
      b.beam([-.668,.358,0],a,.074,tone[j%4])
      b.beam(a,d,.074,tone[j%4])
      b.beam([-.668,.358,0],d,.071,tone[j%4])
      b.beam(d,[.447,.837,0],.068,tone[j%4])
      b.beam([.677,.36,0],[.44,1.018,0],.067,steel)
      b.box(-.302,.87,0,.368,.076,.122,slate)
    })
  }
  for(const s of [-1,1])b.box(x+5.318*s,y+1.224,z,.178,2.357,.172,slate)
  b.box(x,y+2.448,z,12.757,.176,3.457,0x85adb1)
}

function delftPlaza(b:Batch,p:Props|undefined,y:number){
  // Red clinker paving, narrow white drainage courses, a wide open
  // walking route from the canal across to the station's vaulted hall.
  b.slab(0,y+.018,10.78,111.628,18.11,0xb07660)
  b.slab(0,y+.023,9.921,19.77,19.628,0xc18b72)
  for(let i=-12;i<13;i++){
    const x=4.267*i
    b.slab(x,y+.035,11.931,.072,15.626,0xd1baa2)
    for(let j=0;j<3;j++)b.slab(x+1.62,y+.034,6.284+j*5.29,2.67,.119,0x8d625b)
  }
  if(!p)return
  for(const k of [-1,1]){
    fietsen(b,p,k*43.277,y+.04,14.461)
    for(const j of [0,1,2]){
      const x=k*(19.17+9.25*j)
      planter(b,p,x,y+.041,9.21,'park',6.67+j*.763)
      b.box(x,y+.295,11.488,5.91,.483,.92,0xd0bfb1)
      for(let m=0;m<4;m++)b.slab(x,y+.556,11.166+.207*m,5.58,.177,0xa56742)
    }
    for(let i=0;i<4;i++){
      const x=k*(11.971+i*9.192)
      p.lamp(x,y+.061,16.414)
      p.person(x+1.52,y+.037,5.328,p.rng.range(0,TAU))
    }
  }
  for(let i=-5;i<6;i++)p.person(i*2.338,y+.04,3.8+(i*i*7.843)%12.56,i*1.337)
}

// Tapered stone courses radiate across Carrefour de l'Europe. Keep the
// centre open to the curving front of Horta's station.
function brusselsPlaza(b:Batch,p:Props|undefined,y:number){
  for(let i=-6;i<=6;i++){
    const point=(r:number,a:number):Pt=>[Math.sin(a)*r,y+.034,-18.4+Math.cos(a)*r]
    const a=i*.201
    for(let j=0;j<5;j++){
      const r=5.43+6.23*j
      b.face(point(r,a-.101),point(r,a+.101),point(r+.315,a+.101),point(r+.315,a-.101),i%2?white:stone)
    }
    if(i%2===0)b.beam(point(5.521,a),point(30.644,a),.069,0x9f937e,.197)
  }
  if(!p)return
  for(const k of [-1,1]){
    for(let i=-1;i<=1;i++)planter(b,p,39*k+i*7.36,y,k*6.382,i===0?'pink':'park',5.38)
    for(let i=0;i<5;i++){
      const x=k*(10+i*4.562)
      b.box(x,y+.31,k*6.06,3.881,.613,.727,0xb08a64)
      p.person(x-.562,y,k*7.346,p.rng.range(0,TAU))
      p.person(x+1.613,y,k*4.52,p.rng.range(0,TAU))
    }
    b.box(k*11.344,y+2.68,-12.24,.233,5.384,.271,slate)
    b.box(k*11.344,y+5.476,-12.24,1.255,1.861,1.245,0xf2da92,-.834)
    b.box(k*11.344,y+6.497,-12.24,1.567,.241,1.559,slate)
  }
}

// Glass transfer pavilion and its enclosed walkway. Deck clearance is
// measured from the street, independent of the station's absolute height.
function airLink(st:Station,b:Batch,p:Props|undefined,y:number){
  const tall=st.lanes.length===4,ber=st.code==='DBFBB',mun=st.code==='DMFHM'
  const back=tall?-72.154:-58.432,z=tall?-5.31:-.783
  const span=tall?38.18:26.73,depth=tall?16.284:11.331
  const trim=ber?0x826453:0xc5d5cf
  const a=z-depth/2,c=back+(mun?17:12.734)
  b.box(0,y+4.994,z,span,10.039,depth,ber?0x435c6a:glass,.146)
  b.box(0,y+10.218,z,span+2.44,.596,depth+3.434,trim)
  b.box(0,y+8.298,(a+c)/2,4.862,3.67,a-c+.323,0x708d96,.25)
  for(const j of [6.314,10.192])b.box(0,y+j,(a+c)/2,5.328,.348,a-c+.716,trim)
  if(mun){
    // The MAC is an open forum rather than a continuous facade. The
    // bridge descends through its own lift core in front of the trees.
    b.box(0,y+5.161,c-2.739,6.973,10.346,5.819,glass,.182)
    b.box(0,y+10.436,c-2.739,7.659,.258,6.321,white)
    for(const k of [-1,1]){
      b.box(k*3.425,y+5.138,c-2.739,.294,10.296,6.033,trim)
      b.box(k*1.187,y+1.583,c+.202,2.263,3.254,.213,slate)
    }
    for(const h of [3.436,6.171])b.box(0,y+h,c-2.739,7.316,.346,6.091,trim)
  }
  if(!p){
    const h=ber?19.88:st.code==='DFFLU'?17.4:14.21
    b.box(0,y+h/2,back,96,h,30,glass)
    b.box(0,y+h,back,100,.856,33,trim)
    return
  }
  const face=z+depth/2
  for(let i=-6;i<=6;i++){
    const x=i*span/12
    b.box(x,y+4.962,face+.167,.292,9.936,.428,trim)
    b.box(x,y+10.589,z,.127,.196,depth+3.473,white)
    if(Math.abs(i)<3)b.box(x,y+1.789,face+.358,span/12-.167,3.56,.194,slate,.15)
  }
  for(const k of [-1,1]){
    for(let i=0;i<=14;i++)b.box(k*2.467,y+8.29,a+(c-a)*i/14,.172,3.684,.15,trim)
    b.box(k*2.444,y+7.324,(a+c)/2,.194,.183,a-c,white)
    for(const v of [a-2.317,c+3.934])b.box(k*1.696,y+3.139,v,.517,6.28,.527,trim)
    for(let i=0;i<3;i++)planter(b,p,k*(27.704+i*7.86),y,1.086,'park',6.269)
    for(let i=0;i<4;i++)p.person(k*(1.439+2.28*i),y,face+3.421+p.rng.next()*1.717,p.rng.range(0,TAU))
  }
  b.box(0,y+4.068,face+1.053,span+1.276,.457,3.238,trim)
  b.box(0,y+3.783,face+1.968,span,.113,.218,0xffedbc,-1.108)
  sign(p,b,0,y+7.232,face+.618,tall?20.145:13.433,st.code==='DFFLU'?'S  Regionalbahnhof':'S   Flughafen',ber?0x972d44:blue)
}

function fountain(b:Batch,p:Props|undefined,x:number,y:number,z:number){
  b.cylinder(x,y+.281,z,4.231,.562,0x868789,4.358,24)
  b.cylinder(x,y+.531,z,3.976,.19,0x599597,4.013,24,.18)
  b.cylinder(x,y+1.531,z,1.083,1.975,0x42776b,.644,10)
  b.cylinder(x,y+2.519,z,1.478,.481,teal,2.027,14)
  b.cylinder(x,y+3.131,z,.473,.973,teal,.297,10)
  b.orb(x,y+3.964,z,.37,.605,.385,teal,8,5)
  if(!p)return
  for(let j=0;j<6;j++)b.at(x,y,z,j*TAU/6,()=>{
    b.orb(0,1.672,.997,.327,.312,.56,teal,7,4)
    b.beam([0,2.512,1.848],[0,2.216,2.233],.093,0xa1d8da)
    b.beam([0,2.216,2.233],[0,.663,2.616],.078,0x89bfcd,.069,.209)
  })
  for(let j=0;j<4;j++)p.person(x-3.356+j*2.317,y,z+4.426,pi-p.rng.next()*.427)
}

// The central arch is open all the way through. Both München gates have
// their own profile: stepped parapets at Stachus, tiled towers at Isartor.
function cityGate(b:Batch,p:Props|undefined,y:number,isar:boolean){
  const stone=isar?0xe8cc9c:0xe6e4d8,z=-6.042
  const arch=(x:number,w:number,h:number,top:number,d:number,v:number)=>{
    const point=(j:number,s:number):Pt=>[x+w*(j/6-1),y+h-w*(isar?1-Math.sin(Math.acos(j/6-1)):Math.abs(j/6-1)**1.3),v+d*s]
    for(let j=0;j<12;j++){
      const l=point(j,1),r=point(j+1,1),u=point(j,-1),t=point(j+1,-1)
      b.face(l,r,[r[0],y+top,r[2]],[l[0],y+top,l[2]],stone)
      b.face(t,u,[u[0],y+top,u[2]],[t[0],y+top,t[2]],stone)
      b.face(l,u,t,r,0xb09b7c)
      if(p)b.beam(l,r,.252,white)
    }
  }
  for(const s of [-1,1]){
    const x=s*10.933
    if(isar){
      b.cylinder(x,y+5.577,z,3.514,11.17,stone,3.514,8)
      b.cylinder(x,y+13.516,z,3.936,5.001,brick,.84,8)
      b.orb(x,y+16.117,z,.236,.367,.229,gold)
      b.box(s*5.496,y+4.08,z,4.814,8.16,4.712,stone)
    }else{
      b.box(x,y+7.425,z,4.451,14.876,4.862,stone)
      b.box(x,y+14.914,z,5.034,.496,5.388,0xd6d0bd)
      b.box(x,y+15.572,z,4.981,1.102,5.209,stone)
      for(let j=-2;j<=2;j++)for(const k of [-1,1]){
        b.box(x+j*1.087,y+16.431,z+2.217*k,.657,1.044,.815,stone)
        if(Math.abs(j)<2)b.box(x+2.134*k,y+16.431,z+j*1.085,.757,1.044,.648,stone)
      }
      arch(6.683*s,1.723,5.414,8.62,1.58,z)
      b.box(4.161*s,y+4.31,z,1.811,8.626,3.566,stone)
      b.box(8.607*s,y+4.31,z,.495,8.626,3.583,stone)
    }
    if(!p)continue
    for(const k of [-1,1]){
      const u=z+k*(isar?3.16:2.447)
      for(let j=0;j<3;j++){
        b.box(x,y+3.573+j*3.125,u,.732,1.755,.364,slate,.08)
        b.box(x,y+2.739+j*3.125,u,1.305,.213,.516,white)
      }
      if(!isar)for(let j=-1;j<=1;j++)b.box(x+j*1.314,y+13.392,u,.577,1.781,.183,glass)
    }
  }
  arch(0,3.277,7.134,isar?8.169:10.134,isar?2.316:1.775,z)
  b.box(0,y+(isar?8.131:10.126),z,isar?17.718:8.78,.608,isar?5.526:4.259,isar?brick:0xbcb6a7)
  if(!isar){
    for(let i=-5;i<=5;i++)b.box(i*1.488,y+10.768,z,.697,.978,3.786,stone)
    b.box(0,y+9.366,z,17.643,1.855,3.613,stone)
    b.box(0,y+9.742,z,7.256,1.867,3.633,stone)
    if(p)b.ring(0,y+8.717,z+1.844,.797,.771,0x6b9db9,8)
    return
  }
  // Clock tower behind the bailey and a coloured frieze on its front.
  const v=z-6.651
  arch(0,3.414,7.803,9.61,3.114,v)
  b.box(0,y+15.369,v,8.174,11.864,6.317,stone)
  b.box(0,y+18.872,v,8.499,.453,6.72,white)
  for(const k of [-1,1])b.box(3.717*k,y+4.79,v,.791,9.593,6.334,stone)
  b.extrudeX(-4.538,4.538,[[y+21.101,v-3.619],[y+25.149,v],[y+21.101,v+3.619]],brick)
  if(!p)return
  clock(b,0,y+15.269,v+3.243,2.217,p)
  for(const k of [-1,1]){
    for(let i=0;i<4;i++)b.box(k*(3.897+i*1.152),y+6.855,z+2.41,1.142,1.431,.143,[0xc28146,0x656762,0xae5942,0x988e6d][i])
    for(let i=0;i<2;i++)b.box(k*(.77+i*1.649),y+20.051,v+3.19,.803,1.236,.161,slate)
  }
}

function citySquare(st:Station,b:Batch,p:Props|undefined,y:number,w:number){
  const center=metro.has(st.code),mar=st.code==='DMMP',gate=st.code==='DMKA'||st.code==='DMIT'
  for(let j=-11;j<=11;j++){
    b.slab(j*4.529,y+.009,0,.106,w*2-.837,0xd6cfc1)
    if(center)b.slab(j*4.529,y+.013,0,.81,.82,white)
  }
  if(cityDeck(st,b,p,y))return
  if(gate)cityGate(b,p,y,st.code==='DMIT')
  if(st.code==='DMKA'){
    // Flush Stachus jet fountain in front of the western city gate.
    b.cylinder(0,y+.065,8.741,6.616,.134,stone,6.533,28)
    b.cylinder(0,y+.122,8.741,5.924,.106,0x77a4aa,5.909,28)
    if(p)for(let i=0;i<24;i++)b.at(0,y,8.741,i*TAU/24,()=>{
      const h=i%3===0?2.561:i%2===0?1.846:1.295
      b.cylinder(0,h*.5+.169,4.889,.107,h,0xd1e6e3,.081,5,-.193)
      b.cylinder(0,h*.554+.174,3.186,.113,h*1.108,0xe4ecea,.093,5,-.211)
    })
  }
  if(mar){
    fountain(b,p,17.611,y,-10.375)
    if(!p){
      b.box(0,y+8.571,-78,95.519,17.426,18.228,0xd6c9b1)
      b.extrudeX(-48,48,[[y+17.14,-87.476],[y+25,-78],[y+17.14,-68.524]],slate)
      b.box(-7.56,y+16.311,-68.246,10.996,32.638,10.767,0xb8aa98)
      b.cylinder(-7.56,y+39.122,-68.246,6.411,13.686,teal,.297,8)
    }
  }
  if(!p)return
  const little=w<12
  for(let j=little?-2:-4;j<=(little?2:4);j++)b.slab(0,y+.012,j*4.472,108.84,.11,0xd6cfc1)
  for(const k of [-1,1]){
    for(let j=0;j<3;j++)planter(b,p,k*(30.972+j*8.69),y,k*(w-4.767),center&&j%2===1?'pink':'park',4.881+p.rng.next()*2.562)
    p.lamp(19.749*k,y,k*(w-4.66),k<0?pi:0)
    for(let j=0;j<6;j++)p.person(k*(11.497+j*6.055),y,k*p.rng.range(-1.322,3.711),p.rng.range(0,TAU))
    if(center){
      const x=k*24.967,z=-k*(w-2.072)
      b.box(x,y+2.267,z,.164,4.539,.174,steel)
      b.box(x,y+3.779,z,2.223,1.868,.287,0x1b5090)
      b.ring(x,y+5.739,z,1.091,1.088,0x188443,18,-.132)
      for(let i=-1;i<=1;i++)b.box(x,y+5.744+i*.579,z,.829,.197,.1,white)
      for(const i of [-1,1]){
        b.box(x+i*.375,y+5.74-i*.303,z,.192,.657,.093,white)
        b.box(x+i*.423,y+3.789,z,.217,1.119,.309,white)
      }
      b.box(x,y+3.274,z,1.041,.221,.313,white)
    }
  }
}

// Daylight reaches the four train tracks between the entrances.
// Leave the same opening in the street slab as in the platform soffit.
function airportVault(st:Station,b:Batch,p:Props|undefined,gl:Batch|undefined,y:number,w:number){
  const panels=gl||b,r=w-1.315,h=5.03
  const half=44.6
  for(const k of [-1,1]){
    b.box(k*51.219,y-.211,0,13.28,.422,w*2+1.24,stone)
    b.box(0,y-.147,k*(r+.95),89.286,.634,1.94,stone)
    b.box(0,y+.72,k*(r+.34),90.07,1.547,.644,steel)
    b.box(0,y+1.442,k*(r+.34),90.087,.079,.732,white)
    for(const x of [-31,31]){
      b.box(x,y-3.67,k*(r-.843),9.65,7.674,1.337,0x617580)
      b.box(x,y+.17,k*(r-.843),10.036,.354,1.425,stone)
    }
  }
  const point=(x:number,i:number):Pt=>[x,y+1.469+h*(1-(i/7)**2),i*r/7]
  const slices=p?18:6
  for(let j=0;j<=slices;j++){
    const x=half*(2*j/slices-1),next=x+2*half/slices
    for(let i=-7;i<7;i++){
      const a=point(x,i),c=point(x,i+1)
      b.beam(a,c,j===0||j===slices?.304:.176,white)
      if(j===0||j===slices){
        const lo=y+(j>0&&directHall(st)&&(i===-1||i===0)?3.25:0)
        panels.face([x,lo,a[2]],[x,lo,c[2]],c,a,0x7aa5b6)
      }
      if(j===slices)continue
      const d=point(next,i)
      panels.face(a,c,point(next,i+1),d,i===-4||i===3?0x608394:0x97bdca)
      b.beam(a,d,.096,steel)
    }
    if(p&&j%2===1){
      for(const k of [-1,1])b.beam(point(x,k*6),[x,y+3.63,0],.078,steel)
      b.beam(point(x,0),[x,y+3.63,0],.109,white)
    }
  }
  if(!p){b.box(0,y+6.57,-72.15,103,13.14,28,glass);return}
  // A narrow landing inside the open vault, above the trains. Only the
  // centre of the roof is a floor. Preserve the long skylight on both sides.
  if(directHall(st)){
    perforatedSlab(b,y,.652,[-9.44,10.81,-r-.28,r+.28],wells(st,true),0xc6cbcd)
    for(const k of [-1,1]){
      const x=k>0?10.736:-9.373
      for(const s of [-1,1]){
        const gap=k<0?0:2.072
        b.box(x,y+.98,(r+gap)*.5*s,.164,.116,r-gap,steel)
        for(let i=0;i<=9;i++)b.box(x,y+.516,s*(gap+i*(r-gap)/9),.076,1.059,.089,steel)
      }
      for(const v of [-1,1]){
        b.box(v*4.37,y+2.929,k*3.611,.13,1.217,.14,steel)
        b.slab(v*1.98,y+.009,0,.071,2*r-.108,blue)
      }
    }
    waymark(b,p,'Terminal 1   ·   Terminal 2   →',0,y+2.947,3.657,9.83,1.18,pi,0xb92746)
    waymark(b,p,'←   Terminal 1   ·   Terminal 2',0,y+2.947,3.912,9.83,1.18,0,0xb92746)
    // A suspended walkway connects the station deck to the tower on
    // the terminal side. The hangers meet the transverse glass ribs.
    b.box(27.7,y-.307,0,33.8,.614,4.412,stone)
    b.slab(28.17,y+.017,0,34.7,.171,gold)
    for(const k of [-1,1]){
      const z=2.113*k
      panels.panel(27.7,y+.552,z,33.8,.984,0x7095a5)
      b.box(27.7,y+1.056,z,33.8,.105,.113,steel)
      b.box(27.7,y+.142,z,33.8,.184,.142,white)
      for(let i=3;i<=9;i++){
        const x=half*i/9
        b.box(x,y+3.154,z,.125,6.432,.125,steel)
      }
    }
    for(let i=0;i<7;i++)p.person(15.1+i*4.397,y+.022,i%2?-.72:.751,i%2?0:pi)
    b.box(45.625,y+1.609,0,.176,3.212,4.404,slate)
    for(const k of [-1,1])b.box(45.53,y+1.167,k,.058,2.292,1.959,0x849fa9,.083)
    waymark(b,p,'↑  Airport  ·  Aufzug',45.482,y+2.794,0,4.16,.671,pi*.5,0xb92746)
    for(let i=-5;i<=5;i++)p.person(i%2?-3.956:4.788,y+.014,i*2.412,i)
  }
  // Footbridge to the terminal at one end, clear of the barrel vault.
  b.box(50.64,y+5.683,0,9.876,11.42,14.517,glass,.201)
  b.box(50.64,y+11.469,0,10.241,.461,15.182,white)
  b.box(50.64,y+8.402,-33.23,5.476,3.85,52.86,glass,.17)
  for(const s of [6.375,10.44])b.box(50.64,y+s,-33.23,6.213,.292,53.17,white)
  for(let j=0;j<15;j++)b.box(50.64,y+8.23,-8.19-j*3.617,5.637,4.06,.147,steel)
  for(const z of [-18.27,-36.92,-52.39])b.box(50.64,y+3.195,z,2.163,6.389,1.29,white)
  sign(p,b,50.64,y+8.025,7.33,9.37,'CGN  •  Airport',0xac2038)
}

// The retained Leopold Quarter clock front stands between the city and
// the glazed hemicycle. The pedestrian axis crosses the railway above it.
function europeSquare(b:Batch,p:Props|undefined,y:number){
  const wall=new CurtainWall(b,!!p)
  const chalk=0xe6dabf,lime=0xcab194,lintel=0xf3ead4
  const arch=(j:number):[number,number,number]=>{
    const a=TAU*j/22
    return [18.4*Math.sin(a),-7+10.9*Math.cos(a),y+30.7+5.4*Math.abs(Math.sin(a))]
  }
  wall.wing(Array.from({length:22},(_,j)=>arch(j)),y+2.24)
  b.cylinder(0,y+1.106,-7,7.82,2.283,slate,8.04,18)
  for(const k of [-1,1]){
    const x=k*33.643
    wall.wing([[x-12,1.3,y+20.28],[x+12,1.3,y+20.28],[x+12,-17.9,y+20.28],[x-12,-17.9,y+20.28]],y+.062)
    b.box(k*19.476,y+11.4,-9.1,6.6,14.437,8.83,glass,.263)
    for(let j=0;j<5;j++)b.box(k*19.476,y+4.3+j*3.568,-9.1,6.68,.29,9.017,white)
    b.box(x,y+20.54,-8.211,24.48,.637,19.768,stone)
    if(p)for(let i=-2;i<=2;i++)b.box(x+5.196*i,y+9.814,1.552,.494,19.873,.542,0xc6c7bd)
    for(let j=0;j<4;j++)b.box(k*(7+2.9*j),y+1.126,-6.85,.532,2.505,.538,steel)
  }
  for(let j=-5;j<=5;j++){
    const [x,z,h]=arch(j)
    b.beam([x,y+2.24,z],[x,h+.332,z],.438,white)
  }
  if(p)wall.add(p.root)
  b.box(0,y+4.632,26.1,28.404,9.34,6.042,chalk)
  b.box(0,y+9.442,26.12,29.001,.431,6.872,lintel)
  b.box(0,y+9.962,26.063,27.287,.661,5.495,slate)
  b.box(0,y+5.357,28.152,10.394,10.776,3.882,lime)
  for(const k of [-1,1]){
    b.face([0,y+13.858,30.227],[0,y+10.27,30.227],[k*5.77,y+10.27,30.227],null,lintel)
    b.beam([0,y+13.915,30.307],[k*5.974,y+10.384,30.307],.371,stone,.819)
  }
  b.box(0,y+10.32,30.151,11.921,.312,.618,lintel)
  b.ring(0,y+10.975,30.697,1.727,1.712,slate,24)
  clock(b,0,y+10.975,30.718,1.439,p)
  for(let i=-4;i<=4;i++){
    const mid=Math.abs(i)<=1,x=i*3.047,z=mid?30.143:29.176
    b.box(x,y+1.891,z,1.784,3.791,.218,0x253e4d,.327)
    b.box(x,y+7.172,z,1.657,2.439,.182,glass,i%2?.672:.285)
    if(!p)continue
    b.ring(x,y+3.728,z+.112,.892,.891,0x344655,14)
    for(const h of [2.051,7.141])b.box(x,y+h,z+.165,.092,h>4?2.47:4.02,.112,white)
    for(const h of [4.937,5.743,8.623])b.box(x,y+h,z+.137, h<5?3.084:2.12,.21,.277,lintel)
    for(const s of [-1,1]){
      b.box(x+s*1.241,y+2.338,z+.069,.353,4.762,.44,lintel)
      b.box(x+s*1.241,y+7.225,z+.055,.264,4.225,.32,lintel)
    }
  }
  if(!p)return
  for(let i=-10;i<=10;i++)b.slab(i*5.12,y+.021,14,.174,24.18,0xe2d7c2)
  sign(p,b,0,y+5.185,30.566,10.138,'Bruxelles-Luxembourg',0x224276)
  for(const k of [-1,1]){
    for(let j=0;j<5;j++){
      const x=k*(14.231+j*4.036)
      b.cylinder(x,y+4.629,9,.082,9.357,steel,.071,6)
      b.box(x-1.362,y+8.146,9,2.671,1.851,.094,0x163e90)
      for(let i=0;i<12;i++)b.panel(x-1.36+.56*Math.sin(i*pi/6),y+8.146+.56*Math.cos(i*pi/6),9.052,.146,.133,gold)
      planter(b,p,k*(24+j*6.68),y,29.738,j%2?'pink':'park',5.21)
    }
    for(let i=0;i<12;i++)p.person(k*(5.716+2.731*i),y+.032,17.026+4.532*Math.sin(i*4+k),i*3.6)
    for(let j=0;j<4;j++)p.person(k*(j+5.923),y,34.777+1.351*Math.cos(j*1.937),k*j)
  }
}

function mortselRoof(b:Batch,p:Props|undefined,y:number){
  for(const k of [-1,1]){
    b.box(k*35.57,y+.09,k*5.261,33.75,.176,5.985,0x879a59)
    b.slab(k*25.672,y+.013,-k*2.09,47.55,4.689,0x777e81)
    if(!p)continue
    for(let i=0;i<8;i++){
      const x=k*(4.016+i*3.21),id=(i+3)%7
      b.slab(x-k*1.605,y+.021,-k*2.09,.122,4.55,0xe6e2d7)
      if(i%4!==1)p.place('localParking'+id,()=>car(id),x,y+.038,-k*2.09,k*pi/2)
    }
    for(let i=-2;i<=2;i++)planter(b,p,k*(35.6+6.74*i),y+.18,k*5.353,i?'park':'pink',5.71)
    for(let i=0;i<5;i++)p.person(k*(2+i*4.19),y+.022,k*1.382,1.938*i*k)
  }
}

// Stops immediately below street level. Maintain daylight around the
// escalator heads. The square and the structure are specific to each site.
function shallowHall(st:Station,b:Batch,gl:Batch,p:Props|undefined,y:number){
  const schuman=st.code==='BFBSM',marktplatz=st.code==='DFOMP',disc=st.code==='RTB'
  const rail=schuman?0x375b88:marktplatz?0x3c818d:disc?blue:0xb86244
  const name=schuman?'Schuman   ·   Métro / Metro':disc?'Rotterdam Blaak':marktplatz?'Marktplatz':'Harburg Rathaus'
  for(const k of [-1,1]){
    for(let i=0;i<8;i++)b.slab(k*(17.871+i*4.91),y+.018,0,.119,35.572,0xadaca8)
    b.slab(k*1.562,y+.021,0,.181,35.297,disc?gold:steel)
    if(!disc){
      for(const a of [-1,1]){
        const u=a*11.219
        for(let j=0;j<=3;j++){
          const z=(1.036+j*5.447)*k
          b.box(u,y+2.297,z,.344,4.581,.353,rail)
          if(schuman)b.beam([u,y+.288,z],[u-a*2.397,y+5.111,z],.272,white)
          if(j===3)continue
          gl.box(u,y+2.486,z+2.723*k,.142,3.993,5.398,0x83a2b5)
          b.box(u,y+.51,z+2.723*k,.323,1.036,5.435,rail)
        }
        b.box(u,y+4.693,9.08*k,.614,.6,18.516,rail)
      }
    }
    for(let j=0;j<4;j++){
      const u=18.371+j*9.477
      if(!schuman||k>0)b.box(k*u,y+.354,2.167,4.716,.688,3.549,stone)
      if(p&&(!schuman||k>0))p.tree(k*u,y+.69,2.167,5.44+j%2,'park')
      if(p)p.lamp(k*u,y,12.881*k)
    }
  }
  if(disc){
    // Blaak's saucer is above the western shaft. Separate lighter
    // shelters keep the other entrance open towards the cube houses.
    for(const z of [-7.019,7.019,16.066]){
      b.box(-5.921,y+3.106,z,4.269,.376,3.798,0x7199ad)
      b.box(-5.921,y+3.357,z,4.44,.158,3.876,white)
    }
    b.box(6.119,y+4.156,0,8.334,.452,37.67,0x7e9caa)
    for(const k of [-1,1])for(const x of [2.294,9.584]){
      for(const z of [2.081,12.82,18.375])b.box(x,y+2.089,z*k,.244,4.11,.252,steel)
      b.box(x,y+3.861,k*9.148,.266,.348,18.62,white)
    }
    if(p)sign(p,b,5.9,y+3.372,18.698,7.52,name)
  }else{
    // Folded glass at Schuman, market canopy at Offenbach and copper
    // pitched roof on brick piers at Hamburg-Harburg.
    const rise=schuman?3.745:marktplatz?1.417:2.37
    for(let j=-6;j<=6;j++){
      const z=3.101*j
      for(const k of [-1,1]){
        const tip:Pt=[0,y+4.961+rise,z],base:Pt=[12.242*k,y+4.633,z]
        b.beam(tip,base,.271,schuman?white:steel)
        if(j===6)continue
        const f=schuman||marktplatz?gl:b
        f.face(tip,base,[base[0],base[1],z+3.102],[0,tip[1],z+3.102],schuman?0x94b4bf:marktplatz?0x478c97:0x487368)
        b.box(8.488*k,y+4.354,z+1.551,.114,.168,3.121,white,-1.09)
      }
      b.box(0,y+4.663,z,22.668,.219,.214,rail)
      if(schuman)for(const k of [-1,1])b.beam([0,y+4.696,z],[k*6.223,y+6.692,z],.145,white)
    }
    if(p){
      for(const z of [6.198,18.609]){
        sign(p,b,0,y+3.587,z,11.919,name,rail)
        for(const j of [-1,1])b.box(5.101*j,y+4.127,z,.083,1.079,.079,steel)
      }
    }
    if(schuman){
      // A stepped office frontage on the Rue de la Loi side.
      b.box(-34.207,y+10.037,0,21.885,20.165,29.726,glass,.236)
      for(let j=0;j<6;j++)b.box(-34.207,y+3.41*j+2.817,0,23.516,.543,30.833,white)
      for(let j=-6;j<=6;j++)b.box(-23.162,y+10.713,2.194*j,.294,19.533,.123,steel)
    }
  }
  if(p)for(let j=-6;j<=6;j++)p.person((j%2?.461:-1.126),y+.026,2.543*j,j*1.44)
}

export function stationGround(st:Station,b:Batch,p?:Props,gl?:Batch){
  if(st.below||!st.tunnel)return
  const seed=p?.rng.state
  const w=st.tunnelRadius(0),de=st.country==='DE',y=st.ground+(de?.168:.709),code=st.code
  if(code==='DKFKB')return airportVault(st,b,p,gl,y,w)
  // A continuous roof over the fixed terrain cut. Underground and
  // street-level sections are selected by the same six clipping planes.
  const {left,right}=st.coveredSpan
  if(p&&directHall(st))perforatedSlab(b,y,.958,[-55.989,55.989,left-.553,right+.553],wells(st,true),0xc5c6bc)
  else b.box(0,y-(de?.186:.479),(right+left)*.5,de?115.67:111.978,de?.372:.958,right-left+1.106,code==='BFBCL'?0xcdc2ad:de?0xbdb9b1:0xc5c6bc)
  if(directHall(st)&&code!=='DT'&&code!=='SHL'){
    shallowHall(st,b,gl||b,p,y)
  }else if(de){
    if(air.has(code))airLink(st,b,p,y)
    else citySquare(st,b,p,y,w)
  }else{
    for(const k of [-1,1]){
      const edge=k>0?right:left
      for(let j=0;j<3;j++)b.box(0,y-.161-j*.168,edge+k*(.657+j*.447),111.88,.219,.659,0xb8b6ab)
      if(!directHall(st)&&(code!=='BLX'||k>0))entrance(b,p,k>0?-28.481:30.226,y,edge-k*2.487,blue,st.country==='BE'?'Trains · Treinen':'Station · NS')
    }
    if(code==='SHL')schipholPlaza(st,b,p,gl)
    else if(code==='BFBNL')zaventemPlaza(b,p,y)
    else if(code==='BFBCL')brusselsPlaza(b,p,y)
    else if(code==='BLX')europeSquare(b,p,y)
    else if(code==='BGMOG')mortselRoof(b,p,y)
    else if(code==='DT')delftPlaza(b,p,y)
    else citySquare(st,b,p,y,w)
    if(st.jonction&&code==='BFBCO'&&p)for(let j=-4;j<=4;j++){
      for(const z of [16,36])planter(b,p,j*10.22,y,z,j%3?'park':'pink',5.28)
      p.person(j*9.67,y,26.4+3.22*Math.cos(j*5.71),j*1.8)
    }
  }
  if(p&&seed!==undefined)p.rng.state=seed
}

// A single print repeated on the illuminated cases. Avoid hardcoded
// platform numbers, which can change with the train's assigned route.
const spine=['DMH','DMKA','DMMP','DMIT','DMRP']
const maps:Record<string,[string,string,string,string]>={
  SHL:['Schiphol','Aankomst','Vertrek','Treinen'],
  BFBNL:['Brussels Airport','Arrivals','Departures','Train'],
  BFBCL:['Bruxelles','Midi / Zuid','Central / Centraal','Nord / Noord'],
  BLX:['Bruxelles-Luxembourg','Parlement européen','Europees Parlement','Sortie • Uitgang'],
  BGMOG:['Mortsel-Oude God','Antwerpen','Mechelen','Uitgang'],
  BFBCO:['Bruxelles-Congrès','Nord / Noord','Central / Centraal','Midi / Zuid'],
  DKDF:['Düsseldorf','Terminal C','Terminal A / B','SkyTrain'],
  DDKTF:['Dresden Airport','Terminal','Ankunft','Abflug'],
  DHLGF:['Hannover','Terminal C','Terminal A / B','Airport Plaza'],
  DFFGG:['Gateway Gardens','Frankfurt Airport','Flughafen','Frankfurt Hbf'],
  DEDDP:['Dorstfeld','S1','S2 / S4','Ausgang'],
  DFFLU:['Frankfurt Airport','Terminal 1','Fernbahnhof','Ankunft'],
  DMFHM:['München Airport','Terminal 1','Airport Center','Terminal 2'],
  DBFBB:['BER','Terminal 1–2','Ankunft','Abflug'],
  DAAI:['Hamburg Airport','Terminal 1','Airport Plaza','Terminal 2'],
  DTFL:['Stuttgart','Flughafen','Messe','Abflug'],
  DT:['Delft','Centrum','Techniek','Porselein']
}
function print(st:Station,munich:boolean){
  const [name,...rows]=munich?['Stammstrecke','Hauptbahnhof','Marienplatz','Ostbahnhof']:maps[st.code]??[st.name,'Information','Reisezentrum','Ausgang']
  const airport=st.code==='SHL'||st.code==='BFBNL'||air.has(st.code),delft=st.code==='DT'
  const dark='#183656',bg=st.code==='SHL'?'#ffc932':delft?'#164b86':munich?'#168167':'#27567b'
  return labelTexture(252,364,g=>{
    g.fillStyle='#f2eedf';g.fillRect(0,0,252,364)
    g.fillStyle=bg;g.fillRect(0,0,252,176)
    g.textAlign='center';g.fillStyle=st.code==='SHL'?dark:'#ffffff'
    g.font='bold 30px Arial';g.fillText(name,126,153,224)
    if(airport){
      g.beginPath()
      for(const k of [1,-1]){
        for(const [x,y] of [[0,17],[6,21],[8,48],[59,76],[59,83],[7,66],[5,99],[21,110],[21,114],[0,111]])
          g.lineTo(126+k*x,y)
        if(k===1)g.lineTo(126,17)
      }
      g.fill()
    }else if(delft){
      for(let i=0;i<6;i++){
        g.beginPath();g.ellipse(126+Math.sin(i*TAU/6)*29,69+Math.cos(i*TAU/6)*29,11,23,-i*TAU/6,0,TAU);g.fill()
      }
    }else{
      g.font='900 109px Arial';g.fillText(munich?'S':st.country==='BE'?'B':'i',126,106)
    }
    g.fillStyle=dark;g.fillRect(23,216,4,96)
    g.textAlign='left';g.font='bold 23px Arial'
    for(let i=0;i<3;i++){
      const y=218+i*48
      g.fillStyle=i===1?'#d26534':dark
      g.beginPath();g.arc(25,y-5,i===1?9:7,0,TAU);g.fill()
      g.fillText(rows[i],45,y,190)
    }
    g.fillStyle=bg;g.fillRect(0,343,252,21)
  })
}

export function concourseStyle(b:Batch,st:Station,radius:number){
  const y=st.y,code=st.code,munich=spine.includes(code)
  // Compressed Spanish solution. The narrow central boarding strip and
  // outside exit platforms use the existing tracks, including both extra
  // relief tracks. No centreline structure enters the turnout envelope.
  if(radius>12&&munich&&spine.indexOf(code)<3){
    b.box(0,y+.475,0,79.22,1.142,1.344,0x9f9e95)
    for(const k of [-1,1]){
      b.slab(0,y+1.055,k*.537,79.11,.143,0xf5e3a6)
      for(let j=-7;j<=7;j++){
        const a=j*5.06+1.04*k
        b.face([a-.6*k,y+1.062,.191*k],[a+.6*k,y+1.062,0],[a-.6*k,y+1.062,-.191*k],null,k>0?white:0x599993)
      }
    }
  }
  const accent=munich?([0x338f8c,0x3484a1,0xd07a3e,0x267672,0xce7c37][spine.indexOf(code)]):
    code==='SHL'?gold:code==='BFBNL'?0xa42f55:code==='DT'?0x1a77b6:code==='BFBCL'?0x2e6770:st.tram?0xce3431:st.country==='DE'?0x114181:0xe45d32
  const custom=munich||!!maps[code]||air.has(code)
  const wall=code==='DFFGG'?[0xe9e8dc,0xe4e5de]:code==='DEDDP'?[0x988577,0x91877e]:code==='DT'?[0xe4e4de,0xb5d7df]:code==='BFBCL'?[0xb9aa86,0xcac2ae]:munich?[0xc5ccc6,0xc2c2bc]:[0xbfc7c4,0xabbbc6]
  if(custom)for(const k of [-1,1]){
    const z=k*(radius-.845)
    b.box(0,y+5.747,z,109.28,munich?1.19:.393,.134,accent,-.129)
    for(let i=-6;i<=6;i++)b.box(i*8.248+3.768,y+3.993,z,.146,5.614,.135,steel)
  }
  return {wall,accent,poster:custom?print(st,munich):undefined,munich}
}
