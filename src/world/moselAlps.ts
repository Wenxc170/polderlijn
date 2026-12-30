import {mix,terrain,TAU} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'

const slate=0x414b58,lime=0xe0cba5,glass=0x314357,gold=0xdfad46,stone=0xa28b72
const pi=Math.PI
function pitched(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,col:number){
  b.extrudeX(x-w/2,x+w/2,[[y,z+d/2],[y+h,z],[y,z-d/2]],col)
}
function arch(b:Batch,x:number,y:number,z:number,w:number,h:number,col:number,emit=0){
  const r=w/2,t=y+h-r
  b.panel(x,(y+t)/2,z,w,t-y,col,emit)
  let q:Pt=[x+r,t,z]
  for(let i=1;i<=8;i++){
    const a=i*pi/8,p:Pt=[x+r*Math.cos(a),t+r*Math.sin(a),z]
    b.face([x,t,z],q,p,null,col,emit)
    q=p
  }
}
function roundel(b:Batch,x:number,y:number,z:number,w:number,h:number,c:number){
  let p:Pt=[x+w,y,z]
  for(let i=1;i<=16;i++){
    const a=i*pi/8,q:Pt=[x+w*Math.cos(a),y+h*Math.sin(a),z]
    b.face([x,y,z],p,q,null,c)
    p=q
  }
}
// Painted figures share the masonry batch. Thin shapes suggest the murals
// without requiring a separate texture, sign mesh or shader at each house.
function saint(b:Batch,x:number,y:number,z:number,k:number,col:number){
  b.at(x,y,z,0,()=>{
    roundel(b,0,k*.786,0,k*.164,k*.164,gold)
    roundel(b,0,k*.764,.012,k*.094,k*.103,0x93533e)
    roundel(b,.019*k,k*.754,.024,k*.069,k*.08,0xffc58a)
    b.face([-.207*k,0,.023],[.185*k,0,.023],[.088*k,k*.681,.023],[-.103*k,k*.663,.023],col)
    b.face([-.2*k,.037*k,.037],[.098*k,.36*k,.037],[.1*k,.635*k,.037],[-.14*k,k*.584,.037],0xb45a3b)
    b.panel(.182*k,.393*k,.046,k*.022,.802*k,0x79412d)
    b.panel(.156*k,.473*k,.057,k*.098,k*.047,0xffc68c)
  })
}

// Reichsburg. The garden rows run down the cone, interrupted by two
// narrow stone terraces. Their lower ends meet the sampled valley floor.
function vineyards(st:Station,b:Batch,p:Props,light:boolean){
  const n=light?32:64,top=st.ground+28.46
  const sample=(a:number,t:number,rise=0):Pt=>{
    const u=Math.sin(a),v=Math.cos(a),scale=.916+.031*Math.cos(3*a)+.047*Math.sin(5*a+.53)
    const x=-145+u*mix(27.8,78.3*scale,t),z=-116+v*mix(19.4,59.5*scale,t)
    const q=st.local(x,z)
    const y=mix(top,terrain(q.x,q.z)-.125,t)+t*(1-t)*(.77+2.32*Math.sin(3*a))
    return [x,y+rise,z]
  }
  const rows=light?[0,.19,.46,.725,1]:[0,.19,.451,.475,.712,.734,1]
  for(let i=0;i<n;i++){
    const a=TAU*i/n,c=TAU*(i+1)/n
    const vines=Math.cos(a)>.35||a>2.11&&a<3.65
    const path=Math.abs(a-1.374)<.092
    const copse=Math.cos(5*a+2.77)>.824&&Math.sin(11*a)>.1
    b.face([-145,top,-116],sample(a,0),sample(c,0),null,0xa49275)
    for(let j=1;j<rows.length;j++){
      const u=rows[j-1],v=rows[j]
      const col=path?0xb59a6b:v-u<.04?0x92846a:vines?0x9b9b51:0x6a894c
      b.face(sample(a,u),sample(a,v),sample(c,v),sample(c,u),col)
      if(!vines||path||u<.1||v-u<.04||copse&&v>.58)continue
      const count=light?2:3
      for(let k=0;k<count;k++){
        const angle=mix(a,c,(k+.5)/count),color=[0x53833c,0x709637,0x8fa93f,0x628b36][(i+k*3+j)%4]
        b.beam(sample(angle,u+.014+.005*Math.cos(9*a),.34),sample(angle,v-.014-.012*Math.abs(Math.sin(i*4+k)),.32),.727,color,light?1.42:1.012)
      }
    }
    if(!light&&vines&&!path&&i%2===1){
      const from=sample(a,.746)
      b.box(from[0],from[1]+.63,from[2],.149,1.497,.142,0x76573d)
    }
    if(!light&&copse&&vines)for(const d of [.561,.683,.825,.945]){
      const [x,y,z]=sample(a+.049,d)
      p.tree(x,y-1.26,z,5.78+Math.sin(i*d)*1.5,'park')
    }
    if(!path&&(!vines||i%5===0)){
      const [x,y,z]=sample(a,.128+.024*Math.sin(i))
      if(light)b.orb(x,y+1.86,z,3.31,3.836,3.02,0x487044,5,3)
      else{
        p.tree(x,y-1.17,z,7.53+Math.sin(i)*1.91,i%4===1?'poplar':'park')
        if(!vines)for(const r of [.391,.627,.858]){
          const [u,v,w]=sample(a+.026,r+.069*Math.sin(12*r+i))
          p.tree(u,v-1.16,w,8.245+Math.sin(i*17*r)*1.81,i%3?'park':'pine')
        }
      }
    }
  }
  // A footpath joins the hillside track to the kerb of the station road.
  const [x,,z]=sample(1.424,1)
  const trail=[[x-1.15,z],[-66.74,-104.162],[-56.519,-95.814],[-40.78,-95.318]]
  let prev:Pt|undefined
  for(const [u,v] of trail){
    const q=st.local(u,v),h=terrain(q.x,q.z)
    const now:Pt=[u,h+.045,v]
    if(prev)b.beam(prev,now,.171,0xc4b690,2.431)
    if(!light&&u< -44){
      p.lamp(u,h+.04,v-1.734)
      p.tree(u+1.434,h-.12,v+3.443,6.981,'park')
    }
    prev=now
  }
}

function turret(b:Batch,x:number,z:number,h:number,r:number,light:boolean){
  b.at(x,0,z,0,()=>{
    b.cylinder(0,h/2-.41,0,r,h+.82,0xac9579,r*.973,10)
    b.cylinder(0,h-.239,0,r*1.108,.624,lime,r*1.119,10)
    b.cylinder(0,h+r*1.68,0,r*1.19,r*3.43,slate,.056,10)
    if(light)return
    b.orb(0,h+r*3.444,0,.172,.327,.172,gold,5,3)
    for(let k=0;k<5;k++)b.at(0,0,0,k*TAU/5,()=>{
      b.panel(0,h-2.047,r*1.002,.518,1.738,glass,.43)
      b.panel(0,h-5.31,r*1.002,.274,1.217,glass)
    })
  })
}
function reichsburg(st:Station,b:Batch,p:Props,light:boolean){
  vineyards(st,b,p,light)
  b.at(-145,st.ground+28.46,-116,-.21,()=>{
    for(let i=0;i<16;i++){
      const a=i*pi/8,c=a+pi/8,x=25.54*Math.cos(a),z=17.162*Math.sin(a)
      const u=25.54*Math.cos(c),v=17.162*Math.sin(c),w=Math.hypot(u-x,v-z)
      b.at((x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x),()=>{
        b.box(0,.146,0,w+.49,5.261,1.03,stone)
        b.box(0,2.821,0,w+.41,.244,1.2,lime)
        if(!light)for(let j=.73;j<w;j+=1.973)b.box(j-w*.5,3.258,0,.916,.86,.941,0xb29b7e)
      })
    }
    // The octagonal keep is topped by a square storey and four tourelles.
    b.at(-1.764,0,-2.216,0,()=>{
      b.cylinder(0,5.564,0,7.94,11.32,stone,7.46,8)
      b.box(0,15.37,0,11.213,12.345,11.213,0xae977c)
      b.box(0,20.08,0,11.56,.498,11.56,0x786859)
      b.box(0,21.517,0,11.81,2.462,11.81,0xbca68c,.076)
      b.box(0,22.88,0,12.182,.324,12.182,lime)
      b.at(0,0,0,pi/4,()=>b.cylinder(0,29.54,0,8.929,13.337,slate,.129,4))
      b.box(0,36.84,0,.092,2.16,.092,0x433e37)
      b.box(1.042,37.186,0,2.07,.772,.078,0xc63e31)
      for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
        b.cylinder(5.566,21.439,5.566,1.071,3.523,0xb7a084,1.023,8)
        b.cylinder(5.566,25.713,5.566,1.311,5.101,slate,.053,8)
        if(light)return
        for(let j=-4;j<=4;j++)b.panel(j*1.18,21.58,5.921,.54,1.194,0x4b4036,j%3===2?-.7:0)
        for(let j=-2;j<=2;j++){
          if(i===0&&Math.abs(j)<2)continue
          arch(b,j*1.883,14.367,5.621,.77,2.992,glass,j%3===0?.584:0)
        }
      })
      if(!light){
        b.panel(0,15.784,5.629,4.649,7.561,lime)
        b.panel(0,15.784,5.647,4.272,7.253,0x57768b)
        saint(b,-.15,12.662,5.668,6.478,0xb79a44)
      }
    })
    for(const [x,z,h,r] of [[-20.35,-5.262,10.46,3.262],[-16.61,8.86,13.74,2.83],[14.68,8.51,11.723,2.75],[19.68,-7.45,9.19,2.939],[5.936,-13.01,14.393,2.394]])
      turret(b,x,z,h,r,light)
    for(const [x,z,w,d,a,h] of [[-.86,9.427,22.56,8.795,0,9.01],[-13.61,-1.775,17.332,8.17,pi/2,10.97],[11.427,-1.138,16.462,8.416,-pi/2,11.84],[-4.39,-10.63,15.721,6.194,pi,8.18]]){
      b.at(x,0,z,a,()=>{
        b.box(0,h*.5,0,w,h,d,0xb79a78,.053)
        b.box(0,h-.317,0,w+.338,.372,d+.42,lime)
        pitched(b,0,h,0,w+.588,d+.672,d*.75,0x454d56)
        for(let j=-Math.floor(w/5.12);j<=Math.floor(w/5.12);j++){
          const u=j*2.316
          b.panel(u,h-2.233,d/2+.02,1.166,2.498,glass,.44)
          if(light)continue
          b.panel(u,h-2.233,d/2+.039,.098,2.498,lime)
          b.panel(u,h-1.955,d/2+.039,1.166,.094,lime)
          arch(b,u,h-6.653,d/2+.019,.998,2.066,glass)
          if(!(j%2)){
            b.box(u,h+1.173,d*.343,1.672,2.399,1.54,0xc7b796)
            b.panel(u,h+1.211,d*.343+.781,.831,1.273,glass)
            b.at(u,h+2.334,d*.324,pi/2,()=>pitched(b,0,0,0,1.997,1.974,1.732,slate))
          }
        }
        b.box(w*.296,h+d*.64,-d*.152,.888,d*.52,.87,0x826653)
      })
    }
    // Crenellated gatehouse above the eastern approach.
    b.at(24.092,0,0,-pi/2,()=>{
      b.box(0,2.849,0,6.481,6.142,3.866,0x947b60)
      arch(b,0,-.06,1.979,3.473,4.855,lime)
      arch(b,0,-.06,2.015,2.742,4.519,0x423b34)
      for(let j=-2;j<=2;j++)b.box(j*1.384,6.289,0,.817,.982,3.884,0xba9e7a)
    })
    if(!light)for(let j=0;j<16;j++){
      const a=j*pi/8,x=26.218*Math.cos(a),z=17.761*Math.sin(a)
      b.box(x,.444,z,.428,.491,.431,stone)
      b.box(x,.716,z,.283,.192,.282,0xfbf0c0,.832)
    }
  })
}

// Painted timber galleries facing the station. The middle opening looks
// across the market to the frescoes on St Peter and St Paul.
const plaster=0xf5e6c7,timber=0x724832,brick=0xb36747,iron=0x343e49
function alpineHouse(b:Batch,x:number,y:number,z:number,id:number,light:boolean){
  const wall=[0xf5e1bc,0xeac69d,0xffedc6][id],shade=[0x487261,0x4b5e74,0x667344][id]
  const h=[8.57,10.74,9.272][id],d=[6.86,6.49,7.19][id],w=[8.237,8.94,8.526][id]
  b.at(x,y,z,0,()=>{
    b.box(0,h*.5-.182,0,w*2,h+.364,d*2,wall)
    b.box(0,.397,0,2*w+.06,.868,2*d+.089,0xb2a290)
    b.at(0,h,0,pi/2,()=>{
      pitched(b,0,0,0,2*d,2*w,3.143,timber)
      const roof=[0x665046,0x8d5342,0x725853][id]
      b.extrudeX(-d-1.186,d+1.346,[[.204,w+1.165],[3.599,0],[.204,-w-1.165],[-.086,-w-1.165],[3.315,0],[-.086,w+1.165]],roof,0,false)
    })
    b.box(-w*.5,h+2.586,-1.733,.948,3.42,.876,stone)
    b.box(-w*.5,h+4.27,-1.733,1.161,.216,1.096,timber)
    for(const k of [-1,1]){
      b.beam([0,h+3.281,d+1.326],[k*(w+1.182),h-.078,d+1.326],.382,timber,.259)
      b.at(k*w,0,0,-k*pi/2,()=>{
        for(const x of [-3.921,0,3.921])for(const v of [2.31,h-2.024])
          b.panel(x,v,.017,1.404,1.655,glass,x?.41:0)
      })
      b.panel(k*2.248,h+1.329,d+.018,1.014,1.271,glass,.164)
      for(const a of [2.91,6.11]){
        const u=k*a
        for(const r of [2.067,h-1.984]){
          if(!light)for(const dir of [-1,1])b.panel(u+dir*1.07,r,d+.076,.654,2.061,shade)
          b.panel(u,r,d+.052,1.489,2.18,brick)
          b.panel(u,r,d+.078,1.28,1.924,glass,r>3?.655:.195)
          if(!light){
            b.panel(u,r,d+.097,.084,1.92,plaster)
            b.panel(u,r+.29,d+.097,1.28,.094,plaster)
            b.box(u,r-1.027,d+.127,1.762,.177,.312,plaster)
          }
        }
      }
    }
    arch(b,0,0,d+.039,2.926,3.85,brick)
    arch(b,0,.016,d+.062,2.313,3.506,timber)
    b.at(0,0,-d,pi,()=>{
      for(let i=-1;i<=1;i++)for(const v of [2.224,h-2.17]){
        b.panel(i*4.62,v,.043,1.865,2.147,shade)
        b.panel(i*4.62,v,.064,1.317,1.854,glass,i?.36:0)
      }
      b.box(0,h*.51,.073,2*w+.119,.169,.241,brick)
      for(const k of [-1,1])b.panel(k*2.254,h+1.372,.071,1.086,1.162,glass)
    })
    const l=h-3.035
    b.box(0,l-.02,d+.842,w*1.928,.249,1.848,timber)
    b.box(0,l+1.044,d+1.664,w*1.96,.145,.167,timber)
    b.box(0,l+.341,d+1.671,w*1.951,.267,.168,0x915d43)
    if(light){
      b.box(0,l+.59,d+1.684,w*1.894,.874,.184,timber)
      return
    }
    for(let k=-12;k<=12;k++){
      const u=k*w*.078
      b.box(u,l+.602,d+1.69,.343,1.006,.165,timber)
      if(k%4===0)b.beam([u,l-.163,d+1.406],[u,l-1.113,d+.04],.163,timber)
    }
    for(let j=-2;j<=2;j++){
      const u=j*3.171
      b.box(u,l+.98,d+1.917,2.023,.353,.431,0x9a5331)
      for(let n=-2;n<=2;n++){
        const x=u+n*.393
        b.orb(x,l+1.192,d+1.991,.363,.257,.322,0x47703a,5,3)
        b.orb(x+.074,l+1.276,d+2.19,.208,.178,.211,(n+j)%3?0xc32d3b:0xf8d977,5,3)
      }
    }
    // Lüftlmalerei panels with decorative swags and three different
    // central motifs, including a violin for the instrument makers.
    for(const k of [-1,1]){
      const a=k*(w-.434)
      b.panel(a,h*.5,d+.061,.616,h,0xc6875d)
      for(let i=1;i<h;i+=.764)b.panel(a,i,d+.072,.672,.087,plaster)
      b.panel(k*(w*.5),l-1.33,d+.037,w*.668,.241,0xc88752)
      for(let i=0;i<6;i++)b.panel(k*(w*.5)+(i-2.5)*.784,l-1.593,d+.055,.507,.19,brick)
    }
    const t=id===1?4.989:4.228
    roundel(b,0,t,d+.092,1.251,id===1?1.646:1.157,brick)
    roundel(b,0,t,d+.117,1.073,id===1?1.47:1.004,0xecc085)
    if(id===1){
      for(const k of [-1,1])roundel(b,0,t-.367+k*.346,d+.14,.466,.443,0x82391f)
      b.panel(0,t+.259,d+.158,.174,1.706,timber)
      b.panel(0,t+1.129,d+.166,.433,.168,timber)
    }else saint(b,0,t-.826,d+.137,1.788,id?shade:0x526bb5)
  })
}

function onion(b:Batch,y:number){
  const rings=[[0,3.728],[.691,3.114],[1.67,3.922],[2.791,4.143],[3.978,3.514],[4.833,2.224],[6.379,.981],[8.617,.255]]
  for(let i=1;i<rings.length;i++){
    const [l,r]=rings[i-1],[h,t]=rings[i]
    b.cylinder(0,y+(h+l)/2,0,r,h-l,0x394a52,t,16)
  }
  b.orb(0,y+8.78,0,.442,.522,.442,gold,7,4)
  b.box(0,y+9.927,0,.136,1.89,.136,gold)
  b.box(0,y+10.125,0,1.212,.121,.134,gold)
}
function paintedTower(b:Batch,light:boolean){
  const w=4.586
  b.box(0,8.713,0,2*w,17.51,2*w,plaster,.053)
  for(const t of [.392,4.946,15.719,17.384])b.box(0,t,0,9.821,.438,9.821,t<1?stone:0xf7ede0)
  for(let j=0;j<4;j++)b.at(0,0,0,j*pi/2,()=>{
    for(const k of [-1,1]){
      b.panel(k*3.872,8.586,w+.045,.731,16.836,brick)
      b.panel(k*3.872,8.586,w+.062,.362,16.792,0xd7956c)
    }
    arch(b,0,.064,w+.023,3.226,4.69,brick)
    arch(b,0,.138,w+.042,2.53,4.131,timber)
    arch(b,0,5.521,w+.028,6.43,9.623,brick)
    arch(b,0,5.716,w+.047,5.82,8.905,0xf9d294)
    if(light)return
    for(const k of [-1,1]){
      b.panel(k*2.57,8.967,w+.065,.499,6.733,plaster)
      b.panel(k*2.57,12.38,w+.082,.813,.28,0xa96942)
      b.panel(k*1.651,.936,w+.073,.339,1.246,0xb2a194)
      b.beam([0,15.483,w+.083],[k*3.328,13.48,w+.083],.157,brick)
      saint(b,k*1.064,6.34,w+.069,5.392,k<0?0x58769c:0x5f8b6d)
    }
    roundel(b,0,12.653,w+.077,.654,.731,gold)
    b.panel(0,6.041,w+.096,4.72,.283,brick)
  })
  for(const [y,r,h,c] of [[21.083,4.811,7.203,plaster],[24.507,5.01,.413,brick],[24.867,5.234,.353,plaster],[27.437,4.383,4.956,0xf5d299],[29.821,4.588,.316,brick],[30.176,4.927,.459,plaster]]){
    b.at(0,0,0,pi/8,()=>b.cylinder(0,y,0,r,h,c,r,8))
  }
  for(let j=0;j<8;j++)b.at(0,0,0,j*pi/4,()=>{
    arch(b,0,18.351,4.471,2.158,5.121,brick)
    arch(b,0,18.648,4.492,1.648,4.354,0x392f36)
    if(!light)for(let i=0;i<7;i++)b.panel(0,19.025+i*.411,4.518,1.621,.159,0x846048)
    if(j%2)return
    roundel(b,0,27.373,4.072,1.789,1.789,brick)
    roundel(b,0,27.373,4.099,1.565,1.565,0x303b45)
    if(!light)for(let i=0;i<12;i++){
      b.panel(1.303*Math.sin(i*pi/6),27.373+1.303*Math.cos(i*pi/6),4.117,.122,.212,gold)
    }
    b.beam([0,27.373,4.17],[-.792,27.796,4.17],.144,gold)
    b.beam([0,27.373,4.17],[.851,28.236,4.17],.118,gold)
  })
  onion(b,30.334)
}
function mittenwald(st:Station,b:Batch,p:Props,light:boolean){
  const y=st.ground
  b.box(-46.821,y-.229,-63.226,78.334,.741,24.078,0xc7bca8)
  b.box(-45.6,y-.058,-89.724,66.23,1.109,28.976,0xbbaf9a)
  for(const [i,x] of [-75.74,-56.21,-18.48].entries())alpineHouse(b,x,y+.126,-62.571,i,light)
  for(let i=0;i<3;i++)b.box(-37.291,y+.196+i*.123,-74.331-i*.447,17.144,.183,.66,0xe4d4b8)
  b.at(-53.531,y+.493,-93.761,0,()=>{
    b.box(0,6.251,0,35.876,12.77,16.259,plaster,.043)
    b.box(0,.557,0,36.133,1.268,16.513,stone)
    b.box(0,12.439,0,36.327,.534,16.721,0xf9f2d6)
    pitched(b,0,12.646,0,37.27,17.661,7.545,0x6b524a)
    b.cylinder(17.928,5.371,0,6.896,10.827,plaster,6.86,10)
    b.cylinder(17.928,13.319,0,7.583,5.259,0x65504b,.1,10)
    for(const k of [-1,1])b.at(0,0,0,k===1?0:pi,()=>{
      for(let j=-2;j<=2;j++){
        const x=6.426*j
        arch(b,x,2.799,8.155,2.935,7.061,0xc7916b)
        arch(b,x,3.135,8.184,2.436,6.365,glass,.512)
        if(!light){
          b.panel(x,5.925,8.202,.124,5.438,0xc7b797)
          for(let i=0;i<3;i++)b.panel(x,4.333+i*1.391,8.208,2.447,.091,0xc7b797)
          b.box(x,2.784,8.129,3.411,.214,.453,lime)
        }
        b.box(x-3.194,6.794,8.17,.742,11.131,.396,0xeece9f)
      }
    })
    b.at(16.297,0,11.727,0,()=>paintedTower(b,light))
  })
  // Irregular orchards break up the boundary with the mountain meadows.
  for(let i=0;i<14;i++){
    const x=-81+i*4.919,z=-110-5.57*Math.sin(i*.61)-(i%3)*3.237
    const q=st.local(x,z),h=terrain(q.x,q.z)
    if(light)b.orb(x,h+3.261,z,2.307,3.08,2.469,0x58733d,5,3)
    else p.tree(x,h-.215,z,7.816+1.45*Math.sin(6.842*i),i%4?'pine':'park')
  }
  for(const x of [-78.306,-17.329]){
    b.box(x,y+.557,-96.157,7.646,.486,11.442,0x879950)
    b.box(x,y+.68,-96.157,1.184,.235,11.511,0xd6c8ad)
    if(light)continue
    for(const k of [-1,1])for(const v of [-99.218,-94.234])
      p.tree(x+k*2.392,y+.738,v,4.762,'park')
  }
  if(light)return
  // A small stone fountain, shaded square and paved approach.
  const x=-39.618,z=-62.582
  b.cylinder(x,y+.417,z,2.336,.591,stone,2.419,10)
  b.cylinder(x,y+.726,z,2.143,.126,0x589293,2.143,10)
  b.cylinder(x,y+1.478,z,.475,1.922,stone,.286,8)
  b.orb(x,y+2.536,z,.414,.465,.414,0xb99961,7,4)
  for(const [u,v] of [[-29.68,-68.32],[-44.484,-69.883],[-68.659,-77.821],[-19.68,-89.311]]){
    p.tree(u,y+.126,v,6.992,'park')
    p.lamp(u+1.85,y+.147,v+2.41)
  }
  for(const [u,v] of [[-36,-60],[-34.6,-60.1],[-38,-69],[-42,-58],[-32,-57.4],[-41,-66.1]])
    p.person(u,y+.163,v,u*.469)
}

export function scenicVillage(st:Station,b:Batch,p:Props,light=false){
  if(st.code==='DSCOC')reichsburg(st,b,p,light)
  if(st.code==='DMMW')mittenwald(st,b,p,light)
}
