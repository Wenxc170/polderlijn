import {clock} from '../core/math.ts'
import {layout,trackTitle,trackParts,deckRoads,boardRoads,splitHall,sharedYard} from '../core/platforms.ts'
import {working} from '../core/working.ts'
import {lane,loop,type Link,type Station} from '../core/network.ts'
import {incidents,type Train,type Simulation} from '../core/sim.ts'
import type {Entry} from '../core/almanac.ts'
import {livery} from '../core/identity.ts'

export type Movement={
  key:string,train?:Train,entry?:Entry,index?:number,node?:number,track:string,face:string,
  before?:Station,after?:Station,source:string,dest:string,route:string,
  time:number,arr:number,dep:number,number:string,state:string,phase:number,inferred?:boolean,fixed?:boolean
}
export interface Plan {
  sim:Simulation,st:Station,live:boolean,now:number,moves:Movement[],
  filter:string,chosen?:Movement,active:Set<string>
}
const navy='#0d2442',yellow='#ffcf3e',green='#58e1bc',cyan='#78bdf7',grey='#92aecd'
export function byTrack(m:Movement,k:string){return k==='unknown'?!m.track&&!m.face:k==='pair'?!m.track&&!!m.face:m.track===k||!m.track&&trackParts(m.face).includes(k)}
export function stamp(t:number){return isFinite(t)?clock(t*60)+(t>=1440?'⁺¹':''):'—'}
const box=(x:number,y:number,w:number,h:number,c:string,r=4)=>`<rect x="${x}" y="${y}" rx="${r}" width="${w}" height="${h}" fill="${c}"/>`
const line=(d:string,c:string,n=2)=>`<path d="M${d}" stroke="${c}" stroke-width="${n}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
const lbl=(x:number,y:number,s:string,c='#f9faf7',size=13,anchor='middle')=>`<text x="${x}" y="${y+size*.34}" text-anchor="${anchor}" fill="${c}" font-size="${size}" font-weight="600">${s}</text>`
const tap=(a:string,txt:string,s:string)=>`<g data-action="rail-${a}" class="track-tap"><title>${txt}</title>${s}</g>`
const pin=(x:number,y:number,c:string,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${navy}" stroke-width="2"/>`
const color=(m:Movement)=>m.phase===2?yellow:m.phase===1?green:cyan
const hint=(m:Movement)=>m.number+'　'+m.source+' → '+m.dest+'　'+stamp(m.arr)+' / '+stamp(m.dep)
const crop=(s:string,n:number)=>s.length<=n?s:s.slice(0,n-1)+'…'
const draw=(h:number,title:string,s:string)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 900 ${h}" class="rail-chart">${s}</svg>`

// Take the very same route as the ride, even if the next passenger call
// is many junctions away. Match the occurrence, not merely the station.
function approach({sim,st,chosen:m}:Plan){
  if(!m)return []
  if(m.train&&m.node!=null){
    const t=m.train,i=m.node
    return t.dir===1?[t.line.links[i-1],t.line.links[i]]:[t.line.links[i],t.line.links[i-1]]
  }
  if(!m.entry||m.index===undefined)return []
  const line=working(sim.net,sim.trains,m.entry).line
  let index=-1
  for(let i=0;i<line.nodes.length;i++){
    if(line.calls[i])index++
    if(index===m.index)return [line.links[i-1],line.links[i]]
  }
  return []
}

type Bank={name:string,role:string,tracks:string[],links:Link[],local:boolean}
export function banks(st:Station):Bank[]{
  if(!splitHall(st))return [{name:'',role:'',tracks:layout(st).roads,links:st.approaches,local:false}]
  const edges=st.approaches.flatMap(e=>e.variants?[...e.variants.values()]:[e])
  const bank=(floor:Station,name:string,role:string,local=false)=>{
    const berlin=st.code==='DBHBF'
    const tracks=deckRoads(floor,berlin?local:undefined)
    const links=edges.filter(e=>{
      if(sharedYard(st))return e.floor(st).tunnel===floor.tunnel
      if(e.floor(st)!==floor)return false
      if(!local)return true
      return (floor.below?['DBWED']:['DBBEV','DBFRI']).includes(e.other(st).code)
    })
    return {name,role,tracks,links,local}
  }
  if(st.code==='BFN')return [
    bank(st,'+1   高架层','南侧进出 · 尽端'),
    bank(st.wing!,'−1   地下一层','南侧进出 · 尽端'),
    bank(st.lower!,'−2   地下二层','南北贯通 · 高速与城际')]
  if(st.code==='ASS')return [
    bank(st,'±0   站厅下方','哈勒姆 · 赞丹方向'),
    bank(st.wing!,'+1   Hemboog','赞丹 ↔ 史基浦'),
    bank(st.lower!,'+1   Westtak','中央站 ↔ 史基浦')]
  if(st.code==='ASDM')return [
    bank(st.wing!,'+1   东侧','Weesp 方向'),
    bank(st,'+1   西侧','Amsterdam Amstel 方向')]
  if(st.code==='DVD')return [
    bank(st,'+1   高架层','Amsterdam Amstel ↔ Bijlmer ArenA'),
    bank(st.lower!,'±0   地面层','Amsterdam RAI ↔ Diemen Zuid')]
  if(st.code==='DAK')return [
    bank(st.wing!,'东侧站场','Neumünster · Lübeck 方向'),
    bank(st,'西侧站场','Hassee 方向 · 分段停车')]
  if(st.code==='DHHB')return [
    bank(st,'长途及区域','北海 · 波罗的海 · 南向干线'),
    bank(st.lower!,'S-Bahn','市郊铁路专用')]
  if(st.code==='DEDDP')return [
    bank(st,'+1   高架站台','S2 · S4    多特蒙德西侧换乘'),
    bank(st.lower!,'−1   地下站台','S1    主站 ↔ Dorstfeld Süd')]
  if(st.code==='DLL')return [
    bank(st,'地面尽端站场','东西站厅 · 长途与区域'),
    bank(st.lower!,'−1   City-Tunnel','市郊铁路贯通')]
  if(st.code==='DMMDN')return [
    bank(st.lower!,'Stammstrecke','主干线 · 经 Hackerbrücke'),
    bank(st,'南线','S7 · BRB · 经 Heimeranplatz')]
  if(st.code==='DMP')return [
    bank(st,'长途及区域','东西向干线 · S20 支线'),
    bank(st.lower!,'Stammstrecke','市郊干线')]
  if(st.code==='ASD')return [bank(st,'+1   高架站场','市区侧 · IJ 水岸侧')]
  if(st.code==='UT')return [bank(st,'+1   高架站场','三组进路 · 城际与通勤分流')]
  if(st.code==='RTD')return [bank(st,'+1   高架站场','北线 · 高速线 · 西线')]
  if(st.code==='DTS'||st.code==='DFF'||st.code==='DMH')return [
    bank(st,'±0   地面站场',st.code==='DMH'?'Starnberg · 主厅 · Holzkirchen':'三组尽端股道 · 共用横厅'),
    bank(st.lower!,'−1   S-Bahn','市郊隧道 · 贯通')]
  const title=(g:Station)=>g.tunnel?'−1   地下站场':g.deck||g.onArches?'+1   高架站场':'±0   地面站场'
  if(sharedYard(st))return [bank(st,title(st),'同层分组 · 共用站厅')]
  if(st.code!=='DBHBF')return st.groups.filter(g=>!g.passOnly).map(g=>bank(g,title(g),st.name))
  return [bank(st,'+2   Stadtbahn','东西向 · 长途与区域'),
    bank(st,'+2   S-Bahn','东西向 · 市郊专线',true),
    bank(st.lower!,'−2   Tief','南北向 · 长途与区域'),
    bank(st.lower!,'−2   S15','Wedding 方向 · 尽端专线',true)]
}
function approachName(st:Station,e:Link,links:Link[]){
  const f=e.floor(st)
  if(!sharedYard(st)||f.below&&!f.annex){
    if(!links.some(q=>q!==e&&q.other(st)===e.other(st)))return ''
    return ' · '+(e.floor(e.other(st)).annex?'侧线':'正线')
  }
  if(st.code==='ASD')return f===st?' · IJ':' · 市区'
  if(st.code==='RTD')return f===st?' · 北线':f===st.lower?' · 高速':' · 西线'
  if(st.code==='UT')return f===st?' · 城际':f===st.lower?' · 联络':' · 通勤'
  return f===st?' · 主厅':f===st.wing?' · 侧翼':' · 外翼'
}
function rails(p:Plan){
  const picked=approach(p)
  let h=0,svg=''
  for(const bank of banks(p.st)){
    const {height,content}=drawBank(p,bank,picked)
    const head=bank.name?23:0
    if(head){
      const selected=!!p.chosen?.track&&bank.tracks.includes(p.chosen.track)
      const orders=p.live&&!bank.local?bank.links.filter(e=>p.sim.switchFor(p.st,e)?.link===e):[]
      const status=orders.length>1?orders.length+' 处锁定　':orders.length?'已锁向 '+orders[0].other(p.st).code+'　':''
      const tint=selected?yellow:bank.local?green:cyan
      const first=Number(bank.tracks[0])
      const continuous=bank.tracks.every((t,i)=>+t===i+first)
      const count=bank.tracks.length+' 条客运股道'
      const label=continuous?bank.tracks[0]+(bank.tracks.length>1?'–'+bank.tracks.at(-1):'')+' 道':
        bank.tracks.length<=6?bank.tracks.join(' · ')+' 道':count
      const compact=(orders.length?orders.length+' 处锁定　':'')+
        (continuous||bank.tracks.length<=2?label:bank.tracks.length+' 条股道')
      svg+=box(3,h,894,head-1,'#1e3858',5)+'<g data-bank-title="'+bank.tracks[0]+'" data-short="'+compact+'" data-wide="'+status+label+'">'+box(4,h+2,4,head-5,tint,2)+
        lbl(18,h+11,bank.name,tint,13,'start')+lbl(172,h+11,bank.role,'#d3e5f7',12,'start')+
        lbl(880,h+11,status+label,tint,12,'end')+'</g>'
    }
    h+=head
    svg+='<g data-bank="'+bank.tracks[0]+'" transform="translate(0 '+h+')">'+content+'</g>'
    h+=height
  }
  return draw(h,'站场拓扑示意图',svg)
}
function drawBank(p:Plan,bank:Bank,route:(Link|undefined)[]){
  const {st,sim,live,chosen}=p,{groups}=layout(st)
  const tracks=bank.tracks,layered=!!bank.name
  const local=/^S\d*$/.test(chosen?.train?.line.category||chosen?.entry?.kind||'')
  // Fan each independent approach into its own part of the ladder.
  // Retain the shared crossover so a booked face can be reached across
  // the hall, and highlight the actual path to it when a train is selected.
  const centres=new Map<Station,number>()
  if(layered&&sharedYard(st))for(const group of st.groups){
    if(group.below&&!group.annex)continue
    const indices=boardRoads(group).map(k=>tracks.indexOf(k)).filter(i=>i>=0)
    if(indices.length)centres.set(group,indices.reduce((a,b)=>a+b,0)/indices.length)
  }
  const sides=[-1,1].map(n=>bank.links.filter(e=>e.port(st)===n)
    .sort((a,b)=>(centres.get(a.floor(st))??0)-(centres.get(b.floor(st))??0)))
  const spacing=layered?27:tracks.length<=7?51:tracks.length<=12?37:tracks.length<=17?29:26
  const height=layered?Math.max(...sides.map(l=>l.length*59+8),tracks.length*spacing+8):
    Math.max(318,...sides.map(l=>l.length*64+64),tracks.length*spacing+64)
  const center=height/2
  const y=(i:number)=>center+spacing*(i-(tracks.length-1)/2)
  const picked=route.map(e=>st.code==='DBHBF'&&bank.local!==local?undefined:layered?e:e?.main)
  const selected=chosen?.track
  const selectedY=selected&&tracks.includes(selected)?y(tracks.indexOf(selected)):-1
  let rail='',highlight='',signals='',labels=''
  for(const group of groups){
    const row=Math.min(...group.map(k=>tracks.indexOf(k)))
    if(group.length===2&&row>=0&&Math.abs(tracks.indexOf(group[1])-tracks.indexOf(group[0]))===1){
      const yy=y(row)+spacing/2
      rail+=box(297,yy-3.6,306,7.2,'#425c78',3)
      rail+=line('305 '+yy+'h290','#7490a8',1)
    }
  }
  for(const [j,list] of sides.entries()){
    const sign=j?1:-1,edge=(n:number)=>450+n*sign
    const stem=edge(255),inner=edge(157)
    if(list.length){
      const buffer=st.code==='ES'
      const from=buffer&&j?tracks.length-1:0,to=buffer&&!j?tracks.length-2:tracks.length-1
      rail+=line(stem+' '+Math.min(center,y(from))+'V'+Math.max(center,y(to)),'#587999',2)
      // Paired points spread progressively into the two station throats.
      for(let i=0;i<tracks.length;i++){
        if(i<from||i>to){
          rail+=line(inner+' '+y(i)+'v-6v12',buffer&&i>=tracks.length-2?'#ffab7d':'#c6d6e8',4)
          continue
        }
        const yy=y(i),bend=(center-yy)*.24,dy=Math.max(-32,Math.min(32,bend))
        const a=edge(180+Math.abs(dy)*.6),b=a+sign*Math.abs(dy)
        const d=`${inner} ${yy}H${a}L${b} ${yy+dy}H${stem}`
        rail+=line(d,'#7392ac')+pin(a,yy,'#a3b7cb',3.3)
        if(yy===selectedY&&picked.some(e=>e&&list.includes(e)))highlight+=line(d,yellow,3)
      }
      list.forEach((e,i)=>{
        const yy=center+(i-(list.length-1)/2)*Math.min(73,(height-(layered?8:64))/list.length)-(layered?5:0)
        const lamp=live?['#ff896f',yellow,green][sim.signal(e,st,0,bank.local&&e.mixedPower?loop:lane,bank.local)]:grey
        const tip=edge(314),outer=edge(378),a=live&&!bank.local&&sim.switchFor(st,e)?.link===e
        const road=picked.includes(e),tint=e.closed?'#d8665a':road?yellow:a?green:'#799bb8'
        const anchor=centres.get(e.floor(st)),node=anchor===undefined?center:y(anchor)
        const path=stem+' '+node+'L'+edge(290)+' '+yy+'H'+tip
        rail+=line(path,tint,road||a?3:2)
        if(road&&selectedY>=0){
          const v=selectedY+Math.max(-32,Math.min(32,(center-selectedY)*.24))
          highlight+=line(stem+' '+v+'V'+node,tint,3)
        }
        const name=e.other(st).name,code=e.other(st).code
        const restriction=live&&sim.faultFor.get(e)
        let strips='',status=restriction?incidents[restriction.type][0]:''
        if(live&&!e.closed){
          const step=124/e.blocks
          const owners=new Set<string>()
          for(const [dir,from] of [st,e.other(st)].entries()){
            for(let b=0;b<e.blocks;b++){
              const offset=dir?e.blocks-1-b:b
              const x=outer-62+step*(sign>0?offset:e.blocks-1-offset)
              const visible=st.code==='DBHBF'&&e.mixedPower?[bank.local?loop:lane]:e.quad?[lane,loop]:[lane]
              for(const [idx,track] of visible.entries()){
                const tr=sim.blocks.get(e.blockKey(from,b,track))
                const used=tr&&tr.from===from&&(st.code!=='DBHBF'||bank.local===/^S\d*$/.test(tr.line.category))
                if(used)owners.add(tr.number)
                const c=used?(tr===chosen?.train?yellow:dir?green:cyan):restriction?'#9d524a':'#3c5876'
                strips+=box(x,yy+20+dir*6+idx*2.5,Math.max(.4,step-1.5),e.quad?2:4,c,1)
              }
            }
          }
          status+=' · '+e.blocks+' 个闭塞分区'+(owners.size?' · '+[...owners].join(' / '):'')
        }
        const canLock=live&&!bank.local
        const tiptext=(canLock?a?'点选解锁 · ':'点选锁定出站方向 · ':'转到 ')+name+'　'+status
        const suffix=approachName(st,e,list)
        const text=box(outer-63,yy-18,126,36,a?green:restriction?'#773f42':road?'#455372':'#233e60',7)+
          lbl(outer,yy-7,code+suffix+(a?' · 锁定':''),a?navy:road?yellow:'#eef5fa',12.5)+
          lbl(outer,yy+7,restriction?incidents[restriction.type][0]:crop(name,18),a?navy:'#e0ecf8',11)+
          pin(edge(300),yy-8,e.closed?'#e6766c':lamp,5.5)+strips
        signals+=e.closed?text:tap((canLock?'switch-'+e.id:'st-'+code),tiptext,text)
      })
    }else{
      for(let i=0;i<tracks.length;i++){
        rail+=line(inner+' '+y(i)+'v-6v12','#c6d6e8',4)
      }
      signals+=lbl(edge(290),center,'尽端',grey,14)
    }
  }
  tracks.forEach((k,i)=>{
    const yy=y(i),filtered=p.filter===k,marked=selected===k
    const potential=chosen&&!selected&&byTrack(chosen,k)
    const rows=p.moves.filter(m=>byTrack(m,k))
    const active=rows.filter(m=>m.phase===2),up=rows.find(m=>m.phase===1)
    const occupancy=active[0]||up
    const t=marked||potential?chosen:occupancy||rows.find(m=>m.time>=p.now)
    const dormant=!p.active.has(k)&&!live&&!rows.length
    const tint=marked?yellow:t?color(t):dormant?'#607991':'#98b3ca'
    const cc=filtered||marked?yellow:potential?green:occupancy?tint:'#d5e6f2'
    const stroke=marked||occupancy?tint:'#89a5bc'
    rail+=line('293 '+yy+'H607',stroke,occupancy||marked?3:2)
    const s=trackTitle(st,k)
    const label=box(295,yy-11,38,22,cc,5)+lbl(314,yy,s,navy,s.length>3?11:14)
    labels+=tap('track-'+k,'筛选 '+s+' 道',label)
    labels+=pin(594,yy-7,marked?yellow:occupancy?green:'#59718c',4.5)
    if(t){
      const focus=marked||!!occupancy
      const fg=focus?navy:'#c6dcec',bg=focus?tint:'#274361'
      const alt=active.length>1&&!live?active.find(a=>a!==t):undefined
      const when=alt?alt.number:stamp(t.time)
      const sector=t.face&&t.face!==k&&byTrack(t,k)?' · '+(t.face.split(' ')[1]||t.face):''
      const status=t.fixed?'据站图':t.inferred?'推演':!t.track&&t.face?'候选':focus?t.state:live?'接近':'下一班'
      const brand=livery((t.train||t.entry)!)
      const card=box(342,yy-11.5,239,23,bg,5)+
        box(345,yy-9.5,112,19,brand.bg,4)+lbl(359,yy,brand.mark,brand.fg,brand.mark.length>2?8:11)+
        lbl(374,yy,crop(t.number+sector,13),brand.fg,11.8,'start')+
        lbl(491,yy,when,fg,12)+lbl(571,yy,status,fg,12,'end')
      labels+=tap('pick-'+t.key,hint(t),card)
    }else labels+=tap('track-'+k,s+' 道',box(386,yy-10,140,20,navy)+lbl(456,yy,dormant?'未列图定停靠':'空闲',dormant?'#8097ad':'#abc3d9',12))
  })
  return {height,content:rail+highlight+signals+labels}
}

// Scroll the data under the row and column headings when the viewer
// magnifies the chart or reads it in portrait. Coordinates are SVG units.
function axes(h:number,w:number,top:number,side:string,labels:string,corner=''){
  const cover=(width:number,height:number)=>box(-20,-10,width+20,height+10,'#102947',0)
  return '<g data-pin="x">'+cover(w,h+10)+side+'</g>'+
    '<g data-pin="y">'+cover(920,top)+labels+'</g>'+
    '<g data-pin="xy">'+cover(w,top)+corner+'</g>'
}
function graph(p:Plan){
  const {st,now,chosen,moves}=p,{roads:tracks}=layout(st)
  const gap=tracks.length<7?54:tracks.length<13?37:28,H=Math.max(280,tracks.length*gap+64)
  const top=(H-tracks.length*gap)/2+9,left=74,right=878,width=right-left
  const x=(minute:number)=>left+width*(minute-now+15)/45
  let base='',trains='',head='',side=''
  for(let i=-15;i<=30;i+=5){
    const at=x(now+i)
    base+=line(at+' 40V'+(H-18),'#33506b',1)
    head+=lbl(i===-15?at+6:at,21,stamp(now+i),i?grey:yellow,12)
  }
  tracks.forEach((k,i)=>{
    const y=top+(i+.5)*gap
    base+=line(left+' '+y+'H'+right,'#476480',1.5)
    const hot=p.filter===k||chosen&&byTrack(chosen,k)
    side+=tap('track-'+k,'筛选 '+k+' 道',box(8,y-12,43,24,hot?yellow:'#c9ddf0')+lbl(29,y,trackTitle(st,k),navy))
    let last=left
    for(const m of moves){
      if(!byTrack(m,k))continue
      const a=isFinite(m.arr)?m.arr:m.time,d=isFinite(m.dep)?m.dep:m.time
      if(a>now+30||d<now-15)continue
      const from=Math.max(left,x(a)-4),end=Math.min(right,x(d)+4)
      const tint=chosen===m?yellow:m.phase===2?green:cyan
      const text=String(m.number.split(' ').at(-1)),size=text.length*7+8
      const label=Math.min(right-size,Math.max(left,(from+end-size)/2))
      const show=label>=last||m===chosen
      trains+=tap('pick-'+m.key,hint(m),box(from,y,Math.max(4,end-from),8,tint,3)+box(from-3,y-16,Math.max(9,end-from)+6,24,'transparent')+
        (show?lbl(label+size/2,y-8,text,tint,11.8):''))
      if(show)last=label+size
    }
  })
  return draw(H,'股道占用时距图',base+line(x(now)+' 33V'+(H-18),yellow,1.5)+trains+
    axes(H,56,33,side,head,lbl(29,21,'股道',grey,12)))
}
export function diagram(p:Plan,timeline:boolean){return timeline?graph(p):rails(p)}
// Keep candidate track pairs in a separate row. Counting Schiphol's "1-2"
// twice would inflate the daily total and obscure the unassigned calls.
export function dayGrid(p:Plan){
  const rows=layout(p.st).roads.slice()
  const start=0,n=Math.max(24,Math.floor(Math.max(0,...p.moves.map(m=>m.time))/60)+1)
  const data=new Map<string,Movement[][]>()
  const row=(k:string)=>{
    let series=data.get(k)
    if(!series){series=Array.from({length:n},()=>[]);data.set(k,series)}
    return series
  }
  let max=1
  for(const m of p.moves){
    const k=m.track||(m.face?'pair':'unknown')
    const cell=row(k)[Math.floor(m.time/60)]
    max=Math.max(max,cell.push(m))
  }
  for(const k of ['pair','unknown'])if(data.has(k))rows.push(k)
  const dh=Math.min(49,Math.max(25,Math.floor(498/rows.length)))
  const left=115,w=770/n,top=56,total=top+rows.length*dh+52
  const now=Math.floor(p.now/60),active=p.filter||(p.chosen?.track??'')
  const range=(i:number)=>i<24?String(i).padStart(2,'0'):String(i-24).padStart(2,'0')+'⁺'
  const bands=['#1a3554','#295778','#327a93','#299f9f','#52c8b2','#9ce3bc']
  let content='',head='',side=''
  const corner=lbl(34,29,'股道',grey,12)+lbl(86,29,'停靠',grey,12)
  for(let i=start;i<n;i++){
    const x=left+(i+.5)*w
    head+=tap('hour-'+i,'转到 '+stamp(i*60),box(x-w*.46,16,w*.92,24,now===i?yellow:navy,4)+
      lbl(x,28,range(i),i===now?navy:i>=24?green:grey,n>30?11.5:13))
  }
  let peak=0,busiest=0
  const counts=Array<number>(n).fill(0)
  rows.forEach((k,j)=>{
    const cells=row(k),sum=cells.reduce((v,m)=>v+m.length,0)
    const y=top+(j+.5)*dh,hot=active===k
    const track=k==='pair'?'候选':k==='unknown'?'待定':trackTitle(p.st,k)
    const label=box(7,y-11,54,22,hot?yellow:sum?'#d8e8f9':'#55718f')+lbl(34,y,track,navy)+
      lbl(87,y,String(sum),hot?yellow:sum?'#d6e7ff':'#7691ad',14)
    side+=tap('track-'+k,'筛选 '+track+' · '+sum+' 次停靠',label)
    for(let i=0;i<n;i++){
      const cell=cells[i],count=cell.length
      counts[i]+=count
      const x=left+i*w,c=count?Math.max(1,Math.ceil(count/max*5)):0
      const selected=cell.includes(p.chosen!)
      const body=box(x+1.4,y-dh*.41,w-2.8,dh*.82,selected?yellow:bands[c],3)+
        (count?lbl(x+w/2,y,String(count),selected||c>2?navy:'#d9edff',13):'')
      const title=track+' · '+stamp(i*60)+'–'+stamp((i+1)*60)+' · '+count+' 次停靠'
      content+=count?tap('slice-'+k+'_'+i,title+'　'+cell.map(m=>m.number).join(' / '),body):body
    }
  })
  for(let i=0;i<n;i++)if(counts[i]>peak){peak=counts[i];busiest=i}
  const bottom=total-24
  const footer=lbl(34,bottom,'合计',grey,12)+lbl(87,bottom,String(p.moves.length),yellow,14)
  content+=line('110 '+(bottom-19)+'H885','#527193',1)
  side+=line('7 '+(bottom-19)+'H110','#527193',1)+footer
  for(let i=0;i<n;i++)content+=lbl(left+(i+.5)*w,bottom,String(counts[i]),peak&&i===busiest?yellow:grey,12)
  return draw(total,'全天停靠次数，按股道与小时统计',content+axes(total,110,50,side,head,corner))
}
export const filterName=(s:Station,k:string)=>k==='unknown'?'股道待定':k==='pair'?'并列候选':trackTitle(s,k)+' 道'

