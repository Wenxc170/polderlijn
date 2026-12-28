"""Read the December 24 Luxembourg ATP NeTEx edition offline.

The GTFS export and NeTEx share StopPlace numbers. The latter distinguishes
boarding sectors in a ScheduledStopPoint ID, even where GTFS maps every
train to the same stop. Only the indicated operating day is considered.
"""
from collections import defaultdict
from datetime import date
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import re
from gtfs import CACHE,DAY
from benelux import lc,lux
from international import lu_gates,aka

def active_days(root):
    day=date.fromisoformat(DAY[:4]+'-'+DAY[4:6]+'-'+DAY[6:])
    periods=set()
    for p in root.iter('UicOperatingPeriod'):
        first=date.fromisoformat(p.findtext('FromDate')[:10])
        bits=p.findtext('ValidDayBits')
        d=(day-first).days
        if 0<=d<len(bits) and bits[d]=='1':periods.add(p.get('id'))
    return {ref(a,'DayTypeRef') for a in root.iter('DayTypeAssignment')
            if a.findtext('isAvailable')=='true' and ref(a,'OperatingPeriodRef') in periods}

def ref(element,name):
    r=element.find(name)
    return r.get('ref') if r is not None else ''

def time(call,kind):
    raw=call.findtext(kind+'Time')
    if raw is None:return
    h,m,s=map(int,raw.split(':'))
    return 60*h+m+1440*int(call.findtext(kind+'DayOffset','0'))

def load():
    codes={**lc,**lu_gates}
    traits=defaultdict(set)
    trips=defaultdict(list)
    with ZipFile(CACHE/'cfl-netex.zip') as z:
        for name in z.namelist():
            if not name.startswith('CFL_CFL82/') or not name.endswith('.xml'):continue
            doc=z.read(name).decode('utf-8')
            root=ET.fromstring(re.sub(r' xmlns=".*?"','',doc))
            days=active_days(root)
            points={}
            for a in root.iter('PassengerStopAssignment'):
                place=ref(a,'StopPlaceRef').split(':')
                if len(place)<4:continue
                key=place[3].split('_')[0].zfill(12)
                st=codes.get(key)
                if not st:continue
                stop=ref(a,'ScheduledStopPointRef')
                label=stop.split('_CFL_')[-1].split(':')[0].strip().replace('-', '–')
                points[stop]=(st,label)
                if label:traits[st].add(label)
            links={p.get('id'):points.get(ref(p,'ScheduledStopPointRef')) for p in root.iter('StopPointInJourneyPattern')}
            for t in root.iter('ServiceJourney'):
                if t.findtext('TransportMode')!='rail':continue
                if not any(a.get('ref') in days for a in t.iter('DayTypeRef')):continue
                num=next((kv.findtext('Value')for kv in t.iter('KeyValue')if kv.findtext('Key')=='TripNr'),None)
                if not num or not num.isdigit():continue
                calls=[]
                for q in t.iter('TimetabledPassingTime'):
                    where=links.get(ref(q,'StopPointInJourneyPatternRef'))
                    if not where:continue
                    a,d=time(q,'Arrival'),time(q,'Departure')
                    if a is None:a=d
                    if d is None:d=a
                    if a is not None:calls.append((where[0],a,d,where[1]))
                if calls:trips[int(num)].append(calls)
    return traits,trips

def confirmed(runs,kind,number,stops):
    # SNCF has a second number for some Luxembourg TGV diagrams.
    # Disagreement in either clock field or the common stop order
    # leaves that assignment unknown. Never use a nearest-time match.
    if not any(row[0] in lux for row in stops):return {}
    key=aka.get(f'{kind} {number}',number) if kind=='TGV' else number
    if len(runs[key])!=1:return {}
    route=runs[key][0]
    shared=set(lux) & {s[0] for s in stops} & {s[0] for s in route}
    order=lambda seq:[s[0] for s in seq if s[0] in shared]
    if order(route)!=order(stops):return {}
    return {(k,a,d):label for k,a,d,label in route if k in shared}

