"""Read the two public railway GTFS feeds for the reference day.

Only scheduled train records and their original public numbers are kept.
Runtime data is precompiled; no external request or Python runs in the game.
"""
import csv
import io
import json
from collections import defaultdict, Counter
from datetime import datetime
from pathlib import Path
from zipfile import ZipFile

BASE=Path(__file__).resolve().parents[1]
CACHE=BASE/'.cache'
DAY='20270112'

def rows(z,name):
    with z.open(name+'.txt') as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw,encoding='utf-8-sig'))

def unpack(country,day=DAY):
    with ZipFile(CACHE/(country+'-gtfs.zip')) as z:
        weekday=datetime.strptime(day,'%Y%m%d').strftime('%A').lower()
        services={r['service_id'] for r in rows(z,'calendar') if r['start_date']<=day<=r['end_date'] and r[weekday]=='1'}
        for r in rows(z,'calendar_dates'):
            if r['date']!=day:continue
            if r['exception_type']=='1':services.add(r['service_id'])
            else:services.discard(r['service_id'])
        routes={r['route_id']:r for r in rows(z,'routes') if r['route_type']=='2'}
        stations={s['stop_id']:s for s in rows(z,'stops')}
        trips={r['trip_id']:r for r in rows(z,'trips') if r['service_id'] in services and r['route_id'] in routes}
        timetable=defaultdict(list)
        for r in rows(z,'stop_times'):
            if r['trip_id'] not in trips:continue
            ref=r['stop_id']
            stop=stations[ref]['parent_station'] or ref
            if stop not in stations:stop=ref
            timetable[r['trip_id']].append([int(r['stop_sequence']),stop,r['departure_time'],r['arrival_time'],r['pickup_type'],r['drop_off_type']])
        bits=[]
        seen=set()
        for k,t in trips.items():
            r=routes[t['route_id']]
            calls=sorted(timetable[k])
            for p in calls:seen.add(p[1])
            bits.append([t['trip_short_name'],r['route_short_name'],r['route_long_name'],calls,t['shape_id']])
        names={k:[s['stop_name'],round(float(s['stop_lon']),6),round(float(s['stop_lat']),6)] for k,s in stations.items() if k in seen}
        shapes=defaultdict(list)
        if country=='lu':
            ids={t['shape_id'] for t in trips.values()}
            for v in rows(z,'shapes'):
                k=v['shape_id']
                if k in ids:
                    shapes[k].append([int(v['shape_pt_sequence']),round(float(v['shape_pt_lon']),6),round(float(v['shape_pt_lat']),6)])
            shapes={k:[p[1:] for p in sorted(points)] for k,points in shapes.items()}
        print(country,day,len(bits),'trips',len(names),'stop groups',len(shapes),'shapes',len(services),'service calendars')
        return dict(stops=names,trips=bits,shapes=shapes)

def fetch(country,day=DAY):
    path=CACHE/f'{country}-{day}.json'
    if not path.exists() or path.stat().st_mtime<(CACHE/(country+'-gtfs.zip')).stat().st_mtime:
        result=unpack(country,day)
        path.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
        return result
    return json.loads(path.read_text(encoding='utf8'))

if __name__=='__main__':
    for code in ['be','lu']:
        v=fetch(code)
        print(code,Counter(k for n,k,r,s,i in v['trips']))
        print(v['trips'][0][:3],v['trips'][0][3][:2])

