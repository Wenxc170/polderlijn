import type { Simulation, Train } from './sim.ts'
import type { Station } from './network.ts'
import type { Climate } from './weather.ts'
import { benelux,germany } from '../data/region.ts'

export interface Vista {
  code:string
  mark?:number
  key?:string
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
  landform?:boolean
}
export const vistas:Vista[]=[
  {code:'ASD',title:'中央车站的早班车',detail:'钟楼、运河与黄蓝列车',hour:8.7,weather:'sun',range:151,yaw:.63,pitch:.419,u:8,v:2},
  {code:'HIL',title:'春日花田',detail:'看木桥为游船升起',hour:9.22,weather:'sun',range:209,yaw:-.427,pitch:.432,u:7,v:1},
  {code:'RTD',title:'港口交班',detail:'吊机下的集装箱船',hour:18.6,weather:'sun',range:274,yaw:.68,pitch:.495,u:-28,v:-57},
  {code:'SHL',title:'史基浦的指廊',detail:'飞机沿着放射状指廊停靠，车站藏在广场下方',hour:11.5,weather:'sun',range:317,yaw:.36,pitch:.764,u:-6,v:-71,height:6},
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
  {code:'BFBNL',title:'跑道旁的地下站',detail:'扎芬特姆的波浪形屋顶后面，两条指廊并排伸向机坪',hour:12.69,weather:'sun',range:302,yaw:-.386,pitch:.655,u:-8,v:-58,height:7},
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
  {code:'DMFHM',title:'机场快线',detail:'天幕悬在慕尼黑机场中心的露天广场上方',hour:15.53,weather:'sun',range:254,yaw:.46,pitch:.564,u:1,v:-53,height:7,mark:3},
  {code:'DRTIT',title:'黑森林初雪',detail:'松林和宽檐农舍旁的蒂蒂湖站',hour:8.51,weather:'snow',range:149,yaw:.563,pitch:.398,v:-16,height:6,mark:18},
  {code:'DMGP',title:'山下的木阳台',detail:'加米施的屋檐下藏着一排排花箱',hour:11.14,weather:'sun',range:118,yaw:-.544,pitch:.318,v:-22,height:5,mark:18},
  {code:'D01352',title:'德累斯顿的夜窗',detail:'雨落在新城站的站前街和亮起灯的凸窗上',hour:21.28,weather:'rain',range:158,yaw:.389,pitch:.326,v:-14,height:7,mark:0},
  {code:'FLE',title:'里尔的玻璃长廊',detail:'法国边境的下沉式高速铁路车站',hour:14.41,weather:'sun',range:198,yaw:.516,pitch:.47,v:-16,height:6,mark:14},
  {code:'FTH',title:'摩泽尔河畔',detail:'在蒂永维尔等一列开往卢森堡的通勤车',hour:7.63,weather:'sun',range:183,yaw:.474,pitch:.431,v:-18,height:7,mark:2},
  {code:'HFD',title:'玻璃温室上的欧洲之星',detail:'11:43，酒红色 EST 9340 沿 HSL-Zuid 越过 Bleiswijk 高架桥',position:['HFD–RTD',6119],hour:11+43/60,weather:'sun',range:125,yaw:.66,pitch:.33,mark:16},
  {code:'HFD',title:'头顶驶过一艘船',detail:'11:38，EST 9340 和 A4 公路从 Ringvaart 运河下方穿过',position:['HFD–RTD',2016],hour:11+38/60,weather:'sun',range:119,yaw:2.21,pitch:.61,height:-2,mark:3}
)
// Preserve postcard indices. A route refers to the first view of a
// station, or to a stable name when a place has several different angles.
if(germany)vistas.push(
  {code:'DAL',title:'城门的双锥顶',detail:'穿过吕贝克的霍尔斯滕门，回望砖红色的老城',hour:8.71,weather:'sun',range:106,yaw:.32,pitch:.32,u:99,v:139,height:11.39,mark:17},
  {code:'DHHB',key:'elbe',title:'仓库顶上的浪峰',detail:'易北爱乐厅的玻璃幕墙下，白色露台环绕旧仓库',hour:10.46,weather:'sun',range:143,yaw:.559,pitch:.322,u:66,v:156,height:18.95,mark:15},
  {code:'DADF',title:'达姆门的玻璃长廊',detail:'汉堡达姆门站的拱顶下，市郊列车与长途车并排进站',hour:11.93,weather:'sun',range:177,yaw:.563,pitch:.374,v:14,height:11.71,mark:16},
  {code:'DHB',title:'不来梅的红砖拱窗',detail:'红砖站房的大拱窗背后，列车从站厅上方通过',hour:13.44,weather:'sun',range:192,yaw:2.614,pitch:.351,v:-13,height:11,mark:17},
  {code:'DBOK',title:'东十字的水塔',detail:'沿环线高架望向曾为蒸汽机车供水的砖塔',hour:10.26,weather:'sun',range:196,yaw:-.277,pitch:.248,u:-16,v:86,height:14.7,mark:5},
  {code:'DBHBF',key:'spree',title:'河对岸的圆顶',detail:'从国会大厦的玻璃穹顶回望柏林中央站',hour:9.36,weather:'sun',range:158,yaw:.295,pitch:.382,u:11,v:94,height:13.6,mark:5},
  {code:'DLL',title:'莱比锡的站前广场',detail:'两座门厅通往并排的列车大棚',hour:13.18,weather:'sun',range:225,yaw:-1.088,pitch:.405,u:-8,v:0,height:12,mark:17},
  {code:'DDH',title:'起伏的白色车棚',detail:'两侧的高架线越过德累斯顿中央站的低层尽头站台',hour:15.2,weather:'sun',range:239,yaw:2.431,pitch:.491,u:-15,v:-1,height:10.55,mark:16},
  {code:'DDH',key:'dome',title:'石钟与十字架',detail:'从新市场广场望向德累斯顿圣母教堂的砂岩穹顶',hour:16.53,weather:'sun',range:148,yaw:-.371,pitch:.407,u:16,v:-149,height:17.5,mark:5},
  {code:'DDRAT',title:'巴斯泰的七孔石桥',detail:'在拉滕下车，沿石桥穿过易北砂岩的岩柱',hour:17.51,weather:'sun',range:164,yaw:.232,pitch:.352,u:-63,v:-135,height:16.22,mark:16},
  {code:'DEEKB',title:'十二号矿井',detail:'从埃森的矿区广场看双斜撑井架和旧洗煤厂',hour:10.15,weather:'sun',range:158,yaw:.275,pitch:.318,u:-85,v:112,height:12.25,mark:14},
  {code:'DKKSM',title:'德意志之角',detail:'沿科布伦茨河岸的旗阵，走向骑马纪念碑',hour:13.27,weather:'sun',range:105,yaw:-.514,pitch:.311,u:36,v:109,height:7.5,mark:17},
  {code:'DSCOC',title:'葡萄园上的城堡',detail:'科赫姆帝国城堡的尖塔和一层层摩泽尔河谷葡萄园',hour:14.7,weather:'sun',range:154,yaw:.419,pitch:.375,u:-138,v:-106,height:29.54,mark:17},
  {code:'DRHKA',title:'海德堡的红砂岩',detail:'从老城站上山，看城堡的山墙和断裂的圆塔',hour:16.79,weather:'sun',range:162,yaw:-.45,pitch:.366,u:-110,v:110,height:21.41,mark:17},
  {code:'DMMW',title:'彩绘山墙',detail:'米滕瓦尔德的木阳台、湿壁画和洋葱顶钟楼',hour:16.84,weather:'sun',range:115,yaw:-.234,pitch:.297,u:-43,v:-81,height:9.17,mark:18},
  {code:'DFFLF',title:'两座车站，一条连廊',detail:'从法兰克福长途站上方的银色办公楼到一号航站楼',hour:13.38,weather:'sun',range:379,yaw:2.406,pitch:.667,u:56,v:117,height:7.16,mark:3},
  {code:'DKFKB',title:'弧顶下的四股道',detail:'科隆波恩机场的两座星形登机厅和车站玻璃顶',hour:11.89,weather:'sun',range:267,yaw:.57,pitch:.592,v:-39,height:5.7,mark:3},
  {code:'DTFL',title:'钢树成林',detail:'斯图加特机场航站楼前的深绿色树形支柱',hour:14.28,weather:'sun',range:152,yaw:-.314,pitch:.317,u:6,v:-48,height:9.87,mark:3},
  {code:'DAAI',title:'双翼之间',detail:'汉堡机场两座弧顶航站楼夹着一座玻璃中庭',hour:9.22,weather:'sun',range:239,yaw:.35,pitch:.438,u:-6,v:-53,height:7.51,mark:3},
  {code:'DBFBB',title:'勃兰登堡的铜色屋檐',detail:'从机场站的玻璃廊桥看向柏林新机场的出发大厅',hour:8.36,weather:'sun',range:299,yaw:.271,pitch:.529,v:-57,height:6.5,mark:3},
  {code:'DT',title:'代尔夫特蓝',detail:'沿运河看玻璃市政厅，走进蓝白瓷砖柱之间的车站',hour:10.52,weather:'sun',range:146,yaw:-.38,pitch:.38,u:-4,v:-8,height:5,mark:4},
  {code:'RTD',key:'rotterdam',title:'车轮下的大厅',detail:'鹿特丹中央站尖角屋顶下，乘扶梯上到架空站台',hour:11.36,weather:'sun',range:140,yaw:2.942,pitch:.282,v:-12,height:7.27,mark:14},
  {code:'DFOST',title:'玻璃双塔与旧市场',detail:'从东端街站看欧洲央行的钢架中庭和旧批发市场的薄壳屋顶',hour:10.16,weather:'sun',range:151,yaw:.382,pitch:.316,u:0,v:0,height:24.3,mark:14},
  {code:'DMRP',title:'海德豪森的铜管喷泉',detail:'从罗森海默广场站走向加斯泰格的红砖大厅',hour:14.63,weather:'sun',range:82,yaw:.284,pitch:.464,u:6,v:4,height:5.37,mark:18},
  {code:'BLX',title:'欧洲区的老钟',detail:'布鲁塞尔卢森堡站的老站房立面，背后是议会大楼',hour:10.5,weather:'sun',range:137,yaw:.224,pitch:.322,u:0,v:13,height:13,mark:5}
)
// Append only. Saved travel journals store the original view indices.
if(germany)vistas.push(
  {code:'DMFSN',title:'新天鹅堡',detail:'菲森东南的山脊上，白色主殿、尖塔与红砖门楼依山而建',hour:10.85,weather:'sun',range:186,yaw:.738,pitch:.327,u:737,v:-147,height:40.71,landform:true,mark:17},
  {code:'DMLI',title:'林道的港口',detail:'从博登湖看白色灯塔与巴伐利亚石狮，码头后面就是岛站',hour:14.67,weather:'sun',range:197,yaw:-1.067,pitch:.378,u:-6,v:117,height:8.44,mark:17},
  {code:'DZDCJ2',title:'楚格峰的冰川缆车',detail:'齿轨铁路穿山抵达冰川站，换乘蓝色缆车到山顶',hour:11.73,weather:'sun',range:325,yaw:-.453,pitch:.374,u:78,v:19,height:30,mark:17},
  {code:'DZKGY',title:'林线上的隧道口',detail:'穿过木制挡雪栅，沿齿轨向楚格峰隧道攀升',hour:11.32,weather:'sun',range:181,yaw:1.136,pitch:.348,u:-39,v:0,height:12,mark:17},
  {code:'DHWOB',title:'狼堡的大众工厂',detail:'中部运河对岸的红砖车间、四根烟囱和汽车城双塔',hour:10.72,weather:'sun',range:303,yaw:.267,pitch:.297,u:-5,v:-129,height:21.8,mark:14},
  {code:'DEDME',title:'高炉夜色',detail:'夜幕下，杜伊斯堡北部景观公园的管廊和五号高炉亮起彩灯',hour:21.36,weather:'sun',range:145,yaw:.404,pitch:.286,u:44,v:-226,height:16.11,mark:14},
  {code:'DEBO',title:'矿井上方的绿色井架',detail:'波鸿德国矿业博物馆，两层滑轮悬在白色展厅上方',hour:12.81,weather:'sun',range:144,yaw:-.267,pitch:.284,u:-74,v:-184,height:16,mark:14},
  {code:'DEEKB',key:'ruhr',title:'鲁尔博物馆的橙色扶梯',detail:'从关税同盟煤矿十二号矿井旁登上旧洗煤厂',hour:18.81,weather:'sun',range:89,yaw:-.45,pitch:.277,u:-103,v:127,height:10.87,mark:14},
  {code:'DTCP',title:'代尔夫特校园站',detail:'穿过自行车通道，乘电梯到光伏雨棚下的高架站台',hour:9.41,weather:'sun',range:124,yaw:2.78,pitch:.46,u:4,v:-6,height:5.81,mark:4},
  {code:'BD',title:'布雷达的屋顶街区',detail:'站房、街道和铁路共同藏在红砖建筑里',hour:12.88,weather:'sun',range:196,yaw:2.69,pitch:.499,u:-2,v:-5,height:8,mark:14},
  {code:'TB',title:'蒂尔堡的鞍形屋顶',detail:'连绵起伏的薄顶勾出站台轮廓',hour:16.68,weather:'sun',range:162,yaw:2.783,pitch:.399,u:0,v:-3,height:9.74,mark:14},
  {code:'ZL',title:'兹沃勒的木桥',detail:'沿曲线形木桥从站前广场跨过铁路',hour:14.12,weather:'sun',range:181,yaw:2.38,pitch:.49,v:-4,height:10,mark:14},
  {code:'HLM',title:'哈勒姆的双拱棚',detail:'从两座铁拱顶之间看列车进出站',hour:10.13,weather:'sun',range:156,yaw:-1.193,pitch:.311,height:7.56,mark:14},
  {code:'DFW',title:'威斯巴登的五跨站棚',detail:'沿着红砂岩钟楼望向五跨拱棚',hour:14.91,weather:'sun',range:202,yaw:-1.419,pitch:.313,height:10.54,mark:14},
  {code:'DBSPA',title:'施潘道的玻璃长廊',detail:'拱形玻璃站棚架在柏林西部的高架股道上',hour:11.88,weather:'sun',range:176,yaw:2.193,pitch:.393,height:10.63,mark:14},
  {code:'DKDF',title:'杜塞尔多夫的空中列车',detail:'悬挂车从 C 航站楼出发，经过 A/B 和 P4 停车楼去往机场长途站',hour:10.38,weather:'sun',range:136,yaw:.74,pitch:.274,u:47,v:-22,height:9,mark:14},
  {code:'DKDFF',title:'机场长途站的换乘桥',detail:'跨线连廊把 ICE 站台与 SkyTrain 站台接在一起',hour:11.16,weather:'sun',range:152,yaw:-.369,pitch:.433,u:15,v:24,height:10,mark:14},
  {code:'DHLGF',title:'汉诺威的三角登机厅',detail:'三座三角形登机厅并排伸向机坪，城铁入口在 C 航站楼',hour:14.5,weather:'sun',range:269,yaw:.518,pitch:.591,u:-12,v:-63,height:9,mark:14},
  {code:'DLFLU',title:'莱比锡的跨线航站楼',detail:'弧形钢桁架和玻璃长廊横跨机场铁路',hour:17.43,weather:'sun',range:208,yaw:.895,pitch:.485,u:2,v:-21,height:7.929,mark:14},
  {code:'DDKTF',title:'德累斯顿的老机库',detail:'从玻璃圆厅望向老机库改成的航站楼',hour:9.36,weather:'sun',range:167,yaw:-.512,pitch:.355,u:14,v:-53,height:8.83,mark:14},
  {code:'DBHKM',title:'哈克市场的红砖拱廊',detail:'列车从城铁桥上驶过，拱洞里亮起餐馆的灯',hour:19.94,weather:'sun',range:48,yaw:2.531,pitch:.163,u:4,v:-14,height:5.24,mark:14},
  {code:'DBSGR',title:'舍讷贝格的十字站场',detail:'环线穿过上层的钢架玻璃长厅，万湖线从桥下经过',hour:11.24,weather:'sun',range:161,yaw:2.488,pitch:.425,height:11.74,mark:14},
  {code:'HRL',title:'海尔伦的月亮广场',detail:'罗马式拱廊围着一颗反光球，广场下方是通往林堡各地的站台',hour:15.18,weather:'sun',range:111,yaw:-.53,pitch:.699,height:15.67,mark:14},
  {code:'ZD',title:'赞丹的山墙',detail:'白色檐线勾勒深浅不同的绿木屋，天桥从站房跨过铁轨',hour:10.37,weather:'sun',range:121,yaw:2.64,pitch:.376,u:-3,v:-12,height:8.894,mark:14},
  {code:'DT',key:'tulib',title:'代尔夫特理工图书馆',detail:'循着红色自行车道到校区，走上图书馆的草坡看白色采光锥',hour:14.35,weather:'sun',range:131,yaw:-2.031,pitch:.483,u:184,v:-175,height:6.961,mark:4},
  {code:'XCHBS',title:'巴塞尔的双钟楼',detail:'中央广场的电车驶过钟楼，拱棚上方是贯通站场的天桥',hour:11.76,weather:'sun',range:162,yaw:2.795,pitch:.403,u:0,v:-42,height:10.13,mark:14},
  {code:'XCHBB',title:'莱茵河对岸的巴登站',detail:'绕过钟楼和自行车架，坐绿色电车去看巴塞尔老城',hour:14.55,weather:'sun',range:133,yaw:3.294,pitch:.353,u:0,v:-46,height:9.91,mark:14},
  {code:'DMBG',title:'贝希特斯加登的山间终点',detail:'在巴伐利亚山谷的红瓦站房前等待下一班区域列车',hour:11.25,weather:'sun',range:125,yaw:3.473,pitch:.367,u:1,v:-18,height:8.755,mark:17},
  {code:'XATSG',title:'萨尔茨堡的弧形站棚',detail:'沿无轨电车上方的双线望去，老拱棚与两侧的白色波浪顶相接',hour:12.65,weather:'sun',range:158,yaw:2.834,pitch:.457,u:5,v:-29,height:9.88,mark:14},
  {code:'HTN',title:'豪滕的四线车站',detail:'七道钢架跨过岛式站台，两侧快车掠过，通勤列车在中间停靠',hour:10.05,weather:'sun',range:149,yaw:2.54,pitch:.41,u:2,v:-6,height:6.37,mark:14}
)
function itinerary(title:string,via:string,ink:string,keys:string){
  const order=keys.split(' ').map(key=>vistas.findIndex(v=>(v.key??v.code)===key))
  return {title,via,ink,order}
}
export const circuits=germany?[
  itinerary('汉萨古城与北海','吕贝克 · 汉堡 · 凯图姆 · 韦斯特兰','#136c80','DAL DHHB elbe DADF DAKI DAWLA'),
  itinerary('柏林到易北河谷','柏林 · 莱比锡 · 德累斯顿 · 拉滕','#2a538c','DBHBF spree DBFRI DBOK DLL DDH dome DDRAT'),
  itinerary('鲁尔与莱茵河谷','埃森 · 科隆 · 科布伦茨 · 科赫姆','#a54736','DEEKB DKK DKKSM DSCOC DFF DFOST DRHKA'),
  itinerary('黑森林与阿尔卑斯山','蒂蒂湖 · 慕尼黑 · 加米施 · 米滕瓦尔德','#24764e','DRTIT DMH DMMP DMRP DMGP DMMW'),
  itinerary('空铁联运','柏林 · 汉堡 · 科隆 · 法兰克福 · 斯图加特 · 慕尼黑','#566393','DBFBB DAAI DKFKB DFFLF DTFL DMFHM'),
  itinerary('低地国家的换乘站','阿姆斯特丹 · 史基浦 · 代尔夫特 · 鹿特丹 · 安特卫普 · 布鲁塞尔','#92671d','ASD SHL DT tulib DTCP rotterdam BFN BFBNL BFBCL BLX'),
  itinerary('山麓到云端','林道港 · 新天鹅堡 · 加米施 · 楚格峰','#227984','DMLI DMFSN DMGP DZKGY DZDCJ2'),
  itinerary('从汽车城到鲁尔工业区','狼堡 · 波鸿 · 埃森 · 杜伊斯堡','#a14827','DHWOB DEBO DEEKB ruhr DEDME'),
  itinerary('站棚与天桥','哈勒姆 · 布雷达 · 蒂尔堡 · 兹沃勒 · 威斯巴登 · 柏林','#4b688e','HLM BD TB ZL DFW DBSPA'),
  itinerary('从悬挂列车到老机库','杜塞尔多夫 · 汉诺威 · 莱比锡 · 德累斯顿','#116388','DKDF DKDFF DHLGF DLFLU DDKTF'),
  itinerary('柏林城铁与环线','施潘道 · 柏林中央站 · 弗里德里希大街 · 哈克市场 · 东十字 · 舍讷贝格','#216955','DBSPA DBHBF DBFRI DBHKM DBOK DBSGR'),
  itinerary('穿过阿尔卑斯山北麓','巴塞尔 · 林道 · 贝希特斯加登 · 萨尔茨堡','#385c7e','XCHBS XCHBB DMLI DMBG XATSG')
]:[]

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
