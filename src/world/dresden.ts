import type {Texture} from 'three'
import type {Station} from '../core/network.ts'
import {liftCars} from './muiderpoort.ts'
import {perforatedSlab} from './berlin.ts'
import {islands} from '../core/fixtures.ts'
import {mix} from '../core/math.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import {bicycle,person,type Props} from './props.ts'
import {clock} from './architecture.ts'
import {badge} from './germanHalls.ts'

// Dresden Hbf, Wiener Platz. DB's roof section is 31 / 59 / 31 m wide.
// The middle shed ends about a quarter of a train length before the
// side aisles. Ground-level terminal, two raised through halls.
const pi=Math.PI,stone=0xd2ae80,ashlar=0xe4cba2,trim=0xf1dfbf,shadow=0x9e7653
const copper=0x487370,bronze=0x375957,iron=0x394d52,zinc=0x758e94,steel=0xb1bdb9
const pane=0x3c5866,lamp=0xffecc1,navy=0x13325b,gold=0xdaaa45,shaft=0x557d85
const gallery=8.056,west=-48.42,spring=11.253,wall=19.636
type Detail={glass:Batch,p:Props,board:Texture}

function caption(p:Props,text:string,x:number,y:number,z:number,w:number,h:number,angle=0,fill='#17315a'){
  const width=Math.round(96*w/h)
  const tex=labelTexture(width,96,c=>{
    if(fill){c.fillStyle=fill;c.fillRect(0,0,width,96)}
    c.textAlign='center';c.font='bold 72px Arial';c.fillStyle='#fffcf4'
    c.fillText(text,width/2,74,width-24)
  })
  placard(p.root,tex,x,y,z,w,h,angle)
}

function arch(b:Batch,x:number,y:number,z:number,r:number,rise:number,thickness:number,col:number,n=10){
  const at=(i:number,q:number):Pt=>[x+Math.cos(pi*i/n)*(r+q),y+Math.sin(pi*i/n)*(rise+q),z]
  for(let j=0;j<n;j++)b.face(at(j,0),at(j,thickness),at(j+1,thickness),at(j+1,0),col)
}
function opening(b:Batch,x:number,y:number,z:number,w:number,h:number,rise:number,light:number){
  const r=w/2,t=y+h-rise
  b.panel(x,(t+y)/2,z,w,t-y,pane,light)
  arch(b,x,t,z,r,rise,.176,trim)
  for(let i=0;i<10;i++){
    const a=i*.1*pi,c=(i+1)*.1*pi
    b.face([x,t,z],[x+r*Math.cos(a),t+rise*Math.sin(a),z],
      [x+r*Math.cos(c),t+rise*Math.sin(c),z],null,pane,light*.694)
  }
  for(const k of [-1,1])b.panel(x+k*(r+.085),(t+y)/2,z,.173,t-y,trim)
  b.panel(x,t,z+.042,w,.118,iron)
  b.panel(x,y+h*.5,z+.055,.085,h,iron)
  b.box(x,y-.056,z,w+.43,.157,.276,ashlar)
}

// Each membrane panel is pinched towards its middle, between steel bows.
// The central strip is transparent. Near caps have a second, riveted chord.
function membrane(b:Batch,y:number,z:number,r:number,rise:number,end:number,detail?:Detail){
  const center=!z,near=!!detail,n=near?16:8,panels=center?10:14
  const step=(end-west)/panels,lo=near?3:1,loops=near?panels:1
  const at=(x:number,j:number,sag=0):Pt=>{
    const a=pi*(j/n-.5),h=Math.cos(a)
    return [x,y+rise*h-sag*(.421+.579*h),z+r*Math.sin(a)]
  }
  const rib=(a:Pt,c:Pt,h:number,tone:number)=>{
    b.face(a,c,[c[0],c[1]-h,c[2]],[a[0],a[1]-h,a[2]],tone)
  }
  for(let i=0;i<loops*lo;i++){
    const u=i/(loops*lo),v=(i+1)/(loops*lo)
    const a=mix(west,end,u),c=mix(west,end,v),bend=(i:number)=>.497*Math.sin(pi*(i%lo)/lo)
    for(let j=0;j<n;j++){
      const ridge=j===n/2||j===n/2-1
      const points:[Pt,Pt,Pt,Pt]=[at(a,j,bend(i)),at(a,j+1,bend(i)),at(c,j+1,bend(i+1)),at(c,j,bend(i+1))]
      if(ridge&&detail)detail.glass.face(...points,0xa4d5d8)
      else b.face(...points,ridge?0x87a6ae:j%3===0?0xf6f2de:0xecebdc,ridge?.1:.168)
    }
  }
  for(const k of [-1,1]){
    const a=at(west,n/2+k),c=at(end,n/2+k)
    b.beam(a,c,.112,zinc,.178)
    b.box((west+end)/2,y-.21,z+r*k,end-west,.452,.286,iron)
  }
  if(!detail)return
  for(let i=0;i<=panels;i++){
    const x=west+i*step,full=i===0||i===panels
    for(let j=0;j<n;j++){
      const a=at(x,j),c=at(x,j+1)
      const low=(p:Pt):Pt=>[p[0],p[1]-.816,z+(p[2]-z)*.969]
      if(full){
        b.beam(a,c,.226,iron,.217)
        b.beam(low(a),low(c),.123,zinc)
      }else{
        rib(a,c,.188,zinc)
        if(j%2===0)b.beam(a,at(x,j+2),.091,steel)
        if(i%2)continue
        rib(low(a),low(c),.109,iron)
      }
      rib(j%2?low(a):a,j%2?c:low(c),.102,iron)
    }
  }
  for(let j=0;j<n;j+=4){
    const v=at(0,j+2)
    b.box((west+end)/2,v[1]-.661,v[2],end-west,.11,.104,iron)
  }
}

function stanchion(b:Batch,x:number,y:number,z:number,height:number){
  b.box(x,y+height*.5,z,.323,height,.365,copper)
  b.box(x,y+.448,z,.536,.897,.553,bronze)
  b.box(x,y+.909,z,.589,.106,.589,gold)
  b.box(x,y+height-.271,z,.786,.505,.861,bronze)
  for(const k of [-1,1]){
    b.box(x+.182*k,y+height*.5,z,.059,height-.74,.447,steel)
    b.beam([x,y+height-1.882,z],[x+1.672*k,y+height-.119,z],.118,copper)
  }
}
function shed(st:Station,b:Batch,d?:Detail){
  const y=st.y,top=y+spring,start=y+1.046,base=st.ground+.105
  membrane(b,top,0,wall,10.97,24.101,d)
  for(const k of [-1,1]){
    const z=k*wall
    // Short glass shoulders flank the higher reception dome.
    for(let j=0;j<6;j++){
      const z0=k*(9.64+1.666*j),z1=z0+k*1.666
      const y0=top+3.802*Math.sin(pi*j/6),y1=top+3.802*Math.sin(pi*(j+1)/6)
      b.face([24.1,y0,z0],[50.76,y0,z0],[50.76,y1,z1],[24.1,y1,z1],0xecebdc)
      b.box(37.43,y0,z0,26.67,.164,.238,zinc)
    }
    b.box(1.17,(base+start)/2,z,99.186,start-base,.724,stone,0,false)
    b.box(1.17,start+.269,z,99.186,.619,.864,ashlar)
    b.box(1.17,top-.477,z,99.331,.899,.644,bronze)
    if(!d){
      b.box(1.17,(top+start)*.5,z,99.165,top-start,.35,0x77969f,.206)
      continue
    }
    d.glass.box(1.17,(top+start)/2,z,99.195,top-start,.139,0x81b7c4)
    for(const h of [2.533,6.671,8.239])b.box(1.17,start+h,z,99.189,.117,.274,zinc)
    for(let i=0;i<=14;i++){
      const x=mix(west,50.764,i/14)
      b.box(x,(top+start)/2,z,.381,top-start,.518,iron)
      b.box(x,(start+base)/2,z,.695,start-base,.863,shadow)
      if(i===14)continue
      for(const offset of [1.774,3.541,5.303])b.box(x+offset,(top+start)/2,z,.077,top-start,.181,zinc)
      b.beam([x,top-3.606,z],[x+2.852,top-.503,z],.11,steel)
      b.beam([x+7.084,top-3.606,z],[x+4.232,top-.503,z],.11,steel)
    }
    const v=k*7.019
    for(const x of [-42.07,-25.43,-9.773,0,9.773,25.43]){
      stanchion(b,x,start,v,top-start-.489)
      b.beam([x,top-3.774,v],[x,top-.292,k*9.656],.294,iron)
      b.beam([x,top-1.661,v],[x,top-.331,k*4.951],.172,copper)
    }
    for(const s of [v,16.066*k]){
      b.box(-5.191,y+7.333,s,84.547,.129,.143,iron)
      for(let i=0;i<9;i++){
        const x=-43.031+i*9.309
        b.box(x,y+6.911,s,.063,.896,.071,zinc)
        b.box(x,y+6.497,s,2.874,.168,.365,bronze)
        b.box(x,y+6.383,s,2.684,.087,.317,lamp,-.763)
      }
    }
    b.box(-12.16,top-.772,k*9.638,72.524,.779,.316,copper)
    b.box(-6.469,y+7.242,11.55*k,84.112,.097,.134,zinc)
    for(const x of [-44.86,-20.78,3.27,27.36]){
      b.box(x,y+6.948,11.55*k,.077,.594,.117,iron)
      b.beam([x,y+8.025,16.066*k],[x,y+7.275,11.55*k],.114,zinc)
    }
  }
}

// Ribbed dome with a lantern. The amber drum receives the light, the
// green meridians retain their silhouette in daylight and in fog.
function dome(b:Batch,x:number,y:number,z:number,r:number,near:boolean){
  const n=near?24:12,h=r*.821,p=(a:number,t:number):Pt=>
    [x+Math.cos(a)*r*Math.cos(t),y+h*Math.sin(t),z+Math.sin(a)*r*Math.cos(t)]
  const m=near?6:3
  b.cylinder(x,y-.795,z,r*.974,1.603,0x507581,r*.974,n,.378)
  b.cylinder(x,y-.124,z,r*1.016,.236,ashlar,r*1.023,n)
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,u=(i+1)*2*pi/n
    if(near)b.box(x+r*.974*Math.cos(a),y-.787,z+r*.974*Math.sin(a),.307,1.588,.314,trim)
    for(let j=0;j<m;j++){
      const l=j*1.445/m,v=(j+1)*1.445/m
      b.face(p(a,l),p(a,v),p(u,v),p(u,l),j===0?bronze:i%3?copper:0x547b76,j===0?0:.051)
      if(near&&i%2===0)b.beam(p(a,l),p(a,v),.107,0x87aaa3)
    }
  }
  b.cylinder(x,y+h+.167,z,.977,.667,bronze,.98,12)
  b.cylinder(x,y+h+.812,z,.72,.731,0x72959b,.72,12,.667)
  b.cylinder(x,y+h+1.582,z,1.026,.969,copper,.119,12)
  if(near)b.orb(x,y+h+2.159,z,.206,.198,.213,gold,8,4)
}

function saxonia(b:Batch,y:number){
  // Stone allegories of science and engineering flank the Saxonia group.
  b.box(0,y+.224,.334,5.186,.471,1.593,ashlar)
  for(const k of [-1,0,1]){
    const x=k*1.772,s=k?.772:1.176
    b.cylinder(x,y+.489+.655*s,.39,.529,1.31*s,stone,.264,7)
    b.orb(x,y+.46+1.341*s,.35,.453,.516*s,.317,ashlar,7,4)
    b.orb(x,y+.492+2.046*s,.363,.254,.312,.279,trim,7,4)
    for(const j of [-1,1])b.beam([x+j*.289,y+.434+1.512*s,.369],[x+j*.749,y+.358+(j*k===1?1.642:1.098)*s,.553],.182,ashlar)
  }
  b.beam([-.672,y+.442,.873],[-.795,y+3.21,.873],.067,gold)
  b.ring(1.28,y+.951,.969,.498,.094,bronze,12)
  for(let i=0;i<4;i++)b.beam([1.28,y+.951,.974],[1.28+.48*Math.cos(pi*i/2),y+.951+.48*Math.sin(pi*i/2),.979],.059,bronze)
  b.orb(-1.329,y+.975,.809,.436,.432,.433,bronze,8,5)
}

function walkway(b:Batch,x:number,y:number,z:number,w:number,h:number){
  b.box(x,y+.209,z,w,.441,h,copper)
  b.box(x,y+1.159,z,w,.087,h,bronze)
  const across=w>h,n=Math.ceil(Math.max(w,h)/2.357)
  for(let i=0;i<=n;i++){
    b.box(x+(across?w*(i/n-.5):0),y+.754,z+(across?0:h*(i/n-.5)),.061,.732,.061,iron)
  }
}
function stairs(b:Batch,g:Batch,z:number,from:number,to:number,bottom:number,top:number){
  const n=32,run=(to-from)/n,step=(top-bottom)/n
  b.beam([from,bottom-.141,z],[to,top-.141,z],.328,iron,1.777)
  for(let i=0;i<n;i++){
    const x=from+i*run,h=bottom+(i+1)*step
    b.slab(x+run/2,h,z,run+.005,1.765,0xc6bca9)
    b.panel(x+run*.5,h-step*.5,z+.881,run,step,steel)
    b.face([x,h,z-.88],[x,h,z+.88],[x,h-step,z+.88],[x,h-step,z-.88],0x958976)
  }
  for(const k of [-1,1]){
    const a=z+k*.886
    b.beam([from,bottom+.149,a],[to,top+.149,a],.433,steel,.085)
    g.face([from,bottom+.362,a],[to,top+.362,a],[to,top+.949,a],[from,bottom+.949,a],0x77aeb6)
    b.beam([from,bottom+.964,a],[to,top+.964,a],.074,bronze)
    for(let i=0;i<=4;i++)b.box(mix(from,to,i/4),mix(bottom,top,i/4)+.543,a,.048,.883,.064,copper)
  }
}

function transfer(st:Station,b:Batch,d:Detail){
  const deck=st.y+gallery,y=st.y+1.046
  const x=43.801,from=36.028
  const {p,glass:g}=d,thick=.391
  const wells=islands(st).map(z=>[45.879,47.652,z-.899,z+.899] as [number,number,number,number])
  perforatedSlab(b,deck,thick,[x,x+4.455,-19.245,19.245],wells,0xb9b3a5)
  liftCars(st,p,y,deck,46.771)
  b.box(x+4.333,deck-.323,0,.234,.494,38.54,bronze)
  for(const z of islands(st)){
    stairs(b,g,z,from,x,y,deck)
    const u=46.771
    const height=deck-y+2.405
    g.box(u,y+height*.5,z,1.679,height,1.778,0x76b3b7)
    b.box(u,y+height,z,1.868,.218,1.896,copper)
    b.box(u,y+.136,z,1.857,.28,1.882,bronze)
    for(const k of [-1,1]){
      for(const j of [-1,1])b.box(u+k*.844,y+height*.5,z+j*.899,.096,height,.096,copper)
      for(const h of [y,deck]){
        b.panel(u,h+1.073,z+k*.893,1.29,2.142,shaft)
        b.panel(u,h+1.073,z+k*.905,.057,2.142,iron)
        b.box(u,h+2.236,z+k*.908,.222,.079,.035,lamp,-.917)
      }
      b.box(u,(deck+y)*.5,z+k*.936,.146,deck-y,.069,bronze)
    }
    for(const k of [-1,1])b.box(u,deck-.121,z+.938*k,1.734,.22,.076,steel)
  }
  {
    // This landing is also the floor of the east reception hall.
    b.box(30.003,deck-.223,0,11.882,.446,19.241,0xbeb5a4)
    b.box(39.862,deck-.223,0,7.849,.446,12.023,0xbeb5a4)
    walkway(b,24.142,deck,0,.127,19.14)
    for(const k of [-1,1]){
      b.box(39.866,deck-.223,8.818*k,7.901,.446,1.624,0xbeb5a4)
      for(const v of [5.926,8.113])walkway(b,39.878,deck,k*v,7.94,.106)
      walkway(b,35.882,deck,k*7.019,.113,2.156)
      walkway(b,43.889,deck,k*12.269,.128,5.421)
      walkway(b,48.125,deck,k*14.469,.099,9.428)
    }
    b.box(24.329,deck+3.978,0,.348,3.117,8.413,navy)
    placard(p.root,d.board,24.521,deck+3.979,0,8.224,2.933,-pi/2)
    placard(p.root,d.board,24.138,deck+3.979,0,8.224,2.933,pi/2)
    for(const k of [-1,1])b.box(24.337,deck+6.529,k*3.118,.083,2.098,.076,iron)
    for(let i=0;i<7;i++)p.animate('person'+i,()=>person(i),25.69,46.39,(i%2?1:-1)*(1.818+.398*i),deck+.011,0,i%2?1.14:-1.085,i*5.137,.035,true)
  }
}

// The east front sits across the tracks in the miniature. The piers
// behind the lift shafts stay entirely within the island platforms.
function viaduct(st:Station,b:Batch,near:boolean){
  b.at(48.121,st.y,0,-pi/2,()=>{
    for(const x of islands(st)){
      b.box(x,4.355,0,1.636,6.622,.616,stone)
      if(!near)continue
      b.box(x,1.462,0,1.867,.845,.791,shadow)
      b.box(x,5.794,0,1.922,.306,.792,ashlar)
      b.box(x,6.042,0,2.116,.218,.878,trim)
      for(const k of [-1,1])b.box(x+.622*k,3.754,.377,.211,3.911,.214,ashlar)
    }
    if(!near)return
    const edge=gallery-.379
    for(const k of [-1,0,1]){
      const r=k?3.781:6.294,h=k?6.124:6.724,rise=edge-h,x=k*11.543,n=18
      const at=(i:number,v:number):Pt=>[x+r*Math.cos(i*pi/n),h+rise*Math.sin(i*pi/n),v]
      for(let j=0;j<n;j++){
        const a=at(j,.312),c=at(j+1,.312)
        b.face(a,[a[0],edge,.312],[c[0],edge,.312],c,stone)
        b.face(a,c,at(j+1,-.312),at(j,-.312),shadow)
      }
      arch(b,x,h,.343,r,rise,.289,ashlar,n)
      b.box(x,edge,.362,.551,.661,.343,trim)
    }
    b.box(0,gallery-.14,.351,34.243,.339,.416,ashlar)
  })
}

function eastHall(st:Station,b:Batch,d?:Detail){
  const y=st.y+gallery,r=9.651
  viaduct(st,b,!!d)
  b.box(35.908,y+8.261,0,23.711,.441,19.493,copper)
  b.box(35.912,y+8.554,0,22.063,.261,18.824,bronze)
  dome(b,34.514,y+10.048,0,7.643,!!d)
  for(const k of [-1,1]){
    b.box(34.116,y+7.288,k*r,20.21,1.722,.46,stone)
    if(!d)continue
    for(let i=0;i<=4;i++){
      const x=24.419+i*4.923
      b.box(x,y+3.281,k*r,.481,6.677,.624,stone)
      b.box(x,y+5.363,k*r,.825,.297,.772,ashlar)
      if(i===4)continue
      arch(b,x+2.462,y+5.121,k*(r-.039),2.188,1.459,.296,trim)
      b.box(x+2.462,y+6.889,k*r,1.241,.222,.484,lamp,-.629)
    }
  }
  b.at(48.121,y,0,-pi/2,()=>{
    b.box(0,4.393,-.13,14.376,8.864,.313,stone)
    for(const k of [-1,1]){
      const x=k*8.447
      b.box(x,3.491,.207,3.824,7.034,.964,stone)
      b.box(x,8.565,-1.893,3.824,2.926,5.164,stone)
      b.box(x+k*1.591,3.571,-2.324,.641,7.142,4.305,stone)
      b.box(x,10.114,-1.893,4.117,.487,5.388,trim)
      b.box(x,10.797,-1.893,3.383,1.026,4.394,shadow)
      b.box(x,11.411,-1.893,4.03,.331,5.02,copper)
      b.cylinder(x,12.758,-1.895,2.043,2.381,bronze,.534,8)
      if(!d)continue
      b.cylinder(x,14.054,-1.894,.114,1.21,gold,.047,6)
      b.orb(x,14.683,-1.894,.233,.227,.234,gold,7,4)
      for(const j of [-1,1]){
        b.box(x+j*1.481,4.739,.755,.314,9.181,.395,ashlar)
        b.box(x+j*1.483,9.492,.749,.567,.348,.619,trim)
      }
      opening(b,x,1.761,.725,1.989,6.337,.991,.471)
      for(let j=-1;j<=1;j++)b.panel(x+.862*j,10.78,.339,.526,.526,pane,.481)
      b.box(x,1.338,.791,3.426,.232,.269,ashlar)
    }
    b.box(0,8.868,-.045,13.467,.459,1.327,trim)
    if(!d){b.panel(0,4.07,.129,10.523,7.686,pane,.5);return}
    opening(b,0,.173,.083,10.411,8.164,4.826,.443)
    arch(b,0,3.509,.186,5.362,5.007,.36,ashlar,22)
    arch(b,0,3.509,.21,5.728,5.365,.133,trim,22)
    for(let i=1;i<12;i++){
      const a=i*pi/12
      b.beam([0,3.511,.243],[Math.cos(a)*5.207,3.511+Math.sin(a)*4.82,.243],.082,iron)
    }
    for(let i=-4;i<=4;i++)b.box(i*1.219,1.734,.213,.118,3.439,.171,copper)
    b.box(0,3.418,.535,11.21,.247,1.294,bronze)
    b.box(0,2.806,.436,10.087,.909,.223,bronze)
    for(const k of [-1,1]){
      b.box(k*5.668,1.882,.256,.719,3.761,.667,ashlar)
      b.box(k*5.668,3.683,.285,.964,.297,.796,trim)
    }
    b.ring(0,5.609,.294,1.585,1.585,bronze,24)
    clock(b,0,5.609,.352,1.394,d.p)
    saxonia(b,9.034)
  })
  if(!d)return
  caption(d.p,'DRESDEN  HBF',48.689,y+2.819,0,8.662,.829,-pi/2,'')
  b.at(47.766,y,0,pi/2,()=>{
    for(let i=-1;i<=1;i++){
      opening(b,i*3.691,.051,.037,3.108,6.439,1.584,.316)
      b.box(i*3.691,3.076,.243,3.461,.206,.569,copper)
      b.box(i*3.691,2.961,.453,2.616,.074,.093,lamp,-.748)
      b.box(i*3.691,1.409,.171,2.847,.203,.132,bronze)
    }
    b.box(0,6.893,.078,12.962,.412,.38,ashlar)
    b.box(0,3.64,.381,10.286,.856,.197,navy)
    for(const k of [-1,1])b.box(5.883*k,3.389,.165,.402,6.612,.516,ashlar)
  })
  caption(d.p,'←  Wiener Platz      ·      Bayrische Straße  →',47.264,y+3.652,0,10.129,.769,pi/2)
  // Ring of pendant lights beneath the copper dome.
  for(let i=0;i<16;i++){
    const a=i*pi/8,x=34.514+4.297*Math.cos(a),z=4.297*Math.sin(a)
    b.beam([x,y+5.989,z],[34.514+4.297*Math.cos(a+pi/8),y+5.989,4.297*Math.sin(a+pi/8)],.118,bronze)
    if(i%2===0)b.box(x,y+7.018,z,.066,2.106,.071,copper)
    b.orb(x,y+5.761,z,.204,.308,.212,lamp,6,4,-.991)
  }
}

function northFront(st:Station,b:Batch,d?:Detail){
  const y=st.ground+.156
  // The long arcade, the old royal pavilion and the doors towards
  // Wiener Platz remain outside the swept path of the east throat.
  b.box(-1.04,y+4.417,-24.806,75.161,8.834,9.372,stone,0,false)
  b.box(-1.04,y+8.861,-24.806,75.719,.481,9.771,trim)
  b.extrudeX(-38.796,36.716,[[y+9.1,-29.624],[y+10.764,-27.335],[y+10.764,-22.755],[y+9.1,-19.99]],bronze)
  if(d)b.at(-1.04,y,-29.528,pi,()=>{
    b.box(0,.321,0,75.313,.642,.296,shadow)
    b.box(0,6.498,0,75.388,.29,.398,ashlar)
    for(let i=0;i<18;i++){
      const x=(i-8.5)*4.116
      if(x>15&&x<32||x< -14&&x> -35)continue
      opening(b,x,.827,.024,3.151,5.114,1.42,.285+(i%3)*.113)
      b.panel(x,7.683,.071,2.942,1.378,pane,.417)
      b.panel(x,7.683,.085,.117,1.384,copper)
    }
  })
  for(const royal of [false,true]){
    const x=royal?-25.615:22.929,w=royal?15.473:21.638,depth=royal?12.297:14.891
    const h=royal?10.384:12.282,z=-20.08-depth
    b.box(x,y+h/2,z+depth/2,w,h,depth,stone,0,false)
    b.box(x,y+h,z+depth/2,w+.62,.363,depth+.623,ashlar)
    b.extrudeX(x-w*.5-.166,x+w*.5+.166,[[y+h+.174,z-.203],[y+h+2.733,z+3.173],[y+h+2.733,-22.647],[y+h+.174,-20.087]],copper)
    b.box(x,y+4.239,z-.914,w-.347,.271,2.627,bronze)
    if(!d){
      b.panel(x,y+4.244,z-.014,w-.886,7.71,pane,.3);continue
    }
    b.at(x,y,z,pi,()=>{
      for(const k of [-1,1]){
        const u=k*(w*.5-1.138)
        b.box(u,h*.5,.184,2.152,h,.656,ashlar)
        for(let j=1;j<=7;j++)b.box(u,h*j/8,.524,2.219,.115,.167,stone)
        b.box(u,h+.172,.001,2.334,.628,1.496,trim)
        b.cylinder(u,h+1.02,0,.38,1.067,ashlar,.316,6)
        b.orb(u,h+1.683,0,.346,.346,.346,gold)
      }
      const n=royal?1:2
      for(let j=-n;j<=n;j++){
        const u=j*(w-4.73)/(2*n+1)
        opening(b,u,.076,.075,royal?2.953:2.826,h-1.058,1.54,.491-.04*j)
        b.box(u,3.84,1.214,2.058,.083,.166,lamp,-.765)
        b.box(u,1.716,.196,2.796,.156,.097,steel)
      }
      b.box(0,5.087,.414,w-4.556,1.479,.253,bronze)
      b.box(0,5.914,.412,w-4.401,.172,.306,trim)
      for(const k of [-1,1]){
        b.box(k*(w*.5-1.945),2.072,2.003,.179,4.118,.181,bronze)
        b.beam([k*(w*.5-1.945),3.144,2.003],[k*(w*.5-1.945),4.19,.784],.144,copper)
      }
      if(royal){
        b.face([-6.025,h,.212],[0,h+3.431,.212],[6.025,h,.212],null,ashlar)
        for(const s of [-1,1])b.beam([s*6.289,h,.27],[0,h+3.661,.27],.222,trim)
        b.ring(0,h+1.188,.39,.793,.793,bronze,16)
        b.ring(0,h+1.188,.417,.681,.096,gold,16)
      }
    })
    caption(d.p,royal?'KÖNIGSPAVILLON':'DRESDEN  HAUPTBAHNHOF',x,y+5.091,z-22.253,w-4.813,1.307,pi,'')
    if(!royal)badge(d.p,x,y+10.389,z-21.996,2.562,pi)
  }
  if(d)for(let i=0;i<12;i++)d.p.animate('person'+i%8,()=>person(i%8),-36,40,-59.672+(i%2?.478:-.485),y,0,i%2?1.183:-1.124,12.521*i,.065,true)
}

function campus(st:Station,b:Batch,d?:Detail){
  const y=st.ground+.167,z=42.611
  b.box(1.63,y-.097,z,92.884,.194,2.493,0xbeb6a8,0,false)
  b.box(5.883,y+1.637,z,9.402,3.293,1.587,0x425b68,0,false)
  b.box(5.883,y+3.402,z+.143,10.181,.261,2.051,0x287c80)
  b.box(-13.534,y+2.652,z,21.744,.173,2.186,copper)
  if(!d)return
  const p=d.p
  for(let i=0;i<6;i++){
    const x=2.173+i*1.482
    b.panel(x,y+1.795,z+.816,1.323,1.247,pane,.524)
    b.box(x,y+2.471,z+.884,1.467,.128,.248,iron)
    for(let j=0;j<4;j++)b.box(x-.423+.299*j,y+1.328,z+.869,.235,.29+j%3*.111,.126,[0xe7d9a1,0x629ab4,0xb85949,0xaaa64b][(i+j)%4])
  }
  b.box(5.884,y+1.066,z+.97,8.922,.113,.469,ashlar)
  caption(p,'Café   ·   Bücher',5.911,y+2.89,z+.826,6.265,.691,0,'#335c58')
  // Bikes face Bayrische Straße. All ranks stay on the station side of
  // the kerb. Students with bags walk towards the Südvorstadt campus.
  for(let i=0;i<26;i++){
    const x=-23.456+i*.783
    if(i%7!==3)p.place('park'+i%4,()=>bicycle(i%4,false),x,y+.078,z+.052,pi*.45)
    b.box(x,y+.389,z-.238,.058,.77,.078,steel)
  }
  for(let i=0;i<=5;i++){
    const x=-24.144+i*4.23
    b.box(x,y+1.282,z-.732,.111,2.599,.136,bronze)
    b.beam([x,y+1.847,z-.732],[x,y+2.58,z+.736],.08,steel)
    b.box(x,y+2.542,z,1.096,.059,.136,lamp,-.567)
  }
  b.box(-13.512,y+.754,z-.233,21.1,.063,.07,zinc)
  for(let j=0;j<5;j++)b.box(-13.536,y+2.761,z-.963+j*.491,21.681,.052,.067,steel)
  for(const x of [-29.42,16.751]){
    b.box(x,y+1.704,z,.154,3.407,.149,steel)
    b.box(x,y+3.043,z,6.745,.917,.196,navy)
    caption(p,'TU Dresden   ·   HTW   ↗',x,y+3.032,z+.112,6.706,.872)
  }
  const poster=labelTexture(256,358,c=>{
    c.fillStyle='#204666';c.fillRect(0,0,256,358)
    c.fillStyle='#fdcf4c';c.beginPath();c.arc(183,134,48,0,pi*2);c.fill()
    for(let i=0;i<18;i++){
      c.strokeStyle=i%2?'#83cabb':'#fa8761';c.lineWidth=3
      c.beginPath();c.moveTo(10,111+i*6);c.quadraticCurveTo(104,60+i*12,251,169+i*3);c.stroke()
    }
    c.fillStyle='#fff';c.font='bold 44px Arial';c.fillText('CAMPUS',14,56)
    c.font='bold 26px Arial';c.fillText('SÜDVORSTADT',15,293)
    c.font='20px Arial';c.fillText('Lesung   /   19 Uhr',15,331)
  })
  for(const x of [-1.223,12.716]){
    b.box(x,y+1.471,z,1.915,2.911,.217,iron)
    placard(p.root,poster,x,y+1.568,z+.121,1.782,2.498)
  }
  for(let i=0;i<8;i++){
    const x=3.107+i*.768
    p.place('local'+i,()=>person(i),x,y,z+1.486+(i%3)*.176,-pi/2+(i%3-1)*.212)
  }
}

function throughHall(st:Station,b:Batch,d?:Detail){
  const crown=st.y+8.914,deck=st.y-.34,base=st.ground+.127
  const outside=Math.sign(st.annex),z=10.099*outside
  membrane(b,crown,0,10.099,5.679,50.764,d)
  for(const s of [-1,1]){
    const v=s*z
    b.box(1.157,crown-.27,v,99.213,.699,.53,copper)
    b.box(1.157,deck+.524,v,99.213,1.059,.416,ashlar)
    if(!d)continue
    d.glass.box(1.157,(crown+deck)*.5,v,99.216,crown-deck,.096,0x8fb9bf)
    for(let i=0;i<=14;i++){
      const x=west+i*7.084
      b.box(x,(crown+deck)*.5,v,.317,crown-deck,.314,bronze)
      if(i===14)break
      b.beam([x,crown-2.221,v],[x+2.036,crown-.354,v],.116,iron)
      b.beam([x+7.084,crown-2.221,v],[x+5.048,crown-.354,v],.116,iron)
      for(const u of [1.761,3.542,5.326])b.box(x+u,(crown+deck)*.5,v,.077,crown-deck,.176,zinc)
    }
    for(const h of [2.689,5.438,7.156])b.box(1.157,deck+h,v,99.213,.117,.187,zinc)
    b.box(1.157,crown-1.515,v*.684,97.9,.177,.283,iron)
    b.box(1.157,crown-1.666,v*.684,97.9,.123,.221,lamp,-.648)
  }
  for(const s of [-1,1]){
    b.box(30.811*s,(base+deck)/2,z,36.976,deck-base,.544,stone,0,false)
    if(!d)continue
    b.at(30.811*s,base,z+outside*.291,outside>0?0:pi,()=>{
      for(let i=-2;i<=2;i++)opening(b,7.24*i,.237,.03,5.926,4.271,1.714,.256)
      b.box(0,6.698,0,37.217,.342,.497,trim)
    })
  }
  if(d)caption(d.p,outside>0?'SÜDHALLE':'NORDHALLE',0,base+5.842,z+outside*.107,10.663,1.158,outside>0?0:pi)
}

function model(st:Station,b:Batch,d?:Detail){
  if(st.annex)return throughHall(st,b,d)
  shed(st,b,d)
  eastHall(st,b,d)
  b.at(0,0,-21.7,0,()=>northFront(st,b,d))
  campus(st,b,d)
  if(d)transfer(st,b,d)
}
export function dresden(st:Station,b:Batch,glass:Batch,p:Props,board:Texture){
  model(st,b,{glass,p,board})
}
export function dresdenApproach(st:Station,b:Batch){
  model(st,b)
  for(const q of st.groups)if(q.annex)b.at(0,0,q.annex,0,()=>model(q,b))
}

