// Browser-only profiling on the same inline build a player can open from disk.
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
export async function profileRide(page,dir,seconds=22){
  const summary=await page.evaluate(async sec=>{
    const game=window.polder.game
    const {world,panels,hud}=game,{camera,sim}=world
    panels.close()
    sim.events=false;sim.weather.set(8.8,'sun',true);sim.weather.auto=false
    const t=sim.initial
    t.waitUntil=0;hud.speed=10
    camera.view('cab',t,true)
    const timing={},durations={},peaks={}
    const methods=[[world.districts,'build','district'],[world.roads,'update','track'],
                  [world.country,'update','fields'],[sim,'update','simulation'],[world.lens,'render','composite'],
                  [world,'update','total']]
    const originals=[]
    for(const [obj,fn,name]of methods){
      const orig=obj[fn]
      originals.push([obj,fn,orig])
      durations[name]=[];peaks[name]=0
      obj[fn]=function(...args){
        const t0=performance.now()
        const value=orig.apply(this,args)
        const ms=performance.now()-t0
        durations[name].push(ms)
        peaks[name]=Math.max(peaks[name],ms)
        return value
      }
    }
    const stats=[],hitches=[],stops=[]
    let n=0,start=performance.now(),prev=start,prevStation='',worst=0
    while(prev-start<sec*1000){
      const now=await new Promise(requestAnimationFrame)
      const ms=now-prev;prev=now
      if(t.from.code!==prevStation){stops.push(t.from.code);prevStation=t.from.code}
      if(n>2){
        stats.push(ms)
        if(ms>45)hitches.push({ms:Math.round(ms),st:t.from.code,pos:Math.round(t.pos),geometry:world.renderer.info.memory.geometries})
        worst=Math.max(worst,ms)
      }
      n++
    }
    for(const [o,f,fn]of originals)o[f]=fn
    const report=(samples)=>{
      samples.sort((a,b)=>a-b)
      const r=v=>Math.round(v*10)/10
      return {count:samples.length,mean:r(samples.reduce((a,b)=>a+b,0)/samples.length),median:r(samples[Math.floor(samples.length*.5)]),p95:r(samples[Math.floor(samples.length*.95)]),p99:r(samples[Math.floor(samples.length*.99)]),worst:r(samples.at(-1))}
    }
    for(const key of Object.keys(durations))timing[key]=report(durations[key])
    return {fps:+(n*1000/(prev-start)).toFixed(1),speed:hud.speed,stops,frame:report(stats),timing,hitches:hitches.slice(0,20),hitchCount:hitches.length,...{render:world.stats()}}
  },seconds)
  writeFileSync(join(dir,'profile.json'),JSON.stringify(summary,null,2))
  console.log('profile',JSON.stringify({fps:summary.fps,stops:summary.stops,frame:summary.frame,timing:summary.timing,hitches:summary.hitchCount}))
  return summary
}

