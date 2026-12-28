import {writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Sample real emitted geometry against a 2.88 × 4.28 m vehicle envelope.
// An object near running rails is a candidate, to be checked in a cab view.
export async function inspectDistricts(page,dir){
  const count=await page.evaluate(()=>window.polder.stats().stations)
  const report=[]
  const start=performance.now()
  for(let k=0;k<count;k+=12){
    const batch=await page.evaluate(([start,end])=>{
      const game=window.polder.game,{sim,camera,districts,net}=game.world
      game.hud.speed=0
      const result=[]
      for(const st of net.stations.slice(start,end)){
        camera.toStation(st,true)
        camera.update(0,0)
        districts.update(camera,0,0,sim)
        const tile=districts.tiles.get(st),root=tile?.root
        if(!root){result.push({code:st.code,error:'not built'});continue}
        root.updateMatrixWorld(true)
        const grid=new Map(),key=(x,z)=>Math.floor(x*.25)+Math.floor(z*.25)*65536
        const round=x=>Math.round(x*100)/100
        const report=new Map()
        let points=0
        for(const e of st.edges){
          for(let s=0;s<Math.min(253,e.length*.73);s+=1.1){
            for(const lane of st.lanes){
              if(Math.abs(lane)>5&&s>124)continue
              const p=e.travel(s,st,lane,-2.46*e.departingSide(e.other(st)))
              const c=st.coords(p.x,p.z)
              const item={x:c.u,z:c.v,y:p.y,s,edge:e.code,lane}
              const a=key(c.u-1.6,c.v-1.6),b=key(c.u+1.6,c.v+1.6)
              for(let i=a;i<=b;i+=65536){
                const end=i+(b-a)%65536
                for(let j=i;j<=end;j++){
                  const cell=grid.get(j)
                  if(cell)cell.push(item)
                  else grid.set(j,[item])
                }
              }
            }
          }
        }
        function test(x,y,z,type){
          points++
          const tracks=grid.get(key(x,z))
          if(!tracks)return
          for(const t of tracks){
            const h=y-t.y
            if(h<.384||h>4.438)continue
            const d=Math.hypot(x-t.x,z-t.z)
            if(d>1.422)continue
            const id=type+' '+t.edge
            const old=report.get(id)
            if(old&&d>=old.delta)continue
            report.set(id,{type,edge:t.edge,d:round(t.s),lane:t.lane,delta:round(d),pos:[round(x),round(y),round(z)],height:round(h)})
          }
        }
        const relative=root.matrixWorld.clone().invert()
        const init=relative.clone(),temp=relative.clone(),local=relative.clone()
        root.traverse(o=>{
          const geo=o.geometry
          if(!geo||!geo.attributes.position||!o.visible)return
          const attr=geo.attributes.position,colors=geo.attributes.color
          const v=attr.array
          const name=o.name||o.parent!==root&&'group'||'static'
          local.multiplyMatrices(relative,o.matrixWorld)
          if(o.isInstancedMesh){
            if(!o.name||o.name==='small'||o.name.startsWith('smallpetal'))return
            for(let j=0;j<o.count;j++){
              o.getMatrixAt(j,temp)
              init.multiplyMatrices(local,temp)
              const m=init.elements
              if(!geo.boundingBox)geo.computeBoundingBox()
              const box=geo.boundingBox
              const low=m[13]+m[5]*box.min.y,high=m[13]+m[5]*box.max.y
              if(high<st.y-.5||low>st.y+5)continue
              const w=box.max.x-box.min.x,z=box.max.z-box.min.z
              // Instanced signs and trees have slim bases, check the measured trunk.
              const step=o.name.startsWith('tree')?1:Math.min(11,Math.max(1,Math.ceil(Math.max(w,z)/1.36)))
              for(let a=0;a<=step;a++)for(let b=0;b<=step;b++){
                const x=step===1?0:box.min.x+(w*a)/step
                const k=step===1?0:box.min.z+(z*b)/step
                const dx=m[0]*x+m[8]*k+m[12],dz=m[2]*x+m[10]*k+m[14]
                test(dx,Math.min(high,low+1.64),dz,name)
                if(high-low>4)test(dx,Math.min(high,low+3.678),dz,name)
              }
            }
            return
          }
          const m=local.elements
          for(let i=0;i<v.length;i+=3){
            const x=m[0]*v[i]+m[4]*v[i+1]+m[8]*v[i+2]+m[12]
            const z=m[2]*v[i]+m[6]*v[i+1]+m[10]*v[i+2]+m[14]
            if(!grid.has(key(x,z)))continue
            const y=m[1]*v[i]+m[5]*v[i+1]+m[9]*v[i+2]+m[13]
            test(x,y,z,name)
          }
        })
        for(const [key,group] of tile.props.moving){
          if(key.startsWith('person'))continue
          for(const m of group.items){
            const c=Math.cos(m.angle),s=Math.sin(m.angle)
            for(let i=m.start+1;i<m.end;i+=1.2){
              const x=i*c-m.across*s,z=i*s+m.across*c
              test(x,m.rise+.9,z,'flow '+key.replace(/[0-9]/g,''))
              test(x,m.rise+1.5,z,'flow '+key.replace(/[0-9]/g,''))
            }
          }
        }
        result.push({code:st.code,points,items:[...report.values()]})
      }
      return result
    },[k,k+12])
    report.push(...batch)
  }
  const hits=report.filter(s=>s.error||s.items.length)
  const data={stations:report.length,points:report.reduce((s,o)=>s+(o.points||0),0),ms:Math.round(performance.now()-start),hits}
  writeFileSync(join(dir,'clearance.json'),JSON.stringify(data,null,2))
  console.log('clearance',data.stations,data.points,'candidates',hits.length,'took',data.ms+'ms')
  return {stations:data.stations,points:data.points,candidates:hits.length,ms:data.ms}
}

