import * as T from 'three'
import type {Station} from '../core/network.ts'
import type {BoardEntry} from '../core/sim.ts'
import {TAU} from '../core/math.ts'
import {Batch,labelTexture} from './kit.ts'
import type {Props} from './props.ts'

// One changing display atlas and a single draw call per station. Each face
// is perpendicular to the rails, so it can be read walking down the platform.
export class PlatformBoards{
  map:T.CanvasTexture
  n:number
  constructor(st:Station,zones:number[],b:Batch,p:Props){
    this.n=zones.length
    this.map=labelTexture(768,this.n*192,()=>{})
    const v:number[]=[],uv:number[]=[],idx:number[]=[]
    const y=st.y+4.083
    zones.forEach((z,i)=>{
      for(const k of [-1,1]){
        const x=k*(this.n===4?27.791:20.401),q=z-.167*Math.sign(z)
        b.box(x,y,z,3.48*.058,.944,3.46,0x223441)
        b.box(x,y+.513,z,.323,.107,3.539,0x425861)
        b.box(x,y-1.682,q,.143,3.378,.143,0x566469)
        // Keep the text readable from either end of a train. Reversing the
        // winding alone would mirror the lettering on the second face.
        for(const side of [-1,1]){
          const a=v.length/3
          for(const [l,m] of [[0,0],[1,0],[1,1],[0,1]]){
            v.push(x+.115*side,y+(m-.5)*.867,z-(l-.5)*side*3.372)
            uv.push(l,1-(i+1-m)/this.n)
          }
          idx.push(a,a+1,a+2,a,a+2,a+3)
        }
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:this.map}))
    p.root.add(mesh)
  }
  draw(st:Station,rows:BoardEntry[],time:number,odd:boolean){
    const g=(this.map.image as HTMLCanvasElement).getContext('2d')!
    const nl=st.country==='NL',be=st.country==='BE',fr=st.language==='fr',de=st.language==='de'
    const blue=nl?'#123875':be?'#063465':'#112644'
    for(let i=0;i<this.n;i++){
      const entry=rows.find(row=>row.platform===i+1),ghost=odd&&i===this.n-1
      g.save()
      g.translate(0,i*192)
      g.fillStyle=blue;g.fillRect(0,0,768,192)
      g.fillStyle=nl?'#ffc910':be?'#6fd5ff':'#f4374a';g.fillRect(0,0,768,8)
      g.textAlign='center'
      g.fillStyle='white';g.font='33px Arial'
      const road=entry?.road
      g.fillText(road||ghost?fr?'Voie':de?'Gleis':'Spoor':st.code,76,46,132)
      g.font='bold 102px Arial';g.fillText(ghost?'0':road||'–',74,145,134)
      g.fillStyle='#fffff5';g.fillRect(151,16,445,168)
      g.fillStyle=blue;g.textAlign='left'
      if(entry||ghost){
        g.font='bold 48px Arial';g.fillText(ghost?'03:17':entry!.time,169,69)
        g.font='bold 35px Arial';g.fillText(ghost?'N 0':entry!.number,331,68,240)
        g.font='bold 54px Arial';g.fillText(ghost?'Perron 0':entry!.headsign,168,128,412)
        if(entry&&!ghost){
          g.font='29px Arial';g.fillText(entry.via.slice(0,3).map(st=>st.name).join(' · '),171,167,399)
        }
      }else{
        g.font='bold 53px Arial';g.fillText(st.name,169,92,411)
        g.font='31px Arial';g.fillText(fr?'Pas de départ':de?'Keine Abfahrt':'Geen vertrek',170,152,396)
      }
      g.translate(681,99)
      g.fillStyle='white';g.beginPath();g.arc(0,0,76,0,TAU);g.fill()
      for(let j=0;j<60;j++){
        const major=j%5===0
        g.fillStyle=blue;g.fillRect(major?-3:-1,-72,major?6:2,major?16:6)
        g.rotate(TAU/60)
      }
      const t=ghost?11820:time
      for(const [span,w,length] of [[43200,9,38],[3600,6,62]]){
        g.save();g.rotate(TAU*(t%span)/span);g.fillStyle=blue
        g.fillRect(-w*.5,-length,w,length+11);g.restore()
      }
      g.fillStyle='#d1342c';g.beginPath();g.arc(0,0,6,0,TAU);g.fill()
      g.restore()
    }
    this.map.needsUpdate=true
  }
}

