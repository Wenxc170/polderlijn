import type {Station} from '../core/network.ts'
import {type Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {person} from './props.ts'
import {clock} from './architecture.ts'
import {sign} from './hubDetails.ts'

const pi=Math.PI,stone=0xe2cc99,pale=0xf3e8cb,brick=0xb67648,bronze=0x70583e
const blue=0x173665,pane=0x3e6173,zinc=0x96adb1,steel=0x415660,amber=0xfcc138,light=0xffeac2

// The miniature puts the bus station on the opposite side of the railway
// from the historic hall. Finish both public faces of Van der Gaast's
// post-war building, including the sides visible from a passing train.
function streetHall(b:Batch,p:Props,y:number){
  const z=-36.116
  b.box(1,y+14.941,z-1.263,66.779,.454,3.262,pale)
  b.box(1,y+14.747,z-2.986,66.841,.376,.411,stone)
  b.box(1,y+14.517,z-2.761,66.638,.113,.146,light,-.791)
  b.box(1,y+4.301,z-1.172,65.544,.316,3.141,stone)
  b.box(1,y+4.092,z-2.574,65.268,.094,.141,light,-.835)
  b.box(1,y+4.574,z-2.648,65.694,.413,.246,pale)
  b.box(1,y+.054,z-1.755,65.647,.204,4.579,0xc1b597,0,false)
  for(let i=0;i<33;i++){
    const x=-30.94+i*1.996
    b.beam([x,y+14.42,z],[x,y+14.715,z-2.901],.202,stone,.148)
    if(i%2===0)continue
    b.beam([x-.831,y+14.489,z],[x+.859,y+14.612,z-2.672],.086,bronze)
  }
  for(let i=0;i<16;i++){
    const x=-29.622+4.046*i
    b.box(x,y+2.114,z-.214,3.736,4.089,.439,steel)
    for(const k of [-1,1]){
      b.panel(x+.901*k,y+2.054,z-.451,1.723,3.674,pane,.318+(i%3)*.074)
      b.box(x+.177*k,y+1.411,z-.514,.062,.731,.083,zinc)
    }
    b.box(x,y+3.199,z-.487,3.696,.172,.098,i<5?0x93c2bc:amber)
    if(i%2===0){
      b.box(x-1.916,y+2.071,z-2.351,.394,4.187,.497,brick)
      b.box(x-1.916,y+3.945,z-2.351,.681,.379,.793,pale)
      b.box(x-1.916,y+.401,z-2.351,.606,.564,.697,bronze)
    }
  }
  // Abstract leaded glazing. A band of coloured panes picks up the
  // lighting and electronics theme without importing an artwork.
  const colours=[0x37678e,0x5398a4,0x5783a0,0xefbc53,0x629c91,0xce6743,0x88abad]
  b.box(-10.752,y+9.623,z-.193,37.676,9.663,.374,steel)
  for(let i=0;i<22;i++){
    const x=-28.698+1.705*i
    for(let j=0;j<5;j++){
      const bot=y+4.91+j*1.876,z0=z-.419
      const lo:Pt=[x-.798,bot,z0],hi:Pt=[x+.798,bot+1.786,z0]
      const ix=(i*17+j*19)%7,accent=j===Math.floor(2+1.61*Math.sin(i*.615))||j===2&&i%3===0
      const col=accent?colours[ix]:colours[i%3===0?0:j%2?2:6]
      b.face(lo,[x+.798,bot,z0],hi,null,col,accent?.722:.139+(ix%4)*.081)
      b.face(lo,hi,[x-.798,bot+1.786,z0],null,accent?colours[(ix+3)%7]:col,accent?.462:.186)
    }
    b.box(x-.839,y+9.585,z-.631,.16,9.712,.704,stone)
    b.box(x-.849,y+9.582,z-1.024,.091,9.766,.129,pale)
  }
  for(let j=0;j<6;j++)b.box(-10.746,y+4.865+j*1.876,z-.474,37.756,.085,.077,zinc)
  // Clock and two smaller medallions give the asymmetrical radio face
  // its characteristic silhouette even when viewed from the pavement.
  b.at(20.477,y+9.641,z-.105,pi,()=>{
    for(let i=-9;i<=9;i++)b.box(i*1.217,0,.066,.136,9.33,.187,stone)
    b.ring(0,0,.231,4.264,4.264,bronze,32)
    b.ring(0,0,.296,4.097,.364,pale,32)
    clock(b,0,0,.343,3.671,p)
    for(const k of [-1,1]){
      const x=7.771*k
      for(const [r,c] of [[1.815,bronze],[1.628,stone],[1.318,brick],[.802,pale]])b.ring(x,0,.407-r*.072,r,r,c,24)
    }
  })
  sign(b,p,'Eindhoven Centraal',-10.813,y+5.451,z-2.633,20.242,1.693,pi,blue)
  sign(b,p,'↑   Sporen  1 – 6     ·     Bus',14.129,y+4.256,z-2.934,12.83,.978,pi)
  sign(b,p,'Tickets   ·   Service',-26.013,y+4.256,z-2.934,8.901,.96,pi)
  sign(b,p,'EINDHOVEN  CENTRAAL',-11.868,y+16.974,-20.246,32.451,2.945,pi,pale,'#243844')
  for(let i=0;i<18;i++)p.place('local'+i%8,()=>person(i%8),-27.528+i*3.26+.44*Math.sin(i),y+.17,z-1.272-.526*Math.cos(i),pi*.5+.391*Math.sin(i))
  for(const k of [-1,1]){
    b.at(k<0?-31.712:33.712,y,-28.066,-k*pi/2,()=>{
      for(let j=-2;j<=2;j++){
        const x=j*2.878
        b.panel(x,9.263,.121,2.387,8.931,pane,.163+(j+2)*.064)
        b.box(x,9.262,.192,.146,8.998,.203,stone)
        b.box(x,4.71,.235,2.67,.232,.467,pale)
        b.panel(x,2.121,.108,2.381,3.886,pane,.35)
        for(const h of [7.912,10.57,13.833])b.box(x,h,.172,2.636,.121,.113,bronze)
      }
      b.box(0,14.535,.192,15.777,.328,.652,pale)
    })
  }
  // Shallow clerestory strips separated by the flat roof's maintenance
  // walkways. Keep the two bands below the illuminated station name.
  for(const k of [-1,1]){
    const v=-28.025+3.142*k
    b.box(-9.118,y+15.604,v,37.129,.139,3.668,bronze)
    b.box(-9.118,y+15.749,v,36.818,.182,3.478,0x7090a1,.193)
    for(const s of [-1,1])b.box(-9.118,y+15.843,v+1.773*s,37.241,.156,.171,pale)
    for(let i=-9;i<=9;i++)b.box(-9.118+i*2.047,y+15.861,v,.119,.123,3.667,pale)
    b.box(18.083,y+15.708,v,8.719,.344,2.467,stone)
    for(let i=-4;i<=4;i++)b.box(18.083+i*.897,y+15.904,v,.478,.057,2.228,steel)
  }
}

function landmarks(b:Batch,p:Props,y:number){
  const x=-38.183,z=-26.381
  for(const angle of [pi,pi/2,-pi/2]){
    b.at(x,y,z,angle,()=>{
      clock(b,0,30.928,3.055,2.322,p)
      if(angle!==pi)for(let i=0;i<12;i++){
        const h=2.877+i*1.964
        b.panel(0,h,2.578,2.351,.887,pane,.384)
        b.box(0,h-.487,2.624,2.464,.117,.224,pale)
      }
      b.box(0,27.628,2.688,4.69,.228,.484,light,-.693)
    })
  }
  b.box(x,y+.351,z,6.081,.623,6.129,bronze)
  b.box(x,y+27.934,z,6.043,.412,6.041,stone)
  // A row of diminutive brick towers repeats the campanile in the
  // colonnade, with the cycle parking and TU/e exit at its eastern end.
  for(const k of [-1,1]){
    const a=k<0?-58.936:33.623,n=k<0?7:8,w=3.864
    const center=a+n*w*.5
    b.box(center,y+.067,-32.391,n*w+.797,.196,6.446,0xc0b498,0,false)
    b.box(center,y+5.132,-32.391,n*w+.787,.243,6.135,stone)
    for(const s of [-1,1]){
      b.box(center,y+5.359,-32.345+s*3.081,n*w+.913,.427,.193,pale)
      b.box(center,y+4.972,-32.345+s*2.796,n*w+.667,.082,.134,light,-.702)
    }
    for(let i=0;i<=n;i++){
      const x=a+i*w
      b.box(x,y+2.536,-34.552,.617,5.032,.792,brick)
      b.box(x,y+4.911,-34.552,.983,.344,1.155,pale)
      b.box(x,y+.503,-34.552,.801,.787,.982,bronze)
      b.box(x,y+2.557,-34.976,.251,3.134,.114,stone)
      b.box(x,y+4.827,-32.367,.253,.383,5.718,pale)
      if(i%2===0)b.box(x,y+2.514,-29.975,.137,5.044,.143,steel)
      if(i<n)b.box(x+w/2,y+5.302,-32.398,w-.741,.227,2.488,0x7096a0,.151)
    }
    for(let i=0;i<7;i++)p.animate('person'+i,()=>person(i),a+.718,a+w*n-.539,-32.381+.497*(i%2?1:-1),y+.197,0,i%2?1.259:-1.115,3.883*i,.046,true)
    for(const s of [-1,1])b.box(center+s*3.792,y+4.463,-34.526,.101,1.279,.103,steel)
    sign(b,p,k<0?'Centrum   →':'←   TU/e     ·     Fietsen',center,y+3.782,-34.871,8.964,1.089,pi)
  }
}

function passage(st:Station,b:Batch,g:Batch,p:Props){
  const y=st.ground+.139,z=19.391
  const x=15.528
  b.box(x,y+1.938,z,23.677,3.969,1.612,steel)
  b.box(x,y+4.106,z+.718,24.785,.346,3.874,pale)
  b.box(x,y+4.269,z+2.658,24.917,.485,.216,blue)
  b.box(x,y+3.895,z+2.502,24.662,.098,.204,light,-.724)
  for(let j=-4;j<=4;j++){
    const a=x+j*2.593
    b.panel(a,y+1.858,z+.839,2.447,3.528,pane,.434)
    b.box(a,y+1.815,z+.891,.095,3.55,.124,zinc)
    b.box(a,y+2.719,z+.884,2.447,.097,.128,amber)
    if(j%2===0){
      b.box(a-1.087,y+2.011,z+2.245,.183,3.965,.184,steel)
      b.box(a-1.087,y+2.861,z+2.235,.233,1.314,.263,amber)
    }
    p.place('local'+(j+4)%5,()=>person((j+4)%5),a+.164,y+.085,z+1.548+.267*Math.sin(j),j%2?-pi/2:pi/2)
  }
  sign(b,p,'Eindhoven Centraal',x,y+4.171,z+2.841,12.213,1.072)
  sign(b,p,'TU/e   →',x+9.677,y+4.185,z+2.846,4.051,.885)
  // A lighter glass shelter keeps the large hall and trains visible
  // from the bus station. Its posts use the unoccupied platform strip.
  const up=st.y+5.964,v=16.066
  for(const k of [-1,1]){
    const d=v+2.152*k
    b.box(0,up+.229,d,53.473,.219,.144,pale)
    b.box(0,up+.103,d,.793,.102,.137,amber)
    g.face([-26.691,up,v],[26.691,up,v],[26.691,up+.231,d],[-26.691,up+.231,d],0x8ac0cc)
    for(let i=-3;i<=3;i++)b.box(i*7.293,up-.033,v+k*1.097,3.673,.091,.133,light,-.668)
  }
  b.box(0,up,v,53.473,.257,.562,steel)
  for(const a of [-25.967,-18.342,-9.438,-4.533,5.154,9.543,18.841,25.964]){
    b.box(a,st.y+3.511,v,.158,4.982,.157,steel)
    for(const k of [-1,1])b.beam([a,up-1.443,v],[a,up+.179,v+k*2.114],.127,zinc)
  }
  // Coat and light the existing public overbridge without moving the lifts.
  for(const k of [-1,1]){
    const a=-30.54+k*1.728,h=st.y+8.28
    b.box(a,h-.076,0,.153,.681,38.471,pale)
    b.box(a,h-.326,0,.157,.081,38.262,light,-.679)
    for(let i=-4;i<=4;i++)b.box(a,h+.826,i*4.511,.078,1.583,.082,bronze)
  }
  sign(b,p,'Bus   ·   Centrum   ↓',-30.558,st.y+9.081,19.112,4.018,.814)
}

export function eindhovenDetails(st:Station,b:Batch,g:Batch,p:Props){
  streetHall(b,p,st.ground)
  landmarks(b,p,st.ground)
  passage(st,b,g,p)
}
