import type {Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'
import {bicycle,person,type Props} from './props.ts'
import {sign} from './hubDetails.ts'

const pi=Math.PI,steel=0x627b83,white=0xf5f6f1,alloy=0xabbec3,ink=0x192935
const aqua=0x76b8ca,red=0xbd4235,blue=0x346497,night=0xffefd5,yellow=0xffba22
const track=-42.968

// Stationary RandstadRail display on the existing elevated tram stop.
// The line is scenery only. No passenger or dispatch service is created.
function citadis(b:Batch,p:Props,y:number){
  const start=-1.934
  b.at(track,y,start,pi/2,()=>{
    for(let i=-1;i<=1;i++){
      const x=i*7.92
      b.box(x,.284,0,7.433,.342,1.853,ink)
      b.box(x,1.421,0,7.661,2.271,2.334,white)
      b.box(x,2.624,0,7.673,.201,2.227,white)
      b.box(x,2.865,0,4.378,.325,1.856,steel)
      for(const k of [-1,1]){
        const v=k*1.179
        b.box(x,.592,v,7.654,.598,.034,blue)
        b.box(x,1.827,v,7.666,1.267,.037,0x293e4b)
        for(let j=-2;j<=2;j++){
          const u=x+1.477*j
          if(i&&j===-i||!i&&j===1){
            b.panel(u,1.426,v*1.025,1.398,2.092,ink)
            for(const s of [-1,1]){
              b.panel(u+s*.349,1.641,v*1.033,.585,1.511,0x6d9bac,.462)
              b.panel(u+s*.093,1.124,v*1.041,.059,.675,alloy)
            }
            b.box(u,.386,v*1.041,1.369,.072,.105,yellow)
          }else{
            b.panel(u,1.829,v*1.023,1.374,1.102,0x4c7586,.423+(j%2)*.136)
            b.panel(u,2.104,v*1.032,1.398,.047,ink)
          }
        }
        for(const v of [-1,1])b.ring(x+v*2.494,.294,k*.836,.289,.269,ink,10)
      }
    }
    for(const k of [-1,1]){
      for(let j=-1;j<=1;j++)b.box(k*3.96+.085*j,1.519,0,.086,2.249,j?2.212:2.137,j?steel:ink)
      // Light-blue cheeks wrap a raked black windscreen.
      b.at(11.738*k,0,0,k===1?-pi/2:pi/2,()=>{
        b.box(0,.637,.436,2.218,.582,.975,blue)
        b.box(0,1.721,.202,2.119,1.814,.582,ink)
        b.face([-.974,.903,.932],[.974,.903,.932],[.945,2.614,.481],[-.945,2.614,.481],0x263946,.087)
        for(const s of [-1,1]){
          b.beam([s*1.004,.782,.907],[s*.986,2.671,.447],.153,white)
          b.face([s*1.152,.939,-.026],[s*1.073,.939,.919],[s*1.029,2.601,.463],[s*1.152,2.584,-.026],aqua)
          b.box(s*.771,.757,.931,.264,.146,.069,k>0?night:0xeb252c,-1.197)
        }
        b.beam([-.599,1.035,.914],[.476,1.297,.859],.034,steel)
        b.box(0,2.617,.239,2.116,.199,.531,white)
        b.box(0,.321,.768,.646,.177,.391,ink)
      })
    }
    b.beam([-1.435,3.021,0],[.317,3.683,0],.083,ink)
    for(const k of [-1,1])b.beam([.317,3.683,0],[-1.118,4.737,k*.518],.068,steel)
    b.box(-1.118,4.733,0,.171,.077,1.613,ink)
  })
  for(const k of [-1,1])sign(b,p,'4  De Uithof',track,y+2.347,start+k*12.369,1.73,.373,k>0?0:pi,ink,'#ffd556')
}

function transfer(st:Station,b:Batch,g:Batch,p:Props){
  const bottom=st.y+1.046,top=st.y+8.493,depth=top-bottom
  const first=-28.555,last=-38.132,n=34,step=(last-first)/n
  for(const k of [-1,1]){
    // Keep both stairways outside the bench, lighting and pedestrian
    // strips on the furthest islands. The gap in the bridge rail is real.
    const v=k*17.293+(k>0?st.forecourt:0)
    b.beam([first,bottom-.11,v],[last,top-.11,v],.343,steel,1.471)
    for(let i=0;i<n;i++){
      const x=first+step*i,h=bottom+depth*(i+1)/n
      b.box(x+step*.5,h-depth/(2*n),v,-step+.009,depth/n,1.417,alloy)
      b.slab(x-.033,h+.006,v,.056,1.417,white)
    }
    for(const s of [-1,1]){
      const z=v+s*.742
      b.beam([first,bottom+.182,z],[last,top+.182,z],.465,white,.089)
      b.beam([first,bottom+.963,z],[last,top+.963,z],.081,ink)
      g.face([first,bottom+.36,z],[last,top+.36,z],[last,top+.967,z],[first,bottom+.967,z],aqua)
    }
    b.box(-39.57,top-.223,v,3.102,.446,2.969,0xc7c3b9)
    b.box(-33.689,bottom+1.839,v,.477,3.689,.549,alloy)
    b.box(-38.41,bottom+3.089,v,.478,6.184,.618,alloy)
    b.box(-31.787,bottom+5.487,v,2.778,.083,.172,night,-.684)
    for(const s of [-1,1])b.box(-31.767+s*1.114,bottom+10.949,v,.076,10.943,.074,alloy)
    sign(b,p,'Tram   ↗',-31.749,bottom+5.019,v,2.782,.777,-pi/2)
  }
}

function tramDeck(st:Station,b:Batch,g:Batch,p:Props){
  const y=st.y+8.147,walk=st.y+8.493,w=st.forecourt
  citadis(b,p,y)
  b.box(track,y+4.762,-8.34+w*.5,.051,.056,148.139+w,steel)
  for(const k of [-1,1]){
    const x=track+k*3.011
    b.box(x,walk-.223,-1.959+w*.5,3.132,.453,37.094+w,0xc7c3b9)
    b.slab(track+1.559*k,walk+.013,-1.951+w*.5,.206,37.079+w,white)
    b.slab(track+1.887*k,walk+.019,-1.951+w*.5,.078,37.089+w,0xfdc652)
    const ends=k===1?[[-24.88,-18.168],[-16.426,16.426+w],[18.168+w,20.931+w]]:[[-24.88,20.931+w]]
    for(const [a,c] of ends){
      const z=(a+c)*.5
      b.box(track+4.621*k,y+.593,z,.173,1.193,c-a,white)
      b.box(track+4.621*k,y+1.236,z,.166,.146,c-a,red)
    }
    for(const z of w?[-12.617,6.123,26.85,46.3]:[-12.617,6.123]){
      for(const s of [-1,1]){
        b.box(x+1.041*k,walk+1.514,z+s*2.041,.095,3.019,.088,steel)
        b.box(x+.149*k,walk+2.528,z+s*2.041,1.865,.082,.123,white)
      }
      b.box(x+1.034*k,walk+2.867,z,.141,.816,5.237,red)
      sign(b,p,'Centraal Station',x+.938*k,walk+2.876,z,5.055,.709,k*pi/2,red)
      sign(b,p,'RandstadRail',x+1.137*k,walk+2.876,z,5.055,.709,-k*pi/2,red)
      b.box(x+1.032*k,walk+2.374,z,.178,.081,4.112,night,-.798)
    }
    for(let i=0;i<(w?27:12);i++){
      const z=-14.319+i*2.535
      if((i+k)%5===0)continue
      p.place('local'+i%7,()=>person(i%7),x+(i%3-1)*.493,walk+.011,z+.478*Math.cos(i), (k>0?pi:0)+.241*Math.sin(i))
    }
    for(const z of w?[-7.019,7.019,w-7.019,w+7.019]:[-7.019,7.019]){
      b.box(x,st.y+4.163,z,.535,6.266,.569,alloy)
      for(const s of [-1,1])b.beam([x,st.y+5.342,z],[x,st.y+7.349,z+s*1.957],.298,white)
    }
    for(let z=-18;z<=14+w+.6;z+=8)b.box(x,st.y+7.225,z,.209,.135,6.652,night,-.815)
    for(const z of [-76,-58,-38,29+w,46+w,61+w]){
      b.box(track+3.069*k,y+2.528,z,.145,5.241,.139,steel)
      b.beam([track+3.069*k,y+3.731,z],[track+1.467*k,y+4.81,z],.086,alloy)
      b.box(track+1.547*k,y+4.846,z,3.147,.132,.128,steel)
    }
  }
  for(const z of w?[-18.841,15.477,32.441,w+15.477]:[-18.841,15.477]){
    for(const k of [-1,1])b.box(track+k*3.922,y+2.413,z,.115,4.879,.113,steel)
    b.box(track,y+4.838,z,7.956,.139,.132,steel)
  }
  for(const z of [-38.24,20.337+w]){
    const base=st.ground+.111
    b.box(track,base+5.019,z,1.124,10.039,1.349,alloy)
    for(const k of [-1,1]){
      b.beam([track,base+7.236,z],[track+k*2.797,base+11.284,z],.681,white,.864)
      b.beam([track,base+8.092,z],[track,base+11.284,z+k*3.441],.557,alloy,.834)
    }
    b.box(track,base+11.075,z,6.63,.56,1.203,steel)
  }
  transfer(st,b,g,p)
}

function passage(st:Station,b:Batch,g:Batch,p:Props){
  const y=st.ground+.147,h=st.y+1.072,extra=st.forecourt,centre=extra/2
  // West face beneath the terminal: street doors and a mezzanine behind
  // the tall curtain wall. The concourse continues behind all buffers.
  if(extra){
    // Continue the common concourse between the two independent fans.
    b.box(-51.191,h*.5-.1,centre,4.34,h-.15,extra-37.21,0x988d7e)
    b.box(-51.191,h-.112,centre,4.348,.178,extra-37.286,0xd5cdbb)
    for(const side of [-1,1]){
      const z=centre+side*10.88
      b.box(-52.55,h+4.981,z,.414,.184,10.334,blue)
      sign(b,p,side===1?'Sporen  7 – 12   →':'←   Sporen  1 – 6',-52.31,h+4.073,z,10.248,1.468,-pi/2,0x163e69)
      for(const i of [-1,1])b.box(-52.53,h+10.693,z+i*4.03,.09,11.493,.092,steel)
    }
  }
  b.box(-53.936,h-.147,centre,1.264,.287,37.07+extra,0xc8c4b9)
  b.box(-54.983,y+4.266,centre,2.727,.281,37.219+extra,white)
  b.box(-56.179,y+4.093,centre,.143,.105,36.977+extra,night,-.944)
  b.at(-54.654,y,centre,pi/2,()=>{
    const n=extra?11:5
    for(let i=-n;i<=n;i++){
      const x=3.277*i
      b.box(x,2.062,.071,3.216,4.079,.16,steel)
      for(const k of [-1,1]){
        b.panel(x+k*.789,1.984,.171,1.491,3.841,0x507283,.327)
        b.box(x+k*.139,1.264,.246,.053,1.018,.068,alloy)
      }
      b.panel(x,2.873,.226,3.051,.107,yellow)
    }
    b.box(0,9.462,.843,34.862+extra,.352,.389,alloy)
    b.box(0,9.252,.838,34.239+extra,.122,.199,night,-.779)
    const posts=extra?7:3
    for(let i=-posts;i<=posts;i++)b.box(i*5.393,6.882,.343,.198,4.907,.231,white)
  })
  sign(b,p,'Den Haag Centraal',-55.044,y+6.752,centre,22.044,2.771,pi/2)
  sign(b,p,'Tram   ·   Bus   ·   Metro  E',-56.467,y+4.113,centre,14.419,.837,pi/2)
  sign(b,p,'↑   Centrum       Uitgang',-54.247,h+3.156,centre-.184,12.296,1.324,-pi/2)
  for(const v of extra?[0,extra]:[0]){
    b.box(-51.587,h+4.009,v,.319,.154,10.783,steel)
    b.box(-51.587,h+3.879,v,.223,.084,10.388,night,-.719)
    for(const k of [-1,1]){
      b.box(-51.588,h+3.588,v+k*4.994,.149,7.217,.165,white)
      for(let j=0;j<7;j++)p.place('local'+j,()=>person(j),-50.231+.522*Math.sin(j),h+.026,v+k*(1.024+2.595*j+.429*Math.cos(j)),pi+.397*Math.cos(j))
      for(let j=0;j<6;j++)p.place('local'+j,()=>person(j),-58.193+1.089*Math.cos(j),y+.015,v+k*(2.684+2.441*j+.54*Math.sin(j)),.415*j)
    }
  }
  for(const k of [-1,1]){
    for(const x of [-49.922,-39.981,-28.413,-17.012,-6.803,3.768,14.059,24.396]){
      const z=k>0?20.437+st.forecourt:-40.429
      // The tram deck passes through the roof envelope at the west end.
      if(x<-38)continue
      b.box(x,st.ground+11.09,z,.151,21.879,.243,alloy)
      b.box(x,st.ground+18.259,z,.251,7.318,.263,white)
      b.beam([x,st.ground+14.71,z],[x-3.749,st.ground+21.737,z],.109,alloy)
    }
    for(const h0 of [4.256,9.513,14.816,18.347]){
      const z=k>0?20.437+st.forecourt:-40.429
      b.box(-5.917,st.ground+h0,z,61.209,.151,.154,steel)
      if(h0<5||h0>17)b.box(-5.917,st.ground+h0-.112,z,.281,.071,.251,night,-.866)
    }
    g.panel(-5.924,st.ground+13.128,k>0?20.454+st.forecourt:-40.468,61.206,17.666,0x93c7d5)
  }
  b.box(-7.734,y+3.498,-38.164,62.022,.254,2.617,white)
  b.box(-7.734,y+3.322,-39.427,61.467,.111,.112,night,-.854)
  for(let i=-8;i<=8;i++){
    const u=-7.819+i*3.533
    for(let j=0;j<4;j++)b.panel(u,y+1.687+j*3.571,-37.456,3.342,2.955,0x497182,j===0?.46:.157+.09*((j+i+9)%4))
    b.box(u+1.723,y+7.112,-37.533,.183,14.219,.147,white)
  }
  sign(b,p,'Den Haag Centraal',-7.753,y+4.752,-37.694,14.827,1.611,pi)
}

// Koningin Julianaplein. Keep the middle walk clear from the street
// to the doors. Both rows of trees frame the view of the tram deck.
function julianaplein(st:Station,b:Batch,p:Props){
  const y=st.ground+.153,mid=st.forecourt/2,width=39.96+st.forecourt
  b.box(-68.12,y-.132,mid,19.954,.264,width,0xc6baa9)
  for(let k=-4;k<=4;k++){
    b.slab(-68.115+2.307*k,y+.009,mid,.047,width,0xa59990)
  }
  for(let k=0;k<=Math.round(width/2);k++){
    const z=mid+width*(k/Math.round(width/2)-.5)
    b.slab(-68.119,y+.014,z,19.95,.042,0xa99d92)
  }
  for(const side of [-1,1]){
    const z=mid+side*(width/2-5.28)
    for(const x of [-65.147,-74.242]){
      for(let j=0;j<(st.forecourt?4:2);j++){
        const v=z-side*8.233*j
        b.box(x,y+.186,v,2.311,.372,4.741,0x948c84)
        b.box(x,y+.384,v,1.784,.051,4.374,0x6e8748)
        p.tree(x,y+.385,v,5.159+.622*Math.cos(j))
        for(const k of [-1,1]){
          p.shrub(x+.282*k,y+.382,v+1.346*k,.729)
          for(let h=0;h<3;h++)b.box(x+(1.021+h*.142)*k,y+.471,v,.114,.13,4.753,0x99714d)
        }
        if(j%2===0)p.lamp(x+.019,y+.027,v-side*3.298,pi/2)
      }
    }
    const edge=mid+side*(width/2-1.624)
    for(let i=0;i<16;i++){
      const x=-62.43-.894*i,c=i%5
      b.box(x,y+.288,edge,.069,.57,.039,steel)
      if(i%5!==2)p.place('park'+c,()=>bicycle(c,false),x+.146,y+.046,edge+.167*side,pi*.392)
    }
    b.box(-69.174,y+.57,edge,13.551,.087,.063,steel)
    b.slab(-68.1,y+.025,mid+side*2.877,19.776,.307,0xeadebb)
    for(let i=0;i<5;i++){
      const id=(i+(side+1)*2)%7
      p.animate('person'+id,()=>person(id),-78.04,-55.158,mid+side*(.676+1.697*(i%2)),y+.029,0,side*1.264,i*4.676+.276*id,.179,true)
    }
    if(st.forecourt)for(let i=0;i<6;i++){
      const id=(i+(side+1))%7
      p.animate('person'+id,()=>person(id),mid-width*.49,mid+width*.49,69.163+side*.703,y+.025,pi/2,side*1.3,6.562+12.838*i,.17,true)
    }
  }
}

// Keep the glass canopy and cross-station tram deck visible when the
// adjoining Hollands Spoor district takes over the fine detail budget.
export function hagueApproach(st:Station,b:Batch){
  const extra=st.forecourt,y=st.ground,h=y+22.074
  const rows=extra?10:6,dz=(61.572+extra)/rows,centre=extra*.5
  b.box(-7.93,y+7.17,-29.011,61.72,14.34,16.8,0x6893a4,.2)
  b.box(-16.06,h-.185,centre-10.04,83.13,.378,61.57+extra,0x8fb7c1,.1)
  b.box(-54.497,y+10.538,centre-11.37,.231,21.41,56.76+extra,0x6f9ba9,.29)
  b.box(-5.924,y+13.128,20.46+extra,61.206,17.666,.167,0x74a6b6,.2)
  b.box(track,st.y+7.677,centre-9.938,7.34,.779,169.78+extra,0x929c9e)
  for(const k of [-1,1]){
    b.box(track+k*3.386,st.y+8.662,centre-9.938,.221,1.469,169.78+extra,white)
    b.box(track+k*3.386,st.y+9.43,centre-9.938,.235,.225,169.78+extra,red)
    b.box(track,y+9.161,k===1?67.83+extra:-87.71,12.22,18.322,19.87,steel)
  }
  for(let i=0;i<8;i++)for(let j=0;j<rows;j++){
    const x=-57.621+(i+.5)*10.391,z=-40.826+(j+.5)*dz
    for(const k of [-1,1])for(const sign of [-1,1])
      b.beam([x+k*5.195,h+.1,z],[x,h+.1,z+sign*dz*.5],.319,white)
  }
}

// Shaded diamond vents are recessed below the glass roof. Staggered
// lighting is strongest above the tram and the transverse concourse.
export function denHaag(st:Station,b:Batch,g:Batch,p:Props){
  tramDeck(st,b,g,p)
  passage(st,b,g,p)
  julianaplein(st,b,p)
  const top=st.ground+22.074
  const rows=st.forecourt?10:6,dz=(61.572+st.forecourt)/rows
  for(let i=0;i<8;i++)for(let j=0;j<rows;j++){
    const x=-57.621+(i+.5)*10.391,z=-40.826+(j+.5)*dz
    const low:Pt=[x,top-1.426,z]
    const v:Pt[]=[[x-5.138,top,z],[x,top,z-dz*.492],[x+5.138,top,z],[x,top,z+dz*.492]]
    for(let k=0;k<4;k++){
      const a=v[k],c=v[(k+1)%4]
      const at=(q:Pt,t:number):Pt=>[x+(q[0]-x)*t,low[1]+1.426*t,z+(q[2]-z)*t]
      b.face(a,c,at(c,.812),at(a,.812),white,.148)
      if(k===0||k===2)b.beam(at(a,.809),at(c,.809),.073,night,.089,-.386)
    }
    if((i+j)%2===0)b.box(x,top-1.495,z,.566,.159,.573,night,-.617)
  }
}
