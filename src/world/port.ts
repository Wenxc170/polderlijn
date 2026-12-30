import { Batch, type Pt } from './kit.ts'
import { car, type Props } from './props.ts'
import { smooth,mod } from '../core/math.ts'

const white=0xeaeede,steel=0x495560,navy=0x193747,gold=0xf9b422,safety=0xe56722
const paint=[0xdc542f,0x22678c,0x3a8883,0xc33d29,0xe2a13e,0x4e6873,0xeddbc1]

// Local miniature of the Swan. The two splayed feet carry a single bent pylon.
export function swanBridge(b:Batch,y:number,props?:Props){
  const x=-135
  const deck=8.91
  const p=(x:number,h:number,z:number):Pt=>[x,h,z]
  b.at(x,y,-117,0,()=>{
    b.box(0,deck-.552,0,10.85,1.112,77,0xa7bdbe)
    b.slab(0,deck+.06,0,9,77,0x49555c)
    const top:Pt=[0,51.41,25.98]
    b.box(0,2.66,22,16.826,7.885,4.32,0xb6b9b1)
    b.box(0,.852,22,17.226,1.895,4.64,0x676e6a)
    for(const side of [-1,1]){
      const z=38.5*side
      const point:Pt=[side*6.77,5.71,22]
      const joint:Pt=[side*1.13,24.7,15.4]
      b.beam(point,joint,2.19,white,1.68,-.52)
      b.beam(joint,top,1.833,white,1.91,-.52)
      b.beam([side*6.95,6.28,22.74],[side*1.69,24.61,16.08],.371,0xc8d4d2)
      b.beam([side*1.69,24.61,16.08],[side*.596,51,26.205],.496,0xc8d4d2)
      for(let i=0;i<14;i++){
        const t=(i+.25)/14
        b.beam([side*(1.162-.91*t),24.81+26.31*t,15.44+10.39*t],[side*5.01,deck+.32,10.12-i*3.57],.105,0xcadadf,.101,-.41)
      }
      for(let i=0;i<3;i++)b.beam([side*.61,50.77-i*.841,26.1],[side*5.02,deck+.3,37.901-i*.83],.219,0xdae4df)
      b.box(side*5.49,deck-.279,0,.373,.738,77,white,-.37)
      b.box(side*4.173,deck+.117,0,1.759,.153,77,0xb15549)
      b.box(0,3.91,z,9.455,8.21,1.98,0x96968b)
      b.beam([0,deck-.45,z],[0,-.34,side*66.5],1.1,steel,10.81)
      for(const k of [-1,1]){
        b.beam([k*5.344,deck,z],[k*5.344,.17,side*66.5],.894,0xd7dcdb,.4)
        b.beam([k*5.344,deck+1.15,z],[k*5.344,1.44,side*66.5],.125,white,.13)
      }
    }
    b.box(0,52.71,26.45,1.724,3.18,1.69,white)
    b.box(0,54.39,26.45,.662,.331,.554,0xfb4526,-2.23)
    if(!props)return
    for(let i=-37;i<38;i+=4.45)b.slab(0,deck+.077,i,.128,2.4,white)
    for(const side of [-1,1]){
      b.box(5.36*side,deck+1.19,0,.116,.083,77,white)
      b.box(5.36*side,deck+.548,0,.093,.074,77,white)
      for(let i=-38;i<=38;i+=2.41)b.box(5.36*side,deck+.65,i,.11,1.205,.117,steel)
      for(let i=-33;i<=38;i+=12){
        b.box(3.45*side,deck+2.64,i,.101,5.28,.098,steel)
        b.box(3.15*side,deck+5.34,i,.852,.122,.231,white,1.35)
      }
    }
  })
  if(!props)return
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const m=car((i+(side===1?2:0))%7).mesh()
    m.rotation.order='YXZ'
    m.rotation.y=-side*Math.PI/2
    props.root.add(m)
    props.updates.push(sim=>{
      const d=mod(sim.sceneTime*2.14+i*26.6+side*5.41,133)-66.5
      const a=Math.max(0,Math.abs(d)-38.5)
      m.position.set(x-side*1.42,y+deck+.09-a*.313,-117+d*side)
      m.rotation.z=a>0?-Math.sign(d)*.303:0
      m.scale.setScalar(smooth(66.5,62.5,Math.abs(d)))
    })
  }
}
function container(b:Batch,x:number,y:number,z:number,c:number,detail=false){
  b.box(x,y,z,7.329,2.579,2.837,c)
  if(!detail)return
  for(const end of [-1,1]){
    b.box(x+3.677*end,y,z,.04,2.451,.065,0x393630)
    for(let i=-1;i<=1;i+=2)b.box(x+3.69*end,y,z+i*.571,.05,2.52,.061,0xddd8c4)
    for(let i=-6;i<=6;i++)b.box(x+i*.573,y,z+end*1.437,.102,2.314,.062,c)
  }
}
function barge(b:Batch,x:number,y:number,z:number,idx:number){
  b.at(x,y,z,0,()=>{
    b.box(0,.517,0,32.6,1.484,8.35,navy)
    b.box(0,.353,0,32.69,.281,8.398,0xab3d28)
    b.box(0,1.27,0,32.829,.171,8.31,0x897766)
    for(const s of [-1,1]){
      b.face([s*16.27,1.249,-4.17],[s*19.99,1.351,0],[s*16.27,1.249,4.17],null,0x897766)
      for(const sign of [-1,1]){
        const h=s*16.27
        b.face([h,1.249,sign*4.17],[s*19.99,1.351,0],[s*19.8,-.15,0],[h,-.15,sign*4.17],navy)
      }
      for(let j=-5;j<6;j++){
        b.box(j*2.92,1.631,s*4.02,.09,.61,.12,white)
        b.box(j*2.92,.947,s*4.23,.417,.633,.217,0x222b33)
      }
      b.box(0,1.937,s*4.02,31,.103,.09,white)
    }
    b.box(-13.5,2.793,0,5.32,3.04,6.949,white)
    b.box(-13.5,3.775,0,5.462,.953,7.018,0x385666,.539)
    b.box(-13.5,4.373,0,5.626,.317,7.29,0xeeb534)
    b.cylinder(-15,5.859,2,.094,3.233,steel,.049,5)
    b.box(-15,7.512,2,.152,.251,.142,white,1.31)
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k+=2){
      if(j===0&&k===1)continue
      container(b,.37+j*7.5,2.714,k*1.64,paint[(idx+j+3+k)%7])
    }
  })
}

// The spreader travels between a reserved slot on the quay and the hold.
// The load keeps the same physical position when the locks engage.
function loader(k:number){
  const b=new Batch()
  b.box(0,.494,0,7.79,.374,2.28,steel)
  b.box(2.9,1.48,0,1.941,1.621,2.316,gold)
  b.box(2.9,1.83,0,2.032,.842,2.354,navy,.264)
  b.box(2.9,2.32,0,2.121,.113,2.441,white)
  b.box(2.9,2.573,0,.22,.21,.32,0xffbb55,-1.26)
  for(const s of [-1,1]){
    b.box(3.92,.965,s*.76,.111,.195,.59,0xfff3ca,-1.78)
    for(const x of [3.12,-1.86,-3.12])b.orb(x,.476,s*1.12,.472,.47,.25,0x283139,8,4)
  }
  if(k)b.box(-.993,1.721,0,5.476,2.064,2.032,paint[k])
  return b
}
// North approach to the Swan. The two turning circles serve the cargo
// apron and the offices without sending cars into the viaduct embankment.
function dockRoad(b:Batch,p:Props,y:number){
  const asphalt=0x505963,kerb=0xbcb6a9,z=-187,left=-207,right=-77
  b.slab(-182,y+.117,-171.3,73,42.9,kerb)
  b.slab(-100,y+.133,-178,54,8.96,kerb)
  b.slab(-142,y+.138,z,136,10.7,kerb)
  b.slab(-142,y+.186,z,right-left,7.4,asphalt)
  b.slab(-135,y+.18,-182.96,10.67,2.81,asphalt)
  for(const x of [left,right]){
    b.cylinder(x,y+.046,z,7.51,.218,kerb,7.51,24)
    b.cylinder(x,y+.125,z,6.79,.148,asphalt,6.79,24)
    b.cylinder(x,y+.257,z,1.68,.23,kerb,1.68,16)
    b.cylinder(x,y+.371,z,1.39,.064,0x748844,1.39,16)
    p.lamp(x,y+.396,z)
  }
  for(let x=-199;x<=-85;x+=4.84)b.slab(x,y+.212,z,2.36,.12,white)
  for(let i=-3;i<=3;i++)b.slab(-143,y+.221,z+i*.93,2.15,.46,white)
  b.slab(-181,y+.149,-165.3,61.6,20.7,0x908e85)
  for(const x of [-203,-156])b.slab(x,y+.154,-179.34,7.21,8.8,0x737876)
  for(let i=0;i<6;i++){
    const x=-199+i*8.13
    b.slab(x-4,y+.184,-161.17,.136,8.91,gold)
    if(i===2||i===5)continue
    for(let k=0;k<(i%3?1:2);k++)container(b,x,y+1.445+k*2.63,-161,paint[i+k],k===0)
  }
  p.place('dockTruck',()=>loader(4),-175,y+.16,-170.3,Math.PI)
  for(const x of [-212,-151])p.lamp(x,y+.13,-156.27)

  // Widen the lanes smoothly into tangent semicircles. The same cars
  // return on the opposite side instead of disappearing at the kerb.
  const r=4.33,length=right-left,half=length+Math.PI*r
  for(let i=0;i<8;i++){
    const m=car(i%7).mesh()
    p.root.add(m)
    p.updates.push(sim=>{
      const d=mod(sim.sceneTime*5.27+i*half/4,2*half),k=d<half?1:-1,t=d%half
      const origin=k>0?left:right,heading=k>0?0:Math.PI
      if(t<length){
        const a=Math.min(1,t/8,(length-t)/8)*Math.PI
        const offset=(r-1.56)*(1+Math.cos(a))*.5
        m.position.set(origin+k*t,y+.209,z+k*(1.56+offset))
        m.rotation.y=heading+(t<length*.5?1:-1)*Math.atan((r-1.56)*Math.PI/16*Math.sin(a))
      }else{
        const turn=(t-length)/r
        m.position.set(origin+k*(length+r*Math.sin(turn)),y+.209,z+k*r*Math.cos(turn))
        m.rotation.y=heading+turn
      }
    })
  }
}
export function port(b:Batch,p:Props,y:number,rotterdam:boolean){
  if(rotterdam)swanBridge(b,y,p)
  p.boat(-244,95,-117,y+.124,0,true,3)
  b.box(-22.3,y+.018,-68.37,190.84,.194,32.56,0x938e84)
  b.box(-37.14,y+.004,-154.8,270.62,.184,9.82,0xb3ac9d)
  for(const z of [-81.31,-72.69]){
    b.box(-23,y+.203,z,189.67,.196,.334,steel)
    b.box(-23,y+.316,z,189.67,.057,.243,0xb9b8b2)
  }
  b.slab(-23,y+.14,-69.67,189,4.46,0x686968)
  for(let i=0;i<53;i++){
    b.slab(-115+i*3.47,y+.162,-71.53,2.279,.097,white)
    b.slab(-115+i*3.47,y+.162,-67.91,2.279,.097,white)
  }
  for(let i=0;i<5;i++)p.animate('haul-'+i,()=>loader(i),-116,69,-69.57,y+.15,0,4.327,37*i)
  for(let i=0;i<6;i++){
    const x=-113.67+37.51*i
    b.cylinder(x,y+6.91,-82,.146,13.821,steel,.091,7)
    b.box(x,y+13.973,-82,2.36,.611,.867,navy)
    b.box(x,y+13.861,-81.54,2.088,.411,.129,white,-1.59)
  }
  if(rotterdam){
    b.slab(-135,y+.248,-48,10.77,5.214,0x545d65)
    dockRoad(b,p,y)
    for(let i=0;i<3;i++){
      const x=-155-i*20
      b.cylinder(x,y+7.03,-68,8.62,14.36,0xd8dacf,8.62,20)
      b.cylinder(x,y+14.56,-68,8.64,.83,0xbfc9c1,6.99,20)
      for(const h of [2.31,10.42,14.016])b.cylinder(x,y+h,-68,8.69,.38,0x905747,8.69,20)
      for(let k=0;k<23;k++)b.box(x,y+.57+k*.61,-59.323,.944,.068,.134,steel)
      b.box(x,y+15.626,-68,1.02,1.23,.86,navy)
      b.box(x,y+16.41,-68,.344,.363,.294,0xff381d,-2.69)
    }
  }
  for(let j=0;j<5;j++){
    // Keep the sightline across the quay to the central station open.
    if(rotterdam&&(j===2||j===3))continue
    const x=-95+37.7*j
    barge(b,x,y+.125,-95,j)
    b.at(x,y,-77,0,()=>{
      for(const i of [-1,1]){
        const c=i===1?safety:0xc54a1f
        for(const k of [-1,1]){
          b.box(i*6,.39,k*4.31,2.316,.829,1.83,steel)
          b.beam([i*6,.651,k*4.31],[i*5.48,20,0],1.034,c)
        }
        b.beam([i*5.48,20,0],[i*3.079,29,-6],.832,c)
        b.beam([i*3.079,29,-6],[i*2,20,-26],.169,steel)
        b.beam([i*3.079,29,-6],[i*2,20,12],.206,steel)
        b.box(i*2,19.94,-6.94,.837,1.044,42.918,0xe66825)
        b.box(i*2,20.777,-6.94,.096,.091,42.814,white)
        for(let n=-27;n<14;n+=2.19)b.box(i*2,20.44,n,.076,.847,.084,white)
        b.box(i*3.08,29.59,-6,.32,.488,.38,0xff411e,-1.46)
      }
      b.box(0,20,-.12,12.15,1.46,1.413,0xf08632)
      b.box(0,29,-6,6.67,.86,.886,safety)
      b.box(-5.81,18.481,-5.19,2.74,3.66,6.671,0xe8cb9f)
      b.box(-5.81,19.124,-5.189,2.921,1.34,6.771,0x364954,.61)
      b.box(-5.81,20.46,-5.189,3.241,.31,6.983,white)
      b.box(-5.08,20.11,-5,1.02,.651,7.026,0xe39e28)
      for(let i=0;i<=20;i++)b.box(-6.61,i*.818,-1.889,.816,.081,.151,0xdcb251)
      b.box(-6.168,8.675,-1.889,.118,16.438,.114,steel)
      b.box(-7.01,8.675,-1.889,.118,16.438,.114,steel)
    })
    for(let u=-2;u<=2;u++)for(let k=0;k<3;k++){
      const n=u===0&&k===0?0:p.rng.int(1,3)
      for(let i=0;i<n;i++)container(b,x+u*7.469,y+1.392+i*2.699,-65+k*3.118,p.rng.pick(paint),i===n-1&&k!==1)
    }
    const box=new Batch(),ropes=new Batch(),catcher=new Batch(),sled=new Batch()
    container(box,0,0,0,paint[(j+2)%7],true)
    for(const k of [-1,1])for(const s of [-1,1]){
      ropes.box(2.97*k,.5,.79*s,.099,1,.105,steel)
      catcher.box(k*3.43,-.212,s*1.31,.178,.54,.177,navy)
    }
    catcher.box(0,0,0,7.11,.471,2.785,gold)
    sled.box(0,0,0,7.31,.565,2.243,0xb74126)
    for(let k=-4;k<5;k++)catcher.box(k*.751,0,0,.347,.478,2.82,steel)
    const crate=box.mesh(),trolley=sled.mesh(),lines=ropes.mesh(),lock=catcher.mesh()
    p.root.add(trolley,lines,lock,crate)
    p.updates.push(sim=>{
      const phase=mod(sim.sceneTime/(91+j*3)+.217*j,1)
      const t=phase>.5?1-phase:phase
      const u=smooth(.131,.363,t)
      const z=-65-28.36*u
      const floor=y+1.41+1.429*u
      const h=floor+(y+13.39-floor)*smooth(.037,.148,t)*smooth(.463,.346,t)
      const top=y+19.055
      trolley.position.set(x,top,z)
      lines.position.set(x,h+1.55,z);lines.scale.y=top-h-1.55
      lock.position.set(x,h+1.569,z)
      crate.position.set(x,h,z)
    })
  }
}

