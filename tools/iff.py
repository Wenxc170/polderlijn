"""Build a compact, offline Dutch pattern book from the public NDOV IFF delivery.

Source: https://data.ndovloket.nl/iff/ns-latest.zip
Recorded edition: 21/12/2026 - 11/12/2027, delivery 0018. Only the selected
pairs of trains on the reference Tuesday are needed by the model. Numbers,
stops and reference times are source data. Equipment and number of model
trainsets are art direction and model-railway operating choices.
"""
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path
from statistics import median
from zipfile import ZipFile
import json
import re

BASE = Path(__file__).resolve().parents[1]
SOURCES = BASE / '.cache'
OUTPUT = BASE / 'src' / 'data'
DAY = date(2027, 1, 12)
NL = set(json.loads((OUTPUT/'stations.json').read_text(encoding='utf-8-sig')))
MODELS = {
    'ICM': [5, 6, 8, 9, 15, 17, 19, 20, 23, 25, 36],
    'DDZ': [26, 28, 29, 32, 34],
    'VIRM': [21, 22, 27, 30, 31, 37, 39],
    'NACHT': [14], 'ICNG': [7, 18, 35, 38], 'ECD': [95], 'EUROCITY': [92],
    'ICE': [1, 2], 'EUROSTAR': [91], 'PBKA': [93],
    'SLT': [41, 44, 45, 48, 50, 54, 55, 61, 67, 69, 72, 73, 75, 77, 79, 81, 84, 85, 86, 87],
    'SNG': [42, 43, 47, 49, 51, 53, 56, 59, 60, 62, 64, 65, 66, 68, 70, 74, 78, 82],
    'FLIRT': [351, 357, 358, 361, 362], 'LINT': [312, 363], 'FLIRT3': [189],
    'GTW': [319, 320, 322, 324, 325, 370, 371, 372, 373, 374, 376, 378, 379],
    'RRA': [305, 307, 308, 309, 311], 'RR': [353, 354],
    'QBUZZ': [341, 342], 'DB': [202],
}
MODEL = {number: name for name, ids in MODELS.items() for number in ids}
# Stable headings for key scenes and for the three international links.
ORIGIN = {
    1:'ASD', 2:'ASD', 5:'GVC', 6:'GVC', 7:'RTD', 8:'SHL', 14:'UT',
    15:'GVC', 18:'AMFS', 20:'ASD', 21:'ASD', 22:'ASD', 27:'AMR', 28:'HDR',
    29:'EKZ', 31:'DDR', 32:'RTD', 35:'GVC', 36:'ZL', 42:'HLM', 49:'ZVT',
    53:'ASD', 85:'UT', 91:'ASD', 92:'RTD', 93:'ASD', 95:'LLS',
    189:'EGHM', 320:'MTBL', 325:'STD', 372:'HLGH', 373:'LW', 376:'NSCH',
}
OPERATORS = {
    '063':'Keolis RRReis', '069':'Arriva RRReis', '100':'NS', '136':'NS R-net',
    '137':'Qbuzz R-net', '154':'Arriva Blauwnet', '155':'Keolis Blauwnet',
    '202':'NS International', '500':'Arriva', '916':'DB Regio',
}
def minutes(value):
    h, m = divmod(int(value), 100)
    return h*60+m

def read_iff(include=()):
    territories=NL.union(include)
    grouped = defaultdict(list)
    with ZipFile(SOURCES/'ns-iff.zip') as src:
        def lines(name):
            return src.read(name+'.dat').decode('cp1252').splitlines()
        info = lines('delivery')[0].split(',')
        start = datetime.strptime(info[1], '%d%m%Y').date()
        idx = (DAY-start).days
        f = lines('footnote')[1:]
        valid = {int(k[1:]): s for k,s in zip(f[0::2], f[1::2])}
        assert 0 <= idx < len(valid[0]), 'Choose an operating date within the published data'
        data = src.read('timetbls.dat').decode('cp1252')
    for record in data.split('#')[1:]:
        ls = record.strip().splitlines()
        agency,number = ls[1][1:].split(',')[:2]
        number = int(number)
        key = number//100
        cls = next((l[1:5].strip() for l in ls if l.startswith('&')), '')
        if key not in MODEL or cls not in 'IC ICD ICE SPR ST S ECD ECC EST THA'.split():
            continue
        day = int(next(l[1:6] for l in ls if l.startswith('-')))
        if valid[day][idx] != '1':
            continue
        rows = [a for a in ls if a[0] in '>+.<;' and a[1:8].strip().upper() in territories]
        stops = [a for a in rows if a[0] != ';']
        if len(stops)<2:
            continue
        rows = rows[rows.index(stops[0]):rows.index(stops[-1])+1]
        path = tuple(a[1:8].strip().upper() for a in rows)
        calls = tuple(a[1:8].strip().upper() for a in stops)
        ref = [number] + [minutes(a.split(',')[-1]) for a in stops[:-1]] + [minutes(stops[-1].split(',')[1])]
        for j in range(2,len(ref)):
            if ref[j]<ref[j-1]:
                ref[j] += 1440
        assert ref[-1]-ref[1]<370
        grouped[(key,agency,cls)].append((calls, path, ref))
    return grouped

def pair_options(items):
    groups = defaultdict(list)
    for calls,path,ref in items:
        groups[calls].append((path,ref))
    used=set()
    pairs=[]
    for pattern,forward in groups.items():
        if pattern in used:
            continue
        reverse=groups.get(pattern[::-1])
        if not reverse:
            continue
        used.update((pattern,pattern[::-1]))
        pairs.append((len(forward)+len(reverse),pattern,forward,reverse))
    return sorted(pairs,reverse=True)

def profiles(n,items,pattern):
    # Select complete references, rather than splicing a number onto other calls.
    preferred = {27:2731, 8:823, 85:8501, 189:18922, 92:9222, 1:123, 95:9528}
    def score(row):
        _,ref=row
        if preferred.get(ref[0]//100)==ref[0]:
            return -1
        return abs((ref[1]+ref[-1])//2-550)
    return [q[1] for q in sorted(items,key=score)[:n]]

def book():
    selected=[]
    edges=set()
    for seq in re.findall(r"^  '[*+]?([A-Z ]+)'[,]?$",(OUTPUT/'lines.ts').read_text(encoding='utf8').split('// Control points')[0],re.M):
        seq=seq.split()
        edges.update(zip(seq,seq[1:]))
        edges.update(zip(reversed(seq),reversed(seq[:-1])))
    used=set()
    for (series,agency,cls),items in sorted(read_iff().items()):
        pairs=pair_options(items)
        if not pairs:
            continue
        which = {1:[0,1],14:[0,1],36:[0,1],70:[0,1],95:[0,2],189:[0,1],376:[1]}.get(series,[0])
        for index in which:
            count,pattern,fwd,rev=pairs[index]
            if pattern[-1]==ORIGIN.get(series):
                pattern,fwd,rev=pattern[::-1],rev,fwd
            # Represent the Arnhem and Hengelo ICE families separately.
            code=series*100+index
            if series in (1,2):
                if series==2:continue
                code=140 if 'HGL' in pattern else 120
            source=Counter([t[0] for t in fwd]+[t[0][::-1] for t in rev])
            route=source.most_common(1)[0][0]
            path=[route[0]]
            for a,b in zip(route,route[1:]):
                if {a,b}=={'EHS','EHV'}:
                    path.append('EHST')
                path.append(b)
            for a,b in zip(path,path[1:]):
                assert (a,b) in edges, (series,a,b)
            assert len(set(path))==len(path), (code,path)
            assert tuple(s for s in path if s in pattern)==pattern
            model=MODEL[series]
            duration=median([ref[-1]-ref[1] for _,ref in fwd+rev])
            sets=round(2*(duration+7)/(44 if count>=48 else 56 if count>=25 else 88))
            if series in [1,5,6,7,8,14,15,18,20,22,27,28,29,30,31,32,35,36,49,95,189]:
                sets=max(sets,2)
            if series==27:sets=10
            if series in (5,6,7,8):sets=6
            if series==14:sets=3
            if series==95:sets=3
            sets=max(1,min(sets,len(fwd),len(rev)))
            company=OPERATORS[agency]
            if cls=='EST':company='Eurostar'
            if cls=='ECC':company='NS · NMBS'
            if series==189:company='Arriva · RE18'
            category={'ECC':'EC','S':'RE','ST':'RS'}.get(cls,cls)
            if series==14:category='N'
            encoded=' '.join(k if k in pattern else k.lower() for k in path)
            f=profiles(sets,fwd,pattern)
            r=profiles(sets,rev,pattern[::-1])
            for row in f+r:
                assert row[0] not in used,(row,company,code)
                used.add(row[0])
            selected.append([code,model,sets,encoded,company,category,f,r])
    return selected

if __name__=='__main__':
    table=book()
    served=set(k for row in table for k in row[3].split() if k.isupper())
    assert NL-served=={'HRY','EHST','RTST'}, NL-served
    print(DAY,len(table),'routes;',sum(row[2] for row in table),'sets;',len(served),'served')
    print('models',sorted(set(row[1] for row in table)))
    output='[\n'+',\n'.join('  '+json.dumps(row,ensure_ascii=False,separators=(',',':')) for row in table)+'\n]\n'
    (OUTPUT/'nl.json').write_text(output,encoding='utf8')

