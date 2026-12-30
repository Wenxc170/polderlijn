import { type Station } from '../core/network.ts'
import { type Props } from './props.ts'
import { Batch,type Pt } from './kit.ts'
import { clock, flag, gothic, steppedRoof, house } from './architecture.ts'
import { title } from './centraal.ts'
import { TAU, mod, smooth } from '../core/math.ts'
const wall=0x9c4c36,red=0x803826,cream=0xf9e7b7,bone=0xdad6be,green=0x346855,teal=0x397570
const slate=0x384856,ink=0x1e3240,grey=0x737776,white=0xebeade,oak=0xa0673f,black=0x263337

function groningen(st:Station,b:Batch,p:Props){
  const y=st.ground
  b.at(0,y,-28,0,()=>{
    b.box(-3,5.146,0,66.521,10.511,11.59,wall)
    b.extrudeX(-36.69,30.746,[[10.101,-6.437],[14.193,-1],[14.193,1],[10.101,6.437]],slate)
    for(const h of [1.382,5.673,9.443,10.217])b.box(-3,h,0,67.258,h>10?.456:.172,11.845,cream)
    for(const t of [-1,1])b.at(0,0,5.851*t,t===1?0:Math.PI,()=>{
      for(let i=-11;i<=9;i++){
        if(Math.abs(i)<4)continue
        const x=2.946*i*t
        gothic(b,x,3.294,0,1.573,2.329,bone,.527+.29*Math.cos(i*.74))
        gothic(b,x,7.369,0,1.652,2.107,bone,.73+.249*Math.sin(i*.83))
        b.box(x-1.368,5.081,.097,.326,10.243,.286,red)
        b.box(x,11.455,-1.305,1.553,1.782,1.392,teal)
        b.panel(x,11.543,-.582,.82,1.195,ink,.343)
        b.extrudeX(x-.904,x+.904,[[12.271,-.371],[13.271,-1.116],[12.281,-2.384]],slate)
      }
    })
    b.box(0,8.181,0,18.726,16.648,14.21,wall)
    for(const h of [1.29,6.527,12.191,15.617,16.36])b.box(0,h,0,19.054,h===16.36?.58:.214,14.471,h===16.36?slate:cream)
    steppedRoof(b,0,17.07,0,18.633,14.525,9.59,slate)
    for(const side of [-1,1]){
      const x=side*9.07
      for(const sign of [-1,1]){
        b.box(x,9.218,sign*6.877,1.79,18.732,1.666,wall)
        for(let i=0;i<=7;i++)b.box(x,2.506*i,sign*6.877,1.848,.257,1.713,bone)
        b.box(x,18.486,sign*6.877,2.13,.46,2.069,cream)
        steppedRoof(b,x,18.861,sign*6.877,1.951,1.96,4.84,teal)
        b.orb(x,23.959,sign*6.877,.271,.271,.271,0xe2b857,6,3)
      }
      b.at(0,0,side*7.123,side>0?0:Math.PI,()=>{
        const g=(n:number,h:number):Pt=>[n,h,.194]
        b.face(g(-7.5,16.52),g(0,22.41),g(7.5,16.52),null,wall)
        for(const k of [-1,1])b.beam(g(0,22.41),g(7.61*k,16.41),.471,cream,.748)
        for(let i=-2;i<=2;i++){
          gothic(b,i*3.139,3.218,.092,2.032,4.117,bone,.551)
          gothic(b,i*3.139,10.075,.093,2.361,5.716,cream,.926)
          b.box(i*3.139,6.163,.195,2.452,.401,.576,bone)
          b.panel(i*3.139,14.237,.121,1.644,.706,teal)
        }
        b.box(0,5.758,.666,15.87,.247,2.214,teal)
        b.box(0,16.47,.317,15.721,.306,.681,bone)
        clock(b,0,17.739,.382,1.751,side>0?p:undefined)
      })
    }
    b.box(-3,14.561,0,62.761,.17,.251,green)
    flag(b,0,25.61,0)
  })
  title(b,p,'Groningen',0,y+14.391,-20.52,11.28,1.047)
}
function leeuwarden(st:Station,b:Batch,p:Props){
  const y=st.ground
  b.at(0,y,-27,0,()=>{
    b.box(-3,3.949,0,66,8.046,11.013,0x9e4a34)
    b.box(-3,.798,0,66.16,1.61,11.335,grey)
    b.box(-3,7.885,0,66.44,.46,11.44,bone)
    b.extrudeX(-36.52,30.51,[[8,-6.036],[10.413,-.874],[10.413,.874],[8,6.036]],slate)
    for(const k of [-1,1]){
      b.at(-3,0,k*5.537,k>0?0:Math.PI,()=>{
        for(let i=-10;i<=10;i++){
          if(Math.abs(i)<3)continue
          gothic(b,i*3.082,4.02,0,1.947,4.56,cream,.57+Math.abs(Math.sin(i))*.41)
          b.box(i*3.082,6.594,.056,.29,.918,.51,cream)
        }
      })
    }
    b.box(-3,6.737,0,17.281,13.544,13.967,0xba6240)
    b.box(-3,13.321,0,17.966,.581,14.317,cream)
    steppedRoof(b,-3,13.852,0,17.31,13.992,5.88,slate)
    for(const k of [-1,1])b.at(-3,0,6.991*k,k>0?0:Math.PI,()=>{
      for(let i=-2;i<3;i++){
        gothic(b,i*3.21,4.023,.013,2.341,5.463,cream,.411)
        if(i!==0)gothic(b,i*3.21,10.11,.014,1.641,2.706,cream,.694)
      }
      b.box(0,7.839,.07,17.61,.313,.336,bone)
      b.box(0,6.327,.661,14.826,.29,2.356,green)
      clock(b,0,10.886,.14,1.251,k>0?p:undefined)
    })
    flag(b,-3,18.556,0)
  })
  title(b,p,'Leeuwarden',-3,y+8.733,-19.682,8.958,.942)
}

// Local landmarks set back from the yard, in the gap between two city blocks.
export function northTower(st:Station,b:Batch,p:Props,x:number,y:number,z:number){
  const fries=st.code==='LW'
  b.at(x,y,z,0,()=>{
    if(fries){
      // Deliberate lean of the unfinished Oldehove.
      for(let i=0;i<29;i++){
        const k=-i*.054,h=i*1.202
        const w=i>18?10.571:12.259
        b.box(k,h+.481,0,w,1.24,w,i%3?wall:0xa55338)
        for(const side of [-1,1])for(const sign of [-1,1])
          b.box(k+side*w*.5,h+.513,sign*w*.5,1.866,1.24,1.921,i%4?red:0xc59b68)
        if(i===9||i===18||i===28)b.box(k,h+1.29,0,w+1.89,.559,w+1.76,bone)
      }
      for(let k=0;k<4;k++)b.at(-1.48,0,0,k*Math.PI*.5,()=>{
        for(const j of [-1,1]){
          gothic(b,j*2.072,28.71,5.848,2.237,6.366,0xb88454,.02)
          for(let i=0;i<10;i++)b.box(j*2.072,25.812+i*.635,5.991,2.026,.171,.217,0x46453e)
        }
      })
      clock(b,-.721,17.219,6.228,2.682,p)
      b.box(-1.476,35.075,0,12.112,.567,12.1,slate)
      for(let k=0;k<4;k++)b.at(-1.476,35.413,0,k*Math.PI/2,()=>{
        for(let j=-6;j<=6;j++)b.box(j,.649,5.811,.081,1.26,.101,ink)
        b.box(0,1.271,5.811,12.15,.088,.099,ink)
      })
      flag(b,-3.108,35.161,-2.14)
    }else{
      b.box(0,13.507,0,10.55,27.201,10.753,0x9c704d)
      b.box(0,34.812,0,8.827,15.663,8.954,0xae8460)
      for(const h of [2,12,26,41])b.box(0,h,0,h>30?10.1:11.869,.734,h>30?10.3:11.941,bone)
      for(let i=0;i<4;i++)b.at(0,0,0,TAU*i/4,()=>{
        for(const j of [-1,1]){
          b.box(4.833*j,13.843,5.043,1.362,27.928,1.266,0x846147)
          gothic(b,2*j,18.128,5.484,2.719,8.846,bone,.219)
          gothic(b,1.804*j,32.423,4.627,1.983,6.084,cream,.141)
        }
      })
      clock(b,0,38.668,4.691,1.987,p)
      b.cylinder(0,44.7,0,6.688,4.698,green,3.347,8)
      b.cylinder(0,49,0,3.426,4.236,0xe2bc85,3.421,8)
      b.cylinder(0,52.575,0,4.593,3.995,teal,1.96,8)
      b.cylinder(0,55.849,0,1.953,3.441,0xc9a26d,1.733,8)
      b.cylinder(0,62.28,0,2.635,9.622,teal,.016,8)
      b.orb(0,67.368,0,.647,.656,.638,0xe7b14c,7,4)
    }
  })
}

// The museum track is deliberately separate from service tracks. The boiler
// occasionally vents while visiting passengers walk along the low platform.
export function steam(b:Batch,x:number,y:number,z:number){
  const brass=0xd4a044
  const dark=0x19292d
  b.at(x,y,z,0,()=>{
    b.box(0,1.302,0,11.752,.449,2.619,red)
    b.box(-.06,1.623,0,11.833,.238,2.783,black)
    b.box(3.796,2.917,0,3.498,2.712,2.986,green)
    b.box(3.772,4.314,0,4.17,.22,3.541,slate)
    b.box(3.707,4.501,0,4.07,.19,2.445,dark)
    b.box(-5.701,1.204,0,.558,.688,3.254,0xcd3c28)
    b.box(5.699,1.204,0,.463,.631,3.254,0xcd3c28)
    for(let k=0;k<3;k++)b.orb(-2.531+k*1.854,2.608,0,2.685,1.23,1.16,k===0?dark:green,14,8)
    for(let i=0;i<21;i++){
      const a=TAU*i/21,u=TAU*(i+1)/21
      const pt=(x:number,a:number):Pt=>[x,2.598+1.157*Math.sin(a),1.167*Math.cos(a)]
      b.face(pt(-5.161,a),pt(-5.161,u),pt(2.067,u),pt(2.061,a),i%5===0?0x1c443b:0x244f42)
      for(const x of [-4.947,-3.57,-1.81,.449,1.957])b.beam(pt(x,a),pt(x,u),.136,brass)
    }
    b.cylinder(-4.116,4.43,0,.32,1.921,dark,.52,12)
    b.cylinder(-4.116,5.442,0,.602,.176,brass,.59,12)
    b.cylinder(-1.961,3.937,0,.423,.734,brass,.424,10)
    b.orb(-1.961,4.315,0,.444,.348,.445,brass,10,5)
    b.cylinder(.374,3.971,0,.371,.821,green,.371,10)
    for(const side of [-1,1]){
      const z=side*1.498
      b.box(3.559,3.347,z,2.217,1.017,.094,ink,.48)
      b.box(3.505,3.349,z+.064*side,.104,1.017,.102,brass)
      b.box(-.312,1.736,z,10.532,.118,.243,brass)
      b.box(3.627,2.185,z,.991,.414,.176,brass)
      for(const s of [-1,1]){
        b.orb(5.959*s,1.238,side*.98,.193,.312,.311,dark,7,3)
        if(s===-1)b.orb(-5.864,1.967,side*1.122,.237,.227,.237,0xffd16f,7,4,-1.478)
      }
      for(const [k,r] of [[-4.633,.611],[-3.274,.62],[-1.79,.992],[.369,1.083],[2.58,1.039],[4.65,.681]]){
        const h=r+.02
        b.ring(k,h,z*.77,r,r*.32,black,17)
        b.ring(k,h,z*.83,r*.85,.142,0xb93922,17)
        for(let i=0;i<5;i++){
          const u=TAU*i/10
          b.beam([k+Math.cos(u)*r*.82,h+Math.sin(u)*r*.82,z*.834],[k-Math.cos(u)*r*.82,h-Math.sin(u)*r*.82,z*.834],.096,0xbe3929)
        }
        b.orb(k,h,z*.873,.177,.171,.153,brass,6,4)
      }
      b.box(.434,.884,z*.919,5.039,.156,.102,white)
      b.beam([-3.671,1.331,z*.935],[.421,.864,z*.941],.165,0xbebbad)
    }
    for(let i=0;i<2;i++){
      const x=12.551+i*13.51
      b.box(x,1.135,0,12.92,.48,2.719,black)
      b.box(x,2.811,0,12.412,2.953,2.732,i===0?0x824429:0x315342)
      b.box(x,4.324,0,12.819,.193,3.076,bone)
      b.box(x,4.563,0,12.589,.259,2.149,grey)
      for(let j=-3;j<=3;j++){
        b.box(x+j*1.686,3.236,0,1.299,1.431,2.814,brass)
        b.box(x+j*1.686,3.236,0,1.166,1.295,2.863,ink,.492)
      }
      for(const k of [-1,1]){
        b.box(x,2.21,k*1.407,12.312,.122,.086,brass)
        for(const u of [-4.47,-3.05,3.05,4.47])b.ring(x+u,.626,k,.628,.462,black,10)
      }
    }
  })
}
export function museum(st:Station,b:Batch,p:Props){
  const y=st.ground
  b.box(0,y+.074,-16.057,136,.211,65,0xbcb091)
  b.slab(-12,y+.081,23,181,6.2,grey)
  b.slab(-12,y+.101,27,181,1.72,0x9f4d3f)
  p.plaza(-102.5,78.5,23,y+.124,4)
  p.cycle(-101,72,27,y+.132,0,4)
  for(let j=0;j<19;j++){
    const x=-88+8.572*j
    house(p,j%16,x,y,34.121,Math.PI,1.091)
    if(j%2===0)p.tree(x,y,27.96,6.736)
  }
  b.at(-2,y,-32,0,()=>{
    const stone=0xd9b784
    b.box(-3,5.05,-15,67.184,10.383,12.438,0xb56536)
    b.extrudeX(-37.1,31.436,[[10.14,-21.682],[14.996,-15.529],[14.996,-14.471],[10.14,-8.318]],slate)
    for(const h of [1,5.3,9.9])b.box(-3,h,-15,67.52,.378,12.862,stone)
    for(let i=-10;i<=10;i++)for(const sign of [-1,1]){
      if(Math.abs(i)<3)continue
      const x=-3+3.124*i
      b.at(x,0,-15+6.273*sign,sign===1?0:Math.PI,()=>{
        gothic(b,0,2.961,.019,1.521,2.593,cream,.471)
        gothic(b,0,7.192,.019,1.667,2.383,cream,.754)
      })
    }
    b.box(-3,7.023,-14.59,15.696,14.19,14.892,0xa64e2a)
    b.box(-3,13.861,-14.59,16.041,.512,15.446,cream)
    steppedRoof(b,-3,14.614,-14.59,15.726,14.756,6.183,slate)
    for(let i=-1;i<=1;i++)gothic(b,-3+i*4.396,4.732,-7.117,3.416,7.311,stone,.839)
    clock(b,-3,11.961,-6.988,1.36,p)
    b.box(-1,.214,0,100,.417,3.23,0x786f5f)
    for(let j=0;j<103;j++)b.box(-50+j*.975,.416,0,.322,.233,2.794,oak)
    for(const s of [-1,1]){
      b.box(-.09,.605,s*.758,101,.163,.133,0x393733)
      b.box(-.09,.704,s*.758,101,.071,.106,0xc9c3b3)
      b.box(-.09,.482,s*4.09,101,.699,3.477,0xa48e73)
      b.slab(-.09,.841,s*2.507,101,.315,cream)
      for(let k=0;k<14;k++)p.person(...b.transform(-33+k*4.826,.861,s*(3.157+p.rng.range(.012,1.216))),s===1?Math.PI:.01)
    }
    steam(b,-10.5,.772,0)
    b.box(0,.153,-31.52,108.17,.33,15.421,0xa89577)
    for(let i=-4;i<=4;i++){
      const x=i*11.898
      b.box(x,5.426,-36,11.687,10.661,11.91,0xa65838)
      b.box(x,5.219,-29.979,9.31,8.381,.116,ink,.228)
      b.beam([x-6.132,10.78,-36],[x+5.818,14.672,-36],.573,teal,13.826)
      b.box(x+5.444,12.711,-36,.35,3.669,13.393,0x344854,.43)
    }
    for(const x of [-49,39]){
      for(const z of [-20.321,17.127])p.tree(...b.transform(x,.182,z),12.472)
    }
  })
  title(b,p,'Spoorwegmuseum',-5,y+10.007,-38.721,13.1,1.254)
  title(b,p,'Maliebaan',0,y+5.387,-7.744,9.99,1.102,true)
  const wisp=new Batch()
  for(let i=0;i<10;i++)wisp.orb(p.rng.range(-.4,.65),p.rng.range(-.23,.53),p.rng.range(-.41,.31),.52,.573,.613,0xe3e3d9,7,4)
  for(let j=0;j<4;j++){
    const puff=wisp.mesh(undefined,false,false)
    p.root.add(puff)
    p.updates.push(sim=>{
      const t=mod(sim.sceneTime+j*1.63,18)
      puff.visible=t<7
      if(!puff.visible)return
      puff.position.set(-16.616+.122*t*t,y+6.361+t*1.331,-32-.161*t)
      puff.scale.setScalar(smooth(0,.821,t)*(1-smooth(3.274,7,t))*(.392+t*.234))
    })
  }
}
export function northHall(st:Station,b:Batch,p:Props){
  if(st.code==='LW')leeuwarden(st,b,p)
  else if(st.code==='GN')groningen(st,b,p)
  else return false
  return true
}

