import { Batch, labelTexture, placard, type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { clock,gothic } from './architecture.ts'
import { frontage } from './maisons.ts'
import { TAU,clamp,mix,Rng } from '../core/math.ts'

const zinc=0x364552,iron=0x34414b,chalk=0xe2d4b9,rock=0x9d9588,gold=0xf8bd49,pane=0x3d5968

// Notre-Dame rises from the quay below the limestone wall. The flanking
// towers stop short of the onion; the central spire is deliberately slender.
function notreDame(b:Batch,near:boolean){
  b.at(19,0,-225,0,()=>{
    b.box(0,8.8,0,21,17.6,28.47,rock)
    b.box(0,13.7,-4.32,11.65,12.73,30.317,0xb5ad9d)
    b.box(0,8.72,-3.21,27.88,17.1,8.755,rock)
    b.extrudeX(-14.64,14.64,[[17,-8.61],[22.916,-3.21],[17,2.19]],zinc)
    b.at(0,0,-2.51,Math.PI/2,()=>b.extrudeX(-17.44,17.44,[[19.89,-6.966],[28.22,0],[19.89,6.966]],zinc))
    for(const k of [-1,1]){
      const x=k*7.463
      b.box(x,12.37,11,6.798,24.741,8.753,0xa69f93)
      b.box(x,25.871,11,6.286,2.739,8.265,0x5a5952)
      b.box(x,27.374,11,6.837,.344,8.78,zinc)
      b.box(x,24.652,11,7.165,.49,9.188,chalk)
      b.box(x,16.675,11,7.125,.396,9.046,chalk)
      b.box(k*4.085,12.465,15.51,.847,24.845,1.39,0xbdb2a0)
      if(!near)continue
      for(const j of [-1,1]){
        gothic(b,x+j*1.37,20.24,15.462,1.828,3.932,chalk,.29)
        gothic(b,x+j*1.37,10.934,15.462,1.733,4.258,0xc3b399,.766)
      }
      gothic(b,x,3.781,15.506,3.742,5.442,chalk,.36)
      b.box(k*10.516,10.316,15.841,1.097,20.632,1.499,0xbbb09e)
      for(let j=0;j<6;j++){
        b.at(k*10.5,0,-12.36+j*4.05,-k*Math.PI/2,()=>{
          b.box(-1.922,6.753,.68,.79,13.523,1.646,0xada398)
          b.beam([-1.922,13.542,1.576],[-1.922,16.918,-.32],.536,zinc,.847)
          gothic(b,0,9.436,.126,2.34,7.22,0xc2b799,.26)
        })
      }
    }
    b.box(0,16.49,13.202,7.712,26.573,4.286,0xb8ad9b)
    b.cylinder(0,30.367,12.77,4.697,3.697,zinc,3.836,8)
    const curve=[[31.84,3.386],[33,4.44],[35.763,5.112],[38.65,4.59],[43.852,1.05],[45.043,.86],[46.5,1.319],[47.16,.69],[56.3,.083]]
    for(let j=1;j<curve.length;j++){
      const [lo,r]=curve[j-1],[hi,d]=curve[j]
      b.cylinder(0,(lo+hi)*.5,12.77,r,hi-lo,zinc,d,12)
      if(near&&j<=4)for(let i=0;i<12;i++){
        const a=i*TAU/12
        b.beam([Math.cos(a)*r,lo,12.77+Math.sin(a)*r],[Math.cos(a)*d,hi,12.77+Math.sin(a)*d],.11,0x687578)
      }
    }
    b.orb(0,56.117,12.77,.538,.527,.539,gold)
    b.box(0,57.439,12.77,.208,2.24,.208,iron)
    b.box(0,57.748,12.77,1.57,.194,.196,iron)
    if(!near)return
    gothic(b,0,4.42,15.591,6.93,7.848,chalk,.21)
    b.panel(0,3.555,15.703,4.803,5.232,0x5f4134)
    gothic(b,0,16.88,15.605,6.704,10.974,chalk,.627)
    for(let j=-2;j<=2;j++)b.box(j*1.094,16.794,15.701,.162,10.91,.22,0xbab6a6)
    b.ring(0,21.304,15.782,2.003,.21,chalk)
    clock(b,0,26.932,15.426,1.586)
    for(let i=0;i<5;i++)b.box(0,.18+i*.171,17.55-i*.34,9.44,.256,.814,0xbcb2a1)
  })
}

// The steeply tilted limestone beds break into angular ribs. Cache a shared
// irregular grid so that the crest, rear slope and the two flanks meet.
function cliff(b:Batch,p?:Props){
  const r=new Rng('Dinant · Calcaire de Lives'),n=44
  const levels=[-4,5.2,11.4,21.9,28.1,35.4,44.3,49.1,54.1],last=levels.length-1
  const ash=[0x838783,0x9e998d,0x818687,0x9b9a91,0x797c78,0x898987,0xaaa392]
  const sage=[0x607d40,0x758842,0x87974a,0x537345,0x446445]
  const crown=(x:number,y:number,z:number,h:number)=>{
    for(let k=0;k<3;k++){
      const a=k*2.17,s=h*r.range(.48,.81)
      b.orb(x+h*.447*Math.cos(a),y+r.range(-.23,.36)*h,z+h*.316*Math.sin(a),s,s*r.range(.71,1.07),s*.832,r.pick(sage),5,3)
    }
  }
  const grid=Array.from({length:n+1},(_,i)=>{
    const f=2*i/n-1
    const rib=2.273*Math.sin(22*f)+1.951*Math.cos(11.5*f)+r.range(-2.08,2.08)
    const peak=1-.594*f*f+.041*Math.sin(9.6*f)
    return levels.map((v,j):Pt=>{
      const x=16+f*(108-j*3.726)+Math.sin(j*.458+f*9)*1.9+r.range(-.794,.794)
      const h=v*peak+r.range(-1.305,1.305)*peak
      let z=-283+(33.327-j*1.87)*(1-f*f)+rib+r.range(-1.79,2.446)
      if(x>-33&&x<64&&j>=4)z=Math.max(z,-257.55-(j-4)*1.746)
      return [x,h,z]
    })
  })
  for(let i=0;i<n;i++){
    const l=grid[i],u=grid[i+1],bed=r.pick(ash)
    for(let j=0;j<last;j++){
      const a=l[j],d=u[j],c=u[j+1],e=l[j+1]
      const green=Math.abs(i-n*.5)>n*.363&&r.chance(.606)
      const tint=green?r.pick(sage):r.chance(.39)?bed:r.pick(ash)
      b.face(a,d,c,null,tint,0,.812)
      b.face(a,c,e,null,r.chance(.528)?tint:green?r.pick(sage):r.pick(ash),0,.844)
      if(!p)continue
      const [x,y,z]=e
      // Project short pieces of the bedding out of the wall. Their base is
      // buried and the caps slope back to the face instead of ending in air.
      if(!green&&r.chance(.354)){
        const off=r.range(.838,2.819),h=r.range(.389,2.01)
        const left:Pt=[x-.224,y-h*.416,z+off*.756]
        const right:Pt=[c[0]+.171,c[1]-h,c[2]+off]
        const low:Pt=[mix(a[0],d[0],.69),mix(a[1],d[1],.69),mix(a[2],d[2],.69)+off*.384]
        const toe:Pt=[low[0],low[1]-1.293,low[2]-4.892]
        b.face(e,left,right,c,r.pick([0xb6b0a1,0xa9a599,0xbdb4a0]))
        b.face(left,low,right,null,r.pick(ash),0,.837)
        b.face(e,a,low,left,0x817d73)
        b.face(c,right,low,d,0x777771)
        b.face(a,toe,low,null,0x77746e)
        b.face(d,low,toe,null,0x77746e)
      }else if(!green&&r.chance(.491)){
        // Short ledges pick up the direction of the exposed bedding.
        const up=r.range(.234,.541),slope=r.range(-.211,.311)
        const cut=(a:Pt,d:Pt,t:number):Pt=>[mix(a[0],d[0],t),mix(a[1],d[1],t),mix(a[2],d[2],t)+.064]
        const h=cut(a,e,up),v=cut(d,c,up+slope)
        const mid=cut(a,c,up/(1-slope))
        for(const [a,d] of [[h,mid],[mid,v]]){
          b.face(a,d,[d[0],d[1]+.261,d[2]],[a[0],a[1]+.261,a[2]],0xb3ae9f)
        }
      }
    }
    const a=l[last],d=u[last]
    const f:Pt=[d[0],d[1]-.71,-317],g:Pt=[a[0],a[1]-.71,-317]
    b.face(a,d,f,g,0x788743)
    b.face(g,f,[f[0],-4,-365],[g[0],-4,-365],0x73834a)
    if(i===0||i===n-1){
      const side=i===0?-1:1,edge=i===0?l:u
      const t=edge[last],v=side<0?g:f
      const q:Pt=[t[0]+side*42,-4,-322]
      for(let j=0;j<last;j++)b.face(edge[j],edge[j+1],q,null,r.pick(sage))
      b.face(q,t,v,null,0x73804a)
      b.face(q,v,[v[0],-4,-365],null,0x768449)
    }
  }
  // Vegetation clings to cracks and broken shelves. Keep a clear slot for
  // the two cable cars above the lower station.
  const plants=new Rng('Bouvignes')
  for(let i=1;i<n;i++){
    const margin=Math.abs(i/n-.5)>.234
    for(let j=1;j<=last;j++){
      const [x,y,z]=grid[i][j]
      if(x>-13&&x<3&&y>27)continue
      const dense=Math.sin(i*.681-j*.905)+Math.cos(i*.376+j*1.19)
      if(!(dense>.826||margin&&dense>-.212||j===last&&margin))continue
      const height=plants.range(1.128,margin?5.327:3.372)
      if(p){
        crown(x,y,z+.318,height)
        if(margin&&height>2.414){
          const [u,v,w]=grid[i+1][j]
          crown(mix(x,u,.613),mix(y,v,.613),mix(z,w,.613)+.63,height*.742)
        }
      }
      else if(height>2.126)b.orb(x,y,z,.913*height,.704*height,.814*height,0x638243,5,3)
    }
    if(!p)continue
    const [x,y]=grid[i][last]
    // Rear hillside is a ruled surface. Plant on the actual slope.
    for(let k=0;k<4;k++){
      const t=plants.range(.019,.931)
      const z=-317-t*48,h=mix(y-.71,-4,t)
      if(h>.33)p.tree(x,h-.514,z,plants.range(4.124,10.486),k===2?'pine':'park')
    }
    if(Math.abs(x-17)>43){
      const ridge=grid[i][last][2]
      for(const z of [-310,-298,-286])if(z<ridge-1.579)p.tree(x,y-1.006,z+plants.range(-1,1),plants.range(4.27,8.183))
    }
  }
  b.at(17,52.76,-289,0,()=>{
    // Both side bastions extend beyond the keep. Bury their foundations
    // in the cliff below the lowest adjacent ledge.
    b.box(0,-6.89,0,76,29.9,44,0xb1a18a)
    b.box(0,7.684,0,78,.867,45.353,chalk)
    b.slab(0,8.152,0,72,40.619,0x9a9a62)
    for(const k of [-1,1]){
      b.box(k*30,-4.398,19.112,22.54,29.436,13.777,rock)
      b.box(k*30,10.447,19.112,23.417,.578,14.487,0xbaad96)
      b.box(k*30,11.073,19.112,22.68,.74,13.724,0x828651)
      b.box(k*28,11.043,-7.621,9.467,5.876,21.086,0xe2c793)
      b.box(k*28,14.131,-7.621,10.287,.679,21.823,zinc)
      b.box(k*30,2.47,26.023,22.542,.351,.332,0xb7b09a)
      for(const j of [-1,1])b.box(k*30+j*10.989,-1.627,25.964,.65,23.822,.839,0xb5a695)
      for(let j=-4;j<=4;j++){
        const x=k*30+j*2.373
        b.panel(x,5.291,26.04,.962,1.898,iron,j===3*k||j===-1?.513:.045)
        b.box(x,6.287,26.137,1.217,.183,.299,chalk)
        if(p&&j%2===0)b.box(x,1.279,26.044,.711,.573,.093,zinc)
      }
      b.at(k*38.035,0,0,-k*Math.PI/2,()=>{
        for(let j=-4;j<=3;j++)b.panel(j*3.873,4.052,.024,1.321,2.139,pane,.181)
      })
    }
    if(p){
      for(let j=-7;j<=7;j++){
        b.panel(j*2.342,4.418,22.038,.858,1.427,pane,j%4===0?.518:.091)
        b.box(j*2.342,5.184,22.068,1.056,.152,.236,chalk)
      }
      for(let j=-8;j<=8;j++)b.panel(j*3.987,4.386,-22.028,.917,1.488,pane,.113)
      for(let j=-10;j<=10;j++)b.box(j*3.62,8.649,-21.682,2.983,1.048,.647,rock)
    }
    b.box(0,11.273,-8,46,6.33,13.94,0xe8dfce)
    b.extrudeX(-24,24,[[14.37,-15.76],[18,-8],[14.37,-.24]],zinc)
    if(p)for(const k of [-1,1])for(let j=-6;j<=6;j++){
      const z=k*6.998-8
      b.panel(j*3.177,11.341,z,1.451,2.941,pane,Math.abs(j)%3?.04:.236)
      b.box(j*3.177,9.856,z,1.743,.185,.272,chalk)
    }
    b.box(0,13.84,15,.185,11.721,.185,iron)
    for(let j=0;j<3;j++)b.box(.889+j*1.774,18.022,15,1.797,3.382,.086,[0x232529,0xffcd32,0xde2d35][j])
  })
}

function gondolas(b:Batch,p?:Props){
  const y0=13.217,y1=65.357,z0=-219.424,z1=-257.155,depth=5.024
  const x0=-4.75,lift=.364
  // Gateways face the moving car. The boarding floor, wire support and
  // cabin floor line up at each stop, without a solid roof across the run.
  b.box(x0,4.054,-216.103,12.4,8.258,10.338,rock)
  b.box(x0,10.335,-214.164,12.4,4.321,6.483,0xb8ac9c)
  b.box(x0,12.613,-214.204,13.167,.348,6.724,zinc)
  b.box(x0,y1-15.089,-263.478,11.349,20.104,9.192,rock)
  b.box(x0,62.85,-263.573,13.71,5.078,9.482,0xb5a488)
  b.box(x0,65.68+lift,-261.836,14.02,.39,13.295,zinc)
  b.box(x0,65.482,-263.573,13.71,.473,9.482,rock)
  for(let j=-2;j<=2;j++){
    const x=x0+j*2.311
    b.panel(x,10.545,-210.896,1.975,2.391,pane,.299)
    b.panel(x,5.693,-210.908,1.857,2.389,pane,.237)
    b.panel(x,1.979,-210.903,1.768,3.221,iron,.222)
  }
  b.box(x0,3.94,-210.352,12.418,.234,1.577,zinc)
  b.box(x0,3.813,-209.693,12.103,.119,.142,0xffe7b2,-.564)
  const roof=y1-depth
  // The loading bay sits on a battered masonry plinth cut into the rock.
  b.extrudeX(x0-5.812,x0+5.812,[[35.931,-267.157],[35.931,-256.637],[45.11,-257.047],[49.402,-258.96],[49.402,-267.157]],0x8c8576)
  b.box(x0,49.274,-258.921,11.612,.352,.619,0xbdb097)
  if(p){
    const name=labelTexture(768,83,g=>{
      g.fillStyle='#853934';g.fillRect(0,0,768,83)
      g.fillStyle='#fff3cf';g.font='bold 50px Arial';g.textAlign='center'
      g.fillText('CITADELLE  ·  TÉLÉPHÉRIQUE',384,60,737)
    })
    b.box(x0,7.934,-210.878,11.979,1.448,.273,chalk)
    placard(p.root,name,x0,7.934,-210.721,11.741,1.246)
    for(let j=-2;j<=2;j++){
      const u=x0+j*2.311
      for(const h of [5.691,10.527]){
        b.box(u,h,-210.864,.094,2.397,.096,chalk)
        b.box(u,h-1.179,-210.836,2.088,.142,.279,chalk)
      }
      b.box(u,2.133,-210.851,.137,3.355,.146,rock)
      b.box(u,3.113,-210.839,1.903,.095,.169,rock)
      const v=x0+j*2.027
      b.panel(v,54.655,-258.855,.713,2.502,iron,j===1?.476:.157)
      b.box(v,56.063,-258.825,1.106,.298,.268,chalk)
      b.box(v,53.363,-258.798,.984,.164,.312,rock)
    }
    for(const k of [-1,1]){
      b.box(x0+k*5.337,54.951,-258.883,.656,10.926,.682,0xafa38c)
      for(let j=0;j<6;j++)b.box(x0+k*5.298,50.743+1.477*j,-258.836,.955,.537,.724,0xc1b49d)
      b.at(x0+k*6.226,0,-214.288,-k*Math.PI/2,()=>{
        for(const x of [-1.344,1.344]){
          b.panel(x,10.396,0,1.767,2.34,pane,.32)
          b.panel(x,5.564,0,1.638,2.322,pane,.189)
          b.panel(x,1.872,0,1.517,2.63,iron,.158)
        }
      })
    }
    b.box(x0,.257,-210.155,12.041,.098,1.513,0xc7bdac)
  }
  // Split landing: the cabin approaches from below, between the walkways.
  // A single floor across the mouth would intersect its lower corners.
  b.box(x0,roof-.178,z1,1.542,.323,4.025,rock)
  for(const k of [-1,1]){
    const x=x0+5.421*k
    b.box(x,roof-.316,z1,2.215,.628,4.169,rock)
    b.beam([x,roof-4.334,z1-1.907],[x,roof-.52,z1+1.773],.398,iron)
    b.box(x,roof+2.813,z1,.39,5.655,.417,iron)
    b.box(x0+5.446*k,y0-2.292,z0,.294,5.456,.365,iron)
    for(const h of [.63,1.14])b.box(x+k*.991,roof+h,z1,.114,.095,4.196,iron)
    for(const dz of [-2,0,2])b.box(x+k*.991,roof+.573,z1+dz,.12,1.144,.126,iron)
    b.box(x0+2.511*k,roof+4.895,z1-1.547,3.418,.094,.167,0xffe9ae,-.807)
    b.box(x0+2.534*k,roof-.115,-258.737,3.687,.187,.328,0xe5b74b)
  }
  b.box(x0,y0+lift+.121,z0,11.52,.279,.486,iron)
  b.box(x0,y1+lift+.053,z1,11.505,.292,.482,iron)
  for(const side of [-1,1]){
    const x=x0+side*2.52
    b.panel(x,62.649,-258.812,3.571,4.342,iron,.27)
    b.panel(x,10.308,-217.416,3.433,3.947,iron,.217)
    const cable=(t:number):Pt=>[x,mix(y0,y1,t)+lift-4.7*t*(1-t),mix(z0,z1,t)]
    const nodes=Array.from({length:13},(_,j)=>cable(j/12))
    for(let j=0;j<12;j++)b.beam(nodes[j],nodes[j+1],.129,iron)
    if(!p){
      const [u,y,z]=nodes[side<0?4:8]
      b.box(u,y-1.263,z,.153,2.584,.184,iron)
      b.box(u,y-4.083,z,3.071,2.778,2.744,0xbd3625)
      b.box(u,y-3.743,z,3.144,1.541,2.817,pane)
      continue
    }
    const c=new Batch()
    c.box(0,-1.089+lift*.5,0,.127,2.166+lift,.185,iron)
    c.box(0,lift-.032,0,.412,.213,.627,zinc)
    c.box(0,-3.631,0,2.926,2.618,2.688,0xcc3821)
    c.box(0,-3.367,0,2.997,1.513,2.732,0x264559,.483)
    c.box(0,-4.229,0,3.01,.137,2.778,0xf3b544)
    for(const k of [-1,1]){
      for(let j=-1;j<=1;j++)c.box(j*1.434,-3.367,k*1.354,.118,1.748,.13,chalk)
      c.box(k*1.467,-3.367,0,.101,1.748,.172,chalk)
      c.beam([0,-1.257,0],[k*1.026,-2.263,0],.127,iron)
    }
    c.box(0,-2.275,0,3.137,.206,2.83,chalk)
    c.box(0,-4.901,0,2.92,.246,2.732,zinc)
    const car=c.mesh()
    car.name=side<0?'Dinant · A':'Dinant · B'
    p.root.add(car)
    const ride=(time:number)=>{
      const u=clamp((1-Math.abs(time%148/74-1)-.079)/.842)
      const phase=u*u*(3-2*u)
      const at=(side<0?phase:1-phase)*12,i=Math.min(11,Math.floor(at))
      const [,y,z]=nodes[i],[,v,w]=nodes[i+1]
      car.position.set(x,mix(y,v,at-i)-lift,mix(z,w,at-i))
    }
    ride(0)
    p.updates.push(sim=>ride(sim.sceneTime))
  }
}

function saxophone(b:Batch,x:number,z:number,i:number){
  b.at(x,5.026,z,.67+i*.247,()=>{
    const colour=[0x2465a4,0xf0b12c,0xc73329,0x39a6a9,0x50478b][i%5]
    b.box(0,.121,0,1.183,.256,1.17,iron)
    b.beam([-.37,.39,0],[-.18,2.438,0],.298,colour)
    b.beam([-.18,2.43,0],[-.738,2.72,0],.179,gold)
    b.box(-.836,2.706,0,.426,.114,.123,zinc)
    b.box(-.02,.422,0,.826,.36,.394,colour)
    b.cylinder(.292,.882,0,.21,1.03,colour,.281,7)
    b.cylinder(.292,1.553,0,.275,.337,gold,.464,7)
    b.cylinder(.292,1.735,0,.374,.024,iron,.375,7)
    for(let j=0;j<4;j++)b.box(-.286+j*.018,.944+j*.251,.15,.169,.106,.068,gold)
  })
}

const bridgeDeck=(z:number)=>5.01-Math.max(0,z+127)*.087-Math.max(0,-z-200)*.271
const stairHead=-121.207
function pont(b:Batch,p?:Props){
  // The portals land beyond both antialiased banks of the Meuse mask.
  for(const z of [-128,-152,-176,-200]){
    b.box(39,1.183,z,10.915,5.36,2.151,rock)
    b.box(39,3.68,z,12.215,.496,2.68,chalk)
    for(const k of [-1,1])b.cylinder(39+5.211*k,1.1,z,1.39,5.32,0x918b81,1.071)
  }
  for(const [a,c] of [[-72,-127],[-127,-200],[-200,-217]]){
    const y1=bridgeDeck(a),y2=bridgeDeck(c)
    b.beam([39,y1-.417,a],[39,y2-.417,c],.856,0x636b6d,10.838)
    for(const k of [-1,1]){
      const x=39+k*5.2
      b.beam([39+k*4.343,y1-.322,a],[39+k*4.343,y2-.322,c],.674,0xbfb5a3,2.059)
      if(a!==-127)b.face([x,-.294,a],[x,-.294,c],[x,y2-.487,c],[x,y1-.487,a],rock)
      const rail=(u:number,v:number)=>{
        const h=bridgeDeck
        b.beam([x,h(u)+.924,u],[x,h(v)+.924,v],.089,iron,.116)
        if(!p)return
        b.beam([x,h(u)+.508,u],[x,h(v)+.508,v],.087,iron,.093)
        const n=Math.ceil((u-v)*.5)
        for(let j=0;j<=n;j++){
          const z=mix(u,v,j/n)
          b.box(x,h(z)+.441,z,.079,1.042,.089,iron)
        }
      }
      if(a===-72){
        rail(a,stairHead+1.76)
        rail(stairHead-1.76,c)
      }else rail(a,c)
    }
  }
  for(const k of [-1,1]){
    // Public stairs run down to each towpath, with gaps in the handrail.
    const h=bridgeDeck(stairHead)+.054,top=39+5.091*k,foot=39+13.391*k
    const n=p?24:6
    for(let j=0;j<n;j++){
      const w=mix(.138,h,(j+1)/n),x=mix(foot,top,(j+.5)/n)
      b.box(x,w*.5,stairHead,8.31/n,w,3.531,j%2?0xc7bca8:0xcdc5b4,0,false)
    }
    if(!p)continue
    for(const s of [-1,1]){
      const z=stairHead+s*1.699
      b.beam([foot,1.08,z],[top,h+.911,z],.082,iron)
      for(let j=0;j<=6;j++){
        const v=j/6
        b.box(mix(foot,top,v),mix(.635,h+.405,v),z,.093,1.058,.096,iron)
      }
    }
  }
  if(!p)return
  for(let j=0;j<20;j++)b.slab(39,5.029,-128-3.6*j,.156,1.91,chalk)
  for(const k of [-1,1])for(let i=0;i<7;i++){
    const z=-132.9-i*10.102
    saxophone(b,39+k*4.705,z,i+(k<0?2:0))
    if(i%3!==1)p.person(39+k*3.841,5.04,z+1.524,k*1.68)
    else p.lamp(39+k*4.82,5.018,z+2.76,1.572)
  }
}

// The river bends between the two quays. The two samples follow the local
// Meuse mask, with a dry margin outside the kerb and the stair abutments.
const leftBank=[-152,-148,-144,-140,-137,-134,-134,-135,-135,-134,-131,-127,-122,-118,-114]
const rightBank=[-216.3,-214,-212,-209.3,-206.6,-203.7,-201,-198.7,-196.6,-194.9,-193.1,-192.5,-192.2,-192.5,-192.5]
function edge(x:number,bank=leftBank){
  const t=bank===leftBank?(x+105)/15:(x+60)/10,i=Math.floor(clamp(t,0,bank.length-1.001))
  return mix(bank[i],bank[i+1],t-i)+(bank===leftBank?2.543:-1.621)
}

function bench(b:Batch,x:number,z:number,a:number,y=.14){
  b.at(x,y,z,a,()=>{
    for(const k of [-1,1])b.box(k*.889,.273,0,.157,.528,.516,iron)
    b.box(0,.525,0,2.714,.133,.716,0x956143)
    b.box(0,.926,.31,2.716,.233,.119,0xa86c4b)
    for(const k of [-1,1])b.box(k*1.057,.717,.33,.112,.664,.104,iron)
  })
}

// Awnings face the path, leaving the outer promenade open to the river.
function terrasse(b:Batch,p:Props){
  for(const [x,z,col] of [[-57,-117,0xab4f3b],[-50.538,-117,0x356761],[-26,-116.87,0xb58638]]){
    b.at(x,.139,z,0,()=>{
      b.box(0,.616,.287,5.717,1.248,1.063,0x946342)
      b.box(0,1.264,.287,5.961,.109,1.145,chalk)
      for(const k of [-1,1])for(const j of [-1,1])b.box(k*2.739,1.563,j*1.519,.114,3.125,.114,iron)
      for(let j=-4;j<=4;j++){
        const q=j*.692,tone=j%2===0?col:0xf8e6c8
        b.extrudeX(q-.346,q+.346,[[2.989,-2.15],[3.842,0],[2.989,2.15]],tone)
        b.box(q,2.846,-2.147,.693,.327,.075,tone)
      }
      for(let i=-2;i<=2;i++)b.orb(i*.879,1.436,.281,.418,.207,.342,[0xb95d3e,0xe0c363,0xf4a232,0x8eab47,0xb46b48][i+2],6,3)
    })
    p.person(x+.35,.133,z+1.06,Math.PI)
    p.person(x-1.355,.133,z-1.558,.337)
  }
  for(const [x,z,col] of [[-42.713,-119.534,0xf4e7c7],[-36.316,-121.746,0xbc513b],[-32.42,-116.707,0xf1ddaf]]){
    b.cylinder(x,1.73,z,.079,3.194,iron,.078,6)
    b.cylinder(x,3.162,z,2.349,.696,col,.322,8)
    b.cylinder(x,3.549,z,.294,.141,gold,.219,7)
    b.cylinder(x,1.137,z,.953,.128,0xa27348,.96,8)
    for(let j=0;j<3;j++){
      const a=j*TAU/3
      b.at(x+1.474*Math.sin(a),.138,z+1.474*Math.cos(a),-a,()=>{
        b.box(0,.289,0,.489,.453,.492,iron)
        b.box(0,.508,0,.592,.105,.598,0xb8794b)
        b.box(0,.767,.28,.597,.497,.096,0xa97048)
      })
    }
  }
}

function quays(b:Batch,p?:Props){
  const sand=0xc9bba4,stone=0xa29a8b
  // Fit the collegiate church square to the opposite waterline. At its
  // narrow end the landing stops behind the bank, below the street wall.
  for(let i=0;i<14;i++){
    const a=i*10-60,c=a+10,z=edge(a,rightBank),v=edge(c,rightBank)
    b.face([a,.212,z],[c,.212,v],[c,.212,-242],[a,.212,-242],0xb9ae9a)
    b.face([a,-.196,z],[c,-.196,v],[c,.212,v],[a,.212,z],rock)
    b.beam([a,.233,z],[c,.233,v],.125,chalk,.466)
    if(p&&!(a>=30&&a<=40)){
      for(let j=0;j<4;j++)b.box(a+2.5*j,.717,mix(z,v,j/4),.116,1.067,.128,iron)
      b.beam([a,1.214,z],[c,1.214,v],.091,iron)
    }
  }
  const path=(a:number,z:number,c:number,v:number,w:number,h=.104)=>{
    b.beam([a,h-.066,z],[c,h-.066,v],.133,sand,w)
    if(!p)return
    const q=.5*w/Math.hypot(a-c,z-v)
    for(const s of [-q,q]){
      const x=s*(z-v),u=s*(c-a)
      b.beam([a+x,h,z+u],[c+x,h,v+u],.076,stone,.204)
    }
  }
  // Two shaded walks and connecting alleys through the gap between rows.
  path(-73,-63.13,34.759,-63.13,4.358)
  path(43.518,-63.13,88.137,-63.13,4.358)
  path(-73,-94.354,26.392,-94.354,4.347)
  path(51.724,-94.354,88.127,-94.354,4.347)
  path(-40.172,-64,-16.479,-94.294,2.41,.092)
  path(80.836,-64,52.201,-94.451,2.703,.096)
  for(const x of [-73,23.483,53.368,87.036])path(x,-61.183,x,edge(x)+4.317,4.268,.118)
  path(-40.172,-62.782,-40.172,-49,2.483,.093)
  path(-16.499,-94.293,-16.499,-100.812,2.811,.09)
  for(const [a,c] of [[-90,30.921],[47.066,94.052]]){
    const cuts=[a,...leftBank.map((_,i)=>15*i-105).filter(x=>x>a&&x<c),c]
    for(let i=1;i<cuts.length;i++){
      const x=cuts[i-1],u=cuts[i],z=edge(x),v=edge(u)
      b.face([x,.151,z],[x,.151,z+8.541],[u,.151,v+8.541],[u,.151,v],0xb5ac99)
      b.face([x,-.187,z],[x,.151,z],[u,.151,v],[u,-.187,v],rock)
      b.beam([x,.177,z],[u,.177,v],.181,chalk,.563)
      b.beam([x,.152,z+8.561],[u,.152,v+8.561],.118,stone,.337)
      if(!p)continue
      const n=Math.ceil((u-x)/3.032)
      for(let j=0;j<n;j++){
        const t=j/n
        b.box(mix(x,u,t),.693,mix(z,v,t),.107,1.1,.138,iron)
      }
      for(const y of [.719,1.241])b.beam([x,y,z],[u,y,v],.089,iron)
      if(i===cuts.length-1)b.box(u,.693,v,.107,1.1,.138,iron)
    }
  }
  b.box(-29,.027,-114.816,82.027,.209,29.189,0xc5b7a0)
  b.box(-27,.006,-96.725,82.163,.133,6.782,stone)
  b.box(69.824,.042,-108.515,30.461,.172,16.209,0xbaaf9c)
  for(const x of [22.91,52.938])b.box(x,.014,stairHead+.793,8.218,.191,7.872,0xc3b79f)
  if(!p){
    for(const [x,n,z] of [[-55,5,-225],[50,4,-216],[-65,10,-105],[62,3,-105]]){
      for(let i=0;i<n;i++){
        const h=11+(i*5)%6,u=x+i*8
        b.box(u,h*.5,z,8.01,h,9.41,i%2?0xb9765a:0xe0b993,0,false)
        b.extrudeX(u-4.03,u+4.03,[[h,-4.74],[h+3,0],[h,4.74]],zinc)
      }
    }
    return
  }
  const rnd=new Rng('Quai de Meuse')
  terrasse(b,p)
  for(const x of [-79,-67,-62,-46,-21,-3,13,26,56,68,87]){
    const z=edge(x)
    if(x!==-46&&x!==26)p.tree(x,.123,z+7.217,rnd.range(5.29,8.63),x===13?'pink':'park')
    if(x!==-67&&x!==26)p.lamp(x+1.27,.153,z+1.127,.2)
    if(x===-46||x===-21||x===13||x===68)bench(b,x-2.134,z+6.322,.01)
    if(rnd.chance(.87))p.person(x-2.19,.155,z+2.31,rnd.range(1.98,4.425))
  }
  for(const [x,z,h,n] of [[-59,-79,8,6],[-32,-85,7,3],[-1,-74,9,4],[14,-87,6,3],[55,-76,6,3],[76,-86,7,2]]){
    for(let j=0;j<n;j++){
      const a=j*2.439,dist=Math.sqrt(j)*4.023
      const u=x+Math.cos(a)*dist,v=z+Math.sin(a)*dist
      p.tree(u,0,v,rnd.range(h*.726,h*1.231),j===3?'pink':j===4?'poplar':'park')
      for(let k=0;k<2;k++)p.shrub(u+rnd.range(-2.61,2.61),.014,v+rnd.range(-1.912,1.912),rnd.range(.739,1.841))
    }
  }
  for(const x of [-61,-43,-29,-14,3,64,76]){
    p.person(x,.129,-94.525,rnd.range(-2,2))
    p.lamp(x,.112,-61.526,.254)
    if(x<0)bench(b,x-2.102,-61.771,Math.PI,.098)
  }
  for(const [x,z] of [[-11,-211],[-29,-216],[60,-201],[71,-198],[-48,-219]]){
    p.lamp(x,.237,z)
    p.tree(x+1.82,.21,z,6.62)
  }
  for(const x of [-68,-64,-16,72,80,87,91]){
    const mid=x===-16?-233:-222
    for(let j=0;j<4;j++){
      const z=mid-j*5.167+rnd.range(-1.71,1.71)
      p.tree(x+rnd.range(-1.66,1.66),0,z,rnd.range(6.1,11.219),j===1?'pine':'park')
      p.shrub(x+rnd.range(-3.93,3.224),0,z+1.76,rnd.range(1.05,2.58))
    }
  }
  for(const x of [50.7,56.4,68.4,75.9]){
    const z=edge(x,rightBank)-3.811
    bench(b,x,z,Math.PI,.223)
    p.person(x+1.633,.218,z+1.877,rnd.range(.121,2.475))
  }
}

export function dinant(b:Batch,p?:Props){
  const seed=p?.rng.state
  cliff(b,p)
  gondolas(b,p)
  quays(b,p)
  if(p&&seed!==undefined)p.rng.state=seed
  notreDame(b,!!p)
  pont(b,p)
  b.box(39,-.142,-55.078,10.827,.566,34.07,0x9a9486)
  if(!p)return
  // Narrow shopfronts run along both banks. Leave a full block open for
  // the foot of the bridge and another for the cable station.
  frontage(p,'meuse',-55.8,-225,.222,5,0,8.332)
  frontage(p,'meuse',50.36,-216.62,.228,4,0,7.886)
  for(const x of [-65,62])frontage(p,'meuse',x,-105,.036,x<0?10:3,0,8.096)
  for(const k of [-1,1]){
    b.box(39+k*4.11,.17,-55,2.43,.107,34,0xbcae96)
    for(let j=0;j<7;j++){
      const x=39+k*7.716,z=-42-10.25*j
      p.tree(x,0,z,5.86+j%3,j%3?'park':'pink')
      if(j%2===0)p.person(x-3.764*k,.214,z-1,2.63)
    }
    for(let j=0;j<6;j++)p.person(19+k*(j*3.63+2.71),.231,-204.42-j%2,2.325*j)
  }
}

