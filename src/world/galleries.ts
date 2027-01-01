import type {Station} from '../core/network.ts'
import {hallNote} from '../core/concourse.ts'
import {publicPassage} from '../core/fixtures.ts'
import type {Batch,Pt} from './kit.ts'
import {placard} from './kit.ts'
import {sign} from './hubDetails.ts'
import {clock} from './architecture.ts'
import {person,type Props} from './props.ts'

const white=0xf0f0ea,stone=0xd6d1bd,ivory=0xf3eee0,light=0xfff2cf,iron=0x39515e,steel=0x849497
const teal=0x20716b,brick=0xa25d3e,blue=0x103971,pi=Math.PI,sides=[-1,1]

// Small viaducts have retaining walls. Larger platforms can share a
// transverse shopping street. An unstaffed halt never gets retail units.
export const shopping=(s:Station)=>publicPassage(s)&&s.deck===2&&
  (s.rank>=2||s.lanes.length>2||s.code==='ASDZ'||s.code==='ALM'||s.code==='TB')&&s.code!=='HLM'
function ticketPair(b:Batch,p:Props,s:Station,x:number,y:number,z:number,side:number){
  const de=s.language==='de',be=s.country==='BE'
  const paint=de?0xb9313c:be?0x036799:0xffc321
  b.at(x,y,z,side*pi/2,()=>{
    for(const k of sides){
      b.box(k*.654,1.097,0,1.231,2.18,.667,paint)
      b.box(k*.654,1.451,.361,.981,.649,.113,iron)
      b.box(k*.654,1.469,.426,.843,.492,.026,0x9dced1,-.239)
      b.box(k*.654,.902,.428,.896,.24,.256,steel)
      b.box(k*.654,.695,.341,.583,.098,.069,iron)
    }
  })
  p.person(x-side*1.031,y,z+.663,-side*pi/2)
}

function sideWall(s:Station,b:Batch,p:Props,y:number,r:number,h:number){
  const de=s.language==='de',be=s.country==='BE',hlm=s.code==='HLM'
  const hb=de&&s.code.startsWith('DA'),xs=s.deck===1?9.166:11.726
  const stripe=de?hb?0x2f805f:s.code.startsWith('DB')?0x976636:blue:be?0x126296:hlm?teal:0x285985
  const background=hb||hlm?0xcebea3:de?0xc6c7bd:be?0x9ca5a3:0xd9d9ca
  const depth=r*2-.206
  const n=Math.ceil(depth/(hlm?1.245:2.668))
  for(const k of sides){
    const x=k*xs
    b.box(x+.274*k,y+.5*h,0,.667,h,depth,iron)
    b.box(x,y+.54*h,0,.245,.846*h,depth,background)
    b.box(x-.102*k,y+.614,0,.181,.71,depth,stripe)
    b.box(x-.106*k,y+2.918,0,.131,.52,depth,stripe)
    // Colour bands and glazed ceramic lozenges run along the passage
    // rather than wallpapering an inaccessible side of the embankment.
    for(let j=0;j<n;j++){
      const v=-r+.103+(j+.5)*depth/n,u=x-.146*k
      b.box(u,y+.5*h,v,.053,h,.047,0x878b82)
      if(hlm||j%3===0)for(const a of sides){
        b.beam([u,y+2.976,v+a*.264],[u,y+3.157,v],.072,0xe8cab3)
        b.beam([u,y+2.976,v+a*.264],[u,y+2.797,v],.072,0xe8cab3)
      }
    }
    if(hlm||hb){
      for(let j=0;j<6;j++)b.box(x-k*.133,y+1.198+.255*j,0,.047,.029,depth,0x9a927d)
    }
    const boardX=x-k*.241
    if(s===s.main)sign(b,p,s.name,boardX,y+1.951,k*.413,Math.min(r*1.469,s.name.length*.43+1.947,10.353),
      1.043,k*pi/2,stripe)
    if(k>0)ticketPair(b,p,s,k*(xs-.694),y,r*.677,k)
    if(k<0)for(let j=0;j<2;j++){
      const v=(j?-.687:.672)*r
      b.box(x-k*.702,y+.504,v,.716,.143,2.451,0x916348)
      b.box(x-k*.399,y+.921,v,.166,.883,2.524,0xa67554)
      for(const t of sides)b.box(x-k*.596,y+.257,v+t*.858,.267,.478,.097,steel)
    }
    const path=xs-2.58
    b.slab(path*k,y+.014,0,.173,depth,de?0xe6e2d2:0xd3c598)
    for(let i=0;i<4;i++){
      const id=(i+(de?1:2))%6
      const x=i%2?path-.017:path+.507
      p.animate('person'+id,()=>person(id),-r+.244,r-.244,k*x,y+.018,pi/2,k*(i%2?.913:-1.232),i*4.829,.018,true)
    }
  }
}

// Arch bays go over the side aisles, clear of the stair and lift line.
function arcade(s:Station,b:Batch,y:number,r:number,h:number){
  const warm=s.code==='BD'||s.code==='DHB',green=s.code==='HLM'
  const stonework=warm?brick:green?0x216660:0xc4a777
  const n=Math.max(2,Math.ceil((r*2-1)/6.87))
  for(const k of sides){
    const x=(s.deck===1?8.423:10.681)*k
    for(let j=0;j<=n;j++){
      const v=(2*j/n-1)*(r-.456)
      b.box(x,y+1.306,v,.513,2.608,.441,stonework)
      b.box(x,y+.274,v,.711,.526,.682,iron)
      b.box(x,y+2.365,v,.699,.231,.652,stone)
      if(warm)for(let t=2;t<10;t++)b.box(x,y+.226*t,v,.534,.021,.449,0x77412d)
      if(j===n)break
      const point=(i:number):Pt=>[x,y+2.522+(h-3.086)*Math.sin(i*pi/10),v+(r-.456)*(1-Math.cos(i*pi/10))/n]
      for(let t=0;t<10;t++)b.beam(point(t),point(t+1),.297,t===4||t===5?ivory:stonework,.447)
      b.beam([x,y+h-.469,v],[x-2.411*k,y+h-.399,v],.216,stonework,.316)
    }
  }
}

export function interior(s:Station,b:Batch,p:Props,y:number,r:number){
  const code=s.code
  if(code==='RTD'||!publicPassage(s))return
  const h=s.y-1.145-y,d=2*r-.169
  const [style,,place]=hallNote(s)
  const tile=style==='tile',warm=style==='wood'
  const arch=style==='arcade'||code==='HLM',metal=style==='truss'||style==='diamond'
  const market=style==='passage',small=s.deck===1,shop=shopping(s),glass=style==='glass'
  const dom=code==='DKK',gent=code==='BFGSP',brux=code==='BFBMZ'
  const step=tile?2.624:metal?3.67:market?4.025:4.819
  const n=Math.ceil(d/step),pitch=d/n,top=y+h-.438
  const color=code==='EHV'?0x278a70:code==='DEE'?0x197494:code==='GV'?0x98493a:code==='HLM'?0x195952:0x3c6682
  const width=small?8.951:11.955
  if(!shop)sideWall(s,b,p,y,r,h)
  if(arch)arcade(s,b,y,r,h)
  for(const k of sides){
    const x=k*(width+4.961)/2
    b.slab(x,y+.007,0,width-4.948,d,arch?0xd1b698:tile?0xcccfc8:dom?0xcabfab:0xc4c3b8)
    for(let i=0;i<n;i++){
      const z=(i+.5)*pitch-d/2,l=z-pitch*.5,t=z+pitch*.5
      if(arch){
        b.box(x,top-.074,z,width-4.966,.159,pitch-.037,code==='HLM'?0xd7ba91:0xc3ac8c)
        for(let a=0;a<4;a++)b.box(x,top-.176,z+(a-1.5)*.324,.076,.092,.074,light,-1.28)
        b.box(x,top-.159,l,width-4.978,.171,.138,0x664638)
        b.slab(x,y+.021,l,width-4.978,.094,0x9b7859)
      }else if(warm){
        for(let a=-3;a<=3;a++){
          const u=x+a*(width-5.18)/7
          b.box(u,top-.151,z,.237,.318,pitch-.052,a===0?light:code==='ALM'?0xa16943:0xbf8755,a===0?-1.427:0)
        }
        if(code==='TB'&&i%2===0)b.beam([x+k*2,top-.239,l],[x-k*2,top-.239,t],.122,ivory)
      }else if(metal){
        const truss=code==='LEDN'||gent?ivory:code==='DEDO'?0x91bcbc:iron
        const post=11.077*k
        if(i%2===0){
          if(gent){
            b.cylinder(post,y+1.128,z,.212,2.248,white,.301,10)
            for(const a of sides)for(const j of sides)b.beam([post,y+2.106,z],[post+a*1.754,top,z+j*1.762],.238,truss)
          }else{
            b.box(post,y+h*.474,z,.246,h*.951,.29,truss)
            for(const a of sides)b.beam([post,y+2.062,z],[post-1.214*k,top,z+a*2.38],.225,truss)
          }
        }
        b.beam([k*5.37,top+.019,l],[k*10.932,top-.254,t],.123,truss)
        b.beam([k*10.932,top-.254,l],[k*5.37,top+.019,t],.126,truss)
        b.box(x,top+.053,l,width-4.927,.171,.138,truss)
        b.box(9.867*k,top-.12,z,.096,.152,pitch-.144,light,-1.35)
        if(code==='DEDO')b.box(x,top+.167,z,width-5.027,.131,pitch-.127,i%2?0xc2d9d9:0x83a4b8,-.16)
      }else if(tile||glass){
        const tint=dom?0x817762:glass?0x77a7b0:color
        for(let j=0;j<3;j++){
          const u=k*(5.281+(j+.5)*(width-5.281)/3)
          b.box(u,top-.063,z,(width-5.336)/3-.049,.161,pitch-.047,j===1&&i%2===0?tint:ivory,j===1&&i%2===0?-.181:-.089)
          if(j!==1)b.box(u,top-.191,z,.18,.064,pitch-.422,light,-1.1)
        }
        if(shop&&i%2===0){
          const u=k*11.181
          b.cylinder(u,y+h*.457,z,.252,h*.939,dom?0xc7ab7c:stone,.263,10)
          for(const v of [.479,2.77])b.cylinder(u,y+v,z,.275,.186,tint,.279,10)
          b.cylinder(u,top-.23,z,.333,.577,ivory,.591,10)
        }
        b.slab(x,y+.022,z,width-5.061,.029,steel)
        if(dom)b.slab(6.377*k,y+.023,z,.137,pitch-.081,0xb99459)
      }else if(market){
        b.box(x,top-.04,z,width-5.113,.141,pitch-.076,brux?0xd6d9d9:0xd4c2b1)
        for(const a of sides){
          b.beam([x+1.405*a,top-.143,l],[x,top-.143,z],.146,light,.119,-1.17)
          b.beam([x,top-.143,z],[x+1.405*a,top-.143,t],.146,light,.119,-1.17)
        }
        b.slab(x,y+.023,z,width-5.374,.168,brux?0x8497a5:0x967663)
      }else{
        b.box(x,top+.038,z,width-5.047,.143,pitch-.032,i%3===1?0xa5b1af:0xc9c6ba)
        b.box(x,top-.053,l,width-5.087,.077,.118,steel)
      }
    }
    if(warm||market||arch||glass){
      b.box(5.116*k,top-.242,0,.15,.377,d,arch?0x77543b:market?brux?0x842739:0x865e3f:steel)
      b.box(5.116*k,top-.445,0,.154,.055,d,light,-1.183)
    }
    if(market||tile||glass||arch)b.slab(5.482*k,y+.018,0,.183,d,dom?0x866a47:color)
  }
  if(s!==s.main||small)return
  const board=code==='DHH'||brux||dom||code==='BFBN'||code==='LEDN'
  if(board&&p.departures){
    const x=10.353,v=-r*.297
    b.box(x,y+1.931,v,.362,2.348,5.862,blue)
    placard(p.root,p.departures,x-.192,y+1.931,v,5.708,2.142,pi/2)
    for(const k of sides)b.box(x,y+.392,v+2.221*k,.142,.79,.183,steel)
    clock(b,-5.257,y+2.932,v,.49,p)
    b.box(-5.257,top-.36,v,.089,.917,.082,iron)
  }
  if(place!==s.name){
    const a=brux?'Eurostar   ·   International':place.split('↔').at(-1)!.trim()
    const v=r-2.191
    sign(b,p,'↑   '+a,7.916,y+2.943,v,6.008,.714,pi,brux?0x682039:dom?0x28353a:blue)
    for(const k of sides)b.box(7.916+k*2.459,(y+3.294+top)*.5,v,.069,top-y-3.25,.084,iron)
  }
}
