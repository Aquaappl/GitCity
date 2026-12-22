from lib import *
def go(c):
    w=load(c);im=roadmask(w);s=C[c][2];d=cv2.distanceTransform(255-im,cv2.DIST_L2,5)*RES/s*1000 # metres
    small=cv2.resize(im,(N//4,N//4),interpolation=cv2.INTER_AREA)>0
    r=int(700/1000*s/(RES*4))|1;k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r*2+1,r*2+1));cov=cv2.morphologyEx(cv2.copyMakeBorder(small.astype(np.uint8),r,r,r,r,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,k)[r:-r,r:-r];cov=cv2.resize(cov,(N,N),interpolation=cv2.INTER_NEAREST)
    T=max(38,1.1*RES/s*1000*1.5);bl=((d>T)).astype(np.uint8);n,lab,st,ce=cv2.connectedComponentsWithStats(bl,connectivity=4)
    vis=np.full((N,N,3),255,np.uint8);vis[cov==0]=(225,225,225);vis[im>0]=(150,150,150)
    order=[i for i in np.argsort(-st[1:,4])[:70]+1 if st[i,4]*(RES/s)**2>.05]  # >0.05 km2
    rng=np.random.RandomState(3);txt=[]
    for j,i in enumerate(order):
        m=lab==i;vis[m]=rng.randint(90,230,3);dm=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,3);y,x=np.unravel_index(dm.argmax(),dm.shape);txt.append((j,x,y))
    vis=cv2.resize(vis,(1000,1000),interpolation=cv2.INTER_AREA)
    for j,x,y in txt: cv2.putText(vis,str(j),(int(x*1000/N)-6,int(y*1000/N)+5),0,.45,(0,0,0),1,cv2.LINE_AA)
    cv2.imwrite(f'w_{c}.jpg',vis,[1,80]);pickle.dump((order,lab.astype(np.int32),cov),open(f'lab_{c}.pkl','wb'));print(c,len(w),len(order),flush=True)
for c in sys.argv[1:] or C: go(c)
