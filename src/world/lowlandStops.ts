import type {Station} from '../core/network.ts'
import type {GermanStation} from '../core/stationDesign.ts'
import type {Texture} from 'three'
import {placard,type Batch} from './kit.ts'
import type {Props} from './props.ts'
import {frontage} from './streetPlan.ts'
import {seat} from './platformFurniture.ts'

const pale=0xe9e1c9,frame=0x465d60,glass=0x3c5d70

// Small stations have one paved strip per entrance. Do not lay a single
// station square across the ballast or extend it through a tramway or road.
export function lowlandStop(st:Station,b:Batch,d:GermanStation,props:Props,sign?:Texture){
  const p=sign?props:undefined
  const {hallX:x,hallZ:z,hallWidth:w,hallDepth:depth,halfWidth,apron,compact,scale,seed}=d
  const nl=st.country==='NL',lu=st.country==='LU',y=st.ground+.129
  const shelter=scale==='XS'||d.bridge
  const pavilion=shelter||d.suburban&&nl
  const wall=lu?[0xcaa575,0xeacf97,0xd6b787][seed%3]:
    (nl?[0xa75436,0x955240,0xbd7245]:[0x9f4d32,0x8e5037,0xb56346])[seed%3]
  const roof=nl&&seed%3===1?0x9b4937:lu?0x485062:0x43525c
  const color=nl?0x133a73:lu?0x902843:0x1d546a
  const h=shelter?3.478:!compact&&scale==='M'?7.237:pavilion?3.997:4.464
  const {lo,hi,front,rear}=frontage(st)
  const lot=Math.min(d.length-2*Math.abs(x)-.48,w+(compact?5.386:8.247))
  b.box(x,y-.188,-(apron+halfWidth)/2,lot,.376,apron-halfWidth+.095,0xc2b199)
  // At a tight junction a parallel street can end before reaching the
  // doors. Turn the pedestrian approach towards its actual kerb instead.
  const short=nl&&!st.urban
  const [a,c]=props.roadRange!(short?-99:lo,short?99:hi,rear,0,6.935)
  const direct=c-a>=18&&x>=a+4&&x<=c-4
  const end=direct?rear+5.921:-apron-1.437
  if(-apron>end){
    b.box(x,y-.203,(end-apron)/2,lot,.384,-apron-end+.077,0xb8ae99)
    b.slab(x,y-.005,(end-apron)/2,2.788,-apron-end+.067,0xe3d3b1)
  }
  if(!direct&&c-a>=18){
    const goal=Math.max(a+6,Math.min(c-6,x)),k=Math.sign(goal-x)
    const side=x+k*(lot*.5-.84),back=rear+5.968
    if(k*(goal-side)>1.1){
      const at=(a:number,c:number,u:number,v:number)=>b.beam([a,y-.109,c],[u,y-.109,v],.172,0xcebea3,2.086)
      at(side,end,goal,end)
      at(goal,end,goal,back)
      b.box(goal,y-.109,end,2.084,.172,2.084,0xcebea3)
    }
  }
  // No steps down to a road from an island. The stairs on that island
  // connect underground to the doors of the entrance pavilion.
  if(!d.paired){
    for(const side of [-1,1])b.box(0,y-.193,side*(halfWidth+1.571),d.length-.6,.36,3.228,0xbab29e)
    const [left,right]=props.roadRange!(lo,hi,front,0,6.935)
    const depth=front-5.918-halfWidth
    if(-x>left+4&&-x<right-4&&right-left>=18){
      b.box(-x,y-.176,halfWidth+depth*.5,3.638,.382,depth+.025,0xb5b0a4)
    }else{
      // At Lembeek the next track runs behind the landing. Keep the
      // service walk on the railway side of a continuous barrier.
      const fence=halfWidth+3.236,span=d.length-1.17
      b.box(0,y+.547,fence,span,1.169,.117,0x657479)
      b.box(0,y+1.143,fence,span+.172,.107,.173,0xc7c9bb)
      if(p)for(let i=0;i<=12;i++)b.box((i/12-.5)*span,y+.57,fence,.103,1.206,.175,frame)
    }
  }
  b.at(x,y,z,0,()=>{
    const body=w-.827,dz=depth/2-.423
    if(pavilion){
      b.box(0,h-.159,0,w,.281,depth,frame)
      b.box(0,h+.014,0,w-.183,.154,depth-.189,0x9bafaf)
      for(const k of [-1,1]){
        b.box(0,h-.181,k*(dz+.388),w+.059,.294,.121,color)
        if(nl)b.box(0,h-.296,k*(dz+.462),w-.051,.082,.059,0xf7bf24)
      }
      for(const k of [-1,1]){
        const u=k*(body*.5-.123)
        b.box(u,h*.492,0,.231,h*.971,dz*2,glass,.154)
        for(const a of [-1,1])b.box(u,h*.476,a*dz,.295,h*.957,.192,frame)
        b.box(u,h*.4,0,.246,.112,dz*2,pale)
        b.box(u*.743,h*.442,-dz,body*.271,h*.893,.132,glass,.22)
      }
      if(!shelter){
        b.box(0,h*.46,0,body,h*.91,2*dz,glass,.23)
        for(const k of [-1,1])for(const u of [-.355,-.145,.145,.355])
          b.box(body*u,h*.47,k*dz,.153,h*.938,.222,frame)
      }
      if(p&&shelter)seat(b,-body*.32,0,-dz+.481,-1,Math.min(1.7,body*.31),false)
      if(p)for(const k of [-1,1])b.box(0,h-.336,k*dz*.76,w-.912,.088,.148,0xffedb5,-.687)
    }else{
      const lift=depth*(lu?.448:nl?.375:.403)
      b.box(0,h*.5-.039,0,body,h+.078,dz*2,wall)
      b.box(0,.294,0,body+.089,.594,dz*2+.148,0x827b71)
      b.box(0,h-.097,0,w,.245,depth,pale)
      b.extrudeX(-w*.5,w*.5,[[h+.021,-depth/2],[h+lift,0],[h+.021,depth/2]],roof)
      const rows=h>6?2:1,n=Math.max(3,Math.floor(body/5.563)*2+1),step=body/n
      for(const side of [-1,1])b.at(0,0,side*dz,side>0?0:Math.PI,()=>{
        if(rows>1)b.box(0,3.955,.041,body+.083,.141,.136,pale)
        for(let level=0;level<rows;level++)for(let j=0;j<n;j++){
          const u=(j-(n-1)/2)*step,door=!level&&u===0
          const v=door?1.378:level?5.596:1.963,l=door?2.062:Math.min(step*.539,1.634),ht=door?2.731:1.957
          b.panel(u,v,.091,l,ht,glass,door?.355:(j+seed+level)%3?.117:.436)
          if(!p)continue
          b.panel(u,v,.108,.082,ht,pale)
          b.panel(u,v+ht*.218,.108,l,.079,pale)
          b.box(u,v+ht/2+.088,.088,l+.24,.179,.248,pale)
          if(!door)b.box(u,v-ht/2-.07,.094,l+.207,.115,.254,pale)
          if(lu&&!door)for(const a of [-1,1])b.panel(u+a*(l*.5+.218),v,.107,.294,ht,color)
          if(!nl&&!lu)for(const a of [-1,1])b.box(u+a*(l*.5+.114),v,.058,.148,ht,.144,0xe3c393)
        }
        b.box(0,3.13,.58,Math.min(w*.74,8.557),.177,1.379,color)
        if(p)b.box(0,3.015,.873,Math.min(w*.61,6.21),.095,.124,pale,.597)
      })
      if(p){
        b.box(-body*.357,h+lift*.77,.823,.698,lift*.962,.741,wall)
        b.box(-body*.357,h+lift*1.237,.823,.867,.156,.868,pale)
        for(const k of [-1,1])b.at(k*body/2,0,0,-k*Math.PI/2,()=>{
          for(const a of [-1,1])b.panel(a*dz*.471,1.953,.039,1.019,1.82,glass,.19)
          b.panel(0,h+.381,.045,.899,.554,frame)
        })
      }
    }
    if(!p)return
    const machineX=body*.317,face=dz+.184
    b.box(machineX,1.069,face,.826,2.137,.428,nl?0xebae27:color)
    b.panel(machineX,1.456,face+.229,.667,.687,frame)
    b.panel(machineX,1.47,face+.243,.506,.45,0x8bb8c4,.358)
    b.box(machineX,.876,face+.243,.493,.107,.099,0x212933)
    if(nl)b.box(machineX,.272,face+.22,.851,.439,.047,color)
  })
  if(!p||!sign)return
  const sw=Math.min(w*.817,Math.max(2.984,st.name.length*.323))
  for(const k of [-1,1]){
    const sy=y+(pavilion?h-.667:3.554),v=z+k*(depth*.5+(pavilion?0:.692))
    b.box(x,sy,v,sw+.136,.762,.142,color)
    placard(p.root,sign,x,sy,v+k*.084,sw,.66,k<0?Math.PI:0)
  }
}
