"""Reduce public-domain Natural Earth vectors to the southern model boundary.
Requires .cache/{admin_0_countries,rivers_europe,rivers_lake_centerlines}.zip.
The northern end of the outline uses exactly the vertices of the Dutch model.
"""
import json,re
from math import hypot
from struct import unpack_from,iter_unpack
from zipfile import ZipFile
from pathlib import Path

def geometry(src):
    with ZipFile('.cache/'+src+'.zip')as z:
        stem='ne_10m_'+src
        data=z.read(stem+'.dbf')
        shapes=z.read(stem+'.shp')
        print(stem,z.read(stem+'.VERSION.txt'))
    length,head,rowlen=unpack_from('<IHH',data,4)
    keys=[(data[i:i+11].split(b'\0')[0].decode(),data[i+16])for i in range(32,head-1,32)]
    offset=100
    for i in range(length):
        p=head+i*rowlen+1
        rec={}
        for name,n in keys:
            rec[name.lower()]=data[p:p+n].rstrip(b'\0 ').decode('utf-8',errors='replace');p+=n
        sz=unpack_from('>i',shapes,offset+4)[0]*2
        offset+=8
        minx,miny,maxx,maxy,k,n=unpack_from('<4d2I',shapes,offset+4)
        if minx<7.22 and miny<51.5 and maxx>2.3 and maxy>49.3:
            start=offset+44
            cuts=unpack_from('<'+str(k)+'I',shapes,start)+(n,)
            pts=list(iter_unpack('<2d',shapes[start+k*4:start+k*4+n*16]))
            yield rec,[pts[a:b]for a,b in zip(cuts,cuts[1:])]
        offset+=sz
be,lu=[None,None]
for r,c in geometry('admin_0_countries'):
 if r['adm0_a3']=='BEL':be=c[0]
 if r['adm0_a3']=='LUX':lu=c[0]

def thin(points,tol=.72):
    if len(points)<3:return points
    a,b=points[0],points[-1]
    dx,dy=(b[0]-a[0])*70,(b[1]-a[1])*111
    def distance(p):
        x,y=(p[0]-a[0])*70,(p[1]-a[1])*111
        f=min(1,max(0,(x*dx+y*dy)/max(.00001,dx*dx+dy*dy)))
        return hypot(x-f*dx,y-f*dy)
    d,k=max((distance(p),k)for k,p in enumerate(points[1:-1],1))
    return thin(points[:k+1],tol)[:-1]+thin(points[k:],tol) if d>tol else [a,b]
def text(points):
    return ' '.join(str(round(x,4))+','+str(round(y,4)) for x,y in points)
def edge(a,b):
    f=Path('src/data/coast.ts').read_text(encoding='utf8')
    section=f[f.index(a):f.index(b,f.index(a))+len(b)]
    return [tuple(map(float,m))for m in re.findall(r'(\d+\.\d+),(\d+\.\d+)',section)][::-1]
northern=[(3.356,51.363)]+edge('4.235,51.352','3.366,51.297')+edge('6.036,50.751','4.242,51.374')
shared=thin(be[299:400])
result={
    'belgium':text(thin(be[:6])+northern+thin(be[223:299])+shared+thin(be[400:])),
    'luxembourg':text(thin(lu[:96])+shared[::-1]),
    'northern':text(northern),
    'shared':text(shared)
}
for source in ('rivers_lake_centerlines','rivers_europe'):
    for r,c in geometry(source):
        name=r['name']
        cut={'Schelde':(3.28,4.6,50.532,51.42),'Maas':(4.8,5.8,50.077,50.76),
             'Sûre':(5.8,6.7,49.5,50),'Mosel':(6.2,6.53,49.44,49.75)}.get(name)
        if not cut:continue
        x1,x2,y1,y2=cut
        points=[(x,y) for x,y in c[0] if x1<=x<=x2 and y1<=y<=y2]
        result[name]=text(thin(points,.316))
Path('src/data/south.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')

