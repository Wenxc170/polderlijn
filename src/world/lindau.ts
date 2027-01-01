import {Batch,type Pt,placard,labelTexture} from './kit.ts'
import type {Props} from './props.ts'
import {launch} from './props.ts'

const white=0xf4ecda,stone=0xa79880,cap=0xd6ccb7,slate=0x3e4b55,black=0x283b43
const pi=Math.PI
const plaster=[0xdca487,0xf0e0bf,0xe3b365,0xf1d1a2,0xd9dfc0,0xe3b498,0xe8e1cb]
function lakesideHouse(b:Batch,x:number,z:number,w:number,h:number,i:number,detail:boolean,angle=0){
  const d=6.24,paint=plaster[i%plaster.length],tile=[0x994832,0xb36743,0x934635,0xa85636][i%4]
  b.at(x,0,z,angle,()=>{
    b.box(0,(h+.619)*.5,0,w,h-.619,d*2,paint)
    b.box(0,h,0,w+.426,.399,2*d+.5,white)
    b.box(0,2.876,0,w+.087,3.417,d*2+.106,0xddcdb5)
    for(const k of [-1,1]){
      const a:Pt=[k*(w*.5+.252),h,d+.271],e:Pt=[k*(w*.5+.252),h,-d-.271]
      const t:Pt=[k*(w*.5-2.72),h+3.941,0]
      b.face(a,t,e,null,tile)
      b.face([-w*.5-.25,h,k*(d+.27)],[w*.5+.25,h,k*(d+.27)],[w*.5-2.72,h+3.941,0],[2.72-w*.5,h+3.941,0],tile)
      if(!detail)continue
      b.box(k*w*.35,h+3.297,-1.277,1.016,2.456,.884,paint)
      for(const a of [-1,1]){
        b.box(k*w*.339,h+1.533,a*4.233,1.816,1.616,1.916,white)
        b.box(k*w*.339,h+1.571,a*5.21,1.193,1.169,.097,slate,.36)
        b.box(k*w*.339,h+2.37,a*4.25,2.165,.284,2.211,tile)
      }
    }
    const columns=Math.floor(w/2.3),floors=Math.floor((h-1.23)/2.885)
    for(let k=0;k<columns;k++){
      const u=w*((k+.5)/columns-.5)
      for(let j=0;j<floors;j++){
        const v=2.956+j*(h-1.517)/floors
        b.box(u,v,0,j?1.107:1.61,j?1.541:2.776,2*d+.187,0x324652,(j*5+k*3+i)%7<3?.927:.21)
        if(detail&&j){
          b.box(u,v-.811,0,1.488,.136,2*d+.311,white)
          b.box(u,v,0,.068,1.574,2*d+.23,cap)
          if(i%2===1)b.box(u,v+.146,0,1.091,.079,2*d+.262,cap)
        }
      }
    }
    for(const k of [-1,1])for(const a of [-1,1])for(const j of [0,1,2])
      b.box(k*(w*.5+.007),3.368+j*3.118,a*2.6,.146,1.729,1.029,slate,.43)
  })
}

// Stepped embankments and a second street tie the quay to the old town.
// The sight uses the same local basis as the station and the coast mask.
function oldTown(b:Batch,p:Props,full:boolean){
  const outline=[[42,-58],[86,-65],[113,-46],[116,-4],[103,33],[85,59],[57,61],[45,45]]
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    b.face([72,1.183,0],[x,1.183,z],[u,1.183,v],null,0xbfb6a1)
    b.face([x,1.183,z],[u,1.183,v],[u,-3,v],[x,-3,z],stone)
    b.beam([x,1.204,z],[u,1.204,v],.721,cap,.419)
  }
  // Low, warm stucco storefronts with a stepped gable on the market square.
  for(let i=0;i<8;i++){
    const z=-47.73+i*12.532,h=9.488+4.158*Math.abs(Math.sin(1.31*i+.344))
    if(i!==4)lakesideHouse(b,64.111,z,12.406,h,i+2,full,pi*.5)
    if(i<4)lakesideHouse(b,99.857,z+6.821,12.539,h+2.29,i+4,full,pi*.5-.036)
    if(i%3===1||i===2)p.tree(...b.transform(75.301,1.21,z),5.395+i%2,'park')
  }
  b.slab(80.536,1.21,-9.584,6.132,84.73,0x998d80)
  b.slab(82.218,1.213,1.329,49.245,5.489,0x998d80)
  b.box(64.231,9.131,2.344,12.72,15.942,12.29,0xe2bc76)
  for(let j=0;j<5;j++)b.box(64.23,17.359+j*1.261,2.344,12.643,1.392,12.306-j*2.422,0xd49950)
  for(let i=-2;i<=2;i++){
    b.box(57.766,8.653,2.344+2.273*i,.236,14.957,.326,white)
    for(const h of [4.036,9.379,13.883])b.box(57.652,h,2.344+2.273*i,.148,2.213,1.296,0x56352a,.624)
  }
  // The two church spires over the eastern market square.
  for(const k of [-1,1]){
    const x=k>0?83.938:94.716,z=k>0?44.115:16.397,h=k>0?21.83:26.223
    b.box(x-6.984,7.366,z,18.416,12.63,10.612,k>0?0xf0e2cd:0xe6bd94)
    b.extrudeX(x-16.472,x+2.199,[[13.468,-5.646+z],[19.113,z],[13.468,z+5.646]],0x9e4b32)
    b.box(x,h*.5,z,7.638,h,7.174,0xede2c9)
    for(const a of [-1,1]){
      b.box(x,h-2.037,z+a*1.229,7.911,2.883,1.096,slate)
      b.box(x+a*1.351,h-2.037,z,1.141,2.883,7.268,slate)
    }
    b.box(x,h,z,8.211,.587,7.878,white)
    if(k>0)b.orb(x,h+2.364,z,4.346,3.781,4.263,0x47796f,10,7)
    b.cylinder(x,h+(k>0?6.217:5.594),z,k>0?2.079:5.7,k>0?5.544:11.281,k>0?0x487e77:slate,.205,k>0?10:4)
    b.box(x,h+(k>0?9.45:11.285),z,.154,2.674,.153,0xb38f4a)
    b.box(x,h+(k>0?9.87:11.674),z,1.614,.154,.153,0xb48f4e)
    for(let j=0;j<3;j++)b.box(x-13.646+3.149*j,9.108,z,1.693,6.517,10.695,slate,.255)
  }
  if(full)for(let i=0;i<18;i++)p.person(...b.transform(52.331+1.44*Math.sin(i*4.141),1.294,-45+4.863*i),i*.846)
}

// The harbour is east of the platforms. These are the two breakwaters,
// with a clear opening between the light and the Bavarian lion.
function lakeside(b:Batch,p:Props,full:boolean){
  // The Mangturm. A square masonry shaft, yellow upper storey and
  // a steep pyramidal roof with a pattern of glazed coloured tiles.
  b.at(34.717,1.226,-33.892,0,()=>{
    b.box(0,8.191,0,7.175,16.63,7.38,0xd4c0a2)
    for(const k of [-1,1]){
      b.box(0,15.614,k*3.88,7.966,1.134,.412,cap)
      for(const s of [-1,1])b.box(s*3.541,7.306,k*3.596,.517,15.741,.647,stone)
    }
    b.box(0,18.37,0,7.995,5.253,8.011,0xf5bc45)
    b.box(0,20.796,0,8.61,.553,8.67,slate)
    for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
      b.box(0,8.717,3.747,.557,2.361,.141,black)
      for(let j=-1;j<=1;j++){
        b.box(j*2.233,18.262,4.021,1.27,2.134,.175,black)
        b.box(j*2.233,18.271,4.141,.11,2.143,.13,cap)
        b.box(j*2.233,18.876,4.137,1.275,.124,.131,cap)
      }
      const edge=(t:number,s:number):Pt=>[(s*2-1)*(1-t)*4.592,20.955+t*11.673,(1-t)*4.596]
      const n=full?11:5
      for(let j=0;j<n;j++)for(let a=0;a<n;a++){
        const u=j/n,v=(j+1)/n,q=a/n,r=(a+1)/n
        const shade=[0x49776b,0xf5cb62,0x8b4b35,0x787551,0x2b6355][(j+Math.abs(a-(n-1)/2))%5]
        b.face(edge(u,q),edge(u,r),edge(v,r),edge(v,q),shade)
      }
    })
    b.cylinder(0,33.186,0,.114,1.773,black,.091,6)
    b.orb(0,34.121,0,.277,.293,.276,0xf6bc39)
  })
  if(!full)return
  for(let j=-4;j<=4;j++){
    const u=j*7.416-4
    b.box(u,1.419,-30.951,.294,.433,.293,black)
    b.box(u,1.669,-30.951,.517,.125,.475,black)
    b.box(u,1.316,-36.303,.038,.071,11.664,stone)
    if(j%2===0)p.lamp(...b.transform(u,1.259,-32.354))
  }
  for(let j=-4;j<=4;j++){
    const z=j*6.775
    if(j%2===0)p.tree(...b.transform(47.695,1.277,z),5.867+.43*(j%3),'park')
    b.box(40.511,1.664,z,1.32,.811,4.367,0x925438)
    for(let i=-2;i<=2;i++)b.orb(40.511,2.059,z+i*.812,.516,.461,.537,i%2?0xbc4d30:0x7d943d,6,3)
    p.person(...b.transform(38.112,1.278,z),j*1.735)
  }
  // A hotel arcade, a cafe terrace and the ticket kiosk on the mole.
  for(let j=-5;j<=5;j++){
    const x=j*5.47-6.12
    b.box(x,3.993,-41.732,5.49,.178,2.117,j%2?0xd06044:0xf1d891)
    b.cylinder(x,2.621,-40.867,.091,2.766,slate,.093,6)
    b.cylinder(x,1.76,-38.442,.153,.941,black,.125,6)
    b.cylinder(x,2.274,-38.442,.87,.128,cap,.86,10)
    if(j%2===0){
      b.cylinder(x,2.962,-38.442,.069,2.872,stone,.069,6)
      b.cylinder(x,4.453,-38.442,2.419,.772,j%4===0?white:0x3881ad,.148,10)
    }
  }
  b.box(18,2.831,34.624,7.532,3.299,4.017,white)
  b.box(18,3.552,34.624,7.654,1.207,4.129,0x446170,.318)
  b.box(18,4.416,34.624,8.694,.32,5.11,slate)
  b.box(18,4.834,37.073,7.894,.878,.164,0x194879)
  const kiosk=labelTexture(672,80,g=>{
    g.fillStyle='#fff';g.font='bold 56px Arial';g.textAlign='center'
    g.fillText('Bodensee  ·  Tickets',336,61,632)
  })
  placard(p.root,kiosk,...b.transform(18,4.834,37.164),7.74,.854)
  for(const x of [-22,2,27])p.lamp(...b.transform(x,1.277,38.156))
  for(let i=-5;i<=6;i++)p.person(...b.transform(i*5.847,1.289,32.437+1.273*Math.cos(i)),i)
}
// Back in the station frame. Both public walks reach the lakeside
// terrace, with the old loading hall between them and the post office
// on the way to the harbour.
function islandSquare(b:Batch,p:Props,full:boolean){
  const iron=0x37454b,paving=0xd4c7ad,red=0xa0543e,stucco=0xf2deb0
  b.box(-81.161,-.196,-7.264,42.933,.678,68.663,paving)
  b.box(-73.204,-.243,-42.041,35.948,.773,17.613,paving)
  b.box(-93.842,-1.514,-35.782,20.452,3.326,26.377,stone)
  b.slab(-93.792,.169,-35.826,20.369,26.344,paving)
  b.box(-93.639,-.176,28.926,18.502,.634,11.93,paving)
  b.box(-103.243,-1.617,-6.848,.99,3.972,84.171,stone)
  for(const k of [-1,1])b.box(-89.251,-1.783,k>0?34.747:-48.632,28.22,3.936,.832,stone)

  // The promenade runs along the stone parapet, including the two
  // places where the public walks meet it at right angles.
  const handrail=(x:number,z:number,length:number,angle:number)=>{
    b.at(x,.412,z,angle,()=>{
      for(let k=0;k<=length;k+=3.16)b.box(k,.531,0,.084,1.089,.083,iron)
      for(const h of [.523,1.058])b.box(length*.5,h,0,length,.065,.071,iron)
    })
  }
  handrail(-103.16,-48.29,82.91,pi/2)
  handrail(-103.16,34.62,27.38,0)
  handrail(-103.16,-48.29,27.38,0)
  for(const [x,z] of [[-84.3,18.4],[-84.3,-34.3],[-94.36,18.4],[-94.36,-34.3]]){
    b.box(x,.324,z,6.041,.41,5.913,stone)
    b.box(x,.562,z,5.847,.102,5.705,0x89a251)
    p.tree(...b.transform(x,.613,z),6.84+.714*Math.sin(x*z),'park')
    for(const k of [-1,1]){
      const v=z+k*3.32
      b.box(x,.582,v,4.457,.168,.717,0xaa734b)
      b.box(x,.845,v-.326*k,4.457,.413,.134,0xaa734b)
      for(const i of [-1,1])b.box(x+i*1.72,.379,v,.243,.362,.763,iron)
    }
  }
  if(full){
    for(const z of [-43.5,-29.65,-9.884,11.86,30.1])p.lamp(...b.transform(-100.497,.148,z))
    for(const z of [-44.4,29.55]){
      for(let j=0;j<8;j++)p.person(...b.transform(-96.47+j*2.218,.174,z+1.419*Math.sin(j*4.367)),j*.719)
      p.lamp(...b.transform(-80.324,.155,z-3.591))
    }
    for(const z of [-45.1,30.588])for(let j=-1;j<=1;j++)b.box(-102.2,.451,z+j*1.273,.531,.597,.47,iron)
  }

  // Eil.Gut.Halle. The glazed extension faces the lake. A slim link
  // leaves the roofline of the pitched goods shed in full view.
  b.at(-82.067,.144,-8.182,pi/2,()=>{
    b.box(0,3.173,0,36.101,6.346,11.888,0xb6865b)
    b.extrudeX(-18.04,18.04,[[6.31,-5.94],[9.265,0],[6.31,5.94]],stucco)
    for(const k of [-1,1]){
      const a:Pt=[-19.333,6.069,k*7.043],c:Pt=[19.333,6.069,k*7.043]
      b.face(a,c,[19.333,9.436,0],[-19.333,9.436,0],slate)
      b.beam(a,c,.237,iron)
      for(let i=-3;i<=3;i++){
        b.box(i*4.84,2.561,k*5.964,3.922,4.433,.096,0x314b54,.514)
        b.box(i*4.84,2.561,k*6.053,.083,4.447,.149,iron)
      }
      b.box(0,4.325,k*6.068,35.826,.16,.191,iron)
      for(let j=-4;j<=3;j++)b.box((j+.5)*4.84,2.731,k*6.451,.122,5.717,.125,iron)
      b.box(18.094*k,2.327,0,.113,4.081,4.211,iron)
      b.box(18.184*k,6.434,0,.113,1.212,8.313,0x263b4b)
    }
    b.box(0,2.126,10.473,32.787,4.31,9.293,0x496671,.57)
    b.box(0,4.374,10.462,33.962,.321,10.129,iron)
    for(let i=-7;i<=7;i++)b.box(2.235*i,2.156,15.142,.132,4.304,.157,iron)
    for(let i=-3;i<=3;i++)b.box(i*4.317,4.59,11.081,3.551,.173,6.112,0x8da9ad)
    if(!full)return
    const name=labelTexture(660,94,g=>{
      g.fillStyle='#fbeace';g.textAlign='center';g.font='bold 74px Arial'
      g.fillText('EIL.GUT.HALLE',330,74,623)
    })
    placard(p.root,name,...b.transform(18.257,6.434,0),8.221,1.161)
  })
  for(let j=-3;j<=3;j++){
    const z=-7.751+6.19*j
    b.box(-67,.284,z,2.481,.352,2.922,0x81875a)
    p.tree(...b.transform(-67,.415,z),5.701+.747*Math.cos(j*1.64),'park')
    if(!full)continue
    b.box(-64.938,.625,z,.671,.192,2.37,0x926038)
    for(const k of [-1,1])b.box(-64.938,.407,z+.823*k,.388,.582,.177,iron)
    const x=-72.543
    b.cylinder(x,.626,z,.857,.109,0x9e6b45,.857,8)
    b.cylinder(x,1.426,z,.055,2.562,white)
    b.cylinder(x,2.711,z,1.779,.623,j%3===0?0xd3ab69:white,.238,8)
    for(const k of [-1,1])b.box(x,.406,z+1.269*k,1.964,.481,.412,0x996949)
    p.person(...b.transform(-70.35,.153,z+.815),1.46)
    p.person(...b.transform(-99.773,.15,z),j)
  }

  // The high central gable of the former Hauptpost faces Bahnhofplatz.
  b.at(-39.881,0,52.786,pi/2,()=>{
    b.box(0,-.145,1.636,32.972,.572,27.624,paving)
    b.box(0,6.584,0,27.818,12.877,14.136,stucco)
    b.extrudeX(-14.283,14.283,[[12.948,-7.621],[19.379,0],[12.948,7.621]],red)
    b.box(0,6.879,7.697,10.367,13.464,2.318,0xf6e6bd)
    for(let j=0;j<6;j++){
      const y=14.11+1.194*j,w=10.521-j*1.618
      b.box(0,y,6.277,w,1.203,5.159,stucco)
      b.box(0,y+.639,8.804,w+.128,.186,.34,white)
      b.box(0,y,8.867,.574,.82,.127,slate,.41)
    }
    for(let j=-4;j<=4;j++){
      const c=Math.abs(j)<2?8.863:7.078
      for(let i=0;i<3;i++){
        const h=i===0&&c>8?3.722:2.127,y=i===0&&h>3?2.057:i*3.819+2.977
        b.box(j*3.017,y,c,1.793,h+.243,.18,white)
        b.box(j*3.017,y,c+.116,1.339,h,.088,slate,.361)
        b.box(j*3.017,y,c+.173,.098,h,.082,white)
      }
    }
    for(const k of [-1,1]){
      b.box(k*9.612,14.22,5.691,3.221,3.062,3.949,stucco)
      b.box(k*9.612,14.727,7.709,1.678,1.622,.119,iron)
      b.box(k*9.612,15.918,5.583,3.777,.413,4.797,slate)
    }
    for(const k of [-1,1]){
      b.box(k*14.007,7.628,0,.178,.267,14.342,white)
      b.box(k*14.024,12.946,0,.21,.388,14.651,white)
      for(let j=-2;j<=2;j++){
        for(let i=0;i<3;i++){
          const h=3.117+i*3.758,v=j*2.611
          b.box(k*13.961,h,v,.164,2.427,1.763,white)
          b.box(k*14.061,h+.086,v,.083,2.152,1.398,slate,.582)
          b.box(k*14.118,h+.327,v,.095,.144,1.465,white)
        }
      }
      b.box(k*14.31,14.931,0,.166,1.941,1.467,slate,.461)
      b.box(k*11.613,17.104,-1.212,1.34,6.457,1.237,stucco)
      b.box(k*11.613,20.275,-1.212,1.503,.337,1.489,slate)
    }
    b.box(0,12.932,-7.156,28.186,.383,.313,white)
    for(let j=-4;j<=4;j++){
      const u=j*3.011
      for(let i=0;i<3;i++){
        const h=3.053+i*3.763
        b.box(u,h,-7.142,1.997,2.472,.169,white)
        b.box(u,h,-7.249,1.454,2.16,.08,slate,.423)
        b.box(u,h+.43,-7.305,1.511,.098,.095,white)
        b.box(u,h,-7.309,.103,2.165,.088,white)
      }
      if(j%2===0){
        b.box(u,14.361,-5.921,2.189,2.419,2.837,stucco)
        b.box(u,14.611,-7.373,1.48,1.266,.129,slate,.392)
        b.box(u,15.678,-5.88,2.457,.27,3.306,slate)
      }
    }
    for(const x of [-10,10]){
      p.tree(...b.transform(x,.143,-10),6.318,'park')
      b.box(x,.268,-10,3.324,.411,3.266,0x889b5f)
    }
    b.box(0,5.121,8.929,10.151,.724,.276,0x8d4f34)
    if(full){
      const name=labelTexture(768,68,g=>{
        g.fillStyle='white';g.textAlign='center';g.font='bold 51px Arial'
        g.fillText('K U N S T M U S E U M',384,50,694)
      })
      placard(p.root,name,...b.transform(0,5.118,9.076),10,.704,pi/2)
      for(const k of [-1,1])p.lamp(...b.transform(k*6.131,.149,11.982))
    }
  })
}

export function lindau({b,p,full}:{b:Batch,p:Props,full:boolean},water?:Batch){
  const pier=(x:number,z:number,w:number,d:number)=>{
    b.box(x,-2.031,z,w,6.243,d,stone)
    b.box(x,1.098,z,w+.277,.357,d+.279,cap)
  }
  // Deep enough for a vessel. The edge of the quay hides the transition
  // from the coarse lake mask to the reflective bespoke harbour water.
  b.box(0,-.614,2,101,1.993,72,0x507e89)
  if(water)water.slab(...b.transform(0,.411,2),101,72,0x408691)
  // A path right around the head of the platforms opens onto the
  // promenade, west of the last row of lakefront houses.
  b.box(-48.75,-.091,-134,15.584,.513,50.994,0xc6ba9f)
  b.box(-50,-.063,-107.91,9.25,.482,26.047,0xc6ba9f)
  b.beam([-50,.061,-94.961],[-50,1.089,-44.593],.319,0xcabda5,8.442)
  if(full){
    for(let j=0;j<6;j++){
      const z=-91.265+j*7.918,h=.282+j*.162
      p.lamp(...b.transform(-53.631,h,z))
      p.person(...b.transform(-50+Math.sin(j*1.599),h+.057,z),j%2?-pi/2:pi/2)
      if(j<4)p.tree(...b.transform(-44.419,.038,z),6.34+Math.sin(j))
    }
    for(let j=0;j<8;j++)p.person(...b.transform(-48.639+Math.cos(j*1.286),.201,-148+j*5.519),j)
  }
  b.at(11,0,-128,0,()=>islandSquare(b,p,full))
  oldTown(b,p,full)
  pier(0,-38,117,15)
  pier(47.12,1.7,22,81)
  pier(3,35,100,9)
  pier(-43,-24,10,19)
  pier(-44,26,10,26)
  pier(-42,-19,17,16)
  pier(-42,19,15,14)
  lakeside(b,p,full)
  // Rounded, slightly tapered lighthouse with black viewing gallery.
  const x=-42,z=-19
  b.cylinder(x,2.322,z,6.053,2.31,stone,5.701,18)
  b.cylinder(x,12.485,z,4.543,18.619,white,3.255,18)
  b.cylinder(x,21.922,z,4.359,.81,black,4.427,18)
  b.cylinder(x,23.707,z,2.344,3.083,slate,2.327,16)
  b.cylinder(x,23.861,z,2.474,2.204,0xa1cfce,2.469,16,1.6)
  b.cylinder(x,26.315,z,3.099,2.569,black,.21,18)
  b.cylinder(x,28.27,z,.142,1.92,black,.06,6)
  for(let i=0;i<18;i++)b.at(x,0,z,i*pi/9,()=>{
    b.box(0,22.969,4.05,.087,1.563,.113,black)
    b.box(0,23.667,4.026,1.576,.091,.115,black)
    if(i%3===0){
      b.box(0,23.868,2.41,.122,2.79,.181,black)
      for(let j=0;j<3;j++)b.box(0,5.524+j*3.328,4.343-.22*j,.635,1.16,.39,black)
    }
    if(i%6===0){
      b.ring(0,17.409,3.687,1.874,.252,slate,24)
      b.beam([0,17.409,3.763],[.611,18.928,3.763],.153,black)
      b.beam([0,17.409,3.763],[-1.013,17.561,3.763],.18,black)
    }
  })
  // Seated sandstone lion, paws on the lake side, mane around the ears.
  b.at(-42,0,19,pi/2,()=>{
    b.box(0,2.115,0,7.468,1.846,9.63,stone)
    b.box(0,5.152,0,5.953,4.627,8.917,0xa59580)
    b.box(0,7.612,0,6.451,.647,9.469,cap)
    b.orb(0,9.764,-.42,2.412,2.126,3.525,cap,10,6)
    b.orb(0,11.423,1.233,1.884,3.072,1.84,cap,10,6)
    for(const s of [-1,1]){
      b.orb(s*1.523,9.24,-1.737,1.011,1.294,1.479,stone,9,5)
      b.cylinder(s*1.088,9.91,2.215,.631,3.913,cap,.834,8)
      b.orb(s*1.088,8.415,3.074,.679,.526,1.167,cap,8,4)
      b.orb(s*1.123,14.49,1.783,.516,.728,.477,cap,7,4)
    }
    b.orb(0,12.952,1.553,2.149,2.448,1.908,stone,11,7)
    b.orb(0,13.38,2.302,1.548,1.715,1.581,cap,9,6)
    b.orb(0,12.85,3.498,.858,.731,.844,cap,8,5)
    b.orb(0,13.198,4.124,.489,.271,.301,0x827460,6,4)
  })
  for(let i=0;i<7;i++){
    const x=-38+i*12.488,h=[10.72,12.433,14.421,13.912,12.23,10.693,13.143][i]
    b.box(x,-.286,-49.081,12.612,2.961,16.182,stone)
    lakesideHouse(b,x,-49.071,12.392,h,i,full)
  }
  for(let j=0;j<4;j++){
    const x=2+7.851*j
    b.box(x,.848,18,1.345,.429,25.76,stone)
    for(const side of [-1,1]){
      b.orb(x+side*1.931,.621,18,1.06,.576,4.584,side<0?white:0x3e6d8b,10,5)
      const a=x+side*1.931
      b.cylinder(a,4.517,18,.075,7.367,black,.047,6)
      if(full){
        b.beam([a,.958,14.21],[a,8.125,18],.035,slate)
        b.beam([a,.961,21.67],[a,8.125,18],.035,slate)
        b.face([a,8.03,18],[a+.03,7.221,18],[a+.31,7.533,19.566],null,side===1?0xd5332b:0x25689a)
        b.box(a,1.193,17.372,1.16,.374,2.043,white)
      }
    }
  }
  if(full){
    for(let j=0;j<15;j++)p.person(...b.transform(-34+4.371*j,1.288,-36.117+1.243*Math.cos(j)),j)
    const [cx,cy,cz]=b.transform(0,.463,-3)
    p.animate('lindau-ferry',()=>launch(2),cx-112,cx+28,cz,cy,0,1.228,45,.128)
  }
}
