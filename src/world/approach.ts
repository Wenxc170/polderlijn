import type {Station} from '../core/network.ts'
import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {bufferStops} from './station.ts'
import {frontage,quayEnd} from './streetPlan.ts'
import {street} from './streets.ts'

function roof(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,color:number,brick:number){
  const a=x-w/2,c=x+w/2,u=z-d/2,v=z+d/2
  b.face([a,y,v],[x,y+h,v],[x,y+h,u],[a,y,u],color)
  b.face([x,y+h,v],[c,y,v],[c,y,u],[x,y+h,u],color)
  b.face([a,y,v],[c,y,v],[x,y+h,v],null,brick)
  b.face([c,y,u],[a,y,u],[x,y+h,u],null,brick)
  b.box(x,y,z,w+.07,.175,d+.09,0xe4d8b9)
}

// The full neighbouring town can overlap the first one's outer streets,
// so retain just its platforms, centre and exact through streets in one draw.
export function approachTown(st:Station,b:Batch,p:Props){
  const {roadRange,connects,avenues,rng:r}=p
  const roads={roadRange,connects,avenues}
  const {lo,hi,front,rear}=frontage(st)
  const wide=st.lanes.length===4,y=st.ground
  const small=st.country==='NL'&&!st.urban&&!st.canal
  street(b,roads,lo,hi,front,y)
  street(b,roads,small?-99:lo,small?99:hi,rear,y,0,st.country==='NL'||st.language==='nl')
  if(st.canal)street(b,roads,-147,quayEnd(st),-106,y,Math.PI*.5)
  b.box(0,y-.087,0,91,.36,wide?38:22,0xb5af9e)
  bufferStops(b,st)
  if(!st.tunnel){
    const top=st.y+1.046,h=top-y
    for(const z of wide?[-16.066,-7.019,7.019,16.066]:[-6.72,6.72]){
      const w=wide?4.63:4.18,len=wide?89:77
      b.box(0,y+h*.5,z,len,h,w,0x948c80,0,false)
      b.slab(0,top+.013,z,len,w,0xd5cdb8)
      for(const k of [-1,1]){
        b.slab(0,top+.041,z+k*(w*.5-.39),len,.19,0xfff8dc)
        b.box(k*(wide?20:10),top+2.04,z,.368,4.17,.456,0x354c58)
      }
      b.box(0,top+4.01,z,wide?54:29,.239,4.171,0x88a2ac)
      b.box(0,top+3.88,z,wide?52:28,.165,1.342,0xecc480,.72)
    }
  }
  const stationZ=wide?-25:-13.4,stationH=st.urban?10.55:6.8
  b.box(0,y+stationH*.5,stationZ,st.urban?41:24,stationH,wide?10:7,0xa35239,0,false)
  b.at(0,y+stationH,stationZ,Math.PI/2,()=>roof(b,0,0,0,wide?11:8,st.urban?42:25,2.93,0x344952,0x974d3c))
  for(let j=-3;j<=3;j++)b.box(j*3,y+3.8,stationZ,1.75,2.614,wide?10.08:7.08,0x47667c,.53)
  for(const k of [-1,1]){
    const z=k>0?front+15:rear-15
    for(let j=-5;j<=5;j++){
      const x=j*9.28
      if(!p.plot!(x,z,8.11))continue
      if(r.chance(st.urban?.09:.31)){
        b.cylinder(x,y+2.95,z,.24,6,0x6d503a,.19,5)
        b.orb(x,y+5.8,z,2.9,3.4,2.74,r.pick([0x568541,0x9aaa4d,0x8fae38]),6,4)
        continue
      }
      const h=st.urban?r.range(8,17):r.range(5.5,8.9),w=st.urban?9.07:7.6
      const brick=r.pick([0xb9663e,0xbd4a36,0x904b34,0xe3c497])
      b.box(x,y+h*.5,z,w,h,9.53,brick,0,false)
      roof(b,x,y+h,z,w+.19,9.87,2.734,r.pick([0x9a3624,0xc54e32,0x424a58]),brick)
      for(let n=2;n<h-1.17;n+=3.39)for(const u of [-1,0,1])
        b.box(x+u*w*.297,y+n,z,1.434,1.931,9.66,0x415464,r.chance(.49)?.78:0)
    }
  }
}

