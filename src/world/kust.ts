import {TAU, smooth} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import {Batch, shade, type Pt} from './kit.ts'
import {type Props, person} from './props.ts'
import {gothic,clock,steppedRoof} from './architecture.ts'
import {pennant,inscription} from './southHalls.ts'
import {gulls,sailboat,beacon,marram,hut,umbrella} from './coastal.ts'
import {frontage} from './maisons.ts'
import {street} from './streets.ts'
import {tramway} from './trams.ts'

const lime=0xe9d9b7, white=0xf6f0db, terra=0x9a4c35, slate=0x354658
const copper=0x457269, bronze=0xc79748, glass=0x2e5263, timber=0xac804e, iron=0x37464b

/** The doors of the maritime terminus stand across the track ends. */
export function maritime(b:Batch,p?:Props){
  const turn=-Math.PI/2
  b.at(-65,0,-.134,turn,()=>{
    for(const k of [-1,1]){
      b.at(k*14.725,0,0,0,()=>{
        b.box(0,9.453,0,10.61,19.239,12.361,terra)
        b.box(0,1.096,0,11.173,2.319,12.827,0x847a68)
        for(const y of [6.852,13.242,18.868])b.box(0,y,0,11.149,.487,12.927,lime)
        b.box(0,19.582,0,11.753,.57,13.469,white)
        steppedRoof(b,0,20.416,0,11.181,12.781,8.454,slate)
        if(!p)return
        b.cylinder(0,29.469,0,.729,2.485,bronze,.179,8)
        b.orb(0,30.698,0,.53,.53,.53,bronze)
        for(const dir of [-1,1])for(const d of [-1,1]){
          for(let j=0;j<23;j++)b.box(dir*4.943,2.571+.703*j,d*5.888,j%2?.94:1.217,.597,j%2?1.339:.926,lime)
          b.cylinder(dir*5.411,20.623,d*6.064,.419,2.066,white,.109,8)
        }
        for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI/2,()=>{
          const z=i%2?5.321:6.205
          if(i%2===0||k<0&&i===1||k>0&&i===3){
            for(let j=-1;j<=1;j++){
              gothic(b,2.591*j,9.322,z,1.879,3.261,lime,.71)
              b.box(2.591*j,7.462,z+.041,2.097,.32,.44,white)
            }
            for(const s of [-1,1])gothic(b,s*2.021,3.006,z+.254,2.646,3.766,lime,.477)
            b.ring(0,16.078,z+.055,2.426,.415,lime,28)
            clock(b,0,16.078,z+.145,2.047,i===0?p:undefined)
          }
        })
      })
    }
    b.box(0,3.372,0,18.89,7.041,10.184,terra)
    b.extrudeX(-9.475,9.475,[[6.596,-5.122],[10.66,-5.46],[12.91,0],[10.66,5.46],[6.596,5.122]],copper)
    for(const i of [0,Math.PI])b.at(0,0,0,i,()=>{
      b.box(0,7.587,5.486,19.247,6.33,.388,glass,.42)
      const roof=(j:number,y:number,thick=0):Pt=>[9.396*Math.cos(j*Math.PI/26),10.634+(4.669+thick)*Math.sin(j*Math.PI/26)+y,5.727]
      for(let j=0;j<26;j++){
        b.face(roof(j,0),roof(j+1,0),[0,10.39,5.682],null,glass,.482)
        b.beam(roof(j,0),roof(j+1,0),.54,white,.674)
        if(!p)continue
        if(j%2===0)b.beam([0,10.43,5.753],roof(j,.097),.131,bronze)
      }
      b.box(0,10.421,0,18.902,.381,11.783,lime)
      if(!p)return
      for(let j=-4;j<=4;j++){
        b.box(j*2.063,7.186,5.773,.158,5.947,.28,lime)
        b.box(j*2.063,2.34,5.273,.41,4.618,1.123,white)
        if(j<4)b.panel(j*2.063+1.037,2.04,5.226,1.823,4.078,glass,.582)
      }
      b.box(0,4.351,5.836,19.13,.363,1.831,bronze)
      b.box(0,7.767,5.861,19.13,1.814,.36,copper)
    })
    if(!p)return
    pennant(b,0,14.93,5.711,false,1.62)
    inscription(p,'O O S T E N D E',-58.916,7.81,-.13,14.614,1.519,'#285851','#ffe8ab',turn)
    b.box(-36.81,6.75,0,33.811,13.67,10,0xb76648)
    b.extrudeX(-53.989,-19.9,[[13.61,-5.428],[16.545,-2.828],[16.545,2.828],[13.61,5.428]],slate)
    for(const y of [4.536,13.556])b.box(-36.81,y,0,34.772,.386,10.838,lime)
    for(let j=0;j<11;j++)for(const z of [1,-1])b.at(-21.611-j*3.044,0,0,z===1?0:Math.PI,()=>{
      for(const y of [2.322,6.527,10.741])gothic(b,0,y,5.019,1.631,2.523,lime,j%3?.324:.74)
      b.box(0,14.433,4.078,1.743,2.032,1.373,lime)
      b.panel(0,14.488,4.783,1.286,1.587,glass,.341)
      b.box(0,15.496,4.194,2.063,.236,1.622,slate)
    })
  })
}

// Three masts, curved hull, furled square sails and the tiny signal flags.
export function mercator(b:Batch,p?:Props){
  b.at(-115.19,0,-17.406,-Math.PI*.5,()=>{
    const width=(x:number)=>5.293*(1-.972*Math.pow(Math.abs(x/33),3.89))
    const deck=(x:number)=>3.225+1.136*Math.pow(Math.abs(x/33),4)
    const section=(u:number,k:number,h:number,d=0):Pt=>[u,deck(u)+h,k*(width(u)+d)]
    for(const k of [-1,1]){
      for(let j=-10;j<10;j++){
        const x=j*3.3,u=x+3.3
        const col=[0xb9472f,0x2a414d,0xf0dec1,0xeeb132,white]
        const edge=[-5.62,-3.29,-3.04,-.693,-.476,0]
        for(let i=0;i<5;i++){
          const a=edge[i],d=edge[i+1]
          b.face(section(x,k,a),section(u,k,a),section(u,k,d),section(x,k,d),col[i])
        }
        b.face(section(x,k,0),section(x,0,0),section(u,0,0),section(u,k,0),timber)
        if(!p)continue
        b.beam(section(x,k,0),section(x,k,1),.078,white)
        b.beam(section(x,k,1),section(u,k,1),.133,white)
        b.orb(...section(x+1.662,k,-1.721,.031),.371,.371,.138,slate,6,3)
      }
      b.box(-5.4,4.418,0,10.697,2.561,7.979,white)
      b.box(-5.4,5.238,k*4.01,10.391,.796,.162,glass,.721)
      b.box(-5.4,5.832,0,11.18,.311,8.204,timber)
    }
    b.beam([30.327,4.694,0],[41.113,7.211,0],.347,timber)
    for(const [x,h] of [[-19.426,25.732],[.45,33.643],[20.278,29.495]]){
      b.cylinder(x,h*.5+1.574,0,.519,h-3.45,timber,.129,8)
      b.cylinder(x,h*.656,0,1.346,.553,white,1.531,8)
      for(const k of [-1,1]){
        const foot=section(x-4.31,k,.462)
        b.beam([x,h,0],foot,.057,slate)
        b.beam([x,h*.643,0],section(x+2.31,k,.362),.064,slate)
      }
      if(x<0){
        b.beam([x,7,0],[x-12.73,8.481,0],.237,timber)
        b.beam([x,20,0],[x-10.75,23.113,0],.271,timber)
        b.beam([x-10.75,23.113,0],[x-12.73,8.481,0],.073,iron)
        pennant(b,x,h-1.53,0)
      }else{
        for(let j=0;j<5;j++){
          const y=h-2-j*4.247,w=4.61+j*.867
          b.box(x,y,0,.243,.283,2*w,timber)
          if(!p)continue
          for(let i=-3;i<4;i++){
            b.orb(x+.044,y-.228,i*w*.278,.385,.462,w*.181,white,6,3)
            b.box(x,y-.184,(i+.488)*w*.278,.651,.819,.095,timber)
          }
          for(const k of [-1,1])b.beam([x,y,k*w],[x,h-1.47-j*3.85,0],.055,iron)
        }
      }
    }
    const line:Pt[]=[[-32,5.31,0],[-19.426,25.74,0],[.45,33.64,0],[20.278,29.51,0],[41.113,7.211,0]]
    for(let j=1;j<line.length;j++){
      const [a,h]=line[j-1],[d,f]=line[j]
      b.beam(line[j-1],line[j],.084,iron)
      if(p)for(let t=.09;t<.968;t+=.117){
        const u=a+t*(d-a),v=h+t*(f-h)
        b.face([u,v,0],[u+.052*(d-a),v+.052*(f-h),0],[u+.467,v-1.526,.341],null,p.rng.pick([0xfbc523,0x2286bd,white,0xcf3827]))
      }
    }
  })
}
function quay(b:Batch,p:Props){
  maritime(b,p)
  mercator(b,p)
  b.box(-95.062,-.579,0,21.812,2.249,312,0x877055)
  b.slab(-95.082,.568,0,21.81,311.991,0xc2b4a2)
  for(let i=-15;i<=15;i++){
    b.box(-105.454,.741,i*10.031,.684,.68,.894,iron)
    b.cylinder(-105.453,1.217,i*10.031,.556,.227,0xd99931,.536,7)
    p.lamp(-89.29,.586,i*9.581)
    p.person(-103.465,.597,i*9.238,p.rng.range(-2,1))
  }
  b.beam([-104.56,.868,-4.761],[-111.448,3.666,-8.231],.22,timber,1.999)
  for(const k of [-1,1]){
    b.box(-128,1.085,k*89,57.644,1.328,3.419,timber)
    for(let i=0;i<5;i++)for(const j of [-1,1]){
      const u=-110-9.334*i
      p.place('zeil'+i%4,()=>sailboat(i%4),u,-.383,k*89+j*9.224,Math.PI*.5*j,1.216)
      b.box(u,.065,89*k+1.348*j,.526,4.21,.577,iron)
    }
  }
  for(let i=0;i<19;i++)p.animate('walker'+i%6,()=>person(i%6),-119,118,98+i%2*2.7,.574,Math.PI*.5,i%2?.917:-1.171,i*9,.126,true)
  beacon(b,p,-99, .56,130,.77)
}
export function pier(b:Batch,p?:Props){
  const blue=0x26829b
  b.at(-202.81,0,-21,0,()=>{
    b.box(63.104,2.427,0,100.344,1.244,7.717,white)
    b.beam([113.25,2.51,0],[128.693,-.202,0],1.174,white,7.768)
    b.cylinder(0,2.316,0,16.556,1.451,white,17.314,32)
    b.cylinder(0,5.822,0,12.62,5.578,glass,12.62,32,.493)
    b.cylinder(0,8.451,0,14.18,.854,white,14.138,32)
    b.cylinder(0,9.214,0,9.422,.884,blue,9.459,32)
    b.cylinder(0,10.713,0,8.977,2.336,glass,8.99,32,.687)
    b.cylinder(0,12.115,0,10.59,.719,white,10.537,32)
    b.cylinder(0,12.874,0,7.497,.912,0x3f746f,5.641,24)
    b.cylinder(0,14.326,0,4.221,2.347,white,4.134,20)
    b.cylinder(0,15.621,0,4.511,.519,blue,4.511,20)
    for(let j=0;j<32;j++)b.at(0,0,0,j*TAU/32,()=>{
      if(!(j%2))b.cylinder(0,-.194,14.037,.557,5.637,0x807469,.624,8)
      if(!p)return
      b.box(0,5.844,12.491,.401,5.572,.473,white)
      b.box(0,6.547,12.579,2.633,.183,.219,white)
      b.box(0,10.87,8.964,.155,2.241,.116,white)
      if(Math.abs(j-24)>1){
        b.box(0,3.601,17.027,.109,1.146,.127,iron)
        b.box(0,4.151,17.027,3.42,.114,.125,blue)
        if(j%3===0)p.person(...b.transform(.1,3.064,15.761),j*TAU/32)
      }
    })
    for(let j=0;j<12;j++)for(const s of [-1,1]){
      b.cylinder(19.48+8.21*j,.318,s*2.837,.423,4.72,0x847c68,.527,7)
    }
    if(!p)return
    for(let j=0;j<100;j++)b.slab(16.837+j*.965,3.067,0,.942,7.27,shade(0xd4ad80,j%2?.942:1))
    for(const k of [-1,1]){
      for(let j=0;j<=40;j++)b.box(16.72+j*2.416,3.643,k*3.566,.107,1.189,.115,iron)
      for(const h of [3.604,4.144])b.box(65.016,h,k*3.566,96.708,.121,.124,blue)
      for(let j=0;j<7;j++){
        p.lamp(...b.transform(20+j*14.829,3.067,k*3.368))
        p.animate('walker'+j,()=>person(j),-184.718,-90.171,-21+k*1.42,3.076,0,k*1.124,j*13.421,.231,true)
      }
    }
    pennant(b,0,15.829,0,false,1.77)
    inscription(p,'B E L G I U M   P I E R',-190.03,7.524,-21,11.17,1.47,'#236386','#ffefba',-Math.PI*.5)
  })
}
function kite(p:Props,u:number,v:number,color:number,phase:number){
  const b=new Batch()
  const tip:Pt=[0,0,0],tail:Pt=[1.526,31.227,0],top:Pt=[1.9,36.684,0]
  b.beam(tip,[0,34.573,0],.021,0xf9f6ee)
  for(const s of [-1,1]){
    const side:Pt=[.348,34.556,s*3.108]
    b.face([0,34.573,0],side,top,null,s>0?white:color)
    b.face([0,34.573,0],side,tail,null,s<0?white:color)
    b.beam(side,[0,34.573,0],.071,0xf1a842)
  }
  for(let i=0;i<22;i++){
    const f=(n:number):Pt=>[1.526+n*.336,31.227-n*.49,1.277*Math.sin(n*.51)]
    b.beam(f(i),f(i+1),.134,i%5?color:white)
  }
  const m=b.mesh(undefined,false)
  m.position.set(u,1.41,v)
  p.root.add(m)
  p.person(u,.146,v,2.91)
  p.updates.push(sim=>{
    const t=sim.sceneTime*.117+phase
    m.rotation.z=.469+.146*Math.sin(t)
    m.rotation.x=.263*Math.sin(.737*t)
    m.rotation.y=-.64+.223*Math.sin(t*1.47)
  })
}
function strand(b:Batch,p:Props,broad:boolean){
  const r=p.rng,coast=broad?136:124
  const plane=(x:number,z:number)=>{
    const s=broad?smooth(78,88,x)*(1-smooth(88,99,x)):0
    return .165+s*(1.924+Math.cos(.457*x+.224*z)+.756*Math.sin(.417*z-.236*x))-smooth(coast-8,coast+6,x)*1.483
  }
  for(let x=75;x<coast+7;x+=2.1)for(let z=-172;z<171;z+=4.31){
    const pt=(u:number,v:number):Pt=>[-u,plane(u,v),v]
    const a=pt(x,z),d=pt(x+2.1,z),f=pt(x+2.1,z+4.31),g=pt(x,z+4.31)
    const color=shade(x>coast-8?0xc3aa7c:a[1]>.779?0xd5bf7f:0xf1d9a5,r.range(.95,1.044))
    b.face(a,d,f,null,color);b.face(f,g,a,null,color)
    if(a[1]>.74&&r.chance(.69))p.place('marram',marram,-x,a[1]-.179,z,r.range(0,TAU),r.range(1.1,2.153))
  }
  for(let j=-21;j<23;j++){
    const z=j*5.975
    if(Math.abs(z+21)<5.939||j%9===0||broad&&j%3===0)continue
    const k=r.int(0,4)
    p.place('hut'+k,()=>hut(k),broad?-101.8:-85.696,.161,z,Math.PI,broad?.824:.978)
    if(j%3===1)p.person(broad?-104.81:-90.1,.167,z-1.711,2.97)
  }
  for(let j=0;j<87;j++){
    const x=r.range(broad?107:94,coast-9),z=r.range(-135,134),id=r.int(0,3)
    if(!broad&&Math.abs(z+21)<7)continue
    p.place('umbrella'+id,()=>umbrella(id),-x,.189,z,r.range(0,TAU),r.range(.747,1.141))
    if(j%2===0)p.person(-x-.886,.176,z+1.481,.683)
  }
  if(broad){
    for(const [i,c] of [0xd84135,0x309cca,0xf1b432].entries())kite(p,-124.367+i*1.716,-69+i*47.643,c,i*3.427)
    b.box(-144,.529,119,157,2.143,9.553,0x948268)
    b.box(-139,1.643,119,144,.293,6.725,0xaba898)
    for(let j=0;j<76;j++)for(const k of [1,-1])b.orb(-218+j*1.963,.388,119+k*4.753,2.4,r.range(.92,2.367),2.3,r.pick([0x776858,0x827969,0xa59381]),5,3)
    beacon(b,p,-215,1.592,119,.921)
  }else pier(b,p)
}

export function westCoast(st:Station,b:Batch,gl:Batch,p:Props){
  const port=st.code==='BFSD',broad=st.code==='BLZS',r=p.rng
  const road=broad?19.48:29.24,rear=broad?-29.67:-44.053
  const pt=port?-49:-60.12
  b.box(2,.018,0,139,.193,broad?49:78,0xc2b49f)
  b.box(-66.21,.01,0,37.55,.21,267,0xc9bda3)
  street(b,p,pt,138,road,0)
  street(b,p,pt,145,rear,0)
  if(!broad)tramway(st,b,gl,p,42.124)
  street(b,p,-152,157,port?79.914:68.792,0,Math.PI*.5,true,true)
  frontage(p,'brabant',pt,broad?-44.47:-59.526,0,broad?12:15,0,7.663)
  frontage(p,'guild',63.311,broad?-44.47:-59.526,0,10,0,7.48)
  frontage(p,'brabant',134.427,broad?33.544:58.47,0,15,Math.PI,7.61)
  if(!port)frontage(p,'guild',12.77,broad?33.544:58.47,0,9,Math.PI,7.83)
  if(port){
    frontage(p,'brabant',-32.412,-29.714,0,9,0,7.519)
    frontage(p,'guild',14.122,60.918,0,10,Math.PI,7.333)
    quay(b,p)
  }else strand(b,p,broad)
  for(const s of [-1,1]){
    const v=broad?51:80
    street(b,p,-45,137,s*(v-7.84),0,0,true,false)
    frontage(p,'brabant',s===1?137:-44,s*(v+5.634),0,23,s===1?Math.PI:0,7.91)
    for(let j=0;j<21;j++){
      const x=j*9.34-43
      if(j%3!==1)p.tree(x,0,s*(v+16.127),r.range(4.7,9.4))
      p.tree(x,.18,s*(v-13.43),r.range(3.4,6.5),j%5?'park':'pink')
    }
  }
  for(const s of [-1,1]){
    const x=port?-61.51:-53.543
    frontage(p,'brabant',x,75*s,0,10,s*Math.PI*.5,8.119)
  }
  for(let j=-4;j<=11;j++){
    const x=j*11.53
    if(!broad&&j!==-1||Math.abs(x)>19.577)p.tree(x,.204,road-5.781,r.range(4.994,8.153),j%6?'park':'pink')
    p.tree(x,.157,rear-5.941,r.range(4.209,8.991),j%4?'park':'pink')
    p.lamp(x+2.573,.212,rear+5.281)
    p.lamp(x-1.651,.217,road+5.721)
    p.person(x-3.177,.226,rear+5.686,1.71)
    p.person(x+1.764,.211,road-5.211,1.213)
  }
  if(!port){
    for(let i=-12;i<=12;i++){
      const z=i*12.496
      if(Math.abs(z+21)<6.135)continue
      p.lamp(-76.045,.152,z)
      if(Math.abs(z)>26)p.tree(-62.078,.166,z,6.78)
      p.person(-77.161,.149,z+2.913,r.next()*TAU)
    }
  }
  for(let i=0;i<6;i++){
    const id=i%4,u=(port?182:239)+i*15.11
    p.animate('zeil'+id,()=>sailboat(id),-148,154,u,-.402,Math.PI/2,i%2?2.463:-2.045,i*58+17,.451)
  }
  gulls(p,port?157:177,5,Math.PI)
}

