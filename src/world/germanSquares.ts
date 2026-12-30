import {Batch} from './kit.ts'
import {person,type Props} from './props.ts'
import {clock} from './germanHalls.ts'
import type {Station} from '../core/network.ts'

const slate=0x3b5159,stone=0xc3b397,light=0xe2d4b7,glass=0x364954,bronze=0x428779,gold=0xefb330
const pi=Math.PI
function peak(b:Batch,x:number,y:number,z:number,r:number,h:number){
  b.cylinder(x,y+h*.3,z,r,h*.6,stone,r*.81,6)
  b.cylinder(x,y+h*.819,z,.92*r,h*.44,slate,.029,6)
  b.orb(x,y+h*1.046,z,.098,.148,.098,gold)
}
function arcade(b:Batch,x:number,z:number,h:number,w:number){
  const y=h*.53
  b.panel(x,y,z,w,h,glass,.124)
  for(const k of [-1,1]){
    b.box(x+k*w*.54,y,z+.119,.2,h*1.064,.29,light)
    b.beam([x+w*.51*k,h*.856,z+.211],[x,h*1.114,z+.211],.236,light)
    b.box(x+k*w*.223,y,z+.064,.128,h*.974,.127,stone)
  }
}

function puppets(p:Props,x:number,y:number,z:number){
  for(const tier of [0,1]){
    const figures=new Batch()
    for(let j=0;j<10;j++)figures.at(0,0,0,j*pi/5,()=>{
      const clothes=[0xce3932,0x2380be,0xe3c747,0x148466][j%4]
      figures.cylinder(0,.39,1.873,.281,.694,clothes,.187,6)
      figures.orb(0,.918,1.871,.198,.204,.18,0xdfae85)
      figures.cylinder(0,1.161,1.867,.232,.267,clothes,.042,6)
      figures.beam([0,.631,1.914],[.399,1.084,1.939],.108,clothes)
    })
    const m=figures.mesh()
    m.position.set(x,y+tier*2.396,z)
    p.root.add(m)
    p.updates.push(sim=>{
      const t=sim.weather.clock%86400
      const hour=Math.floor(t/3600)
      const seconds=t%3600
      const show=hour===11||hour===12
      const phase=show?Math.min(1,seconds/137):0
      m.rotation.y=(tier?1:-1)*2*pi*phase
    })
  }
}

function tower(b:Batch,p:Props,x:number,y:number,z:number){
  b.at(x,y,z,0,()=>{
    b.box(0,17.52,0,9,35.04,9,stone)
    for(const h of [5.4,11.99,18.3,25.6,33.325,35.234])b.box(0,h,0,9.85,.627,9.85,light)
    for(let i=0;i<4;i++)b.at(0,0,0,.5*pi*i,()=>{
      for(const k of [-1,1]){
        b.box(4.283*k,17.156,4.265,.823,34.255,.895,light)
        peak(b,4.289*k,34.198,4.312,.75,6.238)
        b.panel(1.154*k,29.392,4.515,1.729,5.504,glass,.236)
        b.beam([k*2.124,31.744,4.581],[k*1.121,33.027,4.581],.249,light)
        b.panel(k*1.459,8.92,4.539,2.188,4.283,glass,.112)
      }
    })
    b.cylinder(0,36.22,0,4.911,2.127,stone,4.465,8)
    b.cylinder(0,40.1,0,4.522,6.053,slate,1.782,8)
    b.cylinder(0,44.42,0,1.984,2.82,stone,1.753,8)
    b.cylinder(0,49.471,0,2.23,7.465,slate,.143,8)
    for(let j=0;j<8;j++){
      const a=j*pi/4
      peak(b,3.577*Math.cos(a),35.62,3.577*Math.sin(a),.607,6.159)
    }
    b.cylinder(0,53.792,0,.202,2.77,gold,.067)
    b.orb(0,54.439,0,.433,.753,.41,gold)
    b.panel(0,15.825,4.58,6.486,6.42,glass)
    for(const h of [12.98,15.401,17.839]){
      b.cylinder(0,h,4.847,2.803,.553,bronze,2.773,12)
      b.cylinder(0,h+.259,4.847,2.811,.134,light,2.811,12)
    }
    b.cylinder(0,18.905,4.8,2.854,1.799,bronze,1.08,8)
    for(const k of [-1,1])b.box(k*2.489,15.331,5.914,.169,4.99,.227,bronze)
    b.ring(0,22.798,4.631,2.583,2.6,0x493e30,32)
    b.ring(0,22.798,4.653,2.421,.167,gold,32)
    arcade(b,0,4.66,4.982,3.51)
  })
  clock(p,x,y+22.798,z+4.708,4.301)
  puppets(p,x,y+13.316,z+4.872)
}

export function marienplatz(st:Station,b:Batch,p:Props){
  const y=st.ground,z=-78
  b.box(0,y-.092,-59,141,.438,66,0xb6b0a8)
  for(let i=-15;i<=15;i++)b.slab(i*4.5,y+.131,-44,.093,36,0xd2cbbd)
  for(let j=0;j<9;j++)b.slab(0,y+.132,-27-4.5*j,139,.101,0xd2cbbd)
  b.at(0,y,z,0,()=>{
    b.box(0,8.713,0,95.519,17.4,18.226,stone)
    b.extrudeX(-48,48,[[17.4,-9.474],[25,-1.242],[25,1.244],[17.4,9.474]],slate)
    for(const v of [5.388,9.466,13.198,17.283])b.box(0,v,0,96,.371,19.439,light)
    for(let i=-12;i<=12;i++){
      const x=3.779*i
      if(Math.abs(x+7.56)<5.44)continue
      arcade(b,x,9.127,4.961,2.68)
      b.box(x+1.832,9.217,9.435,.366,17.428,.879,light)
      for(let j=0;j<3;j++)for(const k of [-1,1]){
        const h=7.587+j*3.769
        b.panel(x+k*.666,h,9.135,.982,2.498,glass,(j+i)%4===0?.611:.073)
        b.box(x+k*.666,h-1.192,9.377,1.346,.266,.774,stone)
        b.box(x+k*.666,h-.956,9.647,1.232,.225,.386,j%2?0xb43836:0x32704d)
      }
      if(i%4===0){
        b.face([x-4.141,17.47,9.261],[x+4.141,17.47,9.261],[x,25.873,9.261],null,stone)
        for(const k of [-1,1])b.beam([x+4.356*k,17.386,9.4],[x,25.894,9.4],.435,light)
        b.ring(x,20.517,9.436,1.372,1.371,glass,16)
        b.ring(x,20.517,9.47,1.488,.221,light,16)
        peak(b,x,25.538,9.316,.397,2.433)
      }else if(i%2)peak(b,x+1.83,17.45,9.445,.416,3.787)
    }
    for(const s of [-1,1]){
      const x=s*47.316
      b.cylinder(x,10.321,8.11,2.715,20.642,stone,2.717,8)
      b.cylinder(x,23.772,8.11,3.184,7.282,slate,.124,8)
      peak(b,x,27.261,8.11,.37,2.726)
    }
  })
  tower(b,p,-7.56,y,z+9.754)
  // Mariensäule, the meeting point in front of the town hall.
  const x=5.31,v=-33.5
  for(let i=0;i<4;i++)b.box(x,y+.231+i*.267,v,4.511-i*.837,.314,4.511-i*.837,0xc5b290)
  b.cylinder(x,y+5.208,v,.453,8.673,0xb07c5b,.376)
  b.box(x,y+9.567,v,1.316,.532,1.316,gold)
  b.cylinder(x,y+10.367,v,.552,1.221,gold,.294)
  b.orb(x,y+11.148,v,.31,.385,.324,gold,8,5,.471)
  for(let i=0;i<71;i++){
    const a=p.rng.range(-54,54),c=p.rng.range(-59,-27)
    if(Math.abs(c+44.754)>5&&Math.abs(a-5.31)>2.12)p.person(a,y+.157,c,p.rng.range(0,pi*2))
  }
  for(const a of [-53,-48,-43,26,31,36,41]){
    b.cylinder(a,y+1.694,-55,.066,3.218,light)
    b.cylinder(a,y+3.017,-55,2.268,.769,a>0?0xf3e5c6:0xad2c2a,.11,10)
    b.cylinder(a,y+1.153,-55,.947,.143,stone)
    for(let j=0;j<4;j++)p.place('person'+j,()=>person(j),a+Math.cos(j*pi/2)*1.471,y+.188,-55+Math.sin(j*pi/2)*1.471,j*pi/2+pi)
  }
}
