import {routeFor,type Network,type Service,type Station} from './network.ts'
import type {Entry} from './almanac.ts'
import type {Train} from './sim.ts'
import type {Model} from '../data/services.ts'

/** A visitor can request a particular published working even when it does
 * not belong to the set of all-day shuttles. Keep every passenger call in
 * order, including repeated calls and boarding rules. Prefer the actual
 * diagram, then a section of a longer train, then adjacent corridors. */
type Route={path:Station[],indices:number[],line?:Service,source:'diagram'|'section'|'joined'}
function section(l:Service,stops:Station[],dir:number){
  const all=dir===1?l.nodes:l.nodes.slice().reverse()
  let start=all.indexOf(stops[0])
  while(start!==-1){
    const indices=[0]
    let i=start
    for(let j=1;j<stops.length;j++){
      i=all.indexOf(stops[j],i+1)
      if(i<0)break
      indices.push(i-start)
    }
    if(i>=0)return {indices,path:all.slice(start,i+1),line:l}
    start=all.indexOf(stops[0],start+1)
  }
}
const sameSeries=(a:number,b:number)=>Math.floor(a/100)===Math.floor(b/100)
function bestSection(e:Entry,stops:Station[]){
  let best=-Infinity,out
  for(const l of stops[0].services){
    if(l.model==='CARGO')continue
    for(const dir of [1,-1]){
      const p=section(l,stops,dir)
      if(!p)continue
      const close=l.references[dir===1?0:1].some(r=>sameSeries(r[0],e.number))
      const q=(l.category===e.kind?14:0)+(l.operator===e.op?8:0)+(close?22:0)-p.path.length*.72
      if(q>best){best=q;out=p}
    }
  }
  return out
}
function alignment(net:Network,trains:Train[],e:Entry):Route{
  const stops=e.calls.map(c=>c.st)
  for(const t of trains){
    if(t.extra)continue
    const side=t.duties.findIndex(d=>d?.group===e.group)
    if(side<0)continue
    const hit=section(t.line,stops,side===0?1:-1)
    if(hit)return {...hit,source:'diagram'}
  }
  const whole=bestSection(e,stops)
  if(whole)return {...whole,source:'section'}
  const path=[stops[0]],indices=[0]
  for(let i=1;i<stops.length;i++){
    const from=stops[i-1],to=stops[i]
    const adjacent=from.edges.some(l=>!l.closed&&l.other(from)===to)
    const leg=adjacent?[from,to]:bestSection(e,[from,to])?.path
    let route=leg
    if(!route){
      const pair=[from.code,to.code]
      try{route=routeFor(net.byCode,pair,['ICD','ECD','EST','TGV'].includes(e.kind))}
      catch{route=routeFor(net.byCode,pair,true)}
    }
    path.push(...route.slice(1))
    indices.push(path.length-1)
  }
  return {path,indices,source:'joined'}
}
function rolling(e:Entry,route:Route,wired:boolean):Model{
  const l=route.line
  if(route.source==='diagram'&&l)return l.model
  const {op,number,kind:k}=e
  if(k==='EST')return number<9200?'EUROSTAR':'PBKA'
  if(k==='ICE')return 'ICE'
  if(k==='EC')return 'EUROCITY'
  if(k==='ECD')return 'ECD'
  if(k==='ICD')return 'ICNG'
  if(k==='OTC')return 'OUIGO'
  if(k==='TGV')return route.path.some(s=>s.code==='LUX')?'TGV2N':'TGV'
  if(k==='TER')return 'TER2N'
  if(k==='N')return 'NACHT'
  if(l?.category===k&&l.operator===op)return l.model
  if(e.source==='LU')return k==='RB'?'CFL2400':'KISS'
  if(e.source==='BE'||e.source==='WE')return !wired?'MW41':k==='IC'?'M7':k==='L'?'AM96':'AM08'
  if(op.includes('RE13'))return 'DBRE'
  if(op.includes('RE18'))return 'FLIRT3'
  if(op.includes('RE19'))return 'VIAS'
  if(op.includes('RB61'))return 'EUROBAHN'
  if(op.includes('DB Regio'))return 'DB'
  if(op.includes('Qbuzz'))return 'QBUZZ'
  if(op.includes('RRReis'))return op.includes('Arriva')?'RRA':'RR'
  if(op.includes('Blauwnet'))return wired?'FLIRT':'LINT'
  if(op.includes('Arriva'))return 'GTW'
  return k==='SPR'?'SNG':'VIRM'
}
export function working(net:Network,trains:Train[],e:Entry){
  const route=alignment(net,trains,e),nodes=route.path
  const links=nodes.slice(1).map((s,i)=>nodes[i].edges.find(l=>!l.closed&&l.other(nodes[i])===s)!)
  const offsets=[0]
  for(const l of links)offsets.push(offsets.at(-1)!+l.length)
  const electric=links.every(l=>l.wired),model=rolling(e,route,electric)
  const fast=['ICE','IC','ICD','ECD','EC','N','EST','RE','TER','TGV','OTC'].includes(e.kind)
  const flags=new Set(route.indices)
  const line:Service={
    series:2000000+e.id,model,nodes,links,fleet:1,calls:nodes.map((_,i)=>flags.has(i)),
    note:e.weekend?'周六海滨线':undefined,category:e.kind,operator:e.op,electric,fast,headway:0,
    overrides:new Map(),references:[[e.reference],[]],length:offsets.at(-1)!,offset:offsets
  }
  return {line,source:route.source}
}
