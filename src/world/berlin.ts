import * as T from 'three'
import type { Station } from '../core/network.ts'
import { Batch,labelTexture,modelMat,placard } from './kit.ts'
import { person,prefab,type Props } from './props.ts'
import { berlinPlatz } from './berlinPlatz.ts'

// DB plan 1071. The upper Stadtbahn runs along local x. Coordinates in
// berlinTief are turned 90 degrees, i.e. (x,z) here becomes (z,-x) there.
const sides=[-1,1],pi=Math.PI
const island=16.066,inner=7.019,flight=4.68,well=1.014,lift=1.055
const steel=0x61717a,trim=0xc4cdce,silver=0xe1e5de,iron=0x36464f
const navy=0x0a2455,glass=0x91d2de,warm=0xffecc1,concrete=0xbdc4c0
type Rect=[number,number,number,number]
const boxAt=(x:number,z:number,a:number,d=a):Rect=>[x-a,x+a,z-d,z+d]
const shafts=sides.map(k=>boxAt(k*island,k*island,lift))
const escalators=sides.map(k=>boxAt(0,k*island,flight,well))

// An indexed box strip around real openings. No stencils, transparent
// floor tricks or tiny fragments outside the cut rectangles.
export function perforatedSlab(b:Batch,top:number,h:number,rect:Rect,holes:Rect[],colour:number){
  const [lo,hi,near,far]=rect
  const xs=[...new Set([lo,hi,...holes.flatMap(([u,v])=>[u,v]).filter(x=>x>lo&&x<hi)])].sort((a,d)=>a-d)
  for(let i=1;i<xs.length;i++){
    const x=xs[i-1],r=xs[i]
    const cuts=holes.filter(([u,v,a,d])=>u<r&&v>x&&a<far&&d>near).sort((a,d)=>a[2]-d[2])
    let start=near
    const span=(end:number)=>{
      if(end>start+.001)b.box((x+r)/2,top-h/2,(start+end)/2,r-x,h,end-start,colour)
    }
    for(const [,,a,d]of cuts){span(a);start=Math.max(start,d)}
    span(far)
  }
}
export function berlinPlaza(b:Batch,y:number,front:number,rear:number){
  const holes:Rect[]=[[-13,13,-28,28],...shafts]
  perforatedSlab(b,y+.105,.526,[-61,61,rear+2.95,front-2.95],holes,0xb2ad9e)
  perforatedSlab(b,y+.159,.431,[-38.5,38.5,-38.5,38.5],holes,0xc7c1ab)
}
export function berlinPlatform(st:Station,b:Batch,z:number,length:number,w:number){
  const y=st.y+1.046
  const holes=[boxAt(st.below?-z:z,z,lift)]
  if(!st.below)holes.push(boxAt(0,z,flight,well))
  perforatedSlab(b,y-.02,1.144,boxAt(0,z,length*.5,w*.5),holes,0x77736d)
  perforatedSlab(b,y+.0005,.165,boxAt(0,z,length*.5+.045,w*.5+.047),holes,0xadaeac)
}
export function berlinDeck(b:Batch,y:number,r:number){
  perforatedSlab(b,y-.37,1.192,boxAt(0,0,59,r+.24),[...shafts,...escalators],0x82949a)
}

// Several dozen wayfinding panels use one small sheet per level. The
// destination boards already installed on the platforms remain live.
const legends=[
  '↑  Gleis 11 – 16','↓  Gleis 1 – 8','↑  Ausgang','↓  Ausgang','↑  Europaplatz','↑  Washingtonplatz',
  'Berlin Hauptbahnhof','Reisezentrum','Information','Kaffee & Backwaren','Presse & Buch','DB Lounge',
  'Aufzug  ↕'
]
class Guidance{
  v:number[]=[];uv:number[]=[];idx:number[]=[]
  sign(x:number,y:number,z:number,w:number,h:number,id:number,angle=0){
    const start=this.v.length/3,c=Math.cos(angle),s=Math.sin(angle)
    for(const [u,t]of [[0,0],[1,0],[1,1],[0,1]]){
      this.v.push(x+(u-.5)*w*c,y+(t-.5)*h,z+(u-.5)*w*s)
      this.uv.push((id%2+.004+u*.992)*.5,1-((id>>1)+.025+(1-t)*.95)/8)
    }
    this.idx.push(start,start+1,start+2,start,start+2,start+3)
  }
  hang(b:Batch,x:number,y:number,z:number,w:number,id:number,angle=0,back=id,drop=.44){
    const h=w*.146
    b.at(x,y,z,angle,()=>{
      b.box(0,0,0,w+.126,h+.114,.159,iron)
      b.box(0,h/2+.064,0,w+.152,.068,.214,trim)
      for(const side of sides)b.box(w*.411*side,h/2+.082+drop/2,0,.038,drop,.038,steel)
    })
    for(const k of sides)this.sign(x-k*.09*Math.sin(angle),y,z+k*.09*Math.cos(angle),w,h,k>0?id:back,angle+(k>0?0:pi))
  }
  finish(p:Props){
    const map=labelTexture(1024,640,g=>{
      legends.forEach((title,i)=>{
        g.save();g.translate(i%2*512,(i>>1)*80)
        const exit=i===2||i===3,transit=i===0||exit,db=i===7||i===8||i===11
        g.fillStyle=i===9?'#774427':i===10?'#146b68':i===11?'#a91d32':'#0c255a'
        g.fillRect(0,0,512,80)
        if(exit){g.fillStyle='#ffdd38';g.fillRect(8,9,282,62)}
        if(db){
          g.fillStyle='#fff';g.beginPath();g.roundRect(12,10,84,60,8);g.fill()
          g.strokeStyle='#df1028';g.lineWidth=5;g.beginPath();g.roundRect(17,15,74,50,5);g.stroke()
          g.fillStyle='#df1028';g.textAlign='center';g.font='1000 46px Arial';g.fillText('DB',54,57,66)
        }
        if(transit){
          g.textAlign='center';g.font='bold 53px Arial'
          g.fillStyle='#00874a';g.beginPath();g.arc(413,40,30,0,2*pi);g.fill()
          g.fillStyle='#fff';g.fillText('S',413,59)
          if(exit){g.fillStyle='#1e72ce';g.fillRect(449,10,54,60);g.fillStyle='#fff';g.fillText('U',476,59)}
          if(exit){g.strokeStyle='#eee';g.lineWidth=3;g.strokeRect(311,16,62,49);g.fillStyle='#eef8ff';g.fillText('i',342,59)}
        }
        g.fillStyle=exit?'#061e46':'#fff';g.textAlign='center';g.textBaseline='middle'
        g.font='600 '+(i===6?45:52)+'px Arial'
        g.fillText(title,exit?149:transit?189:db?303:256,42,exit?266:transit?344:db?383:486)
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

function rail(b:Batch,gl:Batch,x:number,y:number,z:number,length:number,angle=0){
  b.at(x,y,z,angle,()=>{
    b.box(0,.07,0,length,.14,.129,steel)
    b.box(0,1.037,0,length,.084,.111,0x46535b)
    b.box(0,.934,0,length,.042,.092,trim)
    const n=Math.ceil(length/2.45)
    for(let j=0;j<=n;j++)b.box((j/n-.5)*length,.533,0,.067,.937,.072,trim)
  })
  gl.at(x,y,z,angle,()=>gl.panel(0,.538,0,length,.826,glass))
}

export type Ramp={x:number,z:number,a:number,y:number,d:number,h:number}
export function ramp(b:Batch,gl:Batch,rows:Ramp[],x:number,z:number,a:number,y:number,top:number,d:number){
  const h=top-y
  rows.push({x,z,a,y,d,h})
  b.at(x,y,z,a,()=>{
    b.beam([0,-.236,0],[d,h-.236,0],.39,steel,2*well-.08)
    for(const end of [0,1]){
      const u=end*d,t=h*end
      b.box(u+(end-.5)*.39,t+.024,0,.385,.056,2*well-.02,0xa4aba7)
      b.box(u+(end-.5)*.205,t+.061,0,.047,.02,1.851,0xffce58,-.21)
      for(const k of sides)b.box(u,t+.164,.84*k,.106,.093,.127,k*(end-.5)>0?0xff3532:0x1ee68d,-1)
    }
    for(const k of [-1,0,1]){
      const v=.939*k
      b.beam([0,.015,v],[d,h+.015,v],.34,trim,.143)
      b.beam([0,.21,v],[d,h+.21,v],.043,0xfff7da,.106,-.68)
      b.beam([0,.948,v],[d,h+.948,v],.092,0x263235,.104)
      for(const [u,t,s]of [[0,0,-1],[d,h,1]]){
        b.box(u+.114*s,t+.948,v,.243,.091,.104,0x263235)
        b.beam([u+.224*s,t+.948,v],[u+.343*s,t+.755,v],.094,0x263235,.104)
        b.box(u+.335*s,t+.492,v,.092,.536,.092,steel)
      }
    }
  })
  gl.at(x,y,z,a,()=>{
    for(const k of [-1,0,1]){
      const v=.939*k
      gl.face([0,.132,v],[d,h+.132,v],[d,h+.933,v],[0,.933,v],glass)
    }
  })
}

// One moving tread batch per floor. The three passenger groups share
// their low-detail geometries with the ordinary platform crowds.
export function runEscalators(p:Props,rows:Ramp[]){
  const flights=rows.map(r=>({...r,count:Math.ceil(r.h/.195),c:Math.cos(r.a),s:Math.sin(r.a)}))
  const count=flights.reduce((n,r)=>n+2*r.count,0)
  const tread=prefab('ber-tread',()=>{
    const b=new Batch()
    b.slab(0,0,0,1,.836,0x59636b)
    b.slab(-.464,.013,0,.072,.834,0xf1cb63,-.159)
    b.face([-.5,-1,-.418],[-.5,-1,.418],[-.5,0,.418],[-.5,0,-.418],0x28373c)
    return b
  })
  const steps=new T.InstancedMesh(tread,modelMat,count)
  const people=[0,1,5].map((id,i)=>new T.InstancedMesh(prefab('crowd'+id,()=>person(id,true)),modelMat,
    Math.ceil((flights.length*2-i)/3)))
  const matrix=new T.Matrix4(),scale=new T.Vector3()
  const animate=(time:number)=>{
    let step=0,rider=0
    for(const r of flights){
      const rise=r.h/r.count,run=r.d/r.count
      for(const side of sides){
        const t=time*side*.463/Math.hypot(run,rise),phase=t-Math.floor(t)
        const place=(v:number)=>{
          const d=v*run
          matrix.setPosition(r.x+d*r.c-.468*side*r.s,r.y+v*rise+.03,r.z+d*r.s+.468*side*r.c)
        }
        matrix.makeRotationY(-r.a).scale(scale.set(run,rise,1))
        for(let j=0;j<r.count;j++){
          place(j+phase)
          steps.setMatrixAt(step++,matrix)
        }
        const j=(t+Math.round((.18+(rider*.382)%.62)*r.count))%r.count,v=j<0?j+r.count:j
        const size=(.986-(rider%4)*.027)*Math.min(1,v/2.8,(r.count-v)/2.8)
        matrix.makeRotationY(-r.a+(side>0?0:pi)).scale(scale.setScalar(size))
        place(v)
        people[rider%3].setMatrixAt(Math.floor(rider/3),matrix)
        rider++
      }
    }
    steps.instanceMatrix.needsUpdate=true
    for(const group of people)group.instanceMatrix.needsUpdate=true
  }
  animate(0)
  for(const m of [steps,...people]){
    m.boundingSphere=new T.Sphere(new T.Vector3(),42)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    p.root.add(m)
  }
  let last=-1
  p.updates.push(sim=>{if(sim.sceneTime!==last)animate(last=sim.sceneTime)})
}

function panoramicLift(b:Batch,gl:Batch,p:Props,signs:Guidance,k:number,floors:number[]){
  const q=k*island,base=floors[0],top=floors[4]+2.98,h=top-base
  for(let j=0;j<4;j++){
    const a=j*pi/2,c=Math.cos(a),s=Math.sin(a)
    gl.at(q,base,q,a,()=>gl.panel(0,h/2,1,1.967,h,0x8fc0c6))
    b.at(q,base,q,a,()=>{
      b.box(1,h/2,1,.113,h,.113,iron)
      b.box(.953,h/2,1.043,.038,h,.056,trim)
      if(j%2)b.box(.746,h/2,.918,.112,h,.109,steel)
      for(const floor of floors){
        if(floor===floors[0]?j%2===1:j%2===0)continue
        const y=floor-base
        b.box(0,y+.058,1.017,1.97,.092,.133,steel)
        for(const d of [-1,0,1])b.box(d*.693,y+1.14,1.029,d?.093:.039,2.25,.07,d?trim:steel)
        b.box(0,y+2.299,1.028,1.451,.156,.089,0x3e4d52)
        b.box(0,y+2.535,1.03,1.853,.359,.104,navy)
        b.box(.831,y+1.164,1.062,.119,.308,.056,0x0c2a44)
        b.box(.831,y+1.236,1.098,.07,.054,.02,0x92ffe1,-.94)
      }
    })
    for(const floor of floors)if(floor===floors[0]?j%2===0:j%2===1)
      signs.sign(q-s*1.093,floor+2.536,q+c*1.093,1.794,.348,12,a)
  }
  for(const y of floors)for(const side of sides){
    b.box(q,y-.08,q+side*1.022,2.177,.174,.133,steel)
    b.box(q+side*1.022,y-.08,q,.133,.174,1.953,steel)
  }
  b.box(q,top,q,2.208,.277,2.208,steel)
  b.box(q,top+.143,q,1.901,.119,1.901,trim)
  const cabin=new Batch()
  for(const y of [.123,2.345])cabin.box(0,y,0,1.806,.172,1.806,steel)
  cabin.box(0,2.266,0,1.831,.089,1.831,warm,-.985)
  cabin.box(0,.293,0,1.807,.161,1.807,0xb62736)
  for(const u of sides){
    cabin.box(0,1.163,u*.849,1.65,.087,.058,0x67898c,-.31)
    cabin.box(u*.849,1.163,0,.058,.087,1.65,0x67898c,-.31)
    for(const v of sides)cabin.box(u*.843,1.211,v*.843,.091,2.135,.091,silver)
  }
  const car=cabin.mesh(modelMat,false)
  car.position.set(q,base,q)
  p.root.add(car)
  const route=[0,1,2,3,4,3,2,1]
  p.updates.push(sim=>{
    const time=sim.sceneTime/7.6+(k>0?0:3.71),i=Math.floor(time)%8
    const t=Math.min(1,(time%1)*1.7),a=floors[route[i]],b=floors[route[(i+1)%8]]
    car.position.y=a+(b-a)*t*t*(3-2*t)
  })
}

// The pale rims and timber fascia make the mezzanines readable from the
// platforms, even when the spectacle of the roof is above the camera.
function edge(b:Batch,gl:Batch,x:number,y:number,z:number,width:number,angle:number){
  rail(b,gl,x,y,z,width,angle)
  b.at(x,y,z,angle,()=>{
    b.box(0,-.162,0,width,.336,.102,0x77898c)
    b.box(0,-.126,0,width,.156,.114,0xaa7551)
    b.box(0,-.268,0,width,.056,.148,warm,-.634)
  })
}

function shops(b:Batch,gl:Batch,signs:Guidance,x:number,y:number,z:number,angle:number,id:number,w=6.94){
  const colour=id===9?0x935034:id===10?0x227273:0x143163
  const bright=id===9?0xfab777:0xeaddbe
  b.at(x,y,z,angle,()=>{
    b.box(0,1.178,-1.29,w,2.475,.12,0x3d454a)
    b.box(0,1.197,-.63,.992*w,1.894,.083,bright,-.26)
    for(const k of sides){
      b.box(k*w*.49,1.237,-.653,.175,2.465,1.37,concrete)
      for(const u of [.126,.323])b.box(k*w*u,1.133,0,.071,2.256,.089,0x425662)
      const a=k*w*.321
      b.box(a,.449,-.331,w*.312,.867,.336,0x96694e)
      b.box(a,.895,-.279,w*.324,.094,.478,iron)
      for(let j=0;j<4;j++)b.box(a+(j-1.5)*.383,1.121,-.302,.288,.151+(j%3)*.074,.202,j%2?0xe9d4af:0x8b503d)
    }
    b.box(0,2.219,0,w,.516,.25,colour)
    b.box(0,1.946,.029,w,.046,.189,warm,-.92)
    b.box(0,.097,0,w,.169,.105,steel)
  })
  gl.at(x,y,z,angle,()=>gl.panel(0,1.016,0,w-.21,1.905,glass))
  signs.sign(x-.144*Math.sin(angle),y+2.218,z+.144*Math.cos(angle),w*.608,.45,id,angle)
}

function walkers(p:Props,start:number,end:number,z:number,y:number,angle:number,idx:number){
  for(let i=0;i<4;i++){
    const k=(i+idx)%6,side=i%2?1:-1
    p.animate('person'+k,()=>person(k),start,end,z+side*.415,y+.018,angle,side*(.79+.113*k),
      (end-start)*(.102+i*.247),.068,true)
  }
}

// On entering from Washingtonplatz the staffed information desk is to the
// left of the escalators. Both entrances repeat the live departure board.
function information(b:Batch,gl:Batch,p:Props,signs:Guidance,board:T.Texture,y:number,k:number){
  const x=-k*8.63,z=k*26.49,angle=k>0?0:pi
  b.at(x,y,z,angle,()=>{
    b.box(0,.443,0,4.943,.876,1.019,0xbb1934)
    b.box(0,.127,0,4.963,.204,1.04,steel)
    b.box(0,.961,0,5.181,.158,1.272,0xd5d8d1)
    b.box(0,.342,.529,4.872,.044,.044,warm,-.823)
    for(const side of sides){
      b.cylinder(side*2.246,2.761,-.423,.083,3.606,steel)
      b.box(side*1.024,1.238,0,.626,.417,.084,0x22333a)
      b.box(side*1.024,1.076,0,.243,.167,.186,steel)
    }
    b.box(0,2.508,-.279,5.224,.584,.29,navy)
    b.box(0,2.845,-.118,5.414,.125,1.647,trim)
    b.box(0,2.757,.504,5.091,.059,.144,warm,-.819)
    b.box(0,3.949,-.279,5.478,2.081,.231,0x19282e)
    b.box(0,5.042,-.279,5.553,.101,.39,trim)
  })
  gl.at(x,y,z,angle,()=>gl.panel(0,1.653,-.548,4.43,1.145,glass))
  signs.sign(x,y+2.51,z-.116*k,3.648,.524,8,angle)
  placard(p.root,board,x,y+3.949,z-.147*k,5.362,2.012,angle)
  for(const side of sides){
    p.person(x+side*1.021,y+.013,z-.989*k,angle+pi/2)
    p.person(x-side*1.134,y+.013,z+.982*k,angle-pi/2)
  }
}

const upperMezz=3.02,lowerMezz=-3.16,lobby=.19
export function berlinAtrium(st:Station,b:Batch,gl:Batch,p:Props,board:T.Texture){
  const y=st.ground,plaza=y+lobby,balcony=y+upperMezz,base=y+lowerMezz,platform=st.y+1.046
  const signs=new Guidance(),flights:Ramp[]=[]
  // Ground circulation around the void, with a crosswalk at its centre.
  const openings:Rect[]=[[-9.54,9.54,-23.44,-2.022],[-9.54,9.54,2.022,23.44]]
  perforatedSlab(b,plaza,.385,[-13,13,-28,28],openings,0xc2b9a9)
  for(const k of sides){
    information(b,gl,p,signs,board,plaza,k)
    b.box(0,y+4.67,k*32.518,8.03,1.155,.232,navy)
    signs.sign(0,y+4.67,k*32.386,7.91,1.064,k>0?5:4,k>0?pi:0)
    edge(b,gl,0,plaza,k*2.022,19.08,0)
    for(const side of sides)edge(b,gl,side*9.54,plaza,k*12.731,21.418,pi/2)
    edge(b,gl,0,plaza,k*23.44,13.65,0)
    // A short return on the exit side of each pair.
    for(const d of sides)edge(b,gl,d*9.14,plaza,k*23.44,.79,0)
    // The upper gallery branches into the two end halls and carries
    // the landing of the east–west platform escalators.
    perforatedSlab(b,balcony,.312,boxAt(0,k*15.805,29.3,3.215),shafts,concrete)
    edge(b,gl,0,balcony,k*12.59,21.5,0)
    edge(b,gl,0,balcony,k*19.02,5.215,0)
    for(const d of sides)edge(b,gl,8.927*d,balcony,k*19.02,8.36,0)
    edge(b,gl,k*29.3,balcony,0,38.04,pi/2)
    perforatedSlab(b,balcony,.312,boxAt(20.025*k,0,9.275,12.59),[],concrete)
    edge(b,gl,k*10.75,balcony,0,25.18,pi/2)
    for(const s of sides){
      const z=16.066*k
      shops(b,gl,signs,23.41*k,plaza,s*4.44,k*pi/2,s===k?7:9,8.72)
      shops(b,gl,signs,23.41*k,balcony,s*4.44,k*pi/2,s===k?11:10,8.72)
      ramp(b,gl,flights,s*7.84,k*16.93,k*pi/2,base,plaza,6.51)
      ramp(b,gl,flights,s*3.68,k*25.19,-k*pi/2,plaza,balcony,6.17)
      for(const d of [3.96,11.12,16.16]){
        const x=s*11.52,u=d*k,h=st.y-1.494-plaza
        b.cylinder(x,plaza+h*.5,u,.303,h,trim,.361,10)
        b.cylinder(x,plaza+.206,u,.372,.434,iron)
        for(const a of sides)b.beam([x,balcony+.196,u],[x+a*1.97,st.y-1.45,u],.254,trim)
      }
      b.box(s*9.038,balcony-.443,z,6.4,.113,.27,warm,-.815)
      b.box(s*16.25,balcony-.416,k*6.37,7.27,.112,.296,warm,-.855)
      b.box(s*16.25,st.y-1.634,k*6.37,7.27,.123,.318,0xe7f3ff,-.864)
    }
    ramp(b,gl,flights,-k*flight,k*island,k>0?0:pi,balcony,platform,2*flight)
    for(const s of sides)rail(b,gl,0,platform,k*island+s*well,2*flight)
    rail(b,gl,-k*flight,platform,k*island,2*well,pi/2)
    panoramicLift(b,gl,p,signs,k,[(st.lower?.y??y-10.82)+1.046,base,plaza,balcony,platform])
    b.box(0,st.y-.316,19.489*k,9.17,1.416,.241,navy)
    signs.sign(0,st.y-.316,19.629*k,9.03,1.345,0,k>0?0:pi)
    b.box(0,st.y+8.82,k*island,32.12,.107,.152,steel)
    signs.hang(b,0,platform+3.533,k*island,3.48,3,pi/2,3,3.961)
    signs.hang(b,k*11.483,plaza+2.106,0,3.461,1,0,1,.112)
    for(let j=-4;j<=4;j++){
      const x=j*2.146
      b.slab(x,plaza+.009,0,.037,3.93,0x968d7f)
      b.slab(x,plaza+.009,k*25.693,.029,4.348,0x9f9180)
    }
    walkers(p,-20.44,20.44,k*28.64,y+.168,0,k>0?1:4)
    walkers(p,-22.26,22.26,k*10.264,plaza,pi/2,k>0?3:0)
    walkers(p,-18.01,18.01,k*13.678,balcony,0,k>0?3:1)
    for(let j=-2;j<=2;j++)p.person(k*(9.59+j*.78),plaza+.01,k*(25.9+.42*Math.cos(j)),j*.77)
    for(const z of [13.075,18.48]){
      b.slab(0,balcony+.008,k*z,57.134,.052,0x6d8284)
      for(let j=-7;j<=7;j++)b.slab(j*3.856,balcony+.008,k*(z===13.075?14.048:17.986),.032,1.303,0x97a39e)
    }
    for(const d of [11.82,19.947]){
      b.slab(k*d,plaza+.009,0,.063,22.009,0x8b8174)
      b.slab(k*d,balcony+.009,0,.042,22.009,0x7c9294)
    }
    for(let j=-2;j<=2;j++)p.person(k*17.33,balcony+.009,j*3.41,k>0?pi:0)
    for(let j=0;j<5;j++){
      const x=(j-2)*4.487
      b.box(x,st.y-1.62,k*7.37,.148,.141,14.3,0x65757c)
      b.box(x+.108,st.y-1.629,k*7.36,.063,.067,14.24,0xfff3dc,-.826)
    }
  }
  walkers(p,-19.18,19.18,0,plaza,0,2)
  runEscalators(p,flights)
  signs.finish(p)
  berlinPlatz(st,b,gl,p,board)
}

// The below-ground hall has its own right-handed frame, along the north–south line.
export function berlinTief(st:Station,b:Batch,gl:Batch,p:Props){
  const r=st.tunnelRadius(0),y=st.y,platform=y+1.046
  const floor=st.ground+lowerMezz,ceiling=floor-.453,h=ceiling-platform
  const signs=new Guidance(),flights:Ramp[]=[]
  const openings:Rect[]=[boxAt(0,0,15.54,5.56),boxAt(0,0,flight,8.065)]
  for(const k of sides){
    openings.push(boxAt(0,k*island,flight,well),boxAt(-k*island,k*island,lift))
  }
  b.box(0,y-.82,0,113,.52,2*r+1.96,0x445058)
  perforatedSlab(b,floor,.453,boxAt(0,0,57.08,r),openings,0xadb4b5)
  for(const k of sides){
    const z=r*k,wall=z-k*.49,face=k>0?pi:0
    b.box(0,y+4.947,z,113,11.446,.83,0x586a72)
    // Silvery wall cassettes, a glazed ribbon above, and the low level
    // lighting typical of the north–south railway platforms.
    for(let i=-7;i<=7;i++){
      const x=i*7.466
      b.panel(x,y+3.917,wall,7.411,5.913,i%2?0x99a5a9:0xacb4b8,-.152)
      for(const u of [2.258,4.17,5.92])b.panel(x,y+u,wall-k*.014,7.433,.047,0x505a61)
      b.box(x,y+6.889,wall-k*.137,6.862,.144,.364,0xfff7df,-1.15)
      // Keep the continuous wall band above the freestanding platform names.
      // The third wall bay coincides with a post from a seated passenger's eye.
      const band=y+5.045
      if(Math.abs(i)===5||i===0){
        b.box(x,band,wall-k*.104,6.935,.955,.161,navy)
        signs.sign(x,band,wall-k*.197,6.716,.904,6,face)
      }else if(Math.abs(i)===3){
        b.box(x,band,wall-k*.104,4.622,.826,.161,navy)
        signs.sign(x,band,wall-k*.197,4.497,.754,2,face)
      }
    }
    b.box(0,y+1.591,wall-k*.029,111,.053,.079,0xf8d698,-.576)
    b.box(0,floor+1.316,wall,111,2.806,.119,0x4f6974)
    for(const side of sides){
      edge(b,gl,side*10.11,floor,k*5.56,10.86,0)
      shops(b,gl,signs,side*7.812,floor,k*18.54,face,side===k?10:9,5.98)
      shops(b,gl,signs,side*26.591,floor,k*18.54,face,side===k?7:8,8.53)
    }
    edge(b,gl,15.54*k,floor,0,11.12,pi/2)
    edge(b,gl,-k*flight,floor,k*6.8125,2.505,pi/2)
    edge(b,gl,0,floor,k*8.065,2*flight,0)
    for(const a of sides)edge(b,gl,0,floor,k*island+a*well,2*flight,0)
    edge(b,gl,-k*flight,floor,k*island,2*well,pi/2)
    ramp(b,gl,flights,-k*flight,inner*k,k>0?0:pi,platform,floor,2*flight)
    ramp(b,gl,flights,-k*flight,island*k,k>0?0:pi,platform,floor,2*flight)
    // Flared column heads straddle the commuter and long-distance routes.
    for(const side of sides)for(const d of [10.159,17.936,24.927,34.337,41.134]){
      const x=side*d
      for(const v of [k*inner,k*island]){
        if(Math.abs(v)>10&&d===17.936)continue
        b.cylinder(x,platform+h*.5,v,.294,h,0xb6c2c5,.371,10,-.161)
        b.cylinder(x,platform+.213,v,.358,.426,0x647581,.358,10)
        b.cylinder(x,ceiling-.422,v,.372,.842,trim,1.111,10,-.157)
        b.cylinder(x,ceiling-.917,v,.384,.118,0xe2f3ff,.384,10,-.865)
        b.cylinder(x,platform+3.792,v,.351,.238,0x286d89,.354,10)
      }
    }
    for(let j=1;j<=11;j++){
      const x=k*(j*4.594+1.478)
      for(const v of sides){
        const half=j<4?6.417:9.316
        b.box(x,ceiling-.091,v*(18.634-half),.261,.211,2*half,0x778890)
        b.box(x+.182,ceiling-.131,v*(18.634-half),.073,.094,2*half,0xc6d1ce)
      }
    }
    for(const v of [5.927,8.396,14.788,17.393]){
      for(let j=0;j<6;j++){
        const x=k*(8.954+j*8.411)
        for(const side of sides){
          b.box(x,ceiling-.288,v*side,7.912,.116,.302,0x485d66)
          b.box(x,ceiling-.361,v*side,7.779,.055,.222,0xe4f5ff,-1.134)
        }
      }
    }
    for(const z0 of [inner,island]){
      signs.hang(b,11.75*k,ceiling-.974,z0*k,3.714,2,pi/2,2,.621)
      signs.hang(b,-11.75*k,ceiling-.974,z0*k,3.714,2,pi/2,2,.621)
    }
    signs.hang(b,0,floor+2.354,k*11.181,4.68,1,0,1,.318)
    for(const u of [8.744,12.138,14.579]){
      b.slab(0,floor+.009,k*u,69.5,.043,0x748186)
      for(let j=0;j<3;j++)b.slab(0,floor+.014,k*(u+.11+j*.057),69.5,.022,0xced1c1)
    }
    for(const d of sides)for(let j=0;j<7;j++){
      const x=d*(6.586+j*3.76)
      b.slab(x,floor+.012,k*10.922,.028,8.354,0x788280)
      b.box(x,st.ground-.334,k*12.451,.257,.337,6.46,steel)
      b.box(x,st.ground-.518,k*12.451,.148,.054,6.388,0xf4f8fa,-.758)
    }
    walkers(p,-29.61,29.61,k*10.623,floor,0,k>0?3:1)
    for(let j=0;j<8;j++)p.person(k*13.91,floor+.018,(j%2?1:-1)*(6.44+j*.97),j*.816)
  }
  runEscalators(p,flights)
  signs.finish(p)
}
