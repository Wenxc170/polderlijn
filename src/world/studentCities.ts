import {Batch,labelTexture,placard} from './kit.ts'
import {bicycle,type Props} from './props.ts'
import {TAU} from '../core/math.ts'
import {clock,gothic} from './architecture.ts'

const white=0xf1ede2,stone=0xc2b49d,iron=0x3d5361,blue=0x153f72

// Rows of parked bicycles reuse the six street bicycle geometries.
// A free aisle down the middle connects each installation to the pavement.
export function stands(b:Batch,p:Props,x:number,y:number,z:number,n=13,decker=false){
  const d=(n-1)*.697
  b.box(x,y-.026,z,d+.934,.104,2.431,0xb8b4a7)
  for(let j=0;j<=(decker?1:0);j++){
    const h=y+j*1.379
    b.box(x,h+.099,z+.56,d+.471,.148,.097,iron)
    if(j)b.box(x,h,z,d+.298,.087,1.567,0x768d98)
    for(let i=0;i<n;i++){
      const u=x-.5*d+i*.697
      if(!j&&(i%4===0||i===n-1))b.box(u,y+(decker?.697:.39),z+.567,.072,decker?1.441:.771,.076,iron)
      b.box(u,h+.418,z+.578,.067,.746,.055,iron)
      b.box(u,h+.782,z+.352,.065,.073,.517,iron)
      if((i*3+Math.floor(x)+j*4)%8===0)continue
      const k=(i*5+j*3+Math.floor(Math.abs(z)))%6
      p.place('campusCycle'+k,()=>bicycle(k,false),u,h+.033,z-.018,1.537+Math.sin(i)*.066,.963)
    }
  }
}

export function wayfinding(b:Batch,p:Props,x:number,y:number,z:number,headline:string,sub:string,reverse=false){
  const tex=labelTexture(720,196,g=>{
    g.fillStyle='#174671'
    g.fillRect(0,0,720,196)
    g.fillStyle='#ffcf35';g.fillRect(0,0,13,196)
    g.textBaseline='middle'
    for(let i=0;i<2;i++){
      g.fillStyle=i?'#c7e3f2':'#fffcf3'
      g.font=(i?'48':'bold 66')+'px Arial'
      g.fillText(i?sub:headline,43,i?142:62,645)
    }
  })
  b.box(x,y+3.223,z,5.64,1.533,.171,blue)
  for(const k of [-1,1])b.cylinder(x+k*2.196,y+1.332,z,.087,2.681,iron,.071,7)
  placard(p.root,tex,x,y+3.223,z+(reverse?-.095:.095),5.61,1.512,reverse?Math.PI:0)
}

function peerd(b:Batch,x:number,y:number,z:number){
  const c=0xfffaea
  b.at(x,y,z,.18,()=>{
    b.box(0,.175,0,5.533,.351,2.083,0x9e988c)
    b.box(0,.58,0,5.186,.458,1.728,0x70685f)
    b.box(0,.821,0,5.349,.121,1.852,0xdbcebc)
    b.panel(0,.579,.866,1.323,.29,0x876d41)
    b.orb(0,2.889,0,1.677,.876,.682,c,12,6)
    b.orb(1.118,2.906,0,.786,.831,.731,c,9,5)
    b.orb(-1.146,3.016,0,.661,.979,.573,c,10,6)
    b.beam([-1.26,3.11,0],[-1.692,4.319,0],.958,c,.964)
    b.orb(-1.607,4.116,0,.563,.773,.471,c,9,5)
    b.beam([-1.835,4.393,0],[-2.503,3.918,0],.645,c,.636)
    b.orb(-2.466,3.908,0,.439,.312,.354,c,9,4)
    for(const k of [-1,1]){
      b.beam([-1.593,4.69,k*.246],[-1.724,5.169,k*.342],.14,c,.194)
      b.orb(-1.989,4.381,k*.323,.062,.081,.071,0x655f57,6,3)
      const hoof=-1.272+k*.32
      b.beam([-1.195,2.751,k*.377],[hoof,1.794,k*.413],.373,c)
      b.beam([hoof,1.863,k*.413],[hoof-.07,.994,k*.455],.216,c)
      b.orb(hoof-.112,.986,k*.455,.241,.15,.169,c)
      const heel=1.436+k*.162
      b.beam([1.082,2.84,k*.405],[.875,2.171,k*.424],.489,c)
      b.beam([.875,2.25,k*.424],[heel,1.618,k*.454],.316,c)
      b.beam([heel,1.721,k*.454],[heel-.158,.99,k*.436],.206,c)
      b.orb(heel-.251,.986,k*.436,.254,.136,.165,c)
    }
    b.beam([1.536,3.184,0],[1.981,2.724,0],.239,c)
    b.beam([1.974,2.762,0],[2.136,1.75,.127],.278,c)
    b.beam([2.136,1.76,.127],[1.989,1.369,.176],.208,c)
  })
}

// The city balcony and bicycle valley face the old main entrance.
export function stadsbalkon(b:Batch,p:Props,y:number){
  b.at(0,y,0,0,()=>{
    b.box(0,-.062,-64.887,90,.42,26.41,0xbba890)
    for(let i=-21;i<=21;i++)b.slab(i*2,.161,-64.89,.029,26.273,0x877869)
    b.box(0,.147,-73.04,84,.084,3.704,0xb25544)
    for(let i=-9;i<=9;i++)b.slab(i*4.346,.203,-73.04,1.688,.072,white)
    for(const side of [-1,1]){
      b.box(side*27.136,.258,-59.84,31.272,.204,12.471,0x8a8679)
      for(const k of [-1,1]){
        const x=side*27.136+k*7.783
        b.box(x,.84,-59.949,13.776,1.053,3.414,0x9b7f66)
        b.box(x,1.413,-59.949,13.54,.154,3.27,0x7e9949)
      }
      b.beam([side*11.187,.441,-66.051],[side*42.804,.441,-66.051],.648,0xe4d6af,.401)
      for(let j=0;j<7;j++){
        const u=(12.38+4.82*j)*side
        b.box(u,1.553,-59.825,.509,2.067,.671,0x8c7459)
        b.orb(u,3.063,-59.825,2.585,1.648,1.561,j%3?0x638c4d:0x82aa56,8,4)
      }
    }
  })
  for(const k of [-1,1]){
    stands(b,p,k*27.108,y+.367,-63.422,39)
    stands(b,p,k*27.108,y+.367,-56.446,39)
    p.lamp(k*8.544,y+.156,-63.849)
    for(let j=0;j<6;j++)p.person(k*(5.58+j*2.006),y+.176,-68.3+Math.sin(j),j*1.74)
  }
  p.cycle(-41.87,41.87,-73.04,y+.222,0,7)
  peerd(b,-.944,y+.164,-58.631)
  wayfinding(b,p,6.748,y+.18,-55.939,'15   Zernike Campus','←   Bus   ·   Station Groningen')
}

// Martelarenplein: a six-sided obelisk over a triangular base, opposite
// the public (city) elevation of the station. Never reuse a generic fountain.
export function martelaren(b:Batch,p:Props,y:number){
  const rear=-59.717
  b.at(0,y,rear,0,()=>{
    b.box(0,-.048,0,92,.381,16.126,0xc4b6a2)
    for(let i=-14;i<=14;i++)b.slab(3.04*i,.152,0,.053,16.12,0x978f88)
    for(const z of [-4,0,4])b.slab(0,.153,z,92,.052,0x9e9284)
    b.at(0,.159,0,Math.PI/2,()=>{
      b.cylinder(0,.194,0,7.35,.388,stone,7.34,3)
      b.cylinder(0,.753,0,6.702,1.006,0x94816e,6.557,3)
      b.cylinder(0,1.287,0,6.931,.285,white,6.919,3)
      b.cylinder(0,2.77,0,3.78,2.91,0xb6a68e,3.76,3)
      b.cylinder(0,4.273,0,2.62,.38,white,2.58,6)
      b.cylinder(0,12.292,0,1.763,15.817,0xb3a791,1.286,6)
      b.cylinder(0,20.296,0,1.322,.231,0x9b836d,1.31,6)
      b.cylinder(0,20.843,0,1.31,.957,stone,.062,6)
      for(let i=0;i<3;i++)b.at(0,0,0,TAU*i/3+Math.PI*.5,()=>{
        b.box(0,2.636,1.934,4.583,2.025,.17,0xe5ddc7)
        for(let j=-2;j<=2;j++){
          b.orb(j*.773,3.122,2.017,.23,.256,.132,stone,6,3)
          b.box(j*.773,2.358,2.043,.62,1.232,.12,0xcabfaa)
        }
      })
    })
    for(const side of [-1,1]){
      b.box(31*side,.245,1.81,23.341,.304,6.308,0xa59782)
      b.box(31*side,3.162,1.81,24.494,.268,6.546,0x5e7985)
      for(let j=-2;j<=2;j++){
        const x=31*side+5.381*j
        b.box(x,1.678,4.429,.133,2.835,.196,iron)
        b.beam([x,1.823,4.429],[x,3.08,-.781],.173,iron)
        b.box(x,3.362,1.81,3.771,.186,4.71,0x374e6a)
        b.box(x,3.01,1.629,.419,.128,4.35,0xfff3c5,-.78)
      }
    }
  })
  for(const k of [-1,1]){
    stands(b,p,k*31,y+.404,rear+2.419,30,true)
    p.lamp(k*7.96,y+.155,rear)
    for(let j=0;j<8;j++)p.person(k*(10.288+j*3.412),y+.157,rear-3.137+Math.sin(j),k*j*.743)
  }
  wayfinding(b,p,-13.162,y+.161,rear+2.67,'←  Fietspunt','Station   ·   Martelarenplein')
  wayfinding(b,p,13.484,y+.158,rear+2.67,'Centrum   →','Bibliotheek   ·   KU Leuven')
  // The original canopy faces the trains. Add arches and a clock on the
  // street elevation as well, especially visible from the monument.
  b.at(0,y,-35.922,Math.PI,()=>{
    for(const x of [-6.3,0,6.3])gothic(b,x,6.347,.118,4.73,9.677,0xf6dbaa,.55)
    b.face([-10.38,16.32,.211],[0,20.24,.211],[10.38,16.32,.211],null,0xa95d3e)
    clock(b,0,17.577,.338,1.416,p)
    for(const k of [-1,1]){
      for(const u of [3.137,9.441])b.box(k*u,7.951,.22,.608,15.62,.707,0xe8c894)
      for(let i=0;i<6;i++){
        const x=k*(12.748+4.3*i)
        for(const h of [2.478,6.393])gothic(b,x,h,-1.217,1.963,2.62,0xf8ddb9,.49+.26*(i%2))
        b.box(x-k*2.032,4.787,-1.24,.446,9.54,.272,0xd98959)
      }
      b.box(k*23.459,4.776,-1.198,26.416,.279,.276,0xe8c894)
    }
    b.box(0,4.056,1.325,18.9,.269,2.779,0x45585c)
    for(let j=-2;j<=2;j++){
      b.box(j*4.431,2.122,2.041,.2,3.991,.186,iron)
      b.box(j*4.431,3.836,1.111,2.226,.136,.268,0xffebaf,-.732)
    }
  })
}

