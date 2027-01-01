import * as T from 'three'
import { wohnhaus } from './germanHomes.ts'
import type { Simulation } from '../core/sim.ts'
import { Rng, TAU, mod, mix, clamp } from '../core/math.ts'
import { Batch, Instances, modelMat, shade, shared, DETAIL_LAYER, type Pt, type Pair } from './kit.ts'

type Shape=()=>Batch
const footfall={value:0}
export const walkingMat=modelMat.clone()
walkingMat.customProgramCacheKey=()=>'walking'
walkingMat.onBeforeCompile=(shader,renderer)=>{
  modelMat.onBeforeCompile(shader,renderer)
  shader.uniforms.footfall=footfall
  shader.vertexShader='uniform float footfall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=sin(footfall*6.9+float(gl_InstanceID)*1.8);
    float leg=1.-smoothstep(0.,.84,position.y);
    float footSide=sign(position.z);
    transformed.x+=footSide*phase*leg*.237;
    transformed.y+=leg*.084*max(0.,footSide*cos(footfall*6.9+float(gl_InstanceID)*1.8));
    transformed.x-=phase*.136*footSide*smoothstep(.17,.258,abs(position.z))*(1.-smoothstep(.82,1.36,position.y));
  `)
}
shared.add(walkingMat)
const models=new Map<string,T.BufferGeometry>()
export function prefab(key:string,fn:Shape) {
  let geo=models.get(key)
  if(!geo){geo=fn().geometry(true);models.set(key,geo)}
  return geo
}

type Stop={at:number,wait:number}
type Moving={offset:number,start:number,end:number,speed:number,across:number,rise:number,angle:number,head:number,sway:number,foot:boolean,stop?:Stop}
// Position on a short local transit line. Cruise, constant braking, standstill,
// then accelerate back to line speed. Both joins preserve velocity.
function stoppingDistance(t:number,m:Moving,stop:Stop){
  const v=Math.abs(m.speed),length=m.end-m.start
  const center=m.speed>0?stop.at-m.start:m.end-stop.at
  const ramp=Math.min(3.35,center/v,(length-center)/v)
  const first=center/v-ramp*.5,hold=first+ramp+stop.wait
  const time=mod(t+m.offset/v,length/v+ramp+stop.wait)
  let d
  if(time<first)d=time*v
  else if(time<first+ramp)d=center-.5*v*(first+ramp-time)**2/ramp
  else if(time<hold)d=center
  else if(time<hold+ramp)d=center+.5*v*(time-hold)**2/ramp
  else d=(time-ramp-stop.wait)*v
  return m.speed>0?d:length-d
}
export class Props {
  pool=new Map<string,Instances>()
  // Coordinates belong to the actual fixture on this deck. Unbuilt
  // lamps and clipped platforms must never leave a halo in mid-air.
  bulbs:number[]=[]
  bulb(x:number,y:number,z:number,r=7.6){this.bulbs.push(x,y,z,r)}
  private levels:{mesh:T.InstancedMesh,high:T.BufferGeometry,low:T.BufferGeometry}[]=[]
  moving=new Map<string,{geo:T.BufferGeometry;items:Moving[];mesh?:T.InstancedMesh}>()
  wheels:{objet:T.Object3D;speed:number;init:number}[]=[]
  updates:((sim:Simulation)=>void)[]=[]
  indoor:T.Object3D[]=[]
  departures?:T.Texture
  root:T.Group
  rng:Rng
  stands?:(key:string,x:number,z:number,w:number,d:number,a:number)=>boolean
  plot?:(x:number,z:number,r:number)=>boolean
  roadRange?:(start:number,end:number,z:number,angle:number,r:number)=>[number,number]
  connects?:(u:number,v:number,angle:number)=>'through'|'foot'|'quay'|undefined
  avenues:{lo:number,hi:number,z:number,y:number,left:boolean,right:boolean}[]=[]
  bank?:(start:number,end:number,z:number,angle:number,w:number)=>[number,number]
  constructor(root:T.Group,seed:string|number){this.root=root;this.rng=new Rng(seed)}
  place(key:string,make:Shape,x:number,y:number,z:number,angle=0,s=1,h=s,d=s){
    if(this.stands&&!this.stands(key,x,z,s,d,angle))return
    let bucket=this.pool.get(key)
    if(!bucket){
      bucket=new Instances(prefab(key,make))
      this.pool.set(key,bucket)
    }
    bucket.put(x,y,z,angle,s,h,d)
    if(key==='lamp')this.bulb(x,y+4.22*h,z,8.7)
  }
  animate(key:string,make:Shape,start:number,end:number,across:number,rise:number,angle:number,speed:number,offset:number,sway=0,foot=false,stop?:Stop){
    if(!this.moving.has(key))this.moving.set(key,{geo:prefab(key,make),items:[]})
    this.moving.get(key)!.items.push({start,end,across,rise,angle,speed,offset,head:speed>0?0:Math.PI,sway,foot,stop})
  }
  private registerDetail(mesh:T.InstancedMesh,key:string){
    if(key.startsWith('de:')){
      const low=prefab('mid-'+key,()=>wohnhaus(+key.slice(3),'middle'))
      this.levels.push({mesh,low,high:mesh.geometry})
      return
    }
    const id=Number(key.match(/^(?:local|person)(\d+)$/)?.[1])
    if(!Number.isInteger(id))return
    const low=prefab('crowd'+id,()=>person(id,true))
    this.levels.push({mesh,low,high:mesh.geometry})
  }
  detail(near:boolean){
    for(const batch of this.levels)batch.mesh.geometry=near?batch.high:batch.low
  }
  complete(){
    for(const [k,p] of this.pool){
      const cast=!k.startsWith('brush')&&!k.startsWith('small')
      const m=p.add(this.root,modelMat,cast)
      if(m){
        m.name=k
        if(!cast)m.layers.set(DETAIL_LAYER)
        this.registerDetail(m,k)
      }
    }
    for(const part of this.indoor)part.layers.set(DETAIL_LAYER)
    for(const [key,group] of this.moving){
      const o=group.mesh=new T.InstancedMesh(group.geo,group.items[0].foot?walkingMat:modelMat,group.items.length)
      o.castShadow=true;o.receiveShadow=true
      o.name=key;this.registerDetail(o,key)
      const box=new T.Box3(),p=new T.Vector3()
      for(const f of group.items){
        const c=Math.cos(f.angle),s=Math.sin(f.angle)
        for(const x of [f.start,f.end])box.expandByPoint(p.set(x*c-f.across*s,f.rise,x*s+f.across*c))
      }
      o.boundingSphere=box.getBoundingSphere(new T.Sphere())
      o.boundingSphere.radius+=group.geo.boundingSphere!.radius+group.geo.boundingSphere!.center.length()+1
      this.root.add(o)
    }
    this.pool.clear()
  }
  move(time:number,wind:number) {
    footfall.value=time
    for(const w of this.wheels)w.objet.rotation.z=w.init-w.speed*wind
    const m=new T.Matrix4(), scale=new T.Vector3()
    for(const group of this.moving.values()){
      const mesh=group.mesh!
      group.items.forEach((item,i)=>{
        const {start,end,speed,angle,across,rise,offset,sway,foot}=item
        const d=item.stop?stoppingDistance(time,item,item.stop):mod(time*speed+offset,end-start),x=start+d
        const k=clamp(Math.min(d,end-start-d)/Math.max(item.stop?14:1.1,Math.abs(speed)*.64))
        const z=across+sway*Math.sin(time*.41+offset)
        const y=rise+(foot?.021*Math.abs(Math.sin(time*6.9+i)):.014*sway*Math.cos(time*1.1+offset))
        m.makeRotationY(-angle-item.head)
        m.scale(scale.set(k,k,k))
        m.setPosition(x*Math.cos(angle)-z*Math.sin(angle),y,x*Math.sin(angle)+z*Math.cos(angle))
        mesh.setMatrixAt(i,m)
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  tree(x:number,y:number,z:number,height=6,type='park'){
    const r=this.rng,v=r.int(0,3)
    this.place('tree'+type+v,()=>tree(type,v),x,y,z,r.next()*TAU,height*.134,height*.14,height*.134)
  }
  shrub(x:number,y:number,z:number,h=1.2){
    const c=this.rng.int(0,3)
    this.place('brush'+c,()=>{
      const b=new Batch()
      b.orb(0,.53,0,.82,.62,.74,[0x95b64d,0x518950,0x689436,0xa3be44][c],7,4)
      return b
    },x,y,z,0,h)
  }
  person(x:number,y:number,z:number,angle=0){
    const i=this.rng.int(0,9)
    this.place('local'+i,()=>person(i),x,y,z,angle,this.rng.range(.89,1.06))
  }
  lamp(x:number,y:number,z:number,angle=0){
    this.place('lamp',lamp,x,y,z,angle)
  }
  // Bespoke plazas have their own paving but can share the timed cars
  // of both connecting roads, even when the harbour faces the other way.
  plaza(lo:number,hi:number,z:number,y:number,n:number){
    const left=this.connects?.(lo,z,0)==='through',right=this.connects?.(hi,z,0)==='through'
    if(left||right)this.avenues.push({lo,hi,z,y,left,right})
    this.traffic(lo,hi,z,y,0,n,left||right)
  }
  traffic(start:number,end:number,z:number,y:number,angle=0,n=8,through=false,german=false){
    const s=this.rng
    for(const dir of [-1,1]){
      const speed=dir*s.range(5.1,8.6)
      for(let j=0;j<n;j++){
        const index=s.int(0,6)
        const phase=(j+s.range(.03,.6))*(end-start)/n
        if(!through)this.animate((german?'da':'auto')+index,()=>car(index,german),start,end,z+dir*1.56,y,angle,speed,phase)
      }
    }
  }
  cycle(start:number,end:number,z:number,y:number,angle=0,n=6){
    if(this.roadRange){
      const pair=this.roadRange(start,end,z,angle,1.47)
      n=Math.round(n*(pair[1]-pair[0])/(end-start))
      start=pair[0];end=pair[1]
    }
    for(let j=0;j<n;j++){
      const i=this.rng.int(0,5),d=j%2?1:-1
      this.animate('bike'+i,()=>bicycle(i,true),start,end,z+.43*d,y,angle,d*this.rng.range(2.7,3.8),this.rng.range(0,end-start))
    }
  }
  boat(start:number,end:number,z:number,y:number,angle=0,big=false,count=4){
    const margin=big?27.21:8.1
    start+=margin;end-=margin
    if(end-start<margin*2)return
    count=Math.min(count,Math.max(1,Math.floor((end-start)*.8/margin)))
    for(let j=0;j<count;j++){
      const n=big?3:this.rng.int(0,2),sign=j%2?1:-1
      this.animate('ship'+n,()=>big?boat(n):launch(n),start,end,z+sign*(big?9:2.48),y,angle,sign*(big?2:1.36),((j+.32)*(end-start)/count),big?.42:.16)
    }
  }
  windmill(x:number,y:number,z:number,angle:number,h=1,modern=false){
    const b=new Batch(),r=new Batch()
    if(!modern){
      b.cylinder(0,2.76,0,3.61,5.52,0xab4b2d,3.12,12)
      b.cylinder(0,5.64,0,4.355,.32,0xe9dbc3,4.355,12)
      b.cylinder(0,9,0,3.02,6.8,0x2d6150,1.72,10)
      b.cylinder(0,12.42,0,2.12,.42,0xf4f0d9,2.12,10)
      b.cylinder(0,13.3,0,2.34,1.76,0x27373c,1.33,10)
      b.cylinder(0,14.41,0,1.34,.47,0x27373c,.1,10)
      for(let j=0;j<12;j++)b.at(0,0,0,TAU*j/12,()=>{
        b.beam([0,3.18,3.18],[0,5.54,4.26],.131,0x53413a)
        b.box(0,6.25,4.1,.11,1.01,.11,0xf4e9d3)
        b.box(0,6.71,4.1,2.23,.09,.14,0xf4e9d3)
        if(j%2===0){
          b.box(0,3.69,3.18,.88,1.15,.17,0xf4e7db)
          b.panel(0,3.68,3.28,.65,.95,0x244045,.7)
          b.box(0,9.57,2.36,.74,1,.13,0xf8f1df)
          b.panel(0,9.57,2.44,.53,.78,0x192d32,.91)
        }
      })
      b.box(0,1.29,3.43,1.56,2.61,.26,0x173932)
      b.box(0,12.98,2.47,.81,.67,1.8,0xc5c6ab)
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2
        const at=(x:number,y:number,z=0):Pt=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z]
        r.beam(at(0,0),at(0,11.55),.223,0x413c30)
        r.beam(at(1.66,2),at(1.66,11.51),.108,0x432e24)
        for(let i=0;i<=16;i++){
          r.beam(at(-.14,2+.57*i),at(1.73,2+.57*i),.065,0x7d5130)
        }
        r.face(at(.14,2.4,.02),at(1.54,2.6,.02),at(1.54,11.44,.02),at(.13,11.44,.02),0xfff0d0)
        r.beam(at(.24,2.3,.09),at(.24,11.36,.09),.079,0xb75437)
      }
      r.orb(0,0,.38,.55,.55,.56,0xb53228)
    }else{
      b.cylinder(0,15,0,.86,30,0xecf1ee,.42,9)
      b.box(0,30.15,-.6,1.7,1.57,3.82,0xf8f7f1)
      b.box(0,31.01,-1.4,.26,.24,.25,0xef4642,-1.7)
      for(let i=0;i<3;i++){
        const a=i*TAU/3
        const p=(u:number,v:number):Pt=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),0]
        r.face(p(-.24,0),p(.8,2.71),p(.21,16.3),p(-.47,4.3),0xfffcf7)
        r.beam(p(.18,0),p(.01,15.42),.18,0xcccfc9)
      }
      r.orb(0,0,.066,.85,.82,.97,0xf4f7f8)
    }
    const g=new T.Group()
    g.position.set(x,y,z);g.rotation.y=-angle;g.scale.setScalar(h)
    b.add(g)
    const m=r.mesh()
    m.position.set(0,modern?30.14:12.92,modern?1.74:3.52)
    g.add(m);this.root.add(g)
    this.wheels.push({objet:m,init:this.rng.next()*TAU,speed:modern?.78:.38})
  }
}
function tree(type:string,id:number){
  const b=new Batch(),r=new Rng(71*id+596)
  const size=[0x62992e,0x86b239,0x4d8a43,0xa3b63b][id]
  const pine=type==='pine',pop=type==='poplar'
  b.cylinder(0,1.76,0,.204,3.56,0x67492e,.116,7)
  if(pine){
    for(let i=0;i<3;i++)b.cylinder(0,3.04+i*1.35,0,1.87-i*.31,3.5,[0x377659,0x437c55,0x568d57,0x327965][id],0,9)
  }else if(pop){
    b.orb(0,4.71,0,1.27,3.81,1.18,size,7,6)
    b.orb(.39,6,0,.77,2.6,.84,shade(size,1.08),6,4)
  }else{
    const c=type==='pink'?[0xec99ac,0xefb4c6,0xe8829a,0xffc1cf][id]:size
    for(let j=0;j<4;j++){
      const a=j*1.57+id
      const x=Math.cos(a),z=Math.sin(a)
      b.beam([0,1.64,0],[1.21*x,3.93,1.29*z],.125,0x6f5637)
      b.orb(1.04*x,4.18+r.next()*.49,1.17*z,1.63,1.73,1.72,shade(c,r.range(.7,1.15)),7,4)
    }
    b.orb(.16,5.52,.09,2.12,1.925,1.962,shade(c,1.18),8,5)
    b.orb(-.72,5.94,.74,1.37,1.31,1.34,shade(c,1.26),6,4)
  }
  return b
}
const coats=[0xf4a91b,0xa8322b,0x338698,0x243558,0x864267,0x2869af,0xebd0a9,0xf46e39,0x398061,0x8f7761]
export function person(id:number,small=false){
  const b=new Batch(),c=coats[id%coats.length],skin=[0xf5c79c,0xe6b082,0x995b40,0xe7ad87][id%4]
  const hair=[0x563428,0x312820,0x1f2125,0xb6723c,0x623a2c,0xe4ae65,0x3f281e,0x7b543c,0x36241c,0xb3a79b][id]
  const pants=[0x26394a,0x36445b,0x3a333a,0x384259,0x403339,0x646977,0x344353,0x293654,0x283345,0x504644][id]
  const tall=id===1||id===6
  if(small){
    // Repeat the coat, bag, cap and stance where they span only a few pixels.
    for(const k of [-1,1]){
      b.box(0,.439,k*.101,.152,.865,.153,pants)
      b.box(.043,1.148,k*.239,.143,.488,.153,c)
    }
    b.orb(0,1.123,0,.202,.434,.281,c,6,3)
    b.orb(.029,1.628,0,.18,.223,.187,skin,6,3)
    b.orb(-.019,1.759,0,.2,.148,.194,id===0?0x284575:id===7?0xb5302b:hair,6,3)
    if(id%3===1||id===8)b.box(-.211,1.14,0,.23,.482,.346,id===1?0x233a4a:0x8d6240)
    if(id===3||id===9)b.box(.04,.352,.355,.4,.604,.232,id===3?0x935b34:0x294553)
    return b
  }
  for(const k of [-1,1]){
    const z=k*.099,a=k*(id%3===0?.071:.026)
    b.beam([0,.838,z],[a,.395,z],.166,pants,.145)
    b.beam([a,.46,z],[a*.34,.124,z*1.17],.145,pants,.134)
    b.orb(.054+a*.34,.086,z*1.17,.155,.088,.089,id===5||id===1?0xe3daca:0x393332,6,3)
  }
  b.orb(0,1.108,0,.166,.363,.239,c,8,5)
  b.cylinder(0,.954,0,.205,.39,c,.171,8)
  b.orb(-.005,1.313,0,.172,.144,.261,c,7,4)
  b.cylinder(.013,1.475,0,.081,.195,skin,.076,6)
  if(tall)b.cylinder(-.022,1.428,0,.169,.073,id===6?0xca3f28:0xe5b25c,.162,8)
  b.orb(.023,1.644,0,.175,.202,.169,skin,9,6)
  b.orb(-.029,1.739,0,.194,.161,.193,hair,9,5)
  b.orb(-.119,1.64,0,.103,tall?.242:.123,.167,hair,7,4)
  b.orb(.126,1.645,.008,.088,.047,.042,skin,6,3)
  b.beam([.175,1.568,-.029],[.174,1.572,.029],.009,0x925244)
  if(id===3||id===6||id===9){
    // Round spectacles, including their temples over the ears.
    b.at(.189,1.676,0,Math.PI/2,()=>{
      for(const k of [-1,1]){
        b.ring(.072*k,0,0,.055,.009,0x443428,9)
        b.beam([k*.119,.005,0],[k*.174,-.017,.186],.012,0x443428)
      }
      b.box(0,.012,0,.046,.01,.011,0x443428)
    })
  }
  if(id===2||id===4){
    const m=id===2?0xd65c25:0x183962
    for(const k of [-1,1]){
      b.orb(.01,1.647,.186*k,.082,.099,.045,m,7,4)
      b.beam([.008,1.65,k*.19],[-.006,1.801,k*.187],.033,m)
      b.beam([-.006,1.801,k*.187],[0,1.897,k*.083],.033,m)
    }
    b.box(0,1.898,0,.043,.03,.188,m)
  }
  if(tall||id===8){
    const scarf=id===6?0xcc4329:id===8?0xeda82e:0xeab15e
    b.cylinder(.013,1.418,0,.157,.091,scarf,.153,9)
    b.beam([.138,1.433,.043],[.187,1.137,.064],.088,scarf,.054)
    b.box(.199,1.18,.063,.029,.025,.09,0xfef3de)
  }
  for(const k of [-1,1]){
    b.orb(.176,1.671,k*.069,.017,.024,.017,0x322622,5,3)
    b.orb(.006,1.617,k*.167,.038,.051,.024,skin,5,3)
    const bend=(id===1||id===5)&&k===1
    const hand:Pt=bend?[.256,1.144,.208]:[.066,.894,k*.267]
    const elbow:Pt=[bend?.077:-.002,1.109,k*.281]
    b.beam([0,1.359,k*.195],elbow,.137,c,.135)
    b.beam(elbow,hand,.131,c,.128)
    b.orb(...hand,.065,.088,.07,skin,6,3)
    if(bend)b.beam([.24,1.115,.183],[.292,1.299,.183],.039,0x253344,.093)
  }
  if(id===0||id===7){
    const cap=id===0?0x284575:0xb5302b
    b.orb(-.009,1.793,0,.217,.143,.204,cap,8,4)
    b.orb(.151,1.762,0,.179,.031,.186,cap,7,3)
  }
  if(id%3===1||id===8){
    for(const k of [-1,1])b.beam([.09,1.408,.127*k],[.161,1.079,k*.145],.041,0x38383b,.062)
    b.orb(-.196,1.148,0,.163,.316,.213,id===1?0x233a4a:0x8d6240,7,5)
    b.box(-.309,1.044,0,.086,.184,.247,0x5d4632)
  }
  if(id===3||id===9){
    b.box(.04,.352,.355,.4,.604,.232,id===3?0x935b34:0x294553)
    for(const y of [.168,.523])b.box(.04,y,.355,.415,.043,.245,id===3?0x563925:0x527483)
    b.box(.162,.593,.47,.083,.085,.025,0xffcf45)
    b.box(.04,.768,.355,.044,.29,.051,0x3d4043)
    for(const k of [-1,1])b.orb(.04+.131*k,.055,.356,.059,.057,.071,0x333434,5,3)
  }
  return b
}
export function bicycle(id:number,rider:boolean){
  const b=new Batch(),c=[0x363844,0x226d89,0xd73f26,0xffbe19,0x144a80,0x626761][id%6]
  for(const x of [-.548,.548]){
    b.ring(x,.34,0,.346,.055,0x222c34,10)
    b.ring(x,.34,.007,.29,.027,0xb0b4ab,10)
    b.beam([x,.34,0],[.009,.374,0],.061,c)
    b.beam([x,.34,0],[x-.134,.923,0],.055,c)
    b.beam([x,.34,0],[-.16,.85,0],.054,c)
  }
  b.beam([-.16,.84,0],[.416,.864,0],.054,c)
  b.beam([-.16,.84,0],[0,.34,0],.067,c)
  b.box(.404,.977,0,.051,.052,.51,0x282e33)
  b.box(-.159,.92,0,.23,.085,.18,0x4d3527)
  if(rider){
    b.beam([-.146,.919,0],[.041,1.54,0],.34,coats[id],.438)
    b.orb(.103,1.735,0,.179,.215,.178,0xe9b28c,6,4)
    b.orb(.065,1.862,0,.204,.139,.195,0x3b322b,6,4)
    for(const s of [-1,1]){
      b.beam([0,1.441,s*.194],[.43,1,s*.215],.139,coats[id])
      b.beam([-.114,.92,.119*s],[.197,.67,.124*s],.152,0x363849)
      b.beam([.196,.67,.124*s],[.011,.37+.14*s,.113*s],.137,0x363849)
    }
  }
  return b
}
export function lamp(){
  const b=new Batch()
  b.cylinder(0,1.915,0,.102,3.83,0x284446,.052,7)
  b.cylinder(0,.346,0,.172,.692,0x273538,.142,7)
  b.cylinder(0,3.92,0,.227,.153,0x2d3b3e,.251,7)
  b.cylinder(0,4.222,0,.217,.517,0xffedbc,.312,6,-1.06)
  b.cylinder(0,4.596,0,.39,.248,0x294143,.131,7)
  b.orb(0,4.752,0,.095,.117,.095,0x263b3b,5,3)
  return b
}
export function car(id:number,german=false){
  const b=new Batch(),c=[0xf9e9d2,0xc94431,0x3f85af,0xf8bd21,0xa5a69d,0x25445a,0xf5f4ed][id]
  b.box(0,.627,0,3.89,.83,1.693,c)
  b.box(-.153,1.16,0,2.45,.69,1.553,0x263e50)
  b.box(-.159,1.526,0,2.31,.116,1.582,c)
  b.box(-1.869,.978,0,.286,.58,1.531,c)
  for(const s of [-1,1]){
    b.box(-.291,1.224,.783*s,.14,.515,.049,c)
    for(const x of [-1.21,1.21]){
      b.ring(x,.362,s*.859,.362,.35,0x202335,9)
      b.ring(x,.362,s*.87,.224,.196,0xbabdb4,8)
    }
    b.box(1.972,.822,s*.55,.061,.217,.42,0xffffe5,-1.7)
    b.box(-1.968,.843,s*.56,.071,.213,.416,0xff361c,-1.4)
  }
  if(german)for(const side of [-1,1]){
    b.box(side*1.961,.574,0,.071,.168,.552,0xf6f5e9)
    b.box(side*2.002,.575,side*.243,.012,.163,.066,0x184290)
  }
  else b.box(1.963,.579,0,.072,.182,.54,0xf8bc22)
  return b
}
// The city tours use low-profile glass roofs to pass under masonry arches.
export function launch(n:number){
  const b=boat(n)
  for(let j=1;j<b.v.length;j+=3)b.v[j]=.795*Math.min(2.151,b.v[j])
  return b
}
export function boat(n:number){
  const b=new Batch()
  const large=n===3,half=large?23:n===2?6.4:4.6,w=large?4.1:1.492
  const c=[0x223f57,0xab4032,0x327376,0x2e4455][n],h=large?2:1
  b.box(0,.23*h,0,half*2,.69*h,w*2,c)
  for(const s of [-1,1]){
    b.face([half*s,.6*h,w],[half*s,.6*h,-w],[(half+w)*s,.62*h,0],null,0xb19d79)
    b.face([half,.6*h,s*w],[half+w,.62*h,0],[half+w-.29,-.017,0],[half,-.11,w*s],c)
    b.face([-half,.6*h,s*w],[-half-w,.62*h,0],[-half-w+.344,-.017,0],[-half,-.11,w*s],c)
    b.box(0,.609*h,s*w,half*2,.138,.137,0xe9e1cb)
    for(let i=-half+1;i<half;i+=3)b.box(i,.44*h,s*(w+.096),.39,.5,.16,0x273739)
    for(let j=0;j<3;j++){
      const x=-half-1.7-j*1.33
      b.face([x,.026,s*w],[x-3,.028,s*(w+1.61)],[x-4,.025,s*(w+1.763)],[x-.22,.024,s*(w-.05)],0xc1e3dd)
    }
  }
  const x=large?-18:-.52
  b.box(x,1.24*h,0,large?6:half*1.44,1.217*h,w*1.67,0xeae5cb)
  b.box(x,1.46*h,0,large?6.09:half*1.44+.065,.62*h,w*1.712,0x325566,.69)
  b.box(x,1.95*h,0,large?6.3:half*1.47,.196*h,w*1.82,n===1?0xfef4e2:0xe5b153)
  if(large){
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const col=[0x983928,0x2d6686,0xbf7831,0xb64e37,0x46685a][(i+j)%5]
      b.box(-9+6.9*i,2.5,2.42*(j-1),6.78,2.7,2.39,col)
    }
  }else{
    for(let j=-half*.61;j<half*.78;j+=1.12)b.box(j+x,1.47,0,.108,.86,w*1.74,white)
  }
  b.cylinder(x-1,2.36*h,0,.057,.74*h,0x454c4b,.057,5)
  return b
}
const white=0xf2ebd9
