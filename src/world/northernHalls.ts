import type {Station} from '../core/network.ts'
import {islands} from '../core/fixtures.ts'
import type {Batch,Pt} from './kit.ts'
import type {Props} from './props.ts'

type Signage={
  p:Props,gl:Batch,
  clock:(p:Props,x:number,y:number,z:number,d:number,angle?:number)=>void,
  badge:(p:Props,x:number,y:number,z:number,w:number,angle?:number)=>void,
  lettering:(p:Props,t:string,x:number,y:number,z:number,w:number,h:number,a?:number,c?:string)=>void
}
const pi=Math.PI
const iron=0x3d515b,silver=0x9eaeb0,window=0x355565,ivory=0xf0e4ce,slate=0x474e58
const bronze=0x477268,sand=0xe2c393,red=0xb75f42
export const northernHall=(st:Station)=>st.code==='DKD'||st.code==='DHH'||st.code==='DHB'

// The brick wings and roof of the reception building are in a station
// frame, with positive Z facing the square. The square's lamp and tree
// instances and the clocks are placed back in the unrotated frame.
function cornice(b:Batch,x:number,z:number,w:number,d:number,h:number,c:number,roof:number){
  b.box(x,h*.5-.055,z,w,h+.11,d,c,.036)
  b.box(x,.402,z,w+.166,.715,d+.188,0x998777)
  b.box(x,h-.248,z,w+.522,.332,d+.535,ivory)
  b.box(x,h+.032,z,w+.372,.238,d+.392,roof)
}
function frontArch(b:Batch,x:number,y:number,z:number,r:number,h:number,frame:number,trim:number,full:boolean,glow=.241,c=window){
  const spring=y+h-r,n=full&&r>2?14:8
  const ring=(i:number,t:number,d:number):Pt=>[x+t*Math.cos(i*pi/n),spring+t*Math.sin(i*pi/n),z+d]
  b.panel(x,(y+spring)/2,z,2*r,h-r,c,glow)
  for(let j=0;j<n;j++){
    b.face([x,spring,z],ring(j,r,0),ring(j+1,r,0),null,c,glow)
    b.face(ring(j,r,.047),ring(j,r+frame,.047),ring(j+1,r+frame,.047),ring(j+1,r,.047),trim)
    if(full&&r>2){
      if(j%2===1)b.beam(ring(j,0,.065),ring(j,r,.065),.119,0xa3aea7)
      b.face(ring(j,r*.531,.093),ring(j,r*.564,.093),ring(j+1,r*.564,.093),ring(j+1,r*.531,.093),silver)
    }
  }
  for(const k of [-1,1])b.box(x+k*(r+frame*.5),(spring+y)*.5,z+.046,frame,h-r,.128,trim)
  if(!full)return
  b.panel(x,spring,z+.087,2*r,r>2?.176:.106,silver)
  if(r>2){
    for(let j=-2;j<=2;j++)b.panel(x+j*r*.356,(spring+y)/2,z+.095,.121,h-r,0x8d9f9c)
    for(let j=1;j<=2;j++)b.panel(x,y+j*(spring-y)/3,z+.096,2*r,.124,0xb2bbae)
    b.box(x,spring+r+frame*.43,z+.137,.713,frame+.227,.227,ivory)
  }else b.panel(x,(spring+y)*.5,z+.082,.084,h-r,ivory)
}
function door(b:Batch,x:number,z:number,w:number,h:number,frame:number,full:boolean){
  b.box(x,h/2,z,w,h,.275,iron,.079)
  const n=Math.round(w/1.63)
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*w/n
    b.panel(u,h*.514,z+.172,w/n-.147,h*.907,window,(i%4===1)?.47:.153)
    if(!full)continue
    b.panel(u+w/n*.5,h*.502,z+.194,.097,h*.967,silver)
    b.panel(u,h*.655,z+.182,w/n-.116,.081,frame)
    b.panel(u,h*.302,z+.182,w/n-.115,.077,ivory)
    b.panel(u+w/n*.287,h*.34,z+.198,.082,.612,frame)
  }
}

// The gable ends face the arriving train. Continue the facade's window
// rhythm and sill heights around the corner, clear of the bicycle racks.
function endWalls(st:Station,b:Batch){
  const dk=st.code==='DKD',hh=st.code==='DHH',z=dk?25.671:hh?25.544:25.361
  for(const k of [-1,1])b.at(k*38.917,0,z,-k*pi/2,()=>{
    const trim=dk?0xddc8a1:hh?ivory:0xe5bc8a
    for(const x of [-3.241,0,3.241]){
      if(!dk)frontArch(b,x,.782,.056,1.118,hh?4.315:5.971,.215,trim,true,.177)
      for(const h of dk?[2.474,6.076,9.678]:hh?[6.881,10.428]:[8.143]){
        const height=dk?2.366:hh?2.517:1.424
        b.panel(x,h,.049,1.613,height,window,x?.135:.243)
        b.panel(x,h,.078,.094,height,silver)
        b.box(x,h-height*.5,.063,1.837,.135,.174,trim)
      }
    }
    for(const h of dk?[4.518,8.14,11.881]:hh?[5.269,8.554,12.37]:[5.292,7.203,9.433])
      b.box(0,h,.062,dk?11.206:hh?11.53:10.898,.16,.214,trim)
  })
}

// Barrel in a local X-aligned frame. Düsseldorf rotates the entire
// construction by 90 degrees, with four adjoining transverse vaults.
function vault(b:Batch,gl:Batch|undefined,len:number,r:number,h:number,lift:number,steel:number){
  const n=gl?14:8,t=gl?Math.round(len/6.57):3
  const q=(x:number,j:number,dh=0):Pt=>{
    const k=j*2/n-1
    return [x,h+lift*(1-k*k)+dh,r*k]
  }
  const half=len/2
  for(let j=0;j<n;j++){
    const opaque=!gl||j===0||j===n-1
    const skin=opaque?b:gl
    skin.face(q(-half,j),q(-half,j+1),q(half,j+1),q(half,j),opaque?(gl?steel:0x7e9da2):0x8cc5d0)
    if(gl)b.beam(q(-half,j),q(half,j),.092,silver)
  }
  for(let i=0;i<=t;i++){
    const x=(i/t-.5)*len,end=i===0||i===t
    if(!gl&&!end)continue
    for(let j=0;j<n;j++){
      const a=q(x,j),c=q(x,j+1)
      b.beam(a,c,.183,steel)
      if(gl&&end){
        gl.face(a,c,[x,h,c[2]],[x,h,a[2]],0x8fbdc8)
        if(j%2===1)b.beam(a,[x,h,a[2]],.091,steel)
      }
      if(gl&&i%2===0){
        b.beam(q(x,j,-.596),q(x,j+1,-.596),.118,steel)
        b.beam(q(x,j,-.596),c,.083,steel)
      }
    }
    b.box(x,h,0,.253,.306,2*r+.213,steel)
    if(gl&&!end)b.box(x,h-.166,0,.158,.068,2*r-1.26,ivory,.541)
  }
}
function trainShed(st:Station,b:Batch,gl?:Batch){
  const transverse=st.code==='DKD',steel=transverse?0x74858b:0x436865
  const mid=st.forecourt*.5,high=st.y+9.311,span=transverse?43.246:47.277,r=18.879+mid
  if(transverse){
    for(const k of [-3,-1,1,3]){
      const x=k*span/4,build=()=>vault(b,gl,2*r,span/4,high,4.193,steel)
      b.at(x,0,mid,pi/2,()=>gl?gl.at(x,0,mid,pi/2,build):build())
    }
    for(let j=-2;j<=2;j++){
      const x=span*j/2
      b.box(x,high-.423,mid,.492,.854,2*r+.12,steel)
      const bays=Math.floor(r/3.294)
      if(gl)for(let i=-bays;i<=bays;i++)b.beam([x,high-.88,mid+i*3.294-1.55],[x,high-.143,mid+i*3.294+1.55],.166,silver)
      for(let v=19.73;v<st.forecourt;v+=39.46){
        b.box(x,(high+st.ground)/2,v,.513,high-st.ground,.62,steel)
        for(const k of [-1,1])b.beam([x,high-3.391,v],[x,high-.664,v+k*3.615],.299,steel)
      }
    }
  }else{
    const rise=10.594+mid*.227
    const build=()=>vault(b,gl,span*2,r,high,rise,steel)
    b.at(0,0,mid,0,()=>gl?gl.at(0,0,mid,0,build):build())
    // Ridge lantern and the continuous tie rods are visible at a distance.
    b.box(0,high+rise+.336,mid,2*span,.92,3.245,0x5e8076)
    b.box(0,high+rise+.87,mid,2*span+.25,.191,3.621,0x456058)
    if(gl)for(let i=-10;i<=10;i++)for(const k of [-1,1])
      b.panel(i*4.413,high+rise+.349,mid+k*1.648,3.96,.617,window,.243)
  }
  for(const k of [-1,1]){
    const z=mid+k*r,w=span*2,h=high-st.y+.42
    b.box(0,high-.31,z,w,.748,.431,steel)
    b.box(0,st.y+.528,z,w,1.956,.366,steel)
    const count=transverse?12:14
    for(let j=0;j<=count;j++){
      const x=(j/count-.5)*w
      b.box(x,high-h*.5,z,.287,h,.353,steel)
      if(gl&&!transverse)b.beam([x,high-3.171,z],[x,high-.264,z-k*2.451],.166,steel)
    }
    if(gl){
      gl.panel(0,high-h*.5,z,w,h,0x85a9b2)
      b.box(0,high-3.778,z,w,.178,.271,steel)
    }
  }
}

// In Hannover the tracks remain open to the sky between platform roofs.
// Place each support on the centre line, clear of gates and the display cases.
function hannoverCanopies(st:Station,b:Batch,gl?:Batch){
  const y=st.y+6.321
  for(const q of st.groups)for(const at of islands(q)){
    const z=q.annex+at
    const a=z>0?-38.817:-43.36,c=42.183,len=c-a,x=(a+c)/2
    b.box(x,y,z,len,.243,.728,iron)
    for(const k of [-1,1]){
      const point=(u:number,d:number):Pt=>[u,y+.166*d,z+k*d]
      const slope=(p:number,q:number,col:number,skin=b)=>skin.face(point(a,p),point(c,p),point(c,q),point(a,q),col)
      slope(.327,1.486,0xa9b5b3)
      slope(1.486,2.44,0x9dbfc5,gl)
      b.box(x,y+.346,z+k*2.443,len,.362,.221,0x406776)
      if(gl)b.box(x,y+.14,z+k*1.235,len-.4,.091,.129,ivory,.473)
    }
    for(const u of [-38.242,-10.332,10.332,38.256]){
      b.box(u,st.y+3.665,z,.237,5.323,.312,0x335c69)
      for(const k of [-1,1])b.beam([u,y-1.28,z],[u,y+.221,z+k*2.364],.142,iron)
    }
    if(gl)for(let j=0;j<=21;j+=q===st?1:3)for(const k of [-1,1]){
      const u=a+j*len/21
      b.beam([u,y+.04,z],[u,y+.421,z+k*2.457],.089,silver)
    }
  }
}

function duesseldorf(b:Batch,y:number,s?:Signage){
  const wall=0x904a37,head=0xad6947,band=0xddc8a1,full=!!s
  cornice(b,0,25.671,77.698,11.184,12.536,wall,slate)
  for(const k of [-1,1])b.at(0,0,25.671+k*5.616,k>0?0:pi,()=>{
    for(let i=-12;i<=12;i++){
      const x=i*3.026
      if(k>0&&x> -19&&x<7.7)continue
      for(let j=0;j<3;j++){
        const a=2.474+j*3.602
        b.panel(x,a,.057,1.634,2.366,window,(i*j+7)%4?.102:.374)
        if(full){
          b.panel(x,a,.078,.084,2.318,silver)
          b.panel(x,a+.466,.087,1.692,.093,silver)
          b.box(x,a-1.215,.092,1.857,.125,.17,band)
        }
      }
    }
    for(const h of [4.518,8.14,11.881])b.box(0,h,.055,77.653,.133,.168,band)
  })
  // The former water tower is on the south end of Konrad-Adenauer-Platz.
  const tower=25.618,z=33.072
  cornice(b,tower,26.473,9.218,13.198,27.357,0x9f523a,slate)
  b.box(tower,27.892,26.432,8.089,.816,12.281,wall)
  b.box(tower,28.422,26.432,8.424,.248,12.505,band)
  for(const k of [-1,1]){
    const x=tower+4.612*k
    b.box(x,13.651,z,.556,27.592,.562,wall)
    for(let i=0;i<6;i++){
      b.panel(tower+k*2.996,6.696+i*2.121,z+.056,.727,1.033,window,i%3?.058:.22)
      b.at(x,0,23.558,-k*pi/2,()=>b.panel(0,14.51+i*1.98,.022,2.538,.814,window,.16))
      if(full)b.panel(tower+k*2.446,14.51+i*1.98,19.801,1.815,.808,window,.16)
    }
    if(full)b.box(x,19.977,26.438,.168,.241,13.31,band)
  }
  b.box(tower,19.977,z+.045,9.71,.241,.376,band)
  b.box(tower,23.57,z+.082,6.333,6.318,.225,0xb87650)
  b.box(tower,3.874,z+.167,6.246,6.675,.376,0x663a2c)
  door(b,tower,z+.344,5.195,5.703,silver,full)
  // A deep reveal around the unusually tall gridded entrance windows.
  cornice(b,-6.54,26.255,27.323,12.614,13.828,head,iron)
  b.panel(-6.54,8.301,32.617,25.361,8.174,window,.158)
  door(b,-6.54,32.643,25.481,3.944,silver,full)
  for(let i=-4;i<=4;i++){
    const x=-6.54+i*3.108
    b.box(x,8.296,32.794,.423,8.26,.468,band)
    if(i===4||!full)continue
    for(let j=1;j<=2;j++)b.panel(x+j*1.036,8.289,32.667,.097,8.103,silver)
  }
  for(let i=0;i<6;i++)b.box(-6.54,4.82+i*1.364,32.696,25.328,.102,.074,silver)
  b.box(-6.54,4.115,33.776,28.2,.413,3.243,band)
  b.box(-6.54,4.195,35.445,28.204,.415,.169,iron)
  b.box(-6.54,3.893,34.833,26.652,.087,.279,ivory,.69)
  if(!s)return
  s.clock(s.p,-tower,y+23.57,-33.338,5.647,pi)
  s.clock(s.p,-tower-4.699,y+23.57,-27.782,5.445,pi/2)
  s.badge(s.p,-tower,y+10.147,-33.261,4.409,pi)
  s.badge(s.p,-.33,y+13.826,-33.125,2.749,pi)
  b.box(-8.801,13.826,32.774,14.961,1.388,.254,iron)
  s.lettering(s.p,'Düsseldorf Hauptbahnhof',8.801,y+13.868,-33.021,14.72,1.727,pi)
}
function pavilion(b:Batch,x:number,w:number,base:number,full:boolean){
  const wall=0xe2bb85
  cornice(b,x,25.544,w,11.443,base,wall,slate)
  b.extrudeX(x-w/2-.222,x+w/2+.222,[[base,31.516],[base+2.717,27.331],[base+2.717,23.766],[base,19.571]],0x62686a)
  for(const k of [-1,1])b.at(x,0,25.544+k*5.764,k>0?0:pi,()=>{
    for(const u of [-2.885,0,2.885]){
      frontArch(b,u,.641,.06,1.043,4.456,.243,ivory,full)
      for(const y of [6.881,10.428]){
        b.panel(u,y,.062,1.721,2.517,window,u?.136:.284)
        if(full)b.panel(u,y,.083,.083,2.529,ivory)
      }
      if(full){
        b.box(u,base+.842,-1.579,1.349,1.371,2.737,sand)
        b.panel(u,base+.878,-.184,1.032,.946,window,.218)
        b.box(u,base+1.519,-1.437,1.597,.169,2.839,iron)
      }
    }
    for(const y of [5.269,8.554,12.37])b.box(0,y,.142,w+.366,.212,.392,ivory)
    for(const r of [-1,1])b.box(r*(w*.5-.212),base/2,.143,.525,base,.386,sand)
  })
}

function hannover(b:Batch,y:number,s?:Signage){
  const full=!!s,wall=0xe1b67d
  for(const k of [-1,1]){
    cornice(b,k*22.006,24.936,20.756,10.194,10.486,wall,slate)
    pavilion(b,k*33.832,10.117,13.047,full)
    for(const dir of [-1,1])b.at(k*20.971,0,24.936+dir*5.128,dir>0?0:pi,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*3.364
        frontArch(b,x,.347,.048,1.172,4.459,.271,ivory,full,.195)
        frontArch(b,x,5.584,.049,1.036,3.881,.222,sand,full,i%2?.048:.233)
        if(full)b.box(x+1.661,5.39,.128,.294,9.887,.227,0xcda675)
      }
      b.box(0,5.16,.119,17.197,.178,.351,ivory)
    })
  }
  cornice(b,0,25.491,24.134,11.881,15.312,0xd6a76d,slate)
  b.extrudeX(-12.163,12.163,[[15.4,31.686],[17.05,28.405],[17.05,22.452],[15.4,19.247]],0x687875)
  for(const k of [-1,1])b.at(0,0,25.491+k*5.987,k>0?0:pi,()=>{
    for(let j=-1;j<=1;j++){
      const x=j*7.518
      frontArch(b,x,.554,.062,3.231,11.366,.468,ivory,full,.274)
      door(b,x,.266,6.396,3.547,bronze,full)
    }
    for(let j=-3;j<=3;j+=2){
      const x=j*3.759
      b.box(x,6.232,.234,.776,12.283,.494,sand)
      b.box(x,1.089,.321,1.069,2.044,.638,ivory)
      b.box(x,8.143,.297,1.266,.512,.682,ivory)
    }
    b.box(0,12.437,.215,24.752,.369,.612,ivory)
    for(let j=-5;j<=5;j++)if(Math.abs(j)>1)b.panel(j*2.074,13.716,.084,1.249,1.34,window,.132)
    b.box(0,14.449,.154,5.347,4.737,.449,wall)
    b.box(0,16.817,.148,5.894,.325,.626,ivory)
  })
  for(const k of [-1,1]){
    // Glazed entrance canopy along the square. The ends extend beyond
    // the central arches and rest on a pair of braced colonnades.
    for(let i=0;i<6;i++){
      const x=k*(2.036+i*4.027)
      b.box(x,4.201,32.667,4.031,.161,3.227,0x799a9f)
      b.box(x,4.318,32.667,.109,.156,3.244,iron)
    }
    for(const x of [12.643,18.024,23.66]){
      b.box(k*x,2.126,33.275,.171,3.918,.164,bronze)
      b.box(k*x,4.056,32.043,.188,.153,4.418,iron)
      if(full)b.beam([k*x,3.183,33.281],[k*x,4.039,32.166],.129,iron)
    }
    if(full)b.at(k*12.156,0,25.49,-k*pi/2,()=>{
      for(let j=-2;j<=2;j++)b.panel(j*2.075,13.715,.064,1.249,1.34,window,.153)
      b.box(0,12.437,.055,12.131,.341,.212,ivory)
    })
  }
  if(!s)return
  for(const k of [-1,1])b.box(k*.839,17.506,31.872,.113,1.274,.117,iron)
  s.clock(s.p,0,y+14.596,-31.96,3.614,pi)
  s.badge(s.p,0,y+17.989,-31.987,2.79,pi)
  s.lettering(s.p,'HANNOVER HBF',0,y+5.335,-34.218,12.032,1.374,pi)
  b.box(0,5.286,34.102,12.446,1.373,.154,iron)
}

// Paired civic emblems on the towers frame Bremen's three tall windows.
function escutcheon(b:Batch,x:number,h:number,z:number,k:number){
  const wall=0xad472e
  b.panel(x,h,z,.98,1.168,ivory)
  b.panel(x,h,z+.026,.843,1.03,wall)
  b.face([x-.429,h-.513,z+.026],[x,h-.82,z+.026],[x+.429,h-.513,z+.026],null,wall)
  if(k===1){
    b.beam([x-.277,h-.395,z+.073],[x+.217,h+.243,z+.073],.13,ivory)
    b.panel(x-.116,h-.34,z+.112,.318,.184,ivory)
    b.panel(x+.218,h+.224,z+.078,.318,.322,ivory)
  }else for(const u of [-.252,0,.252])b.panel(x+u,h-.031,z+.065,.155,u?.522:.881,ivory)
}
function bremen(b:Batch,y:number,s?:Signage){
  const full=!!s,brown=0x994633,trim=0xe5bc8a,tower=0x9f513c
  for(const k of [-1,1]){
    const x=k*27.506
    cornice(b,x,25.361,22.673,10.75,10.186,red,0x44605b)
    b.extrudeX(x-11.506,x+11.506,[[10.327,30.937],[12.508,27.719],[12.508,22.796],[10.327,19.762]],bronze)
    for(const dir of [-1,1])b.at(x,0,25.361+dir*5.406,dir>0?0:pi,()=>{
      for(let j=-2;j<=2;j++){
        frontArch(b,j*4.136,.591,.068,1.469,6.232,.242,trim,full,.162)
        if(full){
          b.panel(j*4.136,8.143,.064,1.147,1.424,window,.128)
          for(const u of [-1,1])b.panel(j*4.136+u*.946,8.143,.079,.438,1.424,brown)
        }
      }
      for(const v of [.826,3.26,5.292,7.203,9.433])b.box(0,v,.087,22.771,.13,.249,trim)
    })
    // Tall, narrow piers with green copper caps and figures.
    const u=k*14.97
    cornice(b,u,26.968,5.196,13.426,19.658,tower,bronze)
    for(const h of [5.269,12.117,16.493,18.915])b.box(u,h,27.37,5.59,.279,13.145,trim)
    for(const j of [-1,1]){
      const v=u+j*2.138
      b.box(v,9.982,33.836,.449,19.198,.446,0xc76c48)
      if(full)escutcheon(b,u+j*.862,14.357,33.756,j===k?1:0)
      b.cylinder(v,20.306,33.364,.377,1.413,trim,.158,8)
      b.orb(v,21.143,33.364,.234,.314,.234,ivory,6,3)
    }
    b.at(u,0,26.929,pi/4,()=>b.cylinder(0,21.44,0,3.961,3.452,bronze,.718,4))
    b.box(u,20.026,26.968,4.188,.51,12.589,0x425e5b)
    if(full)b.at(u+k*2.661,0,26.968,-k*pi/2,()=>{
      for(const x of [-4.241,-1.417,1.417,4.241]){
        frontArch(b,x,12.716,.057,.754,2.987,.182,trim,true,.173)
        b.panel(x,17.655,.093,1.241,1.149,brown)
        b.panel(x,17.655,.114,.517,.861,trim)
      }
    })
    frontArch(b,u,6.661,33.75,1.125,4.863,.279,trim,full,.197)
    b.box(u,17.654,33.722,2.545,1.476,.177,brown)
    for(const dir of [-1,1])b.box(u+dir*.412,17.625,33.829,.485,1.117,.073,trim)
  }
  cornice(b,0,26.136,25.059,12.539,17.668,red,bronze)
  for(const side of [-1,1])b.at(0,0,26.136+side*6.285,side>0?0:pi,()=>{
    for(const i of [-1,0,1]){
      const x=i*8.083
      frontArch(b,x,4.677,.077,3.417,10.542,.427,trim,full,.236)
      door(b,x,.222,6.848,4.052,trim,full)
    }
    for(const h of [4.262,11.522,16.134,17.514])b.box(0,h,.187,25.474,.245,.519,trim)
    for(let i=-10;i<=10;i++)b.box(i*1.176,16.833,.208,.49,.638,.378,brown)
    for(const k of [-1,1]){
      b.box(k*4.014,6.291,.229,.753,11.595,.514,brown)
      b.box(k*4.014,11.516,.236,1.09,.471,.643,trim)
      b.box(k*4.014,1.499,.297,1.186,2.94,.597,trim)
    }
  })
  b.box(0,4.215,33.934,24.973,.218,3.121,bronze)
  b.box(0,4.098,35.286,24.761,.108,.153,ivory,.604)
  if(!s)return
  s.clock(s.p,0,y+11.321,-32.899,4.306,pi)
  s.lettering(s.p,'BREMEN',0,y+5.062,-35.374,8.593,1.244,pi)
  b.box(0,5.011,35.263,9.168,1.344,.136,iron)
  s.badge(s.p,0,y+18.819,-32.693,2.94,pi)
}

// Ernst-August-Platz. A separate bronze silhouette on the stepped plinth
// stays readable from the train roof without moving the street or rails.
function equestrian(b:Batch,x:number,z:number,full:boolean){
  const patina=0x41564b
  b.at(x,0,z,.24,()=>{
    for(const [h,w,d,y,c] of [[.291,5.364,3.562,.289,0x9a8776],[.297,4.849,3.119,.566,0x7c6958],[1.693,4.16,2.299,1.52,0x8e6657],[.318,4.769,2.672,2.513,0x9f8d79]])
      b.box(0,y,0,w,h,d,c)
    b.box(0,1.465,1.181,2.334,.713,.064,0x5c5445)
    const h=4.388
    b.orb(0,h,0,1.544,.621,.498,patina,9,5)
    b.beam([1,h-.152,0],[1.471,h+1.171,0],.755,patina,.626)
    b.beam([1.411,h+1.202,0],[2.124,h+.793,0],.461,patina,.478)
    for(const k of [-1,1]){
      b.beam([-1.06,h,k*.261],[-1.244,h-.924,k*.343],.284,patina)
      b.beam([-1.244,h-.924,k*.343],[-1.112+k*.289,2.627,k*.38],.171,patina)
      b.beam([.867,h-.176,k*.272],[1.211,h-.877,k*.371],.244,patina)
      b.beam([1.211,h-.877,k*.371],[1.175-k*.227,2.627,k*.38],.159,patina)
      b.beam([0,h+.67,k*.243],[.409,h-.248,k*.566],.231,patina)
      if(full)b.beam([0,h+1.391,.231*k],[.824,h+1.057,k*.243],.166,patina)
    }
    b.beam([-1.322,h+.258,0],[-1.94,h-1.211,0],.298,patina)
    b.cylinder(-.061,h+.957,0,.454,1.122,patina,.374,8)
    b.orb(-.074,h+1.829,0,.306,.389,.282,patina,7,4)
    b.cylinder(-.096,h+2.087,0,.442,.157,patina,.342,7)
    b.box(-.082,h+2.258,0,.506,.214,.587,patina)
  })
}

export function forecourtPlot(st:Station,x:number){
  if(!northernHall(st))return false
  return Math.abs(x)<18||st.code==='DKD'&&x> -31&&x< -21||st.code==='DHH'&&x>24&&x<34
}
function forecourt(st:Station,b:Batch,p?:Props){
  const han=st.code==='DHH',bremen=st.code==='DHB'
  const y=st.ground,x=bremen?1.677:han?8.659:-5.305,w=bremen?41.857:55.821
  const tile=han?0xc7ae93:bremen?0xc2b39b:0xb7b6ad
  b.box(x,y-.113,-70.243,w,.566,38.718,tile,0,false)
  b.box(0,y-.059,-35.176,78.043,.436,6.967,tile,0,false)
  for(const k of [-1,1]){
    const u=x+k*(w*.5-4.592)
    b.slab(u,y+.194,-70.26,6.226,31.991,0xb49e87)
    for(const v of [-57.181,-68.744,-80.189]){
      b.box(u,y+.339,v,4.687,.425,7.91,0xada490)
      b.slab(u,y+.563,v,4.295,7.553,0x7f9452)
      if(p){
        p.tree(u,y+.556,v-1.269,7.269,k<0&&v< -72?'pink':'park')
        p.lamp(u-k*2.947,y+.182,v+3.226)
        b.box(u-k*2.478,y+.691,v+1.721,.524,.163,2.488,0x87563c)
        b.box(u-k*2.201,y+.936,v+1.721,.124,.537,2.469,iron)
      }else b.orb(u,y+4.486,v-1.269,2.225,2.992,2.284,0x689356,6,4)
    }
  }
  for(let i=-3;i<=3;i++)b.slab(i*.719,y+.179,-44.751,.398,5.507,ivory)
  if(han){
    b.cylinder(0,y+.157,-67.549,7.236,.119,0xbc9276,7.24,24)
    b.cylinder(0,y+.206,-67.549,6.495,.072,0xdac6a4,6.51,24)
    b.at(0,y+.113,0,0,()=>equestrian(b,0,-67.549,!!p))
  }
  // The two wider squares have a planted waiting area on their open side.
  if(!bremen){
    const a=han?18.273:-18.567
    for(const v of [-62.81,-78.17]){
      b.cylinder(a,y+.429,v,2.782,.529,0x988976,2.836,12)
      b.cylinder(a,y+.676,v,2.926,.169,0xe0cfab,2.926,12)
      b.cylinder(a,y+.745,v,2.217,.091,0x8ba14e,2.164,12)
      if(p){
        p.tree(a,y+.748,v,5.567,han?'park':'pink')
        p.person(a+(han?-3.397:3.417),y+.19,v-1.921,1.254)
      }else b.orb(a,y+4.368,v,1.833,2.476,1.817,0x769f56,6,3)
    }
  }
  if(!p)return
  for(let j=-5;j<=5;j++){
    const z=-70.221+j*3.413
    if(han&&Math.abs(z+67.549)<8)continue
    b.slab(x,y+.186,z,w-16.582,.158,ivory)
  }
  for(const k of [-1,1]){
    for(const u of [3.117,7.718])b.slab(u*k,y+.185,-70.218,.156,38.461,ivory)
    for(const d of [0,1]){
      const u=k*(10.644+d*11.738)
      p.lamp(u,y+.194,-37.291)
      p.person(u+k*.717,y+.193,-36.682,k*.747)
      p.person(u+1.747*k,y+.191,-35.91,k*2.773)
    }
    for(let i=0;i<6;i++){
      p.person(k*(4.881+Math.cos(i*21+k)*.926),y+.192,-54.814-i*5.76+Math.cos(i*13.516)*1.426,i*1.381)
    }
  }
  // Canopies face the centre of the square. Keep the view through the
  // middle free, including the path towards the Hannover statue.
  if(!han)for(const k of [-1,1]){
    const u=(bremen?1.677:0)+k*(bremen?9.076:9.452),v=bremen?-70.271:-72.139
    for(const a of [-1,1]){
      b.box(u,y+1.671,v+4.758*a,.134,2.989,.155,iron)
      b.beam([u,y+2.368,v+4.758*a],[u+k*1.487,y+3.022,v+4.758*a],.095,iron)
    }
    b.box(u,y+3.19,v,3.67,.221,11.398,bremen?bronze:iron)
    b.box(u,y+3.047,v,.128,.109,10.974,ivory,.629)
    b.box(u,y+.616,v,.602,.189,6.816,0x865232)
    b.box(u,y+.946,v,.168,.482,6.804,iron)
  }
}
export function northernStation(st:Station,b:Batch,s?:Signage){
  const y=st.ground
  if(st.code==='DHH')hannoverCanopies(st,b,s?.gl)
  else trainShed(st,b,s?.gl)
  b.at(0,y,0,pi,()=>{
    if(st.code==='DHH')hannover(b,y,s)
    else if(st.code==='DHB')bremen(b,y,s)
    else duesseldorf(b,y,s)
    if(s)endWalls(st,b)
  })
  forecourt(st,b,s?.p)
}
