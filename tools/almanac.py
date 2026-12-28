"""Compile a small, read-only timetable for the 12 Jan 2027 operating day.
Uses the same local IFF and GTFS inputs as the working trains. No network
access. Times stay in operating-day minutes, including hours numbered 24+.
"""
from collections import Counter,defaultdict
from datetime import datetime
from zipfile import ZipFile
import json
from platforms import plates
import international as intl

from iff import DAY,NL,OPERATORS,SOURCES,minutes
from benelux import (b,l,bc,lc,weekend,belgian,asminutes,save,read,OUTPUT)

foreign=dict(zip('NDKP ATWLB ATW BERCH MECH FBNL BRUSN BRUSC BRUSZ FVS BRESSX LUIK'.split(),
                 'BNDK BLB BFN BFCV BFM BFBNL BFBN BFBCL BFBMZ BFVS BFBX BFL'.split()))
companies={**OPERATORS,'061':'VIAS','059':'Eurobahn','211':'European Sleeper','920':'NMBS · SNCB'}
assignments={}
def iff():
    lookup={**{k:k for k in NL},**foreign,**intl.ns_gates}
    with ZipFile(SOURCES/'ns-iff.zip') as source:
        def lines(k):
            return source.read(k+'.dat').decode('cp1252').splitlines()
        f=lines('footnote')[1:]
        start=datetime.strptime(lines('delivery')[0].split(',')[1],'%d%m%Y').date()
        day=(DAY-start).days
        valid={int(k[1:]):v[day]=='1' for k,v in zip(f[0::2],f[1::2])}
        records=source.read('timetbls.dat').decode('cp1252')
        other={r.split(',')[1].strip().upper():r.split(',')[-1].strip() for r in lines('stations')[1:]}
    for record in records.split('#')[1:]:
        rows=record.strip().splitlines()
        if not valid[int(next(r[1:6]for r in rows if r.startswith('-')))]:continue
        category=next(r[1:5].strip() for r in rows if r[0]=='&')
        if category in ('BST','BSN','STO'):continue  # rail replacement buses
        services=[r[1:].split(',') for r in rows if r[0]=='%']
        calls=[r for r in rows if r[0] in '>+.<']
        scheduled={}
        passenger=0
        for r in rows:
            if r[0] in '>+.<':passenger+=1
            if r[0]!='?':continue
            a,d,date=r[1:].split(',')
            if not valid[int(date)]:continue
            assert a.strip()==d.strip()
            scheduled[passenger]=d.strip()
        restrictions=defaultdict(int)
        for rule in rows:
            if not rule.startswith(('*NIIN','*NUIT')):continue
            code,lo,hi,_=rule.split(',')
            for k in range(int(lo),int(hi)+1):restrictions[k]|=1 if code=='*NIIN' else 2
        for owner,no,_,first,last,line in services:
            # The indices refer to passenger calls, not to pass-through points.
            # A pair of numbers in one record splits at the shared call.
            line=line.strip()
            if owner=='220':continue  # RB56 via Nordhorn outside this model
            number=int(no)
            operator=companies.get(owner)
            kind={'ECC':'EC','S':'RE','ST':'RS','THA':'EST'}.get(category,category)
            if number//100==14:kind='N'
            if kind=='EST':operator='Eurostar'
            if kind=='NJ':operator='Nightjet'
            if kind=='EC':operator='NS · NMBS'
            if kind=='ICE':operator='NS International · DB'
            if line in ('RE13','RE19','RB61','RB64','RB51'):operator+=' · '+line
            if line=='RE18':operator='Arriva · RE18 / S43'
            stops=[]
            full=[]
            for i in range(int(first),int(last)+1):
                row=calls[i-1]
                key=row[1:8].strip().upper()
                col=row.split(',')
                arr,dep=minutes(col[1]),minutes(col[-1])
                if full and arr<full[-1][2]:arr+=1440
                if dep<arr:dep+=1440
                full.append((lookup.get(key,other.get(key,key)),arr,dep))
                if key not in lookup:continue
                if i in scheduled and scheduled[i]:assignments[number,lookup[key],dep]=scheduled[i]
                stops.append((lookup[key],arr,dep,restrictions[i]))
            # Keep the Dutch platform of S32 even though its service is
            # imported from SNCB. The two records are the same train.
            if len(stops)<2 or owner=='920':continue
            if not number or not any(s[0] in NL for s in stops):continue
            assert operator,(owner,number)
            intl.note(kind,number,full,stops)
            yield 'NL',operator,kind,number,stops

def records():
    seen=set()
    international=set()
    for trip in iff():
        _,_,kind,number,stops=trip
        key=(kind,number,tuple(stops))
        if key in seen:continue  # two sleeper portions run together in NL
        seen.add(key)
        if any(q[0] in belgian for q in stops):international.add(number)
        yield trip

    matched=set()
    for source,table in ((b,{**bc,**intl.be_gates}),(l,{**lc,**intl.lu_gates}),(weekend,bc)):
        for num,kind,name,rows,_ in source['trips']:
            number=int(num)
            stops=[]
            full=[]
            for seq,st,dep,arr,up,down in rows:
                if not (up==down=='1'):
                    ext=source['stops'][st][0].split(',')[0]
                    full.append((table.get(st,ext),asminutes(arr),asminutes(dep)))
                if st not in table or up==down=='1':continue
                stop=(table[st],asminutes(arr),asminutes(dep),(up=='1')+2*(down=='1'))
                stops.append(stop)
            if len(stops)<2:continue
            if source is weekend:
                if any(s[0]=='BLZS' for s in stops):
                    yield 'WE','NMBS · SNCB',kind,number,stops
            elif source is b:
                if kind in ('EC','S43'):
                    assert number in international,(num,kind,name)
                    continue
                operator='NMBS · SNCB'
                if kind=='NJ':operator='Nightjet'
                if kind=='OTC':operator='SNCB · SNCF'
                if any(st[0] in lc.values() and st[0] not in belgian for st in stops):
                    operator='SNCB · CFL' if kind in ('IC','P') else 'CFL · SNCB'
                    matched.add(number)
                intl.note(kind,number,full,stops)
                yield 'BE',operator,kind,number,stops
            else:
                if kind=='TGV':continue
                if any(st[0] in belgian for st in stops):
                    # Cross-border calls in both feeds have the same number.
                    # Prefer the longer Belgian diagram including the CFL part.
                    assert number in matched,(number,name)
                    continue
                operator='CFL'
                if any('Trier' in l['stops'][r[1]][0]for r in rows):operator='CFL · DB'
                elif kind=='TER' or any('Thionville' in l['stops'][r[1]][0]for r in rows):operator='CFL · SNCF TER Fluo'
                intl.note(kind,number,full,stops)
                yield 'LU',operator,kind,number,stops
    yield from intl.db()
    yield from intl.sncf()

alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
def fixed(n,width):
    assert 0<=n<64**width
    return ''.join(alphabet[(n>>i*6)&63] for i in reversed(range(width)))

def pack(records):
    """Two characters per stop incl. pickup/set-down rules. Runs on the
    same timetable share that pattern, followed by 3 chars for each
    number and 2 for its offset. Plain ASCII, no decoding dependencies."""
    stops=sorted({k for *_,seq in records for k,*_ in seq})
    index={k:i for i,k in enumerate(stops)}
    routes={}
    ops={}
    access={}
    patterns=defaultdict(list)
    chart,metadata=plates(records,assignments)
    values={'':0}
    symbols=alphabet+'!@#$%*+./'
    forms={}
    sheet=defaultdict(list)
    for tag,company,kind,number,calls in records:
        if kind in ('EST','NJ','ES'):
            rules={k:r for k,_,_,r in calls if r}
            if rules:access[f'{kind} {number}']=rules
        codes=''.join(fixed(3*index[k]+r,2) for k,_,_,r in calls)
        line=routes.setdefault(codes,len(routes))
        op=ops.setdefault((tag,company,kind),len(ops))
        times=[t for _,a,d,_ in calls for t in (a,d)]
        gaps=[b-a for a,b in zip(times,times[1:])]
        assert min(gaps)>=0 and max(gaps)<63*63,(number,codes,gaps)
        delta=''.join(alphabet[g] if g<63 else '_'+alphabet[g//63]+alphabet[g%63] for g in gaps)
        key=fixed(op,2)+fixed(line,2)+delta
        patterns[key].append(fixed(number,3)+fixed(times[0],2))
        form=''.join(symbols[values.setdefault(t,len(values))] for t in chart[id(calls)])
        sheet[key].append(fixed(forms.setdefault(form,len(forms)),2))
    print('track names',len(values),'assignments',len(forms))
    metadata.update(symbols=symbols,labels=list(values),forms=list(forms),sheet=[''.join(sheet[k]) for k in patterns])
    save(OUTPUT/'platforms.json',metadata)
    return dict(stops=' '.join(stops),ops=list(ops),routes=list(routes),access=access,
                runs=[k+' '+''.join(v) for k,v in patterns.items()])

def verify(trips):
    # Check every note on board against the source's date, number, ordered
    # list of public stops, departure minutes and final arrival minute.
    index=defaultdict(list)
    for tag,company,kind,number,calls in trips:index[number].append(calls)
    for mixed in (False,True):
        services=read(OUTPUT/'nl.json')
        if mixed:
            add=read(OUTPUT/'benelux.json')['services']
            gates=read(OUTPUT/'gateways.json')['services']
            services=list({r[0]:r for r in services+add+gates}.values())
        else:
            gates=read(OUTPUT/'gateways.json')['local']
            services=list({r[0]:r for r in services+gates}.values())
        missing=[];checked=0
        for series,model,n,path,op,cat,fwd,bk,*extras in services:
            masks=extras[0] if extras else {}
            for reverse,refs in enumerate((fwd,bk)):
                for number,*minutes in refs:
                    seq=masks.get(str(number),path).split()
                    seq=[k for k in seq if k==k.upper()][::(-1 if reverse else 1)]
                    data=[(name,time)for name,time in zip(seq,minutes)]
                    assert len(seq)==len(minutes),(series,number)
                    for calls in index[number]:
                        calls=[v for v in calls if mixed or v[0] in NL]
                        if calls and [(st,d if i<len(calls)-1 else a) for i,(st,a,d,_) in enumerate(calls)]==data:break
                    else:
                        missing.append([number,seq[0],seq[-1],len(seq),len(index[number])])
                    checked+=1
        print('Mixed' if mixed else 'Dutch','reference diagrams',checked,'missing',len(missing),missing[:20])
        assert not missing

if __name__=='__main__':
    data=list(records())
    print('train records',Counter(t[0]for t in data),len(data))
    intl.export(data)
    packed=pack(data)
    print('patterns',len(packed['runs']),'bytes',len(json.dumps(packed,ensure_ascii=False,separators=(',',':')).encode()))
    verify(data)
    save(OUTPUT/'almanac.json',packed)

