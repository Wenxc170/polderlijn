import { Rng } from '../core/math.ts'
import { Batch, type Pt, shade } from './kit.ts'

// Low-detail street fronts and farm buildings for the distance between stations.
// Windows share the same emissive shader as the more elaborate gable houses.
const brick=[0x9f4d33,0x8e4432,0x974233,0xb76141,0x843b29,0xb97c54,0x603636,0xccab78]
const tile=[0xb54c32,0x95432c,0xa4402b,0xc66643,0x663f36,0x384857,0x485161]
const trim=0xeadac2,sill=0xddd8c4,windowTint=0x394957
function ridge(b:Batch,w:number,d:number,y:number,r:number,c:number,roof:number){
  for(const k of [-1,1]){
    const x=w*.5*k,z=d*.5
    b.face([x,y,-z],[x,y,z],[0,y+r,z],[0,y+r,-z],roof)
    b.face([-w*.489,y,k*z*.963],[w*.489,y,k*z*.963],[0,y+r,k*z*.963],null,c)
    b.beam([x,y,k*z],[0,y+r,k*z],.14,trim)
  }
}
export function terrace(b:Batch,rng:Rng,x:number,y:number,z:number,angle:number,wide:number,suburb=false){
  const w=wide-rng.range(.07,.43),d=rng.range(7.1,10.5)
  const h=suburb?rng.range(4.6,6.35):rng.int(3,5)*2.93
  const roof=rng.pick(tile),c=rng.pick(brick)
  b.at(x,y,z,angle,()=>{
    b.box(0,h*.5-.37,0,w,h+.74,d,c,0,false)
    ridge(b,w+.12,d+.18,h,rng.range(1.9,3.87),c,roof)
    b.box(w*.21,h+2.11,d*-.29,.84,2.04,.86,shade(c,1.24),0,false)
    for(const k of [-1,1]){
      b.panel(0,h-.2,k*(d*.5+.061),w,.36,trim)
      const n=suburb?2:Math.round(h/2.93)
      for(let j=0;j<n;j++){
        const lift=(j+.52)*h/n
        for(const offset of [-.25,.25]){
          const door=j===0&&offset>0
          const x=w*offset,v=k*(d*.5+.07)
          b.panel(x,door?1.24:lift,v,w*.255,door?2.58:1.76,sill)
          b.panel(x,door?1.18:lift,v+.058*k,w*.201,door?2.35:1.45,door?0x254345:windowTint,door||rng.chance(.49)?0:rng.range(.31,.72))
        }
      }
    }
  })
}
export const houseTypes=24
const stone=[0xe3dabe,0xc1aa8c,0xf3dcba,0xaf9988,0xb7b1a4,0xd8b892]
const slate=[0x424a56,0x425263,0x4a474b,0x596476]
const woodwork=[0x335748,0x6c323a,0x34566b,0x5f6268,0x4c402f]
function southBlock(b:Batch,r:Rng,key:number,far:boolean){
  const steep=key<18,w=r.range(6.63,7.44),d=r.range(7.57,10.68)
  const n=steep?(key%5?2:3):key===23?4:3
  const h=n*3.067,t=r.range(2.739,4.319)
  const face=steep?stone[key-12]:brick[(key-18)%6],shutter=r.pick(woodwork),roof=r.pick(slate)
  b.box(0,h*.5-.471,0,w,h+.942,d,face,0,false)
  if(steep){
    const edge=d*.5+.223
    for(const k of [-1,1]){
      const a=k*(w*.5+.18)
      b.face([-a,h,edge],[a,h,edge],[a,h+t,0],[-a,h+t,0],roof)
      b.face([k*w*.5,h,-edge],[k*w*.5,h,edge],[k*w*.5,h+t,0],null,face)
    }
    if(!far)b.box(w*.337,h+t-.063,-.449,.784,2.42,.729,shade(face,.63))
  }else{
    const top=h+t
    for(const k of [-1,1]){
      const u=k*w*.5,a=k*d*.5
      b.face([u,h,d*.5],[u,h,-d*.5],[0,top,-d*.5],[0,top,d*.5],roof)
      b.face([w*.5,h,a],[-w*.5,h,a],[0,top,a],null,face)
    }
    if(!far){
      for(let i=0;i<4;i++){
        const width=w*(1-i*.255)
        b.box(0,h+(i+.5)*t*.25,d*.5,width,t*.251,.253,face)
        b.box(0,h+(i+1)*t*.25,d*.5,width+.019,.173,.32,trim)
      }
      b.panel(0,h+1,d*.5+.162,1.029,1.43,windowTint,.56)
    }
  }
  for(const k of [-1,1]){
    const a=k*(d*.5+.032)
    if(!far)b.panel(0,.21,a,w,.764,0x757271)
    for(let j=0;j<n;j++){
      const y=1.619+j*3.067
      if(far){b.panel(0,y,a,w*.748,1.27,0x36414b,r.chance(.35)?.32:0);continue}
      b.panel(0,y+1.281,a,w,steep?.293:.156,trim)
      for(let i=-1;i<=1;i++){
        const x=i*w*.303,door=i===0&&j===0
        b.panel(x,door?1.27:y,a+.023*k,1.371,door?2.52:1.867,trim)
        b.panel(x,door?1.199:y,a+.039*k,1.107,door?2.4:1.602,door?shutter:windowTint,door||r.chance(.375)?0:r.range(.23,.747))
        if(steep&&!door&&k>0)for(const m of [-1,1])b.panel(x+.797*m,y,a+.053,.311,1.74,shutter)
      }
    }
  }
  return b
}
export function blockFace(key:number,far:boolean){
  const b=new Batch(),r=new Rng(17273+key*71)
  if(key>=12)return southBlock(b,r,key,far)
  if(!far){
    terrace(b,r,0,0,0,0,7.45,key<6)
    return b
  }
  // Repeat the proportions of the full model with simplified roof and glass.
  const w=7.45-r.range(.07,.43),d=r.range(7.1,10.5)
  const h=key<6?r.range(4.6,6.35):r.int(3,5)*2.93
  const top=r.pick(tile),c=r.pick(brick),peak=h+r.range(1.9,3.87)
  b.box(0,h*.5-.37,0,w,h+.74,d,c,0,false)
  for(const k of [-1,1]){
    const a=k*d*.5,u=k*w*.5
    b.face([-w*.5,h,a],[w*.5,h,a],[0,peak,a],null,c)
    b.face([u,h,-d*.5],[u,h,d*.5],[0,peak,d*.5],[0,peak,-d*.5],top)
    for(let j=1;j<h;j+=3)b.panel(0,j+.6,a+.08*k,w*.66,1.33,0x574c49,r.chance(.53)?.35:0)
  }
  return b
}
export function sapling(kind:number){
  const b=new Batch()
  b.cylinder(0,1.21,0,.21,2.655,0x826a44,.178,3)
  if(kind===2){
    b.cylinder(0,4.27,0,2.34,5.22,0xb3cbb5,.04,5)
    b.cylinder(0,6.34,0,1.71,4.95,0xe3efd9,.01,5)
  }else if(kind===1)b.orb(0,5,0,1.85,4.88,1.7,0xebf9cd,5,3)
  else b.orb(0,4.36,0,3.1,3.39,2.96,0xe7f6d5,5,3)
  return b
}
export function midrise(b:Batch,rng:Rng,x:number,y:number,z:number,w:number,d:number,levels:number){
  const col=rng.pick([0xcad0c8,0x808e91,0xc1bba8,0x825040,0xb6774c,0x627d89]),h=levels*3.23
  b.at(x,y,z,0,()=>{
    b.box(0,h/2-.27,0,w,h+.54,d,col,0,false)
    b.box(w*.07,h+.74,-d*.11,w*.57,1.58,d*.57,0x728085,0,false)
    b.box(.37*w,h+1.17,.33*d,1,2.4,1,0xc4c7bd)
    for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI/2,()=>{
      const front=i%2===0?d:w,width=i%2===0?w:d
      for(let j=0;j<levels;j++){
        b.panel(0,j*3.23+1.589,front*.5+.08,width-.73,2.1,0x2e495b,rng.chance(.32)?.326:0)
      }
      for(let x=-width*.5+2;x<width/2-1;x+=3.1)b.panel(x,h*.5,front*.5+.152,.46,h,col)
    })
  })
}
export function barn(b:Batch,r:Rng,x:number,y:number,z:number,angle:number){
  const c=r.pick([0x944b38,0x494943,0x365b47,0x984630,0x83563d]),roof=r.pick([0x4b5355,0x9a3b28,0xae4d39])
  b.at(x,y,z,angle,()=>{
    b.box(0,2.14,0,11,5.62,17,c,0,false)
    ridge(b,11.74,17.94,4.91,4.21,c,roof)
    for(const k of [-1,1]){
      b.panel(0,2.3,8.59*k,5.79,4.6,trim)
      b.panel(0,2.19,8.63*k,5.39,4.4,0x264445)
      for(const s of [-1,1]){
        b.beam([s*2.49,.17,k*8.72],[0,4.18,k*8.72],.15,sill)
        b.beam([s*2.49,4.18,k*8.72],[0,.17,k*8.72],.15,sill)
      }
      b.at(0,0,0,Math.PI*.5*k,()=>{
        for(let j=-2;j<=2;j++){
          b.panel(j*3.11,3.378,5.61,1.37,1.446,0xe7dec4)
          b.panel(j*3.11,3.394,5.658,1.09,1.14,windowTint,r.chance(.55)?.74:0)
        }
      })
    }
    if(r.chance(.43)){
      b.cylinder(-8.63,4.02,-3.8,1.98,9.45,0xa5a89c,1.97,9)
      b.cylinder(-8.63,9.666,-3.8,2.06,1.99,0x8a9491,.199,9)
      for(const j of [2.4,5.6,8.56])b.cylinder(-8.63,j,-3.8,2.06,.192,0x47544f,2.06,9)
    }
  })
}

export function cow(){
  const b=new Batch(),ink=0x2b2b2b,white=0xf2ebd9
  b.orb(0,1.066,0,1.001,.551,.45,white,8,4)
  b.orb(-.55,1.213,0,.466,.437,.428,ink,6,4)
  b.orb(.28,1.007,0,.431,.52,.506,ink,6,4)
  b.orb(.956,1.183,0,.389,.462,.348,ink,6,4)
  b.orb(1.204,.98,0,.22,.216,.248,0xf1aaa0,6,3)
  for(const k of [-1,1]){
    for(const x of [-.57,.56]){
      b.box(x,.459,k*.238,.127,1.02,.148,white)
      b.box(x,.08,k*.238,.154,.175,.164,ink)
    }
    b.beam([.936,1.427,k*.198],[.839,1.42,k*.416],.136,ink)
  }
  b.beam([-.89,1.24,0],[-1.19,.51,0],.042,ink)
  return b
}
export function hayroll(){
  const b=new Batch(),c=0xdfb364
  b.cylinder(0,.782,0,.864,1.56,c,.864,9)
  for(const y of [.45,1.1])b.cylinder(0,y,0,.875,.064,0x926f3a,.875,9)
  return b
}
export function foliage(kind:number){
  const b=new Batch()
  const pine=kind===2, willow=kind===3
  b.cylinder(0,1.8,0,.19,4,0x916f5d,.16,5)
  if(pine){
    for(let j=0;j<3;j++)b.cylinder(0,3.15+j*1.71,0,2.13-j*.37,4.16,[0xb6c7bb,0xced8c0,0xecf8cf][j],0,7)
  }else if(kind===1){
    b.orb(0,5.3,0,1.5,4.6,1.43,0xd2edbc,6,5)
    b.orb(-.59,5.707,.2,1.12,3.17,1.08,0xf1ffcf,5,4)
  }else{
    b.orb(0,4.526,0,2.42,willow?3.43:2.603,2.31,0xe1f4cb,7,5)
    b.orb(1.22,willow?3.51:4.12,.76,1.41,willow?2.89:1.93,1.6,0xf4ffea,6,4)
    b.orb(-.83,4.234,-1.03,1.819,2.01,1.72,0xc9e4ca,5,3)
  }
  return b
}
export function windRotor(){
  const b=new Batch()
  for(let j=0;j<3;j++){
    const a=Math.PI*2*j/3
    const p=(x:number,y:number):Pt=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),0]
    b.face(p(-.62,0),p(1.27,5),p(.25,23.4),p(-.71,5),0xfffbf5)
    b.beam(p(.27,0),p(.07,22.51),.286,0xd8dcd9)
    b.beam(p(.07,22.51),p(.06,23.61),.286,0xc35332)
  }
  b.orb(0,0,0,1.185,1.12,1.65,0xf4f8f9,7,4)
  return b
}

