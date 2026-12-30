// Three two-track bridges at Köln. The model station throat is compressed,
// but each of the nine arches is built around the running track, including
// its end tangents and the two footways on the outside of the crossing.
import type {Link} from '../core/network.ts'
import {Rng, type Pose} from '../core/math.ts'
import type {Batch, Pt} from './kit.ts'
const zinc=0x70a498,green=0x357165,under=0x245249,edge=0x9cbcad
const offset=(p:Pose,d:number,h:number):Pt=>[p.x-p.dz*d,p.y+h,p.z+p.dx*d]

export function hohenzollern(b:Batch,e:Link,left:number,right:number){
  const sBahn=e.floorA.rhinePair
  const ribs=sBahn?[-5.28,5.28]:[-14.47,0,14.47]
  const ends=[0,.292,.702,1].map(v=>left+(right-left)*v)
  const width=ribs.at(-1)!,side=sBahn?-1:1
  const rand=new Rng('Rhein'+e.id)
  const iron=sBahn?0x4e8174:green
  for(const s of ends){
    const p=e.point(s),bank=s===left||s===right
    b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
      const height=p.y+.52
      b.box(0,-1.22-height*.5,0,4.51,height,2*width+2.7,0x817564)
      b.box(0,-1.247,0,5.34,.736,2*width+3.46,0xb1a893)
      b.box(0,-1.724,0,5.11,.263,2*width+3.25,0x635c50)
      for(const k of [-1,1]){
        const z=k*(width+1.19)
        b.cylinder(0,-1.43-height*.5,z,2.541,height,0x887b6d,2.261,8)
        b.cylinder(0,-1.25,z,2.58,.52,0xb4aa94,2.55,8)
        if(bank&&side===k){
          b.box(0,.79,z+k*2.9,2.26,4.45,1.97,0x716652)
          b.box(0,3.062,z+k*2.9,2.637,.413,2.458,0xb8ac96)
          b.box(0,3.453,z+k*2.9,1.868,.365,1.766,0x83755e)
          b.cylinder(0,3.92,z+k*2.9,.339,.65,0xffde91,.344,8,1.27)
        }
      }
      for(const z of ribs)b.box(0,-.438,z,1.446,.852,.97,under)
    })
  }
  for(let j=0;j<3;j++){
    const central=j===1,count=central?16:12,height=central?20.92:14.34
    const p=(i:number)=>e.point(ends[j]+i*(ends[j+1]-ends[j])/count)
    const f=(i:number)=>2.38+4*(i/count)*(1-i/count)*height
    for(let i=0;i<count;i++){
      const a=p(i),c=p(i+1),ha=f(i),hc=f(i+1)
      const bar=(z:number,h:number,w:number,k:number,col:number,d=w)=>b.beam(offset(a,z,h),offset(c,z,k),w,col,d)
      for(const z of ribs){
        bar(z,ha,.754,hc,iron,.611)
        bar(z,ha+.391,.143,hc+.391,edge,.729)
        bar(z,ha-.444,.154,hc-.444,under,.748)
        bar(z,-.418,1.386,-.418,iron,.762)
        bar(z,.265,.14,.265,zinc,.86)
        b.beam(offset(a,z,.184),offset(a,z,ha),.326,iron,.425)
        if(i===count-1)b.beam(offset(c,z,.184),offset(c,z,hc),.326,iron,.425)
        const mid=p(i+.5)
        b.beam(offset(a,z,ha-.23),offset(mid,z,.164),.264,zinc,.219)
        b.beam(offset(c,z,hc-.23),offset(mid,z,.164),.264,zinc,.219)
        if(i%2===0)bar(z,ha-.32,.103,hc-.32,0x98b8a7,.51)
      }
      if(ha>8.38)b.beam(offset(a,-width,ha-.15),offset(a,width,ha-.15),.59,iron,.496)
      for(let k=0;k<ribs.length-1;k++){
        const l=ribs[k],r=ribs[k+1]
        if(Math.min(ha,hc)>8.38){
          b.beam(offset(a,l,ha-.36),offset(c,r,hc-.36),.201,zinc)
          b.beam(offset(a,r,ha-.36),offset(c,l,hc-.36),.201,zinc)
        }
        if(i%3===1){
          b.beam(offset(a,l,7.18),offset(a,r,7.18),.184,under,.26)
          for(const m of [-1,1]){
            const d=(l+r)*.5+m*(sBahn?2.46:4.545)
            b.beam(offset(a,d,7.18),offset(a,d,5.957),.074,under)
          }
        }
      }
      const railing=side*(width+3.18)
      bar(side*(width+1.631),-.12,.31,-.12,0xb9ad94,3.36)
      bar(railing,.638,.085,.638,iron)
      bar(railing,1.39,.105,1.39,zinc)
      b.beam(offset(a,railing,-.05),offset(a,railing,1.42),.123,iron)
      b.beam(offset(a,railing,.0),offset(a,side*width,-1.06),.249,under)
      // Tiny clusters of red, brass and enamel locks hung on the mesh.
      for(let q=0;q<9;q++){
        const [x,y,z]=offset(p(i+(q+.5)/9),railing,rand.range(.41,1.03))
        b.box(x,y,z,rand.range(.345,.567),rand.range(.25,.642),.165,
          rand.pick([0x9d4232,0xc14735,0xae6a37,0x9a644e,0xdca345,0x8b3d32]))
      }
      if(i%4===1){
        const [x,y,z]=offset(a,railing,0)
        b.cylinder(x,y+1.96,z,.092,3.975,under,.065,6)
        b.cylinder(x,y+4.138,z,.235,.431,0xffdf9f,.305,6,1.32)
        b.cylinder(x,y+4.456,z,.339,.239,under,.126,6)
      }
      if(rand.next()<.32){
        const [x,y,z]=offset(a,side*(width+1.92),0)
        b.box(x,y+.418,z,.363,.866,.333,0x373f4b)
        b.cylinder(x,y+1.067,z,.258,.783,rand.pick([0xe2a239,0x427a83,0x853b35,0x343645]),.203,6)
        b.orb(x,y+1.583,z,.172,.202,.171,0xd29b6c)
      }
    }
  }
}
