import type {Station} from '../core/network.ts'
import {islands} from '../core/fixtures.ts'
import {labelTexture,placard,type Batch,type Pt} from './kit.ts'
import {person,type Props} from './props.ts'

const pi=Math.PI,stone=0xe4d4af,iron=0x344952,frame=0x648283,light=0xfff1cb,glass=0x416579
type Plate=(p:Props,x:number,y:number,z:number,w:number,a?:number)=>void
type Detail={p:Props,gl:Batch,clock:Plate,badge:Plate,lettering:(p:Props,s:string,x:number,y:number,z:number,w:number,h:number,a:number)=>void}
export const badenStation=(st:Station)=>st.code==='D02628'||st.code==='DRK'

// A tram transfer map, kept separate from the live railway displays.
function campus(b:Batch,p:Props,kit:boolean,x:number,y:number,z:number){
  const col=kit?0x007763:0xa3273e
  const map=labelTexture(608,240,g=>{
    g.fillStyle='#fffcee';g.fillRect(0,0,608,240)
    g.fillStyle=kit?'#007763':'#a3273e';g.fillRect(0,0,608,76)
    g.font='700 49px Arial';g.fillStyle='#fffdf2'
    g.fillText(kit?'KIT  ·  Campus Süd':'Universität Heidelberg',19,55,569)
    g.font='600 36px Arial';g.fillStyle='#132f4c'
    g.fillText(kit?'Durlacher Tor / KIT':'Im Neuenheimer Feld',21,128,566)
    g.fillRect(157,180,417,7)
    for(let i=0;i<5;i++){
      g.beginPath();g.arc(173+i*98,184,11,0,pi*2)
      g.fillStyle=i===4?'#c22a3a':'#173c65';g.fill()
      g.beginPath();g.arc(173+i*98,184,6,0,pi*2);g.fillStyle='#fff';g.fill()
    }
    for(const [i,id] of (kit?['2','S4']:['21','24']).entries()){
      g.fillStyle=i?'#18734d':'#b63825';g.fillRect(18+i*65,157,57,53)
      g.fillStyle='#fff';g.textAlign='center';g.fillText(id,46+i*65,196,52)
    }
  })
  for(const k of [-1,1])b.box(x+k*1.304,y+1.518,z,.087,3.036,.104,iron)
  b.box(x,y+2.365,z,3.475,1.457,.179,iron)
  b.box(x,y+3.13,z,3.595,.105,.313,col)
  b.box(x,y+3.063,z-.102,3.276,.059,.139,light,-.584)
  placard(p.root,map,x,y+2.37,z-.097,3.339,1.317,pi)
  for(const [id,u,v,a] of [[1,-1.13,-1.182,1.063],[4,.137,-1.628,1.663],[8,.987,-1.099,2.326]]){
    p.place('local'+id,()=>person(id),x+u,y+.009,z+v,a,.961)
  }
}

// Solid plinth and platform-side light bands common to the two approaches.
// The frontage sits inside the existing kerb, clear of the x=47 bicycle rack.
export function badenHall(st:Station,b:Batch,d?:Detail){
  const hd=st.code==='D02628',y=st.ground+.146
  b.box(-2,y-.207,-28.18,99.23,.414,19.686,0xc2bbab,0,false)
  if(hd)heidelberg(st,b,y,d)
  else karlsruhe(st,b,y,d)
  if(!d)return
  const x=hd?15.98:-18.57
  campus(b,d.p,!hd,x,y,-34.07)
  for(const k of [-1,1]){
    const u=hd?-7.47+k*7.451:k*6.704
    d.p.place('local'+(k+6),()=>person(k+6),u,y+.012,hd?-36.825:-37.11,1+k*.52,.943)
  }
}

function offices(b:Batch,x:number,y:number,z:number,w:number,depth:number,h:number,n:number,detail:boolean){
  const col=0xccc0a7
  b.box(x,y+h/2-.035,z,w,h+.07,depth,col,0,false)
  b.box(x,y+h+.033,z,w+.513,.375,depth+.545,stone)
  b.box(x,y+h+.257,z,w-.021,.124,depth-.018,0x728181)
  const bays=Math.round(depth/2.74),floors=Math.round((h-3.738)/3.033)
  if(detail){
    b.box(x,y+h+.573,z,w*.478,.517,2.411,0xacada1)
    for(let j=-2;j<=2;j++)b.slab(x+j*w*.091,y+h+.834,z,w*.084,2.128,0x60828c)
    const edge=Math.sign(x)
    b.at(x+edge*w/2,y,z,-edge*pi/2,()=>{
      for(let j=0;j<=floors;j++)for(let i=0;i<bays;i++){
        const u=depth*((i+.5)/bays-.5),v=j?5.067+(j-1)*(h-3.738)/floors:1.864
        b.panel(u,v,.044,1.651,j?1.652:2.628,glass,(i+j)%3?.066:.413)
        b.box(u,v,.066,.089,j?1.652:2.628,.056,frame)
        b.box(u,v-(j?.89:1.378),.078,1.804,.109,.187,stone)
      }
    })
  }
  for(const k of [-1,1]){
    const face=z+k*(depth/2+.024)
    b.panel(x,y+1.824,face,w-.327,3.148,glass,.281)
    for(let i=1;i<n;i++)b.box(x+(i/n-.5)*w,y+1.871,face,.131,3.571,.169,stone)
    for(let j=0;j<floors;j++){
      const v=y+5.067+j*(h-3.738)/floors
      if(!detail){b.panel(x,v,face,w-.67,1.616,glass,.14);continue}
      for(let i=0;i<n;i++){
        const u=x+((i+.5)/n-.5)*w,len=w/n-.437
        b.panel(u,v,face,len,1.65,glass,(i+j*5)%7===0?.469:.099)
        b.box(u,v-.853,face,len+.12,.124,.231,stone)
        b.box(u,v,face,.09,1.66,.113,0x859697)
      }
    }
  }
}

// Conradi's glazed hall and the round stair core join wings on different
// axes. The angle is compressed to fit the model's 19 m forecourt.
function heidelberg(st:Station,b:Batch,y:number,d?:Detail){
  const x=-7.94,z=-28.025,a=pi+.236
  offices(b,-32.52,y,-26.553,21.682,13.925,14.246,9,!!d)
  offices(b,21.537,y,-25.439,27.482,10.667,10.331,12,!!d)
  b.box(-10.13,y+3.6,-21.896,35.15,7.21,5.234,0xc2b896,0,false)
  b.box(-10.13,y+5.209,-19.218,34.769,2.363,.157,glass,.333)
  b.box(-10.13,y+7.256,-21.811,35.198,.193,5.436,0x768988)
  for(let i=0;i<10;i++)b.box(-26.81+i*3.536,y+3.633,-19.14,.255,7.32,.196,stone)
  b.at(x,y,z,a,()=>{
    b.box(0,1.783,0,30.56,3.631,7.465,iron)
    b.box(0,9.075,-3.339,30.56,11.012,.586,0x9ca99e)
    b.box(0,9.232,-2.983,29.989,9.516,.152,0x577789,.258)
    for(const k of [-1,1]){
      b.box(k*15.087,8.948,0,.532,11.104,7.391,stone)
      b.box(0,14.107,k*3.981,31.821,.213,1.474,stone)
    }
    b.box(0,14.414,0,32.611,.521,10.136,0xe8e2ce)
    b.box(0,14.693,0,32.178,.094,9.746,0x758185)
    b.box(0,3.623,4.398,31.804,.278,2.819,stone)
    b.box(0,3.481,5.457,31.532,.157,.218,frame)
    if(!d)b.panel(0,8.81,3.318,30.36,10.03,glass,.198)
    for(let j=0;j<6;j++){
      const u=j*5.952-14.88
      b.box(u,8.964,3.594,.369,10.667,1.509,0xeae0c5)
      b.box(u,1.817,3.924,.457,3.595,.622,0xa99479)
      if(j===5||!d)continue
      const m=u+2.976
      b.box(m,1.847,3.783,5.436,3.214,.138,glass,.391)
      b.box(m,3.376,4.965,5.21,.107,.171,light,-.811)
      for(let i=1;i<4;i++){
        b.box(u+i*1.488,8.945,3.62,.071,10.38,.16,iron)
        b.box(u+i*1.488,1.823,3.908,.092,3.381,.129,iron)
      }
      b.panel(m,1.167,3.979,5.628,.081,stone)
    }
    if(d){
      b.panel(0,9.957,-3.661,30.081,7.89,glass,.196)
      for(let j=-10;j<=10;j++){
        const pier=j%4===2||j%4===-2
        b.box(j*1.488,9.964,-3.729,pier?.319:.086,8.252,pier?.32:.153,pier?stone:frame)
        if(Math.abs(j)<10)b.slab(j*1.481,14.744,0,1.311,1.735,0x54737a)
      }
      for(const v of [7.134,9.762,11.972])b.box(0,v,-3.753,30.154,.119,.162,frame)
      for(const v of [4.28,6.65,7.26,9.625,10.227,12.59,13.195])b.box(0,v,3.601,30.152,.091,.174,iron)
      for(const v of [6.971,9.951,12.922])b.box(0,v,.22,29.93,.145,5.861,0x83a4ac)
      d.gl.at(x,y,z,a,()=>d.gl.panel(0,8.932,3.584,30.274,10.288,0x9bced3))
      b.ring(0,9.434,4.444,2.057,.232,iron,32)
      d.clock(d.p,...b.transform(0,9.434,4.456),3.877,a)
      d.badge(d.p,...b.transform(-11.865,5.141,3.801),2.81,a)
      d.lettering(d.p,'Heidelberg Hbf',...b.transform(0,2.899,4.012),6.491,.698,a)
    }
  })
  const tx=8.386,tz=-29.399
  b.cylinder(tx,y+8.91,tz,3.685,17.859,0xe0ceaa,3.685,24)
  b.cylinder(tx,y+17.89,tz,3.903,.271,0xe7ddc6,3.903,24)
  b.cylinder(tx,y+18.057,tz,3.715,.073,frame,3.715,24)
  if(d)for(let j=0;j<12;j++){
    const q=2*pi*j/24+pi/24
    b.at(tx,y,tz,q+pi/2,()=>{
      b.panel(0,9.04,3.686,.438,15.879,0x607f80,.131)
      for(let k=0;k<6;k++)b.panel(0,1.318+k*2.72,3.711,.455,.191,stone)
    })
  }
  heidelbergBridge(st,b,y,d)
}

function heidelbergBridge(st:Station,b:Batch,y:number,d?:Detail){
  const x=-38.896,h=st.y+7.927,base=st.y+1.046
  b.box(x,h,-.543,6.249,.648,38.804,0xb2b7ae)
  b.box(x,h+4.327,-.646,7.319,.34,39.129,stone)
  b.box(x,h+4.551,-.563,6.929,.142,38.857,0x698080)
  for(const k of [-1,1]){
    const at=x+k*2.989
    b.box(at,h+.818,-.534,.24,1.072,38.776,frame)
    if(d){
      d.gl.box(at,h+2.647,-.522,.089,2.936,38.688,0x94c7cd)
      for(let j=0;j<=32;j++)b.box(at,h+2.684,-19.702+j*1.198,.177,3.18,.085,iron)
      b.box(at,h+3.753,-.531,.137,.087,38.786,iron)
    }else b.box(at,h+2.646,-.54,.201,2.903,38.67,glass,.211)
  }
  b.box(x,h+2.316,18.784,6.128,3.924,.271,glass,.281)
  if(d){
    for(let i=0;i<8;i++)b.box(x,h+4.072,-16.81+i*4.641,4.887,.124,.186,light,-.597)
    d.lettering(d.p,'Bahnstadt',x,h+2.318,18.951,4.274,.78,0)
    for(let j=1;j<6;j++)d.p.animate('person'+j,()=>person(j),-19.442,18.651,-x+.871*(j%2?1:-1),h+.339,pi/2,j%2?1.183:-1.246,8.429*j,.047,true)
  }
  // The long concrete canopies curve up from a central gutter.
  for(const z of islands(st)){
    const outer=Math.abs(z)>10,width=outer?1.738:.848
    b.box(x,(h+base)/2,z,2.812,h-base,width,0x829493)
    b.box(x+1.42,(h+base)/2,z,.089,h-base-.283,width-.093,glass,.182)
    if(d){
      b.box(x+1.496,base+1.264,z,.104,2.51,width-.182,0xa6babe)
      b.box(x+1.561,base+1.264,z,.041,2.51,.035,iron)
      b.box(x+1.554,base+2.692,z,.097,.234,width-.21,0x142d4e)
    }
    const top=base+5.177
    for(const [a,c] of [[-45.188,-41.877],[-35.941,42.547]]){
      const mid=(a+c)/2,len=c-a
      b.box(mid,top-.104,z,len,.324,.459,frame)
      for(const k of [-1,1]){
        if(d){
          const roof=(u:number,l:number):Pt=>[u,top+.405*l*l,z+k*2.091*l]
          for(let i=0;i<4;i++)b.face(roof(a,i/4),roof(c,i/4),roof(c,(i+1)/4),roof(a,(i+1)/4),0xbacacb)
          b.box(mid,top+.031,z+k*1.214,len,.21,.133,frame)
          b.box(mid,top-.112,z+k*1.214,len,.08,.087,light,-.566)
        }else b.beam([mid,top,z],[mid,top+.39,z+k*2.084],.113,0xbacacb,len)
        b.box(mid,top+.364,z+k*2.102,len,.213,.119,0x47848a)
      }
    }
    for(const u of [-44.5,-33.526,-25.18,-17.621,-9.986,-4.153,4.153,9.986,17.621,25.18,33.566,41.304]){
      if(!d&&Math.abs(u)<33&&Math.abs(u)>5)continue
      b.box(u,base+2.545,z,.228,5.103,.252,0xb5b2a1)
      if(d)for(const k of [-1,1])b.beam([u,top-.725,z],[u,top+.231,z+k*1.912],.153,stone,.226)
    }
  }
  b.box(x,y+7.174,-19.836,6.179,14.356,1.021,0xaba58f)
}

// Karlsruhe has five riveted steel sheds. The reduced four physical
// tracks run below transverse ties, so no post lands between the rails.
function karlsruheRoof(st:Station,b:Batch,d?:Detail){
  const mid=st.forecourt*.5,low=st.y+8.479,r=3.818+mid/5,end=44.308,green=0x466663
  const ties=d?[-44.308,-33.661,-25.318,-17.632,-10.019,0,10.019,17.632,25.318,33.661,44.308]:[-end,0,end]
  for(const x of ties){
    b.box(x,low-.182,mid,.253,.333,r*10,green)
    if(d)b.box(x,low-.871,mid,.176,.129,r*10,green)
    for(const q of st.groups)for(const at of islands(q)){
      const z=at+q.annex
      const h=low-(st.y+1.046)
      if(x===0)continue
      b.box(x,low-h*.5,z,.196,h,.227,green)
      if(!d)continue
      b.box(x,low-h+.327,z,.392,.657,.393,0x94887b)
      b.box(x,low-h+.727,z,.442,.148,.424,0x757984)
      for(const k of [-1,1]){
        b.beam([x,low-2.475,z],[x,low-.824,z+k*1.613],.162,green)
        b.box(x,low-h/2,z+k*.134,.298,h,.042,green)
      }
    }
    if(d)for(let i=0;i<20;i++){
      const z=mid+(i-10)*r*.5
      b.beam([x,low-(i%2?.86:.263),z],[x,low-(i%2?.263:.86),z+r*.5],.081,green)
    }
  }
  const n=d?10:6
  for(let s=-2;s<=2;s++){
    const z=mid+s*r*2
    const pt=(x:number,j:number):Pt=>[x,low+(1-(2*j/n-1)**2)*((s?2.213:2.502)+mid*.056),z+r*(2*j/n-1)]
    for(let j=0;j<n;j++){
      const roof=j===0||j===n-1||!d?b:d.gl
      roof.face(pt(-end,j),pt(end,j),pt(end,j+1),pt(-end,j+1),j===0||j===n-1?0x677c7b:d?0xb2d4dc:0x7e9eaa)
      if(d||j===0||j===3)b.beam(pt(-end,j),pt(end,j),j===0?.186:.078,green)
      for(const x of ties){
        const a=pt(x,j),c=pt(x,j+1),outer=Math.abs(x)===end
        b.beam(a,c,outer?.184:.122,green)
        if(!outer||!d)continue
        d.gl.face(a,c,[x,low,c[2]],[x,low,a[2]],0xa4bdc8)
        if(j)b.beam(a,[x,low,a[2]],.098,green)
      }
    }
    if(d){
      for(const k of [-1,1])b.box(0,low+.024,z+k*(r-.253),end*2,.169,.124,green)
      for(let j=-4;j<=4;j++)b.box(j*9.317,low-.197,z,.221,.104,2.92,light,-.702)
    }
  }
  for(const k of [-1,1]){
    const z=mid+k*r*5
    b.box(0,low-.23,z,2*end,.617,.432,green)
    b.box(0,(st.y+st.ground)*.5,z,2*end,st.y-st.ground,.256,0x928370)
    if(!d)continue
    for(let j=-5;j<=5;j++){
      b.box(j*end/5,st.y+4.088,z,.188,8.416,.209,green)
      if(j===5)continue
      const x=(j+.5)*end/5
      d.gl.panel(x,low-1.986,z,end/5,3.085,0x89b1ba)
      b.box(x,low-3.576,z,end/5,.137,.127,green)
      for(let m=-1;m<=1;m++)b.box(x+2.193*m,low-1.976,z,.077,3.251,.095,green)
    }
  }
}

function karlsruhe(st:Station,b:Batch,y:number,d?:Detail){
  karlsruheRoof(st,b,d)
  const ochre=0xc1a47c,sand=0xd6bb8c,zinc=0x4b5456,copper=0x64857b
  // The Prince's pavilion and the lower Maxau wing step back on either side.
  for(const k of [-1,1]){
    const x=k<0?-25.47:23.971,z=k<0?-25.753:-25.222
    const w=k<0?29.206:25.323,r=k<0?6.472:5.638,h=k<0?9.825:9.015
    const l=x-w/2-.481,a=x+w/2+.481,top=y+h,peak=top+3.974
    b.box(x,y+h/2-.01,z,w,h+.02,2*r,ochre,0,false)
    b.box(x,top-.093,z,w+.746,.376,2*r+.602,stone)
    b.box(x,y+.369,z,w+.13,.761,2*r+.114,0x997858)
    for(const s of [-1,1]){
      const v=z+s*(r+.49)
      b.face([l,top,v],[a,top,v],[a-4.011,peak,z],[l+4.011,peak,z],zinc)
      b.box(x,y+4.134,z+s*r,w+.201,.311,.366,stone)
      if(!d){
        b.panel(x,y+2.364,z+s*(r+.069),w-1.22,2.877,glass,.291)
        b.panel(x,y+6.455,z+s*(r+.034),w-1.22,2.121,glass,.147)
        continue
      }
      const n=k<0?8:7
      for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5),face=z+s*r
        b.box(u,y+2.247,face,2.512,3.165,.125,0x354852,.277)
        b.box(u,y+2.244,face+s*.101,.092,3.179,.143,copper)
        b.box(u,y+3.013,face+s*.103,2.498,.121,.15,copper)
        for(const side of [-1,1]){
          b.panel(u+side*.602,y+6.482,face+s*.035,.952,2.689,0x384d56,i%3===1?.481:.145)
          b.box(u+side*.602,y+6.98,face+s*.076,.996,.097,.114,sand)
        }
        b.box(u,y+5.12,face,2.582,.179,.367,stone)
        if(i)b.box(u-w/n*.5,y+4.661,face,.288,h-.745,.317,sand)
        if(i%2===0)b.box(u,top+1.653,face-s*2.302,1.263,2.341,.813,ochre)
      }
    }
    for(const side of [-1,1]){
      const edge=side<0?l:a
      b.face([edge,top,z-r-.49],[edge,top,z+r+.49],[edge-side*4.011,peak,z],null,zinc)
    }
    b.box(x,peak,z,w-6.885,.236,.285,copper)
  }

  // A broken pediment with vertical window ribbons over the flat porch.
  b.at(0,y,-26.197,pi,()=>{
    b.at(0,0,0,pi/2,()=>{
      b.extrudeX(-6.85,7.684,[[0,-11.522],[10.31,-11.522],[17.651,-7.981],[20.574,0],[17.651,7.981],[10.31,11.522],[0,11.522]],sand)
      b.extrudeX(-6.677,7.335,[[10.224,-11.981],[17.771,-8.431],[20.934,0],[17.771,8.431],[10.224,11.981]],zinc)
    })
    for(const k of [-1,1]){
      const x=10.53*k
      b.box(x,5.428,7.673,4.289,10.917,3.612,ochre)
      b.box(x,.413,7.753,4.556,.844,3.933,0x826951)
      b.box(x,10.831,7.757,4.616,.53,3.937,stone)
      b.box(x,11.228,7.737,4.276,.327,3.604,copper)
      for(const u of [-1.461,1.461])b.box(x+u,5.492,9.467,.459,10.068,.47,stone)
      b.beam([0,20.42,7.794],[k*7.866,17.563,7.794],.49,stone)
      b.beam([k*7.801,17.675,7.794],[k*11.138,10.417,7.794],.49,stone)
      if(!d)continue
      for(let t=1;t<=13;t++)b.panel(x,t*.767+.26,9.489,2.459,.038,0x9c825e)
      b.ring(x,8.082,9.529,.994,.153,stone,16)
      for(let j=0;j<8;j++){
        const q=j*pi/4
        b.beam([x,8.082,9.541],[x+.832*Math.sin(q),8.082+.832*Math.cos(q),9.543],.111,stone)
      }
      d.badge(d.p,...b.transform(x,4.473,9.509),1.974,pi)
    }
    for(let i=-4;i<=4;i++){
      const x=i*1.804,top=18.665-Math.abs(i)*.633,h=top-5.414
      b.panel(x,top-h*.5,7.741,1.235,h,0x2d434b,i%2?.267:.147)
      b.panel(x,top-h*.5,-6.891,1.253,h,glass,.213)
      if(d)for(let j=0;j<4;j++)b.box(x,5.732+j*.239*h,-6.938,1.314,.089,.135,frame)
      b.box(x,2.113,7.827,1.728,3.907,.199,0x415963,.265)
      if(!d)continue
      b.box(x,2.082,7.952,.093,3.723,.083,iron)
      b.box(x,2.989,7.93,1.772,.091,.197,copper)
      b.box(x,top-h*.5,7.806,.067,h,.093,frame)
      for(let j=0;j<5;j++)b.box(x,5.908+h*j/5,7.791,1.338,.112,.149,frame)
      if(i===4)continue
      const u=x+.902,v=Math.min(top,18.665-Math.abs(i+1)*.633)
      b.box(u,(v+4.946)/2,7.815,.332,v-4.011,.414,stone)
      b.box(u,v+.127,7.873,.479,.583,.555,stone)
      b.box(u,5.089,7.892,.529,1.153,.564,ochre)
    }
    b.box(0,4.448,8.852,16.924,.405,4.12,frame)
    b.box(0,4.147,10.798,16.853,.847,.417,iron)
    if(d){
      for(let j=-2;j<=2;j++){
        b.box(j*3.012,4.206,9.276,2.353,.112,.192,light,-.694)
        b.beam([j*3.012,5.937,7.816],[j*3.012,4.634,10.801],.068,iron)
      }
      d.lettering(d.p,'Karlsruhe Hauptbahnhof',...b.transform(0,4.129,11.02),10.466,.741,pi)
      b.ring(0,13.379,8.157,2.076,.251,0x896d45,32)
      d.clock(d.p,...b.transform(0,13.379,8.204),3.832,pi)
    }
  })
}
