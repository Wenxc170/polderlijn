// Development only. Profile actual render submissions rather than the total
// size of the scene graph or all members of a shared instancing pool.
export function budget(page){
  return page.evaluate(()=>{
    const {renderer:r,scene,roads,country,trains,districts,atlas,landscape}=window.polder.game.world
    const owners=new Map(),groups={},top={},parts={}
    function add(root,owner){
      if(root)root.traverse(o=>owners.set(o,owner))
    }
    for(const [st,tile] of districts.tiles){
      add(tile.root,'town '+st.code)
      for(const [key,v] of Object.entries(tile.props)){
        if(!(v instanceof Map))continue
        for(const [k,x] of v)if(x.mesh)parts[x.mesh.id]=k
      }
    }
    add(roads.group,'track')
    add(atlas.root,'atlas')
    add(trains.group,'trains')
    for(const c of country.cache.values())add(c.root,'country')
    for(const h of country.housing)add(h,'houses')
    const draw=r.renderBufferDirect
    const rows=[]
    r.renderBufferDirect=function(camera,s,geo,mat,object,g){
      const pass=mat.isMeshDepthMaterial?'shadow':camera===landscape.mirror||this.getRenderTarget()===landscape.refl?'mirror':'color'
      const owner=owners.get(object)||'other'
      const key=owner
      const start=this.info.render.triangles,calls=this.info.render.calls
      draw.call(this,camera,s,geo,mat,object,g)
      const n=this.info.render.triangles-start
      if(n<1)return
      const set=groups[key]??={draws:0,triangles:0,color:0,mirror:0,shadow:0}
      set.draws+=this.info.render.calls-calls;set.triangles+=n
      set[pass]+=n
      const i=object.id
      const stat=top[i]??={owner,triangles:0,number:object.count??1,name:parts[i]||object.name||mat.type,geo:geo.id}
      stat.triangles+=n
    }
    return new Promise(resolve=>requestAnimationFrame(()=>{
      r.renderBufferDirect=draw
      const sort=(a,b)=>b.triangles-a.triangles
      resolve({groups:Object.entries(groups).map(([owner,x])=>({owner,...x})).sort(sort),top:Object.values(top).sort(sort).slice(0,12)})
    }))
  })
}

