import { Batch,shade,labelTexture,placard,type Pt } from './kit.ts'
import { clock,flag } from './architecture.ts'
import { type Props,bicycle,person } from './props.ts'
import type { Station } from '../core/network.ts'
import { TAU,mix,smooth } from '../core/math.ts'

const steel=0x426274,aluminium=0xc4cdd0,charcoal=0x294557,teal=0x298b8c,white=0xf2f4e9
const cobalt=0x19437a,amber=0xfcc335,glassBlue=0x82c3d5,wood=0x9f6838,cream=0xf4e7cc
const brick=0xa75537,red=0xb93827

export function title(b:Batch,p:Props,text:string,x:number,y:number,z:number,w:number,h:number,lite=false){
  const tex=labelTexture(1024,118,g=>{
    g.font='bold 87px Arial'
    g.textAlign='center';g.textBaseline='middle'
    g.fillStyle=lite?'#182f40':'#f8f7ed'
    const chars=text.toUpperCase().split('')
    const tracking=Math.min(19.4,(975-g.measureText(text.toUpperCase()).width)/Math.max(1,chars.length-1))
    if(tracking>0){
      let k=(1024-g.measureText(text.toUpperCase()).width-tracking*(chars.length-1))*.5
      for(const c of chars){
        const width=g.measureText(c).width
        g.fillText(c,k+width*.5,64)
        k+=width+tracking
      }
    }else g.fillText(text.toUpperCase(),512,64,988)
  })
  b.box(x,y,z-.129,w+.4,h+.253,.228,lite?white:charcoal)
  placard(p.root,tex,x,y,z+.018,w,h)
}
function glassBlock(b:Batch,p:Props,x:number,y:number,z:number,width:number,h:number,depth:number,bays:number,floors:number,pale=false){
  const wall=width/bays,v=h/floors
  const hues=pale?[0x6893a4,0x6c8995,0x7894a2,0x558091]:[0x245169,0x2b4758,0x2a5b76,0x3b687c]
  const frame=pale?aluminium:charcoal,front=z+depth*.5
  b.box(x,y+h*.5,z,width,h,depth,hues[0])
  for(let j=0;j<bays;j++){
    const u=x-width/2+(j+.5)*wall
    for(let k=0;k<floors;k++){
      const cy=y+(k+.5)*v
      const lit=p.rng.chance(.63)?p.rng.range(.138,.63):.036
      b.panel(u,cy,front+.012,wall-.084,v-.125,p.rng.pick(hues),lit)
      if(k>0)b.box(u,cy-.357*v,front+.043,wall*.99,.074,.068,frame)
    }
    b.box(u-wall*.5,h*.5+y,front+.082,.142,h,.226,frame)
  }
  for(let j=0;j<=floors;j++)b.box(x,y+j*v,front+.082,width+.21,.189,.273,frame)
  for(const s of [-1,1]){
    const at=x+s*width*.5
    for(let j=0;j<6;j++)b.box(at,y+h*.496,z+depth*(j/5-.5),.281,h,.125,frame)
    for(let j=0;j<floors;j++)b.box(at,y+(j+.689)*v,z,.25,.483,depth+.066,frame)
  }
  for(let j=-1;j<=1;j++){
    const u=x+j*4.29
    b.box(u,y+1.836,front+.372,3.721,3.679,.641,steel)
    b.box(u,y+1.847,front+.716,3.424,3.329,.073,0x6495ac,.612)
    b.box(u,y+1.859,front+.782,.122,3.498,.131,aluminium)
    b.box(u,y+3.687,front+1.033,4.02,.218,2.326,amber)
  }
}
function lid(b:Batch,a:Pt,c:Pt,d:Pt,color:number){
  const down=(p:Pt):Pt=>[p[0],p[1]-.757,p[2]]
  b.face(a,c,d,null,color)
  b.face(down(d),down(c),down(a),null,wood)
  for(const [u,v] of [[a,c],[c,d],[d,a]])b.face(u,v,down(v),down(u),aluminium)
}
function between(a:Pt,c:Pt,t:number):Pt{return [mix(a[0],c[0],t),mix(a[1],c[1],t),mix(a[2],c[2],t)]}
function rotterdam(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  glassBlock(b,p,0,y,-29.999,71,11.861,15.588,24,3)
  const apex:Pt=[16.37,y+27.68,-11.719],left:Pt=[-46,y+10.915,-17.285],right:Pt=[46.35,y+6.974,-17.694]
  const back:Pt=[-3.158,y+13.3,-41.563],bl:Pt=[-46,y+9.003,-39.1],br:Pt=[46.458,y+7.5,-38.294]
  lid(b,left,bl,back,0xa0b3ba)
  lid(b,left,back,apex,0xd4dbd9)
  lid(b,apex,back,right,0x99afb8)
  lid(b,back,br,right,0x81969f)
  for(let j=1;j<29;j++){
    const a=between(left,apex,j/29),c=between(left,back,j/29)
    b.beam(a,c,.053,0x9eaaac,.081)
    const d=between(right,apex,j/29),e=between(right,back,j/29)
    b.beam(d,e,.052,0xb0bcbd,.081)
    if(j%2===0){
      b.beam([a[0],a[1]-.78,a[2]],[c[0],c[1]-.794,c[2]],.21,0xca914d,.25)
      b.beam([d[0],d[1]-.78,d[2]],[e[0],e[1]-.794,e[2]],.22,0xbc8042,.241)
    }
  }
  // Triangular glass wind screen directly under the point.
  const peak:Pt=[14.61,y+23.723,-20.734]
  for(const foot of [-37.446,37.944]){
    const edge:Pt=[foot,y+9.13,-22.18]
    b.beam(edge,peak,.437,white)
    const n=foot>0?9:18
    for(let j=0;j<n;j++){
      const a=between(edge,peak,j/n),c=between(edge,peak,(j+1)/n)
      const h=y+9.23
      b.face(a,c,[c[0],h,-22.103],[a[0],h,-22.103],j%3?0x386879:0x527986,p.rng.range(.073,.293))
      b.beam(c,[c[0],h,-22.103],.137,steel)
    }
    const outer=foot<0?left:right
    b.beam(outer,[foot,y,-22.211],.686,aluminium)
    b.beam([foot,y,-22.211],between(outer,apex,.182),.535,aluminium)
  }
  b.beam(left,apex,.613,white,.537)
  b.beam(right,apex,.671,white,.632)
  const bottom:Pt=[-2.217,y+14.099,-18.188]
  b.beam(bottom,[4.915,y+2,-21.113],.482,white)
  b.beam(bottom,[13.177,y+.06,-21.113],.469,white)
  clock(b,12.75,y+18.146,-18.779,3.058,p)
  title(b,p,'Rotterdam Centraal',-6.371,y+10.148,-17.907,36.88,3.061)
  for(let j=0;j<10;j++){
    const x=-48.74+10.154*j,z=-7.89,h=st.y+9.393
    glass.face([x,h,z-8.68],[x+5.224,h+1.67,z-8.68],[x+5.224,h+1.67,z+8.68],[x,h,z+8.68],glassBlue)
    b.face([x+5.224,h+1.67,z-8.68],[x+10.154,h,z-8.68],[x+10.154,h,z+8.68],[x+5.224,h+1.67,z+8.68],0x55748a)
    for(let i=0;i<7;i++)b.beam([x+5.224,h+1.721,z+i*2.72-8.251],[x+10.154,h+.052,z+i*2.72-8.251],.09,aluminium)
    for(const s of [-1,1]){
      b.beam([x,h,z+s*8.689],[x+5.224,h+1.67,z+s*8.689],.226,white)
      b.beam([x+5.224,h+1.67,z+s*8.689],[x+10.154,h,z+s*8.689],.223,white)
    }
    if(j%2===0)b.box(x,h-4.184,-16.308,.387,8.573,.391,white)
  }
  b.box(1.75,st.y+9.284,.724,101.48,.357,.372,aluminium)
}
function bicycleHall(b:Batch,p:Props,x:number,y:number,z:number){
  const l=32
  b.box(x,y+.143,z,l,.285,12.88,0xaaa598)
  for(let j=-3;j<=3;j++)for(const s of [-1,1]){
    b.box(x+j*5.05,y+3.616,z+s*5.994,.231,7.22,.251,steel)
    b.beam([x+j*5.05,y+5.301,z+s*5.994],[x+j*5.05+2.076,y+7.161,z+s*5.994],.152,aluminium)
  }
  for(let level=0;level<2;level++){
    const h=y+.335+level*3.352
    for(const side of [-1,1]){
      for(let j=0;j<27;j++){
        const u=x-14.111+j*1.05
        const id=p.rng.int(0,5)
        const pos=z+side*3.926
        if(p.rng.chance(.846))p.place('park'+id,()=>bicycle(id,false),u,h+.086,pos,Math.PI*.395)
        b.box(u,h+.427,pos,.097,.821,.075,aluminium)
      }
    }
    b.box(x,h+3.224,z,l+.563,.371,12.604,white)
    for(const s of [-1,1]){
      b.box(x,h+2.739,z+s*5.927,l-.184,.139,.319,0xffe594,-.871)
      b.box(x,h+1.107,z+s*6.257,l,.114,.224,steel)
      b.box(x,h+3.176,z+s*6.336,l,.435,.282,level?teal:cobalt)
    }
  }
  b.box(x,y+7.129,z,l+.832,.188,13.217,0x779b5e)
  for(let i=0;i<15;i++)p.shrub(x-14.6+i*2.096,y+7.354,z-5.04,1.14)
  const panel=labelTexture(738,119,g=>{
    g.fillStyle='#094983';g.fillRect(0,0,738,119);g.fillStyle='#fff'
    g.font='bold 73px Arial';g.fillText('P',19,84)
    g.font='bold 60px Arial';g.fillText('Fietsenstalling',209,77)
    g.strokeStyle='#fdfaf2';g.lineWidth=6;g.beginPath()
    g.arc(100,68,22,0,TAU);g.moveTo(185,68);g.arc(163,68,22,0,TAU)
    g.moveTo(98,68);g.lineTo(128,44);g.lineTo(165,66);g.stroke()
  })
  placard(p.root,panel,x,y+5.244,z+6.445,11.644,1.882)
}

function utrecht(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  glassBlock(b,p,0,y,-29.873,62.844,12.994,16.115,22,3,true)
  bicycleHall(b,p,-51.937,y,-28.475)
  const h=st.y+8.25
  b.box(-25.779,h,-3.887,18.574,.697,47.616,0x5d747f)
  b.slab(-25.779,h+.349,-3.874,17.988,47.338,0xb19a7d)
  for(const s of [-1,1]){
    const x=-25.779+s*9.16
    b.box(x,h+.663,-3.917,.503,.218,47.563,amber)
    b.box(x,h+4.196,-3.917,.303,.15,47.563,aluminium)
    glass.box(x,h+2.19,-3.917,.126,3.614,47.563,glassBlue)
    for(let j=-6;j<=4;j++){
      const z=j*4.27
      b.box(x,h+2.483,z,.19,4.877,.19,aluminium)
      b.box(x,h+.563,z,.487,.177,3.937,0xfff8d6,-.75)
    }
  }
  for(let j=0;j<37;j++){
    const id=p.rng.int(0,7),x=p.rng.range(18.037,32.647)
    p.animate('person'+id,()=>person(id),-18.714,18.198,x,h+.359,Math.PI/2,j%2?.974:-1.032,p.rng.range(0,36),.027,true)
  }
  const wave=(j:number,k:number):Pt=>{
    const d=k/21,u=-39.361+d*59
    const t=j/12,x=-37.393+t*23.619
    return [x,st.y+15.794+2.145*Math.cos((d-.049)*TAU*1.53)+.814*Math.sin(t*Math.PI),u]
  }
  for(let j=0;j<12;j++)for(let k=0;k<21;k++){
    const a=wave(j,k),c=wave(j+1,k),d=wave(j+1,k+1),e=wave(j,k+1)
    const target=j%4===2||k%7===4?glass:b
    target.face(a,c,d,e,target===glass?glassBlue:(j%3===0?0xc5d3d3:0xe0e4e1))
    b.beam(a,e,j===0?.521:.103,white)
    if(k===20)b.beam(e,d,.677,white)
    if(j===11)b.beam(c,d,.69,white)
    if(k%4===1){
      b.beam(a,c,.206,aluminium)
      if(j===0||j===11){
        const x=j===0?-34.866:-16.67
        b.beam([x,h+3.367,c[2]],c,.261,0x708589)
        b.beam([x,h+3.367,c[2]],a,.173,steel)
      }
    }
  }
  for(let j=0;j<38;j++){
    const x=-19+j*1.582
    const edge=(u:number):Pt=>[u,15.97+2.678*Math.sin(.129*u+.94),-19.256]
    const a=edge(x),c=edge(x+1.582),d:Pt=[c[0],c[1]+.186,-40],e:Pt=[x,a[1]+.186,-40]
    b.face(a,c,d,e,shade(0xbfcdd1,.934+j%3*.069))
    b.beam(a,c,.621,white)
    b.beam(c,d,.145,white)
    b.beam([a[0],13.05,-21.88],a,.113,steel)
  }
  title(b,p,'Utrecht Centraal',4,11.041,-20.36,25.98,2.917)
  clock(b,24.26,10.801,-20.512,2.146,p)
  // A patch of circular skylights over the cycle park.
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
    const x=-52+j*6.63,z=-28.57+k*5.431
    b.cylinder(x,9.066,z,3.15,.648,white,3.155,10)
    b.orb(x,9.384,z,2.49,.796,2.17,0x7fadb9,8,4,.145)
    if(k!==0)b.cylinder(x,8.021,z,.142,1.944,aluminium,.133,7)
  }
}
function hague(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  glassBlock(b,p,-7.93,y,-29.011,61.72,14.34,16.8,18,4,true)
  const top=y+22.074
  const n=8,m=6,px=-57.621,pz=-40.826,w=10.391,d=10.262
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=px+i*w,z=pz+j*d
    const mid:Pt=[x+w*.5,top+.401,z+d*.5]
    const a:Pt=[x,top,z],c:Pt=[x+w,top,z],e:Pt=[x,top,z+d],f:Pt=[x+w,top,z+d]
    b.beam(a,c,.179,aluminium)
    b.beam(a,e,.172,aluminium)
    for(const [pt,pt2] of [[a,c],[c,f],[f,e],[e,a]]){
      const v=between(pt,pt2,.5)
      const q=between(pt2,pt2===a?c:pt2===c?f:pt2===f?e:a,.5)
      glass.face(pt,pt2,mid,null,0x8dc0cb)
      b.beam(v,q,.332,white)
      b.beam([mid[0],top-1.426,mid[2]],v,.132,aluminium)
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x=-49+i*33.366,z=j===0?-36.32:j===1?-15.867:16.528
    const base=j===0?y:st.y+1
    b.box(x,base+(top-base)*.5,z,.554,top-base,.551,aluminium)
    for(const s of [-1,1])for(const k of [-1,1])b.beam([x,top-6.265,z],[x+s*4.82,top-.328,z+k*4.824],.443,white)
  }
  for(let j=0;j<=n;j++){
    const x=px+j*w
    b.box(x,top-.152,pz+m*d,.303,.631,d*.303,white)
    if(j<n)b.box(x+w/2,top-.351,pz+m*d,w,.86,.763,white)
  }
  b.box(-16.08,top-.061,-39.81,n*w,.632,.648,white)
  b.box(px,top-.103,-10.02,.733,.664,m*d,white)
  b.box(px+n*w,top-.166,-10.02,.79,.694,m*d,white)
  for(let i=0;i<11;i++){
    const z=-37.22+i*5.17
    b.box(-54.497,10.268,z,.327,20.511,.266,aluminium)
    glass.box(-54.497,10.538,z,.167,21.469,5.109,0x8bbbcc)
    if(i%2===0)b.box(-54.132,11.245,z,.15,.176,4.94,0xffe498,-.83)
  }
  title(b,p,'Den Haag Centraal',-15.161,top-1.649,21.372,29.691,2.736)
  clock(b,18.549,top-2.25,21.069,2.004,p)
  // Suspended tramway and concourse across the terminus.
  b.box(-42.978,st.y+7.677,-1.98,9.856,.762,45.83,0x818c8f)
  for(const s of [-1,1]){
    b.box(-42.978+s*4.611,st.y+8.67,-1.984,.207,1.161,45.829,white)
    b.box(-42.978+s*4.673,st.y+9.295,-1.984,.209,.203,45.826,red)
  }
  const tram=new Batch()
  for(let j=-1;j<=1;j++){
    const x=j*7.739
    tram.box(x,1.792,0,7.39,3.097,2.748,white)
    tram.box(x,2.228,0,7.454,1.518,2.831,0x213f4f,.263)
    tram.box(x,.921,0,7.456,.772,2.838,red)
    tram.box(x,.338,0,6.636,.594,2.491,steel)
    tram.box(x,3.462,0,6.586,.371,2.473,0xbfcac4)
    for(let i=-2;i<=2;i++)tram.box(x+i*1.48,2.24,0,.157,1.598,2.88,i===0?white:charcoal)
  }
  for(const side of [-1,1]){
    const edge=side===1?20.95:-24.84
    const span=side===1?54:70,mid=edge+span*side*.5
    b.box(-42.98,st.y+7.676,mid,6.715,.759,span,0x919793)
    const z=mid+side*(span*.5-7.12)
    b.box(-42.98,y+5.457,z,12.157,10.933,19.735,0xa88a72)
    b.box(-42.98,y+11.179,z,13.227,.473,19.935,white)
    b.box(-42.98,y+14.53,z+side*8.572,12.22,6.818,2.314,charcoal)
    b.box(-42.98,y+18.21,z,13.184,.821,20.734,aluminium)
    b.box(-42.98,y+17.431,z-side*9.995,12.247,.926,.623,red)
    for(const k of [-1,1]){
      b.box(-42.98+k*5.264,y+14.71,z,1.672,6.935,19.838,0x435666)
      for(let j=-4;j<=4;j++)b.box(-42.98+k*5.783,y+14.7,z+j*2.225,.814,6.221,.234,aluminium)
      for(let j=0;j<3;j++)b.box(-42.98+k*6.14,y+2.039+j*3.37,z,.147,2.196,19.317,0x38505e,.359)
    }
    for(const s of [-1,1]){
      b.box(-42.98+s*3.273,st.y+8.72,mid,.219,1.48,span,white)
      b.box(-42.98+s*3.273,st.y+9.504,mid,.224,.157,span,red)
    }
  }
  for(const s of [-1,1])b.box(-42.968+s*.716,st.y+8.099,-9.938,.126,.097,169.78,steel)
  p.animate('htm',()=>tram,-83.12,63.27,42.968,st.y+8.136,Math.PI/2,6.07,120.74,0,false,{at:-5.81,wait:6.2})
}
function eindhoven(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  const ochre=0xcc955d,stone=0xe1c995,trim=0xede2be
  b.box(1,y+7.58,-28.066,65.363,15.161,16.1,ochre)
  b.box(-12.529,y+8.089,-19.781,33.6,13.529,.721,trim)
  b.box(-12.531,y+8.089,-19.29,32.152,12.694,.371,0x426276)
  // Close-spaced mullions evoke a post-war radio grille.
  for(let j=0;j<20;j++){
    const x=-27.623+j*1.597
    b.box(x,y+8.139,-18.869,.156,12.943,.588,stone)
    for(let k=0;k<5;k++){
      b.panel(x+.787,y+3.234+k*2.487,-19.085,1.456,2.397,p.rng.pick([0x577988,0x507080,0x3c5d72]),p.rng.range(.104,.539))
    }
  }
  for(let j=0;j<5;j++)b.box(-12.529,y+2.04+j*2.493,-18.747,32.636,.115,.275,steel)
  for(let j=0;j<17;j++){
    const x=6.066+j*1.51
    b.box(x,y+10.731,-19.934,.109,8.267,.153,stone)
  }
  b.box(1,y+15.279,-27.76,67.283,.527,17.039,trim)
  for(let j=0;j<6;j++){
    const x=7.453+j*3.88
    b.box(x,y+2.42,-19.88,3.483,4.841,.756,steel)
    b.box(x,y+2.637,-19.454,3.048,4.126,.219,0x527586,.45)
    b.box(x,y+2.649,-19.274,.122,4.239,.131,white)
  }
  b.box(2.33,y+5.1,-19.671,59.935,.318,4.563,trim)
  b.box(2.33,y+4.924,-17.563,59.98,.145,.153,amber,-.596)
  b.ring(18.762,y+10.452,-19.766,4.405,4.431,0x6f613d,29)
  b.ring(18.762,y+10.452,-19.637,4.16,.461,trim,32)
  clock(b,18.762,y+10.452,-19.512,3.576,p)
  for(const s of [-1,1])b.ring(18.292+s*7.787,y+10.521,-19.71,1.711,1.61,stone,21)
  title(b,p,'Eindhoven Centraal',-11.868,y+16.974,-19.862,32.451,2.945,true)
  // Slender clock tower, a separate 'aerial' alongside the hall.
  b.at(-38.183,y,-26.381,0,()=>{
    b.box(0,14.624,0,5.104,29.267,5.1,ochre)
    for(const s of [-1,1])for(const k of [-1,1])b.box(s*2.428,14.92,k*2.416,.417,29.86,.424,trim)
    for(let i=0;i<12;i++)b.box(0,2.877+i*1.964,0,2.336,.887,5.136,0x4c6b74,.391)
    b.box(0,30.982,0,5.9,5.811,5.908,trim)
    clock(b,0,30.928,3.055,2.322,p)
    b.box(0,34.042,0,6.251,.424,6.256,stone)
    b.cylinder(0,37.38,0,.17,6.537,steel,.066,8)
    b.orb(0,40.755,0,.19,.311,.194,0xff321d,7,4,-1.847)
  })
  flag(b,30.183,y+15.71,-21.627)
}

function arnhem(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  const sheet=0xc8d0cc
  glassBlock(b,p,0,y,-30.411,67.391,8.7,16.162,21,3,true)
  // A gently warped shell: the lower concourse folds back up to a skylight.
  const point=(i:number,k:number):Pt=>{
    const t=i/36,q=k/10
    const rise=Math.sin(t*Math.PI)
    const sweep=Math.cos(2*Math.PI*t-.7)
    const x=-44.2+87.66*t-3.3*Math.sin(q*Math.PI)
    const z=-40.91+22.673*q+rise*(1.12+3.76*q)-2.45*sweep
    const v=y+7.721+rise*(11.26-1.3*q)+3.261*sweep*(1.35-q)-3.251*Math.sin(q*Math.PI)*Math.cos(t*5.14)+1.922*q
    return [x,v,z]
  }
  for(let i=0;i<36;i++)for(let j=0;j<10;j++){
    const a=point(i,j),c=point(i+1,j),d=point(i+1,j+1),e=point(i,j+1)
    const open=(i-19)**2/73+(j-4.3)**2/7.176<1
    const layer=open?glass:b
    layer.face(a,e,d,null,open?glassBlue:sheet)
    layer.face(a,d,c,null,open?glassBlue:sheet)
    if(i%2===0||open)b.beam(a,e,.086,aluminium)
    if(open)b.beam(e,d,.107,white)
    if(j===9){
      b.beam(e,d,.662,white)
      const u:Pt=[e[0],y+8.549,-22.283],v:Pt=[d[0],y+8.549,-22.283]
      glass.face(e,d,v,u,glassBlue)
      if(i%2===1)b.beam(u,e,.147,steel)
    }else if(j===0)b.beam(a,c,.53,white)
  }
  // Twisting funnel in white steel.
  const corkscrew=(i:number,k:number):Pt=>{
    const t=k/16,a=i*TAU/20+t*1.46
    const x=2.447-14.316*t
    const radius=1.48+8.1*t**4+1.621*(1-t)**5
    const u=Math.cos(a)*radius,v=Math.sin(a)*radius*.57
    return [x+u*Math.cos(t)-v*Math.sin(t)*.734,y+18.17*t,-19.032+u*Math.sin(t)*.38+v*Math.cos(t)-t*2.681]
  }
  for(let i=0;i<20;i++)for(let j=0;j<16;j++){
    const a=corkscrew(i,j),c=corkscrew(i+1,j),d=corkscrew(i+1,j+1),e=corkscrew(i,j+1)
    b.face(a,c,d,e,0xf0ede9)
    if(i%4===0)b.beam(a,e,.086,0xd6d0cb)
  }
  const h=st.y+8.559
  for(const z of [-6.48,6.48])for(let i=0;i<24;i++){
    const at=(j:number,v:number):Pt=>[-50.8+4.29*j,h+1.44*Math.sin(.41*j)+v*v*.031,z+v]
    const q=at(i,-3.517),l=at(i+1,-3.517),r=at(i+1,3.517),u=at(i,3.517)
    glass.face(q,l,r,u,glassBlue)
    b.beam(q,l,.277,white)
    b.beam(u,r,.245,white)
    b.beam(at(i,0),at(i+1,0),.483,steel,1.084)
    if(i%4===0){
      const a:Pt=[q[0],st.y+1.022,z],c=at(i,0)
      b.beam(a,c,.254,aluminium)
      b.beam([q[0],h-2.944,z],at(i+1,0),.186,aluminium)
    }
  }
  title(b,p,'Arnhem Centraal',17.244,y+7.243,-21.516,25,2.76)
  clock(b,33.78,y+7.014,-21.516,1.72,p)
}
function leiden(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground
  glassBlock(b,p,0,y,-29.87,67.81,8.468,16.902,22,2)
  for(let j=0;j<=16;j++){
    const x=-45+j*5.637
    const roof=(x:number,k:number):Pt=>{
      const u=k/16
      return [x,y+8.241+7.833*Math.sin(Math.PI*u),-40.36+24.093*u]
    }
    for(let i=0;i<16;i++){
      const a=roof(x,i),c=roof(x,i+1)
      b.beam(a,c,.347,white)
      if(j===16)continue
      const u=roof(x+5.637,i),v=roof(x+5.637,i+1)
      glass.face(a,c,v,u,glassBlue)
      if(i%2===0)b.beam(a,u,.151,white)
      if(i%3===0)b.beam(u,c,.123,white)
    }
    const f=roof(x,16)
    if(j!==16){
      b.beam(f,[x+5.637,f[1],f[2]],.357,white)
      b.beam(f,[x+2.818,y+13.623,f[2]+.445],.357,white)
      b.beam([x+2.818,y+13.623,f[2]+.445],[x+5.637,f[1],f[2]],.357,white)
      b.beam([x,y+13.623,f[2]+.445],[x+5.637,y+13.623,f[2]+.445],.367,white)
    }
    if(j%2===0){
      b.beam([x,y+.08,-20.276],f,.48,white)
      b.beam([x,y+.08,-20.276],roof(x,12),.326,white)
    }
  }
  title(b,p,'Leiden Centraal',-2.64,y+12.864,-15.284,28.74,2.998,true)
  clock(b,19.597,y+11.934,-15.396,2.3,p)
  for(let i=0;i<11;i++){
    const x=-47.83+i*9.27
    b.box(x,st.y+7.463,-7,.431,.528,20.568,white)
    for(const s of [-1,1]){
      b.beam([x,st.y+4.855,-7],[x,st.y+7.7,-7+8.041*s],.206,white)
      if(i<10)b.beam([x,st.y+7.503,-7+10.127*s],[x+9.271,st.y+7.503,-7+10.127*s],.243,white)
    }
    b.box(x,st.y+4.094,-7.354,.244,6.558,.235,steel)
  }
  glass.box(-1.397,st.y+7.73,-7,92.722,.23,20.314,glassBlue)
}
function amersfoort(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground,sky=0x416b8a
  for(const s of [-1,1]){
    const x=26.9*s
    glassBlock(b,p,x,y,-30.381,26.824,12.866,16.624,8,4,true)
    b.box(x,y+13.047,-30.431,27.473,.489,17.731,brick)
    for(let i=0;i<5;i++)b.box(x-13.19+i*6.587,y+6.578,-21.773,.59,13.283,.853,brick)
    b.box(x,y+4.681,-21.473,26.223,.668,.584,brick)
    b.box(x,y+10.671,-21.473,26.223,1.003,.589,brick)
  }
  glassBlock(b,p,0,y,-30.412,27.1,14.985,17.663,8,4)
  const curve=(u:number,v:number):Pt=>[Math.sin(u)*13.858,y+14.986+Math.cos(u)*5.236,v]
  for(let i=0;i<18;i++){
    const a=(i/18-.5)*Math.PI,t=a+Math.PI/18
    glass.face(curve(a,-17.9),curve(a,-39.1),curve(t,-39.1),curve(t,-17.9),0x86c6d4)
    b.beam(curve(a,-17.9),curve(a,-39.1),.177,aluminium)
    for(let j=0;j<=5;j++)b.beam(curve(a,-17.861-j*4.186),curve(t,-17.861-j*4.186),.237,white)
    b.face(curve(a,-18.517),curve(t,-18.517),[0,y+14.881,-18.517],null,i%2?sky:0x274863,.143)
  }
  title(b,p,'Amersfoort Centraal',-.234,y+13.854,-17.417,32.2,2.997)
  clock(b,24.71,y+8.688,-20.919,2.738,p)
  const h=st.y+8.546
  b.box(-29.594,h,-.112,8.322,.277,43.733,charcoal)
  b.box(-29.593,h+4.221,-.11,8.972,.477,44.09,0x447aa1)
  for(const s of [-1,1]){
    const x=-29.593+s*4.058
    glass.box(x,h+2.149,0,.242,4.163,43.558,glassBlue)
    for(let j=0;j<12;j++){
      const z=-21.618+j*3.577
      b.box(x,h+2.186,z,.175,4.197,.218,white)
      b.beam([x,h+.114,z],[x,h+4.118,z+3.577],.181,amber)
    }
    b.box(x,h+.381,0,.31,.473,43.566,0x4276a1)
  }
  for(let j=0;j<16;j++){
    const id=p.rng.int(0,7)
    p.animate('person'+id,()=>person(id),-20.834,20.813,p.rng.range(27,32.75),h+.181,Math.PI/2,j%2?.972:-1.063,p.rng.range(0,42),.02,true)
  }
}
export const hubs:Record<string,(st:Station,b:Batch,glass:Batch,p:Props)=>void>={
  RTD:rotterdam,UT:utrecht,GVC:hague,AH:arnhem,LEDN:leiden,AMF:amersfoort,EHV:eindhoven
}

