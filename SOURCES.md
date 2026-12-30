# Polderlijn 的资料和署名

## 荷兰

- 阿姆斯特丹的三重运河取材自[市档案馆的运河带介绍](https://www.amsterdam.nl/stadsarchief/1613-canal-ring)及 [UNESCO 的世界遗产记录](https://whc.unesco.org/en/list/1349/)。西教堂钟楼的蓝色皇冠参考[阿姆斯特丹市档案馆](https://www.amsterdam.nl/stadsarchief/1631-westerkerk-1)。河道弧线、桥位与街屋经过压缩。
- 其他城市的场景参考[乌得勒支钟楼](https://www.domtoren.nl/het-verhaal/)、[海牙的建筑](https://denhaag.com/nl/architectuur-in-den-haag)、[鹿特丹立方屋](https://www.rotterdam.info/en/visit/guide/top-10-architecture-rotterdam)、[莱顿 De Valk 风车](https://www.visitleiden.nl/en/locations/3000394212/de-valk-windmill-museum)、[埃因霍温工业建筑](https://www.thisiseindhoven.com/en/see-and-do/fun-things-to-do/walking-route-architecture)、[阿纳姆无轨电车](https://arnhem.bestuurlijkeinformatie.nl/Document/View/46040b4b-40b5-4ae9-9ed3-5befcc8ba00d#page=1)和[阿默斯福特水陆城门](https://www.tijdvooramersfoort.nl/nl/locaties/2993893388/de-koppelpoort)。为便于从车上观赏，部分地标移至车站周围。

- [Rijden de Treinen · Stations](https://www.rijdendetreinen.nl/en/open-data/stations) 提供 CC0 站点数据。[2023 年 9 月荷兰快照](https://opendata.rijdendetreinen.nl/public/stations/stations-2023-09-nl.csv)的 397 个站点构成底图。补入 [Wikidata · Eindhoven Stadion](https://www.wikidata.org/wiki/Q1854820) 后，模型共有 398 站。按 [ProRail 的更名公告](https://www.prorail.nl/nieuws/station-maastricht-randwyck-heet-nu-maastricht-brightlands)更新 Maastricht Brightlands，搜索兼容旧名。
- [NDOV Loket · NS IFF](https://data.ndovloket.nl/iff/) 提供车次、实际停靠点及参考时刻。采用发布号 0018，覆盖 2026 年 12 月 21 日至 2027 年 12 月 11 日，抽取 2027 年 1 月 12 日星期二。预处理见 `tools/iff.py`。项目保留选中车次的原始分钟时刻，双向车次配对、站台、运行密度和车型按模型的容量设计。3 组货运使用模拟编号。
- [NS 的 VIRM](https://www.ns.nl/binaries/_ht_1502695324931/content/assets/ns-en/about-ns/2017/virm.pdf)、[ICMm](https://www.ns.nl/binaries/_ht_1510237192714/content/assets/ns-en/about-ns/2017/icm-eng.pdf) 和 [DDZ](https://www.ns.nl/binaries/_ht_1502695331160/content/assets/ns-en/about-ns/2017/ddz.pdf) 车型说明用于区分车头和涂装。车头路牌、车号、车门位置与车长按游戏视距编排。
- [NS 全国铁路图](https://ocp.ns.nl/caas/v1/media/92030/data/2b9f923039c7c20105ef8f4ca69111d4/spoorkaart-van-nederland-download.pdf)及 [2027 时刻表说明](https://nieuws.ns.nl/betere-verbindingen-en-lijnnummers-in-dienstregeling-2027/)用于核对线路和服务类别。根据 [NS 的施工信息](https://www.ns.nl/reizen/betere-reis/werkzaamheden-alphen-aan-den-rijn)，Alphen aan den Rijn 至 Bodegraven 间更换跨河铁路桥，模型按参考日实施封锁。
- 北部区间参考 [ProRail · Zuidhorn–Hoogkerk](https://www.prorail.nl/projecten/spoorverdubbeling-spoorbrug-zuidhorn-hoogkerk)、[Groningen Spoorzone](https://www.groningenspoorzone.nl/deelgebieden/station-groningen-europapark/vierde-spoor)和 [Nedersaksenlijn 线路报告](https://nedersaksenlijn.nl/wp-content/uploads/2021/01/Onderzoeksrapport1.pdf)。支线供电及车型参考 [ProRail · Maaslijn](https://www.prorail.nl/projecten/maaslijn)、[Almelo–Mariënberg](https://www.prorail.nl/projecten/elektrificatie-almelo-marienberg)、[go.Rheinland · RE 18](https://www.gorheinland.com/auskunft/linien/linie/re-18)。
- 海岸、水系、地形、建筑和列车均为程序绘制的微缩表现。区间内的弯道、渡线、单复线切换位置以及站前布局经过简化。模型仅供游玩和观赏。

## 比利时

**Source: NMBS-SNCB – Open Data – 2026-12-26**

- [NMBS-SNCB 开放数据](https://www.belgiantrain.be/en/3rd-party-services/mobility-service-providers/public-data/)经 [iRail 镜像](https://gtfs.irail.be/nmbs/gtfs/latest.zip)获取 GTFS 静态时刻表，版本 2026-12-26，适用期 2026-12-24 至 2027-09-30。按[使用条款](https://data.belgianmobility.io/en/terms.html)采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。对停站、站名、车号、时刻和上下客限制做了筛选、合并及压缩。保留 2027 年 1 月 16 日周六经过 Zeebrugge-Strand 的车次，单独标为周末。
- Infrabel 的[运营点](https://opendata.infrabel.be/explore/dataset/operationele-punten-van-het-netwerk/)、[站台](https://opendata.infrabel.be/explore/dataset/perronhoogten-in-stations/)和[线路区段](https://opendata.infrabel.be/explore/dataset/lijnsecties/)是 CC0 数据。合并客站和站台记录后得到 555 站。用线路折线、股道数和供电字段建立区段，简化坐标并对齐模型站场。运行方向与车辆外观参考 [SNCB 司机资料](https://www.belgiantrain.be/-/media/sucessfactor/FR-preparation-conducteurs-de-train-et-conducteurs-de-manoeuvre.ashx#page=7)和[列车演变史](https://www.belgiantrain.be/fr/about-sncb/100years/evolution-trains)。
- 场景参考[布鲁日钟楼](https://www.visitbruges.be/en/things-to-do/culture-and-heritage/belfort-belfry)、[原子球塔](https://atomium.be/the_atomium_in_figures)、[机场连接厅](https://www.brusselsairport.be/brusselsairportnews/en/march-2025/connector-celebrates-10th-anniversary)、[蒙斯站](https://www.prod.calatrava.com/news/reader/gare-de-mons-by-santiago-calatrava.html)和[鲁汶站篷](https://samynandpartners.com/portfolio/nmbs-train-station-canopy/)。
- 海岸参考[奥斯坦德站](https://www.visitoostende.be/en/railway-station-oostende)、[Mercator](https://www.visitoostende.be/en/mercator) 和 [Belgium Pier](https://www.visit-blankenberge.be/en/belgium-pier)。南部参考[那慕尔城堡](https://citadelle.namur.be/en/history)、[空中缆车](https://www.telepheriquedenamur.be/en/practical-information/how-does-it-work/)及 [Bois du Cazier](https://www.cm-tourisme.be/en/a/bois-du-cazier)。

## 卢森堡

- **Administration des transports publics · Luxembourg · 2026-12-24**。[国家开放数据门户](https://data.public.lu/fr/datasets/horaires-et-arrets-des-transport-publics-gtfs/)的 [GTFS 版本](https://data.public.lu/fr/datasets/r/d99461d8-62f4-4bbe-99d8-482a9fb7dd08)按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。保留铁路客运，合并同站站台，并将 66 站及车次与邻国数据衔接。按停站序列和地形拟合区间，行车方向参考[铁路管理局路网文件](https://acf.gouvernement.lu/dam-assets/sillon/documents-de-reference-du-reseau/20251128/fr-drr-2027-v10.pdf#page=137)，车辆参考 [CFL 2400](https://groupe.cfl.lu/fr-fr/amenities/detail/automotrice-serie-2400)。
- 场景参考[夏洛特大公夫人桥](https://www.luxembourg-city.com/en/place/monument/grand-duchess-charlotte-bridge)、[帕芬塔尔双线缆索铁路](https://blogcfl.lu/en/cfl-group/the-funicular-is-one-of-a-kind)、[克莱沃](https://www.visitluxembourg.com/place/clervaux)、[贝尔瓦尔工业遗址](https://www.fonds-belval.lu/index.php?lang=fr&page=3&sub=28)和[摩泽尔河谷](https://www.visitluxembourg.com/tour/local-hiking-trail-mr2-without-borders)。

## 站台、股道与联锁

- **© ProRail**。[Transfer · FeatureServer](https://maps.prorail.nl/arcgis/rest/services/Transfer/FeatureServer) 的 Perronwand 和 Perron 面要素用于核对荷兰 398 座车站。按站码、股道名去重，用站台边与铺装面的重合长度估算岛式站台。2026 年 12 月 28 日取数。图定股道来自 [NS IFF](https://data.ndovloket.nl/iff/ns-latest.zip) 的有效日期和停车指示。保留 4a、4b 一类分区。两者属于同一条客运股道，联控时共用一道锁。
- 比利时将 Infrabel 站台边与 SNCB 的旅客站台号对齐，用 GTFS 的站点、车号、出发分钟和服务日核对逐班股道。仅当所有边可对应且中央站台能成对时估算站台组。编号不全的车站保留可核实的旅客编号。
- 卢森堡的股道与停车分区来自 **Administration des transports publics · 2026-12-24** 的 [NeTEx 开放数据](https://data.public.lu/fr/datasets/horaires-et-arrets-des-transport-publics-netex/)（[CC0](https://creativecommons.org/publicdomain/zero/1.0/)）。`tools/netex.py` 读取[该期 CFL 车次](https://download.data.public.lu/resources/horaires-et-arrets-des-transport-publics-netex/20261224-060806/netex-20261223-20270702.zip)，要求服务日、车号、共同站序及本站到发分钟一致。卢森堡境内 7,056 次停靠匹配到 7,017 次，其余 39 次留空。A–D 与 E–H 是同一股道上的停车分区。
- 另参考 [DRR 2027 附录 2A](https://acf.gouvernement.lu/dam-assets/sillon/documents-de-reference-du-reseau/2027/fr-drr-2027-v10.pdf#page=113) 的站台边总数和 [Luxembourg 站平面图](https://www.cfl.lu/getmedia/37be4673-8359-4b31-9ae9-ae4138a99554/SEPT2025_Plan-Situation_Gare-Luxembourg_A1_-details.pdf)。跨线枢纽取可查的旅客编号并集。只有数量时，示意号带 ~。整站无逐班股道的班表可选择推演，结果不写回时刻册。
- 德国站台清单来自 DB InfraGO 的 [Aachen Hbf](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Aachen-Hbf-12668270)、[Aachen West](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Aachen-West-12672558)、[Herzogenrath](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Herzogenrath-12678304)、[Gronau](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Gronau-Westf--12674350)、[Kaldenkirchen](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Kaldenkirchen-12673016)、[Bad Bentheim](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Bad-Bentheim-12668426)、[Emmerich](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Emmerich-12677274)及 [Emmerich-Elten](https://www.dbinfrago.com/web/bahnhoefe/leistungen/stationsnutzung/stationshalt/stationsausstattung/Emmerich-Elten-12667510)。
- 法国站台布局按 [SNCF Gares & Connexions · DRG 2017 附录 B1](https://www.garesetconnexions.sncf/sites/default/files/field_files/2015-08/2017_annexe_b1.pdf#page=22) 所列站台边分组。该版早于时刻表，可能与现状有出入。里尔按 43/45 和 44/46 分组，蒂永维尔为 A/B、C/D、E/F。只计旅客站台边，未计存车线、检修线和无站台的通过线。
- 调度台显示旅客股道与相邻区间的关系，箭头和道岔几何经过简化。图定到发间隔不包括无公开数据的清客、整备和调车。3D 场景通常有两条或四条模型股道，与联控股道分开编号。布鲁塞尔南北干线模拟两对平行轨道。

## 各地站名牌与电子屏

下列照片只作造型和排版参考。屏幕、钟表和标牌由程序绘制，游戏包没有内嵌这些照片。电子屏读取沙盘的时间、预计发车、编组和调度股道。模型车厢数、停车区段和每块屏的安装位置经过缩减。个别车站沿用不同时期的设备。

- 比利时的站名用深蓝底、白色细框和大写字母。参考 [Namur 站台](https://commons.wikimedia.org/wiki/File:Perron_Namur.jpg) 和[布鲁塞尔南站双语牌](https://commons.wikimedia.org/wiki/File:SNCB-NMBS_Panneau_Bruxelles-Midi.png)。传统发车表取材于[南站黄字总表](https://commons.wikimedia.org/wiki/File:Brusel,_Gare_du_Midi,_odjezdov%C3%A1_tabule.jpg)，新式屏参考 [SNCB 旅客信息屏](https://www.belgiantrain.be/fr/news/screen)、[数字发车表](https://commons.wikimedia.org/wiki/File:Infobord_2023.jpg)和[站台屏实拍](https://commons.wikimedia.org/wiki/File:Trein_rijdt_niet.jpg)。
- 卢森堡的白底蓝字站名牌和金黄色支架参考 [Bettembourg 站](https://commons.wikimedia.org/wiki/File:Bettembourg_-_panoramio.jpg)。蓝色竖柜、分区牌和站台电子屏参考 CFL 的 [AURIS 旅客信息系统](https://blogcfl.lu/fr/travauxprojets/sur-les-traces-de-linformation-voyageur-auris-de-linformation-client-en-direct)及[编组显示说明](https://blogcfl.lu/fr/dans-les-coulisses/la-composition-des-trains-cfl)。
- 德国的总表参考 DB 的 [Hamburg-Harburg 新式发车屏](https://www.bahnhof.de/hamburg-harburg/neue-monitore)。长途车的编组条参考 [Kassel-Wilhelmshöhe 站 ICE 273](https://commons.wikimedia.org/wiki/File:Zugzielanzeiger_Kassel-Wilhelmsh%C3%B6he,_Gleis_1_-_ICE_273_nach_Karlsruhe_Hbf.jpg)。市郊车的分栏倒计时参考 [Hamburg S-Bahn](https://commons.wikimedia.org/wiki/File:Zuganzeiger_2023_Hamburg.jpg)。简式屏参照 [Bad Sassendorf 的 DSA+](https://www.bahnhof.de/bad-sassendorf/zukunftsbahnhof)与 [DB 小站信息设备指南](https://infoplattform-personenbahnhoefe.deutschebahn.com/resource/blob/10787282/7ae6311963f25bed937ae8b3a91b8615/Planungsleitfaden-DDI-V1-0-data.pdf#page=18)。

## 德法边站与国际车次

- 德国边站的股道查自 DB InfraGO 自 2026 年 12 月 13 日生效的 [Aachen Hbf](https://www.bahnhof.de/downloads/schedule/Regeltafel_1.pdf)、[Aachen West](https://www.bahnhof.de/downloads/schedule/Regeltafel_3.pdf) 与 [Herzogenrath](https://www.bahnhof.de/downloads/schedule/Regeltafel_2744.pdf) 发车表，按运行日、车次和停站核对。Roosendaal 的 S32 采用 SNCB 车次与 NS IFF 股道。恩斯赫德 4a、4b 之间的车挡依据 [DB InfraGO 与 ProRail 边境线路说明](https://www.dbinfrago.com/resource/blob/13174932/9e2e891a399aeb0dbd1c4a1ca29d9a48/Ril-302-9205Z01-INB-2026-data.pdf#page=10)。RB51、RB64 在恩斯赫德的 4b 及沿线两座单股道站按线路条件标注，未计入逐班公开股道统计。
- 夜卧车按 IFF、SNCB 行车日数据选取图内客运区间。ES 401 / 400 经 Roosendaal、Etten-Leur。NJ 403 与 NJ 402 在 Emmerich 的停站不同，NJ 468 仅使用该日公布的东向西车次。

- **DELFI e.V. · GTFS.de · latest-free-20261226**。[长途列车](https://gtfs.de/de/feeds/de_fv/)及[区域列车](https://gtfs.de/en/feeds/de_rv/)数据依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。抽取边站坐标、ICE 79 与 Eurostar 经列日的停点及分钟，合并车站代码。长途数据里的 THA 在界面中按 Eurostar 标示。用 [Infrabel D-1](https://opendata.infrabel.be/explore/dataset/ruwe-gegevens-van-stiptheid-d-1/) 2026 年 12 月 26 日的图定到达分钟及[亚琛站列车表](https://www.bahnhof.de/downloads/schedule/Regeltafel_1.pdf)核对车号、方向与部分股道。未导入某一天的实际晚点。
- **Source SNCF · SNCF Voyageurs · 2026-12-27**。[法国交通部静态时刻数据](https://transport.data.gouv.fr/datasets/horaires-sncf)适用期至 2027 年 6 月 30 日，遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 与 [SNCF 使用说明](https://data.sncf.com/pages/licence/)。提取 35 条至少有两站入图的 TGV 记录，将卢森堡 TER 按车号、运行方向及两站分钟对应。个别两国车号不同，两种车号均可检索。项目中来自 SNCF 的改编数据库按同一 ODbL 许可提供。数据见源码包的 `src/data/sncf.json`，提取方法在 `tools/international.py`。
- 站房与城市剪影参考[亚琛市文保名录](https://geoserver.aachen.de/DenkmalDetail/Info?id=5326)、[亚琛主教座堂](https://www.aachenerdom.de/en/a-place-of-history/architecture-and-history-of-the-building/)、[里尔塔设计事务所](https://www.2portzamparc.com/projects/tour-credit-lyonnais-lille/)、[蒂永维尔市的车站介绍](https://www.thionville.fr/ma-ville/equipements/equipements/detail/gare)和[十四边形古塔博物馆](https://www.thionville.fr/tap)。建筑的位置、外观和比例均为适应沙盘而重绘。

## 整合与改编

- [Natural Earth](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) 的 1∶1000 万行政边界和河流中心线属公有领域，经过裁剪、简化和局部手绘补充。荷比卢图中，比利时、卢森堡的站码含项目自用的 B、L 前缀。站点面板保留资料坐标，沙盘中心点为给模型留出间距会有偏移。站房、桥梁、地貌和城乡尺度均为艺术化重建。
- `tools/benelux.py` 连接三个路网，`tools/south.py` 处理地理数据，`tools/almanac.py` 生成可查阅的时刻册，`tools/platforms.py` 核对股道。仅保留参考日有编号、模型范围内至少两站的客运记录，去除替代巴士和重复跨境段。跨境版有 10,828 条工作日记录和 26 条周末海滨线记录。一列车跨境、同号分段或联挂均可能影响计数。图定时刻是当地时间，跨午夜用 +1 标识。图外接续按公开记录列示，分拆、换号等情形可能只显示其中一段。
- 沙盘以这些数据为基础，压缩了时间、里程和班次密度，编组与车辆分配为美术和调度选择。施工、晚点、天气、动画、旅程推演与事件由本项目计算。数据提供方未参与制作，游戏显示不能用于真实出行或行车指挥。

## 公路与道口

- 沿线道路参考 [Natural Earth Roads](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) 公有领域的 1∶1000 万路网。`tools/road-guide.py` 筛选邻近铁路的干线、相对方位与交叉角度。道路按沙盘的站前街区、轨道和水面重新生成。路口、引桥和路牌只表示局部风貌。
- 荷兰走廊参考 Rijkswaterstaat 的 [A2](https://www.rijkswaterstaat.nl/wegen/wegenoverzicht/a2-n2) 和 [A16](https://www.rijkswaterstaat.nl/wegen/wegenoverzicht/a16)。Zaltbommel 的斜拉桥参考 [Stadskasteel Zaltbommel 馆藏说明](https://www.collectiegelderland.nl/stadskasteelzaltbommel/object/4d479873-eb46-3d64-89c7-44a9024683b2)。比利时 E40 与 HSL 2 的相对走向参考 [Infrabel 2015 年报告](https://infrabel.be/sites/default/files/generated/files/paragraph/duurzaamheidsverslag_2015_0.pdf#page=22)。
- 绿心隧道上方的乡间道口由项目选址。红灯和半幅栏杆参考 [ProRail 关于 AHOB 的介绍](https://www.prorail.nl/veiligheid/overwegen/veilig-oversteken)。道口时序和车流按游戏尺度调整。
- 开合桥参考 [Rijkswaterstaat 的 N99 Kooybrug](https://www.rijkswaterstaat.nl/nieuws/archief/2024/10/n99-voetgangers-en-bromfietsers-via-kooybrug-geen-veerpont) 和 [ProRail 的 Gouwe 铁路桥](https://www.prorail.nl/nieuws/werkzaamheden-aan-lage-gouwespoorbrug-lopen-op-schema)。河底道路参考 [荷兰水利署的水道桥目录](https://geo.rijkswaterstaat.nl/services/ogc/gdr/disk_beheerobjecten/ogc/features/v1/collections/aquaduct/items?f=text%2Fhtml) 与 [弗里斯兰省 Van Harinxmakanaal 规划](https://www.fryslan.frl/_flysystem/media/Uitvoeringsprogramma%20Van%20Harinxmakanaal.pdf#page=17)。桥型、桥址、引道和水陆交通共用的开桥时序都做了缩尺改编。
- 比德边境 Hergenrath 至 Aachen Hbf 的林区隧道参考 [Eisenbahnen in Aachen 的 Buschtunnel 资料](https://www.aachenbahn.de/seiten/buschtun.php)。双洞口、路堑、标牌与坡度按模型尺度重建。

## 广播

- 根据车站原坐标对照 [Eurostat GISCO 的 NUTS 2024](https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units/territorial-units-statistics/) 判断比利时大区，结合 [SNCB 布鲁塞尔站点目录](https://www.belgiantrain.be/fr/station-information/brussel-bruxelles) 核对双语站。游戏只存车站分类，未包含行政边界文件。Administrative boundaries: © EuroGeographics.
- 站台使用预先合成的短句、地名和结束语。跨境列车沿途停靠站和图外目的地也有对应语言的读法，每句话由同一个声音读完。车内使用合成语音或独立的现场录音。DB 的德语广播正文均由 Thorsten 合成，包括地名和延误分钟数。运营商没有为游戏专门录音或背书。汽笛、环境声和部分提示音由 Web Audio 合成。法铁四下提示是原创同音脉冲，未收录 SNCF 品牌旋律。
- NS 的[车站广播示例](https://nieuws.ns.nl/maak-kennis-met-karin-de-nieuwe-omroepstem-van-het-station/)使用「Beste reizigers, de intercity naar …」。Intercity 与 Sprinter 沿用「Dames en heren」的称呼。游戏从当前发车牌读取车种和目的地，接着说明列车是即将进站、等候发车还是晚点。广播省去发车时刻及股道。
- Piper 语音中，荷兰语和弗拉芒语使用 [Nathalie](https://huggingface.co/rhasspy/piper-voices/blob/main/nl/nl_BE/nathalie/medium/MODEL_CARD)，训练语料来自 [OHF Voice](https://github.com/OHF-Voice/voice-datasets)。[Thorsten](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD) 使用 [Thorsten Voice](https://github.com/thorstenMueller/Thorsten-Voice) 语料。以上语料的模型说明均标注 CC0。
- 法语 [SIWIS](https://huggingface.co/rhasspy/piper-voices/blob/main/fr/fr_FR/siwis/medium/MODEL_CARD) 的训练语料为 Junichi Yamagishi、Pierre-Edouard Honnet、Philip Garner、Alexandros Lazaridis（2017）的 [The SIWIS French Speech Synthesis Database](https://doi.org/10.7488/ds/1705)，University of Edinburgh，许可为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

### 铁路现场录音

共 9 份原始录音，剪成 17 个片段。表中列出作者、原作品和游戏内用途。片段经过剪辑、降噪、语速调整、音量调整、淡入淡出、重采样和 Opus 转码。各段录音单独存放，改编片段沿用下列原许可。原录音中的车次、日期和延误不用于推断游戏当前的运行情况。

| 作者与原作品 | 片段用途 | 许可 |
|---|---|---|
| finalCrystine · [Train ambience](https://freesound.org/people/finalCrystine/sounds/176248/) | 荷兰列车提示铃和 OV 卡下车提醒 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| uair01 · [ding_dong_ding.wav](https://freesound.org/people/uair01/sounds/57771/) | 鹿特丹站提示铃 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| LG · [Duisburg station announcement ding dong](https://freesound.org/people/LG/sounds/718032/) | 德国站台提示铃 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Sadiquecat · [SNCF train door opening](https://freesound.org/people/Sadiquecat/sounds/751825/) | 图卢兹列车开门声 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| lex1975 · [NS Sprinter · Rotterdam Centraal](https://freesound.org/people/lex1975/sounds/115865/) | 车内问候、下一站和进站短句、Rotterdam Centraal 两条完整报站、Delft、Den Haag Centraal | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| lex1975 · [NS Sprinter · Rotterdam Blaak](https://freesound.org/people/lex1975/sounds/115866/) | Rotterdam Blaak 的下一站预告和进站短报 | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| lex1975 · [Het volgende station is Capelle Schollevaar](https://freesound.org/people/lex1975/sounds/113805/) | NS Sprinter 驶往 Capelle Schollevaar 的整句报站 | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| pievarino · [SNCF TER Paris Nord Beauvais](https://freesound.org/people/pievarino/sounds/483628/) | TER 始发欢迎词，截去原目的地 | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| pievarino · [SNCF annonce arrêt train inopiné](https://freesound.org/people/pievarino/sounds/483629/) | SNCF 区间临停语音 | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |

最后 5 份录音中的 12 个片段仅供非商业使用，单独保存在 `src/data/voices-nc.json`。构建前设置环境变量 `POLDER_NO_NC=1` 可以从网页分包版和单文件版中排除它们。上表列出两种构建涉及的全部素材，游戏内的操作指南只列当前版本使用的录音。分发剪辑片段时请保留相应署名、许可链接和改编说明。各条切点及处理参数见 `tools/field-recordings.py` 与 `tools/pa_audio.py`。旧版演示短片保留其生成时的声音，片尾或文件元数据附有对应的署名和许可。

## 运行库

[Three.js](https://threejs.org/) r180，MIT。完整许可随单文件版一并嵌入。无法解码内置语音时，程序尝试浏览器本机同语种声音。

