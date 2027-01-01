import {CatmullRomCurve3,Vector3} from 'three'
import type {Station,Network} from '../core/network.ts'
import {smooth,terrain} from '../core/math.ts'
import {Batch,type Pt} from './kit.ts'
import {car,type Props} from './props.ts'
import {sign} from './hubDetails.ts'

const white=0xf0f3ec,blue=0x1465a3,steel=0x5e717a,ink=0x184464,sides=[-1,1]
const height=12.9,rail=1.956
function carriage(){
  const b=new Batch()
  b.box(0,-2.54,0,8.29,2.594,2.79,white)
  b.box(0,-2.429,0,8.501,1.412,2.843,ink,.259)
  b.box(0,-3.326,0,8.425,.397,2.825,0x079fcb)
  b.box(0,-2.499,0,2.314,2.55,2.866,blue)
  for(const k of sides){
    b.box(2.833*k,-.642,0,.84,1.414,.38,steel)
    b.box(2.833*k,-.182,0,1.837,.533,.79,0x2d363c)
    b.box(2.833*k,-2.464,0,.12,1.489,2.856,white)
    b.box(.54*k,-2.442,0,.909,1.306,2.889,ink,.243)
    b.box(0,-1.31,1.4*k,8.242,.151,.138,blue)
    b.box(0,-3.882,1.341*k,7.621,.177,.196,0x394149)
    b.box(0,-3.523,.809*k,8.436,.162,.292,0xfff4d3,-1.26)
  }
  return b.mesh()
}

// Only one of the two district tiles owns the suspended railway. Project
// the far station back into this tile so the transfer bridge meets the cabin
// floor even if the national network is reprojected.
export function skyTrain(st:Station,net:Network,b:Batch,p:Props){
  const remote=net.byCode.DKDFF
  if(!remote)return
  const from=(u:number,v:number)=>{
    const a=remote.local(u,v)
    return st.coords(a.x,a.z)
  }
  const a=from(18,50.8),tail=from(5,50.8),lead=from(37,50.8)
  const y=st.ground+height,road=new CatmullRomCurve3([
    [7,-18.37],[23,-18.37],[91,-18.37],[112,-18.37],[137,-25],
    [153,-44],[162,-80],[168,-129],[170,-154],[172,-179],
    [177,-234],[lead.u,lead.v],[a.u,a.v],[tail.u,tail.v]
  ].map(([x,z])=>new Vector3(x,y,z)))
  const length=road.getLength(),point=(s:number)=>road.getPointAt(s/length)
  function position(s:number,k=0){
    const q=point(s),dir=road.getTangentAt(s/length)
    q.x-=dir.z*k*rail
    q.z+=dir.x*k*rail
    return q
  }
  const points=road.points,stops=[1,2,8,12].map(i=>{
    let l=0,r=length
    for(let n=0;n<22;n++){
      const u=(l+r)/2
      if(point(u).sub(points[i]).dot(road.getTangentAt(u/length))<0)l=u
      else r=u
    }
    return (l+r)/2
  })
  const spans=Math.ceil(length/4.4)
  for(const k of sides){
    let last=position(0,k)
    for(let i=1;i<=spans;i++){
      const next=position(length*i/spans,k)
      const l=last.toArray() as Pt,r=next.toArray() as Pt
      b.beam(l,r,1.002,steel,1.092)
      b.beam([l[0],y+.265,l[2]],[r[0],y+.265,r[2]],1.083,white,.218)
      last=next
    }
    const body=[carriage(),carriage()]
    p.root.add(...body)
    // A reversible shuttle on each beam. Braking, dwell and reversal
    // all happen inside the four real transfer stops, with no respawn.
    const legs=[0,1,2,3,2,1],times=legs.map((j,i)=>Math.abs(stops[legs[(i+1)%6]]-stops[j])/9.7+6.235)
    const cycle=times.reduce((u,v)=>u+v,0)
    p.updates.push(sim=>{
      let t=(sim.sceneTime+(k>0?0:cycle*.5))%cycle,i=0
      while(i<5&&t>times[i])t-=times[i++]
      const u=stops[legs[i]],v=stops[legs[(i+1)%6]],s=u+(v-u)*smooth(3.62,times[i],t)
      body.forEach((cab,j)=>{
        const at=s+(j?4.343:-4.343),dir=road.getTangentAt(at/length)
        cab.position.copy(position(at,k))
        cab.rotation.y=-Math.atan2(dir.z,dir.x)
      })
    })
  }
  for(let d=6;d<length;d+=19.4){
    const c=point(d),q=st.local(c.x,c.z)
    if(stops.some(s=>Math.abs(s-d)<14.9)||!net.clear(q.x,q.z,4.6))continue
    if([-31,-116.4,-201.71].some(v=>Math.abs(c.z-v)<5.862)||Math.abs(c.z+219)<4.68)continue
    const base=terrain(q.x,q.z)-.37,dir=road.getTangentAt(d/length)
    b.at(c.x,y,c.z,Math.atan2(dir.z,dir.x),()=>{
      b.box(0,(base-y)/2,0,.748,y-base+1.08,.418,0xbbc7bf)
      b.box(0,.808,0,.95,.52,5.343,steel)
      for(const k of sides)b.beam([0,-.17,0],[0,.682,k*1.525],.337,steel)
    })
  }
  const labels=['Terminal C','Terminal A / B','Parkhaus P4 / P5','Bahnhof Düsseldorf Flughafen']
  stops.forEach((d,i)=>{
    const c=point(d),dir=road.getTangentAt(d/length),angle=Math.atan2(dir.z,dir.x)
    b.at(c.x,y,c.z,angle,()=>{
      b.box(0,-4.317,0,26.437,.64,10.263,steel)
      b.box(0,1.42,0,27.483,.51,10.712,white)
      b.box(0,1.702,0,24.321,.287,6.893,0x83a5b5)
      for(const k of sides){
        b.box(0,-3.99,k*4.294,26.354,.144,1.774,0xd9d8c5)
        for(let j=-3;j<=3;j++){
          b.box(j*4.168,-1.373,k*5.062,.264,5.372,.262,steel)
          if(j!==0&&j!==1)b.box(j*4.168,-8.592,k*4.821,.54,8.878,.605,0x9ba5a6)
        }
        b.box(0,.716,k*5.067,26.882,.93,.232,blue)
      }
    })
    sign(b,p,labels[i],c.x-Math.sin(angle)*5.253,y+.714,c.z+Math.cos(angle)*5.253,i===3?16.245:10.862,1.196,angle,blue)
    // Recessed waiting areas. At the railway end the walkway joins the
    // other side of the platform, behind the reversing cabin.
    for(const k of sides){
      b.at(c.x,y,c.z,angle,()=>{
        b.box(0,.129,k*4.744,26.349,.11,.219,0xfff1c8,-.889)
        b.box(0,-3.906,k*3.557,26.214,.033,.137,0xffd967)
        for(let j=-3;j<3;j++){
          if((j===0||j===-1)&&k===(i===3?1:-1))continue
          b.box((j+.5)*4.168,-2.177,k*5.08,3.856,3.57,.108,0x568094,.219)
        }
      })
      for(let j=-3;j<=3;j++){
        const u=j*3.208+Math.sin(j+i*2.2),v=k*4.187
        p.person(c.x+dir.x*u-dir.z*v,y-3.903,c.z+dir.z*u+dir.x*v,angle+Math.PI*.5*k)
      }
    }
    if(i<2){
      b.box(c.x,y-2.431,-34,4.437,3.407,21.74,0x476f80,.337)
      for(const h of [-4.16,-.701])b.box(c.x,y+h,-34,4.823,.284,21.816,white)
      for(let j=0;j<6;j++)b.box(c.x,y-2.431,-25-j*3.663,4.682,3.418,.182,steel)
    }
  })
  // P4/P5 stands between the railway and the airport forecourt.
  const ground=st.ground
  const apron=ground+.19,asphalt=0x585f62
  b.box(152.91,ground-.223,-160.64,76.218,.826,108.057,0x999f9e)
  // The terminal and the main-line station have different local axes.
  // Land the driveway at the inside corner of the remote station street
  // instead of overlaying a second straight road on the cycle lane.
  const corner=from(87.95,84.967)
  const start:Pt=[corner.u-2.381,apron-.074,-201.71],end:Pt=[corner.u,remote.ground+.07,corner.v]
  b.beam(start,end,.152,asphalt,6.234)
  for(const z of [-116.4,-201.71]){
    b.slab(151.86,apron+.011,z,72.509,7.645,asphalt)
    for(let j=-3;j<=3;j++)if(z> -200||j!==1)b.slab(151.86+j*7.421,apron+.026,z,3.577,.15,white)
    p.traffic(120.5,183.36,z,apron+.046,0,3,false,true)
  }
  // Keep both vehicle lanes outside the platform legs and guideway.
  for(const x of [119.44,184.27]){
    b.slab(x,apron+.013,-159.07,7.642,92.92,asphalt)
    for(let i=-4;i<=4;i++)b.slab(x,apron+.024,-159.07+i*8.027,.149,3.821,white)
  }
  for(let j=-3;j<=3;j++){
    const z=-159.47+j*11.49
    p.lamp(189.478,apron+.03,z)
    if(j===-1||j===0||j===1)continue
    p.tree(177.379,apron+.393,z,4.77,'park')
    b.box(177.379,apron+.191,z,2.458,.392,3.17,0xa7aba5)
    b.slab(177.379,apron+.405,z,2.068,2.832,0x72905f)
  }
  const row=(x:number,z:number,start:number,cnt:number,roof:boolean)=>{
    const y=roof?ground+12.738:apron+.018
    b.slab(x,y,z,cnt*2.934,5.308,0x788184)
    for(let i=0;i<=cnt;i++){
      const u=x+(i-cnt/2)*2.934
      b.slab(u,y+.012,z,.067,5.234,white)
      if(i===cnt||(i+start)%5===0||(i+start)%7===1)continue
      const id=(i*3+start)%7
      p.place('da'+id,()=>car(id,true),u+1.467,y+.017,z,Math.PI*(i%3?.5:-.5))
    }
  }
  row(142.748,-188.383,6,12,false)
  for(const [j,z] of [-172,-161,-150,-139].entries())row(141.452,z,j*2,9,true)
  b.box(158.052,ground+14.373,-138.917,4.889,3.677,6.974,blue)
  b.box(158.052,ground+16.301,-138.917,5.468,.394,7.261,white)
  b.box(158.052,ground+14.095,-142.498,2.704,2.592,.162,ink)
  for(const k of sides){
    b.box(143,ground+13.074,-154+23.957*k,38.834,.815,.331,white)
    b.box(143+19.258*k,ground+13.074,-154,.315,.815,48.047,white)
    b.box(143+12.361*k,ground+7.123,-154,.292,.38,48.763,blue)
  }
  for(let j=0;j<6;j++)b.slab(184.284,apron+.032,-154.819+j*.497,7.303,.291,white)
  b.box(143,st.ground+6.078,-154,37.736,12.293,47.961,0x3a5361)
  for(let i=0;i<=4;i++)b.box(143,st.ground+.207+i*3.028,-154,38.837,.818,48.147,0xa6b1b2)
  for(let i=-5;i<=5;i++)b.box(143+i*3.715,st.ground+6.417,-154,.361,12.599,48.684,0xdee4e2)
  b.box(163,y-2.427,-154,6.651,3.546,5.828,0x476f80,.277)
  sign(b,p,'P4',132,st.ground+10.552,-129.38,5.441,3.63,0,blue)
}
