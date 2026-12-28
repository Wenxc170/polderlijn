"""Benelux border corridors and through-train continuations.

The German feed publishes a line but no individual long-distance train
numbers. Join by the actual Liège call and direction, then check against
the train/line pair in DB's Regeltafel Aachen Hbf (13 Dec. 2026).
The SNCF timetable sometimes uses a different commercial train number
from the local one published by ATP. Both are kept searchable.
"""
from collections import Counter,defaultdict
from zipfile import ZipFile
from gtfs import CACHE,DAY,rows
from benelux import (OUTPUT,Alignments,read,save,bc,lc,b,l,asminutes,km,simplify,names,sequence_mask,places)

gates={
 'DAH':['Aachen Hbf',6.091144,50.767838,2,'DE'],
 'DAW':['Aachen West',6.070715,50.78036,1,'DE'],
 'DHZ':['Herzogenrath',6.094486,50.870914,1,'DE'],
 'DELT':['Emmerich-Elten',6.15416,51.87433,0,'DE'],
 'DEMM':['Emmerich',6.254951,51.8338,1,'DE'],
 'DGR':['Gronau (Westf)',7.022436,52.21511,1,'DE'],
 'DBH':['Bad Bentheim',7.158737,52.30953,1,'DE'],
 'DKN':['Kaldenkirchen',6.204322,51.325764,1,'DE'],
 'FLE':['Lille Europe',3.075721,50.639400,2,'FR'],
 'FTH':['Thionville',6.168582,49.353965,2,'FR'],
 'FHG':['Hettange-Grande',6.156759,49.407685,0,'FR'],
}
assert not gates.keys()&names.keys()
ns_gates=dict(AHBF='DAH',AW='DAW',HZ='DHZ',EL='DELT',EM='DEMM',G='DGR',BH='DBH',KN='DKN',LILLEE='FLE')
be_gates={'nmbssncb:s-aachenhbfde':'DAH','nmbssncb:s-aixlachapelleouest':'DAW','nmbssncb:s-herzogenrath':'DHZ'}
lu_gates={'000400000098':'FTH','000400000024':'FHG'}
fc={'Thionville':'FTH','Luxembourg':'LUX','Lille Europe':'FLE','Bruxelles Midi':'BFBMZ'}
gc={'Aachen Hbf':'DAH','Liège-Guillemins':'BFL','Leuven':'BFLV','Bruxelles-Nord':'BFBN','Bruxelles Midi':'BFBMZ',
    'Brussels Airport - Zaventem':'BFBNL','Antwerpen Centraal':'BFN'}
through={}
aka={}
def note(kind,number,allstops,record):
    # Keep supplementary information distinct from the playable portion.
    if not record:return
    first=next((i for i,c in enumerate(allstops) if c[0]==record[0][0]),-1)
    last=max((i for i,c in enumerate(allstops) if c[0]==record[-1][0]),default=-1)
    if first<0 or last<0:return
    before=allstops[:first]
    after=allstops[last+1:]
    if not before and not after:return
    key=kind+' '+str(number)
    if key in through:
        left,right,origin,destination=through[key]
        # E.g. the Wien portion splits from NJ 421 at Koblenz and
        # changes number. Follow the portion that retains this number.
        if (origin,destination)!=(record[0][0],record[-1][0]) or len(before)+len(after)<=len(left)+len(right):return
    through[key]=(before,after,record[0][0],record[-1][0])

def itinerary(kind,number,full,record):
    note(kind,number,[(code,a,d) for code,a,d,*_ in full],record)

# DB InfraGO regular departure sheets valid from 13 Dec 2026.
# All 64 RE18 services listed at Aachen West and Herzogenrath.
def aachen_platform(number,kind,station):
    if station!='DAH':
        if kind!='RE' or number%100 not in (*range(9,63),65,66,69,70,73,74,77,78,81,82) or number//100!=189:return ''
        return ('1' if number%2 else '2') if station=='DAW' else ('2' if number%2 else '3')
    if kind=='RE' and number==18982:return '7'
    if kind=='NJ' and number==468:return '8'   # Wed 08:06 after Tue departure
    if kind=='ICE' and number==310:return '9'  # weekday, not the weekend track 6
    if kind=='RE' and number in range(18910,18953,2):
        return '6' if number==18912 else '7' if number==18952 else '1'
    if kind=='RE' and number in {18954,18956,18958,18960,18962,18966,18970,18974,18978}:return '1'
    if kind=='ICE' and number==312:return '6'
    if kind=='ICE' and number==311:return '8'
    if kind=='ICE' and (10<=number<=19 or 313<=number<=319):return '9'
    if kind=='EST' and number in {9423,9426,9435,9450,9459,9474}:return '9'
    return ''

def service_date(z):
    active=set()
    if 'calendar.txt' in z.namelist():
        for v in rows(z,'calendar'):
            if v['start_date']<=DAY<=v['end_date'] and v['tuesday']=='1':active.add(v['service_id'])
    for v in rows(z,'calendar_dates'):
        if v['date']==DAY:(active.add if v['exception_type']=='1' else active.discard)(v['service_id'])
    return active

def from_feed(tag):
    with ZipFile(CACHE/('de-fv.zip' if tag=='DE' else 'fr-gtfs.zip')) as z:
        active=service_date(z)
        routes={q['route_id']:q['route_short_name'] for q in rows(z,'routes') if q['route_type']=='2'}
        names={q['stop_id']:q['stop_name'] for q in rows(z,'stops')}
        trips={r['trip_id']:r for r in rows(z,'trips') if r['route_id'] in routes and r['service_id'] in active}
        calls=defaultdict(list)
        for v in rows(z,'stop_times'):
            t=v['trip_id']
            if t not in trips:continue
            name=names[v['stop_id']]
            if '(Gr)' in name or v.get('pickup_type')==v.get('drop_off_type')=='1':continue
            rule=(v.get('pickup_type')=='1')+2*(v.get('drop_off_type')=='1')
            calls[t].append((int(v['stop_sequence']),name,asminutes(v['arrival_time']),asminutes(v['departure_time']),rule))
        for t,seq in calls.items():
            row=trips[t]
            yield routes[row['route_id']],row.get('trip_headsign',''),[a[1:] for a in sorted(seq)]

def db():
    # Infrabel D-1, 26 Dec 2026, Liège-Guillemins. Only passenger train
    # numbers & planned arrival minutes. Daily archive is overwritten.
    # Include 9435 from the Tuesday schedule (not operated on Saturday).
    lookup={428:11,465:312,523:18,551:13,586:9426,643:316,671:15,729:9423,
        736:311,763:16,791:315,826:9450,849:9435,883:314,911:17,938:310,
        1003:14,1031:317,1066:9474,1089:9459,1123:12,1151:19,1216:313,
        1243:10,1271:319,1363:318}
    given=set()
    for line,_,seq in from_feed('DE'):
        if line not in ('ICE 79','THA'):continue
        if 'Liège-Guillemins' not in [s[0] for s in seq]:continue
        arr=next(a for name,a,_,_ in seq if name=='Liège-Guillemins')
        number=lookup[arr]
        kind='ICE' if line=='ICE 79' else 'EST'
        assert (kind=='ICE')==(number<400)
        assert number not in given
        given.add(number)
        allstops=[(gc.get(s,s),a,d,r)for s,a,d,r in seq]
        stops=[q for q in allstops if q[0] in gc.values()]
        itinerary(kind,number,allstops,stops)
        yield 'DE','DB Fernverkehr' if line=='ICE 79' else 'Eurostar',kind,number,stops
    assert given==set(range(10,20))|set(range(310,320))|{9423,9426,9435,9450,9459,9474},given

def sncf():
    local={};regional={};subset=[]
    for no,kind,_,rr,_ in l['trips']:
        if kind=='TGV':local[rr[0][1],asminutes(rr[0][2])]=int(no)
        if kind=='TER':
            stops=[((lc|lu_gates)[s],asminutes(a),asminutes(d))for _,s,d,a,*_ in rr if s in lc or s in lu_gates]
            if len(stops)>=2:regional[int(no)]=stops
    for line,head,seq in from_feed('FR'):
        if not head.isdigit() or not (1000<=int(head)<=99999):continue
        if not any(s[0] in ('Luxembourg','Bruxelles Midi')for s in seq):continue
        full=[(fc.get(s,s),a,d,r)for s,a,d,r in seq]
        stops=[q for q in full if q[0] in fc.values()]
        if len(stops)<2:continue
        number=int(head)
        if number>=10000:
            # ATP and SNCF sometimes use adjacent numbers and round
            # seconds differently. Require both the direction and two
            # independent matching times at Luxembourg and Thionville.
            if {stops[0][0],stops[-1][0]}!={'FTH','LUX'}:continue
            shared=[v for v in (number,number-1,number+1) if v in regional
                and all(stops[i][0]==regional[v][i][0] and abs(stops[i][j]-regional[v][i][j])<=1 for i,j in ((0,2),(-1,1)))]
            if len(shared)==1:
                local_no=shared[0]
                if local_no!=number:aka['TER '+str(local_no)]=number
                itinerary('TER',local_no,full,stops)
                subset.append([line,number,local_no,seq])
            continue
        if 'LUX' in (stops[0][0],stops[-1][0]):
            point='000400000098' if stops[0][0]=='FTH' else next(k for k,s in lc.items()if s=='LUX')
            other=next((local[point,stops[0][2]+dt]for dt in (0,-1,1) if (point,stops[0][2]+dt) in local),None)
            if other and number!=other:aka['TGV '+str(number)]=other
        itinerary('TGV',number,full,stops)
        subset.append(['TGV',number,aka.get('TGV '+str(number)),seq])
        yield 'FR','SNCF Voyageurs','TGV',number,stops
    save(OUTPUT/'sncf.json',dict(source='SNCF 2026-12-27',license='ODbL 1.0',day=DAY,
         fields=['line','number','localNumber','stops [name, arrival min, departure min, 1 alight only / 2 board only]'],
         stations={key:row[:3]for key,row in gates.items()if row[4]=='FR'},trips=subset))

# Additional links are modelled on the same scale as their parent country.
# Bypass lines HSL 1 / 3 use the original Infrabel joins, including the
# double-back of the reference polyline outside Halle which is clipped here.
def geography():
    g=Alignments()
    geo={**places,**{k:q[1:3]for k,q in gates.items()}}
    links={}
    def segment(key,points=(),motor=True):
        a,c=key.lstrip('*+').split()
        shape=[[round(x,5),round(y,5)]for x,y in points if min(km([x,y],geo[a]),km([x,y],geo[c]))>.94]
        links[key]=[motor,shape]
    hsl=g.pathpoints(g.path('BFH','@373'))
    hsl=[pt for pt in hsl if pt[1]<50.73]
    segment('*BFH FLE',simplify(hsl,.49)+[[3.2031,50.5652],[3.1695,50.5754],[3.1303,50.612],[3.0934,50.6325]])
    segment('*BFCH BREG',simplify(g.pathpoints(g.path('BFCH','BREG')),.46))
    # Keep two converging paths distinguishable at model scale. HSL 3
    # approaches Hergenrath parallel to L37 until the actual points.
    links['*BFCH BREG'][1][-2:]=[[6.05036,50.68244],[6.04593,50.70921]]
    segment('BREG DAH',[[6.0414,50.719],[6.0528,50.746],[6.0731,50.7628]])
    segment('DAH DAW',[[6.065,50.7696]])
    segment('DAW DHZ',[[6.0663,50.8134],[6.0791,50.8401]])
    segment('+DHZ EGHM',[[6.0816,50.8817]])
    segment('ZV DELT',[[6.1094,51.9131],[6.136,51.9]])
    segment('DELT DEMM',[[6.1893,51.8596],[6.2124,51.845]])
    segment('+GBR DGR',[],False)
    segment('ODZ DBH',[[6.9949,52.3045],[7.045,52.31]])
    segment('+VL DKN',[[6.1862,51.3536]])
    trip=next(t for t in l['trips'] if t[1]=='TER' and t[3][0][1]=='000400000098'
       and any(row[1]=='000400000024'for row in t[3]) and any(lc.get(row[1])=='LBT'for row in t[3]))
    shape=l['shapes'][trip[-1]]
    idx=[min(range(len(shape)),key=lambda i:km(shape[i],geo[st])) for st in ('FTH','FHG','LBT')]
    for key,i,j in [('LBT FHG',idx[1],idx[2]),('FHG FTH',idx[0],idx[1])]:
        segment(key,simplify(shape[i:j+1][::-1],.32))
    return links

def compile_diagrams(records):
    base=read(OUTPUT/'benelux.json')
    table={row[0]:row for row in read(OUTPUT/'nl.json')+base['services']}
    added=[]
    directions={(kind,no):calls for src,op,kind,no,calls in records if src!='WE'}
    def service(id,model,route,company,cat,forward,back):
        path=route.upper().split()
        mask=None
        replacements={}
        def diagram(no,reverse):
            nonlocal mask
            seq=directions[cat,no]
            stations=[r[0]for r in seq]
            if reverse:stations.reverse()
            assert stations[0]==path[0]and stations[-1]==path[-1],(id,no,stations,path)
            order=sequence_mask(path,stations)
            if not mask:mask=order
            if mask!=order:replacements[no]=order
            return [no]+[s[2]for s in seq[:-1]]+[seq[-1][1]]
        fwd=[diagram(n,False)for n in forward]
        rev=[diagram(n,True)for n in back]
        assert len(fwd)==len(rev) or not rev and model=='NIGHTJET'
        added.append([id,model,len(fwd),mask,company,cat,fwd,rev,replacements])
    def stretch(id,before='',after='',operator=None):
        _,model,size,path,old,cat,fw,bw,*_=table[id]
        service(id,model,before+' '+path+' '+after,operator or old,cat,[q[0]for q in fw],[q[0]for q in bw])
    def path(k):
        return table[k][3].upper()
    stretch(140,after='HGLO ODZ DBH',operator='NS International · DB')
    stretch(120,operator='NS International · DB')
    stretch(18900,before='DAH DAW DHZ')
    stretch(18901,before='DAH DAW DHZ')
    stretch(100069,after='DAH')
    stretch(100098,before='FTH FHG',operator='CFL · SNCF TER Fluo')
    stretch(100099,before='FTH FHG',operator='CFL · SNCF TER Fluo')
    service(20200,'DB','ES ESE GBR DGR','DB Regio · RB51','RS',[20261],[20260])
    service(102064,'DB','ES ESE GBR DGR','DB Regio · RB64','RS',[20211],[20206])
    service(102013,'DBRE','VL DKN','DB Regio · RE13','RE',[20061],[20060])
    service(102019,'VIAS','AH AHP WTV DVN ZV DELT DEMM','VIAS · RE19','RS',[20009],[20008])
    service(102061,'EUROBAHN','HGL HGLO ODZ DBH','Eurobahn · RB61','RS',[20359],[20358])
    # Reuse the Belgian airport route and HSL-2 plus the new HSL 3.
    join=' BFLV BANS BFL BMGR BFCH BREG DAH'
    express='BFBMZ BFBCK BFBCL BFBCO BFBN BFSR BGHZ BFDG BFZA BLEM BFTB BMRP BFEM BFET'+join
    service(102079,'ICE',express,'DB Fernverkehr · ICE 79','ICE',[11,15,17],[18,16,12])
    service(102310,'ICE','BFN BFCV BGMO BGMOG BMHO BFKI BFDF BFWA BLNK BFM BFBNL BLEM BFTB BMRP BFEM BFET'+join,
            'DB Fernverkehr · ICE','ICE',[311],[312])
    service(109400,'PBKA',express,'Eurostar','EST',[9435],[9426])
    # Existing Amsterdam–London units now run as far as Lille Europe.
    france=' BFO BFRB BLOT BFGU BFH'
    service(9100,'EUROSTAR',path(9100)+france+' FLE','Eurostar','EST',[9133],[9126])
    service(9300,'PBKA',path(9300),'Eurostar','EST',[9328,9316],[9303,9321])
    service(9200,'EUROCITY',path(9200),'NS · NMBS','EC',[9222,9230],[9229,9225])
    service(109800,'TGV','BFBMZ'+france+' FLE','SNCF Voyageurs · TGV INOUI','TGV',[9810,9812],[9809,9852])
    service(102800,'TGV2N','LUX LHOW LBER LBT FHG FTH','SNCF Voyageurs · TGV INOUI','TGV',[2864],[2801])
    service(100250,'OUIGO','BFBMZ'+france+' BFLB BFTZ BFNY BFBC BFSG BFFV BFYP BFJR BFIU BFIH BFMS',
            'SNCB · SNCF · OUIGO','OTC',[50],[63])
    # IFF pass points for ES 401/400 specify Roosendaal and Etten-Leur
    # (the classic lines 12/12A, not the Breda branch of HSL Zuid).
    antwerp=path(9300).split(' BFN ')[1].split()[::-1]
    essen=path(100040).split(' BFN ')[1]
    service(100401,'SLEEPER',' '.join(antwerp)+' BFN '+essen+' ETN BD GZ TBR TBU TB OT BTL BET EHS EHST EHV',
            'European Sleeper','ES',[401],[400])
    service(100421,'NIGHTJET',path(120),'ÖBB · NS International','NJ',[421],[420])
    # Nightjet 403 calls at Emmerich. The incoming 402 has no platform
    # stop there, and the dated Belgian timetable only shows the inbound 468.
    service(100403,'NIGHTJET',path(120)+' AHP WTV DVN ZV DELT DEMM','ÖBB · SBB · NS International','NJ',[403],[])
    service(100402,'NIGHTJET',' '.join(path(120).split()[::-1]),'ÖBB · SBB · NS International','NJ',[402],[])
    verviers='BFBMZ '+path(100054).split('BFBMZ ')[1].split(' BREP')[0]+' BREG DAH'
    service(100468,'NIGHTJET',' '.join(verviers.split()[::-1]),'ÖBB · NMBS','NJ',[468],[])
    return added

def cropped(services,records):
    # The smaller exhibition retains the passenger calls on Dutch soil.
    # Use the arrival at the last remaining station, not its departure.
    included=set(read(OUTPUT/'stations.json'))
    paths={(kind,no):[s for s in stops if s[0] in included]for src,_,kind,no,stops in records if src=='NL'}
    for num,model,fleet,path,op,cat,fw,bw,*_ in services:
        if num not in (20200,102019,102061,102064,100401,100421,100402,100403):continue
        def segment(ref):
            seq=paths[cat,ref[0]]
            return [ref[0]]+[s[2] for s in seq[:-1]]+[seq[-1][1]]
        mask=' '.join(k for k in path.split() if k.upper() in included)
        if num==100403:mask=mask[:mask.index(' AH')+3]
        if num==100401:mask=mask[mask.index('BD '):]
        yield [num,model,fleet,mask,op,cat,list(map(segment,fw)),list(map(segment,bw))]

def export(records):
    # Keep plain, deterministic JSON data. No network is needed to play.
    services=compile_diagrams(records)
    links=geography()
    inventory={**names,**{k:r[0]for k,r in gates.items()}}
    lookup={}
    def code(s):return lookup.setdefault(s,len(lookup))
    through_data={k:[data[2],data[3],*[[[code(st),a,d] for st,a,d in ext] for ext in data[:2]]] for k,data in through.items()}
    save(OUTPUT/'gateways.json',dict(stations=gates,services=services,local=list(cropped(services,records)),links=links,aka=aka,
        via=through_data,names=list(lookup),crop={k:r for k,r in inventory.items() if k in gates or k in {
          'BFBMZ','BFBNL','BFBN','BFBCL','BFM','BFCV','BFN','BREG','BFL','BFVS','BFBX','BNDK','BLB'}}))
    print('through journeys',len(through_data),'outside stops',len(lookup),'gateways',len(gates),'links',len(links))

