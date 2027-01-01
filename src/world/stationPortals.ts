import type {Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'
import {islands} from '../core/fixtures.ts'

type Plate=(p:Props,x:number,y:number,z:number,w:number,a:number)=>void
type Detail={p:Props,gl:Batch,clock:Plate,badge:Plate,lettering:(p:Props,s:string,x:number,y:number,z:number,w:number,h:number,a:number)=>void}
const pi=Math.PI,glass=0x34515b,iron=0x364950,teal=0x537f77,zinc=0x849694,pearl=0xe7e5d9,sand=0xe1ceb0

// Raised stone portals, with the window fitted to the arch rather than a
// semicircle on a blank wall. All coordinates here are on the local facade.
function fanlight(b:Batch,r:number,sill:number,h:number,rise:number,detail:boolean){
  const n=detail?16:8,crown=sill+h
  b.panel(0,sill+h*.5,.019,r*2,h,glass,.28)
  const arc=(i:number):Pt=>[r*Math.cos(i*pi/n),crown+rise*Math.sin(i*pi/n),.025]
  for(let i=0;i<n;i++){
    const a=arc(i),q=arc(i+1)
    b.face(a,q,[0,crown,.025],null,glass,.249)
    if(detail)b.beam(a,q,.385,sand,.44)
  }
  if(!detail)return
  for(let j=-3;j<=3;j++){
    const u=j*.25,height=h+rise*Math.sqrt(1-u*u)
    b.box(u*r,sill+height*.5,.094,.118,height,.157,iron)
  }
  for(const y of [sill+h*.5,crown,crown+rise*.56]){
    const w=y>crown?r*1.658:r*2
    b.box(0,y,.134,w,.136,.179,zinc)
  }
  for(const k of [-1,1])b.box(k*r,sill+h*.5,.038,.411,h,.426,sand)
  b.box(0,crown+rise,.128,.78,.705,.51,pearl)
}

function vestibule(b:Batch,d:Detail,x:number,y:number,z:number,width:number,a:number,title:string){
  b.at(x,y,z,0,()=>{
    b.panel(0,1.558,.083,width,3.096,glass,.411)
    for(let j=-1;j<=1;j++){
      const u=j*width/3
      b.panel(u,1.336,.104,width*.274,2.628,iron,.213)
      b.panel(u,1.471,.125,width*.246,2.027,0x567472,.481)
      b.box(u,1.326,.147,.095,2.65,.081,zinc)
      b.panel(u,1.18,.193,width*.247,.105,pearl)
      b.box(u,2.811,.17,width*.268,.092,.128,0xffebbe,-.719)
      for(const k of [-1,1])b.box(u+k*width/6,1.586,.233,.174,3.175,.465,sand)
    }
    b.box(0,3.182,.618,width+.675,.236,1.481,iron)
    b.box(0,3.694,.265,width+.247,.87,.378,0x1b344c)
    d.lettering(d.p,title,...b.transform(0,3.716,.471),width*.91,.695,a)
  })
}

// The Prussian and Saxon entrance halls face the Ring side by side.
// Keep all six longitudinal vaults when both track banks are in service.
export function leipzigFront(st:Station,b:Batch,d?:Detail){
  const y=st.ground+.174,wall=st.y+8.92,a=pi*.5,stone=0xb69a7c,metal=0x526360
  const mid=st.forecourt*.5,half=19.66+mid
  if(!d){
    for(let j=0;j<6;j++){
      const z=mid+(2*j-5)*half/6
      for(let i=0;i<6;i++){
        const pt=(x:number,k:number):Pt=>[x,wall+half*.1175*Math.sin(k*pi/6),z+half/6*Math.cos(k*pi/6)]
        b.face(pt(-54,i),pt(54,i),pt(54,i+1),pt(-54,i+1),i===3?metal:0x8fa9ad)
      }
    }
    for(const k of [-1,1])b.box(0,(y+wall)/2,mid+k*half,108,wall-y,.44,metal,0,false)
  }
  b.box(-55.944,wall+.268,mid,4.183,.54,39.406+2*mid,metal)
  b.box(-55.944,wall+.683,mid,2.673,.314,38.691+2*mid,0x93b9bd)
  b.at(-61.391,y,mid,a,()=>{
    b.box(0,5.719,0,40.728+2*mid,11.451,7.324,stone,0,false)
    b.box(0,11.543,0,41.118+2*mid,.404,7.743,sand)
    b.box(0,11.871,0,40.711+2*mid,.33,7.36,metal)
    for(const k of [-1,1]){
      const x=k*(11.119+mid*.5),w=11.698
      b.box(x,7.731,.748,w,15.474,8.761,0xc4a585,0,false)
      b.box(x,15.596,.748,w+.557,.433,9.201,sand)
      b.box(x,15.924,.748,w+.166,.238,8.896,metal)
      b.extrudeX(x-w*.473,x+w*.473,[[16.03,-3.54],[17.471,-1.53],[17.471,2.82],[16.03,5.067]],metal)
      b.at(x,0,5.138,0,()=>{
        fanlight(b,4.381,4.232,5.196,3.888,!!d)
        if(!d)return
        vestibule(b,d,0,0,.001,8.272,a,k<0?'Westhalle':'Osthalle')
        d.clock(d.p,...b.transform(0,10.831,.29),2.716,a)
        b.ring(0,10.831,.277,1.509,.196,sand,24)
        for(const j of [-1,1]){
          b.box(j*5.046,7.633,.081,.88,15.269,.474,sand)
          b.box(j*5.046,1.596,.202,1.188,3.183,.659,stone)
          b.box(j*5.046,13.443,.324,1.24,.538,.642,stone)
          // Small relief figures in the four spandrels.
          b.box(j*3.727,13.231,.133,1.069,.412,.681,sand)
          b.cylinder(j*3.727,14.043,.241,.408,1.258,sand,.268,6)
          b.orb(j*3.727,14.878,.237,.218,.249,.224,sand)
        }
        b.box(0,14.384,.063,5.71,.098,.157,sand)
      })
    }
    if(!d)return
    for(const j of [-1,1]){
      const x=j*(18.616+mid)
      b.box(x,6.31,.251,3.613,12.624,7.808,stone,0,false)
      b.box(x,12.684,.245,3.876,.267,8.151,sand)
      b.box(x,12.962,.243,3.738,.297,7.911,metal)
      for(let i=0;i<3;i++)b.panel(x,2.053+i*3.402,4.174,1.577,2.456,glass,.28)
      d.badge(d.p,...b.transform(x,11.108,4.193),1.954,a)
      for(let i=0;i<10;i++)b.box(x,1.306+i*1.111,4.141,3.601,.052,.082,sand)
    }
    for(const k of [-1,1]){
      const z=k*3.674
      if(mid)for(const side of [-1,1])for(const origin of [5.25,27.12]){
        for(let i=0;i<5;i++){
          const x=side*(origin+1.962*i)
          b.box(x+.997*side,5.561,z,.217,10.851,.251,sand)
          for(let j=0;j<3;j++)b.panel(x,1.854+j*3.122,z,1.135,2.204,glass,.243+.25*((i+j)%2))
        }
        for(let j=1;j<=3;j++)b.box(side*(origin+3.93),j*3.121+.225,z,9.859,.183,.297,sand)
      }
      for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)b.panel(i*1.986,1.854+j*3.122,z,1.135,2.204,glass,.237)
      for(let j=1;j<=3;j++)b.box(0,j*3.121+.225,z,10.561,.21,.297,sand)
    }
    b.box(0,10.471,3.764,10.45,1.549,.217,metal)
    d.lettering(d.p,'L E I P Z I G',...b.transform(0,10.508,3.896),9.024,1.118,a)
  })
}

// Nürnberg's low central cupola is a curved metal shell on a rectangular
// drum. Short hipped roofs at the ends keep the two pavilions distinct.
function cupola(b:Batch,high:boolean){
  const n=high?24:12,levels=[[0,1],[1.83,.89],[3.217,.654],[4.139,.368],[4.438,.125]]
  const pt=(i:number,j:number):Pt=>{
    const [h,r]=levels[j],a=i*pi*2/n
    return [8.806*r*Math.cos(a),h,7.577*r*Math.sin(a)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<levels.length-1;j++){
    const a=pt(i,j),q=pt(i,j+1)
    b.face(a,q,pt(i+1,j+1),pt(i+1,j),0x536d6a)
    if(high&&i%2===0)b.beam(a,q,.139,0x88a698)
  }
  b.cylinder(0,4.505,0,1.143,.247,iron,1.098,12)
  b.cylinder(0,4.907,0,.408,.768,teal,.178,8)
  if(high)b.orb(0,5.384,0,.237,.237,.237,0xc7ac6b)
}

export function nurembergFront(st:Station,b:Batch,d?:Detail){
  const y=st.ground+.131,stone=0xd5c5a6,slate=0x505b65
  b.at(0,y,-26.551,pi,()=>{
    b.box(0,5.386,0,69.648,10.802,13.804,stone,0,false)
    b.box(0,10.873,0,69.872,.296,14.147,sand)
    b.extrudeX(-34.62,34.62,[[11,-6.77],[13.53,-2.18],[13.53,2.18],[11,6.77]],slate)
    for(const k of [-1,1]){
      const x=k*31.336
      b.box(x,6.036,.539,11.469,12.077,14.739,stone,0,false)
      b.box(x,12.18,.529,11.868,.422,15.318,sand)
      b.box(x,12.469,.529,11.792,.206,15.19,slate)
      for(const t of [-1,1]){
        b.face([x-5.813,12.513,.523+t*7.486],[x+5.813,12.513,.523+t*7.486],
          [x+2.315,15.741,.523+t*2.711],[x-2.315,15.741,.523+t*2.711],slate)
        b.face([x+t*5.813,12.513,-6.963],[x+t*5.813,12.513,8.009],
          [x+t*2.315,15.741,3.234],[x+t*2.315,15.741,-2.188],slate)
      }
      b.slab(x,15.741,.523,4.63,5.422,slate)
      if(!d)continue
      for(const dir of [-1,1]){
        const z=dir*6.931
        for(let i=0;i<6;i++){
          const u=k*(10.466+i*2.682)
          b.panel(u,2.722,z,1.63,4.388,glass,.296)
          b.panel(u,8.061,z,1.437,3.392,glass,.252)
          b.box(u,6.347,z,1.78,.173,.287,sand)
          if(dir>0){
            b.box(u,2.597,z+.026,.088,4.1,.105,zinc)
            b.box(u,4.166,z+.033,1.684,.128,.116,sand)
            b.box(u+k*1.341,5.483,z,.364,10.69,.531,sand)
            b.box(u+k*1.341,10.087,z,.75,.413,.768,stone)
          }
        }
        b.box(k*17.362,5.261,z,16.876,.463,.473,sand)
        b.box(k*17.362,10.413,z,16.876,.298,.491,0xb3a489)
      }
      for(let i=-1;i<=1;i++){
        const u=x+i*3.311
        b.panel(u,2.913,7.942,2.246,5.059,glass,.278)
        b.panel(u,8.923,7.942,1.747,3.414,glass,.318)
        b.box(u,4.744,7.983,2.273,.142,.163,sand)
        b.box(u,7.091,7.959,2.217,.174,.334,sand)
        b.panel(u,7.794,-6.856,1.747,4.885,glass,.351)
      }
      for(const t of [-1,1]){
        b.box(x+t*5.104,6.003,7.995,.719,11.908,.532,sand)
        b.box(x+t*5.104,1.453,8.071,.967,2.903,.717,stone)
        b.box(x,6.061,t*7.388+.535,11.63,.472,.354,sand)
      }
      b.at(x+k*5.753,0,.529,-k*pi/2,()=>{
        for(let i=-2;i<=2;i++)for(const j of [3,8.912])b.panel(i*2.819,j,0,1.326,3.32,glass,.255)
      })
      d.badge(d.p,...b.transform(x,6.119,8.236),2.439,pi)
    }
    b.box(0,8.208,1.074,18.432,16.451,16.073,stone,0,false)
    b.box(0,16.437,1.074,18.987,.469,16.698,sand)
    b.box(0,16.807,1.074,18.692,.291,16.421,slate)
    b.at(0,16.924,1.074,0,()=>cupola(b,!!d))
    b.at(0,0,9.12,0,()=>fanlight(b,6.352,4.211,4.672,5.236,!!d))
    if(!d)return
    vestibule(b,d,0,0,9.118,12.449,pi,'Nürnberg Hauptbahnhof')
    d.clock(d.p,...b.transform(0,10.332,9.438),3.431,pi)
    for(const k of [-1,1]){
      for(const i of [7.036,8.372]){
        const x=k*i
        b.box(x,7.151,9.216,.721,14.235,.789,sand)
        b.box(x,2.002,9.436,1.074,3.994,.866,0xc5b596)
        b.box(x,14.031,9.384,1.206,.478,1.064,stone)
        b.box(x,14.441,9.304,1.331,.459,.934,sand)
      }
      b.box(k*6.656,15.179,9.159,4.879,.788,.374,sand)
      // The winged railway wheel above the arch.
      for(let i=0;i<3;i++)b.beam([k*.668,15.084+i*.249,9.469],[k*(2.592+i*.683),15.091+i*.404,9.469],.182,0x765937)
      for(let i=0;i<4;i++)b.panel(k*(1.165+2.173*i),9.111,-6.989,1.481,6.033,glass,.296)
    }
    b.ring(0,15.377,9.572,.894,.197,0x765937,20)
    for(let i=0;i<4;i++){
      const x=.779*Math.sin(i*pi/4),h=.779*Math.cos(i*pi/4)
      b.beam([-x,15.377-h,9.52],[x,15.377+h,9.52],.108,0x765937)
    }
  })
}

// The side hall at Breslauer Platz uses a succession of translucent groin
// vaults, clear of the west transfer bridge and the wire gantries.
function cologneVaults(st:Station,b:Batch,d?:Detail){
  const bank=st.lower
  if(!bank?.annex)return
  const z=bank.annex,y=bank.y+7.851,w=10.533,rise=3.713
  const start=-55.82,l=22.328,n=d?8:4
  for(let i=0;i<5;i++){
    const pt=(j:number,k:number):Pt=>{
      const u=2*j/n-1,v=2*k/n-1
      return [start+(i+j/n)*l,y+rise*Math.sqrt(Math.max(0,1-Math.min(u*u,v*v))),z+v*w]
    }
    for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      const a=pt(j,k),q=pt(j+1,k),u=pt(j+1,k+1),v=pt(j,k+1)
      const coat=d?.gl??b,tone=d?0x8ac5cf:0x8cb0b8
      if(j+k===n-1){
        coat.face(a,q,v,null,tone)
        coat.face(v,q,u,null,tone)
      }else coat.face(a,q,u,v,tone)
    }
    for(let j=0;j<n;j++){
      b.beam(pt(j,0),pt(j+1,0),.267,pearl)
      b.beam(pt(j,n),pt(j+1,n),.267,pearl)
      if(!d)continue
      b.beam(pt(0,j),pt(0,j+1),.236,pearl)
      if(i===4)b.beam(pt(n,j),pt(n,j+1),.236,pearl)
      b.beam(pt(j,j),pt(j+1,j+1),.172,teal)
      b.beam(pt(j,n-j),pt(j+1,n-j-1),.172,teal)
      for(const k of [2,4,6]){
        b.beam(pt(j,k),pt(j+1,k),.086,zinc)
        b.beam(pt(k,j),pt(k,j+1),.086,zinc)
      }
    }
  }
  for(const side of [-1,1]){
    const q=z+side*w,v=z+side*islands(bank).at(-1)!
    b.box(start+2.5*l,y,q,l*5,.304,.312,teal)
    for(const x of [-49.452,-33.612,-17.502,11.164,33.536,49.452]){
      b.box(x,bank.y+4.339,v,.257,6.591,.246,teal)
      for(const k of [-1,1])b.beam([x,y-2.614,v],[x+2.876*k,y,q],.231,teal)
    }
    if(d)b.box(start+2.5*l,y-.164,q,l*5,.066,.103,0xfff3cd,-.798)
  }

  // Hotel and northern entrance. The gridded windows face the square.
  b.at(0,st.ground+.149,z+16.028,0,()=>{
    b.box(0,8.491,0,57.248,16.997,9.751,0xd6bc9a,0,false)
    b.box(0,17.131,0,57.496,.314,10.041,0x758583)
    b.box(0,17.609,0,49.372,.723,7.661,0xc1ad90)
    b.box(0,3.945,5.398,55.739,.308,2.128,pearl)
    if(!d)return
    for(const k of [-1,1]){
      const q=k*4.895
      b.at(k*28.642,0,0,-k*pi/2,()=>{
        for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)b.panel(i*2.709,5.825+j*3.019,0,1.737,1.981,glass,(i+2*j)%3===0?.278:.052)
        for(let j=0;j<5;j++)b.box(0,4.28+j*3.019,0,9.81,.218,.126,pearl)
      })
      b.panel(0,1.917,q,55.767,3.559,glass,.288)
      for(let j=0;j<4;j++)for(let i=-10;i<=10;i++)b.panel(i*2.709,5.825+j*3.019,q,1.737,1.981,glass,(i+3*j)%5===0?.409:.077)
      for(let i=-10;i<=10;i++)b.box(i*2.709,1.808,q,.282,3.983,.461,zinc)
      for(let j=0;j<5;j++)b.box(0,4.28+j*3.019,q,57.198,.218,.131,pearl)
    }
    b.box(0,3.556,6.217,17.671,1.142,.379,0x203b52)
    d.lettering(d.p,'Köln Hauptbahnhof',.852,3.576,6.424,14.193,1.056,0)
    d.badge(d.p,-7.372,3.578,6.432,1.426,0)
  })
}

export function cologneExtension(st:Station,b:Batch,d?:Detail){
  const y=st.ground,h=y+3.842,tip:Pt=[-17,h+14,-36.86]
  if(!d){
    const wall=st.y+8.996,r=19.391
    const pt=(x:number,i:number):Pt=>[x,wall+r*.691*Math.sin(pi*i/14),r*Math.cos(pi*i/14)]
    for(let i=0;i<14;i++)b.face(pt(-62.471,i),pt(62.471,i),pt(62.471,i+1),pt(-62.471,i+1),0x8aa9b1)
    for(const k of [-1,1])b.box(0,(wall+y)*.5,k*r,124.942,wall-y,.382,teal,0,false)
  }
  cologneVaults(st,b,d)
  b.box(-9,y+1.967,-28.612,47,3.88,16.81,0x526369)
  const skin=d?.gl??b,apex:Pt=[-17,h+11.615,-19.8]
  for(const k of [-1,1]){
    const end:Pt=[k*23.984-9,h,-36.86],rear:Pt=[end[0],h,-19.8]
    skin.face(tip,end,[tip[0],h,end[2]],null,0x8ab3ba)
    b.beam(tip,end,.561,pearl)
    if(!d){
      b.face(tip,end,rear,apex,0x798f94)
      continue
    }
    let front=tip,back=apex
    for(let i=1;i<=12;i++){
      const u=i/12,x=tip[0]+(end[0]-tip[0])*u
      const a:Pt=[x,h+14*(1-u),-36.86],q:Pt=[x,h+11.615*(1-u),-19.8]
      b.face(front,a,q,back,0x798f94)
      if(i<12)b.box(x,h+7*(1-u),-36.86,.127,14*(1-u),.123,iron)
      b.beam(a,q,.104,0xa7b6b4)
      front=a;back=q
    }
    for(let j=1;j<6;j++){
      const x=tip[0]+(end[0]-tip[0])*(1-j/6)
      b.box((x+tip[0])*.5,h+14*j/6,-36.942,Math.abs(x-tip[0]),.101,.141,zinc)
    }
  }
  b.beam(tip,apex,.192,zinc)
  if(!d)return
  for(let i=-8;i<=8;i++){
    const x=-9+2.815*i
    b.panel(x,y+1.602,-37.04,2.521,3.016,glass,i%3===0?.225:.453)
    b.box(x,y+1.4,-37.068,.093,2.697,.099,pearl)
    b.box(x,y+2.771,-37.092,2.691,.115,.103,zinc)
    b.box(x,y+3.119,-37.096,2.504,.096,.087,0xffefbf,-.673)
  }
  b.box(-9,y+3.499,-37.268,47.957,.226,1.32,pearl)
  b.box(-9,y+4.083,-37.276,47.824,1.092,.436,iron)
  d.lettering(d.p,'Köln Hauptbahnhof',-8.813,y+4.095,-37.512,15.336,1.036,pi)
  d.badge(d.p,.163,y+4.095,-37.522,1.372,pi)
  d.clock(d.p,-17,h+6.121,-37.152,5.217,pi)
  b.ring(-17,h+6.121,-37.128,2.791,.21,teal,30)
}
