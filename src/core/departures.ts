import { almanac, brand, destination, publicNumber, type Entry } from './almanac.ts'
import { clock, mod } from './math.ts'
import { fixedRoad, deckRoads, entryFloor, reachable, publicTrack as trackName, trackFor, sharedYard, roadParts } from './platforms.ts'
import type { Station } from './network.ts'
import type { Simulation } from './sim.ts'

// A sign reports a public track, not the internal index of a miniature lane.
// An unassigned service may fill an empty monitor until a route is reserved.
// Reading a board never enlists a train or reserves a block.
export type Departure={
  floor:Station,bay:number,track:string,planned:string,changed:boolean,
  line:string,number:string,wait:number,scheduled:string,expected:string,late:number,
  headsign:string,to:Station,via:Station[],cars:number,deck:boolean,dir:number,terminal?:boolean
}
const product=(e:Entry)=>e.lineName&&e.number<0?e.lineName:brand(e)
const number=(e:Entry)=>e.number>0?publicNumber(e):product(e)
export function displayTrack(road:string){return trackName(road)||'–'}

export function departures(sim:Simulation,at:Station,n=32){
  const st=at.main,now=sim.weather.clock
  const result:Departure[]=[]
  for(const item of sim.board(st,Math.max(n,64))){
    // A board can show a return run before its stock finishes the
    // inbound journey. Use the forecast direction for both duty and exit.
    const {train:t,floor,index,dir,platform,time,wait,headsign,to,via,road}=item
    const e=t.duties[dir>0?0:1]
    const i=t.clock?.calls.findIndex(c=>c.index===index)??-1
    const planned=(i>=0&&e?.tracks[i])||''
    const deviation=t.clock&&i>=0?Math.max(0,sim.elapsed+wait-t.clock.calls[i].d):0
    const bay=sim.platforms.get(floor)?.get(floor.lanes[platform-1])===t?platform:0
    result.push({floor,bay,track:road,planned,changed:!!(road&&planned&&trackName(road)!==trackName(planned)),
      line:e?product(e):t.line.category,number:e?number(e):item.number,wait,scheduled:clock(now+wait-deviation),
      expected:time,late:Math.floor(deviation/60),headsign,to,via,cars:t.stock.cars,deck:!!t.stock.deck,
      dir:t.line.links[dir>0?index:index-1].port(st)})
  }
  if(sim.day){
    // Include trains starting here later, even if no stock is yet visible.
    // Normalise after-midnight times from both adjacent service days.
    let upcoming=0,wrapped=0
    for(const {entry:e,i,time} of almanac(sim.net).at(st)){
      if(e.weekend||e.calls[i].rule===1||i===e.calls.length-1)continue
      const active=sim.day.active.get(e)
      if(active&&!active.hidden)continue
      const dist=mod(time*60-now,86400)
      if(dist>43200)continue
      // The service table is chronological in each calendar day.
      if(time<1440&&(time*60>=now?++upcoming:++wrapped)>n)continue
      const planned=e.tracks[i]||fixedRoad(st,e.number)
      const node=e.alignment?.indices[i]??0
      const floor=entryFloor(st,e,i)
      const next=e.alignment?.nodes[node+1]||e.calls[i+1].st
      const track=reachable(floor,planned,e.kind,e.number,next)
      const edge=floor.edges.find(l=>l.other(st)===next)
      let wait=dist
      if(active?.clock&&active.clock.waiting)wait=Math.max(0,active.clock.calls[i].d-sim.elapsed)
      const scheduled=clock(time*60)
      result.push({floor,bay:0,track,planned,changed:!!planned&&track!==planned,line:product(e),number:number(e),
        wait,scheduled,expected:clock(now+wait),late:0,headsign:destination(e),to:e.calls.at(-1)!.st,
        via:e.calls.slice(i+1).map(c=>c.st),cars:0,deck:false,dir:edge?.port(st)||0})
    }
  }
  return result.sort((a,b)=>a.wait-b.wait||b.bay-a.bay).slice(0,n)
}
export function allocateBoards(st:Station,rows:Departure[],sim?:Simulation){
  const sockets=st.lanes.map(()=>[] as Departure[])
  const tracks=deckRoads(st),assigned=new Map<string,Departure[]>()
  // A physical berth with an assigned train always owns its monitor.
  // The other monitors take the next available distinct public tracks.
  // In a shared hall a pair of successive trains on one public track
  // can arrive in different model banks. Only one monitor owns it.
  const owner=new Map<string,Station>()
  if(sharedYard(st)){
    if(sim)for(const q of sim.tracks.at(st).values()){
      if(!q.track||q.train.hidden)continue
      owner.set(q.track,q.train.link.floor(st))
    }
    for(const q of rows){
      const k=roadParts(st,q.track)[0]
      if(k&&!owner.has(k))owner.set(k,q.floor)
    }
  }
  const local=rows.filter(r=>{
    if(r.floor!==st)return false
    if(!owner.size||r.bay)return true
    const held=owner.get(roadParts(st,r.track)[0])
    return !held||held===st
  })
  // An arrival-only service is deliberately absent from the departure
  // hall. Its physical platform still needs a local "do not board" notice.
  if(sim)for(const [lane,t] of sim.platforms.get(st)||[]){
    if(t.hidden||t.model==='CARGO'||!t.clock)continue
    const here=t.from===st.main&&t.calling
    const approaching=t.target===st.main&&t.hasEntry&&t.remaining<165
    if(!here&&!approaching)continue
    const i=t.index+(here?0:1)
    if(!t.calls(i)||i<t.line.nodes.length-1&&t.usage(st.main,t.dir,i)!==1)continue
    if(i===t.line.nodes.length-1&&t.duties[0]?.after.length)continue
    const bay=st.platform(lane),socket=sockets[bay-1],track=trackFor(sim,st.main,t,i)
    if(!socket)continue
    const scheduled=clock(sim.weather.clock+Math.max(0,t.clock.marks[i]!.a-sim.elapsed+t.delay))
    socket.push({floor:st,bay,track,planned:track,changed:false,line:t.line.category,number:t.number,
      wait:0,scheduled,expected:scheduled,late:0,headsign:st.name,to:st.main,via:[],cars:t.stock.cars,
      deck:!!t.stock.deck,dir:0,terminal:true})
    if(track)assigned.set(trackName(track),socket)
  }
  for(const d of local){
    const socket=sockets[d.bay-1],tag=trackName(d.track)
    if(!socket||socket.length||tag&&assigned.has(tag))continue
    socket.push(d)
    if(tag)assigned.set(tag,socket)
  }
  for(const d of local){
    const tag=trackName(d.track)
    if(!tag)continue
    let socket=assigned.get(tag)
    if(!socket){
      const ix=tracks.indexOf(tag),preferred=sockets[ix%sockets.length]
      socket=preferred&&!preferred.length?preferred:sockets.find(q=>!q.length)
      if(!socket)continue
      assigned.set(tag,socket)
    }
    if(!socket.length||socket[0]!==d&&socket[0].wait<=d.wait)socket.push(d)
  }
  // Where no platform was published, show the service without inventing
  // a number, leaving the following lines blank.
  for(const d of local)if(!d.track&&!d.bay)sockets.find(q=>!q.length)?.push(d)
  if(tracks.length===1){
    // Both miniature sides at a single-track halt share the same bulletin.
    const only=sockets.find(q=>q.length)
    if(only)for(const q of sockets)if(!q.length)q.push(...only)
  }
  return sockets
}

// Only translate Belgian public place names that have a timetable alias.
export function stationName(s:Station,lang:string){
  if(s.country==='BE'&&s.language!==lang&&lang!=='de'&&s.language!=='de'&&s.aliases[0])return s.aliases[0]
  return s.name
}
export function destinationName(d:Departure,lang:string){
  return d.headsign===d.to.name?stationName(d.to,lang):d.headsign
}
