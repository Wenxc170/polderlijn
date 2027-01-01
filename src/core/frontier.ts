import {routeFor,type Link,type Network,type Service,type Station} from './network.ts'
import {KM,clamp} from './math.ts'
import type {Entry} from './almanac.ts'

// A passenger's last local call is not necessarily close to the border.
// Continue on the running lines to the appropriate gateway. No new public
// stations or stop entries are introduced by these unadvertised legs.
const gateway:Record<string,string>={
  BFBMZ:'FLE',BFMS:'BLQV',DASW:'DAF',DRK:'DRKL',DRBB:'DRKL',DRO:'DRKL',
  DDSA:'DDSN',DMUGR:'DMGRI',DKK:'XCHBB',DNAZ:'DNSG'
}
// The Arlberg and Aš corridors already have full rails outside the layout.
// Handover takes place on those rails instead of a second stub beside them.
const outside:Record<string,string>={DMLIR:'XATKF',XATKF:'DMLIR',DNSP:'DNSG',DNSG:'DNSP'}

function select(path:Station[],last:Link):Link[]|undefined{
  let choices=[{via:[] as Link[],prev:last,cost:0}]
  for(let i=1;i<path.length;i++){
    const at=path[i-1],to=path[i]
    const root=at.edges.find(e=>!e.closed&&e.other(at)===to)!
    const next:typeof choices=[]
    for(const e of root.variants?.values()??[root]){
      let best
      for(const q of choices){
        if(e.floor(at)!==q.prev.floor(at)||q.prev===e)continue
        const reverse=e.port(at)===q.prev.port(at)
        if(reverse&&i>1)continue
        const cost=q.cost+(reverse?30:0)+(e.floor(to)!==to?3:0)+1/(1+e.volume)
        if(!best||best.cost>cost)best={via:[...q.via,e],prev:e,cost}
      }
      if(best)next.push(best)
    }
    choices=next
  }
  return choices.filter(q=>q.prev.floor(path.at(-1)!)===path.at(-1)).sort((a,b)=>a.cost-b.cost)[0]?.via
}
export function boundaryKey(e:Entry){
  if(!e.after.length)return ''
  const code=e.calls.at(-1)!.st.code,via=gateway[code]||code
  return via==='FLE'&&!e.after[0].name.startsWith('London')?'FLE_S':via
}
export function extend(net:Network,line:Service,key:string){
  if(!key)return line
  const index=line.nodes.length-1,start=line.nodes[index]
  const gate=key.split('_')[0],existing=outside[gate]
  const outlet=net.outlets.get(key)
  if(!existing&&!outlet)return line
  const codes=[start.code,...(start.code===gate?[]:[gate]),...(existing?[existing]:[])]
  const path=routeFor(net.byCode,codes,true)
  const i=path.findIndex(s=>s.code==='DRAP')
  if(i>0&&path[i-1].code==='DRR'&&path[i+1]?.code==='DRLT')path.splice(i,1)
  const onward=select(path,line.links.at(-1)!)
  if(!onward)return line
  if(outlet){onward.push(outlet);path.push(outlet.b)}
  const offset=line.offset.slice()
  for(const link of onward)offset.push(offset.at(-1)!+link.length)
  const last=onward.at(-1)!,length=offset.at(-1)!
  const end=length-last.length+Math.min(1540,last.length*.81)
  const fade=end-Math.min(405,(end-length+last.length)*.44)
  return {...line,onward:{index,end,fade},length,offset,
    links:line.links.concat(onward),nodes:line.nodes.concat(path.slice(1)),
    calls:line.calls.concat(onward.map(()=>false))}
}

// The visible section ends before the foreign stop. Allocate the in-map
// portion of the published running time, allowing for the Channel clock
// change. Never brake for the hidden control point in front of the viewer.
export function crossingTime(line:Service,e:Entry,top:number){
  const {index,end}=line.onward!
  const km=(end-line.offset[index])/KM
  const full=(line.length-line.offset[index])/KM
  let seconds=0
  for(let j=index;j<line.links.length;j++){
    const link=line.links[j]
    seconds+=3600*link.length/KM/Math.min(top,link.limit)
  }
  const call=e.calls.at(-1)!,abroad=e.after[0]
  const due=abroad.a-e.start-call.d+(abroad.name.startsWith('London')?60:0)
  const projected=seconds*1.06+Math.min(79,top*.331)
  // Short scenic stubs only represent a few km, even if the next booked
  // stop is Paris or London. Short-turn services use their own speed cap.
  const running=km>12?clamp(due*60-120,projected*.86,projected*1.32):projected
  return Math.round(Math.max(85,running,full*3600/top))
}
