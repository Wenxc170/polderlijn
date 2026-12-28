import * as T from 'three'
import { Rng, TAU } from '../core/math.ts'
import { Batch, labelTexture, placard, shade, type Pt, type Pair } from './kit.ts'
import { Props } from './props.ts'

const clay=[0x974d36,0xc76540,0xa54026,0xe6b16c,0x904536,0xc77b50,0x723939,0xce895e,0x973f32,0xf4dfb9,0x843838,0x404d4f,0x9f3927,0x734233,0xb95935,0xead6ae]
const tiles=[0x8c3b27,0xba5437,0x4e5154,0xa5412a,0x88422d,0x424b54,0xcb5a36]
const trim=0xf2ead6
const slate=0x3d505d
const pane=0x295069
const iron=0x263942

// A Dutch gable faces the street. Roof tiles, coping stones and muntins
// are real relief, while the flat panes stay single quads.
export function gabled(seed:number,hamlet=false,low=false){
  const r=new Rng(157+seed*1147),b=new Batch()
  const body=clay[seed%clay.length],roof=r.pick(tiles)
  const w=6.8,d=10,floors=hamlet?2:seed%4===1?3:4,h=2.98*floors,rise=r.range(2.46,3.48)
  const z=d/2
  b.box(0,h*.5-.052,0,w,h+.09,d,body,0,false)
  b.box(0,.345,0,w+.17,.69,d+.094,0x807368)
  b.box(0,h-.28,0,w+.14,.225,d+.142,trim)
  b.box(0,h-.59,0,w+.11,.08,d+.086,0x713924)
  for(const j of [-1,1]){
    b.beam([0,h+rise,0],[j*(w*.5+.22),h-.013,0],.252,roof,d+.36)
    if(!low)for(let k=-4;k<=4;k++)b.beam([0,h+rise+.093,k*1.124],[j*(w*.5+.14),h+.105,k*1.124],.124,shade(roof,1.119),.114)
  }
  b.box(0,h+rise+.099,0,.287,.219,d+.34,shade(roof,1.28))
  b.box(w*.324,h+rise*.68,-2.71,.682,2.865,.723,0x894535)
  b.box(w*.324,h+rise*.68+1.49,-2.71,.807,.21,.849,0xe3c3a0)
  const side=(sign:number)=>{
    const near=sign*z,front=sign*(z+.069)
    const peak=h+rise
    const gable=hamlet?2:seed%5
    if(gable===0||gable===1){
      for(let j=0;j<5;j++){
        const u=(w-j*1.19),y=h+(rise+.36)*.2*j
        b.box(0,y+.36,near,u,.766,.47,body)
        b.box(0,y+.722,near,u+.145,.155,.565,trim)
      }
      b.panel(0,h+.941,near+sign*.278,1.05,1.292,trim)
      b.panel(0,h+.941,near+sign*.288,.848,1.134,pane,.67)
    }else if(gable===3){
      b.box(0,h+.466,near,w,.996,.544,body)
      b.box(0,h+.948,near,w+.098,.212,.557,trim)
      b.box(0,h+1.781,near,w*.538,2.61,.549,body)
      b.box(0,h+3.118,near,w*.59,.219,.67,trim)
      b.panel(0,h+1.6,near+sign*.301,1.33,1.7,trim)
      b.panel(0,h+1.61,near+sign*.321,1.08,1.48,pane,.74)
      for(const s of [-1,1])b.beam([s*w*.353,h+1.04,near],[s*w*.242,h+2.49,near],.275,trim,.66)
    }else {
      const f=near+sign*.25
      b.face([-w*.51,h-.11,f],[w*.51,h-.11,f],[0,peak+.1,f],null,body)
      for(const s of [-1,1])b.beam([s*w*.52,h,f],[0,peak+.106,f],.204,trim,.225)
      b.ring(0,h+rise*.318,f+sign*.03,.533,.106,trim,12)
      b.ring(0,h+rise*.318,f+sign*.038,.43,.43,pane,12,.23)
    }
    for(let k=0;k<floors;k++){
      for(let j=-1;j<=1;j++){
        const x=j*2.026,y=k*2.98+1.615
        const door=k===0&&j===-1
        const glow=r.chance(.66)?r.range(.38,.96):.036
        b.panel(x,door?1.235:y,front,1.414,door?2.61:2.047,trim)
        if(door){
          b.panel(x,1.13,front+sign*.02,1.192,2.193,seed%2?0x1c4f42:0x2a4256)
          b.panel(x,1.66,front+sign*.046,.814,.792,pane,glow)
          b.box(x,.096,sign*(z+.32),1.47,.204,.64,0x9c9690)
        }else{
          const a=front+sign*.021
          b.panel(x,y,a,1.188,1.835,r.pick([pane,0x233f56,0x335169]),glow)
          b.panel(x,y+.337,a+sign*.02,1.241,.081,trim)
          if(!low)b.panel(x,y-.251,a+sign*.025,.063,1.338,trim)
          b.box(x,y-1.02,sign*(z+.086),1.616,.135,.217,trim)
          if(!low && r.chance(.093)){
            b.box(x,y-.87,sign*(z+.204),1.44,.26,.331,0x315844)
            b.box(x,y-.68,sign*(z+.26),1.345,.18,.36,r.pick([0xeb4b43,0xe1b224,0xc73151]))
          }
        }
      }
    }
    if(!hamlet&&seed%3!==1){
      const c=[0xb83531,0x397866,0xe7b72e,0x305686][seed%4]
      for(let i=0;i<9;i++){
        const x=-.929+i*.521
        b.beam([x,2.735,near],[x,2.316,near+1.08*sign],.11,i%2?trim:c,.525)
        b.box(x,2.21,near+1.08*sign,.525,.223,.062,i%2?trim:c)
      }
    }
  }
  side(1)
  if(!low)side(-1)
  if(!low)for(const s of [-1,1]){
    b.at(s*(w/2+.016),0,0,s>0?-Math.PI/2:Math.PI/2,()=>{
      for(let k=0;k<floors;k++)for(const i of [-1,0,1]){
        b.panel(i*2.74,k*2.98+1.62,0,1.37,1.953,trim)
        b.panel(i*2.74,k*2.98+1.62,.02,1.18,1.739,pane,r.chance(.55)?.61:.028)
      }
    })
  }
  return b
}
export function highrise(id:number){
  const b=new Batch(),r=new Rng(999+id)
  const floors=7+id%7
  const body=[0x718491,0xbdb5a7,0xc7b89c,0x557386,0xab6c4f][id%5]
  b.box(0,floors*1.57,0,12,floors*3.14,12,body,0,false)
  for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI/2,()=>{
    for(let k=0;k<floors;k++){
      const y=k*3.14+1.62
      for(let j=-2;j<=2;j++){
        const glow=r.chance(.364)?r.range(.137,.654):.024
        b.panel(2.31*j,y,6.017,2.12,2.35,r.pick([0x325064,0x446478,0x4b7081]),glow)
        b.panel(2.31*j,y+.66,6.04,2.12,.23,0x6794a4,glow*.53)
      }
      b.box(0,y+1.114,6.063,12.12,.18,.165,id%2?0xe5e5dd:0x364953)
    }
  })
  b.box(0,floors*3.14+.75,0,6,1.56,7,0x696f70)
  if(id%2===0)b.cylinder(1,floors*3.14+3,0,.132,5.93,slate,.068,6)
  return b
}

export function house(p:Props,seed:number,x:number,y:number,z:number,angle:number,scale=1,hamlet=false,low=false) {
  const id=seed%16
  p.place('gable'+id+(hamlet?'h':'')+(low?'l':''),()=>gabled(id,hamlet,low),x,y,z,angle,scale,p.rng.range(.93,1.08)*scale,scale)
}
export function cityRow(p:Props,x:number,z:number,y:number,count:number,angle:number,step=7.18,low=false,high=false){
  for(let i=0;i<count;i++){
    const d=i*step
    const u=x+Math.cos(angle)*d,v=z+Math.sin(angle)*d,r=p.rng
    if(high){
      const id=r.int(0,8)
      p.place('office'+id,()=>highrise(id),u,y,v,angle,r.range(.88,1.06),r.range(.68,1.3),r.range(.9,1.15))
    }else house(p,r.int(0,15),u,y,v,angle,step/7.17,false,low)
  }
}
export function clock(b:Batch,x:number,y:number,z:number,r:number,p?:Props) {
  b.ring(x,y,z,r,r,0xf5e6bb,30,.41)
  b.ring(x,y,z+.02,r,r*.126,0x1e3b55,30)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    b.beam([x+Math.cos(a)*r*.69,y+Math.sin(a)*r*.69,z+.03],[x+Math.cos(a)*r*.845,y+Math.sin(a)*r*.845,z+.03],.082*r,0x243238)
  }
  if(p){
    for(const hours of [true,false]){
      const hand=new Batch()
      const length=hours?r*.506:r*.741
      hand.box(0,length*.408,0,hours?.259:.168,length*1.19,.09,0x16273b)
      hand.orb(0,0,0,.186,.186,.111,0x16364a,7,3)
      const mesh=hand.mesh(undefined,false)
      mesh.position.set(...b.transform(x,y,z+(hours?.085:.133)))
      mesh.rotation.order='YXZ'
      mesh.rotation.y=-Math.atan2(b.s,b.c)
      p.root.add(mesh)
      p.updates.push(sim=>{
        const w=sim.weather, t=w.odd?2*(3*3600+17*60)-w.clock:w.clock
        mesh.rotation.z=-TAU*t/(hours?43200:3600)
      })
    }
  }else{
    b.beam([x,y,z+.051],[x-r*.49,y-r*.124,z+.051],r*.13,0x1a3139)
    b.beam([x,y,z+.054],[x+r*.33,y+r*.588,z+.054],r*.102,0x1a3139)
  }
}
export function gothic(b:Batch,x:number,y:number,z:number,w:number,h:number,col:number,brightness:number){
  b.panel(x,y,z,w,h,col)
  b.panel(x,y,z+.03,w-.28,h-.18,pane,brightness)
  b.panel(x,y,z+.051,.093,h,col)
  b.panel(x,y+h*.178,z+.055,w,.094,col)
  for(let i=0;i<10;i++){
    const a=i*Math.PI/10,d=(i+1)*Math.PI/10
    const at=(a:number,r:number,front=0):Pt=>[x+w*.5*r*Math.cos(a),y+h*.5+w*.5*r*Math.sin(a),z+front]
    b.face(at(a,0),at(a,.92),at(d,.92),null,pane,brightness*.81)
    b.face(at(a,.83,.03),at(a,1.1,.03),at(d,1.1,.03),at(d,.83,.03),col)
  }
}
function finial(b:Batch,x:number,y:number,z:number,r:number,c:number){
  b.cylinder(x,y+.49*r,z,r,r*.99,c,r*.6,8)
  b.cylinder(x,y+2.13*r,z,r*.728,2.31*r,c,.09,8)
  b.orb(x,y+3.27*r,z,.18*r,.18*r,.18*r,0xdab865,6,3)
}
export function steppedRoof(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,c:number) {
  const layers=[[-.11,1.11],[.23,.81],[.74,.62],[1,.04]]
  for(let i=0;i<layers.length-1;i++){
    const corner=(a:number,zs:number,xs:number):Pt=>[x+xs*w*layers[a][1]/2,y+h*layers[a][0],z+zs*d*layers[a][1]/2]
    for(const s of [-1,1]){
      b.face(corner(i,s,-1),corner(i,s,1),corner(i+1,s,1),corner(i+1,s,-1),c)
      b.face(corner(i,-1,s),corner(i,1,s),corner(i+1,1,s),corner(i+1,-1,s),c)
      b.beam(corner(i,1,s),corner(i+1,1,s),.148,0x8a9485)
    }
  }
}
export function flag(b:Batch,x:number,y:number,z:number) {
  b.cylinder(x,y+2.85,z,.061,5.7,0xe2d6c1,.039,6)
  for(const [j,col]of [0xaf3429,0xf5edda,0x204f85].entries()){
    const a=y+5.45-j*.446
    b.face([x,a,z],[x+1.22,a-.32,z+.34],[x+1.22,a-.764,z+.34],[x,a-.446,z],col)
    b.face([x+1.22,a-.32,z+.34],[x+2.62,a-.144,z-.06],[x+2.62,a-.59,z-.06],[x+1.22,a-.764,z+.34],col)
  }
}
export function church(b:Batch,x:number,y:number,z:number,angle:number,scale=1) {
  b.at(x,y,z,angle,()=>{
    const c=0x995033
    b.box(0,5,-8,12,10,25,c)
    b.beam([-6.45,9.8,-8],[0,16,-8],.6,slate,25.5)
    b.beam([6.45,9.8,-8],[0,16,-8],.6,slate,25.5)
    for(const k of [-1,1]){
      for(let i=0;i<5;i++){
        b.box(6.15*k,4.98,-1.9-i*3.96,.76,10,.74,0xb78255)
        b.at(6.032*k,0,-3.8-i*3.96,-k*Math.PI/2,()=>gothic(b,0,5.49,0,1.69,5.61,trim,.46))
      }
    }
    b.box(0,11,3.5,8,22,7.5,c)
    for(const h of [8,16,21.87])b.box(0,h,3.5,8.56,.47,8.01,trim)
    for(let i=0;i<4;i++)b.at(0,0,3.5,i*Math.PI/2,()=>{
      for(const k of [-1,1])gothic(b,1.355*k,12.18,4.057,1.574,4.19,0xdbc39e,.13)
      clock(b,0,19,4.192,2.06)
      finial(b,3.68,22.15,3.68,.71,slate)
    })
    b.cylinder(0,24.95,3.5,3.64,5.93,0xcbb390,3.22,8)
    b.cylinder(0,27.91,3.5,3.9,.77,0x314f56,3.7,8)
    finial(b,0,28.22,3.5,3.73,0x2c6261)
    b.cylinder(0,42.36,3.5,.082,3.7,0xc59049,.09,5)
  })
}
export function centralHall(b:Batch,p:Props,y:number,name:string) {
  const brick=0xa74c33,r=new Rng(238),stone=0xe4c998
  const z=-29.6
  b.at(-8,y,z,0,()=>{
    b.box(0,7,0,110,14.2,14,brick)
    b.extrudeX(-55,55,[[13.91,8.11],[18.72,3.96],[18.72,-3.96],[13.91,-8.11]],slate)
    for(let j=-18;j<=18;j++)b.beam([j*2.98,13.96,8.153],[j*2.98,18.813,3.92],.15,0x79837b)
    for(let j=-17;j<=17;j++){
      const x=3.023*j
      b.box(x+1.53,7.02,7.12,.274,14,.42,0xc28253)
      gothic(b,x,5.178,7.23,1.998,3.959,stone,r.range(.28,1.1))
      gothic(b,x,10.611,7.259,1.829,3.106,stone,r.range(.058,.928))
      if(j%2===0){
        b.box(x,16,7.04,1.98,2.11,1.65,0x515e5c)
        b.panel(x,16,7.935,1.384,1.53,stone)
        b.panel(x,16,7.98,1.141,1.37,pane,.46)
        steppedRoof(b,x,17.1,7.03,2.4,1.88,1.614,0x334b50)
      }
    }
    for(const h of [1.33,2.37,7.96,8.49,13.73,14.12])b.box(0,h,0,110.28,.184,14.762,stone)
    for(const j of [-1,1]){
      const x=20*j
      b.box(x,10.976,1.076,9.7,21.951,15.744,brick)
      for(const k of [-1,1]){
        b.box(x+k*4.6,11.65,8.66,.895,23.39,1.088,0xc48352)
        finial(b,x+k*4.62,23.35,8.72,.682,slate)
      }
      for(let i=-1;i<=1;i++)gothic(b,x+i*2.445,10.349,9.061,1.734,5.207,stone,.74)
      for(const h of [2.6,7.1,14.56,15.026,20.89,21.76])b.box(x,h,1.096,10.01,.267,16.116,stone)
      clock(b,x,18.012,9.3,2.432,p)
      for(const k of [-1,1])b.at(x+k*4.936,0,1.09,-k*Math.PI/2,()=>{
        for(const u of [-5.18,-2.59,0,2.59,5.18])gothic(b,u,17.72,0,1.27,3.02,stone,.56)
      })
      steppedRoof(b,x,22.42,1.078,10.011,15.462,8.25,0x364f5a)
      flag(b,x,30.3,1.07)
      const u=52.5*j
      b.box(u,8.267,0,7.1,16.565,15.868,brick)
      b.box(u,16.341,0,7.45,.665,16.39,stone)
      for(let i=-1;i<=1;i++)gothic(b,u+1.922*i,11.185,8.053,1.384,4.44,trim,.804)
      for(const h of [1.36,2.11,7.93,8.43,14.72,15.71])b.box(u,h,0,7.47,.197,16.421,stone)
      for(const k of [-1,1]){
        b.box(u+k*3.365,8.25,7.928,.602,16.58,.551,0xcc9259)
        finial(b,u+k*3.36,16.734,7.927,.787,slate)
      }
      for(let i=-1;i<=1;i++)gothic(b,u+1.922*i,4.76,8.053,1.31,3.77,stone,.68)
      b.at(u+j*3.647,0,0,-j*Math.PI/2,()=>{
        for(let i=-2;i<=2;i++){
          const a=i*2.795
          gothic(b,a,10.88,0,1.808,4.29,stone,r.range(.21,.87))
          gothic(b,a,4.71,0,1.772,3.66,stone,r.range(.19,.97))
          b.box(a+1.34,8.278,.016,.228,16.53,.213,0xc0824b)
        }
      })
      steppedRoof(b,u,16.746,0,7.664,16.417,5.814,slate)
    }
    b.box(0,8.956,1.325,29.892,17.95,14.76,brick)
    const front=8.783
    for(const k of [-1,1])b.beam([k*15.273,17.867,front],[0,24.007,front],.742,stone,.691)
    b.face([-15.04,17.732,front],[15.04,17.732,front],[0,23.961,front],null,brick)
    for(let i=-4;i<=4;i++)gothic(b,3.052*i,13.292,front+.144,1.85,5.897,stone,.72)
    for(let i=-1;i<=1;i++)gothic(b,7.878*i,4.662,front+.14,5.189,5.335,stone,1.04)
    b.box(0,17.834,front,30.449,.471,.933,stone)
    b.ring(0,21.461,front+.18,1.05,1.05,0xd2a348,8)
    finial(b,0,24.14,front,.535,0x425c57)
  })
  const tex=labelTexture(1024,96,g=>{
    g.fillStyle='#f6e9c4';g.fillRect(0,0,1024,96)
    g.textAlign='center';g.textBaseline='middle'
    g.fillStyle='#332a24';g.font='bold 58px Georgia'
    g.fillText(name.toUpperCase().split('').join(' '),512,52,972)
  })
  placard(p.root,tex,-8,y+19.347,z+9.135,19.51,1.83)
}
export function localHall(b:Batch,y:number,large:boolean,modern:boolean) {
  const w=large?60:26,h=large?9:6,z=large?-27:-14
  if(modern){
    const steel=0xb7c5c4
    b.box(0,y+h*.58,z,w*1.11,h*1.16,14,0x4a6877)
    for(let i=-9;i<=9;i++){
      b.panel(i*w/18,y+h*.574,z+7.05,w/18-.27,h,0x345a72,.25+.51*Math.sin(i*12)**2)
      b.box(i*w/18,y+h*.555,z+7.196,.132,h*1.11,.45,steel)
    }
    for(let j=0;j<=4;j++)b.box(0,y+j*h*.275,z+7.1,w*1.105,.21,.301,steel)
    b.beam([-w*.62,y+h*1.23,z],[w*.37,y+h*2,z],1.04,0xd5dcd5,19.35)
    b.beam([w*.37,y+h*2,z],[w*.64,y+h*.94,z],1.04,steel,19.35)
    for(let i=0;i<9;i++)b.box(w*(i-4)*.137,y+h*.735,z+8.61,.396,h*1.444,.398,steel)
    return
  }
  b.box(0,y+h*.5,z,w,h,9.46,0xb56037)
  b.extrudeX(-w*.524,w*.524,[[y+h,z+5.24],[y+h+3.47,z],[y+h,z-5.24]],0x88412e)
  for(let i=-Math.floor(w/6);i<=Math.floor(w/6);i++){
    gothic(b,i*2.72,y+2.622,z+4.871,1.72,2.735,trim,.65+Math.sin(i*12)*.46)
    if(large)gothic(b,i*2.72,y+6.374,z+4.871,1.47,1.976,trim,.73+Math.sin(i)*.32)
  }
  b.box(0,y+.53,z,w+.317,1.063,9.611,0x8b6952)
  b.box(0,y+h-.28,z,w+.51,.47,9.913,trim)
  b.box(0,y+h*.615,z+1.34,7.282,h*1.235,9.45,0xb16337)
  b.box(0,y+h*1.24,z+1.34,7.82,.43,9.91,trim)
  steppedRoof(b,0,y+h*1.272,z+1.34,7.9,10.7,4.85,slate)
  gothic(b,0,y+2.59,z+6.114,3.187,3.881,trim,.34)
  clock(b,0,y+h*1.19-1.449,z+6.309,1.112)
  flag(b,0,y+h*1.272+4.12,z+1.34)
}
