"""Optional offline guide generation. See SOURCES.md for Natural Earth Roads.
Run after node tools/road-index.mjs. No GIS dependency is shipped.
"""
import sys,json
sys.path.insert(0,'.cache/pa-build')
import shapefile, shapely as sh,collections,math
from shapely.geometry import LineString,Point
rows=json.load(open('.cache/rail-pa.json',encoding='utf8'))
rail={code:LineString([(x,z) for s,x,z in pts]) for code,l,pts in rows['links']}
stations=[Point(s['x'],s['z']) for s in rows['stations']]
stree=sh.STRtree(stations)
roads=[];labels=[];klass=[]
for q in shapefile.Reader('.cache/ne_10m_roads.zip').iterShapeRecords(bbox=[3.07,49.35,7.39,53.64]):
 r=q.record
 if r.type not in ('Major Highway','Secondary Highway'):continue
 lab=(r.routeraw if not r.routeraw.startswith('_') else '').strip() or r.label
 parts=list(q.shape.parts)+[len(q.shape.points)]
 for a,b in zip(parts,parts[1:]):
  if b-a<2:continue
  p=LineString([((x-5.35)*13161.6,(52.15-y)*21346.56) for x,y in q.shape.points[a:b]])
  roads.append(p);labels.append(lab);klass.append(r.type)
tree=sh.STRtree(roads)
import numpy as np
rtree=sh.STRtree(list(rail.values()))
near=[];bridges=[]
used=collections.defaultdict(list)
for k,r in rail.items():
 # Rank long adjacent alignments using directions, not just the nearest point.
 scores=collections.Counter()
 for j in tree.query(r,predicate='dwithin',distance=270):
  if not labels[j]:continue
  road=roads[j]
  for d in np.arange(148,r.length-130,85):
   a=r.interpolate(d)
   if a.distance(road)>270:continue
   i=road.project(a)
   if i<26 or road.length-i<26:continue
   b=road.interpolate(i)
   def tangent(l,d):
    a,b=l.interpolate(d-25),l.interpolate(d+25)
    return math.atan2(b.y-a.y,b.x-a.x)
   theta=tangent(r,d)
   if abs(math.cos(theta-tangent(road,i)))<.91:continue
   side=1 if (b.y-a.y)*math.cos(theta)>(b.x-a.x)*math.sin(theta) else -1
   scores[(j,side)]+=1-.6*a.distance(b)/270
 if scores:
  (j,side),n=scores.most_common(1)[0]
  if n>max(2.3,min(10,r.length/376)):near.append((k,labels[j],side))
 for j in tree.query(r,predicate='intersects'):
  road=roads[j];name=labels[j]
  if not name:continue
  for pt in sh.get_parts(r.intersection(road)):
   if pt.geom_type!='Point':continue
   d=round(r.project(pt))
   if min(d,r.length-d)<235:continue
   t=road.project(pt)
   a,b=road.interpolate(max(0,t-76)),road.interpolate(t+76)
   phi=math.atan2(b.y-a.y,b.x-a.x)
   u,v=r.interpolate(d-17),r.interpolate(d+17)
   theta=math.atan2(v.y-u.y,v.x-u.x)
   if abs(math.sin(phi-theta))<.674:continue
   if any(abs(m-d)<740 for m in used[k]):continue
   if any(pt.distance(p)<825 for p,_,_,_,_ in bridges):continue
   def point(z):return (pt.x+z*math.cos(phi),pt.y+z*math.sin(phi))
   area=LineString([point(-740),point(740)])
   if len(stree.query(area,predicate='dwithin',distance=220)):continue
   if len(rtree.query(area,predicate='dwithin',distance=60))!=1:continue
   if any(area.distance(seg)<30 for _,seg,_,_,_ in bridges):continue
   used[k].append(d);bridges.append((pt,area,k,d,(round(math.degrees(phi)),name)))
guides={k:[name,side] for k,name,side in near}
# Generalized corridors can share a road number for several hundred km.
# Use the actual local connections on the Waal and HSL 2. Where the map
# scale puts an interchange on the wrong branch, omit its numbered signs.
guides.update({'GDM–ZBM':['E25 A2',1],'BFLV–BANS':['E40 A3',-1]})
local={'WD–VTN':'','BFLV–BANS':'','RSW–DT':'A4','NMD–WC':'A73'}
crossings=collections.defaultdict(list)
for _,_,k,d,(angle,name) in bridges:crossings[k].append([d,angle,local.get(k,name)])
with open('src/data/roads.json','w',encoding='utf8') as f:
 json.dump(dict(guides=guides,crossings=crossings),f,ensure_ascii=False,separators=(',',':'))
print(len(guides),'parallel corridors,',len(bridges),'grade separation candidates')

