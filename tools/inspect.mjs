import {Network} from '../src/core/network.ts'
const net=new Network()
console.log(net.stations.length,net.links.length,net.services.length,'total km',Math.round(net.links.reduce((a,b)=>a+b.length,0)/192))
console.log('unused',net.links.filter(e=>!net.services.some(s=>s.links.includes(e))).map(e=>e.code))
console.log('no stops',net.stations.filter(st=>!st.services.some(s=>s.calls[s.nodes.indexOf(st)])).map(st=>st.code))
for(const s of net.services){
  const u=s.nodes.filter((st,i)=>i>0&&i<s.nodes.length-1&&s.links[i-1].port(st)===s.links[i].port(st))
  if(u.length)console.log('reverse',s.series,u.map(st=>st.code),s.nodes.map(n=>n.code).join(' '))
  if(process.argv.includes('--all'))console.log(s.series,Math.round(s.headway/60),s.nodes.map(n=>n.code).join(' '))
}
for(const e of net.links) {
  for(const s of [e.a,e.b]){
    const v=e.vec(s)
    if((v.x*s.axis.x+v.z*s.axis.z)*e.port(s)<-.15)console.log('bend',e.code,s.code,Math.round(180*Math.acos((v.x*s.axis.x+v.z*s.axis.z)*e.port(s))/Math.PI))
  }
}
for(const k of ['ASD','UT','RTD','DVD','ZL','LEDN','EHV']){
  const st=net.byCode[k]
  console.log(k,st.edges.map(e=>e.other(st).code+' '+e.port(st)))
}
