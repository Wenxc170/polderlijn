"""Extract passenger track inventory independently from scheduled usage.
ProRail Perronwand 2 & Infrabel perronhoogten-in-stations identify track
faces. CFL counts are from DRR 2027, annexe 2A. See SOURCES.md for editions.
"""
import csv, json, re
import math
from itertools import pairwise
from collections import defaultdict,Counter
from zipfile import ZipFile
from gtfs import rows, CACHE, DAY
from benelux import bc, symbols, rows as catalogue, asminutes, lux, nl, belgian, read
from international import aachen_platform
import netex

def maintrack(label):
    return re.sub(r'(?<=\d)[ab]$','',label.split(' ')[0])
def rails(label):
    return [maintrack(t) for t in label.split(' ')[0].split('-') if t]
def sortedtracks(tracks):
    return sorted(tracks,key=lambda k:(int(k) if k.isdigit() else 100,k))

# DRR 2027 pp. 113–191. Several nodes have different counts per line.
# Do not sum the same station on intersecting tracks. Luxembourg follows
# the newer station plan of Sept 2025 (Quai 1 includes two bay tracks).
cfl={
 1:'LMKH LPAR LMIC LDK LDB LDC LDV LKY LTE LRU',
 3:'LCLV LTRV LME LKB LDG LBT LNZ LES LPT',
 4:'LETT LWB LHOW',
 5:'LRD',
}
# The set of tracks belonging to one platform structure.
islands={
 'LUX':'1,2,3 4,5 7,8 9,10 11,12 13,14',
    'SHL':'1,2 3,4 5,6',
    'FLE':'43,45 44,46',
    'FTH':'A,B C,D E,F',
    'FHG':'1 2',
    'DAH':'1 2,3 6,7 8,9',
    'DAW':'1,2',
    'DELT':'1 2',
    'DBH':'1 2,3',
}

def edge_distance(x,y,start,end):
    a,b=start
    dx,dy=end[0]-a,end[1]-b
    t=min(1,max(0,((x-a)*dx+(y-b)*dy)/max(.0001,dx*dx+dy*dy)))
    return math.hypot(x-a-dx*t,y-b-dy*t)

def infer_platforms(inventory):
    """Match measured platform faces with the original BGT surface sections.
    Group only substantial shared edges. This is a schematic, not a track plan."""
    grid=defaultdict(set)
    slabs={}
    for p in read(CACHE/'pro-perrons.json')['features']:
        rings=p['geometry']['rings']
        key=p['attributes']['OBJECTID']
        slabs[key]=rings
        xs,ys=zip(*rings[0])
        for i in range(int(min(xs)//200),int(max(xs)//200)+1):
            for j in range(int(min(ys)//200),int(max(ys)//200)+1):grid[i,j].add(key)
    contacts=defaultdict(lambda:defaultdict(Counter))
    for p in read(CACHE/'pro-walls-geo.json')['features']:
        u=p['attributes']
        k=u['STATIONSNAAM_AFKORTING'].upper()
        track=maintrack(u['DIENSTREGELPUNTSPOORNAAM'])
        for line in p['geometry']['paths']:
            for (x,y),(a,b) in pairwise(line):
                X,Y=(x+a)/2,(y+b)/2
                for r in grid[int(X//200),int(Y//200)]:
                    distance=min(edge_distance(X,Y,p1,p2) for ring in slabs[r] for p1,p2 in pairwise(ring))
                    if distance<1.25:contacts[k][track][r]+=math.hypot(a-x,b-y)
    for k in sorted(nl):
        if k in islands or k in ('VDM','CO'):continue
        edges=contacts[k]
        groups=[]
        for t in sortedtracks(inventory[k]):
            groups.append({t})
            for g in groups[:-1]:
                if any(sum((edges[t]&edges[o]).values())>=21 for o in g):
                    groups[-1].update(g)
                    g.clear()
        islands[k]=' '.join(','.join(sortedtracks(g)) for g in groups if g)

def belgian_groups(inventory):
    # Infrabel gives one row per edge. Only infer islands where every
    # published face matches, sides are explicit and all central faces
    # can be paired adjacently. Leave ambiguous station layouts blank.
    sections=defaultdict(dict)
    for row in catalogue('platforms'):
        key=symbols['649' if row['ptcarid']=='650' else row['ptcarid']]
        sections[key][row['quai']]=row['platform_type']
    for k,layout in sorted(sections.items()):
        if k in islands or k not in belgian or set(layout)!=inventory[k]:continue
        tracks=sortedtracks(layout)
        groups=[]
        while tracks:
            a=tracks.pop(0)
            if layout[a]=='Lateral':groups.append(a)
            elif tracks and layout[tracks[0]]=='Central' and a.isdigit() and tracks[0].isdigit() and int(tracks[0])==int(a)+1:
                groups.append(a+','+tracks.pop(0))
            else:break
        else:
            islands[k]=' '.join(groups)

def infrastructure():
    walls=read(CACHE/'pro-walls.json')['features']
    inventory=defaultdict(set)
    for record in walls:
        r=record['attributes']
        key=r['STATIONSNAAM_AFKORTING'].upper()
        if key in nl:inventory[key].add(maintrack(r['DIENSTREGELPUNTSPOORNAAM']))
    assert set(nl)==set(inventory)
    for r in catalogue('platforms'):
        key=symbols['649' if r['ptcarid']=='650' else r['ptcarid']]
        if r['quai']:inventory[key].add(r['quai'])
    for k in lux:
        count=next((i for i,s in cfl.items()if k in s.split()),2)
        # A provisional sequence, replaced below by the ATP numbering.
        inventory[k]=set(str(i+1)for i in range(count))
    inventory['LUX']=set(re.split('[ ,]',islands['LUX']))
    for k,value in dict(FLE='43 44 45 46',FTH='A B C D E F',FHG='1 2',
        DAH='1 2 3 6 7 8 9',DAW='1 2',DHZ='1 2 3 55',DELT='1 2',DEMM='1 2 3 4',
        DGR='1 2 3',DBH='1 2 3',DKN='1 2 3').items():
        inventory[k]=set(value.split())
    return inventory

def be_assignments():
    # Cross-operator code tables share number/stop/departure, with SNCB
    # supplying the Belgian platform of the international train when present.
    with ZipFile(CACHE/'be-gtfs.zip') as z:
        service=defaultdict(set)
        for r in rows(z,'calendar'):
            for day,dow in [(DAY,'tuesday'),('20270116','saturday')]:
                if r['start_date']<=day<=r['end_date'] and r[dow]=='1':service[r['service_id']].add(day)
        for r in rows(z,'calendar_dates'):
            if r['date'] in (DAY,'20270116'):
                (service[r['service_id']].add if r['exception_type']=='1' else service[r['service_id']].discard)(r['date'])
        routes={r['route_id'] for r in rows(z,'routes') if r['route_type']=='2'}
        trips={t['trip_id']:(int(t['trip_short_name']),service[t['service_id']])for t in rows(z,'trips')
               if t['route_id'] in routes and t['trip_short_name'].isdigit() and service[t['service_id']]}
        platforms={}
        for r in rows(z,'stops'):
            st=bc.get(r['parent_station'])
            t=r['platform_code'].replace(' ','')
            if st in belgian and re.fullmatch('[1-9][0-9]?|1bis|[A-D]',t):platforms[r['stop_id']]=(st,t)
        assigned={}
        for r in rows(z,'stop_times'):
            if r['stop_id'] not in platforms or r['trip_id'] not in trips:continue
            if r['pickup_type']==r['drop_off_type']=='1':continue
            number,days=trips[r['trip_id']]
            st,t=platforms[r['stop_id']]
            for date in days:
                key=(date!=DAY,number,st,asminutes(r['departure_time']))
                assert key not in assigned or assigned[key]==t,(key,t,assigned[key])
                assigned[key]=t
        return assigned

def plates(records,ns):
    inventory=infrastructure()
    traits,runs=netex.load()
    unknown={}
    for k in sorted(lux):
        known={maintrack(q) for q in traits[k]}
        missing=max(0,len(inventory[k])-len(known))
        gap=sortedtracks(inventory[k]-known)[:missing]
        if gap:unknown[k]=' '.join(gap)
        inventory[k]=known|set(gap)
    be=be_assignments()
    used=defaultdict(set)
    board={}
    cnt=Counter()
    for tag,company,kind,number,stops in records:
        codes=[]
        lu=netex.confirmed(runs,kind,number,stops)
        for k,a,d,r in stops:
            p=ns.get((number,k,d),'') if tag=='NL' or kind=='S32' and k=='RSD' else ''
            if not p:p=lu.get((k,a,d),'')
            if not p:p=be.get((tag=='WE',number,k,d),'')
            if k in ('DAH','DAW','DHZ') and not p:p=aachen_platform(number,kind,k)
            if p:
                used[k].update(rails(p))
                cnt['scheduled']+=1
            else:cnt['unassigned']+=1
            codes.append(p)
        board[id(stops)]=codes
    print('platforms',cnt)
    dif={k:sortedtracks(v-inventory[k]) for k,v in used.items()if v-inventory[k]}
    print('additional published numbers',dif)
    for k,extra in dif.items():
        # Infrabel geometrical track names can differ from SNCB passenger
        # numbers. Where both are complete prefer public passenger numbers.
        if k in belgian and len(used[k])>=len(inventory[k]):inventory[k]=used[k]
        else:inventory[k].update(extra)
    assert len(inventory)==1030
    assert all(inventory.values())
    infer_platforms(inventory)
    belgian_groups(inventory)
    rack={k:' '.join(sortedtracks(v)) for k,v in sorted(inventory.items())}
    # Preserve the inventory of faces and show unused tracks in the panel,
    # but do not fill them automatically in the weekday simulation.
    quiet={k:' '.join(sortedtracks(inventory[k]-used[k])) for k in sorted(inventory)
            if (k in nl or k in lux) and used[k] and inventory[k]-used[k]}
    return board,dict(rack=rack,islands=islands,quiet=quiet,unknown=unknown)

