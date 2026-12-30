import {Rng} from '../core/math.ts'
import {facade,thatched,type germanLot} from './germanHomes.ts'
import type {Batch} from './kit.ts'
import {car,type Props} from './props.ts'

type Home=ReturnType<typeof germanLot>
type Garden=NonNullable<ReturnType<typeof gardenSite>>
const lawns=[0x87a55e,0x769550,0x8ba353,0x96ad68,0x78985d]
const hedge=[0x517637,0x638542,0x466a3b,0x6c8738]
const flowers=[0xe7b549,0xc94438,0xe9c1be,0xc96586,0xca543a]
const path=0xcfc4ae,metal=0x4a5c5e,paint=0xefe3c5,wood=0x855536

// All frontages end on the pavement. The building can shift inside its
// parcel. Extend its garden only as far as the reserved station rectangle,
// stopping early at sloping ground, streams and neighbouring road mouths.
export function gardenSite(p:Pick<Props,'plot'>,opens:(x:number,z:number,r:number)=>boolean,
  x:number,lot:Home,road:number,country:boolean){
  const dir=road>0?-1:1,r=new Rng(lot.seed),centre=-dir*lot.shift
  // A diagonal lane can miss the centre of a plot and clip the last
  // metre of the hedge. Check the outer edge, not only its centre.
  const row=(v:number)=>{
    const z=lot.z+dir*v
    for(const u of [-9.23,0,9.23]){
      const a=x-lot.shift+u
      if(opens(a,z,.33)||!p.plot!(a,z,.24))return false
    }
    return true
  }
  const depth=Math.abs(lot.z-road)-6.199
  if(!row(0)||!row(7.93)||!row(-7.72))return
  const full=row(depth)&&row(depth*.5)
  const front=full?depth:Math.min(7.93,depth)
  let back=7.72
  const end=Math.min(71.48-Math.abs(lot.z),r.range(13.78,24.24))
  for(let v=end;v>8.41;v-=4.55){
    if(!row(-v)||!row(-v*.5)||v>18.44&&!row(5-v))continue
    back=v
    break
  }
  const use=r.int(0,9)
  return {depth,front,back,centre,dir,full,grass:r.pick(lawns),green:r.pick(hedge),
    allotment:country&&use===0&&back>14,
    orchard:country&&use===1||use===2,parking:!country&&use<6}
}

// A pitched garden shed with two boarded doors under the eaves.
function shed(b:Batch,x:number,z:number,r:Rng,light:boolean){
  const wall=r.pick([wood,0x8b4c31,0x416350,0x627869]),tile=r.pick([0x5d5c56,0x803c2c,0x444e52])
  b.at(x,.094,z,0,()=>{
    b.box(0,1.162,0,4.57,2.345,3.193,wall,0,false)
    for(const k of [-1,1]){
      b.face([-2.51,2.29,k*1.941],[2.51,2.29,k*1.941],[2.51,3.254,0],[-2.51,3.254,0],tile)
      b.face([k*2.285,2.29,1.941],[k*2.285,2.29,-1.941],[k*2.285,3.254,0],null,wall)
    }
    if(light)return
    b.panel(-.68,1.041,1.613,2.433,2.16,paint)
    for(const k of [-1,1])b.panel(-.68+k*.573,1.029,1.634,1.063,1.978,wall)
    b.panel(1.368,1.42,1.616,1.126,1.053,paint)
    b.panel(1.368,1.42,1.633,.98,.879,metal,.14)
    b.panel(1.368,1.42,1.649,.077,.96,paint)
  })
}

function beds(b:Batch,x:number,z:number,r:Rng){
  for(const side of [-1,1]){
    const u=x+side*1.453
    b.box(u,.189,z,2.345,.238,4.892,0x845537)
    b.slab(u,.328,z,2.084,4.649,0x614432)
    for(let j=-1;j<=1;j++){
      const v=z+j*1.447
      b.box(u,.432,v,1.878,.243,.782,r.pick(hedge))
      b.slab(u,.563,v,1.812,.238,r.pick(flowers))
    }
  }
}

// Local +z points to the house gate. Use the same plan at both viewing
// distances. Fine props can disappear without moving a shed or driveway.
export function garden(b:Batch,p:Props,x:number,y:number,lot:Home,site:Garden,light=false){
  const {depth,front,back,dir,centre,green,grass,full,allotment,orchard,parking}=site
  const {key,turn,z,seed}=lot,r=new Rng(seed+5)
  const {d,entry}=facade(key),stone=thatched(key)
  const door=turn?-7.024:entry,foot=turn?entry*.966:d*.5
  const left=centre-8.966,right=centre+8.966
  const tree=(u:number,v:number,h:number,pink=false)=>{
    if(light){
      b.cylinder(u,h*.28,v,.132,h*.56,wood,.12,4)
      b.orb(u,h*.71,v,h*.281,h*.326,h*.281,pink?0xdb928d:green,5,3)
    }else p.tree(x+dir*u,y+.085,z+dir*v,h,pink?'pink':'park')
  }
  const carport=full&&!turn&&front>10.8&&parking
  const park=carport?(door>0?left+2.458:right-2.458):0
  const cabin=back>13.284&&!orchard&&r.chance(.647)
  const produce=back>13.731&&(allotment||!orchard&&r.chance(.392))
  b.at(x,y,z,dir>0?0:Math.PI,()=>{
    // A low plinth extends below the station terrace. Narrower than the
    // reserved address so neighbouring hedges have a maintenance gap.
    b.box(centre,-.311,(front-back)/2,18.41,.752,front+back,grass,0,false)
    b.slab(door,.122,(foot+front)/2,1.443,front-foot+.23,path)
    if(turn)b.slab((door-d*.48)/2,.123,foot,-door-d*.48,1.429,path)
    if(!full){
      // A junction clips the corner. Only continue the footway to the
      // near pavement, never draw a hedge across that road.
      const reach=depth-front
      if(reach>0&&p.plot!(x+dir*door,z+dir*(front+reach*.5),1.38))
        b.slab(door,.126,front+reach*.5,1.414,reach+.111,path)
    }
    if(carport)b.slab(park,.143,front-2.388,3.256,5.11,0xb0aca1)
    if(back>9.1){
      b.slab(centre,.108,-7.54,9.6,2.21,0xc6b99c)
      if(cabin){
        b.slab(centre-3.936,.116,-(back+5.48)/2,1.09,back-7.23,path)
        shed(b,centre-4.37,-back+2.84,r,light)
      }else if(back>11.64)tree(centre-4.83,-back+3,r.range(4.441,7.76),r.chance(.341))
      if(orchard&&back>13.64){
        tree(centre+3.86,-back+3.088,6.16)
        if(back>18.89)tree(centre+3.661,-9.824,4.71,true)
      }
    }
    if(!carport&&front>9.65)tree(door>0?left+2.17:right-2.17,front-2.262,r.range(3.462,5.26),r.chance(.275))
    const h=r.range(.588,1.158),rim=front-.42
    const fence=(a:number,d:number)=>{
      if(d-a<.21)return
      b.box((a+d)/2,(stone?.35:h*.5)+.081,rim,d-a,stone?.7:h,.472,stone?0x8b7d70:green,0,false)
      if(light)return
      if(stone)for(let u=a+.52;u<d-.321;u+=.873)b.orb(u,.774,rim,.512,.204,.333,0x9f9686,5,3)
      if(d-a>4.51&&front>8.68&&r.chance(.751)){
        const c=r.pick(flowers)
        for(let j=-2;j<=2;j++)b.orb((a+d)/2+.709*j,.36,rim-.78,.433,.354,.319,c,5,3)
      }
    }
    if(full){
      const line=(a:number,d:number)=>{
        if(!carport||park+1.71<a||park-1.71>d)fence(a,d)
        else{fence(a,park-1.71);fence(park+1.71,d)}
      }
      line(left,door-.962);line(door+.962,right)
    }
    if(light)return
    if(produce)beds(b,centre+4.511,-back+3.716,r)
    if(back>11.12){
      b.box(centre,.617,-back+.32,18.206,1.074,.449,green,0,false)
      b.box(right,.497,(-back+1.317)/2,.398,.833,back+1.161,green,0,false)
    }
    if(carport){
      const k=r.int(0,6)
      p.place('da'+k,()=>car(k,true),x+dir*park,y+.151,z+dir*(front-2.418),r.chance(.5)?Math.PI/2:-Math.PI/2)
    }
    if(full&&front>7.744){
      const u=door+1.064
      b.box(u,.753,rim,.109,1.43,.133,metal)
      b.box(u,1.282,rim,.568,.414,.324,r.pick([0xbb3e31,metal,0x31514b]))
      b.panel(u,1.351,rim+.173,.382,.084,paint)
    }
  })
}

// The same shop and arcade occupy an address in the station and in the
// approach tile. Small objects are only added when the square is in view.
type UrbanFront={
  depth:number, dir:number, business:number, arcade:boolean, path:boolean
}

export function frontagePlot(lot:Home,road:number,x:number,inside:boolean,arcade:boolean):UrbanFront{
  const dir=road>0?-1:1
  const depth=Math.abs(lot.z-road)-6.191
  const shop=lot.key>=4&&lot.key<8&&lot.height>.819&&!lot.glass&&Math.abs(x)<109
  const r=new Rng(lot.seed+23)
  return {depth,dir,arcade,business:!arcade&&shop&&r.chance(.64)?r.int(0,5):-1,path:!inside}
}

// A coach arch opens a sightline all the way through the perimeter block.
// Two shoulders, a recessed keystone and the inner vault surround real space.
function gatehouse(b:Batch,seed:number,light:boolean){
  const col=seed%2?0xd0ae80:0xb56c54,slate=0x49484a,stone=0xe6d8b5
  const a=2.218,z=5.48,h=14.882,w=6.82
  for(const k of [-1,1])b.box(k*(w+a)/2,2.147,0,w-a,4.45,2*z,col,0,false)
  b.box(0,(h+4.148)/2,0,w*2,h-4.148,z*2,col)
  b.box(0,h-.087,0,w*2+.269,.428,z*2+.376,stone)
  for(const k of [-1,1]){
    b.face([-w,h,k*(z+.28)],[w,h,k*(z+.28)],[4.24,h+3.896,0],[-4.24,h+3.896,0],slate)
    b.face([k*w,h,-z-.28],[k*w,h,z+.28],[k*4.24,h+3.896,0],null,slate)
    b.at(0,0,k*z,k>0?0:Math.PI,()=>{
      for(const j of [-1,1]){
        b.panel(j*4.404,1.826,.057,2.125,2.918,0x3a4f50,.467)
        if(!light){
          b.box(j*(a+.194),1.471,.09,.436,2.883,.287,stone)
          b.box(j*(a+.194),2.809,.121,.643,.339,.411,stone)
          for(let i=0;i<4;i++)b.panel(j*6.485,1.062+i*.773,.091,.46,.698,stone)
          b.panel(j*4.404,2.519,.085,2.234,.124,paint)
        }
      }
      for(let i=0;i<9;i++){
        const at=(n:number):[number,number,number]=>[a*Math.cos(n*Math.PI/9),2.735+1.386*Math.sin(n*Math.PI/9),.09]
        const u=at(i),v=at(i+1)
        b.face(u,v,[v[0],4.32,.09],[u[0],4.32,.09],col)
        if(!light){
          b.beam(u,v,.399,stone,.368)
          b.face(u,v,[v[0],v[1],-z],[u[0],u[1],-z],0xa3927c)
        }
      }
      b.box(0,4.147,.204,.738,.681,.517,stone)
      for(let j=0;j<3;j++){
        const y=6.24+j*3.39
        if(!light)b.box(0,y-1.371,.101,w*2,.205,.313,stone)
        for(let i=-2;i<=2;i++){
          const u=i*2.628
          b.panel(u,y,.047,1.94,2.319,stone)
          b.panel(u,y,.098,1.656,2.058,0x354753,((i+2)*5+j+seed)%4<2?.437:.02)
          if(light)continue
          b.panel(u,y,.131,.085,2.048,paint)
          b.panel(u,y+.347,.137,1.663,.089,paint)
          b.box(u,y-1.143,.174,2.08,.134,.367,paint)
        }
      }
    })
  }
  if(light)return
  for(const k of [-1,1]){
    b.box(0,3.874,3.36*k,.74,.139,1.19,0xffe2aa,-.6)
    b.box(0,4.063,3.36*k,.078,.372,.081,metal)
  }
}

function cafe(b:Batch,colour:number,u:number,v:number){
  b.cylinder(u,1.51,v,.041,2.83,metal,.041,5)
  b.cylinder(u,.932,v,.887,.107,wood,.887,8)
  for(let i=0;i<8;i++){
    const edge=(n:number,y:number):[number,number,number]=>[u+1.704*Math.cos(n*Math.PI/4),y,v+1.704*Math.sin(n*Math.PI/4)]
    const c=i%2?colour:paint
    b.face(edge(i,2.598),edge(i+1,2.598),[u,3.199,v],null,c)
    b.face(edge(i,2.598),edge(i+1,2.598),edge(i+1,2.433),edge(i,2.433),c)
  }
  for(const k of [-1,1])for(const j of [-1,1]){
    const x=u+k*.846,z=v+j*.873
    b.box(x,.602,z,.544,.127,.481,wood)
    b.box(x,.404,z,.123,.373,.163,metal)
    b.box(x,.847,z+j*.207,.563,.511,.084,colour)
  }
}

// One side of a sidewalk has deep setbacks around bus bays. The other
// is a narrow row of corner shops with entries directly on the pavement.
export function urbanFront(b:Batch,p:Props,x:number,y:number,lot:Home,front:UrbanFront,light=false){
  const {depth,dir,arcade,business,path:backWalk}=front
  const {key,seed,z}=lot
  const r=new Rng(seed+107)
  const wide=depth>11
  const entry=arcade||business>=0||lot.glass?0:facade(key).entry
  const stone=r.pick([0xbaa990,0xc1b7a2,0xb1ada0,0xb5b6af])
  b.at(x,y,z,lot.angle,()=>{
    b.box(0,-.29,(depth+5)/2,13.94,.801,depth-4.921,stone,0,false)
    b.slab(entry,.127,(depth+5)/2,arcade?4.273:lot.glass?4.8:1.581,depth-4.88,0xd4ccbc)
    if(arcade){
      gatehouse(b,seed,light)
      b.slab(0,.144,-2.03,4.28,15.919,0xc4b8a6)
    }
    if(backWalk){
      // The pedestrian alley links both back doors across a narrow shared
      // courtyard. No decorative shed or tree stands in a passage.
      b.box(0,-.318,-11.004,13.97,.797,8.153,0x929e73,0,false)
      b.slab(0,.109,-11.004,13.97,2.186,0xb9afa0)
      b.slab(entry,.12,-8.408,arcade?4.213:1.491,5.197,0xc8bcaa)
      if(!light){
        if(seed%2)p.tree(x+dir*4.55,y+.09,z-dir*8.291,r.range(4.33,6.89),'park')
        else b.box(-4.936,.584,-8.623,3.47,.955,1.252,greenery(seed))
      }
    }
    if(light)return
    const fabric=r.pick([0x147163,0xb8462d,0x3e5365,0xd19248])
    if(wide){
      // The bus canopy, behind the actual kerb, extends 10.2 m from the
      // road axis. Keep dining terraces clear of it and of the cycleway.
      const limit=depth-4.151
      b.slab(0,.137,limit,13.974,.226,0x918778)
      b.slab(0,.141,limit+.269,13.964,.121,0xe2d4ba)
      if(business===0||business===3){
        for(const k of [-1,1])cafe(b,fabric,k*3.47,8.766)
        p.person(x-dir*1.247,y+.191,z+dir*8.771,lot.angle)
      }else if(business<0&&!lot.glass){
        for(const k of [-1,1]){
          b.box(k*4.637,.325,8.515,3.746,.466,1.219,0xb19578)
          b.box(k*4.637,.732,8.515,3.49,.413,.994,greenery(seed+k))
          if(seed%3)for(let i=-2;i<=2;i++)b.orb(4.637*k+i*.61,1.016,8.543,.341,.203,.282,flowers[(seed+1)%5],5,3)
        }
      }
      for(const k of [-1,1])b.box(k*6.191,.512,9.647,.15,.852,.151,metal)
    }
    if(business>=0||arcade)return
    // Small projecting blade and strip light make the door legible in an
    // otherwise very similar row of residential facades.
    if(lot.glass){
      b.box(0,1.673,6.731,4.732,3.257,.22,metal)
      for(const k of [-1,1])b.panel(k*.969,1.598,6.864,1.789,2.912,0x415c61,.597)
      b.box(0,3.345,7.413,5.788,.269,1.879,metal)
      b.panel(0,3.344,8.363,4.39,.132,0xffe9bf,-.623)
    }else if(wide&&key>=4&&key<8&&seed%3===1){
      b.box(4.644,2.919,6.248,.13,.773,1.068,fabric)
      b.box(4.644,2.92,6.788,.163,.339,.045,paint,-.4)
    }
  })
}
function greenery(seed:number){return hedge[seed%hedge.length]}
