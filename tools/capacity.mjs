import {Network} from '../src/core/network.ts'
import {Simulation} from '../src/core/sim.ts'
import {readFileSync} from 'node:fs'
const opt=(key,val)=>process.argv.find(x=>x.startsWith('--'+key+'='))?.split('=')[1]??val
const file=opt('water',''),spans=new Map()
if(file)for(const r of JSON.parse(readFileSync(file,'utf8'))){
  if(!spans.has(r.link))spans.set(r.link,[])
  spans.get(r.link).push(r)
}
const net=new Network((x,z,e,d)=>spans.get(e.code)?.some(t=>d>=t.from+11&&d<t.to-11))
const separation=+opt('block',0)
if(separation)for(const e of net.links)if(e.mode==='double'&&Math.max(e.a.services.length,e.b.services.length)>=+opt('hub',7))e.blocks=Math.max(1,Math.floor(e.length/separation))
for(const c of opt('loops','').split(','))if(c)net.byCode[c].turnbacks=15
const sim=new Simulation(net)
sim.events=sim.weather.auto=true
sim.rng.state=Number(opt('seed',812092));sim.weather.rng.state=sim.rng.state+13
// Group time spent at restrictive signals by bottleneck, from the first
// operating day. Use matching seed, step and water geometry across trials.
sim.events=sim.weather.auto=!process.argv.includes('--fair')
const duration=+opt('hours',12)*3600,step=+opt('step',3)
const byEdge=new Map(),bySt=new Map(),byType=new Map(),history=new Map()
const rank=(m,n=12)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+Math.round(v*step/60)).join(' / ')
let total=0,max=0,example
const stats=[0,0,0,0,0]
const track=(m,k)=>m.set(k,(m.get(k)||0)+1)
const edge=(t)=>t.from.code+'>'+t.target.code
const cause=t=>{
  const e=t.link,b=t.target
  if(t.status!=='red')return [t.status,t.from]
  if(t.atStation){
    if(sim.blocks.has(e.blockKey(t.from,0)))return ['front',t.from]
    if(!sim.routeClear(t,t.from,e,t.platform,false))return ['throat-out',t.from]
  }else{
    const k=Math.floor(t.pos/e.span)+1
    if(k<e.blocks&&sim.blocks.get(e.blockKey(t.from,k))&&sim.blocks.get(e.blockKey(t.from,k))!==t)return ['follow',b]
  }
  if(!t.hasEntry&&!sim.choice(t,b,e,false))return ['platform',b]
  return ['throat-in',b]
}
console.time('capacity')
for(let i=0;i*step<duration;i++){
  sim.update(step)
  for(const t of sim.trains){
    const old=history.get(t)
    if(!t.hidden&&t.stalled>0){
      if(t.stalled>max){max=t.stalled;example=Math.round(sim.elapsed)+' '+edge(t)+' '+t.number}
      const [k,s]=cause(t)
      track(byType,k)
      const st=s.code
      if(!bySt.has(st))bySt.set(st,new Map())
      track(bySt.get(st),k)
      track(byEdge,edge(t)+' '+k)
      history.set(t,t.stalled)
      total++
    }else if(old){
      for(const [j,limit] of [60,180,300,600,1200].entries())if(old>=limit)stats[j]++
      history.delete(t)
    }
  }
}
console.timeEnd('capacity')
console.log('hours waiting',Math.round(total*step/3600),'arrivals',sim.arrivals,'punctual',sim.punctuality,'max',Math.round(max),example,'waits >=1/3/5/10/20 min',...stats)
console.log(rank(byType))
console.log(rank(byEdge,+opt('top',18)))
for(const code of opt('detail','UT,UTO,BHV').split(','))console.log(code,rank(bySt.get(code)||new Map()))

