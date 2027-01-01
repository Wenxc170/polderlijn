import dem from '../data/relief.json' with {type:'json'}

// The coarse survey is kept out of the rendering loop. Expand it once
// onto the common 32 m lattice, where the platform aprons will be levelled.
// Heights in this lattice are in quarter metres, including above 63.75 m.
export function survey(field:Uint16Array,w:number,h:number){
  const {step,width,height}=dem
  const raw=atob(dem.data),n=width*height
  const grid=new Uint16Array(n),corridor=new Uint8Array(n)
  let tail=n
  for(let j=0,k=0;j<height;j++){
    let y=0
    for(let i=0;i<width;i++,k++){
      const code=raw.charCodeAt(k)
      corridor[k]=code&1
      if((code>>1)===64){
        y=raw.charCodeAt(tail++)+256*raw.charCodeAt(tail++)
      }else y+=(code>>1)-(code>=128?128:0)
      grid[k]=y*2
    }
  }
  if(tail!==raw.length||step*(width-1)<w-1||step*(height-1)<h-1)throw Error('Incomplete terrain survey')
  // Interpolate row endpoints before walking across a cell. This is
  // also used by grade audits in Node, without any image or GPU APIs.
  for(let j=0;j<h;j++){
    const r=j%step,base=((j-r)/step)*width
    let a=grid[base]*step+r*(grid[base+width]-grid[base])
    for(let i=0,k=base+1;i<w;i+=step,k++){
      const b=grid[k]*step+r*(grid[k+width]-grid[k])
      if(a||b){
        const first=j*w+i,last=first+Math.min(step,w-i)
        for(let t=first;t<last;t++)field[t]=Math.round((a*step+(b-a)*(t-first))/(step*step))
      }
      a=b
    }
  }
  return {step,width,corridor}
}
