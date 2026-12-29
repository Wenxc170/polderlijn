import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export async function surveyRoads(page,dir){
  const report=await page.evaluate(()=>{
    const {game,road}=window.polder
    const {net,geography:geo}=game.world
    let strips=0,total=0,lakes=0,tied=0,through=0,segments=0,min=Infinity,wet=0,unsafe=0,shifts=0,flyovers=0
    const list=[],sites=[],errors=[],ends=[],duration=[],bridges=[]
    const gates=new Set()
    // Diagnose service roads that pass close to another link's pavement.
    const bins=new Map(),contacts=new Map(),corners=new Map()
    const contact=(e,p,turn)=>{
      const x=Math.floor(p.x/16),z=Math.floor(p.z/16),key=x*100000+z
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const rows=bins.get(key+i*100000+j)
        if(!rows)continue
        for(const q of rows){
          if(q.e===e||Math.abs(q.p.y-p.y)>4||turn&&turn===q.turn)continue
          if((e.code==='HFD–RTD'||q.e.code==='HFD–RTD')&&(e.code==='LDL–APN'||q.e.code==='LDL–APN'))continue
          const d=Math.hypot(q.p.x-p.x,q.p.z-p.z)
          if(d>8.65)continue
          const id=e.code+'/'+q.e.code
          const hit=contacts.get(id)||{id,n:0,d:10}
          if(d<hit.d){
            hit.d=+d.toFixed(2);hit.at=[Math.round(p.d),Math.round(q.p.d)]
            hit.slope=+Math.abs(p.dx*q.p.dz-p.dz*q.p.dx).toFixed(2)
          }
          hit.n++;contacts.set(id,hit)
        }
      }
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push({e,p,turn})
    }
    for(const e of net.links){
      const start=performance.now()
      const main=road(e.id)
      duration.push(performance.now()-start)
      for(const plan of main.other?[main,main.other]:[main]){
        const {a,b,runs,side,guide}=plan
        if(runs.length&&plan===main)strips++
        for(const gate of [a,b])if(gate){
          tied++
          const key=gate.st.code+' '+gate.z+' '+gate.port
          if(gates.has(key))errors.push('Doubled street entrance '+key)
          gates.add(key)
        }
        if(!runs.length)continue
        const dist=[]
        for(const {nodes,first,last,openA,openB,flow,turnA,turnB,crossAt} of runs){
          if(openA&&openB)through++
          const start=nodes[first],end=nodes[last]
          const length=end.s-start.s
          min=Math.min(min,length)
          total+=length
          dist.push([Math.round(start.d),Math.round(end.d),openA,openB])
          for(const [open,gate,p] of [[openA,a,start],[openB,b,end]]){
            if(!open){
              const turn=p===start?turnA:turnB
              if(turn){
                const a=corners.get(turn)||[]
                const k=p===start?-1:1
                a.push({x:p.x,z:p.z,y:p.y,dx:p.dx*k,dz:p.dz*k,side:k*side})
                corners.set(turn,a)
                if(!flow||Math.abs(Math.round((p.s-flow.start)/flow.step/4)-(p.s-flow.start)/flow.step/4)>.0001)errors.push('Car seam '+turn)
                continue
              }
              ends.push({x:p.x,z:p.z,e:e.code,d:Math.round(p.d),lift:+p.lift.toFixed(2)})
              if(p.lift>.17)errors.push([e.code,Math.round(p.d),'elevated end',p.lift])
              continue
            }
            if(!gate||Math.hypot(gate.point.x-p.x,gate.point.z-p.z,gate.st.ground-p.y)>.002)errors.push('Street seam '+e.code+' '+p.d)
            if(flow&&(p===start?flow.joinA:flow.joinB)){
              const ap=gate.st.urban||gate.st.canal?36.7:52.4
              const delta=(p.s-flow.start)/flow.step-(p===start?1:-1)*gate.u/ap
              if(Math.abs(delta/4-Math.round(delta/4))>.0001||flow.step<=0)errors.push('Car phase '+e.code)
            }
          }
          for(let i=first;i<last;i++){
            const p=nodes[i],q=nodes[i+1],d=(p.d+q.d)*.5
            contact(e,p,p.s-start.s<20?turnA:end.s-p.s<20?turnB:'')
            segments++
            if(p.lift>0&&(i===first||nodes[i-1].lift===0)){
              let j=i
              while(j<last&&nodes[j].lift>0&&!nodes[j].wet)j++
              if(nodes[j].wet){
                lakes++;sites.push([e.code,Math.round(d),guide])
                let end=j
                while(end<last&&nodes[end+1].lift>0)end++
                let right=end
                while(!nodes[right].wet&&right>j)right--
                bridges.push([e.code,side,i,j,right,end,...[i,j,right,end].map(t=>Math.round(nodes[t].d))])
              }else flyovers++
            }
            const risk=(what)=>{if(errors.length<65)errors.push([e.code,Math.round(d),what])}
            if(!Number.isFinite(q.s+p.y+q.y)||q.s<=p.s)risk('invalid coordinate')
            if(Math.abs((q.y-p.y)/(q.s-p.s))>.21){shifts++;risk('grade')}
            for(let t=0;t<=1;t+=.5){
              const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t
              const dx=p.dx+(q.dx-p.dx)*t,dz=p.dz+(q.dz-p.dz)*t
              if(!geo.dry(x,z)&&p.lift+q.lift<.3){wet++;risk('wet road')}
              for(const k of [-3.45*side,5.8*side])if(!geo.dry(x-dz*k,z+dx*k)&&p.lift+q.lift<.24){wet++;risk('wet edge')}
              if(!net.clear(x,z,11.03)){
                let issue=false
                net.proximity.visit(x,z,25,a=>{
                  if((x-a.x)**2+(z-a.z)**2>(a.link.quad?18:9)**2+20)return
                  if(crossAt!==undefined&&Math.abs(d-3791.558)<15&&a.link===game.world.roads.gate.rail){
                    if(Math.abs(d-3791.558)<5&&Math.abs(p.y+.135-a.link.point(a.s).y)>.06)risk('crossing panel height')
                    return
                  }
                  const dy=a.link.point(a.s).y-(p.y+(q.y-p.y)*t)
                  if(dy> -8.32&&dy<5.96&&!a.link.isUnderground(a.s))issue=true
                })
                if(issue){unsafe++;risk('rail overlap')}
              }
            }
          }
        }
        list.push({code:e.code,side,guide,runs:dist,second:plan!==main||undefined})
      }
    }
    for(const [key,pair] of corners){
      const [a,b]=pair
      if(pair.length!==2||Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z,a.dx+b.dx,a.dz+b.dz)>.001)errors.push('Bend mismatch '+key)
    }
    if(contacts.size)errors.push('Unresolved road end collisions: '+contacts.size)
    duration.sort((a,b)=>a-b)
    const viaducts=[...game.world.roads.highways.grid.cells.values()].flat().map(h=>{
      const {link:e,route,at,deck,dx,dz,x,z,hi,lo}=h
      let margin=Infinity
      for(let d=-22;d<=22;d++){
        const p=e.point(at+d)
        if(Math.abs((p.x-x)*dz-(p.z-z)*dx)<h.width+4)margin=Math.min(margin,deck-1.419-p.y-6.35)
      }
      if(margin<1.72)errors.push([e.code,at,'insufficient clearance'])
      return {link:e.code,route,at,hi,lo,margin:+margin.toFixed(2)}
    })
    const summary={links:net.links.length,strips,tied,through,runs:list.reduce((v,a)=>v+a.runs.length,0),segments,lakes,metres:Math.round(total),shortest:Math.floor(min),viaducts:viaducts.length,wet,unsafe,shifts,errors:errors.length,p95:duration[Math.floor(duration.length*.95)],max:duration.at(-1)}
    return {summary:{...summary,flyovers,turns:corners.size,contacts:contacts.size,bothSides:list.length-strips},errors,sites,list,ends,viaducts,bridges,corners:Object.fromEntries(corners),
      contacts:[...contacts.values()].sort((a,b)=>b.n-a.n)}
  })
  writeFileSync(join(dir,'roads.json'),JSON.stringify(report,null,1))
  console.log('Roads',JSON.stringify(report.summary),report.errors.slice(0,9))
  if(process.env.STRICT_ROADS)assert.deepEqual(report.errors,[])
  return report.summary
}
