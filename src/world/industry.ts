import {Batch,glassMat,placard,labelTexture,type Pt} from './kit.ts'
import {type Props,boat,car} from './props.ts'

type Site={b:Batch,p:Props,full:boolean}
const pi=Math.PI,iron=0x323c42,steel=0x889397,zinc=0xc5ced0,brick=0x994734,panes=0x344953,gold=0xf39934
function notice({b,p,full}:Site,name:string,x:number,y:number,z:number,w:number,h:number,col='#fff'){
  if(!full)return
  const face=labelTexture(768,128,g=>{
    g.textAlign='center';g.font='bold 98px Arial';g.fillStyle=col
    g.fillText(name,384,99,751)
  })
  placard(p.root,face,...b.transform(x,y,z),w,h)
}
function stacks(b:Batch,x:number,z:number,n:number,step:number,h:number,r:number){
  for(let i=0;i<n;i++){
    const u=x+step*i
    b.cylinder(u,h/2,z,r,h,0xa84a32,r*.677,14)
    for(const t of [.39,.64,.85,.992])b.cylinder(u,t*h,z,r*(1.082-t*.323),.444,iron,r*(1.082-t*.323),14)
    b.cylinder(u,.832*h,z,.749*r,1.92,0xe1d5c0,.746*r,14)
    b.cylinder(u,h+.06,z,r*.656,.25,iron,r*.656,14)
    b.orb(u,h+.386,z,.23,.25,.23,0xf72119,6,4,-2.2)
  }
}
function gantry(b:Batch,x:number,z:number,y:number,w:number,n:number,c:number){
  b.box(x,y,z,w,.4,2.723,iron)
  for(const s of [-1,1]){
    b.box(x,y+1.6,z+s*1.34,w,.224,.222,c)
    for(let i=0;i<n;i++){
      const v=x-w*.5+i*w/n
      b.beam([v,y+(i%2)*1.6,z+s*1.34],[v+w/n,y+((i+1)%2)*1.6,z+s*1.34],.176,c)
    }
  }
}
// The former coal washing plant is the museum building. The orange
// escalator carries visitors diagonally to its high level coal gallery.
export function ruhrMuseum(d:Site){
  const {b,full}=d,red=0xcb4b20
  b.box(-26,15.93,4.21,17,7.58,16.09,0x602e23)
  b.box(-26,12.64,4.41,17.75,.61,16.77,iron)
  b.box(-26,19.96,4.23,17.85,.633,16.96,iron)
  for(const y of [14.77,17.95]){
    b.box(-26,y,4.165,17.35,2.064,16.349,panes,.22)
    for(let j=-4;j<=4;j++)b.box(-26+j*1.922,y,12.414,.147,2.483,.236,brick)
  }
  for(let j=-2;j<=2;j++)b.box(-26+j*3.93,10.211,12.586,.279,19.452,.253,0x853322)
  b.box(-25.38,12.98,13.79,8.86,1.1,3.15,iron)
  b.box(-26.04,14.988,12.786,5.482,3.102,.48,0x302920)
  b.box(-26.04,17.836,12.846,13.92,2.34,.317,0x29292a)
  notice(d,'RUHR MUSEUM',-26.04,17.85,13.049,12.52,1.966)
  gantry(b,-26,3.45,21.43,17,6,iron)
  for(const x of [-33,-24,-19])b.box(x,20.822,3.45,.48,1.42,1.71,brick)
  b.beam([-29,20.67,5.214],[-11,17,-12],2.291,iron,2.99)
  b.beam([-29,21.829,5.214],[-11,18.162,-12],.243,steel,3.119)
  const stair=(t:number,y:number,s:number):Pt=>[-4-20.22*t+.42*s,.31+13.21*t+y,24.478-9.628*t-.907*s]
  b.beam(stair(0,-.284,0),stair(1,-.284,0),.766,iron,3.784)
  b.beam(stair(0,.163,0),stair(1,.163,0),.17,steel,3.42)
  for(const k of [-1,0,1]){
    b.beam(stair(0,.461,k*1.77),stair(1,.461,k*1.77),1.467,red,.27,.63)
    b.beam(stair(0,1.138,k*1.77),stair(1,1.138,k*1.77),.174,0xff8838,.299,-1.53)
  }
  if(full)for(let i=0;i<42;i++){
    const k=i/42
    b.beam(stair(k,.293,-1.685),stair(k,.293,1.685),.138,0x4e4841,.16)
    if(i%9===4)for(const side of [-1,1])d.p.person(...b.transform(...stair(k,.26,.84*side)),side<0?-.3:2.8)
  }
}
function vwLogo(b:Batch,x:number,y:number,z:number,r:number){
  b.at(x,y,z,0,()=>{
    b.ring(0,0,0,r,.582,0xebf5ff,48,-.591)
    for(const s of [-1,1]){
      b.beam([s*r*.46,r*.85,0],[0,.145,0],.772,0xebf5ff,.463,-.59)
      b.beam([s*r*.954,r*.264,0],[s*r*.443,-r*.783,0],.772,0xebf5ff,.463,-.59)
      b.beam([s*r*.443,-r*.783,0],[0,-.225,0],.772,0xebf5ff,.463,-.59)
    }
  })
}
// The Autostadt towers are open racks behind a continuous glass skin.
// Lift and cabin share one local origin so they rotate around the mast.
function carTower(d:Site,x:number,z:number,phase:number){
  const {b,p,full}=d
  const ring=18,layers=14,h=2.324,r=10.63
  b.cylinder(x,1.68,z,r+.52,3.21,iron,r+.52,ring)
  b.cylinder(x,17.42,z,4.892,33.28,panes,4.891,ring,.31)
  b.cylinder(x,36.32,z,r+.22,1.231,zinc,r+.22,ring)
  b.cylinder(x,36.947,z,r-.5,.281,steel,r-.5,ring)
  b.cylinder(x,37.361,z,5.28,.902,0x405458,5.28,ring)
  const gl=new Batch()
  const rim=(i:number,y:number):Pt=>b.transform(x+r*Math.cos(i*2*pi/ring),y,z+r*Math.sin(i*2*pi/ring))
  const paint=[0x243d60,0xb72821,0xbac3bf,0xd8d4c2,0x235288,0x21333e,0xf2e8cd,0xababaf]
  for(let j=0;j<layers;j++){
    const y=3.237+j*h
    if(!full)b.cylinder(x,y+h*.55,z,r-.31,h,0x3c575c,r-.31,ring,.179)
    if(!full)b.cylinder(x,y,z,r+.082,.208,zinc,r+.081,ring)
  }
  for(let i=0;i<ring;i++){
    const a=i*2*pi/ring,u=Math.cos(a),v=Math.sin(a)
    b.box(x+u*r,19.411,z+v*r,.203,32.711,.203,zinc)
    if(!full)continue
    gl.face(rim(i,3.26),rim(i+1,3.26),rim(i+1,35.97),rim(i,35.97),0xa6c1c7)
    const k=a+pi/ring
    if(Math.sin(k)>.926)continue
    b.at(x,0,z,k,()=>{
      for(let j=0;j<layers;j++){
        b.box(7.591,3.297+j*h,0,5.73,.181,2.76,steel)
        b.box(10.48,3.297+j*h,0,.202,.207,3.683,zinc)
        if((i*7+j*13)%19===1)continue
        const y=3.376+j*h,c=paint[(i*i+3*j+i*j)%8]
        b.box(7.891,y+.598,0,3.925,.84,1.782,c)
        b.box(7.644,y+1.167,0,2.367,.573,1.569,0x1b2e3b)
        b.box(7.63,y+1.498,0,2.28,.117,1.58,c)
        for(const s of [-1,1])b.box(9.874,y+.731,.59*s,.117,.235,.383,0xeee3cd,.416)
      }
    })
  }
  if(!full)return
  gl.add(p.root,glassMat,false)
  const rack=car(phase?3:1,true)
  rack.box(0,0,0,4.62,.32,2.347,0xbec8d1)
  rack.box(0,-.25,0,4.636,.202,2.39,0xf4943f,1.026)
  const lift=rack.mesh()
  const [cx,cy,cz]=b.transform(x,3.5,z+7.732)
  lift.position.set(cx,cy,cz)
  p.root.add(lift)
  p.updates.push(sim=>{
    const t=sim.sceneTime*.246+phase
    lift.position.y=cy+(1+Math.sin(t))*14.543
    lift.rotation.y=1.57+.42*Math.cos(t)
  })
}

// The station looks north across the Mittellandkanal to the long brick
// front of the works. The power plant and the delivery towers mark its ends.
export function wolfsburg(d:Site,w?:Batch){
  const {b,p,full}=d
  b.box(-1,-.96,-11.32,290,2.36,110,0x999b91)
  b.box(-.14,-.118,48.656,290,.658,28.589,iron)
  b.box(0,.155,50.2,290,.254,22.58,0x366b71)
  if(w)w.slab(...b.transform(0,.297,50.2),290,22.57,0x2c6469)
  for(const q of [-1,1]){
    const z=50.2+q*11.487
    b.box(0,.464,z,290,1.014,1.264,0x8c8477)
    b.box(0,.967,z,290,.149,1.349,zinc)
    b.box(0,.449,50.2+15.304*q,290,.95,6.379,0xb6ac97)
    for(let i=-138;i<=139;i+=8)b.box(i,.563,z-.71*q,.384,.891,.392,iron)
    b.box(q*138,1.54,50.2,13.73,4.8,23.8,0x6d7674)
    b.box(q*138,4.006,50.2,14.249,.461,23.8,iron)
  }
  if(full){
    const [u,y,v]=b.transform(0,.34,50.2)
    p.animate('canal-barge-vw',()=>boat(3),u-106,u+106,v-3.84,y,0,1.61,73,.19)
    p.animate('canal-launch-vw',()=>boat(2),u-120,u+120,v+5.34,y,0,-2.017,165,.25)
  }
  // City footbridge with inclined legs and stepped landings on both banks.
  for(const q of [-1,1]){
    const x=75+2.233*q
    b.beam([x,7.419,31],[x,7.419,68],.371,zinc,.354)
    for(const k of [-1,1]){
      b.beam([x,5.787,50+13*k],[x,13.472,50+9*k],.413,zinc)
      b.beam([x,13.472,50+9*k],[x,6.136,50],.102,zinc)
      b.beam([x,13.472,50+9*k],[x,6.136,50+18*k],.102,zinc)
      for(let i=0;i<7;i++)b.box(x,6.648,50+2.838*i*k,.133,1.617,.134,zinc)
    }
  }
  b.box(75,5.734,49.5,4.97,.79,37.39,0x55636a)
  for(const k of [-1,1]){
    const z=49.5+k*17.23
    for(let i=0;i<16;i++)b.box(78+i*.735,3.279-i*.149,z,.761,5.631-i*.3,3.818,0xabb0aa)
    b.box(75,3.17,z,5.425,5.94,4.591,0x61787d)
    b.box(75,6.128,z,5.568,.195,4.685,zinc)
  }
  const brown=0x94442d
  // Repeating staggered workshops and northlight roofs.
  for(let i=0;i<6;i++){
    const x=-119+i*31.22,h=12.8+(i===1||i===4?2.9:0)
    b.box(x,h/2,-11.33,31.026,h,78.381,brown)
    for(let k=0;k<3;k++){
      const y=2.919+k*4.141
      b.box(x,y,27.897,30.852,2.181,.179,panes,.286)
      if(full)for(let j=-9;j<=9;j++)b.box(x+j*1.586,y,28.029,.114,2.282,.175,0x796c55)
    }
    for(let j=-2;j<=2;j++)b.box(x+6.26*j,h/2,28.105,.751,h,.984,brick)
    b.box(x,h+.097,-11.091,31.356,.553,79.275,iron)
    for(let j=-3;j<=3;j++){
      const z=-11.21+j*10.555
      b.box(x,h+1.21,z-4.504,29.849,2.146,.385,0x729196,.214)
      b.beam([x,h+2.373,z-4.809],[x,h+.43,z+4.667],.41,0x9ca3a3,30.056)
    }
    if(i%3===1){
      b.box(x,h*.5,27.348,8.03,h+5.141,6.026,brick)
      b.box(x,h+2.745,27.348,8.583,.403,6.32,iron)
      for(const u of [-2,0,2])b.box(x+u,10.601,30.364,1.313,10.29,.178,panes,.406)
    }
  }
  // Heizkraftwerk: tall stair window strips, roof tubes, the four flues.
  const x=-32
  b.box(x,19.112,-2.937,60.64,38,45.188,brown)
  b.box(x,28.988,19.628,59.655,14.799,.173,panes,.242)
  for(let i=-8;i<=8;i++){
    b.box(x+i*3.446,28.86,19.796,.39,16.858,.698,brick)
    if(full)b.box(x+i*3.446+1.613,29.217,19.929,.082,14.727,.184,steel)
  }
  for(const y of [23,26.93,30.817,34.646,38.09])b.box(x,y,19.93,60.758,.393,.591,iron)
  b.box(x,38.577,-2.94,61.464,.968,46.091,iron)
  stacks(b,x-21.39,-9.87,4,14.26,87,3.227)
  for(let i=0;i<4;i++){
    const v=x-21.39+14.26*i
    b.box(v,42.263,-9.87,11.842,6.61,11.772,0x63443b)
    b.beam([v,43.5,-4.13],[v,40.1,6.665],2.672,steel,3.73)
    b.box(v,39.588,8.649,9.73,1.231,6.27,zinc)
  }
  b.box(x,33.936,20.3,18.2,22.99,4.043,brown)
  b.box(x,34.21,22.412,15.414,15.46,.42,0x1c3854)
  vwLogo(b,x,34.212,22.827,6.76)
  notice(d,'V O L K S W A G E N',x,24.62,22.456,16.8,1.949)
  b.box(87.183,1.317,-24.36,85.726,2.729,41.596,0x64838c)
  b.box(87.183,2.78,-24.36,87.726,.632,42.651,zinc)
  carTower(d,80,-23.2,0);carTower(d,108,-11.97,pi)
  b.box(99.14,4.244,14,58,8.291,21,0x40626c,.236)
  for(let i=-10;i<11;i++)b.box(99.04+i*2.752,4.312,24.62,.306,8.427,.363,steel)
  b.box(99.14,8.572,14,60.691,.589,23.984,zinc)
  b.box(106,6.278,24.819,27,3.964,.337,0x2b414d)
  notice(d,'AUTOSTADT',106,6.278,25.064,23,3.321)
  if(full){
    for(let i=0;i<20;i++)p.place('VWdemocar'+i%7,()=>car(i%7,true),...b.transform(-128+i*8.693,.239,32),pi*.3)
    for(let i=0;i<17;i++)p.person(...b.transform(94+i*2.174,.26,29+2*Math.sin(i)),i)
  }
}

// The green winding tower from Germania now stands over Bochum's
// exhibition mine. Two pairs of wheels at different working levels.
export function bergbau(d:Site){
  const {b,p,full}=d,green=0x307967,cream=0xe1d7bf
  b.box(0,-.41,0,78,1.26,72,0x98a17a)
  b.box(0,.073,3,62,.547,63,0xbab4a3)
  // Walk from the front steps to the outer pavement, between the rear
  // rows of houses in the station district.
  b.box(0,-.062,39.126,8.844,.691,12.911,0xc3b9a7)
  b.beam([0,.157,42.856],[37.019,.061,85.262],.258,0xc5b9a4,6.665)
  b.cylinder(0,.106,42.856,3.81,.328,0xc1b39a,3.81,14)
  b.box(37.019,.027,85.168,6.557,.218,2.884,0xc5b9a4)
  if(full)for(let i=0;i<6;i++){
    const u=2.044+5.713*i,v=45.367+6.419*i
    for(const k of [-1,1])p.tree(...b.transform(u-k*4.421,.048,v+k*3.913),6.519+Math.cos(i*k))
    p.person(...b.transform(u,.295-.019*i,v),.84+pi*(i%2))
    if(i%2===0)p.lamp(...b.transform(u+2.967,.051,v-2.475))
  }
  b.box(0,5.526,-5.476,56,10.91,32,0x9a5042)
  b.box(0,11.316,-5.476,57,.93,33,iron)
  for(const s of [-1,1]){
    const x=s*21.28
    b.box(x,6.404,6.327,14.836,12.41,24.017,cream)
    b.box(x,12.822,6.327,15.219,.476,24.452,iron)
    for(let j=0;j<3;j++){
      b.box(x,2.95+j*3.716,18.407,12.976,2.432,.313,panes,.316)
      for(let i=-4;i<=4;i++)b.box(x+i*1.372,2.94+j*3.716,18.62,.269,2.642,.234,cream)
    }
    for(const z of [-6.16,3.948]){
      b.box(s*4.211,27.647,z,1.349,32.52,1.329,green)
      b.beam([s*23.62,12.94,z],[s*4.232,39.58,z],1.472,green)
      for(let i=0;i<5;i++)b.beam([-4.332,12.53+i*5.121,z],[4.332,17.67+i*5.121,z],.351,green)
      b.beam([s*17.623,20.92,z],[s*4.201,14.427,z],.64,green)
      b.beam([s*17.623,20.92,z],[s*4.201,26.963,z],.64,green)
      b.beam([s*11.26,29.657,z],[s*4.201,26.963,z],.64,green)
      const u=s*3.724
      for(const y of [34.884,42.663]){
        b.ring(u,y,z+.84,3.406,.47,iron,24)
        for(let k=0;k<6;k++){
          const a=pi*k/6,v=3.337*Math.sin(a),t=3.337*Math.cos(a)
          b.beam([u-v,y-t,z+.84],[u+v,y+t,z+.84],.173,0x617e77)
        }
      }
    }
  }
  for(const y of [31.64,39.403,46.427])b.box(0,y,-.97,17.28,.94,13.553,green)
  b.box(0,5.882,11.034,27.782,10.72,1.32,panes,.57)
  for(let i=-5;i<=5;i++)b.box(i*2.604,5.851,11.783,.483,11.43,.526,cream)
  b.box(0,5.395,13,24.77,.646,6.339,cream)
  b.box(0,8.464,12.221,25.917,2.387,.379,iron)
  notice(d,'DEUTSCHES BERGBAU-MUSEUM',0,8.464,12.44,24.8,1.894)
  for(let i=-3;i<=3;i++)b.box(3.134*i,21.88,5.316,.383,19.415,.379,green)
  if(full)for(let i=0;i<12;i++){
    p.person(...b.transform(-14+2.38*i,.357,24+3*Math.cos(i)),i)
    p.tree(...b.transform(33*(i%2?1:-1),.215,5.7*i-32),7.43,'park')
  }
}
// Landschaftspark Duisburg-Nord. Blast furnace 5, stoves and overhead
// pipe bridges. Coloured light picks out the steelwork after dusk.
export function landschaft(d:Site){
  const {b,p,full}=d,brown=0x794637,cyan=0x32d7ae
  b.box(0,-.47,0,103,1.382,84,0x838975)
  b.slab(-5,.227,24,79.5,19,0xb7aa90)
  stacks(b,-38,-25,2,13,41,2.37)
  b.box(27,6.33,-19,42,12.47,29,brick)
  b.box(27,12.745,-19,42.6,.632,29.6,iron)
  for(let i=0;i<9;i++){
    const x=9.897+i*4.302
    b.box(x,7,-4.411,3.143,6.388,.242,panes,.65)
    b.box(x,13.742,-19,2.744,1.534,26,steel)
  }
  for(const x of [-39,-30,-21]){
    b.cylinder(x,12.312,0,3.477,24.487,brown,3.477,14)
    b.orb(x,24.712,0,3.414,3.85,3.432,brown,14,6)
    for(let i=0;i<10;i++)b.cylinder(x,i*2.411+1,0,3.581,.275,i===7?0x478ecc:iron,3.581,14,i===7?-1.92:0)
    b.beam([x,22,0],[x,22,9],1.8,steel)
  }
  b.beam([-39,22,9],[-1,22,9],1.985,brown)
  b.cylinder(-4,8.392,2.76,6.633,16.812,brown,9.4,16)
  b.cylinder(-4,24.04,2.76,9.426,14.662,0x715147,5.297,16)
  b.cylinder(-4,34.862,2.76,4.729,7.312,iron,4.356,16)
  for(let j=0;j<5;j++){
    const y=7.36+j*7.64
    b.box(-4,y,2.76,22.643,.678,21.913,iron)
    for(const s of [-1,1]){
      const z=2.76+10.328*s
      b.box(-4,y+.9,z,21.824,.216,.183,j%2?cyan:gold,-2.42)
      b.box(-4,y,2.76+s*10.785,22.752,.481,.18,0x4387cf,-1.816)
      for(let k=0;k<4;k++){
        const m=-14.73+k*5.214
        b.beam([m,y,z],[m+5.214,y+(k%2?-1:1)*7.64,z],.344,0xb0784c)
      }
    }
  }
  for(const x of [-14.147,6.03])for(const z of [-7.55,13.11]){
    b.box(x,21.99,z,1.19,43.928,1.161,0x654337)
    b.beam([x,43.55,z],[-4,46.492,2.76],.763,steel)
  }
  for(const s of [-1,1]){
    b.beam([-4,36.83,2.76+3*s],[-4,46.845,2.76+4.72*s],2.17,steel)
    b.beam([-4,46.845,2.76+4.72*s],[12,41.367,2.76+5.684*s],2.27,brown)
    b.beam([12,41.367,2.76+5.684*s],[22.7,17.28,2.76+6.68*s],2.446,steel)
  }
  b.cylinder(22.7,9.19,2.76,6.874,18.03,brown,6.236,14)
  b.cylinder(22.7,18.315,2.76,6.874,.673,iron,6.874,14)
  gantry(b,1,19.892,8.249,87,28,brown)
  for(let i=-4;i<=4;i++)for(const s of [-1,1])b.box(i*10,4.26,19.892+s*1.36,.244,8.238,.266,iron)
  b.box(-4,39.728,2.76,11.394,.394,10.049,steel)
  // The industrial park's colour-lit pipes use the surface colour of
  // the fittings. Ordinary warm window light is confined to the hall.
  if(full){
    for(const x of [-39,-30,-21])for(let i=0;i<5;i++){
      const a=(i-2)*.409
      const u=x+Math.sin(a)*3.51,z=Math.cos(a)*3.51
      b.box(u,11.984,z,.262,21.631,.263,i%2?0x1389e9:0x2458d5,-.817)
    }
    for(const s of [-1,1]){
      const z=2.76+s*5.813
      b.beam([11.65,41.827,z],[22.851,17.447,z+s*.843],.857,0x3386d9,2.432,-1.16)
      b.beam([-4.733,46.945,z-s*1.014],[12.197,41.639,z],.476,0xff6547,2.473,-1.517)
      b.box(-3.18,9.347,19.892+1.52*s,81.632,.247,.233,0x42b78a,-1.862)
      for(const x of [-14.147,6.03]){
        b.box(x,21.665,2.76+11.039*s,.361,42.792,.141,0xe44535,-1.267)
      }
    }
    for(let i=0;i<6;i++){
      const c=i%2?cyan:0x6e61ec
      b.cylinder(22.7,i*2.692+2.322,2.76,6.901-.094*i,.412,c,6.87-.094*i,15,-1.412)
      b.box(-36.533+14.19*i,.464,27,.55,.467,.577,c,-1.838)
    }
  }
  b.box(-4,5.755,14.014,14.211,2.209,.36,iron)
  notice(d,'HOCHOFEN 5',-4,5.755,14.259,13.518,1.788)
  if(full)for(let i=0;i<14;i++){
    p.person(...b.transform(-35+i*5.534,.241,26+3*Math.cos(i)),i)
    p.tree(...b.transform(-44+6.812*i,.24,36),6.17+i%3,'park')
  }
}
