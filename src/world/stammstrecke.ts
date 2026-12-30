import * as T from 'three'
import {islands,platformSection} from '../core/fixtures.ts'
import {mix,mod,terrain} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import {Batch,labelTexture,placard,modelMat,type Pt} from './kit.ts'
import {car,person,prefab,type Props} from './props.ts'
import {platformBlock} from './localStations.ts'
import {clock} from './architecture.ts'

// The surface S-Bahn uses the northern island bank. The long-distance
// lines alongside it need a free span even where they have no platform.
const pi=Math.PI,steel=0x44565e,grey=0x929da0,aluminium=0xc1c9c7,slate=0x284052
const cream=0xede6cf,light=0xfff2ce,db=0x173562,mint=0x108569,iron=0x4c6e66
const hatch=4.91,landing=8.966
const accents:Record<string,number>={DMHAB:iron,DMMDN:0x286498,DMMHG:0x0e8077,DML:0xc48b35,DMP:0x496277}
const passage=(st:Station)=>st.code==='DML'||st.code==='DMP'

// Keep the end cuts of the original island. The two side paths beside
// the opening are 1.37 m wide, clear of both waiting and walking people.
export function stammstreckePlatform(st:Station,b:Batch,y:number,z:number,len:number,w:number){
  const d=platformSection(st),end=len/2,wall=y-st.ground
  for(const k of [-1,1]){
    const x=(end+hatch)*.5*k,v=z+k*(w*.5+.94)*.5
    platformBlock(b,d,x,y-wall*.5-.023,z,end-hatch,wall,w,0x77736d)
    platformBlock(b,d,x,y-.082,z,end-hatch,.165,w,0xadaeac)
    b.box(0,y-wall*.5-.023,v,hatch*2,wall,w*.5-.94,0x77736d)
    b.box(0,y-.082,v,hatch*2,.165,w*.5-.94,0xadaeac)
  }
}

function flight(b:Batch,a:number,c:number,y:number,top:number,z:number,w:number,n:number,tone:number){
  const dx=(c-a)/n,dy=(top-y)/n,l=z-w/2,r=z+w/2
  b.beam([a,y-.16,z],[c,top-.16,z],.32,tone,w)
  // Open tread mesh on one inclined support. Avoid a box per tread.
  for(let j=0;j<n;j++){
    const x=a+j*dx,h=y+(j+1)*dy
    b.slab(x+dx*.5,h,z,Math.abs(dx)+.003,w,0xbcbcb4)
    b.face([x,h-dy,l],[x,h-dy,r],[x,h,r],[x,h,l],0x747c7e)
    if(j%4===0)b.slab(x+dx*.065,h+.008,z,Math.abs(dx)*.13,w-.04,cream)
  }
  for(const v of [l,r]){
    b.face([a,y-.024,v],[c,top-.024,v],[c,top+.32,v],[a,y+.32,v],tone)
    b.beam([a,y+.945,v],[c,top+.945,v],.072,aluminium)
    for(let j=0;j<=4;j++){
      const x=mix(a,c,j*.25)
      b.box(x,mix(y,top,j*.25)+.56,v,.056,.759,.059,steel)
    }
  }
}

function shaft(b:Batch,g:Batch,x:number,z:number,bottom:number,top:number,w:number,tone:number){
  const y=(bottom+top)/2,h=top-bottom
  g.box(x,y,z,w-.04,h,w-.04,0x67a8b3)
  b.box(x,top-.079,z,w+.13,.173,w+.13,tone)
  b.box(x,bottom+.147,z,w,.296,w,steel)
  for(const s of [-1,1]){
    for(const k of [-1,1])b.box(x+s*w/2,y,z+k*w/2,.082,h,.081,steel)
    b.box(x,y,z+s*w*.5,1.17,Math.min(h,2.17),.062,0x729199)
    b.box(x,y,z+s*(w*.5+.038),.039,Math.min(h,2.17),.024,steel)
    b.box(x,top-.335,z+s*(w*.5+.017),.499,.201,.034,db)
    b.box(x,top-.331,z+s*(w*.5+.049),.217,.078,.045,light,-.73)
  }
  for(let i=bottom+2.34;i<top-.4;i+=2.21)b.box(x,i,z,w+.055,.107,w+.055,aluminium)
}

function shelter(st:Station,b:Batch,z:number,detail:boolean){
  const y=st.y+1.046,pas=st.code==='DMP',laim=st.code==='DML',under=pas||laim
  const mid=st.code==='DMMDN',tone=accents[st.code],high=y+(pas?4.678:laim?4.228:mid?4.516:4.297)
  const left=under?0:mid?8.42:5.79,right=laim?23.21:25.31
  if(!detail){
    if(under)b.box(0,high,z,2*right,.314,4.162,tone)
    else for(const k of [-1,1])b.box(k*(right+left)/2,high,z,right-left,.314,4.162,tone)
    return
  }
  for(const s of [-1,1]){
    const x=s*(right+left)*.5,d=right-left
    for(const k of [-1,1]){
      const v=z+k*2.066,e=high+(laim?-.09:.172),j=z+k*.294
      b.face([x-d/2,high,j],[x+d/2,high,j],[x+d/2,e,v],[x-d/2,e,v],laim?0x979d99:pas?0xadb6bb:0xb9c4c2)
      b.box(x,e-.114,v,d,.236,.094,tone)
      b.box(x,e+.027,v,d,.053,.117,aluminium)
      b.box(x,high-.146,z+k*.678,d,.158,.124,steel)
      for(let i=0;i<3;i++)b.box(s*(left+(i+.5)*d/3),high-.245,z+k*.678,3.39,.064,.103,light,-.64)
    }
    b.box(x,high-.058,z,d,.164,.641,pas?0x6f838a:grey)
    b.box(s*(right-.042),high-.116,z,.093,.229,4.164,tone)
    for(const u of [9.236,16.16,23.825]){
      if(u>right)continue
      b.box(s*u,(high+y)*.5,z,.179,high-y,.212,steel)
      b.box(s*u,y+.346,z,.243,.692,.278,tone)
      b.box(s*u,high-.195,z,.146,.134,4.115,grey)
      for(const k of [-1,1])b.beam([s*u,high-.999,z],[s*u,high-.201,z+1.407*k],.098,tone)
    }
  }
}

function access(st:Station,b:Batch,g:Batch,z:number){
  const y=st.y+1.046,tone=accents[st.code]
  if(passage(st)){
    // Like the existing shallow site cutaways, stop below the ballast
    // line with a dark reveal. The actual concourse is below the terrain.
    const floor=st.y-.304
    b.slab(0,floor,z,2*hatch,1.879,0x192630)
    flight(b,-1.76,-hatch,floor,y,z,1.722,8,steel)
    b.box(.27,y-.685,z,.118,1.361,1.862,0x1a2934)
    for(const s of [-1,1]){
      const v=z+s*.921
      b.box(-1.095,y+.296,v,7.654,.59,.088,tone)
      b.box(-1.095,y+1.014,v,7.654,.066,.065,grey)
      for(let j=0;j<6;j++)b.box(-4.88+j*1.502,y+.802,v,.051,.411,.05,steel)
      b.box(-3.834,y-.109,v-s*.072,1.981,.067,.048,light,-.44)
    }
    b.box(1.536,y-.682,z,2.437,1.362,1.878,0x313c40)
    b.box(1.538,y+.031,z,2.439,.054,1.862,0x828883)
    b.box(.337,y+.51,z,.098,1.028,1.874,steel)
    shaft(b,g,3.828,z,y-.017,y+2.876,1.763,tone)
    b.slab(3.816,y-.016,z,2.197,1.88,0x9d9e98)
  }else{
    const top=st.ground+landing
    flight(b,4.801,-2.107,y,top,z,1.749,31,tone)
    shaft(b,g,-4.087,z,y,top+2.281,1.729,tone)
    for(const k of [-1,1]){
      const v=z+.883*k
      b.box(-4.087,y+1.11,v,1.235,2.191,.049,0x6e8994)
      b.box(-4.087,y+1.11,v+.03*k,.036,2.191,.045,steel)
      b.box(-4.087,y+2.319,v,.239,.091,.068,light,-.81)
      b.beam([3.398,y+.856,v],[-2.081,top-.962,v],.121,grey)
    }
  }
}


type Point=[number,number] // [local Z, road level]
type Deck={edge:number,tar:number,profile:Point[],supports:number[]}
function road(st:Station):Deck{
  const y=st.ground,ring=st.code==='DMMDN',garden=st.code==='DMMHG'
  const end=garden?186:290,h=y+(ring?13.84:12.426)
  const landing=(z:number)=>{const a=st.local(0,z);return terrain(a.x,a.z)+.246}
  const lo=landing(-155),hi=landing(end)
  const profile:Point[]=[[-155,lo],[-148.4,lo+.126],[-141.2,lo+.814],[-74,h-.861],[-63.4,h]]
  // At Hirschgarten line 5531 is already 10.2 m above the other tracks.
  // The deck crosses it on a much higher, narrow span without any piers.
  if(garden)profile.push([-56,h],[-10.1,y+19.182],[14.7,y+19.182],[76,h],[97.8,h])
  else profile.push([ring?202:197,h])
  const start=profile.at(-1)![0]
  profile.push([start+10.45,h-.921],[end-14,hi+.82],[end-6.6,hi+.126],[end,hi])
  const supports=[-138,-109,-92,-59.19,-19.73,19.73,59.19,98.65]
  supports.push(...garden?[123,149,168]:ring?[123,220,246,268]:[122.4,195,221,246,268])
  return {edge:ring?8.91:garden?6.82:5.735,tar:ring?6.385:3.196,profile,supports}
}
function surface(profile:Point[],z:number){
  let i=1
  while(i<profile.length-1&&profile[i][0]<z)i++
  const [a,y]=profile[i-1],[c,h]=profile[i]
  return mix(y,h,(z-a)/(c-a))
}

function traffic(p:Props,{profile,tar}:Deck){
  const start=profile[0][0]+1,end=profile.at(-1)![0]-1,length=end-start
  const mat=new T.Matrix4(),angles=new T.Euler(),scale=new T.Vector3()
  // Keep the wheels tangent to both changes of slope at the head of a ramp.
  const lanes=tar>6?[-4.67,-1.66,1.66,4.67]:[-1.559,1.559]
  const cars=[1,5,6,4].map((id,k)=>{
    const mesh=new T.InstancedMesh(prefab('da'+id,()=>car(id,true)),modelMat,lanes.length*2)
    mesh.name='Brückenverkehr';mesh.castShadow=mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,profile[4][1],(start+end)/2),length/2+7)
    p.root.add(mesh)
    return (t:number)=>{
      lanes.forEach((x,j)=>{
        const dir=-Math.sign(x),speed=dir*[10.3,12.4,12.9,10.14][j]
        for(let m=0;m<2;m++){
          const offset=(k*2+m)*.125+j*.241+Math.sin(j*12+k*5+m*4)*.033
          const z=start+mod(t*speed+offset*length,length)
          const a=surface(profile,z-dir*1.22),h=surface(profile,z+dir*1.22)
          const s=Math.min(1,(z-start)/5,(end-z)/5)
          mat.makeRotationFromEuler(angles.set(0,-pi/2*dir,Math.atan((h-a)/2.44),'YXZ'))
          mat.scale(scale.setScalar(s))
          mat.setPosition(x,(a+h)*.5+.018,z)
          mesh.setMatrixAt(j*2+m,mat)
        }
      })
      mesh.instanceMatrix.needsUpdate=true
    }
  })
  for(const update of cars)update(0)
  p.updates.push(sim=>{for(const update of cars)update(sim.sceneTime)})
}

function carriageway(st:Station,b:Batch,d:Deck,p?:Props){
  const {edge,tar,profile,supports}=d,y=st.ground
  const hacker=st.code==='DMHAB',garden=st.code==='DMMHG',wide=tar>6
  const tone=hacker?iron:garden?0x728b8a:0x6e8292,sidewalk=0xc3bdae
  const bottom=profile[0][0],top=profile.at(-1)![0]
  const at=(z:number)=>surface(profile,z)
  const band=(a:number,c:number,x:number,width:number,offset:number,color:number)=>{
    const m=x-width*.5,n=x+width*.5
    b.face([m,at(c)+offset,c],[n,at(c)+offset,c],[n,at(a)+offset,a],[m,at(a)+offset,a],color)
  }
  for(let i=1;i<profile.length;i++){
    const [a,h]=profile[i-1],[c,u]=profile[i],last=i===1||i===profile.length-1
    b.beam([0,h-.376,a],[0,u-.376,c],.712,hacker?steel:0x9c9b92,edge*2)
    band(a,c,0,2*tar,0,0x515b60)
    for(const k of [-1,1]){
      const x=(edge+tar)*k*.5
      if(!last){
        b.beam([x,h+.021,a],[x,u+.021,c],.19,sidewalk,edge-tar)
        b.beam([edge*k,h-.161,a],[edge*k,u-.161,c],.589,tone,.096)
      }else band(a,c,x,edge-tar,.027,sidewalk)
      if(!p||last)continue
      const e=k*(edge-.086)
      const from=k===-1&&a===-63.4?-60.29:a
      b.beam([e,at(from)+1.167,from],[e,u+1.167,c],.073,steel)
      b.beam([e,at(from)+.634,from],[e,u+.634,c],.053,grey)
      band(a,c,k*(tar-.268),.099,.019,cream)
      if(garden)band(a,c,k*(tar+.54),1.015,.128,0xa65c4c)
    }
    if(wide&&!last)b.beam([0,h+.215,a],[0,u+.215,c],.439,0xbdb8ae,.41)
  }
  if(p){
    for(let z=bottom+8;z<top-10;z+=6.157){
      for(const x of wide?[-3.177,3.177]:[0])band(z,z+2.68,x,.129,.036,cream)
    }
    for(let z=bottom+7.15;z<top-6.61;z+=3.374){
      for(const k of [-1,1]){
        if(k===-1&&z>-63.5&&z< -60)continue
        b.box((edge-.086)*k,at(z)+.631,z,.069,1.094,.067,steel)
      }
    }
    for(let z=bottom+19.17;z<top-11;z+=27.87){
      const k=Math.floor(z/27.87)%2?1:-1,x=k*(edge-.319)
      if(z> -72&&z< -48)continue
      const h=at(z)+5.717
      b.box(x,h-2.833,z,.125,5.627,.152,steel)
      b.beam([x,h-.464,z],[x-1.914*k,h,z],.092,steel)
      b.box(x-2.36*k,h,z,1.207,.138,.305,steel)
      b.box(x-2.36*k,h-.128,z,.961,.113,.284,light,-.99)
    }
    for(const k of [-1,1])for(const z of [bottom+7.177,top-7.177]){
      const curb=tar+(garden?1.327:.292)
      for(let i=0;i<3;i++)b.box((curb+i*.471)*k,at(z)+.28,z,.234,.556,.236,0xd4d0bf)
      b.box(k*curb,at(z)+.384,z,.247,.119,.248,0xbd4533)
    }
    traffic(p,d)
    for(let i=0;i<10;i++){
      const x=(edge-.778)*(i%2?1:-1)
      // Pedestrians on the level section only. The cross-passage is used
      // in place of the inclined deck at Hirschgarten.
      if(!garden)p.animate('person'+i,()=>person(i),-53,187,-x,at(0)+.121,pi/2,i%3?1.21:-1.13,26.57*i,.026,true)
    }
  }
  for(const z of supports){
    const level=at(z)-.736,h=level-y
    const street=z< -64||z>103
    const w=street?edge*.668:edge*.726
    for(const k of [-1,1]){
      // Keep the northern underpass and the two entrances clear.
      if(z===-59.19&&k<0||z===-19.73&&k<0||wide&&z===19.73&&k<0)continue
      b.box(k*w,y+h*.5-.438,z,1.158,h+.88,1.321,0xb8b3a7,0,false)
      if(!p)continue
      b.box(k*w,y+.481,z,1.517,1.04,1.757,0x8a877e)
      b.box(k*w,level-.428,z,1.957,.834,1.582,grey)
    }
    b.box(0,level-.194,z,edge*1.93,.412,1.38,hacker?steel:0x8d8c84)
  }
}

function truss(b:Batch,{profile,supports}:Deck,detail:boolean){
  // Six riveted bowstrings. The last span also crosses the diagonal
  // connection to Ostbahnhof and cannot take an intermediate support.
  const ends=supports.filter(z=>z>=-59.19&&z<=195)
  const n=detail?10:6,y=surface(profile,0)
  for(let i=1;i<ends.length;i++){
    const a=ends[i-1]+.154,c=ends[i]-.154,r=Math.min(8.317,(c-a)*.196)
    for(const s of [-1,1]){
      const x=s*3.566
      const at=(j:number):Pt=>[x,y+.489+r*4*j*(n-j)/(n*n),mix(a,c,j/n)]
      b.box(x,y+.299,(a+c)*.5,.37,.434,c-a,iron)
      for(let j=0;j<n;j++){
        const u=at(j),v=at(j+1)
        b.beam(u,v,detail?.436:.572,iron,.359)
        if(!j||!detail&&j%2!==0)continue
        b.beam([x,y+.331,u[2]],u,detail?.138:.229,iron)
        if(!detail)continue
        b.box(x,u[1]-.19,u[2],.406,.635,.371,iron)
        if(j<n/2)b.beam([x,y+.423,u[2]],v,.084,steel)
        else if(j>n/2)b.beam([x,y+.423,u[2]],at(j-1),.084,steel)
      }
    }
    if(detail)for(const j of [4,6]){
      const h=y+.489+r*4*j*(n-j)/(n*n)
      b.box(0,h,mix(a,c,j/n),7.123,.273,.288,iron)
    }
  }
}

function title(p:Props,text:string,x:number,y:number,z:number,w:number,h:number,a=0,sign='S'){
  const height=128,width=Math.round(height*w/h)
  const tex=labelTexture(width,height,c=>{
    c.fillStyle='#123159';c.fillRect(0,0,width,height)
    c.textBaseline='middle';c.textAlign='center'
    if(sign){
      c.fillStyle=sign==='H'?'#f4d541':'#058756'
      c.beginPath();c.arc(67,64,56,0,2*pi);c.fill()
      c.font='bold 110px Arial';c.fillStyle=sign==='H'?'#086d46':'#fff'
      c.fillText(sign,67,70,80)
    }
    c.fillStyle='#fff';c.font='bold 78px Arial'
    c.fillText(text,width/2+(sign?64:0),69,width-(sign?161:29))
  })
  placard(p.root,tex,x,y,z,w,h,a)
}

function rail(b:Batch,x:number,y:number,z:number,len:number,tone:number){
  b.box(x,y+.139,z,.113,.278,len,tone)
  b.box(x,y+1.089,z,.085,.073,len,tone)
  b.face([x,y+.267,z-len/2],[x,y+.267,z+len/2],[x,y+.873,z+len/2],[x,y+.873,z-len/2],grey)
  const n=Math.ceil(len/3.453)
  for(let i=0;i<=n;i++)b.box(x,y+.592,z+len*(i/n-.5),.061,1.017,.049,steel)
}

// West-side interchange. The low floor is independently supported;
// there is at least 7.48 m between it and each running rail.
function mezzanine(st:Station,b:Batch,d:Deck,g?:Batch,p?:Props){
  const y=st.ground,floor=y+landing,first=-61.638,ring=st.code==='DMMDN'
  const end=ring?21.041:-18.419,depth=end-first,z=(first+end)*.5
  const tone=accents[st.code],west=-d.edge-1.462,road=surface(d.profile,-61.81)+.119
  b.box(-4.67,floor-.196,z,5.126,.392,depth,aluminium)
  b.box(-7.174,floor-.312,z,.179,.312,depth,tone)
  for(const v of ring?[-59.19,-19.73,19.73]:[-59.19,-19.73]){
    for(const x of [-6.894,-2.616])b.box(x,(y+floor)*.5-.075,v,.844,landing+.08,.877,grey,0,false)
    b.box(-4.67,floor-.421,v,5.36,.392,1.067,steel)
  }
  b.box(west,road-.193,-61.81,2.925,.386,3.015,tone)
  const side=west-1.132
  b.box((side-7.23)/2,floor-.197,-47.48,-7.219-side,.394,3.012,steel)
  if(!g||!p){
    b.beam([-4.017,y+.166,-76.117],[-4.017,floor,first],.317,grey,2.896)
    b.beam([west,floor,-48.976],[west,road,-60.317],.321,grey,2.217)
    return
  }
  // An exterior flight joins the bridge pavement. The second flight
  // continues to the forecourt without intersecting the road above it.
  b.at(west,0,0,-pi/2,()=>flight(b,48.976,60.317,floor,road,0,2.207,21,tone))
  b.at(-4.017,0,0,pi/2,()=>flight(b,-76.117,first,y+.183,floor,0,2.868,41,tone))
  rail(b,-7.155,floor,-54.221,10.417,tone)
  rail(b,-7.155,floor,(end-45.962)/2,end+45.962,tone)
  rail(b,west-1.31,road,-61.81,2.964,tone)
  b.box(west,road+.472,-63.292,2.674,.952,.084,tone)
  b.box((side-7.189)/2,floor+.511,-45.961,-7.15-side,1.021,.092,steel)
  let cursor=first
  for(const q of ring?[st.lower!,st]:[st.lower!])for(const v of islands(q)){
    const centre=q.annex+v,len=centre-.951-cursor
    rail(b,-2.191,floor,cursor+len*.5,len,tone)
    cursor=centre+.951
  }
  rail(b,-2.191,floor,(cursor+end)*.5,end-cursor,tone)
  b.box(-4.67,floor+.525,end,5.123,1.056,.079,tone)
  for(const v of ring?[-59.19,-19.73,19.73]:[-59.19,-19.73]){
    b.box(-6.974,floor+1.043,v,.149,2.096,.171,grey)
  }
  for(let v=first+2;v<end;v+=6.671){
    if(v> -51&&v< -44)continue
    b.box(-5.952,floor+2.197,v,1.666,.113,.21,light,-.736)
    b.box(-7.102,floor+2.197,v,.637,.166,.21,steel)
    b.box(-7.134,floor+1.463,v,.108,2.911,.119,grey)
  }
  for(let i=0;i<6;i++)p.animate('person'+i,()=>person(i),first+.116,end-.625,5.81+.524*(i%2),floor,pi/2,i%2?1.136:-1.26,14.252*i,.021,true)
  const door=-75.62,caption=ring?'Donnersbergerbrücke':st.code==='DMHAB'?'Hackerbrücke':'Hirschgarten'
  for(const x of [-5.93,-2.122])b.box(x,y+1.874,door,.148,3.789,.201,steel)
  b.box(-4.026,y+3.629,door,6.27,1.036,.224,db)
  title(p,caption,-4.026,y+3.629,door-.123,6.219,.966,pi)
  b.box(-4.026,y+4.257,door+.147,6.439,.188,1.535,tone)
  // Side lift from the street to the distribution level.
  shaft(b,g,-8.989,first-.729,y+.131,floor+2.514,2.316,tone)
  b.box(-8.932,floor-.196,first+.718,3.408,.392,1.431,grey)
  if(st.code==='DMMHG'){
    // The higher part of Friedenheimer Brücke clears the other railway.
    // Keep the bus stop on the level pavement before the climb.
    const v=-59.033,x=d.edge-1.166,base=road
    for(const k of [-1,1])b.box(x+.513,base+1.254,v+k*2.709,.106,2.519,.115,steel)
    g.box(x+.525,base+1.168,v,.068,2.334,5.415,0x85b8bd)
    b.box(x,base+2.634,v,1.967,.197,5.973,0x46848c)
    b.box(x,base+.492,v,.563,.184,3.587,0xaa7049)
    for(const k of [-1,1])b.box(x,base+.213,v+k*1.267,.448,.413,.126,steel)
    b.box(x-.951,base+2.258,v,.128,.591,3.917,db)
    title(p,'62  Hirschgarten',x-1.024,base+2.258,v,3.883,.573,pi/2,'H')
    for(let j=0;j<4;j++)p.person(x-.572,base,v-2.077+j*1.317,pi)
  }else if(ring){
    // Kiosk and tiled wall flank the Arnulfstraße exit.
    b.box(3.694,y+2.042,-68.27,8.947,4.121,9.494,0xb7b7aa)
    b.box(3.694,y+4.151,-68.27,9.392,.339,10.285,steel)
    for(let j=0;j<5;j++){
      b.box(.322+j*1.672,y+1.487,-73.048,1.469,2.373,.082,0x56727a,.73)
      b.box(.322+j*1.672,y+2.963,-73.062,1.63,.303,.114,0xe2a041)
    }
    title(p,'Bäckerei   •   Café',3.694,y+3.493,-73.034,5.016,.704,pi,'')
  }
}

function footbridge(st:Station,b:Batch,p?:Props){
  const top=st.ground+8.977,y=st.ground+.168,x=35.396,a=-60.37,c=99.449
  const tone=0xac6142
  b.box(x,top-.179,(a+c)/2,2.965,.358,c-a,0xadad9f)
  b.box(x-1.453,top-.133,(a+c)/2,.211,.499,c-a,tone)
  b.box(x+.612,top-.18,c,4.192,.36,2.514,grey)
  for(const v of [-59.19,-19.73,19.73,59.19,98.65]){
    b.box(x,(top+y)*.5-.231,v,.994,top-y+.153,.942,grey)
    if(p)b.beam([x,top-1.496,v],[x+1.288,top-.34,v],.323,tone)
  }
  if(!p){
    b.beam([x,y,-76.2],[x,top,a],.327,grey,2.287)
    b.beam([x+2.687,top,c],[50.44,y,c],.367,grey,2.317)
    return
  }
  b.at(x,0,0,pi/2,()=>flight(b,-76.2,a,y,top,0,2.29,41,tone))
  flight(b,50.44,x+2.687,y,top,c,2.317,41,tone)
  rail(b,x-1.398,top,(a+c)/2,c-a,tone)
  let cursor=a
  for(const q of [st.lower!,st])for(const v of islands(q)){
    const z=q.annex+v,length=z-1.047-cursor
    rail(b,x+1.389,top,cursor+length/2,length,tone)
    cursor=z+1.047
    flight(b,43.941,x+1.482,q.y+1.046,top,z,1.799,27,tone)
  }
  rail(b,x+1.389,top,(cursor+c-1.248)/2,c-1.248-cursor,tone)
  for(let i=0;i<10;i++)p.animate('person'+i,()=>person(i),a,c,-x+.478*(i%2?1:-1),top+.005,pi/2,i%2?1.214:-1.069,27.649*i,.023,true)
  for(const s of [-1,1])b.box(x+s*1.519,y+1.631,-75.021,.107,3.262,.106,steel)
  b.box(x,y+3.197,-75.021,3.232,.731,.147,db)
  title(p,'Arnulfsteg',x,y+3.197,-75.109,3.118,.627,pi,'')
}

function overpass(st:Station,b:Batch,g?:Batch,p?:Props){
  const d=road(st)
  carriageway(st,b,d,p)
  if(st.code==='DMHAB')truss(b,d,!!p)
  if(st.code==='DMMDN')footbridge(st,b,p)
  mezzanine(st,b,d,g,p)
}


// Pasing's former Empfangsgebäude and the lower, glazed ticket hall
// form a single frontage. The north portal is shared with the cycle way.
function pasing(st:Station,b:Batch,p?:Props){
  const y=st.ground+.159,wall=0xd39d6e,ledge=0xf1d6ad,roof=0x585d60
  const center=-13.381
  for(const k of [-1,0,1]){
    const x=center+k*13.226,w=k?9.88:16.63,h=k?10.41:8.763,d=k?9.34:8.515
    b.box(x,y+h/2,23.843,w,h,d,wall,0,false)
    const z=23.843+d/2
    b.box(x,y+h,23.843,w+.49,.321,d+.5,ledge)
    for(const s of [-1,1])b.beam([x,y+h+.133,23.843+s*(d*.5+.367)],[x,y+h+2.347,23.843],.264,roof,w+.671)
    for(const s of [-1,1])b.face([x+s*w*.5,y+h,23.843-d*.5],[x+s*w*.5,y+h+2.32,23.843],[x+s*w*.5,y+h,z],null,wall)
    if(!p)continue
    for(const s of [-1,1]){
      const back=23.843+s*d/2
      b.box(x,y+4.845,back,w+.067,.236,.353,ledge)
      b.box(x,y+.337,back,w,.674,.224,0xb8987e)
      for(const j of [-1,1])b.box(x+j*(w/2-.308),y+h*.5,back,.538,h,.245,ledge)
      for(let j=k?-1:-2;j<=(k?1:2);j++){
        const u=x+j*2.997
        for(const upper of [false,true]){
          const c=y+(upper?k?7.421:6.756:2.433),l=upper?2.272:3.243
          b.panel(u,c,back+s*.158,1.694,l+.233,ledge)
          b.panel(u,c,back+s*.17,1.364,l,slate,(j+k)%3?.473:.72)
          b.panel(u,c,back+s*.18,.067,l,cream)
          b.panel(u,c+.476,back+s*.193,1.354,.067,cream)
          b.box(u,c-l*.5-.117,back,1.818,.149,.572,ledge)
          if(!upper)b.ring(u,c+l*.5-.047,back+s*.153,.739,.739,ledge,12)
        }
      }
    }
  }
  b.box(center,y+11.742,23.843,4.283,4.719,3.918,wall)
  b.box(center,y+14.036,23.843,4.598,.356,4.193,ledge)
  for(const k of [-1,1])for(const s of [-1,1]){
    const a:Pt=[center+2.368*k,y+14.199,23.843+2.172*s],top:Pt=[center,y+16.641,23.843]
    b.face(a,[center+2.368*k,y+14.199,23.843],top,null,roof)
    b.face(a,[center,y+14.199,23.843+2.172*s],top,null,roof)
  }
  b.box(17.172,y+2.641,23.731,24.689,5.28,8.167,0x456575,.358)
  b.box(17.172,y+5.374,23.731,25.106,.389,9.006,aluminium)
  b.box(17.172,y+5.861,23.731,22.448,.59,4.156,0x7fa6b7,.239)
  b.box(17.173,y+4.052,28.394,26.481,.266,2.177,steel)
  if(!p)return
  clock(b,center,y+12.14,25.832,1.396,p)
  for(let i=0;i<13;i++){
    const x=5.105+i*2.014
    b.box(x,y+2.664,27.911,.103,5.264,.288,aluminium)
    b.box(x,y+6.168,23.74,.086,.116,4.166,aluminium)
  }
  b.box(17.172,y+3.114,27.947,24.671,.133,.136,steel)
  b.box(17.174,y+4.888,28.761,11.624,1.441,.147,db)
  title(p,'München-Pasing',17.174,y+4.888,28.853,11.588,1.407)
  for(const x of [6.928,27.287])b.box(x,y+2.044,29.037,.223,4.076,.24,steel)
  for(const k of [-1,1]){
    b.box(17.17+k*2.231,y+1.55,28.092,4.15,3.087,.149,0x17394a,.365)
    b.box(17.17+k*2.231,y+1.456,28.188,4.071,.117,.044,cream)
    b.box(17.17+k*2.231,y+1.53,28.201,.089,3.071,.077,grey)
  }
}

function portal(st:Station,b:Batch,p?:Props){
  const pas=st.code==='DMP',y=st.ground+.172
  for(const s of pas?[-1]:[-1,1]){
    const z=s<0?-65.734:99.428,d=s<0?10.343:4.125,w=pas?20.422:17.537
    const x=pas?0:-4.337,face=z+s*d*.5
    b.box(x,y+1.884,z,w,3.69,d,0x465964)
    b.box(x,y+3.907,z,w+.626,.433,d+.623,pas?0x839ba1:0x646c72)
    b.box(x,y+3.234,face,w,.67,.479,pas?grey:0xce953e)
    for(const k of [-1,0,1])b.box(x+k*(w*.5-.455),y+1.673,face,.784,3.413,.537,0xc3b9a4)
    if(p){
      for(const k of [-1,1]){
        const a=x+k*w*.245
        b.box(a,y+1.447,face,6.563,2.887,.072,0x132733)
        for(const j of [-1,1])b.box(a+j*2.902,y+1.472,face+s*.12,.073,2.687,.082,light,-.711)
        b.box(a,y+2.717,face+s*.151,5.793,.103,.125,light,-.803)
      }
      title(p,pas?'August-Exter-Straße':'Laim',x-w*.248,y+3.452,face+s*.266,6.974,.898,s<0?pi:0)
      title(p,pas?'Rad- und Fußweg':s<0?'Landsberger Straße':'Wotanstraße',x+w*.248,y+3.452,face+s*.266,6.792,.864,s<0?pi:0,'')
      for(let i=0;i<5;i++)p.person(x-6.76+2.954*i,y,face+s*1.284,s*pi/2)
    }
    if(pas)continue
    // Keep the new Umweltverbundröhre fenced while the old entrance
    // remains accessible. No scheduled tram service inside the works.
    b.box(9.791,y+.716,z,9.687,1.432,d,0x918d84)
    for(const a of [5.451,14.262])b.box(a,y+2.635,z,.847,5.27,d,0xb5afa1)
    if(!p)continue
    for(let i=0;i<10;i++){
      const a=5.58+i*.94
      b.box(a,y+2.968,z,.109,3.189,.128,0x986d4d)
      b.box(a,y+.768,face+s*.298,.934,.528,.181,i%2?cream:0xc63932)
      if(i%3===0)b.box(a,y+.582,face+s*.298,.138,1.189,.17,steel)
    }
    b.box(9.79,y+4.095,z,9.188,.283,.311,0xce8537)
    b.box(9.79,y+2.181,face,7.487,1.051,.164,db)
    title(p,'2. Stammstrecke',9.79,y+2.181,face+s*.103,7.388,1.024,s<0?pi:0,'')
  }
  if(pas)pasing(st,b,p)
}

export function stammstrecke(st:Station,b:Batch,glass:Batch,p:Props){
  if(st===st.main){
    if(passage(st))portal(st,b,p)
    else overpass(st,b,glass,p)
  }
  if(!st.passOnly)for(const z of islands(st)){shelter(st,b,z,true);access(st,b,glass,z)}
}
export function stammstreckeApproach(st:Station,b:Batch){
  if(passage(st))portal(st,b)
  else overpass(st,b)
  for(const group of st.groups)if(!group.passOnly)for(const z of islands(group))shelter(group,b,z+group.annex,false)
}
