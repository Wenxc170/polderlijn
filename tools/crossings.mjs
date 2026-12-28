import { Network } from '../src/core/network.ts'
const n=new Network(), intersections=[],juncts=[]
for(const l of n.links)for(const p of l.pts){
  n.proximity.visit(p.x,p.z,12,q=>{
    const e=q.link
    if(e.id<=l.id)return
    const common=[l.a,l.b].find(st=>st===e.a||st===e.b)
    const d=Math.hypot(p.x-q.x,p.z-q.z)
    if(d>10)return
    if(!common){
      if(intersections.some(i=>i.e===e&&i.l===l&&Math.abs(i.s-p.s)<90))return
      intersections.push({l,e,s:p.s,x:q.s})
    }else{
      const a=common===l.a?p.s:l.length-p.s,b=common===e.a?q.s:e.length-q.s
      if(l.port(common)!==e.port(common))return
      let item=juncts.find(ei=>ei.l===l&&ei.e===e)
      if(!item)juncts.push(item={l,e,code:common.code,a:0,b:0})
      item.a=Math.max(a,item.a);item.b=Math.max(b,item.b)
    }
  })
}
console.log('unrelated junctions',intersections.length)
for(const {l,e,s,x}of intersections)console.log(l.code,Math.round(s)+'/'+Math.round(l.length),e.code,Math.round(x)+'/'+Math.round(e.length))
console.log('approx coincident tracks',juncts.length)
for(const {code,a,b,l,e} of juncts.sort((a,b)=>b.a-a.a).slice(0,30))console.log(code,l.code,Math.round(a)+'/'+Math.round(l.length), e.code,Math.round(b)+'/'+Math.round(e.length))

