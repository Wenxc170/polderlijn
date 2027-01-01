import type {Station} from '../core/network.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import {bicycle,type Props} from './props.ts'
import {stands,wayfinding} from './studentCities.ts'
import {water} from './streets.ts'
import {landmarks} from './sightSites.ts'

const paper=0xf3f4ea,iron=0x425762,glass=0x47829a,red=0xae594c,concrete=0xc2bbac
const turn=Math.PI/2
// The library, Aula and cycle path share a parcel, behind the Mekelpark.
// Its long glazed elevation faces north, the opposite edge meets the lawn.
function library(b:Batch,p?:Props){
  const top=(z:number)=>5.827+z*.216
  const side=(z:number)=>24+z*.089
  const point=(x:number,z:number,h=0):Pt=>[x,top(z)+h,z]
  const lawn=(a:number,d:number,h:number,color:number)=>{
    b.face(point(-side(d),d,h),point(side(d),d,h),point(side(a),a,h),point(-side(a),a,h),color)
  }
  lawn(-25,25,0,0x8eb459)
  for(let i=-24;i<25;i+=4)lawn(i,i+1.98,.009,0x94ba5e)
  for(const k of [-1,1]){
    const end=k*side(25),tail=k*side(-25)
    const at=(z:number,h=0):Pt=>point(k*side(z),z,h)
    b.face([end,0,25],[tail,0,-25],at(-25,-.22),at(25,-.22),glass,.239)
    b.beam(at(-25,-.118),at(25,-.118),.32,paper,.275)
    if(p)for(let i=-23;i<25;i+=2.4){
      const h=top(i)-.27
      b.box(k*side(i),h*.5,i,.191,h,.149,iron)
      if(i>0)b.box(k*side(i),3.87,i-1.19,.36,.193,2.4,0x8fabae)
    }
  }
  const w=side(25)
  b.box(0,5.475,24.865,2*w,10.941,.245,glass,.31)
  b.box(0,11.097,25.022,2*w+.246,.317,.395,paper)
  if(p){
    for(let i=-10;i<=10;i++){
      const x=i*w/10
      b.box(x,5.507,25.083,.121,10.88,.184,iron)
      for(let j=0;j<3&&i<10;j++){
        const y=1.893+j*3.55
        b.box(x+w/20,y,25.012,w/10-.154,3.355,.031,(i+j)%4?0x4f8ca6:0x6199ac,(i*j+4)%5?.186:.65)
        b.box(x+w/20,y+1.64,25.064,w/10,.102,.12,iron)
        b.box(x+w/20,y-.776,25.049,1.86,.086,.066,0xcae8ec,.69)
      }
    }
    b.box(9,1.773,26.78,10.063,3.39,3.652,0x274764,.411)
    b.box(9,3.553,27.43,12.136,.235,5.269,paper)
    for(let j=-2;j<=2;j++)b.box(9+j*2.231,1.682,28.66,.109,3.499,.161,0xadb8b6)
    const tex=labelTexture(896,122,g=>{
      g.fillStyle='#00a6d6';g.fillRect(0,0,896,122)
      g.font='bold 82px Arial';g.fillStyle='white';g.fillText('TU Delft   Library',61,90,781)
    })
    placard(p.root,tex,...b.transform(9,3.764,30.099),10.062,1.376,turn)
    for(let i=0;i<6;i++){
      const x=-14.5+1.68*i
      b.box(x,.48,31.724,.096,.94,.116,iron)
      b.box(x,.48,32.343,.096,.94,.116,iron)
      b.box(x,.941,32.04,.118,.096,.694,iron)
      if(i!==3)p.place('campusCycle'+i,()=>bicycle(i,false),...b.transform(x+.243,.048,32.451),-.128)
    }
  }
  // Cone and its open skylight. The dark reveal follows the slope instead
  // of floating as a horizontal disc over the low edge of the grass roof.
  const x=-3,z=2.57,R=8.16,n=32
  const ring=(i:number,r:number):Pt=>{
    const a=2*Math.PI*i/n
    return point(x+r*Math.cos(a),z+r*Math.sin(a),.061)
  }
  for(let i=0;i<n;i++)b.face(ring(i,R),ring(i+1,R),ring(i+1,R+1.46),ring(i,R+1.46),0x475c64)
  b.cylinder(x,13.6,z,9.469,20.2,paper,1.326,n)
  b.cylinder(x,23.766,z,1.37,.147,0xced5cc,1.33,n)
  b.cylinder(x,23.848,z,1.055,.02,0x4a8698,1.055,n,.658)
  if(!p)return
  for(let i=0;i<n;i++){
    const a=Math.PI*2*i/n,c=Math.cos(a),s=Math.sin(a)
    const h=(top(z)+10.893*s*.216)/(1+s*.08707),r=10.893-h*.40312
    b.beam([x+r*c,h,z+r*s],[x+1.338*c,23.69,z+1.338*s],.041,0xb9c6c8,.055)
    b.beam(ring(i,R),ring(i,R+1.46),.084,paper)
  }
  // Steps set flush into the grass on the Aula side.
  for(let i=0;i<24;i++){
    const u=20.51-i*.013,v=-24.273+.856*i
    b.box(u,top(v)+.037,v,3.625,.207,.861,0xc5c8bc)
  }
  for(let i=0;i<12;i++){
    const u=Math.cos(i*2.13)*14,v=-18.9+.737*i
    p.person(...b.transform(u,top(v)+.032,v),i*1.94)
  }
}

// The cantilever and paired folded-concrete supports leave the Aula
// entrance open. This has a separate footprint from the library lawn.
function aula(b:Batch,detail:boolean){
  b.at(48,0,2,0,()=>{
    b.box(0,5.137,-5,25.668,10.25,26.97,0x637779,.268)
    b.box(0,1.881,9.153,18.23,3.72,1.428,0x365261,.479)
    for(let i=-2;i<=2;i++)b.box(i*4.988,5.176,8.509,.309,10.148,.381,concrete)
    for(const k of [-1,1]){
      b.beam([k*7,.12,14.29],[k*9.25,8.655,16.48],2.83,concrete,1.621)
      b.beam([k*7,.12,14.29],[k*7.341,6.59,8.36],2.19,0x9f9f95,1.635)
      b.box(13.254*k,6.41,-7.064,1.43,12.82,20.347,0xb3ae9e)
    }
    b.extrudeX(-13.91,13.91,[[6.29,3],[7.46,13.972],[11.523,22.297],[14.12,20.648],[14.12,3]],0xc8c3b4)
    for(let i=-3;i<=3;i++){
      const x=i*4.161
      for(const k of [-1,1])b.beam([x,14.391,.75],[x+2.084*k,15.535,.75],.259,concrete,39.884)
      if(detail){
        b.beam([x-2.081,7.485,14.061],[x-2.081,11.556,22.369],.145,0x9d998f)
        b.box(x,12.84,21.473,3.854,.694,.725,0x526867)
      }
    }
    b.box(0,3.688,10.12,20.786,.239,5.795,paper)
  })
}
export function tuDelft(st:Station,b:Batch,p?:Props){
  const [u,v]=landmarks.DT
  const seed=p?.rng.state,filter=p?.stands
  if(p)p.stands=undefined
  b.at(u,st.ground+.185,v-19,turn,()=>{
    b.box(14,-.21,1,118,.407,98,0x91ae63,0,false)
    b.slab(14,.005,32.28,115,13.756,0xc7beaa)
    b.slab(14,.033,40.752,109.21,4.721,red)
    b.slab(32,.009,-4.52,9,73.613,concrete)
    b.slab(34.926,.042,-1.637,4.49,85.1,red)
    b.cylinder(34.926,-.056,-42.773,2.308,.208,red,2.308,12)
    for(const k of [-1,1]){
      const x=k>0?68.692:-40.329
      b.cylinder(x,-.049,40.749,4.016,.185,red,4.016,16)
      b.cylinder(x,.051,40.749,1.475,.125,concrete,1.475,14)
      if(p)for(let j=0;j<5;j++){
        const u=x-j*1.319*k
        p.place('campusCycle'+j,()=>bicycle(j,false),...b.transform(u,.042,36.149),.454)
      }
    }
    b.slab(47,.014,9.9,36.28,35.42,0xb8b4a9)
    library(b,p);aula(b,!!p)
    if(!p)return
    for(let j=-4;j<=8;j++){
      const x=j*8.1
      if(j!==4){
        p.tree(...b.transform(x,.009,45.729),6.3+Math.sin(j))
        if(j%2)p.lamp(...b.transform(x,.013,38.114))
      }
      if(j%3===0)p.person(...b.transform(x+.153,.053,35.15),j)
      if(j>=-3&&j<3)p.tree(...b.transform(x,-.039,-36.738),4.01+Math.cos(j))
    }
    for(let j=-2;j<4;j++)p.tree(...b.transform(-35.349,-.055,9.3*j),7.9+.98*Math.sin(j))
  })
  if(p){
    p.stands=filter;p.rng.state=seed!
    for(let j=0;j<5;j++)p.animate('bike'+j,()=>bicycle(j,true),v-55,v+44,40.75-u+(j%2?.614:-.614),st.ground+.257,turn,j%2?3.61:-3.15,22.31*j)
  }
}

// Student flats on the Tanthof bank and a glazed faculty block on the
// university side. The pilotis keep both entries open to the cycle path.
function block(b:Batch,x:number,y:number,z:number,faculty:boolean,detail:boolean){
  const w=faculty?37.4:22.031,floors=faculty?4:3
  b.at(x,y,z,faculty?0:Math.PI,()=>{
    b.box(0,1.614,-1.473,w-3,3.26,8.199,0x45616a,.284)
    for(let j=-3;j<=3;j++)b.box(j*w/7.134,1.581,5,.333,3.165,.373,concrete)
    for(let j=0;j<floors;j++){
      const h=4.667+j*3.046
      b.box(0,h,0,w,3.083,11.786,faculty?0x577f8e:0x9c624e,faculty?.191:0,false)
      b.box(0,h-1.365,0,w+.28,.29,12.411,faculty?paper:concrete)
      if(!detail)continue
      for(let i=-4;i<=4;i++){
        const u=i*w/9
        b.box(u,h,5.945,w*(faculty?.105:.084),1.987,.136,0x385967,(i+j)%3?.166:.72)
        if(faculty)b.box(u,h+.09,6.119,.169,2.776,.43,0x82b5ae)
        else if(i%3===0){
          b.box(u,h-1.208,6.51,2.411,.173,1.33,concrete)
          b.box(u,h-.699,7.119,2.397,.815,.132,0x7e9d9b)
        }
      }
    }
    const top=3.193+floors*3.046
    b.box(0,top,0,w+.55,.335,12.326,paper)
    b.box(0,top+.163,0,w-.133,.074,11.883,0x535f60)
    b.box(-w*.273,top+.826,1.51,5.318,1.384,3.165,0x778080)
    b.beam([-3,top+.223,-1],[8.5,top+1.092,-1],.156,0x395869,6.9)
  })
}

function path(b:Batch,x:number,z:number,y:number,toX:number,toZ:number,p?:Props){
  const dx=toX-x,dz=toZ-z,len=Math.hypot(dx,dz),a=Math.atan2(dz,dx)
  const nx=dx/len,nz=dz/len
  b.beam([x,y+.096,z],[toX,y+.096,toZ],.2,concrete,8.907)
  b.beam([x,y+.187,z],[toX,y+.187,toZ],.082,red,4.807)
  for(let i=2;i<len-2;i+=3.725)
    b.beam([x+i*nx,y+.228,z+i*nz],[x+(i+1.419)*nx,y+.228,z+(i+1.419)*nz],.026,paper,.087)
  if(!p)return
  const lo=x*nx+z*nz,r=z*nx-x*nz
  for(let j=0;j<len/18;j++){
    const k=j%2?1:-1,i=j%6
    p.animate('bike'+i,()=>bicycle(i,true),lo,lo+len,r+k*.869,y+.256,a,k*(3.2+.18*(j%4)),2.16+17.989*j)
  }
  for(let j=11;j<len-13;j+=11.54)for(const k of [-1,1]){
    const u=x+j*nx,v=z+j*nz
    p.tree(u-k*nz*6.129,y,v+k*nx*6.129,4.94+1.124*Math.cos(j))
    if(k>0)p.lamp(u-nz*4.049,y,v+nx*4.049)
    if(Math.sin(j*k)>.257)p.person(u-k*nz*3.414,y+.216,v+k*nx*3.414,a)
  }
}
export function campusSquare(b:Batch,w:Batch,y:number,front:number,rear:number,p?:Props){
  const bike=-8.56,corner=-70.317
  // The tunnel is a through route, not a parking aisle. Stay above the
  // red strips on either pavement without raising the whole carriageway.
  b.box(0,y+.064,-28.463,76.49,.237,13.48,0xb6b5aa)
  b.slab(0,y+.214,-32.294,23.22,4.666,0xc9c4b6)
  for(const v of [front,rear]){
    b.slab(bike,y+.185,v,4.812,6.388,red)
    for(const j of [-1,1]){
      b.slab(bike,y+.264,v+j*4.825,4.814,3.304,red)
      for(let m=-3;m<4;m++)b.slab(bike+j*2.413,y+.201,v+m*.966,.209,.446,paper)
    }
    for(let i=-4;i<=4;i++)b.slab(5.697,y+.184,v+i*.727,4.751,.386,paper)
  }
  b.slab(bike,y+.259,-32.525,4.81,4.895,red)
  b.slab(6.247,y+.273,-32.556,.267,4.985,0xf8e5bf)
  b.box(7,y+.045,rear-10.553,66.708,.288,8.994,concrete)
  b.slab(6.321,y+.249,rear-9.715,.263,11.591,paper)
  b.box(1,y+.027,front+9.8,125.631,.287,7.163,concrete)
  // The last bend meets the south end of the library promenade. Use
  // the same endpoints for road strips, tree planting and cyclists.
  path(b,bike,rear-6.179,y,bike,corner)
  path(b,bike,corner,y,-145.611,-190.395,p)
  b.cylinder(bike,y+.078,corner,4.48,.211,concrete,4.48,18)
  b.cylinder(bike,y+.195,corner,2.425,.081,red,2.425,18)
  b.slab(bike,y+.207,front+9.87,4.811,7.72,red)
  b.slab(-2.871,y+.213,front+12.167,15.868,2.344,red)
  water(b,w,-71.8,71.8,46.198,9.44,y,0,true)
  // A low cycle bridge over the polder ditch.
  b.box(5.551,y+1.032,46.198,5.712,.303,11.393,0x70817c)
  for(const k of [-1,1]){
    b.beam([5.551,y+1.087,46.198+k*5.673],[5.551,y+.121,46.198+k*10.523],.208,concrete,5.714)
    const u=5.551+2.684*k
    b.box(u,y+2.157,46.198,.147,.144,11.47,iron)
    for(let j=-3;j<=3;j++)b.box(u,y+1.569,46.198+j*1.807,.11,1.114,.11,iron)
  }
  b.box(0,y+.019,58.91,135.09,.287,5.475,0xb8a78e)
  for(const x of [-51,-22.104,12.31,41.154,69.365])block(b,x,y,68.776,false,!!p)
  for(const x of [-71.957,29.85,75.171])block(b,x,y,-68.491,true,!!p)
  if(!p)return
  for(const k of [-1,1]){
    const x=k*20.83
    stands(b,p,x,y+.207,-28.83,24,true)
    b.box(x,y+3.366,-28.83,18.544,.154,3.238,0x3a535d)
    for(let i=-1;i<=1;i++)b.box(x+i*7.33,y+1.763,-29.786,.147,3.19,.152,iron)
  }
  // A through service, with the tunnel section untrimmed by the generic
  // bicycle-road probe, which normally stops at any railway reservation.
  for(let j=0;j<8;j++){
    const k=j%2?1:-1,i=j%6
    p.animate('bike'+i,()=>bicycle(i,true),corner,front+12.952,-bike+k*.869,y+.283,turn,k*(3.248+(j%3)*.193),5.24+13.781*j)
  }
  for(let j=0;j<11;j++){
    const x=-64+j*12.41
    if(Math.abs(x)<12)continue
    p.tree(x,y+.159,36.729,5.26+.837*Math.sin(j))
    p.lamp(x+1.405,y+.172,33.063)
    p.tree(x,y+.163,-53.429,6.42+.36*Math.cos(j),j%3?'park':'pink')
    p.lamp(x+2,y+.188,-48.286)
    p.person(x+.758,y+.211,-50.022,.172+j*1.87)
  }
  for(let j=0;j<7;j++)p.person(4.54+Math.sin(j*2.44),y+.228,rear+7.34+j*2.87,j%2?turn:-turn)
  wayfinding(b,p,-14.072,y+.218,-33.913,'Delft Campus','Spoor 1–4  ↑',true)
  wayfinding(b,p,13.581,y+.198,-52.927,'TU Delft   ↖','Bibliotheek   ·   Aula')
}

