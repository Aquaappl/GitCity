import json,math,numpy as np,cv2,sys,os,pickle
from google.protobuf import descriptor_pb2,descriptor_pool,message_factory
fd=descriptor_pb2.FileDescriptorProto(name='p.proto',syntax='proto2')
m=fd.message_type.add(name='place');F=descriptor_pb2.FieldDescriptorProto
n=m.nested_type.add(name='node')
for i,(k,t) in enumerate([('id',F.TYPE_UINT64),('lat',F.TYPE_FLOAT),('lon',F.TYPE_FLOAT)]): n.field.add(name=k,number=i+1,type=t,label=F.LABEL_OPTIONAL)
w=m.nested_type.add(name='way');f=w.field.add(name='nodes',number=1,type=F.TYPE_UINT64,label=F.LABEL_REPEATED);f.options.packed=True
m.field.add(name='nodes',number=5,type=F.TYPE_MESSAGE,label=F.LABEL_REPEATED,type_name='.place.node')
m.field.add(name='ways',number=6,type=F.TYPE_MESSAGE,label=F.LABEL_REPEATED,type_name='.place.way')
P=descriptor_pool.DescriptorPool();P.Add(fd);Place=message_factory.GetMessageClass(P.FindMessageTypeByName('place'))
# lat, lon, units per km (final scale), half window in units
C={'tokyo':(35.685,139.753,25.7),'osaka':(34.68,135.495,28.5),'seoul':(37.547,126.99,21),'shanghai':(31.232,121.49,34.5),'hongkong':(22.298,114.172,39),'singapore':(1.292,103.852,45),'sydney':(-33.858,151.205,39),'dubai':(25.165,55.215,12.9),'cairo':(30.035,31.215,18),'rome':(41.897,12.482,45),'barcelona':(41.396,2.172,33),'paris':(48.8547,2.3376,27),'london':(51.508,-.112,25.5),'ny':(40.748,-73.986,29),'chicago':(41.882,-87.652,25.5),'la':(34.05,-118.322,9.3),'sf':(37.772,-122.44,25.5),'rio':(-22.935,-43.2,22.5)}
HALF=300
def xy(c,lat,lon):
    a,b,s=C[c];return np.stack([(np.asarray(lon)-b)*math.cos(math.radians(a))*111.32*s,-(np.asarray(lat)-a)*110.57*s],-1)
def load(c):
    p=f'cache_{c}.pkl'
    if os.path.exists(p): return pickle.load(open(p,'rb'))
    ways=[]
    for i in json.load(open('cities.json'))[c]:
        pl=Place();pl.ParseFromString(open(f'pbf/{i}.pbf','rb').read())
        ids=np.fromiter((q.id for q in pl.nodes),np.uint64);la=np.fromiter((q.lat for q in pl.nodes),np.float64);lo=np.fromiter((q.lon for q in pl.nodes),np.float64)
        pt=xy(c,la,lo);ix={int(k):j for j,k in enumerate(ids)};inn=(np.abs(pt)<HALF+15).all(1)
        for wy in pl.ways:
            q=[ix[k] for k in wy.nodes if k in ix]
            if len(q)>1 and inn[q].any(): ways.append(([int(ids[j]) for j in q],pt[q]))
    pickle.dump(ways,open(p,'wb'));return ways
RES=.4;N=int(2*HALF/RES)
def px(a): return ((np.asarray(a)+HALF)/RES)
def roadmask(ways):
    im=np.zeros((N,N),np.uint8)
    cv2.polylines(im,[np.round(px(p)*16).astype(np.int32).reshape(-1,1,2) for _,p in ways],False,255,1,cv2.LINE_8,4);return im
