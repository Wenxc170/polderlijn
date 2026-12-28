"""Precompute two extra countries. See SOURCES.md for archived editions.

Run python tools/benelux.py from the repository after placing the two
published GTFS zips, three Infrabel csv exports and NS IFF in .cache.
This module is only for regeneration. The browser needs no network access.
"""
from gtfs import BASE, CACHE, DAY, fetch
from collections import defaultdict,Counter
from pathlib import Path
from math import hypot, floor, ceil
from itertools import pairwise
import re,json,csv,heapq,statistics
from zipfile import ZipFile
from datetime import datetime
from iff import read_iff
import sys

OUTPUT=BASE/'src'/'data'
def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))
def rows(name):
    return csv.DictReader(open(CACHE/f'be-{name}.csv',encoding='utf-8-sig'),delimiter=';')
def km(a,b):
    return hypot((a[0]-b[0])*70,(a[1]-b[1])*111)
def coords(pt):
    return [float(v) for v in pt['geo_point_2d'].split(',')][::-1]
def save(path,x):
    path.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')

nl=read(OUTPUT/'stations.json')
b=fetch('be')
l=fetch('lu')
weekend=fetch('be','20270116')
points={p['ptcarid']:p for p in rows('points')}
platforms=Counter(p['ptcarid'] for p in rows('platforms'))
platforms['649']=platforms.pop('650') # passenger Kortrijk shares a catalogue ID with its marshalling yard
assert len(platforms)==555
bd={k:v for k,v in {**weekend['stops'],**b['stops']}.items() if k.split(':')[-1].startswith('S88')}
ld={k:v for k,v in l['stops'].items() if k.startswith(('0001','0002'))}
pos={k:coords(points[k]) for k in platforms}
ids={k:min(pos,key=lambda a:km(v[1:],pos[a])) for k,v in bd.items()}
assert len(ids)==len(set(ids.values()))==len(platforms)
symbols={k:'B'+points[k]['symbolicname'] for k in platforms}
for k,c in symbols.items():
    if c in nl:symbols[k]='B'+c
bc={k:symbols[f] for k,f in ids.items()}
french=set('LL ATH FIL FBD FBC FCRO FCR FNG LQB LY NJE FJR ML LVR FLN FL FLJ FLGP FMS FMC FNR FNVT FAP FSG FTY FTZ GV GVO FVS FVR GWV LVRS FBCL FBCO FBCK LX FBMZ FBN FBOW FBSM'.split())
main=set('BFN BFBN BFBMZ BFBCL BFL BFGSP BFR BFNR BFCR BFSD BFM BFMS BFBNL BLK BFLV BFTY'.split())
stations={}
aliases={}
for k,row in sorted(bd.items()):
    id=ids[k];code=bc[k];p=points[id]
    names=[p['commerciallongnamedutch'],p['commerciallongnamefrench']]
    use_fr=p['symbolicname'] in french or p['commerciallongnamefrench'].startswith(('Braine-','La Louvière-','Verviers-','Comines','Glons','Archennes'))
    name=names[use_fr] or row[0]
    others=sorted({n for n in names+[row[0]] if n and n!=name})
    if others:aliases[code]=others
    rank=2 if code in main or platforms[id]>=6 else 1 if platforms[id]>=3 else 0
    stations[code]=[name,*row[1:],rank,'BE']

# Short internal display codes for CFL, keyed to the sorted public stop IDs.
lc='LCLV LDRF LTRV LKBN LMKH LWW LWT LPAR LGML LMIC LDK LETT LSC LCB LLNT LLW LME LCR LBZ LRS LWE LMAN LMRT LWB LBS LDR LSW LCPL LMAM LML LKB LBSR LOE LHOW LUX LCH LDG LHO LPFK LSWC LMB LHE LWA LBT LNZ LDIF LOB LNK LDB LDC LDU LDV LBU LES LKY LTE LLE LLM LPT LRD LBER LRU LBR LBSL LBL LSF'.split()
assert len(ld)==len(lc)==len(set(lc))==66
assert not (set(lc)&(stations.keys()|nl.keys()))
lc=dict(zip(sorted(ld),lc))
for k,c in lc.items():
    name,lon,lat=ld[k]
    name=name.split(',')[0].replace('Wecker-Gare','Wecker').replace('/','-')
    name={'LDB':'Dudelange-Burange','LBSR':'Bertrange-Strassen','LUX':'Luxembourg'}.get(c,name)
    rank=2 if c in ('LUX','LETT','LBT','LES','LRD','LPT','LTRV') else 1 if c in ('LWT','LDK','LWB','LHOW','LPFK','LKB','LME','LKBN','LBU') else 0
    stations[c]=[name,lon,lat,rank,'LU']
places={k:r[1:3] for k,r in {**nl,**stations}.items()}
names={k:r[0] for k,r in {**nl,**stations}.items()}
def nearest(pt,codes):
    return min(codes,key=lambda k:km(places[k],pt))
bc0=bc.copy()
for k,(name,x,y) in b['stops'].items():
    if k in bc:continue
    if name.endswith('(LU)'):
        code=nearest((x,y),lc.values())
        assert km([x,y],places[code])<2.6,(name,code,names[code])
        bc[k]=code
    if name=='Roosendaal (NL)':bc[k]='RSD'
for k,(name,x,y) in l['stops'].items():
    if k in lc:continue
    if 'Fronti' not in name and name.split(',')[0] in ('Gouvy','Arlon','Athus'):
        lc[k]=nearest((x,y),bc0.values())
belgian=set(bc0.values())
lux=set(stations)-belgian

def index(pt):
    return (floor(pt[0]*64),floor(pt[1]*105))
def project(p,a,b):
    vx=(b[0]-a[0])*70;vy=(b[1]-a[1])*111
    px=(p[0]-a[0])*70;py=(p[1]-a[1])*111
    d=max(.00000001,vx*vx+vy*vy)
    f=max(0,min(1,(px*vx+py*vy)/d))
    return hypot(px-vx*f,py-vy*f), f
def length(poly):
    return sum(km(a,b) for a,b in pairwise(poly))
def station(k):
    return symbols.get(k,'@'+k)
def simplify(poly,tol=.344):
    if len(poly)<3:return poly
    a,c=poly[0],poly[-1]
    err,i=max((project(pt,a,c)[0],j)for j,pt in enumerate(poly[1:-1],1))
    if err<=tol:return [a,c]
    return simplify(poly[:i+1],tol)[:-1]+simplify(poly[i:],tol)

# Construct the real Belgian point graph first. Infrabel publishes polylines
# between junctions. Insert open-line halts in order along their sections.
class Alignments:
    def __init__(self):
        self.edges=defaultdict(dict)
        self.projections=[]
        self.clips={}
        self.lu_paths={}
        self.memo={}
        self.infrabel()
        self.cfl()
        self.frontier()
        self.align()
    def edge(self,a,b,coords,mode='',power=True):
        if a==b:return
        d=max(.025,length(coords))
        if b in self.edges[a] and self.edges[a][b][0]<d:return
        self.edges[a][b]=d,mode,power,coords
        self.edges[b][a]=d,mode,power,coords[::-1]
    def infrabel(self):
        grid=defaultdict(list)
        ends=set()
        pieces=[]
        for i,row in enumerate(rows('lines')):
            a,c=row['ptcarfrom'],row['ptcarto']
            ends.update((a,c))
            poly=json.loads(row['geo_shape'])['coordinates']
            if km(coords(points[a]),poly[0])>km(coords(points[a]),poly[-1]):poly.reverse()
            power=row['ecs_voltfreq']!='Not Electrified'
            mode='*' if row['label'] in ('1','2','3','4') else '+' if row['nrtracks']=='1' else ''
            pieces.append((a,c,poly,mode,power))
            for j,(p,q) in enumerate(pairwise(poly)):
                x,y=index(p);s,t=index(q)
                for u in range(min(x,s),max(x,s)+1):
                    for v in range(min(y,t),max(y,t)+1):
                        grid[(u,v)].append((i,j,p,q))
        inside=defaultdict(list)
        for id in sorted(platforms.keys()-ends):
            p=pos[id]
            x,y=index(p)
            near=min((project(p,a,c),i,j) for u in range(x-1,x+2) for v in range(y-1,y+2)
                    for i,j,a,c in grid[(u,v)])
            (d,f),i,j=near
            inside[i].append((j+f,id))
            self.projections.append((round(d,4),symbols[id],pieces[i][0:2]))
        for i,(a,c,poly,mode,power) in enumerate(pieces):
            last=0;cur=a
            for n,id in sorted(inside[i])+[(len(poly)-1,c)]:
                piece=[coords(points[cur])]+poly[floor(last)+1:ceil(n)]+[coords(points[id])]
                self.edge(station(cur),station(id),piece,mode,power)
                cur=id;last=n
    def cfl(self):
        # GTFS shape IDs follow the platform actually used by a service.
        # The union of local trains supplies the intermediate calls on expresses.
        candidates={}
        for t in l['trips']:
            path=tuple(lc[r[1]] for r in t[3] if r[1] in lc and r[4:6]!=['1','1'])
            if len(path)<2:continue
            poly=l['shapes'][t[4]]
            idx=[min(range(len(poly)),key=lambda i:km(poly[i],places[k])) for k in path]
            if any(u>=v for u,v in pairwise(idx)):continue
            for (a,c),(i,j) in zip(pairwise(path),pairwise(idx)):
                coords=[places[a]]+poly[i+1:j]+[places[c]]
                if (a,c) not in candidates or length(coords)<length(candidates[a,c]):
                    candidates[a,c]=coords
        for (a,c),poly in sorted(candidates.items(),key=lambda pair:length(pair[1])):
            ds=length(poly)
            opt=self.path(a,c,fail=False)
            if opt and self.size(opt)<ds*1.156:continue
            mode='+' if {a,c}&set('LDK LWT LPAR LMKH LDB LDC LDV LDU LKY LTE LRU'.split()) else ''
            self.edge(a,c,poly,mode)
        self.memo.clear()
    def frontier(self):
        # North of Meer the HSL-4 and HSL-Zuid form one through high-speed
        # alignment. The Breda connecting curve rejoins it south of Prinsenbeek.
        self.edge('BDPB','@1837',[places['BDPB'],[4.721,51.582],[4.723,51.542],[4.712,51.498],coords(points['1837'])],'*')
        self.edge('BD','@1837',[places['BD'],[4.741,51.595],[4.727,51.583],[4.724,51.558],[4.712,51.498],coords(points['1837'])],'*')
        self.edge('RSD','@377',[places['RSD'],[4.452,51.537],[4.439,51.502],coords(points['377'])])
        self.edge('EDN','@1196',[places['EDN'],coords(points['1196'])])
    def size(self,path):
        return sum(self.edges[u][v][0] for u,v in pairwise(path))
    def path(self,a,c,fail=True):
        if (a,c) in self.memo:return self.memo[a,c]
        heap=[(0,a,())]
        costs={a:0}
        while heap:
            d,here,prev=heapq.heappop(heap)
            if here==c:
                result=prev+(here,)
                self.memo[a,c]=result
                self.memo[c,a]=result[::-1]
                return result
            if d>costs[here]:continue
            for nxt,(length,mode,power,geo) in self.edges[here].items():
                if nxt==a:continue
                # Prevent a shortcut through a depot or a port freight siding.
                weight=length*(.78 if mode=='*' else 1.022 if mode=='+' else 1)+(.13 if not power else 0.)
                cost=d+weight
                if cost<costs.get(nxt,1e9):
                    costs[nxt]=cost
                    heapq.heappush(heap,(cost,nxt,prev+(here,)))
        if fail:raise ValueError(('Disconnected',a,c,names.get(a),names.get(c)))
    def pathpoints(self,path):
        out=[]
        for a,c in pairwise(path):out.extend(self.edges[a][c][3][:-1])
        out.append(self.edges[path[-2]][path[-1]][3][-1])
        return out
    def segment(self,path):
        a=path[0];c=path[-1]
        if (a,c) in self.clips or (c,a) in self.clips:return
        geometry=self.pathpoints(path)
        geometry[0]=places[a];geometry[-1]=places[c]
        stats=[self.edges[u][v] for u,v in pairwise(path)]
        d=self.size(path)
        mode='+' if sum(l for l,m,_,_ in stats if m=='+')>d*.532 else ''
        if sum(l for l,m,_,_ in stats if m=='*')>d*.55:mode='*'
        if {a,c}<=set('BNDK BFN BFY BFTL BLB BD BDPB'.split()) and 'BNDK' in (a,c):mode='*'
        power=not sum(l for l,m,p,_ in stats if not p)>d*.35
        poly=simplify(geometry,.36)
        # Platform lead-ins are kept straight for one model train length.
        knots=[]
        for pt in poly[1:-1]:
            if km(pt,places[a])<.86 or km(pt,places[c])<.86 or knots and km(pt,knots[-1])<.72:continue
            knots.append([round(pt[0],5),round(pt[1],5)])
        self.clips[a,c]=[mode,power,knots]
    def align(self):
        # Infrabel models the fast and slow pairs independently, sometimes
        # without a common point until several stations beyond a shared halt.
        # Combine those parallel pairs on a model track, including the full
        # ordered set of traversed stations. They need not be passenger calls.
        def chord(a,c,*via):
            self.edge(a,c,[places[a],*via,places[c]])
        chord('BGMOL','BMHO')
        chord('BGMO','BGMOG')
        chord('BLKD','BFKS')
        chord('BFBSM','BFBN',[4.381,50.867],[4.3642,50.8681])
        chord('BFBL','BFBSM',[4.381,50.868])
        chord('BFBA','BFBD')
        chord('BFIA','BFLT')
        chord('BFGU','BFH')
        chord('BFET','BLWZ',[4.716,50.906],[4.732,50.945])
        chord('BFDR','BFSI')
        chord('BFVV','BBUDA')
        chord('BBUDA','BGHT')
        chord('BMGR','BFCH')
        chord('BFL','BMGR')
        chord('BFGSP','BFKR',[3.74,51.032])
        chord('BGVO','BGDL',[5.8794,50.5985],[5.910,50.610])
        chord('BFNZD','BFCV',[4.414,51.191])
        chord('BFDF','BFKI')
        self.memo.clear()
        # The eastward 25N cutoff bypasses the local line through Vilvoorde.
        self.dedicated=('BFM','@1347','@1355','@1354','@1352','BFSR')
        self.common={}
        for chain in [
            'BFCV BGMO BGMOG','BFKI BFDF BFWA BLNK BFM','BFDD BLKD BFKS',
            'BFBL BFBSM BLX','BFBN BFBSM BLX','BFCV BFNZD BFTF','BFBMZ BFO BFRB',
            'BLOT BFGU BFH','BFBD BFBA BFOL','BFLT BFIA BLBM BFPO BFR',
            'BFBNL BLEM BFTB','BFGSP BFKR BFML','BFDR BFSI BFRA','BFM BFIZ BGHR',
            'BFVV BFPH BFWE BFHF','BFZA BLEM BFTB','BFW BMBR BMDL BFOY BML BMGV BMRX BLPF BLT',
            'BFL BMGR BFCH','LKBN LMKH LPAR','BFBMZ BANDL BFKS BLKD','BBUDA BGHT',
            'BFVV BBUDA BGHT','BFEM BFET BLWZ','BFBN BFBCO BFBCL BFBCK BFBMZ']:
            codes=chain.split()
            for a1,x in enumerate(codes):
                for z1,z in enumerate(codes[a1+2:],a1+2):
                    self.common[x,z]=codes[a1:z1+1]
                    self.common[z,x]=self.common[x,z][::-1]
    def route(self,calls,express=False):
        seq=[calls[0]]
        for a,c in pairwise(calls):
            path=self.path(a,c)
            if express and {a,c}=={'BFM','BFBN'}:
                cutoff=self.dedicated+self.path('BFSR','BFBN')[1:]
                path=cutoff if a=='BFM' else cutoff[::-1]
            first=0
            for j,node in enumerate(path[1:],1):
                if node.startswith('@'):continue
                u=seq[-1]
                if (u,node) in self.common:
                    route=self.common[u,node]
                    for x,z in pairwise(route):
                        section=self.path(x,z)
                        if not all(k.startswith('@') for k in section[1:-1]):
                            self.edge(x,z,[places[x],places[z]])
                            section=(x,z)
                        self.segment(section)
                        seq.append(z)
                else:
                    self.segment(path[first:j+1])
                    seq.append(node)
                first=j
        return tuple(seq)

def asminutes(t):
    h,m,s=map(int,t.split(':'))
    return 60*h+m

def groups(src,cc):
    pool=defaultdict(list)
    for t in src['trips']:
        if not t[0].isnumeric():continue
        stops=[r for r in t[3] if r[1] in cc and r[4:6]!=['1','1']]
        if len(stops)<2:continue
        calls=tuple(cc[r[1]] for r in stops)
        if src is b and t[1] in ('EC','S43'):continue
        if src is weekend and 'BLZS' not in calls:continue
        if src is l and set(calls)&belgian:continue
        # A pattern is a classified sequence, never a mixture of train numbers.
        ref=[int(t[0])]+[asminutes(r[2]) for r in stops[:-1]]+[asminutes(stops[-1][3])]
        assert ref[1:]==sorted(ref[1:]),ref
        pool[t[1],calls].append(ref)
    return pool

def matching(src,cc):
    all=groups(src,cc)
    choices=[]
    for (category,seq),fw in all.items():
        if seq[0]>=seq[-1]:continue
        rev=seq[::-1]
        if category=='S1' and 'BBUDA' in seq and len(seq)==28:
            rev=tuple(k for k in rev if k not in ('BFPH','BFWE'))
        bk=all.get((category,rev))
        if not bk:continue
        choices.append((len(fw)+len(bk),category,seq,fw,bk,rev))
    return sorted(choices,reverse=True)

def local_pairs():
    seen={'BNDK'}
    for source,table in [(b,bc),(weekend,bc),(l,lc)]:
        for freq,cat,seq,fwd,bk,rev in matching(source,table):
            if freq<14 and not set(seq)-seen and source is b and cat!='S8':continue
            if freq<8 and not set(seq)-seen:continue
            if source is weekend:
                # Use the last pair with a number not reused on the Tuesday diagram.
                fwd=sorted(fwd,reverse=True)
                bk=sorted(bk,reverse=True)
            tag='LU' if source is l else 'WE' if source is weekend else 'BE'
            yield tag,cat,seq,fwd,bk,rev
            seen.update(seq)
    assert not set(stations)-seen,set(stations)-seen

def sequence_mask(path,stops):
    i=0
    result=[]
    for node in path:
        if i<len(stops) and node==stops[i]:
            result.append(node)
            i+=1
        else:result.append(node.lower())
    assert i==len(stops),(path,stops)
    return ' '.join(result)

def ns_pairs(g):
    # Keep the publicly advertised through numbers on the entire Dutch,
    # Belgian and frontier portions of the same individual train.
    match=dict(zip('NDKP ATWLB ATW BERCH MECH FBNL BRUSN BRUSC BRUSZ FVS BRESSX LUIK'.split(),
                   'BNDK BLB BFN BFCV BFM BFBNL BFBN BFBCL BFBMZ BFVS BFBX BFL'.split()))
    all={ref[0]:(tuple(match.get(k,k) for k in calls),ref)
        for trips in read_iff(match).values() for calls,path,ref in trips if calls and len(set(calls)&match.keys())}
    for num,model,size,route,operator,cat,fwd,bk in read(OUTPUT/'nl.json'):
        if num not in (9100,9200,9300,9500,9502,18900):continue
        core=tuple(route.upper().split())
        if num==18900:
            operator='Arriva · RE18 / S43'
            extension=g.route('EDN BFVS BFBX BFL'.split())[1:]
        else:
            if num==9200:
                extension=g.route('BD BNDK BLB BFN BFCV BFM BFBNL BFBN BFBCL BFBMZ'.split())[1:]
            else:
                extension=('RTB','RTZ','RTST','RLB')+g.route('BDPB BNDK BLB BFN BFCV BFM BFBN BFBCL BFBMZ'.split(),True)
        path=core+extension
        main=''
        other={}
        fronts=[all[row[0]] for row in fwd]
        backs=[all[row[0]] for row in bk]
        for calls,ref in fronts+backs:
            mask=sequence_mask(path,calls if calls[0]==path[0] else calls[::-1])
            if not main:main=mask
            if main!=mask:other[ref[0]]=mask
        yield [num,model,size,main,operator,cat,[r for _,r in fronts],[r for _,r in backs],other]

def trainsets(tag,cat,seq,path,g):
    def electrified():
        for k,n in pairwise(path):
            if not (g.clips.get((k,n)) or g.clips[n,k])[1]:
                return False
        return True
    if tag=='LU':
        if cat=='TER' or cat=='RE' and len(seq)==6:return 'TER2N','CFL · TER Fluo'
        if cat=='RE' and seq[0]=='LUX' and seq[-1]=='LWB':return 'KISS','CFL · DB'
        return ('KISS' if cat=='RE' or 'LWB' in seq or 'LDK' in seq else 'CFL2400'),'CFL'
    if 'LUX' in seq:
        if cat=='IC':return 'M6','SNCB · CFL'
        return ('KISS' if 'BMH' in seq else 'CFL2400'),'CFL · SNCB'
    if not electrified():return 'MW41','NMBS · SNCB'
    if cat=='IC':
        return ('M7' if set(seq)&{'BFBN','BFBNL','BFN','BFSD'} else 'AM96'),'NMBS · SNCB'
    if cat=='P':return 'M6','NMBS · SNCB'
    if 'RSD' in seq:return 'AM08','NMBS · S32'
    return ('AM96' if cat=='L' and len(seq)>=10 else 'AM08'),'NMBS · SNCB'

def patterns(g):
    base=list(ns_pairs(g))
    reserved={rr[0]for code,m,n,seq,o,cat,ff,bb,*_ in base for rr in ff+bb}
    for idx,(tag,cat,seq,ff,bb,rev) in enumerate(local_pairs()):
        path=g.route(seq)
        mask=sequence_mask(path,seq)
        back=sequence_mask(path,rev[::-1])
        model,operator=trainsets(tag,cat,seq,path,g)
        # In service the day lasts several real hours. The fleet is scaled
        # to the number of tracks and the duration of a round trip.
        duration=statistics.median(row[-1]-row[1] for row in ff+bb)
        sets=min(6,max(1,round(duration/32)))
        if cat=='S10' and len(seq)==28:sets=3
        if 'LUX' in seq and cat=='IC':sets=5
        if cat=='P' or tag=='WE':sets=1
        if tag=='LU':sets=min(4,max(1,round(duration/25)))
        def pick(arr):
            return sorted((r for r in arr if r[0] not in reserved),
                          key=lambda r:(abs((r[1]+r[-1])*.5-(855 if tag=='WE' else 555)),r[0]))
        fw,rv=pick(ff),pick(bb)
        count=min(len(fw),len(rv),sets)
        assert count>0,(seq,cat,tag)
        fw,rv=fw[:count],rv[:count]
        reserved.update(r[0] for r in fw+rv)
        other={row[0]:back for row in rv} if back!=mask else {}
        info=(['周末海滨线 · 1 月 16 日'] if tag=='WE' else [])
        base.append([100001+idx,model,count,mask,operator,cat,fw,rv,other,*info])
    return base

def separate():
    # The minimum model spacing leaves room for a turnout, a full-length
    # train and two sets of signals. Preserve original WGS84 independently.
    projected={k:[v[0]*68.55,v[1]*111.18] for k,v in places.items() if k in stations}
    pairs=[(u,v) for u in projected for v in projected if u<v and km(places[u],places[v])<4.8]
    for _ in range(85):
        for u,v in pairs:
            a,b=projected[u],projected[v]
            dx,dz=b[0]-a[0],b[1]-a[1]
            d=hypot(dx,dz)
            mind=1.64 if max(stations[u][3],stations[v][3])==2 else 1.48
            if d>=mind:continue
            strength=.59*(mind-d)/d
            a[0]-=dx*strength;a[1]-=dz*strength
            b[0]+=dx*strength;b[1]+=dz*strength
    return {k:[round(x/68.55,6),round(y/111.18,6)] for k,(x,y) in projected.items()
        if km(places[k],(x/68.55,y/111.18))>.002}

def scaled(point):
    x,z=point
    return [round(5.35+x/(192*68.55),6),round(52.15-z/(192*111.18),6)]

def guide(g,corrections):
    # Expand the compressed yard throats and split adjacent track beds.
    # Coordinates below are artist control points in model units (192 / km).
    # Only the model approaches change. The timetable stops keep their WGS84.
    centres={
        'BFBN':(-12990,27290),'BFBCO':(-13072,27552),'BFBCL':(-13228,27792),
        'BFBCK':(-13383,28032),'BFBMZ':(-13557,28276),'BFSR':(-12714,27019),
        'BFO':(-13815,28714),'BFOST':(-13480,28630),'BFUS':(-13475,28924),
        'BFBL':(-13180,26966),'BANDL':(-13983,28467),'BFBOW':(-13642,27819),
        'BGHZ':(-12482,26724),'BGHT':(-12135,26983),'BBUDA':(-12326,26416),
        'BFBNL':(-11253,26750),'BFM':(-11436,24164),
    }
    corrections.update({k:scaled(pt)for k,pt in centres.items()})
    laid={
        'BD BNDK':[(-7915,12025),(-8126,12456),(-8152,12986),(-8309,13880),(-8006,14167),(-8460,15779)],
        'BNDK BLB':[(-9830,17448),(-10815,18236),(-11244,18777),(-11905,18955)],
        'BFM BFSR':[(-11443,24753),(-11382,25270),(-11514,25708),(-11826,26152),(-12162,26233),(-12590,26368),(-12793,26652)],
        'BFM BFBNL':[(-11332,24759),(-11248,25201),(-11365,25821),(-11676,26345)],
        'BFWE BFM':[(-11545,24651)],
        'BFM BFWB':[(-11849,24033),(-12378,24110),(-12758,23650),(-12863,23190)],
        'BFM BFKP':[(-11989,24388)],
        'BFBNL BGHT':[(-11700,26567),(-11979,26792)],
        'BFSR BBUDA':[(-12660,26698)],
        'BFBL BFBSM':[(-13010,27032),(-12614,27301)],
        'BFBN BFBSM':[(-12717,27331)],
        'BFM BFIZ':[(-11022,24301)],
        'BFCV BGBC':[(-11805,20411),(-11479,20750)],
        'BGBC BGMO':[(-11586,20691)],
        'BFLR BFDF':[(-11164,21932)],
        'BLGD BGBD':[(-6840,24311)],
        'BFLV BLWZ':[(-8284,26646),(-8049,25734)],
        'BFET BLWZ':[(-8540,26468),(-8194,25744)],
        'BFLV BFWG':[(-8469,26595)],
        'BANS BFL':[(2451,32167),(2604,32456)],
        'BFLV BANS':[(-8285,27369),(-7960,27895),(-6490,28533),(-5677,29198),(-4969,30245),(-4624,30518),(-2484,30969),(-1308,30814),(56,30946),(557,31576),(1249,31940)],
        'BLT BLNO':[(-10070,31776),(-9796,31822)],
        'BMM BLT':[(-10170,31954)],
        'BBLL LKB':[(6413,52889),(6573,53292)],
        'BLVR BFMN':[(-15021,35546),(-14753,35275)],
        'BFCR BGJ':[(-12360,37418),(-12517,37690),(-12486,37985)],
        'BFCR BBNZ':[(-12326,37240),(-12493,37335)],
        'BFCR BFMR':[(-12237,37120)],
        'BFUGE BFGSP':[(-21234,23726)],
        'BFKR BFGSP':[(-21144,23907)],
        'BFGSP BFBMZ':[(-20863,24438),(-19642,25252),(-17453,26351),(-16383,26853),(-15035,27807),(-13933,28311)],
        'BFIH BFMS':[(-18623,35760)],
        'BFBX BFL':[(3166,32316),(3024,32606)],
        'BFRSP BFLW':[(-28221,19118)],
        'BFHI BFRSP':[(-27917,17624),(-27597,18195),(-28105,18798),(-28094,19365)],
        'BFBK BFRSP':[(-28725,18326),(-28458,18939),(-28347,19316)],
        'BLZM BFR':[(-28410,21159),(-28086,20838)],
        'BFVE BLK':[(-26916,28073),(-27085,28308)],
        'BGBL BFLR':[(-9975,21675)],
        'BFHL BLK':[(-27254,28127)],
    }
    for key,points in laid.items():
        a,c=key.split()
        if (c,a) in g.clips:a,c=c,a;points=points[::-1]
        assert (a,c) in g.clips,key
        g.clips[a,c][2]=list(map(scaled,points))
    # Several parallel single-track Infrabel rows denote separate tunnels
    # or platforms of a multiple line, not a request for single-line working.
    for pair,values in g.clips.items():
        if set(pair)<=set('BFBN BFBCO BFBCL BFBCK BFBMZ'.split()) or set(pair)=={'BFGU','BLOT'}:
            values[0]=''
        if set(pair)=={'LPAR','LMKH'}:values[0]='+'

def export():
    g=Alignments()
    routes=patterns(g)
    # Ensure every timetable reference matches the final directional call list.
    unique=set()
    for s,m,n,path,agency,cat,fw,rv,other,*info in routes:
        assert len(fw)==len(rv)==n
        for ref in fw+rv:
            route=other.get(ref[0],path).split()
            assert ref[0] not in unique and len([k for k in route if k.isupper()])==len(ref)-1
            unique.add(ref[0])
        r=path.upper().split()
        if len(set(r))!=len(r):assert cat=='S10' and r.count('BFJT')==2
    corrections=separate()
    guide(g,corrections)
    actual={**places,**corrections}
    for (a,c),row in g.clips.items():
        row[2]=[p for p in row[2] if min(km(actual[a],p),km(actual[c],p))>.92]
    links={mo+u+' '+v:[power,knots]for (u,v),(mo,power,knots) in g.clips.items()}
    save(OUTPUT/'benelux.json',dict(stations=stations,aliases=aliases,services=routes,links=links,adjust=corrections))
    print(len(stations),'stations,',len(links),'links,',len(routes),'patterns,',len(unique),'references,',len(corrections),'scale adjustments')
if __name__=='__main__':
    export()





