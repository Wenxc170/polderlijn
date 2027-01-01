import type {Station} from '../core/network.ts'
import {mix,Rng} from '../core/math.ts'
import type {Batch} from './kit.ts'
import {bicycle,type Props} from './props.ts'
import {squarePlan,type Square} from './germanBlocks.ts'
import {bus,shopfront} from './germanRoads.ts'
import {wohnhaus} from './germanHomes.ts'
import {sophienhof} from './sophienhof.ts'
import {curtain} from './germanHalls.ts'

const pi=Math.PI,stone=0xbab2a2,warm=0xd7cbb4,iron=0x48595c,green=0x81935b
const paint=0xf4efdd,tar=0x54585b
export function prepareSquare(st:Station,p:Props){
  const plan=squarePlan(st,p)
  if(!plan?.a)return plan
  const {a,c,x,front,rear}=plan,side=Math.sign(x),range=p.roadRange!,join=p.connects!
  const outer=(z:number)=>(z===front?c:a)+side*3.17
  p.roadRange=(start,end,z,angle,r)=>{
    const q=range(start,end,z,angle,r)
    if(!angle&&(z===front||z===rear)){
      if(side>0)q[1]=Math.min(q[1],outer(z))
      else q[0]=Math.max(q[0],outer(z))
    }
    return q
  }
  p.connects=(u,z,angle)=>!angle&&(z===front||z===rear)&&Math.abs(u-outer(z))<.02?'quay':join(u,z,angle)
  return plan
}

function road(b:Batch,p:Props,q:Square,y:number,light:boolean,outer=false){
  const {rear,front,mid}=q,a=outer?q.a:q.x,c=outer?q.c:q.x
  const span=Math.hypot(front-rear,c-a),angle=Math.atan2(front-rear,c-a)
  const w=outer?3.19:3.837
  b.at(a,y,rear,angle,()=>{
    b.box(span/2,-.143,0,span-7,.479,2*w+5.582,stone,0,false)
    b.slab(span/2,.166,0,span,2*w,tar)
    for(let d=8.32;d<span-6;d+=7.621){
      if(!outer&&Math.abs(d-(mid-rear))>4)b.slab(d,.179,0,3.098,.144,paint)
    }
    for(const k of [-1,1]){
      b.slab(span/2,.181,k*(w-.204),span-11.9,.128,paint)
      b.box(span/2,.175,k*(w+.038),span-12.29,.13,.156,0xd6d3c2)
      if(!outer)b.slab(span/2,.14,k*(w+.986),span-12,1.691,0x9a6859)
    }
    // A flush table at each intersection covers the existing cycleway
    // kerb. Keep turning vehicles and all four sight lines unobstructed.
    for(const d of [0,span]){
      const s=d===0?1:-1
      b.slab(d+s*1.652,.262,0,9.628,2*w+.056,tar)
      b.slab(d+s*6.119,.267,0,.38,2*w-.571,paint)
    }
    if(!outer){
      const d=mid-rear
      for(let j=-4;j<=4;j++)b.slab(d,.194,j*.858,3.481,.489,paint)
      if(!light)for(const sign of [-1,1]){
        b.box(d+2.769*sign,1.635,sign*4.16,.129,3.093,.157,iron)
        b.box(d+2.769*sign,3.126,sign*4.16,.34,.967,.42,iron)
        b.box(d+2.563*sign,3.331,sign*4.16,.098,.207,.207,0x9f4932,.564)
      }
    }
  })
  if(light||outer)return
  p.traffic(rear+7.66,front-7.66,-q.x,y+.174,pi/2,Math.ceil(span/45),false,true)
  p.cycle(rear+7.92,front-7.92,-q.x-4.79,y+.15,pi/2,3)
}

function tree(b:Batch,p:Props,x:number,y:number,z:number,h:number,light:boolean){
  if(!light){p.tree(x,y,z,h);return}
  b.box(x,y+h*.265,z,.324,h*.524,.324,0x766855)
  b.orb(x,y+h*.663,z,h*.326,h*.345,h*.326,0x648449,5,3)
}

// A pair of short terraces, interrupted by a small garden on the line of
// the main entrance. Keep the diagonal corner free of projecting bays.
function reisingerPark(b:Batch,p:Props,q:Square,y:number,light:boolean){
  // The two lawns are framed by the station boulevard and the cross
  // street. Keep the narrower corner clear if the outer curb is clipped.
  const east=q.x-6.56,west=Math.max(q.a,q.c)+5.973,width=east-west
  const from=q.rear+6.245,to=q.front-6.245,x=(east+west)/2
  if(width<14)return
  b.box(x,y-.12,(from+to)/2,width,.504,to-from,0xc6b89b,0,false)
  b.slab(x,y+.146,q.mid,width,4.719,warm)
  for(const k of [-1,1]){
    const end=k<0?from:to
    const length=Math.abs(end-q.mid)-6.68,z=q.mid+k*(4.08+length*.5)
    for(const s of [-1,1]){
      b.slab(x+s*width*.244,y+.167,z,width*.369,length,0x8cab62)
      for(let i=5;i<length-.4;i+=8.24){
        const u=x+s*width*.406,v=q.mid+k*(i+4.19)
        tree(b,p,u,y+.172,v,6.513+Math.cos(i),light)
        if(!light&&i%3<1.46)p.lamp(u+s*1.879,y+.141,v)
      }
      b.box(x+s*width*.399,y+.463,z,.718,.637,length,0x507444)
    }
    const v=q.mid+k*15.572,d=15.353
    b.box(x,y+.218,v,8.872,.443,d,0xe1d8bd,0,false)
    b.slab(x,y+.45,v,8.117,d-.84,0x609eaa,.094)
    for(const i of [-1,0,1]){
      const a=v+4.619*i,h=i?1.726:3.492
      b.cylinder(x,y+.479+h*.5,a,.274,h,0xc5e6e1,.085,7,.27)
      if(light)continue
      b.orb(x,y+.53+h,a,.192,.284,.182,0xd3f0ed,6,4,.38)
      for(let m=0;m<8;m++){
        const c=Math.cos(m*pi/4),s=Math.sin(m*pi/4)
        b.beam([x,y+.486+h*.944,a],[x+c*h*.286,y+h*.864,a+s*h*.286],.056,0xcce3db,.065,.241)
        b.beam([x+c*h*.286,y+h*.864,a+s*h*.286],[x+c*h*.447,y+.541,a+s*h*.447],.063,0xbcdad7,.063,.213)
      }
    }
    if(light)continue
    for(let j=0;j<6;j++)p.person(x-.931*Math.cos(j),y+.156,q.mid+k*(length-2.531*j),j)
    for(const s of [-1,1]){
      b.box(x+s*7.29,y+.528,q.mid+k*3.857,4.287,.159,.722,0x804e36)
      for(const r of [-1,1])b.box(x+s*7.29+r*1.62,y+.336,q.mid+k*3.857,.285,.4,.482,iron)
    }
  }
}

function opposite(st:Station,b:Batch,p:Props,q:Square,light:boolean){
  const {x,a,c,rear,front,mid}=q,y=st.ground,side=Math.sign(x),angle=side*pi/2
  const edge=(z:number)=>mix(a,c,(z-rear)/(front-rear))
  const end=edge(mid)-side*5.91,start=x+side*6.605
  const r=new Rng(st.code+'/head')
  const bed=(lo:number,hi:number,v:number,depth:number,top:number,col:number)=>{
    if(side*(hi-lo)<.28)return
    b.box((lo+hi)*.5,y+(top-.34)*.5,v,Math.abs(hi-lo),top+.34,depth,col,0,false)
  }
  const terrace=x+side*15.32
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const z=mid+s*(16.792+j*14.089)
    if(z<rear+14.22||z>front-14.22)break
    const far=edge(z+7.06*Math.sign((a-c)*side))-side*5.955
    bed(start,far,z,14.075,.107,stone)
    if((far-terrace)*side>6.637&&p.plot!(terrace,z,9.33)){
      const key=r.int(4,7),height=r.range(.788,1.191)
      if(light)b.at(terrace,y-.123,z,angle,()=>wohnhaus(key,true,b))
      else{
        p.place('de:'+key,()=>wohnhaus(key),terrace,y-.123,z,angle,.999,height,1)
        if(!j)shopfront(b,p,s>0?1:5,terrace,y,z,1,angle)
      }
      bed(terrace+side*6.78,far,z,13.031,.132,green)
      if(side*(far-terrace)>12.71)tree(b,p,far-3.387*side,y+.136,z-2.77,5.54,light)
    }else{
      bed(start+1.071*side,far-side,z,11.08,.151,green)
      if((far-start)*side>5)tree(b,p,(start+far)/2,y+.155,z,5.89,light)
    }
  }
  bed(start,end,mid,19.537,.112,stone)
  for(const k of [-1,1]){
    const z=mid+k*5.966
    bed(start+side*1.246,end-side*1.27,z,6.307,.22,green)
    for(let i=4.887;i<(end-start)*side-2;i+=7.843)
      tree(b,p,start+i*side,y+.235,z,i>9?5.94:7.36,light)
    if(!light)p.lamp(start+side*1.15,y+.117,mid+k*2.24)
  }
  b.slab((start+end)/2,y+.135,mid,Math.abs(end-start),3.618,warm)
}

function waiting(st:Station,b:Batch,p:Props,x:number,v:number,light:boolean){
  const y=st.ground
  b.box(x,y+.038,v,21.492,.22,5.326,stone,0,false)
  b.box(x,y+3.252,v,20.288,.229,4.471,iron)
  b.box(x,y+3.392,v,19.904,.138,3.986,0xaac3c6)
  for(const j of [-1,0,1])b.box(x+j*8.613,y+1.692,v+.416,.22,3.072,.251,iron)
  if(light)return
  for(const k of [-1,1]){
    const u=x+k*4.271
    b.box(u,y+3.111,v-1.203,7.912,.106,.224,0xffedb7,-.743)
    b.box(u,y+.697,v+.172,5.952,.142,.691,0x935f3e)
    for(const d of [-1,1])b.box(u+d*2.26,y+.407,v+.172,.148,.47,.366,iron)
    p.person(u-.74,y+.162,v-.94,pi)
    p.person(u+1.13,y+.162,v-1.24,pi-.544)
  }
}

function bikes(b:Batch,p:Props,x:number,y:number,z:number,light:boolean){
  b.box(x,y+.051,z,14.201,.248,5.225,stone,0,false)
  b.box(x,y+2.762,z,13.979,.195,4.64,0x87a0a7)
  for(const k of [-1,1]){
    b.box(x+6.328*k,y+1.467,z,.166,2.581,.367,iron)
    b.box(x,y+2.785,z+2.303*k,14.017,.266,.169,iron)
  }
  if(!light)for(let i=-6;i<=6;i++){
    const u=x+i*.937,j=(i+7)%6
    b.box(u,y+.607,z+.679,.122,.844,.111,iron)
    if(i%5!==0)p.place('park'+j,()=>bicycle(j,false),u,y+.233,z,pi*.434)
  }
}

function interchange(st:Station,b:Batch,p:Props,q:Square,light:boolean){
  const {rear}=q,y=st.ground,kiel=st.code==='DAK',dts=st.code==='DTS'
  const x=kiel?-3.52:dts?14.88:-3.59,z=rear+8.534
  const pad=kiel?19.79:19.991
  b.box(x,y+.032,rear+6.08+pad/2,107.91,.166,pad,stone,0,false)
  b.slab(x,y+.139,z,31.243,3.441,tar)
  for(const k of [-1,1]){
    const u=x+15.59*k
    b.face([u,y+.137,z+1.721],[u+k*6.63,y+.137,rear+3.257],[u,y+.137,rear+3.257],null,tar)
    b.slab(u+k*3.378,y+.251,rear+4.293,6.448,1.899,0x995f53)
  }
  for(let i=-12;i<=12;i++)b.slab(x+i*1.246,y+.148,z-1.51,.687,.094,paint)
  waiting(st,b,p,x,z+4.725,light)
  const cycleX=kiel?-36:dts?41:33
  bikes(b,p,cycleX,y,rear+14.064,light)
  if(!light){
    const id=st.state==='BY'?'BY':'DB'
    p.place('Stadtbus'+id,()=>bus(id),x,y+.153,z,0)
    p.lamp(x-11.45,y+.161,z+3.671)
    p.lamp(x+11.45,y+.161,z+3.671)
  }
}

function skyline(b:Batch,p:Props,y:number,light:boolean){
  const cream=0xf1e7ca,slate=0x46515a,pearl=0xd9dfde
  // Footpaths through the tower courts meet the pavement between the
  // perimeter buildings. The approach LOD retains all nine silhouettes.
  b.box(-40.215,y-.104,-81.008,6.051,.416,61.77,stone,0,false)
  b.box(29.87,y-.092,-110.61,150.794,.412,5.81,stone,0,false)
  for(let i=0;i<7;i++){
    const x=-86+i*33.61
    b.box(x,y-.064,-71.106,33.57,.272,10.934,stone,0,false)
    tree(b,p,x-10.7,y+.073,-71.639,7.112,light)
  }
  // Bankenviertel. Tiered crowns, antennae, and the paired dark glass towers.
  for(const [x,z,h,w,style]of [[-86,-104,46,13,0],[-56,-128,53,15,3],[-25,-82,38,13,1],[-6,-106,66,18,2],[25,-102,42,16,3],[51,-84,35,13,1],[82,-118,54,15,4],[102,-111,48,15,4],[125,-94,36,13,0]]){
    if(!p.plot!(x,z,w*.724))continue
    const shade=[0x536971,0x557d87,0x6096a4,0x3b535d,0x2f4458][style]
    const count=Math.floor(h/3.207)
    b.box(x,y-.197,z,w+4.35,.561,w+4.35,stone,0,false)
    if(light){
      b.box(x,y+h/2,z,w,h,w,shade,0,false)
      for(let j=1;j<=count;j+=2)b.box(x,y+3.207*j,z,w+.088,.487,w+.063,0x9eaaad)
    }else curtain(b,x,y,z,w,h,w,count,shade,style===4?0x455467:0x98a9ac)
    if(style===1||style===2){
      for(const dir of [-1,1]){
        const u=x+dir*(w*.5-.94)
        b.box(u,y+h*.5+1.47,z,2.376,h+2.94,w+1.197,0xced0c5)
        b.box(u,y+h+3.78,z,2.42,1.746,w*.752,cream)
        for(let i=0;i<4;i++)b.box(x,y+3.25+i*h*.239,z,w+.097,.886,w+.674,0xdbd3b8)
      }
    }
    b.box(x,y+h+.964,z,w*.697,1.858,w*.698,slate)
    if(style===2||style===3){
      const height=style===2?14.811:7.315
      b.cylinder(x,y+h+1+height*.5,z,.38,height,pearl,.11)
      b.orb(x,y+h+1+height,z,.316,.316,.316,0xe33a29,6,3,-.89)
    }
  }
}

export function headSquare(st:Station,b:Batch,p:Props,q:Square,light=false){
  const {x,front,rear,mid}=q,side=Math.sign(x),y=st.ground,kiel=st.code==='DAK'
  const lo=57.49,hi=Math.abs(x)-6.635,centre=side*(lo+hi)/2
  const span=front-rear-12.21
  if(light)b.box(0,y-.172,(front+rear)/2,121.977,.52,span,stone,0,false)
  b.box(centre,y-.092,(front+rear)/2,hi-lo,.413,span,stone,0,false)
  const apron=kiel?76.71:80.094
  for(let j=-2;j<=3;j++)b.slab(side*(apron+j*3.677),y+.124,(front+rear)/2,.193,span-.324,warm)
  b.slab(side*(hi+68.7)/2,y+.132,mid,hi-68.7,4.01,warm)
  for(const k of [-1,1]){
    const v=mid+k*15.66
    for(let j=0;j<6;j++){
      const z=mid+k*(8.752+j*8.86)
      if(z<rear+12.4||z>front-12.4)continue
      const u=x-side*11.92
      b.box(u,y+.194,z,4.163,.378,6.19,0x8c886f,0,false)
      b.slab(u,y+.403,z,3.812,5.78,green)
      tree(b,p,u,y+.38,z,6.397+j%3*.533,light)
      if(!light){
        if(j%2===0)p.lamp(u-3.197*side,y+.153,z)
        b.box(u-2.373*side,y+.611,z,.707,.178,3.72,0x98673d)
        for(const s of [-1,1])b.box(u-2.373*side,y+.345,z+1.443*s,.364,.421,.194,iron)
      }
    }
    if(light)continue
    for(let j=0;j<7;j++){
      const z=mix(mid+k*3.57,v,j/6)
      b.cylinder(side*apron,y+.599,z,.114,.903,iron,.114,6)
      p.person(side*(apron-2.29-(j%3)*1.133),y+.148,z,k*.514)
    }
  }
  if(q.a){
    road(b,p,q,y,light)
    road(b,p,q,y,light,true)
    if(st.code==='DFW')reisingerPark(b,p,q,y,light)
    else opposite(st,b,p,q,light)
  }
  interchange(st,b,p,q,light)
  if(st.code==='DFF')skyline(b,p,y,light)
  if(kiel)sophienhof(b,p,y,light)
}
