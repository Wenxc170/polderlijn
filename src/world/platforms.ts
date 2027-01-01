import * as T from 'three'
import type { Station } from '../core/network.ts'
import type { Simulation } from '../core/sim.ts'
import { allocateBoards, departures, displayTrack, type Departure } from '../core/departures.ts'
import { Batch,labelTexture } from './kit.ts'
import type { Props } from './props.ts'
import { clockFace,languageAt,paintHall,paintPlatform } from './signs.ts'
import {boardLocation,compactDisplay,publicPassage} from '../core/fixtures.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import {layout,boardRoads,roadParts,splitHall,sharedYard} from '../core/platforms.ts'

// Both directions, both ends of the platform. The clock faces occupy their
// own small texture so the second hand never invalidates a whole timetable.
export class BoardFaces {
  v:number[]=[]
  uv:number[]=[]
  idx:number[]=[]
  plane(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number,off:number,across=false){
    for(const side of [-1,1]){
      const a=this.v.length/3
      for(const [l,m] of [[0,0],[1,0],[1,1],[0,1]]){
        const t=(l-.5)*side*w
        this.v.push(x+(across?t:off*side),y+(m-.5)*h,z+(across?off*side:-t))
        this.uv.push(u+l*du,1-v-(1-m)*dv)
      }
      this.idx.push(a,a+1,a+2,a,a+2,a+3)
    }
  }
  finish(p:Props,map:T.Texture){
    if(!this.idx.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.idx)
    p.root.add(new T.Mesh(g,new T.MeshBasicMaterial({map,alphaTest:.21})))
  }
}

export class PlatformBoards{
  hall:T.CanvasTexture
  map:T.CanvasTexture
  clock?:T.CanvasTexture
  n:number
  st:Station
  private signX=0
  private tick=-1
  private stamp=''
  private rows:Departure[]=[]
  private groups:Departure[][]=[]
  private key=''
  constructor(st:Station,zones:number[],b:Batch,p:Props){
    this.st=st
    const plan=ordinaryStation(st)
    if(st.crossingDeck||plan?.commonBoard)zones=Array.from(new Set(zones))
    const n=this.n=zones.length
    const lu=st.country==='LU',de=st.country==='DE',be=st.country==='BE'
    this.hall=labelTexture(lu?736:1024,lu?1536:384,()=>{})
    const {x:arm,y,w,h,height}=boardLocation(st)
    const paired=plan?.paired&&!plan.commonBoard
    const ui=new BoardFaces(),dials=new BoardFaces()
    const numbered=de||lu||be
    const core=de||lu?1504:numbered?1264:1024
    // Reuse the very same atlas and live track assignment on both sides
    // of each access sign. No extra draw calls per lift or side of a sign.
    if(publicPassage(st))this.signX=core
    this.map=labelTexture(core+(this.signX?448:0),n*height,()=>{})
    const cols=this.map.image.width
    if(numbered)this.clock=labelTexture(180,180,()=>{})
    zones.forEach((z,i)=>{
      if(this.signX&&zones.indexOf(z)===i){
        const ceiling=st.y-1.145,cy=Math.min(ceiling-1.51,st.ground+3.715)
        const color=de?0x122451:be?0x0362a2:0x143775
        for(const k of [-1,1]){
          const x=k*(st.code==='RTD'?8.78:st.deck===1?6.923:8.462)
          b.box(x,cy,z,3.46,.939,.169,color)
          for(const j of [-1,1])b.box(x+1.38*j,(cy+ceiling)/2,z,.063,ceiling-cy,.068,0x404b58)
          b.box(x,cy-.475,z,3.393,.041,.079,0xffefbb,-.64)
          ui.plane(x,cy,z,3.391,.878,(core+2)/cols,(i*height+1.5)/(n*height),444/cols,115/(n*height),.092,true)
        }
      }
      const inner=Math.abs(st.lanes[i])<10
      const s=st.centreIsland?Math.sign(st.lanes[i]):Math.sign(z)*(paired&&inner?-1:1)
      for(const k of [-1,1]){
        const x=k*arm
        // Offset mast, stiffener and drip cap. All surfaces stay within
        // the passenger island, including at the two-track stops.
        const dark=lu?0x102b54:de?0x132036:be?0x212831:0x203960
        const steel=lu?0x363b46:de?0x5c666b:0x606a70
        const wd=w+(paired?.159:lu?.339:de?.26:.173),hd=h+(lu?.34:de?.244:.148)
        const inset=de&&plan&&plan.width<4?.385:.301
        const body=z+(paired?1.364:de?inset:lu?.338:be?.302:0)*s
        const top=y+hd*.5+.108,post=numbered?body-s*(wd*.5+.039):body-.167*s
        b.box(x,y,body,.212,hd,wd,dark)
        b.box(x,y+hd*.5+.008,body,.252,.054,wd+.046,steel)
        b.cylinder(x,(top+st.y+1.042)*.5,post,.071,top-(st.y+1.042),steel,.068)
        b.cylinder(x,st.y+1.151,post,.119,.274,steel)
        b.box(x,top,body,.135,.143,wd+.213,steel)
        for(const t of [-1,1])b.box(x,top-.12,body+t*wd*.35,.107,.241,.103,steel)
        ui.plane(x,y,body,w,h,0,i/n,1024/cols,1/n,.112)
        if(!numbered)continue
        const flagW=paired?.419:lu?.672:de?.664:.61,flagH=paired?.637:lu?hd:de?.852:.775
        const flagZ=paired?z+s*.248:post-s*(flagW*.5+.063),flagY=y+(hd-flagH)*.5
        b.box(x,flagY,flagZ,.202,flagH,flagW,lu?0x0c2d56:de?0x102956:0x045693)
        b.box(x,flagY+flagH*.5+.063,flagZ,.119,.121,flagW+.22,steel)
        ui.plane(x,flagY,flagZ,flagW-.022,flagH-.026,((de||lu)&&k>0?1267:1027)/cols,(i+.003)/n,234/cols,.994/n,.107)
        if(compactDisplay(st)){
          b.box(x,st.y+2.181,post,.218,.491,.191,0x1f3590)
          for(const side of [-1,1]){
            b.box(x+side*.117,st.y+2.083,post,.018,.106,.106,0xebe6b7)
            for(let j=0;j<6;j++)b.box(x+side*.115,st.y+2.231+j*.021,post,.012,.009,.144,0x141c26)
          }
        }
        if(lu){
          b.cylinder(x,top+.123,post,.08,.207,0xe6ddc8,.062)
          b.box(x,y-hd*.5-.06,body-.83*s,.15,.164,.226,0x161a22)
        }
        // At an open stop the clock is cantilevered above the monitor.
        // Under the canopy leave clearance for the roof and its trusses.
        if(!st.tram&&(k>0||lu)&&(!paired||inner)){
          const cy=top+.517,cz=paired?z:body+.24*s
          b.box(x,top+.281,post,.096,.558,.098,steel)
          b.box(x,cy,(post+cz)/2,.124,.119,Math.abs(post-cz),steel)
          for(const l of [-1,1]){
            const a=l*.096
            for(let j=0;j<16;j++){
              const theta=j*Math.PI/8,end=(j+1)*Math.PI/8
              b.beam([x+a,cy+Math.cos(theta)*.401,cz+Math.sin(theta)*.401],
                [x+a,cy+Math.cos(end)*.401,cz+Math.sin(end)*.401],.074,dark)
            }
          }
          dials.plane(x,cy,cz,.805,.805,0,0,1,1,.138)
        }
      }
    })
    ui.finish(p,this.map)
    if(this.clock)dials.finish(p,this.clock)
    if(st.tram)this.renderSigns(0,false)
    else p.updates.push(sim=>this.draw(sim))
  }
  draw(sim:Simulation){
    const st=this.st,now=Math.floor(sim.weather.clock),odd=sim.weather.odd
    const changed=this.tick!==now
    this.tick=now
    if(changed&&this.clock){
      const g=(this.clock.image as HTMLCanvasElement).getContext('2d')!
      g.clearRect(0,0,180,180)
      clockFace(g,90,90,89,odd?11820:now)
      this.clock.needsUpdate=true
    }
    const occupants=sim.platforms.get(st)!
    const key=Math.floor(now/5)+'|'+sim.issues.length+'|'+Array.from(occupants,([b,t])=>b+':'+t.id+(t.calling?'s':'')).join(',')+'|'+(odd?1:0)
    if(!changed&&this.key===key)return
    if(this.key!==key){
      this.key=key
      this.rows=departures(sim,st,st.main.lower?120:72)
      this.groups=allocateBoards(st,this.rows,sim)
      if(st.crossingDeck||ordinaryStation(st)?.commonBoard){
        // One board on each island. Honour an occupied model lane first.
        const byIsland:Departure[][]=[[],[]]
        const idle:Departure[][]=[]
        for(const [i,q] of this.groups.entries()){
          if(!q.length)continue
          const k=i>>1
          if(q[0].bay&&!byIsland[k].length)byIsland[k]=q
          else idle.push(q)
        }
        for(const q of idle){
          const free=byIsland.findIndex(a=>!a.length)
          if(free>=0)byIsland[free]=q
        }
        this.groups=byIsland
      }
    }
    const stamp=[Math.floor(now/60),Number(odd),languageAt(st,now),...this.rows.slice(0,st.country==='LU'?10:6).map(r=>r.expected+r.track+r.number),
      ...this.groups.map(q=>q.slice(0,3).map(r=>(r.terminal?'!':'')+r.scheduled+r.track+r.number+r.late+(st.country==='DE'?Math.ceil(r.wait/60):'')).join('/'))].join('|')
    const fresh=this.stamp!==stamp
    if(!fresh&&!(changed&&st.country==='LU'))return
    this.stamp=stamp
    this.renderSigns(now,odd,fresh)
  }
  private renderSigns(now:number,odd:boolean,fresh=true){
    const st=this.st
    if(fresh){
      paintHall((this.hall.image as HTMLCanvasElement).getContext('2d')!,st,this.rows,now,odd)
      this.hall.needsUpdate=true
    }
    const g=(this.map.image as HTMLCanvasElement).getContext('2d')!,height=g.canvas.height/this.n
    const {unknown}=layout(st),roads=boardRoads(st)
    const occupied=new Set(this.groups.flatMap(q=>roadParts(st,q[0]?.track||'')))
    if(sharedYard(st))for(const row of this.rows)if(row.floor!==st)
      for(const k of roadParts(st,row.track))occupied.add(k)
    const free=st.tram?[]:roads.filter(r=>!unknown.includes(r)&&!occupied.has(r))

    for(let i=0;i<this.n;i++){
      const q=this.groups[i]||[],ghost=odd&&i===this.n-1
      const d=q[0]
      const visible=d?d.track:(ordinaryStation(st)?.commonBoard&&roads.length===1?roads[0]:(!st.main.lower||splitHall(st))&&free.shift())||''
      g.save()
      g.translate(0,i*height)
      paintPlatform(g,st,q,now,ghost)
      for(let side=0;side<((this.signX||g.canvas.width)-1024)/240;side++){
        const lu=st.country==='LU',de=st.country==='DE',cx=1144+side*240
        g.fillStyle=de?'#102558':lu?'#0b2b5b':'#075894'
        g.fillRect(cx-120,0,240,height)
        g.fillStyle='#fbfdff';g.textAlign='center';g.textBaseline='middle'
        if(lu){g.font='600 67px Arial';g.fillText('Voie',cx,107,212)}
        g.font='bold '+height*(lu?.37:de?.639:.575)+'px Arial'
        if(st.tram&&!visible&&!ghost){
          g.fillStyle='#ffd833';g.beginPath();g.arc(cx,height*.5,height*.435,0,Math.PI*2);g.fill()
          g.strokeStyle=g.fillStyle='#176b43';g.lineWidth=height*.058;g.beginPath();g.arc(cx,height*.5,height*.36,0,Math.PI*2);g.stroke()
          g.font='900 '+height*.58+'px Arial';g.fillText('H',cx,height*.51,136)
        }else g.fillText(ghost?'0':displayTrack(visible),cx,height*(lu?.523:de?.42:.51),207)
        if(lu&&st.lanes.length===4){
          g.font='bold 125px Arial';g.fillText(side?'C':'A',cx,height*.83,196)
        }
        if(de&&!compactDisplay(st)){
          g.font='bold 66px Arial'
          g.fillText(side?st.lanes.length===4?'D':'B':'A',cx,height*.838,185)
        }
      }
      if(this.signX){
        const de=st.language==='de',be=st.country==='BE',lang=languageAt(st,now)
        const route=ghost?'0':st.centreIsland?'1–2':st.code==='DTCP'?(i<2?'1–2':'3–4'):visible&&displayTrack(visible)
        g.translate(this.signX,0)
        g.fillStyle=de?'#102558':be?'#075894':'#173773';g.fillRect(0,0,448,119)
        g.textBaseline='middle';g.textAlign='center';g.fillStyle='#f9fcff'
        g.font='600 46px Arial'
        g.fillText(route?de?'Gleis':lang==='fr'?'Voie':'Spoor':lang==='fr'?'Ascenseur':de?'Aufzug':'Lift',route?126:176,60,route?185:260)
        if(route){g.font='bold 85px Arial';g.fillText(route,267,63,113)}
        g.lineWidth=11;g.strokeStyle=be||de?'#fcfdff':'#ffcf27'
        g.beginPath();g.moveTo(348,61);g.lineTo(380,28);g.lineTo(412,61);g.moveTo(380,28);g.lineTo(380,96);g.stroke()
      }
      g.restore()
    }
    this.map.needsUpdate=true
  }
}

