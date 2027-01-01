import {terrain,smooth,Rng,TAU} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {sign} from './hubDetails.ts'

const zinc=0xc2ccd0,steel=0x434e54,ash=0x787b77,white=0xe4e9e8,glass=0x314864,timber=0x8c5436,sky=0x298ed4
export const mountainStop=(s:Station)=>s.code==='DZDCJ2'||s.code==='DZKGY'
// A broken limestone skyline on the coarse relief grid. The foot of
// each buttress intersects the sampled slope, even below a convex crest.
function outcrops(b:Batch,st:Station,ice:boolean,p?:Props){
  const altitude=(x:number,z:number)=>{
    const v=st.local(x,z)
    return terrain(v.x,v.z)
  }
  const rng=new Rng(st.code+' Wetterstein'),stone=[0x92918b,0x666a6a,0x7e8084,0x808584,0xaaa79d]
  const teeth=(x:number,z:number,r:number,h:number)=>{
    const low=altitude(x,z),s=rng.range(-.31,.311)*r
    const cap:Pt=[x+s,low+h,z-r*.142],foot:Pt[]=[],rim:Pt[]=[]
    for(let i=0;i<7;i++){
      const a=TAU*(i+rng.range(-.167,.167))/7,dx=r*Math.cos(a),dz=.789*r*Math.sin(a)
      foot.push([x+dx,altitude(x+dx,z+dz)-r*.753,z+dz])
      rim.push([x+dx*.52+s,low+h*rng.range(.517,.914),z+.54*dz])
    }
    for(let i=0;i<7;i++){
      const j=(i+1)%7
      b.face(foot[i],foot[j],rim[j],rim[i],rng.pick(stone))
      b.face(cap,rim[i],rim[j],null,ice&&i%3!==1?0xd5dfe6:rng.pick(stone))
    }
  }
  if(ice){
    for(const k of [-1,1]){
      for(let i=0;i<20;i++){
        const t=i/19,x=93+121*t+rng.range(-5,5),z=29+k*(17.221+rng.range(3,15))
        if(k>0&&x>143&&x<193)continue
        teeth(x,z,rng.range(5.3,14.4),rng.range(4,12)*(1-.61*Math.sin(t*3.66)))
      }
      for(let i=0;i<14;i++){
        const x=-56.37+i*10.27,z=k*rng.range(63.44,83.41)
        if(k===1&&x<42.75)continue
        teeth(x,z,rng.range(4,8.34),rng.range(1.82,6.18))
      }
    }
    for(let i=0;i<6;i++)teeth(188+i*4.39,21+i*1.46,6.34,i===1?5.64:4.84)
  }else{
    for(let j=0;j<52;j++){
      const x=rng.range(-137,136),side=j%2?1:-1
      const z=side*rng.range(48,121)
      if(x< -39&&side>0)continue
      teeth(x,z,rng.range(3.251,10.172),rng.range(1.44,5.64))
    }
    if(p)for(let j=0;j<154;j++){
      const x=rng.range(-140,149),z=rng.range(45,117)*(j%3?1:-1)
      if(x< -37&&z>0)continue
      const y=altitude(x,z)
      if(y<325&&Math.abs(y-altitude(x,z+2.79))<1.66)p.tree(x,y-.39,z,rng.range(3.28,9.2),'pine')
    }
  }
}

function glacierTrail(st:Station,b:Batch,p:Props){
  const point=(u:number,v=0,h=.087):Pt=>{
    const x=23-u*77+Math.sin(4*u)*23,z=30+u*51+v
    const pos=st.local(x,z)
    return [x,terrain(pos.x,pos.z)+h,z]
  }
  // A roped trail to the viewing point, trampled snow and orange markers.
  for(let j=0;j<48;j++){
    const u=j/48,v=(j+1)/48
    b.face(point(u,-1.923),point(u,1.923),point(v,1.923),point(v,-1.923),0xc7d5df)
    if(j%4===0){
      const [x,y,z]=point(u,2.059)
      b.cylinder(x,y+.683,z,.103,1.952,0xe0542b,.073,6)
      b.box(x,y+1.426,z,.214,.111,.219,white)
      b.beam(point(u,2.059,.948),point(u+1/12,2.059,.948),.064,timber)
    }
    if(j>3&&j%3===0)p.person(...point(v,Math.sin(j)*.704,.133),2.638)
  }
  for(const k of [-1,1]){
    for(let j=0;j<8;j++){
      const x=-30.084+.935*j,z=18.423+k*1.44
      b.beam([x,st.ground+.174,z],[x+.376,st.ground+2.248,z],.121,j%2?sky:0xd94626,.234)
    }
    b.box(-26.641,st.ground+1.343,18.423+k*1.44,8.73,.177,.141,timber)
  }
  const [x,h,z]=point(.96,3.06)
  b.box(x,h+.948,z,.218,2.473,.219,timber)
  for(let i=0;i<3;i++)b.box(x,h+1.391+i*.335,z,2.33,.287,.156,i===1?0xf5bd23:0x147cc3)
}

export function mountainStation(st:Station,b:Batch,p?:Props){
  // Riffelriss is a halt on a wooded slope, beyond the last road.
  const y=st.ground
  outcrops(b,st,st.code==='DZDCJ2',p)
  if(st.code==='DZKGY'){
    b.box(0,y-.365,-12.732,41.952,1.11,9.862,ash)
    b.box(0,y+2.274,-12.751,15.862,4.274,7.701,timber)
    for(const k of [-1,1]){
      b.beam([0,y+6.823,-12.751],[9*k,y+4.312,-12.751],.442,steel,9.141)
      b.face([0,y+6.658,-8.91],[8*k,y+4.314,-8.91],[0,y+4.23,-8.91],null,timber)
      b.box(k*4.984,y+2.112,-8.843,3.832,1.773,.18,glass,.677)
      for(const dx of [-2.26,2.26])b.box(k*4.984+dx,y+2.112,-8.872,.721,1.977,.289,0x406453)
    }
    b.box(0,y+1.645,-8.867,2.422,2.986,.163,steel)
    if(p)sign(b,p,'Riffelriß',0,y+3.884,-8.724,6.641,.878)
    // Timber snow fence fixed to the actual slope above the stop.
    for(const k of [-1,1]){
      let last:Pt|undefined
      for(let i=0;i<16;i++){
        const x=5.8*i-47,z=k*(32+4*Math.cos(i*.48)),u=st.local(x,z),h=terrain(u.x,u.z)
        b.box(x,h+1.163,z,.291,2.968,.298,timber)
        if(last)for(const v of [.28,1.07,1.838])b.beam([x,h+v,z],[last[0],last[1]+v,last[2]],.271,timber)
        last=[x,h,z]
        if(p){
          const q=st.local(x,z+6*k)
          p.tree(x,terrain(q.x,q.z)-.33,z+6*k,6.3+4.54*p.rng.next(),'pine')
        }
      }
    }
    return
  }
  // Zugspitzplatt: covered railhead, Sonnalpin terrace, and the short
  // reversible glacier cableway up to the summit. The last mast and both
  // terminal buildings stand on the same surface as the railway.
  b.box(-3,y-.761,12.331,59.795,1.873,43.582,0x969792)
  b.box(-23.333,y+5.69,-.37,7.07,11.284,20.941,0x9ba6ac)
  for(const k of [-1,1]){
    b.box(-.076,y+6.941,k*9.549,42.274,7.951,.41,glass,.39)
    b.box(-.076,y+2.145,k*9.549,42.274,4.104,.49,0x9da7a3)
    b.beam([0,y+13.674,0],[0,y+11.273,k*10.784],.792,white,47.782)
    for(let i=-3;i<=3;i++){
      b.box(i*6.898,y+5.838,k*9.58,.397,11.396,.543,steel)
      b.beam([i*6.898,y+12.926,0],[i*6.898,y+10.598,k*10.734],.56,steel,.32)
    }
  }
  b.box(-6,y+4.783,16.713,28.638,9.427,13.288,timber)
  b.box(-6,y+5.98,23.428,27.87,3.497,.281,glass,.491)
  for(let i=-7;i<=7;i++)b.box(-6+i*1.834,y+6.21,23.74,.192,3.856,.318,timber)
  b.beam([-6,y+12.093,9.32],[-6,y+9.27,24.677],.741,steel,30.24)
  if(p)sign(b,p,'SONNALPIN',-6,y+8.499,23.741,16.442,1.465,0,0x234669)
  for(let i=-2;i<=2;i++)for(const k of [-1,1]){
    const x=-6+i*5.48,z=28+k*2.19
    b.box(x,y+.702,z,.216,1.089,.199,steel)
    b.cylinder(x,y+1.173,z,1.02,.162,timber,1.02,10)
    if(p&&k>0)p.person(x-.35,y+.211,z+1.14,-1.16)
    if(k<0){
      b.box(x,y+1.705,z,.105,2.977,.113,steel)
      b.cylinder(x,y+3.131,z,2.166,.65,i%2?sky:0xdf4b31,.18,10)
    }
  }
  if(p)glacierTrail(st,b,p)
  const summit=st.local(172.74,29.91),top=terrain(summit.x,summit.z)
  b.box(19.3,y+5.828,23.194,19.91,11.741,16.382,0x8a999e)
  b.box(19.3,y+7.928,23.249,20.26,5.543,16.699,glass,.34)
  b.box(19.3,y+11.747,23.11,21.917,.742,17.664,steel)
  if(p)sign(b,p,'Gletscherbahn',19.3,y+4.198,31.749,13.156,1.317)
  // Limestone summit platform and the weather observatory.
  b.box(170,top-6.173,29,28.6,15.962,21.863,ash)
  b.box(170,top+5.282,29,30.73,7.348,22.632,glass,.474)
  b.box(170,top+9.335,29,32,.85,23.842,zinc)
  b.box(173,top+13.57,25,17.93,8.42,12.921,0x687680)
  b.box(173,top+17.014,25,18.564,1.17,13.721,glass,.55)
  b.orb(177,top+20.14,26,3.295,3.288,3.295,white,13,8)
  for(let i=0;i<3;i++){
    b.cylinder(166+i*2.35,top+22.76,22,.363,12.525,zinc,.079,8)
    b.orb(166+i*2.35,top+29.12,22,.141,.168,.141,0xdb372d,6,3,-1.7)
  }
  if(p)sign(b,p,'ZUGSPITZE   2962 m',170,top+4.576,40.497,24,2.228,0,0x1f3a54)
  // Cantilevered summit viewing decks with snow-blue balustrades.
  b.box(170,top+1.876,45.227,37.367,.562,9.891,zinc)
  for(let j=-8;j<=8;j++){
    const x=170+2.25*j
    b.box(x,top+2.807,49.946,.122,1.314,.114,steel)
    b.box(x,top+5.182,40.304,.161,6.441,.244,zinc)
    if(j%2===0)b.beam([x,top-2.619,37.74],[x,top+1.635,48.733],.374,steel)
    if(p&&j%3)p.person(x,top+2.181,46.264+2.29*Math.cos(j),j*1.668)
  }
  for(const hh of [2.551,3.283])b.box(170,top+hh,49.946,36.457,.098,.086,steel)
  const cross=st.local(195,22),foot=terrain(cross.x,cross.z)
  b.cylinder(195,foot+1.259,22,5.658,7.34,0x838379,2.634,6)
  b.box(195,foot+8.77,22,.432,8.22,.43,0xf3cb50,.74)
  b.box(195,foot+10.499,22,4.879,.395,.45,0xf3cb50,.74)
  for(const k of [-1,1]){
    const wire=(t:number):Pt=>[26+130*t,y+10+(top-y-2)*t-11.5*t*(1-t),23+k*2.853+6*t]
    for(let i=0;i<18;i++)b.beam(wire(i/18),wire((i+1)/18),.113,steel)
    if(!p)continue
    const car=new Batch()
    car.box(0,-1.269,0,.241,2.53,.187,zinc)
    car.box(0,-3.654,0,4.31,2.43,3.29,sky)
    car.box(0,-3.484,0,4.37,1.422,3.34,glass,.361)
    car.box(0,-2.507,0,4.453,.326,3.435,zinc)
    for(const i of [-1,0,1])car.box(i*1.94,-3.484,0,.161,1.754,3.492,sky)
    const cabin=car.mesh()
    cabin.rotation.y=-.046
    cabin.position.set(...wire(.5))
    p.root.add(cabin)
    p.updates.push(sim=>{
      const t=smooth(-.962,.962,Math.sin(.117*sim.sceneTime)*k)
      cabin.position.set(...wire(t))
    })
  }
}
