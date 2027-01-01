import type {Station} from '../core/network.ts'
import {Batch,placard,labelTexture,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {badge,clock} from './germanHalls.ts'
import {urbanProfile,type UrbanFacade} from './stationProfiles.ts'
import {transferStation,transferBridge} from './regionalAirports.ts'
import {stationRoof} from './trainSheds.ts'

const pi=Math.PI,sides=[-1,1],slate=0x435360,bronze=0x3c746b,cream=0xe8d7b7,silver=0xbecacd
const chalk=0xeee9dc,iron=0x364954,glass=0x3e5e6d,warm=0xffe4ab,gold=0xd8a04c
const accent:Record<string,number>={DKW:0x978c7f,DHU:0x1c7b83,BFSR:0x204948,BD:0x5c382a,
  ZD:0x156358,HRL:0xbf7041,DRF:0x395965,BFCR:0x275575,DKKDT:0x635542,DBPD:0xa9523d}

function pediment(b:Batch,x:number,z:number,y:number,w:number,d:number,h:number,tone:number,paint:number){
  for(const s of sides){
    const p=z+s*d
    b.face([x-w,y,p],[x+w,y,p],[x,y+h,p],null,paint)
    b.face([x,y+h,z-d],[x,y+h,z+d],[x+s*w,y,z+d],[x+s*w,y,z-d],tone)
    for(const k of sides)b.beam([x,y+h,p],[x+k*w,y,p],.281,cream)
    b.box(x,y,p,w*2+.43,.424,.546,cream)
  }
}
function lunette(b:Batch,x:number,z:number,y:number,w:number,rise:number,s:number,tone:number){
  const q=(u:number):Pt=>[x+Math.sin(u*pi/24)*w,y+Math.cos(u*pi/24)*rise,z]
  const centre:Pt=[x,y,z]
  for(let i=-12;i<12;i++){
    b.face(centre,q(i),q(i+1),null,glass,.43)
    b.beam(q(i),q(i+1),.228,tone)
    if(i%3===0)b.beam([x,y,z+s*.071],q(i),.09,tone)
  }
  b.box(x,y,z,2*w,.233,.251,tone)
}

function turret(b:Batch,p:Props|undefined,x:number,z:number,h:number,w:number,tone:number,top:number,style:string){
  b.box(x,h*.5,z,w,h,w,tone)
  b.box(x,h*.336,z,w+.165,.479,w+.16,cream)
  b.box(x,h-.268,z,w+.713,.821,w+.705,cream)
  b.box(x,h+.184,z,w+.822,.28,w+.977,top)
  const bulb=style==='garden',needle=style==='clock'||style==='gables'
  if(style==='basel'){
    b.cylinder(x,h+.423,z,w*.531,.627,bronze,w*.467,12)
    b.orb(x,h+.634,z,w*.481,w*.599,w*.481,bronze,16,8)
    b.cylinder(x,h+.636+w*.596,z,w*.13,1.31,bronze,w*.125,8)
    b.cylinder(x,h+2.243+w*.596,z,.86,1.136,bronze,.227,8)
    b.orb(x,h+2.856+w*.596,z,.29,.29,.29,gold)
  }else if(bulb){
    b.cylinder(x,h+.486,z,w*.39,.76,0x284d4c,w*.343,10)
    b.orb(x,h+.691+w*.325,z,w*.677,w*.625,w*.667,gold,12,8)
    b.cylinder(x,h+w*.971,z,w*.195,w*.837,gold,.009,10)
  }else if(needle){
    b.at(x,h+.312,z,pi*.25,()=>{
      b.cylinder(0,w*.435,0,w*.727,w*.87,top,.278*w,4)
      b.cylinder(0,w*.943,0,w*.279,.206*w,tone,w*.296,4)
      b.cylinder(0,w*1.291,0,.397*w,w*.51,top,.079,4)
    })
    b.cylinder(x,h+1.621*w,z,.059,1.828,top,.043,6)
    b.orb(x,h+1.621*w+.982,z,.228,.228,.228,gold)
  }else{
    for(const k of sides)for(const d of sides)b.box(x+k*(w/2-.4),h+1.296,z+d*(w/2-.4),.31,2.415,.326,tone)
    b.box(x,h+2.623,z,w+.41,.399,w+.423,top)
  }
  if(!p)return
  for(const k of sides){
    for(let j=0;j<4;j++)b.box(x,h*(.218+j*.114),z+k*w*.501,w*.179,1.426,.192,glass,j%3?.708:.049)
    b.ring(x,h-w*.548,z+k*(w*.5+.026),w*.385,w*.39,iron,20)
    clock(p,...b.transform(x,h-w*.548,z+k*(w*.5+.071)),w*.667,Math.atan2(b.s,b.c)+(k<0?pi:0))
  }
}

function facing(b:Batch,s:Station,p:Props|undefined,profile:UrbanFacade,gl?:Batch){
  const [kind,col,span,h]=profile
  const gate=kind==='gate'||kind==='gables',period=gate||kind==='portico'||kind==='clock'||kind==='gallery'
  const tower=kind==='clock'||kind==='tower',green=kind==='garden'
  const open=kind==='viaduct'||kind==='court',modern=!period&&!green
  const steel=accent[s.code]??(s.country==='BE'?0x32516b:period?bronze:iron)
  const roof=s.code==='DMBG'?0x985338:period?s.code==='XCHBS'||s.code==='DEHG'||s.code==='DFW'||s.code==='DHOLD'?bronze:slate:0x879497
  const narrow=kind==='gallery',door=kind==='lantern'?span*.251:narrow?6.91:gate?9.086:8.146
  const d=5.591,a=span/2,eh=Math.max(h+2.031,gate?h+5.819:h),side=kind==='tower'?-1:1
  const code=s.code,facade=code==='DFW'?1:-1
  b.box(0,.029,0,span+.972,.39,13.891,0xb1a897)
  for(const k of sides){
    const x=k*(a+door)/2,w=a-door
    const floors=h>11?3:2
    if(!open){
      b.box(x,h/2,0,w,h,d*2,green?0x925d41:col)
      if(period){
        b.extrudeX(x-w/2-.123,x+w/2+.113,[[h+.12,-d-.342],[h+2.66,.102],[h+.12,d+.343]],roof)
        for(const v of sides)b.box(x,h,v*d,w+.434,.513,.591,cream)
        if(kind==='gables'||code==='BFSR'){
          for(const j of [0,1]){
            const u=x+k*w*(j===0?.267:-.193)
            b.box(u,h*.5,0,6.487,h+.63,12.116,col)
            pediment(b,u,0,h,3.649,6.182,j===0?5.082:3.816,roof,col)
            if(p)b.box(u,h+1.24,0,.948,1.75,12.398,glass)
          }
        }
      }else if(green){
        const tones=code==='ZD'?[0x406747,0x255d4a,0x718a65]:code==='DHU'?[0xcc733e,0xd49142,0x39909a]:[0xb96334,0xc78a40,0xc5a154]
        for(let i=0;i<4;i++){
          const u=x+w*((i+.5)/4-.5),high=h+(i+k+4)%3*1.547,c=tones[(i+(k>0?1:2))%3]
          b.box(u,high/2,0,w/4-.066,high,11.373,c)
          pediment(b,u,0,high,w/8,5.747,3.197,slate,c)
          if(p){
            for(const j of sides)b.box(u+w/8*j,high/2,0,.156,high,11.591,cream)
            b.box(u,high+1.122,0,.951,1.26,11.684,glass)
          }
        }
      }else{
        b.box(x,h+.064,0,w+.639,.627,d*2+1,steel)
        b.box(x,h+.402,0,w*.93,.087,d*1.743,ash)
        if(kind==='loft')b.box(x,h+1.279,0,w*.646,1.664,7.847,col)
      }
      if(p){
        const count=Math.max(3,Math.round(w/(period?3.07:2.74)))
        const pitch=w/count
        for(let i=0;i<count;i++){
          const u=x-w/2+pitch*(i+.5)
          for(let j=0;j<floors;j++){
            const v=.243+(j+.547)*(h-.821)/floors
            const ww=(modern?.818:green?.474:.528)*pitch,hh=h/floors*(modern?.628:.517)
            const tone=green||kind==='gables'?5.762:d
            b.box(u,v,0,ww,hh,tone*2+.14,glass,(i+j*3+k+2)%5<2?.795:.055)
            if(period||green){
              b.box(u,v-hh*.51,0,ww+.329,.161,tone*2+.385,cream)
              b.box(u,v,0,.079,hh,tone*2+.19,cream)
              if(j===0)b.box(u,v+hh*.5,0,ww+.196,.169,tone*2+.28,cream)
            }
          }
          if(modern)b.box(u+.435*pitch,h*.493,0,.113,h-.527,2*d+.281,steel)
          if(period&&i%3===0)b.box(u,h+1.643,1.318,1.378,1.942,1.379,roof)
        }
        if(period)for(let j=1;j<floors;j++)b.box(x,h*j/floors,0,w,.188,2*d+.389,cream)
      }
    }else{
      // Isolated shops leave an open forecourt under the cover.
      b.box(x,2.31,1.024,w*.846,4.614,6.229,glass,.417)
      b.box(x,4.74,1.024,w*.866,.414,6.69,col)
      b.box(x,h,0,w+.042,.582,d*2+.845,steel)
      for(let i=-2;i<=2;i++){
        const u=x+i*w*.186
        b.box(u,h*.5,-d+.425,.291,h,.324,silver)
        b.beam([u,h*.534,-d+.425],[u+k*1.448,h,-d-1.111],.25,steel)
      }
    }
  }
  // The main hall has a real depth and recess. Nothing spans the
  // platform approach at train height.
  const cornice=gate?h+5.049:kind==='portico'?h+2.064:h+.34
  const portal=gate?Math.min(door-.888,7.551):door-.597
  b.box(0,cornice,0,door*2+.58,.641,d*2+1.429,period?cream:silver)
  if(period||green)pediment(b,0,0,cornice,door+.338,d+.74,gate?3.276:2.316,roof,col)
  for(const k of sides){
    b.box(k*(door-.296),cornice*.5,0,.674,cornice,2*d+1.081,col)
    if(!open)b.box(k*door,cornice*.496,0,.673,cornice,2*d+1.254,kind==='portico'?cream:col)
    const z=k*(d+.44)
    if(gate){
      b.box(0,cornice-.487,z-.278*k,door*2,.792,.627,col)
      for(const t of sides){
        b.box(t*(portal+door)*.5,cornice*.5,z-.331*k,door-portal+.17,cornice,.944,col)
        b.box(t*door,cornice*.512,z-.053*k,.641,cornice+.154,.487,cream)
      }
      const base=cornice-6.068
      if(p)lunette(b,0,z,base,portal,5.126,k,cream)
      else b.box(0,base+2.61,z,portal*2,5.197,.263,glass)
    }
    const top=gate?cornice-6.084:cornice-.303
    const hh=top-4.06
    if(p&&gl){
      gl.panel(0,4.05+hh/2,z,portal*2,hh,0x719aa8)
      const n=Math.ceil(portal/1.211)
      for(let j=-n;j<=n;j++)b.box(j*portal/n,4.05+hh/2,z,.141,hh,.177,modern?iron:cream)
      for(let j=0;j<Math.floor(hh/1.743);j++)b.box(0,4.721+j*1.765,z,2*portal,.094,.128,steel)
      b.box(0,3.908,z,2*portal+.157,.246,1.737,steel)
      b.box(0,3.747,z+.566*k,2*portal-.191,.075,.285,warm,-1.13)
      if(kind==='portico'){
        for(let j=-3;j<=3;j++){
          const x=door*j*.331
          b.cylinder(x,top*.5,z+.739*k,.308,top,cream,.262,9)
          for(const v of [.537,top-.279])b.box(x,v,z+.739*k,.842,.421,.81,cream)
        }
        b.box(0,top,z+.731*k,door*2+.885,.629,1.248,cream)
      }else for(let j=-2;j<=2;j++){
        const u=portal*j*.411
        b.box(u,1.992,z-k*1.131,portal*.406,3.72,.223,glass,.397)
        b.box(u,2.032,z-k*1.271,.078,3.711,.093,silver)
      }
      for(let i=0;i<10;i++)p.person(...b.transform((Math.sin(i*4.71)+.106*i-.37)*portal*.583,.244,k*(6.639+.476*(i%3))),-.7*i)
    }else b.box(0,top*.49,z,2*portal,top*.98,.34,glass)
  }
  if(code==='ZD'){
    // The white cornices fold around the green Zaan façades.
    for(let j=-1;j<=1;j++){
      const u=j*5.518,H=h+3.2+1.47*Math.cos(j*2.217)
      b.box(u,.5*(H+h),0,5.513,H-h,12.458,j?0x447761:0x225f54)
      pediment(b,u,0,H,2.831,6.317,3.662,slate,j?0x447761:0x225f54)
      for(const k of sides){
        b.box(u+k*2.648,h+1.942,0,.197,H-h+.212,12.849,chalk)
        b.box(u+k*1.097,H-.997,0,1.284,1.768,12.59,glass,.33)
      }
    }
  }
  if(code==='XCHBS'){
    // Centralbahnplatz. The paired copper caps rise above the
    // side bays of the arched entrance, not at the ends of the wings.
    for(const k of sides){
      const u=k*(door+3.386)
      turret(b,p,u,-2.879,h+7.987,6.761,col,bronze,'basel')
      for(let i=0;i<3;i++){
        const x=k*(16.043+i*3.652)
        b.box(x,1.992,-6.124,.452,3.814,.413,cream)
        b.box(x,4.064,-6.273,3.786,.695,1.894,bronze)
      }
    }
  }
  if(code==='DMBG'){
    // Steep valley station, deep eaves, Alpine panorama over the portal.
    b.box(0,h+.026,0,span+.57,.472,13.187,cream)
    b.box(0,h-.486,0,span+.24,.173,13.213,0x82583b)
    if(p)for(const k of sides){
      const z=6.152*k
      b.box(0,8.246,z,13.579,3.71,.171,0x88a2a1)
      for(let j=-2;j<=2;j++){
        const x=j*2.264,y=8.822+1.036*Math.cos(j*4.92)
        b.face([x-2.253,6.431,z+k*.109],[x+2.174,6.431,z+k*.109],[x,y,z+k*.109],null,0x45676d)
        b.face([x-.595,y-.658,z+k*.14],[x+.554,y-.658,z+k*.14],[x,y,z+k*.14],null,chalk)
      }
      b.box(0,6.337,z+.131*k,14.071,.223,.208,cream)
    }
  }
  if(tower||code==='DHU'||code==='DEHG'||code==='BFLS'||code==='BFSR'||code==='DFW'){
    const x=side*(code==='DFW'?a-4.627:green?door+3.6:a-5.69)
    const pitch=green?4.546:modern?5.819:6.921
    const tall=code==='XCHBB'||code==='DEHG'||code==='DFW'
    turret(b,p,x,0,green?h+5.74:h+(tall?15.341:9.545),pitch,col,green?steel:roof,kind==='gate'||code==='XCHBB'?'clock':kind)
  }
  if(!p)return
  if(!tower&&!green&&period&&code!=='XCHBS')for(const k of sides)clock(p,...b.transform(0,cornice+1.037,k*(d+.781)),gate?2.578:1.891,Math.atan2(b.s,b.c)+(k<0?pi:0))
  const a0=Math.atan2(b.s,b.c)
  const printed=s.name.replace(' Hbf','').replace(' (Westf)','')
  for(const k of sides){
    const z=(d+1.443)*k,angle=a0+(k<0?pi:0)
    const u=Math.min(door*1.782,Math.max(6.911,printed.length*.957))
    const color=s.country==='BE'?0x065997:s.language==='de'?0x183966:0x143978
    // Draw the sign in the entrance frame. Only the separate texture
    // belongs in the station frame, including the rotated terminus.
    b.box(0,4.853,z,u+.197,1.456,.183,color,.063)
    for(const j of sides){
      const a=u*.403*j
      b.box(a,4.635,z-k*.519,.14,.161,.994,steel)
      b.beam([a,4.24,z],[a,5.39,z-k*1.004],.111,steel)
    }
    const face=labelTexture(Math.min(1536,Math.round(96*u/1.381)),96,g=>{
      g.textAlign='center';g.textBaseline='middle';g.font='bold 69px Arial';g.fillStyle='#fff'
      g.fillText(printed,g.canvas.width*.5,52,g.canvas.width*.966)
    })
    placard(p.root,face,...b.transform(0,4.853,z+k*.102),u,1.381,angle)
    if(code==='DFW'||code==='BFCR'||code==='DEHG'||code==='D01352'){
      b.box(0,5.782,z,2*door,.194,.338,cream)
      for(const j of sides)b.box((u*.5+.189)*j,4.85,z,.116,1.91,.268,cream)
    }
    if((s.country==='DE'||code==='XCHBB')&&k===facade&&code!=='DMBG'){
      const h=gate?7.612:Math.max(6.735,eh*.714)
      b.box(0,h,z,2.068,1.53,.126,chalk)
      for(const i of sides)b.box(i*.726,h,z-.561*k,.122,.125,1.04,steel)
      badge(p,...b.transform(0,h,z+k*.084),2.023,angle)
    }
  }
}
const ash=0x919b96

export function cityStation(st:Station,b:Batch,gl?:Batch,p?:Props){
  if(transferStation(st)){
    transferBridge(st,b,p,gl)
    return true
  }
  const profile=urbanProfile(st)
  if(!profile||st!==st.main)return false
  const [,,,,shift,roof]=profile
  if(st.code==='DBHKM'||st.code==='DBBEV'){
    const y=st.ground,z=-19.25,market=st.code==='DBHKM'
    for(const k of sides){
      for(const x of [-7.73,7.73]){
        b.box(x,y+2.673,z*k,2.221,5.355,1.185,market?0xbb6241:0x996645)
        b.box(x,y+5.287,z*k,2.668,.534,1.554,cream)
      }
      b.box(0,y+4.661,z*k,14.515,1.172,1.879,iron)
      if(p)clock(p,0,y+3.847,-z*k,1.868,k>0?0:pi)
      for(let j=-4;j<=4;j++)b.slab(j*1.182,y+.158,k*(k>0?21.7:28.467),.061,k>0?3.845:17.542,cream)
    }
    stationRoof(st,b,profile,p,gl)
    return true
  }
  const insel=st.code==='DMLI',end=st.code==='DFW'||insel,z=st.rearAnnex-(st.lanes.length===4?26.624:15.88)
  const x=insel?-48.286:end?-60.573:shift,v=insel?-5.387:end?st.forecourt*.5:z,angle=end?pi*.5:0
  b.at(x,st.ground,v,angle,()=>{
    if(gl)gl.at(x,st.ground,v,angle,()=>facing(b,st,p,profile,gl))
    else facing(b,st,undefined,profile)
  })
  if(roof)stationRoof(st,b,profile,p,gl)
  return true
}
