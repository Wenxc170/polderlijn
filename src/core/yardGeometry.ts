import type {Link,Station,PathPoint} from './network.ts'
import {mix,dist,dot,unit,smooth,type XZ} from './math.ts'

// Coordinates are in the platform frame. A control point for one bank
// should not be offset a second time when the extra bank is selected.
type Knot=[number,number]
export function shapeApproach(e:Link,sites:Record<string,Station>){
  const {floorA:a,floorB:b}=e
  const run=(s:Station,...knots:Knot[])=>{e.knots=knots.map(([x,y])=>s.main.local(x,y))}
  switch(e.code){
    case 'DBAHU–DBPOF':run(a,[67,-88],[-17,-239]);break
    case 'BFHS–BGKW':run(a,[-222-a.annex,11+a.annex],[-239-a.annex,-121]);break
    case 'DFFW–DFNI':
      run(sites.DFFME,[-101,48],[72,83],[192,111],[348,97],[552,58]);break
    case 'DMHP–DML':
      run(sites.DMMHG,[121,158],[-12,136],[-84,61],[-102,14]);break
    case 'DMHP–DMMHG':
      run(sites.DMMHG,[186,131],[136,60],[98,13]);break
    case 'DAA–DAASO':run(a,[-128,96],[-179,66],[-202,65]);break
    case 'DAHAB–DHHB':
      if(b.below)run(a,[-139,-11],[-189,12])
      else run(a,[-129,50])
      break
    case 'DAHAR–DAHRF':
      if(!a.below)run(a,[-131,25],[-172,65])
      break
    case 'DFFS–DFLBF':run(a,[157,20]);break
    case 'DFFS–DFKON':run(a,[155,79],[267,34],[361,-142],[403,-303]);break
    case 'DFFGA–DFLS':
      run(sites.DFF,[-277,55],[-237,213],[-95,298])
      break
    case 'DAA–DADT':
      if(a.below)run(a,[-161,19],[-249,-43])
      else run(a,[-167,-37],[-230,-81])
      break
    case 'DLL–DLLG':
      // West and north emerge on either side of the Plagwitz flyover.
      if(a.below)run(a,[101,-63],[134,-94],[158,-86],[164,-53],[182,-22],[201,-17])
      else run(a,[156,-7])
      break
    case 'DLL–DLLN':
      if(a.below)run(a,[149,-23],[219,16],[248,86],[241,142])
      else if(!a.annex)run(a,[174,31],[204,90],[213,140])
      break
    case 'DLL–DLSEH':
      if(a.below)run(a,[181,-47],[218,-38],[314,4],[386,109],[383,246],[304,378],[133,428])
      else if(!a.annex)run(a,[192,17],[298,49],[369,96],[393,217],[337,344],[228,400],[94,413])
      break
    case 'DTS–DTSC':
      // Keep the Bad Cannstatt branch next to the Nordbahnhof pair
      // until the S-Bahn is at rail height, beyond the Gäubahn crossing.
      if(a.below)run(a,[131,-42],[209,-22],[265,32])
      break
    case 'DTS–DTSV':
      e.knots.unshift(a.local(153,-26))
      break
    case 'DTS–DTSN':
      if(a.below)run(a,[134,-47],[192,-17])
      else run(a,[166,a.annex*.67+1],[220,9])
      break
    case 'DFF–DFFGA':
      if(a.below)run(a,[-147,-71])
      else if(a.annex)run(a,[-126,60],[-194,1])
      else run(a,[-151,-16])
      break
    case 'DFF–QJ061':run(a,[-202,12],[-328,13],[-415,-26]);break
    case 'DFF–DFGM':
      if(a.below)run(a,[-235,-35],[-413,-21],[-522,-10])
      else if(a.annex<70)run(a,[-211,37],[-399,43],[-528,50])
      else run(a,[-162,64],[-284,58],[-447,70],[-542,78])
      break
    case 'DFF–DFNI':
      if(a.below)run(a,[-205,-29],[-354,57],[-416,175],[-391,273])
      else if(a.annex>70)run(a,[-177,93],[-277,159],[-319,279])
      else run(a,[-186,49],[-318,121],[-356,252])
      break
    case 'DFF–DFFS':run(a,[-137,110],[-139,186],[-33,222],[155,219]);break
    case 'DFF–DFLS':run(a,[-160,119],[-169,208],[-48,278],[25,382]);break
    case 'DFF–DFNIS':run(a,[-199,131],[-228,234],[-111,504],[-28,716]);break
    case 'DFF–DFFTA':run(a,[92,-76],[61,-165],[-26,-217]);break
    case 'DFFG–DFGS':run(a,[211,56],[249,155]);break
    case 'DML–QJ139':run(a,[-119,a.annex-49]);break
    case 'DDFS–DDH':
      if(b.annex)run(b,[-161,b.annex<0?-52:41],[-103,b.annex<0?-34:32])
      else run(b,[-138,-2])
      break
    case 'DDH–DDPL':
      if(a.annex)run(a,[-155,66],[-241,181])
      else run(a,[-173,35],[-270,167])
      break
    case 'DDH–DDSTH':run(a,[180,a.annex<0?-39:36],[269,a.annex<0?-32:17]);break
    case 'DKK–DKKHR':
      if(a.rhinePair)run(a,[104,41],[118,83],[78,140])
      else run(a,[134,9],[151,81],[61,148],[22,185])
      break
    case 'DKKBH–DKKDT':
      if(b.rhinePair)run(b,[-183,139],[-140,62])
      else run(b,[-230,118],[-178,30])
      break
    case 'DMHAB–DMOP':
      // Süd­ring: leave the Starnberg approach on a tangent before
      // doubling back south. The original survey overlaps the station.
      run(a,[-132,97],[-143,183],[58,305],[360,395],[661,427],[847,365])
      break
    case 'DMLEU–DMOP':
      if(b.annex)run(a,[-118,64],[-138,135])
      else run(b,[95,-59])
      break
    case 'DMH–DMKA':run(a,[123,-101]);break
    case 'DMOP–DMRP':run(a,[-168,39],[-214,-14]);break
    case 'DMOP–DZ5L03':run(a,[-201,-41],[-484,-98],[-688,-153]);break
    case 'DMMAR–DMOP':run(b,[-150,73]);break
    case 'DRK–DRKDU':
      run(a,[257,a.annex+22],[506,a.annex+34],[656,a.annex+71],[812,a.annex+196],[934,a.annex+256])
      break
    case 'DRK–DRKHA':run(a,[264,1],[584,-44],[992,-96],[1193,-162]);break
    case 'DRK–QJ161':run(a,[-315,a.annex],[-473,a.annex+16]);break
    case 'DEDO–DEDWH':
      if(!a.annex)run(a,[-217,-10],[-361,71],[-416,294],[-324,481])
      else run(a,[-155,123],[-176,228],[-293,368],[-305,484])
      break
    case 'DEDDP–DEDO':
      // S1 rises between the two surface leads. It only shares the
      // northern fan after the ramp reaches the main station's datum.
      if(a.below)run(a,[158,-40],[239,-74],[331,-93])
      else run(b,[-357,b.annex+44],[-197,b.annex+7])
      break
    case 'DEDBA–DEDO':run(b,[-439,404],[-404,176],[-324,67],[-184,46]);break
    case 'DEDMG–DEDO':run(b,[-608,-1101],[-422,-457],[-314,-194],[-173,-31]);break
    case 'DEDHU–DEDO':run(b,[-366,-150],[-297,-61],[-199,-6]);break
    case 'DEDKD–DEDO':
      run(b,[478+b.annex*.69,-375+b.annex*.98],[375+b.annex*.71,-241+b.annex],[181,b.annex-18]);break
    case 'DEDO–DEDSH':run(a,[228,34],[473,68],[803,-72]);break
  }
  // Discard survey points swallowed by an enlarged station throat. A
  // very short segment pointing back towards the lead forms a rail loop.
  if(!e.knots.length)return
  for(const t of [a,b]){
    const head=t===a,n=head?0:e.knots.length-1
    const u=t.local(e.port(t)*e.lead(t),0)
    const p=e.knots[n],q=e.knots[head?1:n-1]||(head?b:a)
    if(!p)continue
    if(dist(p,t)<e.lead(t)+3||dist(p,u)<13||
       dist(p,q)<25&&dot(unit(u,p),unit(p,q))<-.3){
      e.knots.splice(n,1)
    }
  }
}

// Chords fitted in the station frame supersede the national bridge list,
// whose intervals are measured on the original centre line.
export function useSurveyLift(e:Link){
  return !/^(DFF–DFNI|DRETL–DRK|DRK–QJ161|DRK–DRKDU|DDH–DDPL|DEDO–DEDWH)$/.test(e.code)
}
export function finishApproach(e:Link,pts:PathPoint[],ramp:(a:number,b:number,d:number)=>number){
  const {floorA:a,floorB:b,length:s}=e
  if(a.below&&a.code==='DLL'){
    // Clear the west points under cover, then climb in independent
    // troughs. Keep the east chord beneath the tracks to Leipzig Nord.
    if(e.code==='DLL–DLLG'||e.code==='DLL–DLLN'){
      const west=e.code==='DLL–DLLG'
      for(const p of pts)p.y=mix(a.y,b.y,ramp(west?92:174,west?s-68:344,p.s))
    }
    return
  }
  if(a.code==='DDH'||b.code==='DDH'){
    const st=a.code==='DDH'?a:b,other=st===a?b:a
    if(st.annex){
      const lift=st===a?e.code==='DDH–DDPL'?s-267:183:163
      const end=st===a?e.code==='DDH–DDPL'?s-159:302:91
      for(const p of pts){
        if(st===a)p.y=mix(st.y,other.y,ramp(lift,end,p.s))
        else p.y=mix(other.y,st.y,ramp(end,lift,p.s))
      }
      e.flyovers.push(st===a?[50,end-28]:[50,s-50])
    }else for(const p of pts)p.y=mix(a.y,b.y,ramp(99,s-62,p.s))
    return
  }
  if(e.code==='DMOP–DMRP'){
    // Drop along the platform tangent, under the Südring before turning
    // towards Rosenheimer Platz, rather than breaking the surface road.
    for(const p of pts)p.y=mix(a.y,b.y,ramp(77,219,p.s))
    return
  }
  if(e.code==='DFF–DFFGA'&&a.below){
    for(const p of pts)p.y=mix(a.y,b.y,ramp(89,201,p.s))
    return
  }
  if(e.code==='DFF–DFGM'&&a.below||e.code==='DFF–DFNI'&&a.below){
    for(const p of pts)p.y=mix(a.y,b.y,ramp(s-346,s-194,p.s))
    return
  }
  if(e.code==='DEDO–DEDWH'&&!a.annex){
    // Freight diversion above the western fan.
    for(const p of pts)p.y+=9.4*ramp(170,309,p.s)*(1-ramp(578,s-91,p.s))
    e.flyovers.push([208,s-152])
  }
}

// Detect a reversal of the *inner* offset rail even if the centreline
// looks fine. Smooth only the affected neighbourhood, with the lead and
// platform tangents pinned. This also catches an unusually tight S-bend.
// In the compressed geography a neighbouring platform occasionally
// lies right under a chord to the next town. Nudge the entire branch
// in that platform's coordinates with a smooth return on both sides.
const deviations:Record<string,[string,number,number,number]>={
  'DESIE–DESW':['DESIE',0,-61,391],
  'DKHEN–DKSIB':['DKSIB',0,-45,387],
  'DNBN–DNRCK':['DNBN',0,57,298],
  'DFFS–DFKON':['DFFS',0,65,328],
  // Keep surface trains away from the lifts and streets over these
  // four underground stations. Only the projected model needs the bend.
  'DFFS–DFO':['DFOKL',-30,47,289],
  'DMHAB–DMOP':['DMRP',34,78,312],
  'DTS–DTSV':['DTSS',93,0,346],
  'DHLEE–DHPAP':['DHIHP',0,28,199],
  'DEBLA–DEDMS':['DEDGM',0,29,177],
  'DEDMS–QJ056':['DEDGM',0,28,177],
  'DLL–DLLP':['DLLIN',0,25,144],
  'DLDL–QJ127':['DLDLO',-32,-51,161],
  'DEDMG–DEDO':['DEDHU',41,-13,164],
  'DFFS–DFSP':['DFSTL',31,-31,159],
  'DTCW–DZCU89':['DTHI',46,0,141],
  'DTSK–DZDVJW':['DTSHM',8,-23,139],
  'DRWRT–DRWRZ':['DZ5B73',-41,0,178],
}
export function roundCorners(e:Link,points:XZ[],sites:Record<string,Station>){
  const delta=deviations[e.code]
  if(delta){
    const [key,du,dv,reach]=delta,t=sites[key]
    if(t){
      const v=t.local(du,dv)
      for(let i=1;i<points.length-1;i++){
        const p=points[i]
        const w=smooth(reach,38,dist(t,p))*smooth(e.leadA+8,e.leadA+105,dist(e.floorA,p))*
          smooth(e.leadB+8,e.leadB+105,dist(e.floorB,p))
        if(w>0)points[i]={x:p.x+(v.x-t.x)*w,z:p.z+(v.z-t.z)*w}
      }
    }
  }
  const n=points.length
  if(n<11)return
  const minimum=e.quad?28:20
  let bad=false
  for(let i=2;i<n-2;i++){
    const p=points[i-1],q=points[i+1],c=points[i]
    const dx=c.x-p.x,dz=c.z-p.z,xx=q.x-c.x,zz=q.z-c.z
    const sin2=(dx*zz-dz*xx)**2
    if(dx*xx+dz*zz<0||4*minimum**2*sin2>(dx*dx+dz*dz)*(xx*xx+zz*zz)*((dx+xx)**2+(dz+zz)**2)){bad=true;break}
  }
  if(!bad)return
  const i0=points.findIndex(p=>dist(p,e.floorA)>e.leadA-.1)+1
  let i1=n-2
  while(i1>i0&&dist(points[i1],e.floorB)<e.leadB-.1)i1--
  for(let pass=0;pass<23;pass++){
    let changed=false
    const next=points.slice()
    for(let i=i0;i<i1;i++){
      const p=points[i-1],q=points[i+1],a=points[i]
      const d=dist(a,p),h=dist(a,q),gap=dist(p,q)
      if(d+h<.05)continue
      const k=1-dot(unit(p,a),unit(a,q))
      const hard=k*minimum**2*8>gap**2
      if(!hard&&Math.max(d,h)<1.26*Math.min(d,h))continue
      const t=hard?.56:.24
      next[i]={x:mix(a.x,(p.x+q.x)*.5,t),z:mix(a.z,(p.z+q.z)*.5,t)}
      changed=true
    }
    if(!changed)break
    for(let i=i0;i<i1;i++)points[i]=next[i]
  }
}
