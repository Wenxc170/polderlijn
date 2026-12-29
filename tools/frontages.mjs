// Check the rendered approaches as well as the centreline planner. Build
// the actual station models in small batches to keep peak memory bounded.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
export async function surveyFrontages(page,dir){
  const count=await page.evaluate(()=>{
    const {game,road}=window.polder
    const {net}=game.world
    game.hud.speed=0
    const map=new Map(),events=new Map(),gates=new Map()
    const key=(x,z)=>Math.floor(x/19)*65536+Math.floor(z/19)
    const add=(p,q,id,at,town='')=>{
      const u=q.x-p.x,v=q.z-p.z,l=u*u+v*v
      if(!l)return
      const k=key((p.x+q.x)*.5,(p.z+q.z)*.5)
      if(!map.has(k))map.set(k,[])
      map.get(k).push({x:p.x,z:p.z,y:p.y,u,v,l,id,at,town})
    }
    let entries=0,props=0,samples=0
    for(const e of net.links){
      const route=road(e.id)
      for(const plan of route.other?[route,route.other]:[route]){
        for(const a of [plan.a,plan.b])if(a&&!(a.st.canal&&a.port===1)){
          const id=a.st.code
          if(!gates.has(id))gates.set(id,[])
          gates.get(id).push({u:a.port*a.u,z:a.z,link:e.code})
        }
        for(const {nodes,first,last} of plan.runs)
          for(let i=first;i<last;i++)add(nodes[i],nodes[i+1],e.code,Math.round(nodes[i].d))
      }
    }
    const issue=(st,p,d,t,what,where)=>{
      const k=[st.code,t.id,what].join('/'),old=events.get(k)
      if(!old||d<old.d)events.set(k,{key:k,st:st.code,road:t.id,d:+d.toFixed(2),at:t.at,what,where})
    }
    const test=(st,what,x,y,z,margin,where)=>{
      const p=st.local(x,z)
      samples++
      const u=key(p.x,p.z)
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const cell=map.get(u+i*65536+j)
        if(!cell)continue
        for(const t of cell){
          if(t.town&&(t.town===st.code||what!=='street')||Math.abs(t.y-y)>3.6)continue
          const dx=p.x-t.x,dz=p.z-t.z,f=Math.min(1,Math.max(0,(dx*t.u+dz*t.v)/t.l))
          const d2=(dx-f*t.u)**2+(dz-f*t.v)**2
          if(d2<margin*margin)issue(st,p,Math.sqrt(d2),t,what,where)
        }
      }
    }
    window.frontageCheck=(st,tile)=>{
      const p=tile.props
      for(const a of gates.get(st.code)||[]){
        ++entries
        if(!p.avenues.some(row=>Math.abs(row.z-a.z)<.04&&(a.u<0?row.left&&Math.abs(row.lo-a.u)<.04:row.right&&Math.abs(row.hi-a.u)<.04)))
          events.set('gate/'+st.code+'/'+a.link,{what:'gate',st:st.code,...a})
      }
      const lines=new Map()
      const push=(lo,hi,z,y,left=false,right=false)=>lines.set([lo,hi,z.toFixed(2)].join('/'),{lo,hi,z,y,left,right})
      for(const a of p.avenues)push(a.lo,a.hi,a.z,a.y,a.left,a.right)
      for(const [key,group]of p.moving)if(key.startsWith('auto'))
        for(const m of group.items)if(!m.angle)push(m.start,m.end,m.across-Math.sign(m.speed)*1.56,m.rise)
      for(const {lo,hi,z,y,left,right} of lines.values()){
        for(let x=lo+(left?9:0);x<=hi-(right?9:0);x+=1.8)test(st,'street',x,y,z,7.26,[Math.round(x),+z.toFixed(2)])
        for(let x=lo;x<hi;x+=5)add({...st.local(x,z),y},st.local(Math.min(hi,x+5),z),st.code,Math.round(x),st.code)
      }
      const m=tile.root.matrixWorld.clone()
      tile.root.traverse(o=>{
        if(!o.isInstancedMesh||!o.visible||!o.name)return
        const block=/^(gable|office|zaan|house|row|maison|facade)/.test(o.name)
        const post=/^(lamp|tree)/.test(o.name)
        if(!block&&!post)return
        const geo=o.geometry
        if(!geo.boundingBox)geo.computeBoundingBox()
        const {min,max}=geo.boundingBox
        const n=block?5:0
        for(let j=0;j<o.count;j++){
          o.getMatrixAt(j,m)
          const e=m.elements,where=[Math.round(e[12]),Math.round(e[14]),o.name]
          props++
          for(let u=0;u<=n;u++)for(let v=0;v<=n;v++){
            if(u&&u<n&&v&&v<n)continue
            const a=block?min.x+(max.x-min.x)*u/n:0,c=block?min.z+(max.z-min.z)*v/n:0
            test(st,block?'building':'post',e[0]*a+e[8]*c+e[12],e[13],e[2]*a+e[10]*c+e[14],block?3.32:3.66,where)
          }
        }
      })
    }
    window.frontageReport=()=>({entries,props,samples,items:[...events.values()]})
    return net.stations.length
  })
  for(let i=0;i<count;i+=12)await page.evaluate(i=>{
    const {districts,net,sim,camera}=window.polder.game.world
    for(const st of net.stations.slice(i,i+12)){
      camera.toStation(st,true);camera.update(0,0)
      districts.update(camera,0,0,sim,2)
      window.frontageCheck(st,districts.tiles.get(st))
    }
  },i)
  const report=await page.evaluate(()=>{
    const result=window.frontageReport()
    delete window.frontageCheck;delete window.frontageReport
    return result
  })
  writeFileSync(join(dir,'frontages.json'),JSON.stringify(report,null,1))
  const {items,...results}=report
  results.candidates=items.reduce((a,x)=>{a[x.what]=(a[x.what]||0)+1;return a},{})
  console.log('Frontages',results)
  if(process.env.STRICT_ROADS)assert.deepEqual(results.candidates,{})
  return results
}
