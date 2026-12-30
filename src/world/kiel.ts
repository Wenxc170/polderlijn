import type {Station} from '../core/network.ts'
import {islands,longConcourse,platformLength,platformWidth} from '../core/fixtures.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {badge,clock} from './germanHalls.ts'
import {cabinet,guide} from './platformFurniture.ts'
import {prints} from './stationGraphics.ts'

// Kiel Hbf. Local +x points to Raiffeisenstraße. The east entrance on the
// harbour side is at +z, across the station from Sophienblatt and its bridge.
// https://www.bahnhof.de/downloads/station-plans/3174.pdf
// https://seh-engineering.de/referenzen/hauptbahnhof-kiel
const pi=Math.PI,brick=0x9c4b36,stone=0xddbf94,ivory=0xf3e7cc,trim=0xc9a575
const zinc=0x96a6ac,steel=0x536872,dark=0x344553,glass=0x284656,lamp=0xffefca
const start=-47.72,end=55.38,step=(end-start)/5,mid=19.74

// Join the two existing side platforms into one wider island. The shorter
// suburban bank and the intercity bank retain their individual approach tips.
function platforms(st:Station,b:Batch,simple:boolean){
  const wing=st.wing!,a=islands(st).at(-1)!,c=islands(wing)[0]
  const left=a+platformWidth(st,a)*.5,right=wing.annex+c-platformWidth(wing,c)*.5
  const edge=-Math.min(platformLength(st),platformLength(wing))*.5+.083
  const floor=st.y+1.032,base=st.ground+.064,z=(left+right)*.5
  b.box((edge+longConcourse)*.5,(floor+base)*.5,z,longConcourse-edge,floor-base,right-left+.21,0xa89f8d)
  b.box(57.68,(floor+base)*.5,mid,5.662,floor-base,57.48,0xb2ab9c)
  if(simple)return
  for(const k of [-1,1])b.box((edge+longConcourse)/2,floor+.011,z+k*1.23,longConcourse-edge,.019,.085,0x887f6c)
  for(let i=-2;i<=2;i++)b.box(edge+.19,floor+.566,z+1.974*i,.077,1.14,.083,steel)
  for(const h of [.388,.733,1.108])b.box(edge+.19,floor+h,z,.079,.065,8.036,steel)
  b.box(56.72,floor+.009,mid,.343,.018,56.9,ivory)
  for(const v of [-6.72,6.72,13.874,22.921,36.959,46.006])b.box(55.815,floor+.011,v,1.884,.022,.319,ivory)
}

// Paired sloping box girders meet over a V foot. A clear lens is cut out of
// the folded sheet-metal skin in every bay, following the curve of the roof.
function roof(st:Station,b:Batch,gl?:Batch){
  const y=st.y,wall=y+9.453,top=y+1.046,lines=[-9.056,10.185,29.94,48.536]
  const detail=!!gl,N=detail?16:8,panes=gl??b
  for(let k=0;k<3;k++){
    const r=(lines[k+1]-lines[k])*.5,z=lines[k]+r,rise=k===1?7.176:6.742
    const point=(x:number,u:number,drop=0):Pt=>[x,wall+rise*(1-u*u)-drop,z+r*u]
    const outline=(u:number)=>step*.438*Math.sqrt(Math.max(0,1-(u/.753)**2))
    for(let n=0;n<N;n++){
      const u=n*2/N-1,v=(n+1)*2/N-1
      if(!detail){
        b.face(point(start,u),point(start,v),point(end,v),point(end,u),Math.abs(u+v)<.564?0x739ba7:zinc)
      }else{
        for(let j=0;j<5;j++){
          const x=start+(j+.5)*step,s=outline(u),t=outline(v)
          const a=point(x-s,u),c=point(x-t,v),d=point(x+t,v),e=point(x+s,u)
          b.face(point(x-step/2,u),point(x-step/2,v),c,a,0xb2bfc0)
          b.face(e,d,point(x+step/2,v),point(x+step/2,u),0xa7b7b9)
          if(!s&&!t)continue
          gl.face(a,c,d,e,0x95cbd9)
          b.beam(a,c,.169,steel,.141)
          b.beam(d,e,.169,steel,.141)
          if(s)b.beam(a,e,.081,zinc)
          for(const dir of [-1,1]){
            const q=(u:number)=>point(x+dir*(.183+3.12*(1-u*u)),u,.258)
            b.beam(q(u),q(v),.395,steel,.324)
            if(n%3===0)b.beam(q(u),point(x+dir*(.183+3.12*(1-u*u)),u),.184,zinc)
          }
        }
        if(n!==0)b.beam(point(start,u),point(end,u),.083,steel)
      }
      b.beam(point(start,u),point(start,v),.514,steel,.477)
      panes.face([start,wall,z+r*u],point(start,u),point(start,v),[start,wall,z+r*v],0x91b7c7)
      if(n&&detail)b.beam(point(start,u),[start,wall,z+r*u],.11,zinc)
    }
    b.box(start,wall-.121,z,.592,.338,2*r,steel)
    for(let j=1;j<5;j++){
      const x=start+j*step
      if(!detail){b.box(x,wall+rise,z,.213,.131,1.039,steel);continue}
      b.beam(point(x,-1,.123),point(x,0,.146),.127,zinc)
      b.beam(point(x,0,.146),point(x,1,.123),.127,zinc)
    }
  }
  for(const z of lines){
    b.box((start+end)*.5,wall-.183,z,end-start,.567,.614,steel)
    for(let j=0;j<5;j++){
      const x=start+(j+.5)*step,base=z===29.94?y-.347:top-.166
      b.box(x,(base+wall-3.226)*.5,z,.437,wall-3.226-base,.374,steel)
      for(const k of [-1,1])b.beam([x,wall-3.413,z],[x+k*3.029,wall-.169,z],.379,steel,.413)
      if(!detail)continue
      b.box(x,base+.417,z,.656,.868,.583,0xaba493)
      for(const k of [-1,1])b.box(x+k*5.212,wall-.486,z,6.412,.121,.188,lamp,-.872)
    }
    if(z!==lines[0]&&z!==lines[3])continue
    const h=wall-top
    for(let j=0;j<10;j++){
      const x=start+(j+.5)*step/2
      if(x>1)break
      panes.face([x-step/4,top,z],[x+step/4,top,z],[x+step/4,wall,z],[x-step/4,wall,z],0x88b7c0)
      b.box(x-step/4,top+h*.5,z,.179,h,.21,steel)
      b.box(x,top-1.069,z,step/2,2.17,.339,0x958474)
      if(detail)for(const height of [1.165,4.732])b.box(x,top+height,z,step/2,.116,.15,zinc)
    }
  }
  if(!detail)return
  for(const x of [-39.118,-13.266,13.266,39.118]){
    b.box(x,y+9.17,mid,.281,.294,57.887,steel)
    for(const q of [st,st.wing!])for(const lane of q.lanes){
      const z=q.annex+lane
      b.box(x,y+7.736,z+.719,.081,2.963,.084,steel)
      b.box(x,y+6.596,z,.092,.123,1.501,steel)
      // A wire hanger connects the high rigid bracket to the messenger.
      b.box(x,y+6.457,z,.027,.198,.024,0x394b59)
    }
  }
}

function fan(b:Batch,x:number,y:number,z:number,r:number,rise:number){
  const point=(i:number):Pt=>[x+r*Math.cos(i*pi/14),y+rise*Math.sin(i*pi/14),z]
  for(let j=0;j<14;j++){
    b.face([x,y,z],point(j),point(j+1),null,glass,.34)
    b.beam(point(j),point(j+1),.287,stone,.28)
    if(j%2)b.beam([x,y,z+.057],point(j),.072,steel)
  }
}

function wing(b:Batch,x:number,w:number,d:number,h:number,count:number,simple:boolean){
  b.box(x,h*.5,0,w,h,d,brick,0,false)
  b.box(x,h+.149,0,w+.346,.36,d+.373,dark)
  b.box(x,h-.192,0,w+.334,.319,d+.338,stone)
  b.box(x,1.093,0,w+.094,2.174,d+.102,trim)
  const z=d*.5+.078,dx=w/count
  for(const k of [-1,1])b.box(x+k*(w*.5-.372),h*.5,z,.822,h+.02,.217,stone)
  for(let j=0;j<count;j++){
    const u=x+dx*(j-(count-1)*.5)
    if(simple){b.panel(u,h*.47,z+.019,dx*.527,h*.739,glass,.294);continue}
    for(let f=0;f<2;f++){
      const y=f?h*.707:h*.274,high=h*(f?.268:.375),wide=dx*.545
      b.panel(u,y,z,wide,high,glass,j%3?.324:.177)
      b.box(u,y,z+.066,.091,high,.107,zinc)
      b.box(u,y+high*.135,z+.061,wide,.089,.104,zinc)
      b.box(u,y-high*.5,z+.089,wide+.229,.215,.247,stone)
      if(!f)b.box(u,y+high*.5,z+.113,wide+.263,.263,.278,stone)
    }
    b.panel(u,4.02,-z,dx*.627,4.938,glass,.289)
    b.box(u,4.83,-z-.01,dx*.63,.152,.175,zinc)
  }
  if(!simple)b.box(x,h*.511,z,w,.183,.271,stone)
}

// The eastern imperial gate survives on the harbour side. The flight of
// shallow steps descends to Kaistraße, with the bronze eagle over the arch.
function entry(b:Batch,base:number,w:number,h:number,harbour:boolean,simple:boolean){
  const opening=w*.318
  b.box(0,h/2,.611,w,h,2.878,brick)
  b.box(0,h-.422,.611,w+.393,.483,3.21,stone)
  b.box(0,h+.051,.611,w+.434,.451,3.238,dark)
  b.box(0,h*.389,2.094,w*.851,h*.766,.283,stone)
  for(const k of [-1,1]){
    b.box(w*.413*k,h*.494,2.349,w*.115,h,.731,stone)
    if(!simple)for(let j=1;j<8;j++)b.box(w*.413*k,1.096*j,2.721,w*.113,.057,.077,trim)
  }
  b.panel(0,base+2.42,2.273,opening*2,4.867,glass,.31)
  fan(b,0,base+4.821,2.337,opening,3.34)
  for(let i=-3;i<=3;i++)b.box(i*opening/3,base+2.421,2.341,.135,4.872,.141,steel)
  for(const y of [2.654,4.799])b.box(0,base+y,2.391,2*opening+.146,.168,.239,stone)
  b.box(0,base+2.968,2.74,opening*2+.724,.231,1.139,dark)
  for(let j=0;j<12;j++){
    const rise=base*(12-j)/12
    b.box(0,rise*.5,2.157+j*.267,w*.757,rise,.296,0xb7ac99)
  }
  for(const k of [-1,1]){
    const x=k*w*.392
    b.beam([x,base+1.052,2.183],[x,1.046,5.19],.133,steel)
    for(let j=0;j<=3;j++)b.box(x,base*(3-j)/3+.507,2.183+j,.115,1.088,.11,steel)
  }
  if(!harbour)return
  const h0=h-.496,copper=0x415b51
  b.box(0,h0,1.732,3.961,.889,2.63,stone)
  b.orb(0,h0+1.177,2.289,.468,.879,.387,copper)
  b.orb(.071,h0+1.931,2.319,.319,.326,.281,copper)
  b.beam([.147,h0+1.931,2.341],[.51,h0+1.901,2.488],.141,trim)
  for(const k of [-1,1]){
    const a:Pt=[k*.142,h0+.991,2.245],c:Pt=[k*1.39,h0+1.952,2.114],d:Pt=[k*2.17,h0+1.812,2.119]
    b.face(a,c,d,[k*1.308,h0+.613,2.239],copper)
    b.beam(a,c,.153,copper)
    if(!simple)for(let j=0;j<5;j++)b.beam([k*(.781+j*.29),h0+1.58,2.206],[k*(.999+j*.351),h0+.556+.169*j,2.279],.174,copper)
  }
}

function bridge(b:Batch,y:number,gl?:Batch){
  // The gallery joins the Sophienhof landing at the far kerb. There is
  // no column on the road or on the bus boarding strip.
  const a=-43.66,d=-12.573,l=d-a,z=(a+d)*.5,h=y+6.68,x=17
  b.box(x,h-.24,z,4.681,.479,l,0x738087)
  b.box(x,h+3.292,z,4.782,.342,l,dark)
  for(const k of [-1,1]){
    const u=x+k*2.28
    b.box(x+k*2,y+3.273,-42.88,.473,6.558,.577,steel)
    b.box(u,h+.339,z,.119,.729,l,0x8d4939)
    b.box(u,h+2.963,z,.184,.327,l,0x994731)
    if(gl){
      gl.face([u,h+.706,a],[u,h+2.96,a],[u,h+2.96,d],[u,h+.706,d],0x87c3d7)
      b.box(u,h+1.341,z,.127,.087,l,zinc)
      b.box(u-k*.697,h+3.065,z,.132,.116,l,lamp,-.719)
    }else b.box(u,h+1.708,z,.097,2.304,l,0x416477,.15)
    for(let j=0;j<=11;j++)b.box(u,h+1.572,a+l*j/11,.178,3.262,.181,steel)
  }
}

function concourse(st:Station,b:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  const y=st.y+1.032
  b.at(60.277,y,mid,pi*.5,()=>{
    const distance=3.882
    b.box(0,4.394,-.136,57.698,8.8,.548,brick)
    for(let i=-7;i<=7;i++){
      const x=i*distance
      b.panel(x,2.128,.159,3.61,4.271,glass,i%3?.299:.423)
      b.panel(x,6.581,.167,3.446,3.136,glass,.216)
      b.box(x,4.266,.231,.133,8.447,.152,steel)
      b.box(x,2.451,.271,3.637,.127,.144,steel)
      b.box(x,4.497,.342,distance,.448,.666,stone)
      b.box(x,4.192,.529,3.557,.081,.114,lamp,-.775)
      if(i===0||Math.abs(i)===6)guide(b,p,'exit',x,3.369,.298,2.152,.58)
      if(Math.abs(i)===2)cabinet(b,p,i<0?'departures':'map',x,1.488,.289,1.533,1.057)
    }
    // Keep both boards visible down the platforms, clear of the V columns.
    for(const k of [-1,1]){
      const u=k*18.171
      b.box(u,5.92,1.581,9.623,3.674,.289,dark)
      placard(p.root,board,...b.transform(u,5.92,1.739),9.337,3.501,pi/2)
      for(const v of [-1,1])b.box(u+v*4.439,9.119,1.584,.14,3.102,.213,steel)
    }
    b.box(0,9.157,1.584,.173,3.177,.209,steel)
    b.ring(0,6.102,1.599,1.837,.169,dark,24)
    clock(p,...b.transform(0,6.102,1.636),3.583,pi/2)
  })
  for(const k of [-1,1]){
    // Both side exits lead directly from their outside platform. Keep the
    // signs on the building side of the walking and boarding space.
    const east=k>0
    b.at(east?31.5:42,y,east?48.035:-8.677,east?pi:0,()=>{
      b.box(0,2.478,-.115,7.047,4.963,.344,stone)
      b.panel(0,2.358,.076,6.496,4.662,glass,.371)
      for(let j=-2;j<=2;j++)b.box(j*1.622,2.334,.124,.135,4.637,.115,steel)
      b.panel(0,1.416,.192,6.523,.094,ivory)
      b.box(0,2.712,.134,6.544,.118,.187,steel)
      b.box(0,4.773,.318,6.909,.131,.775,dark)
      b.box(0,4.642,.573,5.948,.098,.123,lamp,-.82)
      guide(b,p,east?'exit':'directions',0,3.619,.211,2.637,east?.708:1.143)
    })
    badge(p,67.745,st.ground+13.567,mid+k*27.858,2.224,-pi/2)
  }
  // The bridge meets a pair of high-level doors in the west wing.
  b.at(17,st.ground+6.68,-13.151,pi,()=>{
    b.panel(0,1.511,.112,4.437,3.067,glass,.361)
    for(const j of [-2,-1,0,1,2])b.box(j*1.087,1.523,.174,.103,3.084,.115,zinc)
    b.panel(0,1.249,.246,4.236,.11,ivory)
    guide(b,p,'trains',0,2.527,.25,2.217,.572)
  })
  prints(p).install(p)
  for(let j=0;j<24;j++){
    const z=mid-25.48+j*2.2+p.rng.range(-.311,.311)
    p.person(p.rng.range(55.629,59.108),y+.009,z,p.rng.range(0,6))
  }
  const title=labelTexture(768,72,g=>{
    g.fillStyle='#10273d';g.fillRect(0,0,768,72)
    g.textAlign='center';g.font='bold 57px Arial';g.fillStyle='#f0e6cf'
    g.fillText('KIEL HAUPTBAHNHOF',384,56,734)
  })
  placard(p.root,title,67.986,st.ground+5.844,mid,13.444,1.259,-pi/2)
  clock(p,67.827,st.ground+13.546,mid,3.463,-pi/2)
}

function headHouse(st:Station,b:Batch,gl?:Batch){
  const y=st.ground+.132,h=st.y+1.032-y,simple=!gl
  b.at(63.664,y,mid,-pi*.5,()=>{
    wing(b,0,62.71,6.676,12.698,18,simple)
    for(const k of [-1,1]){
      wing(b,k*27.858,7.431,7.743,14.798,2,simple)
      b.box(k*27.858,13.435,3.946,2.557,1.834,.193,simple?0xce1931:stone)
      if(simple)continue
      b.at(k*31.594,0,0,-k*pi/2,()=>{
        for(const sign of [-1,1])for(const v of [3.583,9.617]){
          b.panel(sign*1.35,v,0,1.777,3.363,glass,.223)
          b.box(sign*1.35,v,.071,.107,3.384,.144,steel)
          b.box(sign*1.35,v-1.675,.104,2.047,.166,.244,stone)
        }
        b.box(0,6.59,.086,7.757,.235,.22,stone)
        for(const sign of [-1,1])b.box(sign*3.536,7.28,.084,.573,14.49,.217,stone)
      })
    }
    b.at(0,0,1.467,0,()=>entry(b,h,21.443,17.029,false,simple))
    b.box(0,5.712,4.144,13.761,1.528,.323,dark)
    b.box(0,13.414,3.766,4.19,4.172,.698,stone)
    b.ring(0,13.414,4.131,1.82,.179,dark,22)
    if(!simple)for(const k of [-1,1]){
      for(let j=0;j<4;j++)b.box(k*(3.081+j*1.494),13.458,3.63,.507,1.791,.184,trim)
      b.box(k*5.341,14.651,3.629,5.721,.144,.374,stone)
    }
    for(const k of [-1,1]){
      b.box(k*10.157,8.285,3.595,1.533,16.58,1.552,stone)
      b.box(k*10.157,16.651,3.602,1.83,.447,1.896,trim)
    }
  })
  // Rounded crown of the earlier transverse hall where it meets the
  // three much lighter modern roofs.
  const ridge=(x:number,z:number):Pt=>[x,y+11.958+5.994*Math.sqrt(Math.max(0,1-((x-60.374)/5.24)**2)),z]
  for(let i=0;i<12;i++){
    const a=55.134+10.48*i/12,d=a+10.48/12
    b.face(ridge(a,-9.324),ridge(a,48.575),ridge(d,48.575),ridge(d,-9.324),i%3?0x6f8385:0x819696)
    for(const z of [-9.324,48.575]){
      b.face([a,y+11.958,z],ridge(a,z),ridge(d,z),[d,y+11.958,z],0x475a65,.19)
      if(!simple)b.beam([60.374,y+11.958,z],ridge(d,z),.124,zinc)
    }
    if(!simple)b.beam(ridge(a,-9.324),ridge(a,48.575),.094,dark)
    if(!simple)for(let j=0;j<=6;j++)b.beam(ridge(a,-9.324+9.65*j),ridge(d,-9.324+9.65*j),.174,steel)
  }
  b.box(57.592,y+11.891,mid,5.265,.216,58.229,steel)
  for(const side of [-1,1]){
    const east=side>0,z=east?49.776:-10.926
    b.at(30.17,y,z,east?0:pi,()=>{
      wing(b,0,61.284,east?2.959:3.96,11.647,16,simple)
    })
    b.at(east?31.5:42,y,east?49.431:-10.992,east?0:pi,()=>{
      entry(b,h,east?14.415:15.238,east?12.456:13.722,east,simple)
    })
  }
  bridge(b,st.ground,gl)
}

export function kielBack(st:Station,z:number){
  return st.code==='DAK'&&!!st.main.wing&&(st.annex?z< -10:z>0)
}

export function kielApproach(st:Station,b:Batch){
  platforms(st,b,true)
  roof(st,b)
  headHouse(st,b)
}

export function kiel(st:Station,b:Batch,gl:Batch,p:Props,board:ReturnType<typeof labelTexture>){
  platforms(st,b,false)
  roof(st,b,gl)
  headHouse(st,b,gl)
  concourse(st,b,p,board)
}

