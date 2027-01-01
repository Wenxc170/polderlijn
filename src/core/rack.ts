// Zugspitzbahn. Unlike an adhesion railway this line climbs straight up
// the Wetterstein. Keep a copy of the measured slope before the adjacent
// valley lines limit their gradients. All dimensions are model metres.
type Surface={field:Uint16Array|Uint8Array,x0:number,z0:number,w:number}
type Point={x:number,z:number,s:number,y:number}
function blend(a:number,b:number,d:number){
  const k=Math.min(1,Math.max(0,(d-a)/(b-a)))
  return k*k*(3-2*k)
}
const X=74163,Z=100944
// Centre and platform height of the three small stops above Grainau.
// The actual 1,000 / 1,640 / 2,588 m heights are compressed to leave
// sufficient length for the nearly level entrance and exit tangents.
const stops=[[123,-752,184],[20,-275,281],[-60,162,453]]
export function saveMassif({field,x0,z0,w}:Surface){
  const cells:{k:number,x:number,z:number,a:number,v:number}[]=[]
  for(let j=Math.floor((Z-z0-973)/32);j<(Z-z0+810)/32;j++){
    for(let i=Math.floor((X-x0-918)/32);i<(X-x0+918)/32;i++){
      const x=i*32+x0-X,z=j*32+z0-Z,k=i+j*w
      const a=blend(875,412,Math.hypot(x,Math.max(0,z,-z-349)))*blend(-956,-746,z)
      if(a)cells.push({k,x,z,a,v:field[k]})
    }
  }
  return ()=>{
    for(const {k,x,z,a,v} of cells){
      const crest=535-Math.hypot(x*.55,z)*.54
      const raw=field[k]/4
      let h=raw+a*(Math.max(raw,v/4,crest)-raw)
      for(const [u,t,y] of stops){
        const d=Math.hypot(x-u,z-t)
        h+=(y-h)*blend(208,73,d)
      }
      field[k]=Math.round(h*4)
    }
  }
}

// Cut a bench above the forest. Use the closest point on the centreline
// at each grid vertex, not the nearest railway sample (an uneven staircase
// on curves). In the long bore only ensure rock cover above the crown.
export function rackBed({field,x0,z0,w}:Surface,points:Point[],s:number,bore:boolean){
  const closest=new Map<number,{d:number,y:number,u:number}>()
  for(let n=1;n<points.length;n++){
    const a=points[n-1],b=points[n],dx=b.x-a.x,dz=b.z-a.z
    const i0=Math.round((a.x-x0)/32),j0=Math.round((a.z-z0)/32)
    for(let j=j0-4;j<=j0+4;j++)for(let i=i0-4;i<=i0+4;i++){
      const x=i*32+x0-a.x,z=j*32+z0-a.z,k=i+j*w
      const f=Math.min(1,Math.max(0,(x*dx+z*dz)/(dx*dx+dz*dz||1)))
      const d=Math.hypot(x-dx*f,z-dz*f)
      if(d>136||d>=(closest.get(k)?.d??Infinity))continue
      const u=a.s+f*(b.s-a.s)
      closest.set(k,{d,y:a.y+f*(b.y-a.y),u:Math.min(u,s-u)})
    }
  }
  for(const [k,{d,y,u}] of closest){
    // The 32 m platform also uses the next bilinear terrain samples.
    // Keep a level shelf out to the last grid vertex at each end. Taper
    // into the cut before the entrance to the long summit tunnel.
    if(u<=40)continue
    const h=field[k]/4
    const bed=y-1.36-Math.min(1,u/64)*.8
    const roof=bore?blend(54,127,u):0
    const target=bed+roof*(Math.max(h,y+13.2)-bed)
    field[k]=Math.round(4*(h+blend(131,48,d)*blend(40,59,u)*(target-h)))
  }
}
