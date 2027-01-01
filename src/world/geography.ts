import * as T from 'three'
import { landforms, marsh, waterways, dikes } from '../data/coast.ts'
import {stationData as data, benelux, germany, de, german, countries, centre} from '../data/region.ts'
import {states} from '../data/germany.ts'
import {southernOutline, southernWater} from '../data/basins.ts'
import { KM, germanTerrain,terrain, ll, project, smooth, type XZ } from '../core/math.ts'
import {outlets,outline} from '../data/outlets.ts'
import type { Station } from '../core/network.ts'

export const mapWidth=(germany?960:benelux?375:302)*KM,mapDepth=(germany?960:benelux?510:342)*KM
export const mapX=germany?45568:benelux?-6000:0,mapZ=germany?21504:benelux?15000:0
// A handful of waterside yards have deliberately enlarged beaches and ferry
// slips. Each bearing is the outward normal, measured from east toward south.
export const landings:Record<string,[number,number,number]>={
  ZVT:[-0.33678,.704+Math.PI,118], VS:[Math.PI/2,0,81],
  HLGH:[.4835,Math.PI,82], STV:[-.18452,Math.PI,79],
  EKZ:[-.1466,0,87], HDR:[1.48816,Math.PI,104],EEM:[-.304205,0,94],
  ...(benelux?{BFSD:[.807179,Math.PI,96],BFBK:[.789679,Math.PI,124],BLZS:[1.331013,Math.PI,136]} as Record<string,[number,number,number]>:{})
}
export function parse(path:string):XZ[] {
  return path.trim().split(/\s+/).map(pair=>{
    const [lon,lat]=pair.split(',').map(Number)
    return project(lon,lat)
  })
}
export class Geography {
  land:Uint8Array
  size=germany?4608:3072
  depth=germany?4608:benelux?4096:3478
  mask:T.DataTexture
  constructor(){
    const image=document.createElement('canvas')
    image.width=this.size;image.height=this.depth
    const g=image.getContext('2d',{willReadFrequently:true})!
    g.fillStyle='#000'
    g.fillRect(0,0,image.width,image.height)
    g.translate(this.size*.5,this.depth*.5)
    g.scale(this.size/mapWidth,this.depth/mapDepth)
    g.translate(-mapX,-mapZ)
    const draw=(s:string,stroke=0)=>{
      const a=parse(s)
      g.beginPath()
      for(const p of a)g.lineTo(p.x,p.z)
      if(stroke){
        g.lineWidth=Math.max(stroke*KM,germany?48:0)
        g.stroke()
      }else{
        g.closePath()
        g.fill()
      }
    }
    g.lineCap='round';g.lineJoin='round'
    // Removable model-board extensions around the foreign railheads.
    // The Benelux polygons below retain the actual country edges.
    if(benelux){
      g.strokeStyle='#ff4600'
      for(const s of [
        '3.323,50.561 3.211,50.568 3.154,50.585 3.074,50.641',
        '6.11,49.495 6.113,49.457 6.169,49.402 6.169,49.35',
        '6.044,50.701 6.071,50.765 6.061,50.819 6.09,50.873 6.069,50.898',
        '6.103,51.915 6.152,51.869 6.256,51.833',
        '6.945,52.219 7.027,52.215','6.968,52.299 7.158,52.31',
        '6.167,51.37 6.208,51.325'
      ])draw(s,6.4)
    }
    if(germany){
      // Extend the model base only under the scenic tails. Waterways
      // drawn afterwards still cut bridges through the new land.
      g.strokeStyle='#ff4600';g.lineWidth=KM*2.55
      for(const key of Object.keys(outlets)){
        g.beginPath()
        for(const p of outline(key))g.lineTo(p.x,p.z)
        g.stroke()
      }
    }
    g.fillStyle='#ff8600'
    for(const path of southernOutline)draw(path)
    if(de){
      // The high end of green is free above the dyke code (0xda).
      // Preserve the same red coverage for all water and bridge tests.
      g.strokeStyle=g.fillStyle='#fffc00'
      for(const path of de.land.land){draw(path);draw(path,.41)}
      g.fillStyle='#ff8600'
    }
    // Cover rasterisation seams along adjoining country boundaries.
    if(benelux){
      g.strokeStyle='#ff8600'
      for(const path of southernOutline)draw(path,.33)
    }
    for(const path of landforms)draw(path)
    g.fillStyle='#000'
    for(const path of marsh)draw(path)
    // Mark freshwater before the blue channel is reused for density.
    // Keep the red channel for land and the bridge tests.
    if(de){
      g.fillStyle='#0000ff'
      for(const path of de.land.lakes)draw(path)
    }
    g.strokeStyle=de?'#0000ff':'#000'
    for(const [width,path] of waterways)draw(path,width)
    for(const [width,path] of southernWater)draw(path,width)
    if(de)for(const [width,path] of de.land.rivers)draw(path,width)
    g.strokeStyle='#ffda00'
    for(const [w,path] of dikes)draw(path,w)
    // Retaining walls under quays and railway yards. A single mask drives both
    // the shoreline shader and detection of every bridge.
    g.fillStyle='#ff8600'
    for(const [code,station] of Object.entries(data)){
      const {x,z}=project(...centre(code,station))
      g.fillStyle=de&&station[4]==='DE'?'#fffc00':'#ff8600'
      g.beginPath()
      if(de&&code==='DMLI'){
        // The island runs east of the terminal. Leave the harbour mouth
        // on the lake side, and form the neck of the railway causeway.
        g.save();g.translate(x,z);g.rotate(-79*Math.PI/180)
        for(const [u,v] of [[-104,33],[-103,-35],[-63,-74],[-9,-81],[39,-72],[87,-44],
          [108,-30],[116,3],[98,18],[116,68],[112,122],[85,177],[57,205],
          [30,195],[26,158],[30,118],[15,99],[-59,88]])g.lineTo(u,v)
        g.closePath();g.restore()
      }else g.arc(x,z,+station[3]>=2?169:115,0,Math.PI*2)
      g.fill()
    }
    if(de){
      // At 40 m per texel the two station foundations otherwise close the
      // Rhine completely. Blend the two larger bends into the city quays.
      const a=project(...centre('DKK',data.DKK)),b=project(...centre('DKKDT',data.DKKDT))
      const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
      g.fillStyle='#fffc00';g.fillRect(x-227,z-405,430,724)
      g.strokeStyle='#000';g.lineWidth=135
      g.beginPath()
      for(const [u,v]of [[92,-497],[16,-365],[-3,-207],[0,0],[2,174],[26,320],[43,426]])g.lineTo(x+u,z+v)
      g.stroke()
    }
    for(const [code,[angle,bearing,dist]] of Object.entries(landings)){
      const row=data[code as keyof typeof data],pos=project(...centre(code,row))
      const beach=code==='ZVT',coast=code.startsWith('B'),wide=beach||coast?205:code==='STV'?69:128
      g.save()
      g.translate(pos.x,pos.z);g.rotate(angle+bearing)
      g.fillStyle='#ff9600'
      g.fillRect(5,-wide,dist-4,wide*2)
      g.fillStyle='#000'
      g.beginPath()
      g.moveTo(dist,-wide)
      g.lineTo(dist,wide)
      g.lineTo(dist+146,wide*1.58)
      g.lineTo(coast?711:482,wide*1.33)
      g.lineTo(coast?713:516,-wide*1.21)
      g.lineTo(dist+129,-wide*1.65)
      g.closePath();g.fill()
      g.restore()
    }
    // Keep the readback itself as the atlas. This avoids writing the entire
    // image back to a second canvas buffer before the WebGL texture upload.
    const rgba=new Uint8Array(g.getImageData(0,0,this.size,this.depth).data.buffer)
    image.width=0
    if(germany)for(let i=2;i<rgba.length;i+=4){
      rgba[i+1]=rgba[i]
      rgba[i]=0
    }
    // Preserve the land and dyke channels. Blue carries a coarse density
    // field for the next level of detail, never the water decision.
    for(const [code,row] of Object.entries(data)){
      const p=project(...centre(code,row))
      const X=((p.x-mapX)/mapWidth+.5)*this.size,Z=((p.z-mapZ)/mapDepth+.5)*this.depth
      const r=[14,22,41,65][+row[3]]*(germany?.616:1)
      const r2=r*r,i0=Math.ceil(X-r),i1=Math.floor(X+r)
      for(let j=Math.ceil(Z-r);j<=Z+r;j++){
        const dz=(j-Z)**2
        for(let i=i0,k=(j*this.size+i0)*4+2;i<=i1;i++,k+=4){
          const d2=(i-X)**2+dz
          if(d2>=r2||rgba[k]>=251)continue
          const level=251*(1-smooth(.23*r,r,Math.sqrt(d2)))
          if(rgba[k]<level)rgba[k]=Math.round(level)
        }
      }
    }
    const total=this.size*this.depth
    const land=this.land=new Uint8Array(total)
    for(let idx=0;idx<total;idx++)land[idx]=rgba[idx*4]
    const mask=this.mask=new T.DataTexture(rgba,this.size,this.depth)
    mask.magFilter=T.LinearFilter
    mask.minFilter=T.LinearMipmapLinearFilter
    mask.generateMipmaps=true
    mask.anisotropy=4
    mask.needsUpdate=true
  }
  dry(x:number,z:number) {
    const X=((x-mapX)/mapWidth+.5)*this.size-.5,Z=((z-mapZ)/mapDepth+.5)*this.depth-.5
    const i=Math.floor(X),j=Math.floor(Z)
    if(i<0||j<0||i+1>=this.size||j+1>=this.depth)return false
    const u=X-i,v=Z-j,k=j*this.size+i,l=k+this.size, data=this.land
    return (data[k]*(1-u)+data[k+1]*u)*(1-v)+(data[l]*(1-u)+data[l+1]*u)*v>=128
  }
}
export const regions={
  dam:'阿姆斯特丹运河区', bulb:'荷兰花田', noord:'北荷兰圩田', fries:'弗里斯兰湿地', gron:'格罗宁根低地',
  delta:'泽兰三角洲', rot:'鹿特丹港', hague:'南荷兰海岸', rand:'兰斯塔德', vel:'费吕沃林地', east:'东部河谷',
  hills:'南林堡丘陵', maas:'马斯河谷', flevo:'弗莱福兰新圩田', brab:'北布拉班特', coast:'北海沙丘', air:'史基浦机场'
  ,flemish:'弗兰德斯',brux:'布鲁塞尔',scheldt:'斯海尔德河口',flCoast:'西弗兰德斯海岸',
  walloon:'瓦隆河谷',ardennes:'阿登山地',luxe:'卢森堡高地',minette:'红土地矿区',moselle:'摩泽尔河谷'
  ,berlin:'柏林都市圈',harz:'哈尔茨山',deCoast:'北海与波罗的海沿岸',plain:'北德平原',ruhr:'鲁尔工业区',
  rhein:'莱茵河谷',elbe:'易北河谷',forest:'德国中部山地',black:'黑森林',bayern:'多瑙河谷',alps:'阿尔卑斯山麓'
}
export type Region=keyof typeof regions
const rings=southernOutline.map(parse)
function inside(x:number,z:number,vertices:XZ[]){
  let value=false
  for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
    const a=vertices[i],b=vertices[j]
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)value=!value
  }
  return value
}
export function regionAt(x:number,z:number):Region {
  const {lon:a,lat:b}=ll(x,z)
  if(germany&&germanTerrain(x,z)){
    if(b>53.87)return 'deCoast'
    if(a>12.77&&a<14.024&&b>52.16&&b<52.86)return 'berlin'
    if(a>10.02&&a<11.35&&b>51.48&&b<52.05)return 'harz'
    if(a<8.03&&b>51.165&&b<51.77)return 'ruhr'
    if(b>52.07)return 'plain'
    if(b<48.056&&a>9.1)return 'alps'
    if(b<49.15&&a<8.76)return 'black'
    if(a>12.07&&b>50.72)return 'elbe'
    if(a<8.46&&b>49.12)return 'rhein'
    if(b<49.7)return 'bayern'
    return 'forest'
  }
  if(benelux&&b<51.53){
    if(b<50.21&&a>5.65&&inside(x,z,rings[1])){
      if(b<49.576&&a<6.09)return 'minette'
      if(a>6.24)return 'moselle'
      return 'luxe'
    }
    if(b<50.706||inside(x,z,rings[0])){
      if(a>4.226&&a<4.562&&b>50.755&&b<50.925)return 'brux'
      if(a>4.23&&a<4.65&&b>51.12)return 'scheldt'
      if(a<3.34&&b>51.001)return 'flCoast'
      if(b<50.48&&a>4.43)return 'ardennes'
      if(b<50.727)return 'walloon'
      return 'flemish'
    }
  }
  if(a<4.28 && b<51.77)return 'delta'
  if(b<51.16)return 'hills'
  if(b<51.65 && a>5.79)return 'maas'
  if(b<51.78)return 'brab'
  if(a<4.65&&b<51.97)return 'rot'
  if(a<4.46&&b<52.17)return 'hague'
  if(a<4.75&&b>52.19&&b<52.63 && (a<4.565 && b>=52.34 || a<4.64 && b>52.45))return 'coast'
  if(a>5.3&&b>52.77)return a>6.22?'gron':'fries'
  if(a>5.12&&a<5.84&&b>52.313+(a-5.2)*.22&&b<52.69)return 'flevo'
  if(b>52.47 && a<=5.32)return 'noord'
  if(a<4.71&&b>52.153&&b<52.389)return 'bulb'
  if(a>4.683&&a<4.822&&b>52.277&&b<52.332)return 'air'
  if(b>52.3&&b<52.416&&a>=4.72&&a<5.048)return 'dam'
  if(a>5.4&&a<6.11&&b>51.99&&b<52.42)return 'vel'
  if(a>5.56)return 'east'
  return 'rand'
}
export const chinese:Record<string,string>={
  DAH:'亚琛中央车站',DAW:'亚琛西站',DHZ:'黑措根拉特',DBH:'巴特本特海姆',DELT:'埃尔滕',DEMM:'埃默里希',DGR:'格罗瑙',DKN:'卡尔登基兴',
  FLE:'里尔欧洲站',FTH:'蒂永维尔',FHG:'埃唐日格朗德',
  BFN:'安特卫普中央车站',BFBCL:'布鲁塞尔中央车站',BFBMZ:'布鲁塞尔南站',BFBN:'布鲁塞尔北站',BFBNL:'布鲁塞尔机场',
  BFL:'列日吉耶曼',BFR:'布鲁日',BFGSP:'根特圣彼得',BFNR:'那慕尔',BFMS:'蒙斯',BFM:'梅赫伦',BFLV:'鲁汶',
  BFCR:'沙勒罗瓦中央车站',BFSD:'奥斯坦德',BFHS:'哈瑟尔特',BNDK:'诺德肯彭',BLK:'科特赖克',BFES:'埃森',
  BFTY:'图尔奈',BLRB:'利布拉蒙',BBLL:'阿尔隆',BFVS:'维塞',BFBX:'布雷苏',BLX:'布鲁塞尔卢森堡站',BFBK:'布兰肯贝赫',
  BFBSM:'布鲁塞尔舒曼',BLZS:'泽布吕赫海滩',BLZE:'泽布吕赫村',BLSL:'利耶',BFJT:'热特',BFCV:'安特卫普贝尔赫姆',
  BFBL:'博克斯塔尔 · 原子球塔',BFSR:'斯哈尔贝克',BFBCO:'布鲁塞尔国会',BFBCK:'布鲁塞尔礼拜堂',
  LUX:'卢森堡中央车站',LETT:'埃特尔布吕克',LES:'阿尔泽特河畔埃施',LPT:'佩唐日',LRD:'罗当日',LPFK:'帕芬塔尔基希贝格',
  LTRV:'特鲁瓦维耶日',LBT:'贝唐堡',LBU:'贝尔瓦尔大学',LWB:'瓦瑟比利希',LCLV:'克莱沃',LWT:'维尔茨',
  MTBL:'马斯特里赫特布赖特兰兹',APN:'阿尔芬',BDG:'博德赫拉芬',NML:'奈梅亨伦特',ZWD:'兹韦恩德雷赫特',
  ASD:'阿姆斯特丹中央车站',RTD:'鹿特丹中央车站',UT:'乌得勒支中央车站',GVC:'海牙中央车站',AMF:'阿默斯福特中央车站',AH:'阿纳姆中央车站',
  LEDN:'莱顿中央车站',EHV:'埃因霍温中央车站',SHL:'史基浦机场',HLM:'哈勒姆',HIL:'希勒霍姆',ZL:'兹沃勒',GN:'格罗宁根',LW:'吕伐登',
  MT:'马斯特里赫特',DT:'代尔夫特',APD:'阿珀尔多伦',VS:'弗利辛恩',MDB:'米德尔堡',ES:'恩斯赫德',NM:'奈梅亨',
  ZD:'赞丹',ZZS:'桑斯安斯风车村',AMR:'阿尔克马尔',BD:'布雷达',TB:'蒂尔堡',HT:'登博斯',GV:'海牙荷兰车站',GD:'豪达',
  HDR:'登海尔德',ZVT:'赞德福特海滨',DV:'代芬特尔',EKZ:'恩克赫伊曾',EEM:'埃姆斯港',LLS:'莱利斯塔德',WT:'韦尔特',
  ASDZ:'阿姆斯特丹南',HVS:'希尔弗瑟姆',ALM:'阿尔梅勒',HRL:'海尔伦',RSD:'罗森达尔',VL:'芬洛',VK:'法尔肯堡',EMN:'埃门',
  ED:'埃德瓦赫宁恩',DDR:'多德雷赫特',RM:'鲁尔蒙德',HGL:'亨厄洛',HN:'霍伦',EDN:'艾斯登',UTM:'铁路博物馆',STV:'斯塔福伦',
}
if(german)Object.assign(chinese,german.chinese)
export function regionName(st:Station) {
  if(st.country==='DE'&&germany)return (states[st.state]||'德国')+' · '+regions[regionAt(st.x,st.z)]
  if(['FR','DE','AT','CH'].includes(st.country))return countries[st.country]+' · 国际接续站'
  const region=regions[regionAt(st.x,st.z)]
  return st.country==='NL'?region:countries[st.country]+' · '+region
}
export function wood(x:number,z:number) {
  const {lon:a,lat:b}=ll(x,z)
  if(germany&&germanTerrain(x,z)){
    // The regional style of a house may change at a boundary. Forests
    // instead follow the ridges, crossing map tiles and regional borders.
    const u=a+.027*Math.sin(z*.00121)+.019*Math.cos(x*.00087+z*.0006)
    const v=b+.019*Math.sin(x*.00064+z*.0013)+.012*Math.cos(x*.0021)
    const d=u-10.655
    const harz=1-smooth(.43,1.15,Math.hypot(d/.751,(v-51.763+d*.217)/.243))
    const black=1-smooth(.39,1.16,Math.hypot((u-8.285-(v-48.32)*.25)/.5,(v-48.34)/.949))
    const alps=smooth(48.29,47.59,v+.079*Math.sin(u*4))*smooth(8.7,9.76,u)
    const berlin=1-smooth(.35,1,Math.hypot((a-13.389)/.59,(b-52.512)/.256))
    const ruhr=1-smooth(.36,1,Math.hypot((a-7.068)/.902,(b-51.482)/.307))
    const ridge=.167+.408*smooth(1.3,13.4,terrain(x,z))
    const woods=ridge+(.84-ridge)*Math.max(harz,black,alps*.76)
    return (woods-(woods-.129)*Math.max(berlin,ruhr))*
      (.872+.124*Math.sin(x*.0015+z*.0017)+.152*Math.cos(x*.00065-z*.00081))
  }
  if(benelux&&b<50.785)return smooth(50.785,50.286,b)*(.23+.757*smooth(3.8,5.24,a))*(.81+.17*Math.cos(x*.0011+z*.0017))
  return (1-smooth(.5,1.3,Math.hypot((b-52.234)*4,(a-5.803)*3.3)))*.8+
    (1-smooth(.28,.95,Math.hypot((b-52.91)*3.1,(a-6.55)*2.1)))*.36
}
