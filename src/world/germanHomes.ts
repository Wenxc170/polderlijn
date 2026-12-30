import { Batch, type Pt } from './kit.ts'
import type { Region } from './geography.ts'
import { Rng } from '../core/math.ts'

// Each silhouette retains its ridge height, eaves and footprint at all
// three detail levels. The small atlas model uses the regional palette.
const forms=['ziegel','gründerzeit','fachwerk','alpen','schwarzwald','platte','siedlung','villa',
  'reet','speicher','erker','werkstatt'] as const
type Form=typeof forms[number]
export const germanVariants=4
export const germanCount=forms.length*germanVariants
export const workshop=(index:number)=>forms.indexOf('werkstatt')*germanVariants+(index%germanVariants)
export function styleDE(reg:Region,city:boolean,variant:number,state=''){
  const north=reg==='deCoast'||['SH','HH','HB','MV'].includes(state)
  const ruhr=reg==='ruhr'||state==='NW'
  const east=reg==='berlin'||reg==='elbe'||['BB','BE','ST','SN'].includes(state)
  function select():Form{
    if(reg==='harz'&&variant%5)return 'fachwerk'
    if(reg==='alps'&&variant%5!==0)return 'alpen'
    if(reg==='black'&&variant%4)return 'schwarzwald'
    if(city){
      if(north){
        if(variant%(state==='HH'?3:state==='HB'?5:9)===0)return 'speicher'
        return variant%4?'ziegel':'gründerzeit'
      }
      if(ruhr&&variant%3&&reg!=='rhein')return 'siedlung'
      if(east&&variant%5===0)return 'platte'
      return variant%(east?2:4)===0?'erker':'gründerzeit'
    }
    if(north)return variant%(reg==='deCoast'?5:3)<(reg==='deCoast'?3:1)?'reet':'ziegel'
    if(reg==='bayern'&&variant%3)return state==='BW'&&variant%2?'fachwerk':'alpen'
    if(reg==='forest'&&variant%4||reg==='rhein'&&(variant&1))return 'fachwerk'
    if(ruhr&&variant%4)return 'siedlung'
    if(east)return (['ziegel','fachwerk','siedlung','villa','villa','villa'] as const)[variant%6]
    return reg==='plain'&&variant%3?'ziegel':'villa'
  }
  // Gallery variants are also drawn from multiples of 2, 3, 4 and 5.
  // Permute the paint index separately to avoid identical rows of roofs.
  const paint=Math.floor(variant/10)%germanVariants
  return forms.indexOf(select())*germanVariants+paint
}

// Both the one-draw approach model and the walkable neighbourhood
// derive a plot from its address. Streaming order never repaints a street.
export function germanLot(reg:Region,code:string,state:string,city:boolean,i:number,z:number,angle:number,front:boolean,inner:boolean,commuter=false){
  const r=new Rng(code+'/'+i+'/'+(front?'F':'R')+(inner?'1':'2'))
  const variant=r.int(0,39)
  // Suburban terraces occur in small groups. A rural halt in the same
  // state should not inherit the six-storey slabs of the nearest city.
  const dense=commuter&&new Rng(code+'/row/'+front+'/'+Math.floor(i/3)).chance(.43)
  const key=styleDE(reg,city||dense,variant,state)
  const tall=city&&(state==='BE'||state==='NW'||code==='DFF'||code==='DMH')
  const glass=tall&&r.chance(state==='BE'?.212:.172)?(front?r.int(3,5):r.int(4,8)):0
  const height=front?r.range(.741,.993):r.range(.875,1.136)
  const turn=!city&&key>=8&&key<32&&(key>>2)!==5&&r.chance(.274)
  const shift=city?0:r.range(-.997,.997)
  const setback=city?0:(front?r.range(-4.071,2.491):-r.range(-.24,4.773))
  return {key,height,glass,shift,turn,z:z+setback,angle:turn?angle+Math.PI/2:angle,seed:r.int(1,0x7fffffff)}
}
export const thatched=(key:number)=>forms[Math.floor(key/germanVariants)]==='reet'

// Also used to meet a path to the actual doorstep, even on a gable-end lot.
export function facade(key:number){
  const form=forms[Math.floor(key/germanVariants)]
  const reet=form==='reet',storage=form==='speicher',bay=form==='erker',urban=form==='gründerzeit'||bay
  const workers=form==='siedlung',slab=form==='platte'
  const w=urban||slab||form==='ziegel'||storage||reet?13.566:workers?12.98:10.831
  const d=form==='schwarzwald'?10.19:reet?8.402:urban||storage?11.072:9.51
  const count=reet||storage||urban?5:slab||workers?6:4
  const door=reet||bay||storage||key%2?2:1
  return {w,d,count,door,entry:(door+.5-count*.5)*(w-.745)/count}
}

const brick=[0x8d412e,0xa84b32,0xa55839,0xb16745]
const pastel=[0xe5cb9d,0xe5d7b6,0xb3bfae,0xdba997]
const cream=0xf0e5c8,iron=0x3d5057,oak=0x613e2c,shadow=0x364750
const pi=Math.PI
function roof(b:Batch,w:number,d:number,h:number,rise:number,hip:number,tone:number,wall:number,far:boolean){
  const bevel=Math.min(w*.43,hip),top=h+rise
  const x=w*.5,z=d*.5,ridge=x-bevel
  for(const k of [-1,1]){
    b.face([-x,h,k*z],[x,h,k*z],[ridge,top,0],[-ridge,top,0],tone)
    b.face([k*x,h,-z],[k*x,h,z],[k*ridge,top,0],null,bevel?tone:wall)
    if(!far)b.box(0,h-.112,k*z,w+.107,.215,.198,0x4a4240)
  }
  if(!far)b.box(0,top,0,2*ridge+.163,.194,.24,tone)
}
function solar(b:Batch,x:number,y:number,z:number,slope:number,w:number){
  const point=(a:number,d:number):Pt=>[x+a,y-d*slope,z+d]
  b.face(point(-w,0),point(w,0),point(w,2.18),point(-w,2.18),0x2d4762,.012)
  for(let j=0;j<=6;j++)b.beam(point(j*w/3-w,0),point(j*w/3-w,2.18),.049,0x94aab2)
  for(let j=0;j<3;j++)b.beam(point(-w,1.09*j),point(w,1.09*j),.046,0x94aab2)
}

// North Frisian house. The broad, low thatch has a second ridge
// over the entrance. Its gable extends out past the long eave.
function friesengiebel(b:Batch,h:number,d:number,id:number,col:number,tone:number,far:boolean,mid:boolean){
  const z=d*.5+1.227,peak=h+3.353,w=1.893,green=id%2?0x255643:0x31576d
  b.box(0,h/2,z-.754,w*2,h,1.508,col)
  b.face([-w,h,z],[w,h,z],[0,peak,z],null,col)
  for(const k of [-1,1]){
    const x=k*2.046
    b.face([x,h-.141,z+.175],[x,h-.141,z-4.675],[0,peak+.176,z-4.675],[0,peak+.176,z+.175],tone)
    if(!far)b.beam([x,h-.141,z+.175],[0,peak+.176,z+.175],.206,cream)
  }
  b.panel(0,1.441,z+.029,1.986,2.903,cream)
  b.panel(0,1.265,z+.057,1.591,2.527,green)
  if(far)return
  b.panel(0,h+.956,z+.042,1.296,1.69,cream)
  b.panel(0,h+.963,z+.065,.994,1.426,shadow,.69)
  if(mid)return
  for(const k of [-1,1])b.panel(k*.37,1.857,z+.089,.532,1.039,0x84a098,.263)
  b.panel(0,h+.962,z+.079,.083,1.427,cream)
  b.panel(0,h+1.065,z+.081,1.116,.091,cream)
  b.box(0,.112,z+.282,2.197,.226,.649,0x85847e)
}

// Hamburger Speicher: hoist beam and loading doors one above another.
// Stepped brickwork is visible from the train long before its windows.
function speicher(b:Batch,h:number,w:number,d:number,layers:number,height:number,wall:number,far:boolean,mid:boolean){
  const cap=0x68382e
  for(const k of [-1,1])b.at(0,0,k*d*.5,k>0?0:pi,()=>{
    for(let j=0;j<5;j++){
      const span=w-j*2.575
      b.box(0,h+j*1.049+.488,.032,span,1.131,.428,wall)
      if(!far)b.box(0,h+(j+1)*1.049,.041,span+.111,.182,.606,cap)
    }
    b.box(0,h+2.723,.197,3.644,5.832,.714,wall)
    b.panel(0,h+1.635,.568,2.156,2.697,shadow)
    b.box(0,h+3.967,1.228,.344,.379,2.366,iron)
    if(far)return
    for(const s of [-1,1])for(const u of [1.547,4.072,6.447]){
      b.box(s*u,h*.5,.088,.461,h,.385,wall)
      if(!mid)b.box(s*u,h+.344,.119,.636,.787,.651,cap)
    }
    for(let j=0;j<layers;j++){
      const y=.64+j*height
      b.panel(0,y+1.262,.287,2.373,2.762,0x273c3b,j%3===1?.247:.02)
      if(!mid){
        b.panel(0,y+1.325,.305,.079,2.691,0x7c9480)
        b.panel(0,y+2.311,.309,2.379,.066,0x7c9480)
        b.box(0,y+.044,.379,2.83,.167,.976,cap)
        b.box(0,y+.968,.802,2.153,.09,.095,iron)
        for(const s of [-1,1])b.box(s*1.022,y+.496,.802,.091,.989,.095,iron)
      }
    }
    if(!mid){
      b.beam([0,h+2.56,.548],[0,h+3.958,1.933],.17,iron)
      b.box(0,h+2.57,2.205,.051,2.701,.061,iron)
      b.box(0,h+1.21,2.205,.267,.329,.203,iron)
    }
  })
}

// Upper-storey projecting bay and broken-slope slate roof. Retain the
// silhouette at long range, and resolve the pilasters on approach.
function erker(b:Batch,h:number,w:number,d:number,levels:number,step:number,wall:number,tone:number,far:boolean,mid:boolean){
  const a=w*.5,y=h+2.694,z=d*.5+.279
  for(const s of [-1,1]){
    const p=z*s,q=(z-1.085)*s
    b.face([-a,h,p],[a,h,p],[a,y,q],[-a,y,q],tone)
    b.face([-a,y,q],[a,y,q],[a,h+3.961,0],[-a,h+3.961,0],tone)
    b.face([a*s,h,-z],[a*s,h,z],[a*s,y,z-1.085],[a*s,y,1.085-z],wall)
    b.face([a*s,y,1.085-z],[a*s,y,z-1.085],[a*s,h+3.961,0],null,wall)
    b.box(0,h-.175,p,w,.373,.468,cream)
    b.at(0,0,p,s>0?0:pi,()=>{
      const bottom=step+.625
      b.box(0,(h+bottom)/2,.336,3.267,h-bottom,1.596,wall)
      b.box(0,h+.113,.586,3.764,.45,1.696,cream)
      b.box(0,h+.408,.586,3.518,.187,1.574,tone)
      for(let j=1;j<levels;j++){
        const f=j*step+.629
        b.panel(0,f+1.528,1.165,2.514,2.105,shadow,j%3?.04:.512)
        if(far)continue
        b.box(0,f+.097,.654,3.61,.281,1.361,cream)
        for(const k of [-1,1]){
          b.panel(k*.462,f+1.527,1.198,.122,2.108,cream)
          if(!mid)b.box(k*1.462,f+1.887,1.152,.267,3.117,.186,cream)
        }
        if(!mid)b.panel(0,f+1.978,1.201,2.517,.107,cream)
      }
      if(!far)for(const k of [-1,1]){
        b.beam([k*1.307,bottom-.826,-.184],[k*1.307,bottom,.935],.262,cream)
        b.box(k*3.714,h+1.197,-.337,1.814,1.982,1.011,wall)
        b.panel(k*3.714,h+1.239,.189,1.374,1.664,shadow,.119)
        b.box(k*3.714,h+2.249,-.478,2.083,.231,1.475,tone)
      }
    })
  }
}

// A small Gewerbehof. The loading bays face the access road. Keep the
// footprint inside one address, so shared workshops never straddle a turn.
function werkstatt(b:Batch,id:number,far:boolean,mid:boolean){
  const paint=[0xa14b37,0x366874,0x807959,0x4c6580][id],h=5.42+.73*(id%2)
  b.box(0,h/2-.31,0,13.52,h+.62,10.44,id===2?0xbb8762:0xc5c4b6,0,false)
  b.box(0,h+.144,0,13.83,.34,10.73,0x60676b)
  b.box(0,h-.51,0,13.62,.87,10.64,paint,0,false)
  for(const side of [-1,1]){
    b.box(side*3.36,h+.44,-.28,1.626,.28,6.85,0x90a8af)
    b.panel(side*3.17,2.03,5.24,4.89,4.092,0x425761)
    if(far)continue
    b.panel(side*3.17,1.96,5.268,4.419,3.922,0x848f90)
    b.panel(side*3.17,2.76,5.284,4.045,.675,0x335260,.472)
    if(mid)continue
    for(let i=-2;i<3;i++)b.panel(side*3.17+i*.797,2.76,5.297,.115,.674,0xc4c5bf)
    for(let i=1;i<7;i++)b.panel(side*3.17,i*.555,5.287,4.419,.043,0x535d5f)
    for(const k of [-1,1]){
      b.box(side*3.17+k*2.434,.48,5.745,.236,1.1,.226,0xf3b934)
      b.box(side*3.17+k*2.434,.62,5.745,.243,.214,.231,0x36444a)
    }
  }
  if(!far){
    b.box(0,h-.934,5.64,12.74,.171,.925,0x586976)
    b.box(0,h-1.041,5.58,11.62,.09,.34,0xffdfad,-.58)
    for(const k of [-1,1])b.panel(0,3.39,k*5.241,1.19,1.27,0xded8bd)
    b.panel(0,3.43,5.27,.841,.861,paint)
  }
  return b
}
export function wohnhaus(key:number,level:boolean|'middle'=false,b=new Batch()){
  const far=level===true,mid=level==='middle'
  const r=new Rng(317*key+71),form=forms[Math.floor(key/germanVariants)],id=key%germanVariants
  if(form==='werkstatt')return werkstatt(b,id,far,mid)
  const hanse=form==='ziegel',alps=form==='alpen',dark=form==='schwarzwald',timber=form==='fachwerk'
  const storage=form==='speicher',bay=form==='erker',reet=form==='reet'
  const urban=form==='gründerzeit'||bay,workers=form==='siedlung',slab=form==='platte',lodge=dark||alps
  const levels=reet?1:storage?4+id%2:slab?5+id%2:urban?4+id%2:workers?2+id%2:hanse?2+id%3:timber?2+id%2:1+id%2
  const height=reet?2.513:urban?3.561:slab?2.897:3.141
  const {w,d,count,door:entrance}=facade(key),h=height*levels+.63
  const col=reet&&id===2?0xf3e7d1:storage||reet||hanse||workers&&id%2===0?brick[id]:timber?[0xfaefcc,0xe6cd9e,0xfae7c7,0xeedaae][id]:lodge?0xf4e6cc:slab?[0xe3d7bd,0xb9c3bb,0xd1cdb6,0xe6d5cb][id]:pastel[id]
  const shade=reet?[0x826a50,0x766049,0x8f775a,0x7a6754][id]:storage||bay?[0x4b5054,0x76524a,0x444d52,0x65453e][id]:
    timber?0x61422d:dark?[0x503d32,0x5c493e,0x6d4d34,0x6a5247][id]:slab?0x787d78:r.pick([0x8c4938,0xa3482c,0x5d5351,0x454e57])
  const edge=timber?[0x513328,0x7c3625,0x4a3b32,0x5d3930][id]:hanse?0x7d3b2c:alps||dark?oak:cream
  const rise=reet?4.735:storage?4.737:dark?5.942:alps?2.892:timber?5.09:hanse?4.31:urban?3.462:3.97
  const extend=reet?.863:dark?1.697:alps?1.179:workers?.49:.382
  const rw=w+(reet?1.29:lodge?2.412:.261),rd=d+2*extend
  b.box(0,h*.5-.276,0,w,h+.552,d,col,0,false)
  if(storage){
    b.at(0,0,0,pi*.5,()=>roof(b,d+.168,w+.303,h,rise,0,shade,col,far||mid))
    speicher(b,h,w,d,levels,height,col,far,mid)
  }else if(bay)erker(b,h,w,d,levels,height,col,shade,far,mid)
  else if(slab){
    b.box(0,h+.14,0,w+.371,.337,d+.382,shade)
    b.box(-1,h+.651,.226,4.599,1.274,2.864,0xbfbca3)
  }else{
    roof(b,rw,rd,h,rise,reet?2.537:dark?3.531:workers?2.321:urban&&id>1?2.81:0,shade,col,far||mid)
    if(reet){
      friesengiebel(b,h,d,id,col,shade,far,mid)
      for(const k of [-1,1])b.box(0,h-.082,k*rd*.499,rw,.361,.369,shade)
    }
    if(!far){
      b.box(w*.271,h+rise*.644,-1.591,.92,rise*.879,.942,hanse?0x834626:0x8b6651)
      if(!mid&&(form==='villa'||workers||alps)&&id>=2)solar(b,-1.437,h+rise+.09-rise*2.7/rd,1.35,rise*2/rd,2.872)
      if(urban||hanse)for(const k of [-1,1])for(const s of [-1,1]){
        const x=k*w*.253,z=s*rd*.328
          if(mid)b.panel(x,h+1.48,z+1.146*s,1.992,1.56,col)
          else b.box(x,h+1.48,z,1.992,1.56,2.306,col)
        b.panel(x,h+1.525,z+s*1.159,1.462,1.189,shadow,.262)
          if(!mid)b.box(x,h+2.313,z,2.325,.226,2.584,shade)
      }
    }
  }
  for(const k of [-1,1]){
    const z=k*d/2
    if(far){
      b.panel(0,h*.5,z+k*.112,w*.817,h-.91,col)
      for(let j=0;j<levels;j++){
        for(const s of [-1,1])b.panel(s*w*.242,.62+(j+.427)*height,z+k*.156,w*.367,1.407,lodge||timber?edge:0x4c5156,r.chance(.56)?.325:0)
        if(timber||lodge)b.panel(0,.554+j*height,z+k*.194,w,.276,edge)
      }
      continue
    }
    b.at(0,0,z,k>0?0:pi,()=>{
      if(mid)b.panel(0,.345,.023,w,.723,0x8f8074)
      else b.box(0,.345,.023,w,.723,.211,0x8f8074)
      if(urban&&!mid)for(const s of [-1,1])b.box(s*(w*.5-.277),h*.5,.03,.46,h,.36,cream)
      const step=(w-.745)/count
      for(let j=0;j<levels;j++){
        const y=.642+j*height
        const bal=j>0&&(lodge||slab&&j<5||urban&&id===3&&j<3)
        if(!slab&&!reet){
          if(mid)b.panel(0,y+height-.101,.077,w,.227,edge)
          else b.box(0,y+height-.101,.077,w,.227,.198,edge)
        }
        for(let i=0;i<count;i++){
          const x=(i+.5-count/2)*step
          if(i===2&&(reet&&k===1||storage||bay&&j>0))continue
          const door=j===0&&i===entrance,width=reet?1.15:storage?1.43:workers?1.381:urban?1.496:1.281
          if(door){
            if(mid){b.panel(x,1.43,.117,1.602,2.834,0x3c4540);continue}
            b.box(x,1.43,.051,1.602,2.834,.233,0x3c4540)
            b.panel(x,1.915,.188,1.136,1.306,0x365b65,.204)
            b.box(x,2.886,.476,1.896,.126,1.049,edge)
            b.box(x,.109,.538,1.776,.302,.711,0xa49e92)
            continue
          }
          if(reet||timber||urban||hanse||storage)b.panel(x,y+1.504,.037,width+.267,2.153,timber?edge:storage?0x712f26:cream)
          if(reet||timber||lodge)for(const s of [-1,1])b.panel(x+s*.878,y+1.466,.092,.351,1.762,lodge?0x375040:0x386567)
          b.panel(x,y+1.513,.067,width,urban?1.996:1.84,shadow,r.chance(.36)?r.range(.341,.937):.011)
          if(mid)continue
          b.panel(x,y+1.51,.101,.083,1.932,cream)
          if(!slab)b.panel(x,y+1.942,.109,width,.083,cream)
          if(!bal)b.box(x,y+.536,.146,width+.271,.121,.285,cream)
          if(storage)b.box(x,y+2.667,.067,width+.411,.161,.236,0xc4906e)
          else if(urban&&j===0){
            b.box(x,y+2.841,.284,width+.544,.361,.612,id%2?0x97614f:0x295949)
          }else if(urban||hanse)b.box(x,y+2.566,.107,width+.348,.146,.306,cream)
        }
        if(slab)b.panel(0,y+height,.119,w,.428,id%2?0x7c989b:0xbf8b5d)
        if(mid){
          if(bal)b.panel(slab?2.016:0,y+.866,1.31,lodge?w-.412:slab?5.756:3.896,.947,lodge?0x895638:slab?0xdbd5cb:iron)
          if(timber)for(let i=-2;i<=2;i++)b.panel(i*step,y+height*.5,.168,.217,height,edge)
          continue
        }
        if(bal){
          const span=lodge?w-.412:slab?5.756:3.896,u=slab?2.016:0
          b.box(u,y+.141,.654,span,.189,1.44,lodge?oak:0xa49e92)
          b.box(u,y+.893,1.302,span,.831,.114,lodge?0x895638:slab?0xdbd5cb:iron)
          b.box(u,y+1.376,1.286,span+.108,.116,.185,edge)
          if(lodge){
            for(let i=-9;i<=9;i++)b.box(i*.512,y+.856,1.385,.31,.893,.098,oak)
            for(const s of [-1,1]){
              b.box(3.326*s,y+1.282,1.564,1.911,.354,.339,0x56773e)
              b.box(3.326*s,y+1.473,1.66,1.859,.198,.313,id%2?0xd84041:0xe27465)
            }
          }
        }
        if(timber){
          for(let i=-2;i<=2;i++)b.box(i*step,y+height*.5,.068,.217,height,.217,edge)
          for(let i=0;i<4;i++){
            const x=(i-2)*step
            b.beam([x,y,.172],[x+step,y+.798,.172],.132,edge)
            b.beam([x,y+.798,.17],[x+step,y,.17],.132,edge)
          }
        }
      }
    })
    // The end walls are often what a train passenger sees.
    b.at(k*(w*.5+.036),0,0,-k*pi/2,()=>{
      for(let j=0;j<levels;j++)for(const side of [-1,1]){
        b.panel(side*2.204,2.086+j*height,.015,1.592,1.836,shadow,r.chance(.45)?.418:.028)
        if(!mid)b.panel(side*2.204,2.086+j*height,.071,.116,1.92,cream)
      }
      if((timber||alps)&&!mid){
        for(let i=-2;i<=2;i++){
          const t=rise*(1-Math.abs(i)*.302)
          b.box(i*1.55,h+t*.5,.114,.189,t,.17,edge)
        }
        for(const s of [-1,1])b.beam([s*d*.486,h+.131,.171],[0,h+rise,.171],.215,edge)
      }
    })
  }
  return b
}
