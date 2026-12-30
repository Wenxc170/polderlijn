import type { Station } from '../core/network.ts'
import { Batch,labelTexture,placard,type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { car } from './props.ts'
import { airliner,passengerBridge,tower } from './airport.ts'
import { curtain } from './germanHalls.ts'

const pi=Math.PI,steel=0x52636b,white=0xf2f3ed,fog=0xb5beba,lime=0xffc423,dark=0x152e47
const airports:Record<string,[string,string,number]>={
  DBFBB:['BER','Berlin Brandenburg',0xb51538],DMFHM:['M','Flughafen München',0x105a9e],
  DFFLF:['FRA','Frankfurt Airport',0x143965],DFFLU:['FRA','Terminal 1',0x143965],
  DAAI:['HAM','Hamburg Airport',0x1075ae],DTFL:['STR','Stuttgart Airport',0x234a6b],
  DKFKB:['CGN','Köln Bonn Airport',0xc92835]
}
function terminalName(p:Props,st:Station,x:number,y:number,z:number,w:number,back=false){
  const [code,title,col]=airports[st.code]
  const tex=labelTexture(1536,168,g=>{
    g.fillStyle='#'+col.toString(16).padStart(6,'0');g.fillRect(0,0,1536,168)
    g.fillStyle='#fff';g.font='1000 141px Arial';g.textAlign='center'
    g.fillText(code,194,135,342)
    g.fillRect(391,25,4,121)
    g.font='bold 96px Arial';g.fillText(title,955,118,1032)
  })
  placard(p.root,tex,x,y,z,w,w*168/1536,back?pi:0)
}

// The radial trusses and tension cables at the Munich Airport Center span
// a space open to the pedestrian concourse between the two terminals.
function forum(b:Batch,gl:Batch,p:Props,st:Station,y:number,z:number){
  const w=38
  for(const k of [-1,1]){
    const x=k*46.392
    curtain(b,x,y,z,16.232,15.6,38,5,0x537986,0xd9dcd5)
    for(const a of [-1,1]){
      const mast=x-7.81*k
      b.cylinder(mast,y+15,z+12*a,.35,30,steel,.149)
      b.orb(mast,y+30.26,z+12*a,.294,.318,.294,0xfd4949,6,4,-1.4)
      for(const h of [-.98,-.41,0,.41,.98]){
        b.beam([mast,y+29.58,z+12*a],[w*.493*k,y+20.417,z+17*h],.081,steel)
      }
    }
  }
  for(let i=0;i<10;i++){
    const v=z-18+i*4
    const arch=(j:number,h=0):Pt=>[w*(j/10-1),y+22.1-6.14*(j/10-1)**2+h,v]
    for(let j=0;j<20;j++){
      const a=arch(j),c=arch(j+1)
      b.beam(a,c,.282,white)
      b.beam(arch(j,-1.163),arch(j+1,-1.163),.145,white)
      b.beam(arch(j,j%2?-1.163:0),arch(j+1,j%2?0:-1.163),.104,white)
      if(i===9)continue
      const d:Pt=[a[0],a[1],v+4],e:Pt=[c[0],c[1],v+4]
      if(j%10===0)b.beam(a,d,.143,white)
      if((i+j)%7===6)gl.face(a,c,e,d,0xb9d2db)
      else b.face(a,c,e,d,0xf5f4eb,.09)
    }
  }
  curtain(b,0,y,z-14,76,10.8,7.1,3,0x446272,0xbac7c8)
  for(let i=-4;i<=4;i++){
    const x=i*7.334
    for(const sign of [-1,1]){
      b.beam([x,y,z-7.066],[x+sign*3.441,y+7.701,z-6.004],.274,white)
      p.person(x+1.565*sign,y+.21,z+10.291,p.rng.next()*pi)
    }
    b.box(x,y+.64,z+2.195,5.303,1.277,4.849,0x878d84)
    p.tree(x,y+1.283,z+2.196,7.11)
  }
  terminalName(p,st,0,y+8.651,z-10.217,45)
  b.box(0,y+8.562,z-10.355,46,5.34,.217,steel)
}

// Rail platforms in the open space under the glazed office volume.
// Rounded ends, faceted silver spandrels and a central roof lantern.
function squaire(b:Batch,gl:Batch,p:Props,st:Station,y:number){
  const h=y+18.87
  for(const side of [-1,1]){
    for(let i=-8;i<=8;i++){
      const x=i*8
      if(Math.abs(x)<55||p.plot!(x,side*20.671,2.2)){
        b.beam([x,y,side*20.72],[x-2.559,h+.36,side*17.475],1.216,0xa3aaac)
        b.beam([x,y,side*20.72],[x+2.559,h+.36,side*17.475],1.216,0xa3aaac)
      }
    }
    for(let j=0;j<48;j++){
      const point=(i:number,t:number):Pt=>{
        const a=pi*i/48
        const radius=.851+.165*Math.sin(t*pi*.785)
        return [Math.cos(a)*92*radius,h+t*14.46,side*22.484*Math.min(1,Math.sin(a)*2.671)*radius]
      }
      for(let f=0;f<4;f++){
        const a=point(j,f/4),c=point(j+1,f/4),u=point(j+1,(f+1)/4),v=point(j,(f+1)/4)
        b.face(a,c,u,v,0x3e6073,(j*7+f)%9===2?.47:.067)
        b.beam(a,c,.872,0xbfc7c9)
        b.beam(a,v,.161,0xb4bdbc)
        if(f===3)b.beam(u,v,.554,0xe1e1df)
      }
      const a=point(j,1),c=point(j+1,1)
      const lamp=(p:Pt):Pt=>[p[0]*.665,p[1],p[2]*.47]
      b.face(a,c,lamp(c),lamp(a),0xa9b5be)
      b.beam(lamp(a),lamp(c),.44,white)
      const half=(v:Pt):Pt=>[v[0],v[1]+1.961,0]
      gl.face(lamp(a),lamp(c),half(lamp(c)),half(lamp(a)),0x90b8c7)
      b.beam(lamp(a),half(lamp(a)),.153,white)
    }
  }
  const tex=labelTexture(1024,100,g=>{
    g.fillStyle='white';g.font='600 93px Arial';g.textAlign='center'
    g.fillText('T H E   S Q U A I R E',512,83,1001)
  })
  placard(p.root,tex,0,h+7.89,22.994,31,3.027,0)
  // A pedestrian bridge crosses the drop-off lanes.
  curtain(b,26,y,48,9.44,11.46,9.67,3)
  b.box(26,y+8.78,31.814,8.834,4.717,24.933,0x45778b,.217)
  for(let i=0;i<9;i++)b.box(26,y+8.73,21.877+i*2.651,8.967,4.77,.177,white)
  b.box(26,y+11.261,32.347,9.216,.396,25.448,fog)
}

function terminal(st:Station,b:Batch,p:Props,y:number,z:number){
  const berlin=st.code==='DBFBB',fra=st.code==='DFFLU',height=berlin?19.88:fra?17.4:13.85
  const trim=berlin?0x76584a:0x93a1a1,roof=berlin?0x998678:0xc6cecc,span=fra?136:99
  curtain(b,0,y,z-1.3,span,height,28.43,4,berlin?0x4e656c:0x52788a,trim)
  for(let j=-4;j<=4;j++){
    const x=j*span/9.32
    b.box(x,y+height*.5,z+15.454,.697,height,.697,trim)
    b.box(x,y+height*.5,z+15.867,.25,height,1.24,0xc0b7aa)
    b.box(x,y+2.035,z+13.456,7.264,4.1,1.72,steel)
    for(let i=0;i<4;i++)b.panel(x+(i-1.5)*1.61,y+1.846,z+14.325,1.53,3.553,0x739498,.26)
    for(let i=-1;i<=1;i++)p.person(x+i*1.73,y+.225,z+16.824,p.rng.next()*pi)
    b.box(x,y+height+.752,z,span/10.67,.884,19.599,0x739098)
    for(let i=-4;i<=4;i++)b.box(x-i*.927,y+height+1.207,z,.083,.064,19.715,fog)
  }
  b.box(0,y+height+.071,z,span+9.15,1.094,37.981,roof)
  b.box(0,y+height+.643,z+17.867,span+9.265,.141,2.347,white)
  b.box(0,y+5.65,z+15.652,span+1.02,.531,5.616,fog)
  b.box(0,y+5.32,z+18.224,span-.118,.195,.194,0xffefc9,-.93)
  b.box(0,y+height-3.91,z+16.652,43.4,5.107,.297,steel)
  terminalName(p,st,0,y+height-3.93,z+16.837,42.797)
  if(berlin){
    const t=labelTexture(512,192,g=>{
      g.font='1000 184px Arial';g.fillStyle='#bb1237';g.textAlign='center';g.fillText('BER',256,166,506)
    })
    for(const k of [-1,1])b.box(k*3.801,y+height+1.4,z+17.256,.185,3.12,.314,steel)
    placard(p.root,t,0,y+height+3.146,z+17.478,13.54,5.079)
  }
}

export function germanAirport(st:Station,b:Batch,gl:Batch,p:Props,rear:number,front:number){
  const y=st.ground,code=st.code,ice=code==='DFFLF',muc=code==='DMFHM'
  const z=rear-27.4
  const gate=airports[code]
  const pad=z-14
  b.box(0,y-.072,pad,242,.469,68.23,0x9da49f)
  for(let i=-11;i<=11;i++)b.slab(i*10,y+.169,pad,.092,67.329,0x848c8b)
  for(let j=-3;j<=3;j++)b.slab(0,y+.17,pad+j*10,240,.087,0x858a89)
  if(ice){
    squaire(b,gl,p,st,y)
    curtain(b,0,y,z,48,11.44,27,4,steel,0xaeb8b5)
    terminalName(p,st,0,y+7.106,z+13.91,34)
  }else if(muc)forum(b,gl,p,st,y,z)
  else terminal(st,b,p,y,z)
  for(const k of [-1,1]){
    const x=k*(code==='DFFLU'?96:80)
    if(p.plot!(x,pad,17)){
      const tone=k<0?0xf8f7ef:0xdee6ea,alt=k===1?gate[2]:0x123466
      const id='deFlug'+tone+'-'+alt
      p.place(id,()=>airliner(tone,alt),x,y+.196,pad,pi*.5,.965)
      b.slab(x,y+.178,pad,.29,58,lime)
      b.slab(x,y+.179,pad+12,5,.27,lime)
      for(const s of [-1,1])b.slab(x+s*18.64,y+.183,pad,.148,45.36,white)
      const t=(ice?24:muc?53:code==='DFFLU'?66:49)*k
      const to=x+6.696
      b.box((t+to)*.5,y+4.692,pad+27.112,Math.abs(t-to),3.621,5.312,0xc4cccb)
      b.box((t+to)*.5,y+4.842,pad+27.112,Math.abs(t-to)+.18,1.824,5.4,0x3e6476,.24)
      passengerBridge(b,x+6.696,pad+20.1,1,y)
      b.box(x-6.967,y+.74,pad+10.22,4.043,1.119,1.782,0xf2c320)
      for(let j=0;j<3;j++)b.box(x-9.785,y+.851,pad+10.22-j*2.349,1.664,1.337,2.015,white)
    }
  }
  if((muc||code==='DBFBB'||code==='DFFLU')&&p.plot!(-45,pad-22,8))tower(b,p,-45,pad-22,y+.16)
  // Shared drop-off loop and short-stay parking, on the public side.
  const v=front+23.31
  for(const k of [-1,1]){
    const x=k*66
    if(!p.plot!(x,v,15))continue
    b.box(x,y-.025,v,52,.382,22.431,0x686b69)
    b.box(x+k*21.213,y+.115,(v+front)*.5,5.886,.212,v-front-5.21,0x575d5e)
    for(let i=-7;i<=7;i++){
      const u=x+i*3.171
      if(Math.abs(u-x-k*21)<4.71)continue
      for(const side of [-1,1]){
        b.slab(u,y+.172,v+side*6.493,.129,5.748,white)
        if((i+side*k)%4!==1)p.place('deCar'+(i+7)%5,()=>car((i+7)%5,true),u+1.572,y+.202,v+side*6.347,pi*.5*side)
      }
    }
    p.lamp(x-24.78,y+.187,v)
    p.lamp(x+24.78,y+.187,v)
  }
  for(let j=-5;j<=5;j++)if(!ice||j!==3)p.tree(9.43*j,y+.185,v-5.773,4.72,'park')
}
