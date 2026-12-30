import type {Station} from '../core/network.ts'
import type {Batch} from './kit.ts'
import type {Props} from './props.ts'
import {nurembergFront} from './stationPortals.ts'
import {stairPortal} from './localStations.ts'

// Both banks have individual roofs, longer at the mainline platforms.
// Both banks share the Mitteltunnel, independent of the lower S-Bahn model.
const frame=0x506571,trim=0x738994,pale=0xc5c8c1
export const nuremberg=(st:Station)=>st.code==='DNN'&&!!st.main.wing&&!st.below

export function nurembergPlatform(b:Batch,gl:Batch|undefined,p:Props|undefined,z:number,surface:number,wing:boolean){
  if(p)stairPortal(b,p,z,surface,wing?4.953:3.308,true)
  const h=wing?5.087:5.228,y=surface+h,span=wing?32.753:43.11,overhang=wing?2.078:2.157
  const lamps=wing?3:4,posts=wing?[4.121,16.238,28.518]:[4.121,17.281,28.518,40.119]
  if(!gl){
    for(const k of [-1,1])b.box(k*posts[1],surface+h*.5,z,.311,h,.341,trim)
    b.box(0,y+.117,z,span*2,.236,overhang*2,pale)
    b.box(0,y+.221,z,span*2,.13,1.432,trim)
    return
  }
  b.box(0,y,z,span*2,.237,.512,frame)
  for(const k of [-1,1]){
    const edge=z+k*overhang,low=z+k*.218,high=z+k*.822
    gl.face([-span,y,low],[span,y,low],[span,y+.145,high],[-span,y+.145,high],0x86c6c6)
    b.extrudeX(-span,span,[[y+.151,high],[y+.379,edge],[y+.251,edge],[y+.031,high]],pale)
    b.box(0,y+.312,edge,span*2,.237,.133,trim)
    b.box(0,y-.031,high,span*2,.164,.113,frame)
    for(let j=-lamps;j<=lamps;j++)b.box(j*9.074,y-.14,high,7.789,.097,.149,0xfff3d7,-.931)
    for(const t of posts){
      const x=k*t
      b.box(x,surface+h*.5,z,.183,h,.253,trim)
      b.box(x,surface+.309,z,.299,.621,.338,frame)
      for(const j of [-1,1]){
        b.beam([x,y-.942,z],[x,y+.164,z+j*overhang],.111,frame)
        b.beam([x,y-.064,z],[x,y+.186,z+j*overhang],.117,trim)
      }
    }
  }
}

export function nurembergBase(st:Station,b:Batch,low=false){
  const span=47.071,h=st.y-st.ground-.282
  if(low)return nurembergFront(st,b)
  for(const side of [-1,1]){
    // Extend the same mullion spacing down to the apron to close the gap
    // at the junction of the main hall and the adjoining railway bed.
    const z=side*19.391
    b.box(0,st.ground+h*.5-.035,z,span*2,h+.133,.426,0x90887d,0,false)
    b.box(0,st.ground+h-.089,z,span*2,.25,.568,frame)
    for(let j=0;j<=15;j++){
      const x=span*(2*j/15-1)
      b.box(x,st.ground+h*.5,z,.377,h,.532,0x7a7c78,0,false)
    }
  }
}
