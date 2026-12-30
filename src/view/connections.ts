import {almanac,brand,destination,international,origin,publicNumber,type Entry} from '../core/almanac.ts'
import {badge} from '../core/identity.ts'
import type {Simulation,Train} from '../core/sim.ts'
import {clock} from '../core/math.ts'
import {benelux} from '../data/region.ts'
import {icon} from './icons.ts'
import {btn} from './templates.ts'

const filters:[string,string,(e:Entry)=>boolean][]=[
  ['all','全部',()=>true],
  ['ec','EuroCity',e=>e.kind==='EC'||e.kind==='ECD'],
  ['est','Eurostar',e=>e.kind==='EST'],
  ['ice','ICE',e=>e.kind==='ICE'],
  ['db','DB',e=>e.op.includes('DB')],
  ['sncf','SNCF',e=>e.op.includes('SNCF')],
  ['oebb','ÖBB',e=>/ÖBB|Nightjet/.test(e.op)||e.kind==='RJ'],
  ['sbb','SBB',e=>/SBB|THURBO/.test(e.op)||e.kind==='ECE'],
  ['local','区域列车',e=>/^(RS|RB|RE|TER|S\d*)$/.test(e.kind)],
  ['night','夜车',e=>e.kind==='NJ'||e.kind==='ES'||e.kind==='EN']
]
const foreign:Record<string,string>={'巴黎':'Paris','伦敦':'London','柏林':'Berlin','多特蒙德':'Dortmund','法兰克福':'Frankfurt','南锡':'Nancy','马赛':'Marseille','维也纳':'Wien','因斯布鲁克':'Innsbruck','科隆':'Koln','慕尼黑':'Munchen','里昂':'Lyon','苏黎世':'Zurich','杜塞尔多夫':'Dusseldorf','布鲁塞尔':'Bruxelles','蒙彼利埃':'Montpellier','里尔':'Lille','亚琛':'Aachen','阿姆斯特丹':'Amsterdam','鹿特丹':'Rotterdam','卢森堡':'Luxembourg','安特卫普':'Antwerpen','列日':'Liege'}
const normalize=(q:string)=>q.normalize('NFKD').replace(/[\u0300-\u036f'./\s-]/g,'').toLowerCase()
const size=12
export class Connections {
  page=0
  mode='all'
  live=false
  private items?:{e:Entry,key:string}[]
  html(sim:Simulation,query:string){
    const book=almanac(sim.net)
    this.items??=book.entries.filter(international).map(e=>({e,key:normalize([
      e.kind+e.number,brand(e)+e.number,e.op,e.alias||'',
      e.listedAs?publicNumber(e.listedAs):'',
      ...e.calls.flatMap(q=>[q.st.code,q.st.name,...q.st.aliases]),...e.before.map(p=>p.name),...e.after.map(p=>p.name)
    ].join('|'))}))
    const online=new Map<Entry,Train>()
    for(const t of sim.running){
      const e=t.duties[t.dir>0?0:1]
      if(e)online.set(e,t)
    }
    const q=normalize(foreign[query.trim()]||query)
    const byNo=/\d$/.test(q)?new Set(book.find(query)):undefined
    const has=filters.find(f=>f[0]===this.mode)![2]
    const result=this.items.filter(({e,key})=>has(e)&&(!q||byNo?.has(e)||key.includes(q)))
    const running=result.filter(({e})=>online.has(e))
    const list=this.live?running:result
    const at=(e:Entry)=>e.before[0]?.d??e.start+e.calls[0].d
    list.sort(({e:a},{e:b})=>Number(online.has(b))-Number(online.has(a))||at(a)-at(b)||a.number-b.number)
    const n=list.length,first=this.page=Math.min(this.page,Math.max(0,Math.floor((n-1)/size)*size))
    const buttons=filters.filter(([k])=>k!=='sncf'||benelux).map(([id,label])=>btn('cross-'+id,label,id===this.mode?'chosen':'')).join('')
    const prev=btn('crosspage-'+Math.max(0,first-size),icon('back',14),'mini',!first?'disabled':'')
    const next=btn('crosspage-'+(first+size),icon('next',14),'mini',first+size>=n?'disabled':'')
    const rows=list.slice(first,first+size).map(({e})=>{
      const t=online.get(e)
      const type=e.kind==='RS'?brand(e):e.kind
      const number=e.number>0&&e.kind==='RS'?type+' '+e.number:publicNumber(e)
      return '<div class="through-row">'+btn('print-'+e.id,
        '<span>'+badge(e,number)+'<small>'+clock(at(e)*60)+(at(e)>=1440?' +1':'')+'</small></span>'+
        '<span class="subtext"><b>'+destination(e)+'</b><small>从 '+origin(e)+'</small></span>','row')+
        (t?btn('onboard-'+t.id+'-'+e.id,icon('follow',14)+' 跟车','join'):btn('print-'+e.id,icon('next',15),'','aria-label="查看 '+number+'"'))+'</div>'
    }).join('')
    return '<div class="cross-filters">'+buttons+'</div><div class="cross-live">'+
      btn('crossmode-day','时刻册 '+result.length,this.live?'':'on')+btn('crossmode-live','运行中 '+running.length,this.live?'on':'')+
      '<span>'+(n?(first+1)+'–'+Math.min(first+size,n):'')+'</span>'+prev+next+'</div>'+
      (rows||'<p class="empty">没有匹配班次。可以换个目的地或筛选项。</p>')+
      '<p class="subnote">按始发站当地时间列车次。点车号查看全程，图外车站只列时刻。'+(benelux?'':'选择比荷卢版可乘坐更多 DB、SNCF 跨境列车。')+'</p>'
  }
}
