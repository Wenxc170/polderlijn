import type { Simulation, Train } from './sim.ts'
import type { Station } from './network.ts'
import type { Climate } from './weather.ts'
import { benelux,germany } from '../data/region.ts'

export interface Vista {
  code:string
  mark?:number
  title:string
  detail:string
  hour:number
  weather:Climate
  range:number
  yaw:number
  pitch:number
  u?:number
  v?:number
  bridge?:boolean
  position?:[string,number,number?]
  lift?:boolean
  height?:number
}
export const vistas:Vista[]=[
  {code:'ASD',title:'中央车站的早班车',detail:'钟楼、运河与黄蓝列车',hour:8.7,weather:'sun',range:151,yaw:.63,pitch:.419,u:8,v:2},
  {code:'HIL',title:'春日花田',detail:'看木桥为游船升起',hour:9.22,weather:'sun',range:209,yaw:-.427,pitch:.432,u:7,v:1},
  {code:'RTD',title:'港口交班',detail:'吊机下的集装箱船',hour:18.6,weather:'sun',range:274,yaw:.68,pitch:.495,u:-28,v:-57},
  {code:'SHL',title:'机场地底',detail:'从机坪望向地下站台',hour:11.5,weather:'sun',range:251,yaw:.48,pitch:.59,u:-6,v:-30},
  {code:'LW',title:'北方的红砖城',detail:'弗里斯兰的斜塔与晚霞',hour:20.12,weather:'sun',range:208,yaw:-.32,pitch:.357,u:-10,v:-14},
  {code:'NM',title:'飞越瓦尔河',detail:'奈梅亨铁路桥',hour:16.8,weather:'sun',range:139,yaw:.71,pitch:.31,bridge:true},
  {code:'ZVT',title:'北海终点站',detail:'海风吹过彩色更衣屋',hour:16.56,weather:'sun',range:275,yaw:1.054,pitch:.438,u:-39,v:-29},
  {code:'ED',title:'林间初雪',detail:'费吕沃的白色站台',hour:8,weather:'snow',range:167,yaw:.62,pitch:.327},
  {code:'VS',title:'泽兰的海堤',detail:'在灯塔下等渡轮',hour:18.86,weather:'sun',range:292,yaw:-.882,pitch:.444,u:48,v:6},
  {code:'VK',title:'南林堡慢车',detail:'山堡、果园和石灰岩站房',hour:8,weather:'sun',range:168,yaw:-.243,pitch:.314,v:-8},
  {code:'UT',title:'雨中的换乘',detail:'乌得勒支的深夜站灯',hour:22.04,weather:'rain',range:159,yaw:.69,pitch:.409},
  {code:'ASD',title:'零号站台',detail:'雾里有一班车没有终点',hour:3+16.4/60,weather:'fog',range:129,yaw:-.45,pitch:.275,u:-8},
  {code:'UTM',title:'蒸汽年代',detail:'马利班老站的博物馆列车',hour:11.14,weather:'sun',range:54,yaw:-.61,pitch:.361,u:-8,v:-32,height:5},
  {code:'GN',title:'北方大站',detail:'在琥珀色的灯下等末班车',hour:21.13,weather:'cloud',range:218,yaw:.572,pitch:.411,u:-12,v:-14,height:10},
  {code:'EEM',title:'海风发电场',detail:'海港尽头的白色风机',hour:9.7,weather:'wind',range:258,yaw:-1.06,pitch:.308,u:53,v:-19,height:17},
  {code:'DDR',title:'给帆船让路',detail:'请求旧马斯河上的铁路桥开启',hour:13.86,weather:'sun',range:148,yaw:.32,pitch:.29,bridge:true,lift:true},
]
if(benelux)vistas.push(
  {code:'BFN',title:'铁路大教堂',detail:'铜绿穹顶下的安特卫普早班车',hour:10.06,weather:'sun',range:175,yaw:.543,pitch:.341,u:2,v:-9,height:10},
  {code:'BFBCL',title:'大广场的晨光',detail:'从市政厅尖塔望向地下站',hour:8.22,weather:'sun',range:217,yaw:-.416,pitch:.417,u:-20,v:-33,height:19},
  {code:'BFBL',title:'九颗银球',detail:'原子球塔映出黄昏的天空',hour:19.661,weather:'sun',range:197,yaw:.494,pitch:.414,u:-14,v:-37,height:18},
  {code:'BFBNL',title:'跑道旁的地下站',detail:'从地下站台望向候机厅与停机坪',hour:12.69,weather:'sun',range:249,yaw:-.386,pitch:.551,u:-15,v:-48,height:7},
  {code:'BFGSP',title:'根特的轨道电车',detail:'跟着黄白电车穿过站前广场',hour:17.636,weather:'sun',range:139,yaw:-.526,pitch:.327,u:11,v:15,height:7},
  {code:'BFR',title:'布鲁日钟楼',detail:'运河游船驶过石拱桥',hour:10.763,weather:'sun',range:215,yaw:.551,pitch:.44,u:-13,v:6,height:8},
  {code:'BFSD',title:'三桅船与双塔',detail:'入夜前，向墨卡托号挥手',hour:20.293,weather:'sun',range:192,yaw:1.864,pitch:.406,u:-67,v:1,height:10},
  {code:'BFBK',title:'海上的圆舞厅',detail:'沿布兰肯贝赫栈桥走向北海',hour:16.974,weather:'sun',range:173,yaw:.764,pitch:.317,u:-154,v:-21,height:5},
  {code:'BLZS',title:'周六去海边',detail:'沙丘上空的三只风筝',hour:15.536,weather:'sun',range:175,yaw:.534,pitch:.302,u:-107,v:-4,height:8},
  {code:'BFLV',title:'鲁汶的弧线',detail:'列车从连拱雨棚下出发',hour:11.87,weather:'sun',range:137,yaw:-.932,pitch:.313,u:1,v:-8,height:8},
  {code:'BFL',title:'白色巨浪',detail:'列日的钢拱、玻璃和光影',hour:14.723,weather:'sun',range:162,yaw:-.948,pitch:.33,u:-2,v:-4,height:8},
  {code:'BFNR',title:'空中缆车',detail:'从马斯河岸升向那慕尔城堡',hour:12.12,weather:'sun',range:164,yaw:-.216,pitch:.353,u:-35,v:-66,height:14},
  {code:'BFCR',title:'煤矿旧影',detail:'井架在暮色中亮起红灯',hour:20.072,weather:'cloud',range:167,yaw:.53,pitch:.408,u:0,v:-32,height:9},
  {code:'BFMS',title:'蒙斯的天桥',detail:'横跨站场的白色长廊',hour:18.958,weather:'sun',range:142,yaw:.783,pitch:.371,u:-5,v:-6,height:8},
  {code:'LUX',title:'卢森堡的钟声',detail:'蓝白双层列车与彩色电车',hour:9.446,weather:'sun',range:178,yaw:.591,pitch:.378,u:0,v:-7,height:8},
  {code:'LPFK',title:'红桥下的交会',detail:'在半山腰等两列缆索车擦肩',hour:13.572,weather:'sun',range:152,yaw:.66,pitch:.397,u:-4,v:-56,height:13},
  {code:'LBU',title:'钢城之夜',detail:'贝尔瓦尔旧高炉映着站台灯火',hour:20.844,weather:'sun',range:181,yaw:.501,pitch:.342,u:0,v:-31,height:12},
  {code:'LCLV',title:'雪落白城堡',detail:'阿登林间的克莱沃小站',hour:8.46,weather:'snow',range:162,yaw:.399,pitch:.358,u:-8,v:-34,height:12},
  {code:'LWB',title:'河谷葡萄园',detail:'沿摩泽尔河看梯田与红瓦屋',hour:16.087,weather:'sun',range:151,yaw:.501,pitch:.371,u:-5,v:-16,height:7},
)
vistas.push(
  {code:'ASD',title:'蓝冠与三重运河',detail:'西教堂旁的拱桥与低顶游船',hour:17.8,weather:'sun',range:184,yaw:2.69,pitch:.425,u:-277,v:207,height:20},
  {code:'UT',title:'钟声落进站厅',detail:'越过白色波浪屋顶看主教座堂钟楼',hour:9.83,weather:'sun',range:199,yaw:.677,pitch:.328,u:-16,v:-35,height:24},
  {code:'GVC',title:'国会城的红电车',detail:'在双尖顶下穿过中央站的高架',hour:15.8,weather:'sun',range:217,yaw:-.659,pitch:.376,u:-10,v:-11,height:21},
  {code:'RTD',title:'倒置的街角',detail:'桥对岸的黄色立方屋',hour:11.6,weather:'sun',range:85,yaw:-2.619,pitch:.336,u:-24,v:66,height:7},
  {code:'LEDN',title:'风起莱顿',detail:'从玻璃穹顶看猎鹰风车',hour:12.6,weather:'wind',range:137,yaw:.726,pitch:.401,u:-27,v:-59,height:14},
  {code:'EHV',title:'灯泡工厂',detail:'白色厂房与双烟囱的黄昏',hour:19.35,weather:'sun',range:158,yaw:.515,pitch:.386,u:-8,v:-35,height:13},
  {code:'AH',title:'两根集电杆',detail:'看蓝色无轨电车进站',hour:14.35,weather:'sun',range:46,yaw:1.423,pitch:.325,u:12,v:50,height:2.8},
  {code:'AMF',title:'水门下的船',detail:'双塔之间藏着一条水路',hour:16.9,weather:'sun',range:67,yaw:1.412,pitch:.353,u:-54,v:46,height:7},
)
if(benelux)vistas.push(
  {code:'DAH',title:'八角穹顶',detail:'亚琛的砂岩车站与大教堂',hour:16.86,weather:'sun',range:149,yaw:.292,pitch:.311,u:-6,v:-42,height:17},
  {code:'FLE',title:'越过玻璃海浪',detail:'在里尔的波形站顶下等欧洲之星',hour:18.97,weather:'sun',range:201,yaw:-.385,pitch:.281,u:-6,v:-27,height:28},
  {code:'FTH',title:'摩泽尔的河心岛',detail:'从十四边形古塔眺望蒂永维尔',hour:13.64,weather:'sun',range:154,yaw:.631,pitch:.503,u:-5,v:-47,height:6}
)
// Append only, to preserve the indices in existing travel books.
vistas.push(
  {code:'ZBM',title:'瓦尔河双桥',detail:'从 A2 的白色斜拉索间看火车过河',position:['GDM–ZBM',1314],hour:16.58,weather:'sun',range:214,yaw:.631,pitch:.289,height:11},
  {code:'LDL',title:'红灯亮起时',detail:'圩田道口的半幅栏杆与等车的骑手',position:['LDL–APN',1068.162],hour:9.49,weather:'sun',range:67,yaw:1.09,pitch:.322,height:1.92}
)
vistas.push({code:'HDRZ',title:'为船让路',detail:'公路双叶桥和铁路升降桥为船队放行',
  position:['HDRZ–ANA',546,-11],lift:true,hour:16,weather:'sun',range:123,yaw:3.94,pitch:.41})
if(benelux)vistas.push({code:'DAH',title:'亚琛林间双洞',detail:'在 Buschtunnel 洞口等一列跨境客车，按 2 跟车',
  position:['BREG–DAH',705],hour:14.3,weather:'sun',range:110,yaw:1.56,pitch:.29})
// Append only: postcard numbers are stored in existing travel books.
if(germany)vistas.push(
  {code:'DBHBF',title:'施普雷河上的早班车',detail:'隔着河看两幢办公楼之间的玻璃拱顶',hour:8.38,weather:'sun',range:239,yaw:.41,pitch:.331,v:-4,height:24,mark:15},
  {code:'DBFRI',title:'柏林高架线',detail:'红砖桥拱上，市郊列车与区域列车并行',hour:17.22,weather:'sun',range:168,yaw:-.71,pitch:.326,v:-2,height:9,mark:16},
  {code:'DHHB',title:'汉堡的红砖街',detail:'从站房钟楼看向仓库的山墙和装卸吊杆',hour:9.73,weather:'sun',range:172,yaw:.54,pitch:.353,v:-23,height:10,mark:17},
  {code:'DAKI',title:'海岛上的茅草屋',detail:'凯图姆小站旁的低屋檐、石墙和蔷薇',hour:10.52,weather:'sun',range:103,yaw:-.54,pitch:.368,u:-28,v:-28,height:4,mark:18},
  {code:'DAWLA',title:'叙尔特岛的终点',detail:'沙滩、红砖站房和岛上的铁路终点',hour:18.85,weather:'wind',range:193,yaw:.642,pitch:.456,v:-6,height:6,mark:8},
  {code:'DLQB',title:'哈尔茨山脚',detail:'沿着站前街找木构架和百叶窗',hour:15.69,weather:'sun',range:141,yaw:.456,pitch:.356,v:-17,height:5,mark:18},
  {code:'DFF',title:'五道拱顶',detail:'从美因河畔法兰克福的站前广场望向金融区',hour:16.44,weather:'sun',range:251,yaw:.923,pitch:.358,u:10,v:13,height:23,mark:14},
  {code:'DKK',title:'霍亨索伦桥',detail:'莱茵河上并排的钢拱、行人和六股铁轨',position:['DKK–DKKDT',183],hour:9.78,weather:'sun',range:288,yaw:.232,pitch:.306,mark:16},
  {code:'DKK',title:'鱼市的彩色尖顶',detail:'老城咖啡伞后是大圣马丁教堂的四座角塔',hour:15.7,weather:'sun',range:162,yaw:-1.07,pitch:.366,u:-111,v:-117,height:21,mark:17},
  {code:'DKK',title:'道依茨桥上的电车',detail:'红白相间的 1 号线沿着桥中央驶向对岸',hour:19.34,weather:'sun',range:131,yaw:-.4,pitch:.263,u:-216,v:-158,height:7,mark:19},
  {code:'DMMP',title:'十一点的木偶',detail:'整点抬头，两层彩偶在市政厅钟楼里相向旋转',hour:11+8/3600,weather:'sun',range:63,yaw:.269,pitch:.202,u:-7,v:-58,height:15,mark:20},
  {code:'DMH',title:'慕尼黑的车棚',detail:'站台尽头的候车厅和远处的双塔',hour:12.6,weather:'cloud',range:242,yaw:.884,pitch:.459,u:5,v:15,height:10,mark:8},
  {code:'DMFHM',title:'机场快线',detail:'从航站楼前的露天剖面看地下站台',hour:14.53,weather:'sun',range:237,yaw:.56,pitch:.594,u:1,v:-37,height:7,mark:3},
  {code:'DRTIT',title:'黑森林初雪',detail:'松林和宽檐农舍旁的蒂蒂湖站',hour:8.51,weather:'snow',range:149,yaw:.563,pitch:.398,v:-16,height:6,mark:18},
  {code:'DMGP',title:'山下的木阳台',detail:'加米施的屋檐下藏着一排排花箱',hour:11.14,weather:'sun',range:118,yaw:-.544,pitch:.318,v:-22,height:5,mark:18},
  {code:'D01352',title:'德累斯顿的夜窗',detail:'雨落在新城站的站前街和亮起灯的凸窗上',hour:21.28,weather:'rain',range:158,yaw:.389,pitch:.326,v:-14,height:7,mark:0},
  {code:'FLE',title:'里尔的玻璃长廊',detail:'法国边境的下沉式高速铁路车站',hour:14.41,weather:'sun',range:198,yaw:.516,pitch:.47,v:-16,height:6,mark:14},
  {code:'FTH',title:'摩泽尔河畔',detail:'在蒂永维尔等一列开往卢森堡的通勤车',hour:7.63,weather:'sun',range:183,yaw:.474,pitch:.431,v:-18,height:7,mark:2},
  {code:'HFD',title:'玻璃温室上的欧洲之星',detail:'11:43，酒红色 EST 9340 沿 HSL-Zuid 越过 Bleiswijk 高架桥',position:['HFD–RTD',6119],hour:11+43/60,weather:'sun',range:125,yaw:.66,pitch:.33,mark:16},
  {code:'HFD',title:'头顶驶过一艘船',detail:'11:38，EST 9340 和 A4 公路从 Ringvaart 运河下方穿过',position:['HFD–RTD',2016],hour:11+38/60,weather:'sun',range:119,yaw:2.21,pitch:.61,height:-2,mark:3}
)
const extraBadges=[
  ['border','跨国旅行','乘车越过一处国界'],
  ['capitals','三国首都','到访阿姆斯特丹、布鲁塞尔和卢森堡中央站'],
  ['coast','海风收藏家','到访三座比利时海岸终点站'],
  ['valley','穿越阿登','乘车到访列日和卢森堡中央站'],
] as const
export const badges=[
  ['hub','城市收藏家','到访 8 座 Centraal 车站'],
  ['ride','窗边旅客','乘车行驶 10 公里'],
  ['transfer','联程车票','用行程规划完成一次换乘旅行'],
  ['north','从海港到丘陵','到访 Eemshaven 和 Eijsden'],
  ['driver','夜班司机','在司机室乘坐 Nachtnet'],
  ['fog','空白车票','在雾中找到零号站台'],
  ['land',benelux?'跨境巡游':'看遍荷兰','收集 '+vistas.length+' 枚风景戳'],
  ...(benelux?extraBadges:[]),
] as const
export type Badge=typeof badges[number][0]
interface Book {
  spots:number[]
  visited:string[]
  byTrain:string[]
  meters:number
  earned:Badge[]
}
const key=benelux?'polderlijn-benelux-travel-book-1':'polderlijn-travel-book-1'
export function saved<T>(key:string,fallback:T):T{
  try{
    const raw=localStorage.getItem(key)
    if(raw)return {...fallback,...JSON.parse(raw)}
  }catch{}
  return fallback
}
export function save(key:string,value:unknown) {
  try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
export class Experience {
  sim:Simulation
  book=saved<Book>(key,{spots:[],visited:[],byTrain:[],meters:0,earned:[]})
  nextSave=0
  previousTrain?:Train
  lastStation?:Station
  distance=0
  mystery=false
  constructor(sim:Simulation){
    this.sim=sim
    this.book.earned=this.book.earned.filter(id=>badges.some(b=>b[0]===id))
    window.addEventListener('pagehide',()=>save(key,this.book))
  }
  visit(st:Station){
    if(this.book.visited.includes(st.code))return
    this.book.visited.push(st.code)
    if(this.sim.net.stations.every(s=>s.rank<3||this.book.visited.includes(s.code)))this.stamp('hub')
    if(this.book.visited.includes('EEM')&&this.book.visited.includes('EDN'))this.stamp('north')
    if(benelux){
      if(['ASD','BFBCL','LUX'].every(c=>this.book.visited.includes(c)))this.stamp('capitals')
      if(['BFSD','BFBK','BLZS'].every(c=>this.book.visited.includes(c)))this.stamp('coast')
    }
    save(key,this.book)
  }
  arrive(st:Station){
    this.visit(st)
    if(!benelux||this.book.byTrain.includes(st.code))return
    this.book.byTrain.push(st.code)
    if(['BFL','LUX'].every(c=>this.book.byTrain.includes(c)))this.stamp('valley')
  }
  postmark(i:number){
    if(this.book.spots.includes(i))return
    this.book.spots.push(i)
    if(this.book.spots.length===vistas.length)this.stamp('land')
    save(key,this.book)
  }
  stamp(id:Badge) {
    if(this.book.earned.includes(id))return
    this.book.earned.push(id)
    this.sim.notice('获得纪念章 · '+badges.find(q=>q[0]===id)![1])
    save(key,this.book)
  }
  update(train:Train,inside:boolean,cab:boolean) {
    const sim=this.sim
    if(sim.weather.odd!==this.mystery){
      this.mystery=sim.weather.odd
      if(this.mystery)sim.notice('站内广播 · 请勿在零号站台下车。')
    }
    if(inside){
      if(this.previousTrain===train)this.book.meters+=Math.max(0,train.meters-this.distance)
      if(train.calling)this.arrive(train.from)
      if(this.previousTrain===train&&this.lastStation&&train.from.country!==this.lastStation.country)this.stamp('border')
      this.lastStation=train.from
      if(this.book.meters>10000)this.stamp('ride')
      if(train.model==='NACHT'&&cab)this.stamp('driver')
      if(this.mystery&&sim.weather.hour>=3+17/60)this.stamp('fog')
    }
    this.distance=train.meters
    this.previousTrain=inside?train:undefined
    if(sim.elapsed>=this.nextSave){
      this.nextSave=sim.elapsed+45
      save(key,this.book)
    }
  }
}
