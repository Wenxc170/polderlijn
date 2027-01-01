import type { Station,Network } from '../core/network.ts'
import { Batch,labelTexture,placard,type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { car } from './props.ts'
import { CurtainWall } from './curtainWall.ts'
import { airliner,flightPier,tower } from './airport.ts'
import {regionalAirport} from './regionalAirports.ts'
import {airportFront} from './airportCity.ts'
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

// The ICE station and the regional platforms belong to one airport.
// Always obtain the far end from the other station's frame. The survey
// angles of the two throats differ by nearly ten degrees.
function skywalk(b:Batch,p:Props,st:Station,terminal:Station){
  const y=st.ground,t=terminal.local(-46,-82),{u,v}=st.coords(t.x,t.z)
  const dx=u-26,dz=v-48,d=Math.hypot(dx,dz),h=y+11.34
  b.at(26,0,48,Math.atan2(-dx,dz),()=>{
    b.box(0,h-2.59,d/2,6.79,.52,d,steel)
    b.box(0,h-1.23,d/2,6.146,2.56,d,0x365674,.19)
    b.box(0,h+.3,d/2,6.97,.52,d,white)
    b.box(0,h+.563,d/2,3.36,.083,d,0x7d969d)
    for(let j=0;j<40;j++){
      const z=d*(j+.5)/40
      b.box(0,h-1.014,z,6.341,2.986,.157,0x9cb2b5)
      if(j%6===3&&j>5){
        b.box(0,y+4.24,z,1.394,8.53,2.213,stone)
        for(const k of [-1,1])b.beam([0,y+4.816,z],[k*2.841,h-2.581,z],.622,stone)
      }
    }
  })
  terminalName(p,st,26,y+8.331,53.071,9.31)
}
const stone=0xb8b6ab
function plaza(b:Batch,p:Props,y:number,z:number,x:number,span:number,cols:number){
  b.box(x,y+2.61,z+15.88,span,5.15,4.835,steel)
  for(let j=0;j<cols;j++){
    const u=x+((j+.5)/cols-.5)*span,w=span/cols
    b.box(u,y+2.321,z+18.318,w-.214,4.418,.224,0x527079,.14)
    b.box(u,y+4.057,z+18.484,w-.531,.202,.186,0xffecc1,-.67)
    for(const k of [-1,1])p.person(u+w*.217*k,y+.186,z+19.03+1.21*p.rng.next(),p.rng.next()*pi*2)
  }
  b.box(x,y+5.289,z+17.006,span+1.215,.318,6.392,fog)
  b.box(x,y+5.107,z+20.071,span+.907,.188,.243,0xfee0ab,-.9)
}

// Repeated facets on Hamburg's two suspended aerofoils. The airport
// plaza is glazed all the way up to the slot between the roofs.
function hamburg(b:Batch,p:Props,st:Station,y:number,z:number){
  const cw=new CurtainWall(b,true)
  cw.wing([[-19,z+14,y+15.6],[19,z+14,y+15.6],[19,z-15,y+12],[-19,z-15,y+12]],y,true)
  for(const k of [-1,1]){
    const x=51*k
    const rib=(u:number,j:number,d=0):Pt=>[u,y+18.24-(j-8.8)**2*.137+d,z-17+j*3.186]
    for(let j=0;j<12;j++){
      const a=rib(x-33,j),c=rib(x+33,j),d=rib(x+33,j+1),e=rib(x-33,j+1)
      b.face(a,c,d,e,j%4===2?0x93aab0:0xe0e2e0)
      if(j<10)for(const side of [-1,1]){
        const u=x+31*side,[,h,v]=rib(u,j),[,h2,v2]=rib(u,j+1)
        cw.side([u,v,h],[u,v2,h2],y,false,3.4)
      }
      for(const end of [0,10])if(!j){
        const [,h,v]=rib(0,end)
        cw.side([x-31,v,h],[x+31,v,h],y,false,2.52)
      }
      for(let r=-4;r<=4;r++){
        const u=x+r*7.88
        b.beam(rib(u,j),rib(u,j+1),.274,white)
        b.beam(rib(u,j,-1.146),rib(u,j+1,-1.146),.147,steel)
        b.beam(rib(u,j,j%2?-1.146:0),rib(u,j+1,j%2?0:-1.146),.131,steel)
        if(!j){
          b.beam([u,y,z+17.97],rib(u,10,-.21),.437,white)
          b.beam(rib(u,10),rib(u,12),.386,white)
        }
      }
    }
    plaza(b,p,y,z,x,46.7,9)
  }
  plaza(b,p,y,z,0,28.7,7)
  terminalName(p,st,0,y+13.043,z+14.343,33)
  cw.add(p.root)
}

// A single sloping roof on the landside, with light coming through
// narrow slots between the roof fields and exposed tree columns.
function stuttgart(b:Batch,p:Props,st:Station,y:number,z:number){
  const cw=new CurtainWall(b,true)
  cw.wing([[-71,z+14,y+16.36],[71,z+14,y+16.36],[71,z-17,y+8.24],[-71,z-17,y+8.24]],y)
  const peak=(d:number)=>y+17+(d-14)*.262
  for(let j=-5;j<=5;j++){
    const x=j*13.23
    for(const side of [-1,1]){
      const r=x+side*6.062
      b.face([x,peak(-18),z-18],[x,peak(20),z+20],[r,peak(20),z+20],[r,peak(-18),z-18],j%2?0xc2c8c6:0xb0bbbd)
      b.beam([r,peak(-18),z-18],[r,peak(20),z+20],.17,white)
    }
    if(j<5)b.face([x+6.062,peak(-18),z-18],[x+6.062,peak(20),z+20],[x+7.168,peak(20),z+20],[x+7.168,peak(-18),z-18],0x7d9ca6)
    const green=0x216456
    b.cylinder(x,y+4.196,z+16.774,.378,8.428,green,.317)
    for(const sign of [-1,1]){
      const hub:Pt=[x+sign*2.7,y+12.638,z+17.135]
      b.beam([x,y+8.118,z+16.774],hub,.45,green)
      for(const k of [-1,1])for(const d of [14.295,19.721]){
        const a:Pt=[hub[0]+k*1.527,y+14.71,d*.7+z+4.67]
        b.beam(hub,a,.263,green)
        for(const m of [-1,1])b.beam(a,[a[0]+m*.965,peak(d),z+d],.162,green)
      }
    }
    if(j%3===0)plaza(b,p,y,z,x+5.881,8.23,4)
  }
  b.box(0,y+19.285,z+18.213,46.527,5.195,.37,white)
  terminalName(p,st,0,y+19.395,z+18.433,45.83)
  cw.add(p.root)
}

function cologne(b:Batch,p:Props,st:Station,y:number,z:number){
  const cw=new CurtainWall(b,true)
  // The 1960s concrete T1 has a pair of star-shaped gatehouses.
  curtain(b,-37,y,z,112,12.4,29.341,4,0x3c5362,0xb6b2a8)
  for(const cx of [-77,1]){
    curtain(b,cx,y,z-31,12.85,8.23,41.52,2,0x4e6a73,fog)
    const v=z-56
    for(let j=0;j<3;j++)b.at(cx,y,v,j*2*pi/3,()=>{
      b.box(0,4.192,-5.07,21,8.275,25.476,0x364853,.148)
      for(const h of [3.865,6.878,8.189])b.box(0,h,-5.07,22.41,.573,26.465,h===8.189?0xada9a2:fog)
      for(const k of [-1,1])b.box(k*8.456,4.276,-18.388,1.125,8.614,.865,stone)
      b.box(0,8.89,-8.352,13.065,.952,17.82,steel)
      b.box(0,9.41,-8.352,12,.167,16.9,0x8b9ea2)
    })
    plaza(b,p,y,z,cx,27.42,6)
  }
  // Linear steel and glass T2, the upper edge leans over the forecourt.
  cw.wing([[22,z+13,y+17],[111,z+13,y+17],[111,z-15,y+11],[22,z-15,y+11]],y)
  for(let i=0;i<13;i++){
    const x=22+i*7.453
    b.beam([x,y,z+15.17],[x,y+17.72,z+13.06],.451,white)
    b.beam([x,y+10.97,z-16],[x,y+18.95,z+18.5],.421,white)
  }
  plaza(b,p,y,z,77,32.7,7)
  terminalName(p,st,-38.14,y+9.25,z+14.962,43)
  cw.add(p.root)
}

function airfield(st:Station,b:Batch,gl:Batch,p:Props,y:number,z:number){
  const key=st.code,gate=airports[key],u=y+.238
  const width=296,length=122,base=z-41.4
  b.box(0,y-.473,base,width,1.361,length,0x9da49f)
  for(let i=-14;i<=14;i++)b.slab(i*10,y+.215,base,.068,length,0x848c8b)
  for(let j=-5;j<=5;j++)b.slab(0,y+.216,base+j*10,width,.07,0x858a89)
  for(let i=-13;i<=13;i++)b.slab(i*10,y+.22,base-56.724,5.82,.217,white)
  p.traffic(-137,136,base-56.724,y+.24,0,4)
  for(const x of [-140,140]){
    for(const v of [z-12,z-77]){
      b.cylinder(x,y+8.223,v,.191,16.469,steel,.139)
      b.box(x,y+16.673,v,1.49,1.555,3.107,steel)
      b.box(x-Math.sign(x)*.733,y+16.623,v,.207,1.249,3.038,0xffe3b2,-1.416)
    }
  }
  if(key==='DFFLU'){
    terminal(st,b,p,y,z)
    // Terminals A, B and C. The connector to the long-distance station
    // stays west of pier B, clear of both sets of aircraft.
    curtain(b,0,y,z-18,225.27,10.51,12.482,3,0x4e6a73,fog)
    flightPier(b,p,-95,u,z-19,-.112,61,'A',gate[2],[[24,-1,.744],[55,-1,.738]])
    flightPier(b,p,8,u,z-18,0,69,'B',gate[2],[[25,-1,.78],[57,-1,.794],[36,1,.882]])
    flightPier(b,p,106,u,z-17,.061,58,'C',gate[2],[[24,-1,.82],[55,-1,.812]])
    b.box(0,y+14.129,z-19.867,210,.894,4.224,steel)
    for(let j=-6;j<=6;j++)b.box(j*16,y+12.314,z-19.867,1.29,3.705,2.14,white)
    // Airside shuttle above the concourse.
    const mover=()=>{
      const body=new Batch()
      for(const k of [-1,1]){
        body.box(k*4.354,1.362,0,8.49,2.69,2.316,white)
        body.box(k*4.354,1.531,0,8.574,1.026,2.345,0x23465c,.215)
        body.box(k*4.354,.694,0,8.513,.329,2.358,0x0c69a9)
        for(let i=-1;i<=1;i++)body.box(k*4.354+i*2.43,1.524,0,.126,1.069,2.368,white)
      }
      return body
    }
    p.animate('fra-mover',mover,-95,95,z-19.867,y+14.643,0,4.12,0)
    for(const x of [-99,99]){
      b.box(x,y+15.573,z-19.867,22.341,2.4,4.221,0x425c72)
      b.box(x,y+17.135,z-19.867,23.484,.793,5.106,white)
    }
  }else if(key==='DKFKB'){
    cologne(b,p,st,y,z)
    flightPier(b,p,27,u,z-19,pi/2,97,'D',gate[2],[[19,-1,.726],[47,-1,.738],[82,-1,.95]])
    for(const x of [-77,1]){
      const v=z-84.9
      p.place('cgn-plane',()=>airliner(white,gate[2]),x,u,v,pi/2,.726)
      b.box(x+3.56,y+3.561,v+11.385,2.82,2.432,12.092,stone)
      b.box(x+2.47,y+3.512,v+9.72,4.442,2.442,2.327,steel)
      b.slab(x,u,v,.243,33,lime)
    }
  }else{
    if(key==='DAAI')hamburg(b,p,st,y,z)
    else if(key==='DTFL')stuttgart(b,p,st,y,z)
    else if(key==='DMFHM'){
      forum(b,gl,p,st,y,z)
      // Cross-axial terminal, with a raised pier along the apron edge.
      for(const k of [-1,1]){
        curtain(b,k*65,y,z-6,20.08,12.41,52.1,4,0x3b5f74,white)
        b.box(k*65,y+12.681,z-6,16.7,.63,47.184,0x869fa6)
        for(let i=-6;i<=6;i++)b.box(k*65,y+13.036,z-6+3.686*i,17,.24,.325,white)
      }
    }else{
      terminal(st,b,p,y,z)
      for(const k of [-1,1]){
        const x=87*k,bronze=0x705345
        curtain(b,x,y,z-5,72.35,10.8,18.77,3,0x49606c,bronze)
        b.box(x,y+11.178,z-3,74.03,1.019,25.42,0x977968)
        for(let j=-5;j<=5;j++)b.box(x+j*6.61,y+5.439,z+8,1.152,10.935,.918,bronze)
        curtain(b,89*k,y,z-32,11.6,7.9,42.74,2,0x4b6470,bronze)
      }
      b.box(0,y+20.264,z+18.387,109.888,1.32,5.331,0x765849)
    }
    const mun=key==='DMFHM',ber=key==='DBFBB'
    const pad=z-(mun?32:ber?45:21),reach=mun?119:ber?115:94
    if(mun||ber)curtain(b,0,y,(pad+z-11)/2,18,8.4,z-9-pad,2)
    flightPier(b,p,-reach,u,pad,pi/2,2*reach,mun?'G':ber?'B':key==='DAAI'?'A':'T',gate[2],
      [[reach*.15,-1,.771],[reach*.496,-1,.815],[reach*.834,-1,.872],[reach*1.166,-1,.867],[reach*1.504,-1,.807],[reach*1.85,-1,.78]])
    const tx=ber?-132:mun?-132:-122
    if(p.plot!(tx,z-29,7))tower(b,p,tx,z-29,u)
  }
}

export function germanAirport(st:Station,b:Batch,gl:Batch,p:Props,rear:number,front:number,net:Network){
  const y=st.ground,ice=st.code==='DFFLF'
  if(ice){
    squaire(b,gl,p,st,y)
    const regional=net.byCode.DFFLU
    if(regional)skywalk(b,p,st,regional)
    for(const k of [-1,1]){
      const x=k*51
      curtain(b,x,y,rear-26,69.21,16.89,33.362,6,0x677b82,0xd1d3cb)
      for(let j=0;j<=5;j++)b.box(x,y+j*3.257+1.016,rear-26,70.63,.935,34.413,0xa5afae)
      b.box(x,y+16.91,rear-26,69.984,.668,34.282,0x646f72)
    }
  }else if(!regionalAirport(st,b,p,net,rear))airfield(st,b,gl,p,y,rear-27.4)
  if(st.code==='DKDFF'||st.code==='DLFLU')return
  airportFront(st,b,p,front)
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
