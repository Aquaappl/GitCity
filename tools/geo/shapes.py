from lib import *
from spec import S
import heapq,time
from collections import defaultdict
def u(p): return (np.asarray(p,float)/1000*2-1)*HALF
def rdp(p,e):
    if len(p)<3: return p
    a,b=p[0],p[-1];d=b-a;L=np.hypot(*d)
    q=p[1:-1]-a;h=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/L if L>1e-6 else np.hypot(q[:,0],q[:,1])
    i=h.argmax()
    if h[i]<e: return np.array([a,b])
    return np.vstack([rdp(p[:i+2],e)[:-1],rdp(p[i+1:],e)])
def go(c):
    t0=time.time();w=load(c);sp=S[c];s=C[c][2]
    # ---- water and hills
    order,lab,cov=pickle.load(open(f'lab_{c}.pkl','rb'))
    def comps(l):
        m=np.zeros((N,N),np.uint8)
        for j in l:
            if j<len(order): m|=(lab==order[j]).astype(np.uint8)
        return m
    def grow(m,r):
        k=int(round(r/RES));return cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1))) if k>0 else m
    T=max(38,1.1*RES/s*1000*1.5);g=T/1000*s*.72
    wat=grow(comps(sp['W']),g)
    pi=lambda p:np.round(px(u(p))).astype(np.int32)
    for ln,h in sp['L']:
        from scipy.interpolate import splprep,splev
        p=u(ln);tck,_=splprep(p.T,s=0,k=min(3,len(p)-1));q=np.array(splev(np.linspace(0,1,400),tck)).T
        cv2.polylines(wat,[np.round(px(q)*16).astype(np.int32)],False,1,int(round(2*h/RES)),cv2.LINE_8,4)
    k=int(3.2/RES);el=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1));P=k*2
    wat=cv2.morphologyEx(cv2.copyMakeBorder(wat,P,P,P,P,cv2.BORDER_REPLICATE),cv2.MORPH_CLOSE,el)[P:-P,P:-P]
    ll={'kow':[(22.6,113.9),(22.36,114.09),(22.335,114.145),(22.318,114.156),(22.302,114.156),(22.2945,114.1655),(22.2935,114.1765),(22.301,114.186),(22.307,114.192),(22.318,114.2),(22.308,114.217),(22.29,114.236),(22.28,114.262),(22.4,114.4),(22.6,114.4)],'sentosa':[(1.2585,103.812),(1.259,103.824),(1.251,103.838),(1.244,103.845),(1.24,103.84),(1.247,103.825),(1.253,103.81)]}
    for a in sp.get('A',[]):
        q=px(xy(c,*zip(*ll[a]))) if isinstance(a,str) else px(u(a));cv2.fillPoly(wat,[np.round(q).astype(np.int32)],0)
    for x,y,a,b in sp.get('isl',[]): cv2.ellipse(wat,(int(x*N/1000),int(y*N/1000)),(int(a*N/1000),int(b*N/1000)),0,0,360,0,-1)
    hil=grow(comps(sp['H']),g*.8)&(1-wat)
    def polys(m,e,amin):
        m=cv2.copyMakeBorder(m,2,2,2,2,cv2.BORDER_CONSTANT);m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)>.5).astype(np.uint8);cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);o=[]
        for q in cs:
            if cv2.contourArea(q)*RES*RES<amin: continue
            q=cv2.approxPolyDP(q,e/RES,True).reshape(-1,2)
            if len(q)>2: o.append((q-2)*RES-HALF)
        return o
    WP=polys(wat,.75,18);HP=polys(hil,2.0,120)
    # ---- graph
    cnt=defaultdict(int);pos={}
    for ids,p in w:
        for j,i in enumerate(ids): cnt[i]+=1 if 0<j<len(ids)-1 else 2;pos[i]=p[j]
    ed=[];inc=defaultdict(list)
    for ids,p in w:
        a=0
        for j in range(1,len(ids)):
            if j==len(ids)-1 or cnt[ids[j]]>1:
                q=p[a:j+1];L=np.hypot(*np.diff(q,axis=0).T).sum()
                if L>.01: e=len(ed);ed.append((ids[a],ids[j],q,L));inc[ids[a]].append(e);inc[ids[j]].append(e)
                a=j
    def dr(e,n):
        a,b,q,L=ed[e];q=q if a==n else q[::-1];d=q[min(len(q)-1,2)]-q[0];return d/(np.hypot(*d)+1e-9)
    nxt=defaultdict(dict)
    for n,l in inc.items():
        l=list(dict.fromkeys(l))
        if len(l)<2: continue
        D=[dr(e,n) for e in l];pr=sorted(((D[i]@D[j],i,j) for i in range(len(l)) for j in range(i+1,len(l))));us=set()
        for v,i,j in pr:
            if v>-.80: break
            if i in us or j in us: continue
            us|={i,j};nxt[l[i]][n]=l[j];nxt[l[j]][n]=l[i]
    seen=np.zeros(len(ed),bool);st=[]
    for e0 in range(len(ed)):
        if seen[e0]: continue
        seen[e0]=True;a,b,q,_=ed[e0];ch=[q];
        for end in (1,0):
            e,n=e0,(b if end else a)
            while True:
                f=nxt[e].get(n)
                if f is None or seen[f]: break
                seen[f]=True;x,y,r,_=ed[f];r=r if x==n else r[::-1];n=y if x==n else x;e=f
                if end: ch.append(r[1:])
                else: ch.insert(0,r[::-1][:-1])
        p=np.vstack(ch);L=np.hypot(*np.diff(p,axis=0).T).sum()
        if L>14: st.append((L,p))
    st.sort(key=lambda t:-t[0])
    # ---- freeways: follow the real network between waypoints
    par=np.zeros((N,N),np.uint8);long_=[p for L,p in st[:1500]]
    cv2.polylines(par,[np.round(px(p)*16).astype(np.int32) for p in long_],False,255,1,cv2.LINE_8,4);dens=cv2.boxFilter((par>0).astype(np.float32),-1,(5,5))
    nid=list(inc);NP=np.array([pos[i] for i in nid]);
    def near(p): return nid[int(((NP-p)**2).sum(1).argmin())]
    def cost(e):
        q=ed[e][2];m=q[len(q)//2];x,y=px(m).astype(int);v=dens[min(max(y,0),N-1),min(max(x,0),N-1)];return ed[e][3]*(1.9-min(1.2,v*3.2))
    ec={}
    def route(a,b,mid):
        best={a:0};pv={};Q=[(0,a)];lim=np.hypot(*(pos[a]-pos[b]))
        while Q:
            d,n=heapq.heappop(Q)
            if n==b: break
            if d>best[n]: continue
            for e in inc[n]:
                x,y=ed[e][0],ed[e][1];m=y if x==n else x
                if e not in ec: ec[e]=cost(e)
                nd=d+ec[e]
                if nd<best.get(m,1e9) and np.hypot(*(pos[m]-mid))<lim*.9+12: best[m]=nd;pv[m]=(n,e);heapq.heappush(Q,(nd,m))
        if b not in pv: return None
        o=[];n=b
        while n!=a: k,e=pv[n];q=ed[e][2];o.append((q if ed[e][1]==n else q[::-1])[::-1]);n=k
        return np.vstack(o)[::-1]
    HWs=[]
    for hw in sp['HW']:
        P=[u(p) for p in hw];o=[];pn=near(P[0]) 
        for a,b in zip(P[:-1],P[1:]):
            bn=near(b);r=route(pn,bn,(a+b)/2) if pn!=bn else None
            o.append(r if r is not None else np.array([pos[pn],pos[bn]]));pn=bn
        q=np.vstack(o);cl=np.hypot(*(P[0]-P[-1]))<1
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];k=np.r_[True,np.diff(d)>1e-6];q,d=q[k],d[k];n=max(6,int(d[-1]/2));t=np.linspace(0,d[-1],n);q=np.stack([np.interp(t,d,q[:,i]) for i in (0,1)],1)
        # smooth to freeway curvature
        sg=5;ker=np.exp(-.5*(np.arange(-15,16)/sg)**2);ker/=ker.sum()
        for i in (0,1):
            pad=np.r_[q[-16:-1,i],q[:,i],q[1:16,i]] if cl else np.r_[2*q[0,i]-q[15:0:-1,i],q[:,i],2*q[-1,i]-q[-2:-17:-1,i]] if n>17 else None
            if pad is not None: q[:,i]=np.convolve(pad,ker,'valid')
        q=rdp(q,.7);q=list(q)
        if not cl:
            for end in (0,-1):
                a=q[end];b=q[1 if end==0 else -2]
                if np.abs(a).max()>HALF-22: d_=(a-b)/np.hypot(*(a-b));o_=a/np.hypot(*a);d_=(d_+o_)/np.hypot(*(d_+o_));ex=[a+d_*k_ for k_ in (180,420,800)];q=(ex[::-1]+q) if end==0 else (q+ex)
        HWs.append(np.array(q))
    # ---- streets: longest continuous streets first, thinned to town scale
    sel=[];gx={} ;CELL=6
    def stamp(p,w_):
        d=np.hypot(*np.diff(p,axis=0).T);
        for i in range(len(p)-1):
            v=(p[i+1]-p[i])/(d[i]+1e-9)
            for t in np.arange(0,d[i],1.5):
                q=p[i]+v*t;gx.setdefault((int(q[0]//CELL),int(q[1]//CELL)),[]).append((q[0],q[1],v[0],v[1],w_))
    def nearsel(q,v,R_,ang):
        cx,cy=int(q[0]//CELL),int(q[1]//CELL);b=1e9;bp=None;k=int(R_//CELL)+1
        for i in range(cx-k,cx+k+1):
            for j in range(cy-k,cy+k+1):
                for x,y,a,b_,w_ in gx.get((i,j),()):
                    if ang is not None and abs(a*v[0]+b_*v[1])<ang: continue
                    D=(x-q[0])**2+(y-q[1])**2
                    if D<b: b=D;bp=(x,y)
        return b**.5,bp
    for h in HWs: stamp(np.array([p for p in h if np.abs(p).max()<HALF+60]),9)
    DM=13.2;tot=0;ntop=0
    inwat=lambda q:wat[min(max(int((q[1]+HALF)/RES),0),N-1),min(max(int((q[0]+HALF)/RES),0),N-1)]>0
    for L,p in st:
        if tot>17000 or len(sel)>460: break
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=int(d[-1]/1.5)+1;t=np.linspace(0,d[-1],n);q=np.stack([np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])],1);v=np.gradient(q,axis=0);v/=np.hypot(*v.T)[:,None]+1e-9
        ins=(np.abs(q)<285).all(1);ok=np.zeros(n,bool)
        for i in range(0,n,3):
            if ins[i]: ok[i:i+3]=nearsel(q[i],v[i],DM,.72)[0]>=DM
        i=0
        while i<n:
            if not ok[i]: i+=1;continue
            j=i
            while j<n and ok[j]: j+=1
            seg=q[i:j]
            wet=np.mean([inwat(z) for z in seg[::3]]) if len(seg) else 0
            if (j-i)*1.5>17 and wet<.6:
                seg=list(seg)
                for end in (0,-1):
                    b,bp=nearsel(seg[end],None,DM+3,None)
                    if bp and .3<b<DM+3: seg.insert(0,np.array(bp)) if end==0 else seg.append(np.array(bp))
                # drop dangling ends that stop in the water
                while len(seg)>4 and inwat(seg[0]): seg.pop(0)
                while len(seg)>4 and inwat(seg[-1]): seg.pop()
                r=rdp(np.array(seg),.55);ln=np.hypot(*np.diff(r,axis=0).T).sum()
                if ln>15:
                    w2=L>150 and ln>70 and ntop<26
                    if w2:
                        m=[nearsel(z,(r[-1]-r[0])/(np.hypot(*(r[-1]-r[0]))+1e-9),40,.7) for z in r[::2]] ;w2=not any(True for _ in ()) and sum(1 for z in r if any(k_[4]==2 for k_ in gx.get((int(z[0]//CELL),int(z[1]//CELL)),())))<len(r)*.5
                    sel.append((2 if w2 else 1,r));ntop+=w2;tot+=ln;stamp(r,2 if w2 else 1)
            i=j+1
    # ---- bridges: any street that crosses the water from bank to bank
    nb=0
    def wd(q): return inwat(q)
    for L,p in st[:9000]:
        if nb>=26: break
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=int(d[-1]/.8)+1;t=np.linspace(0,d[-1],n);q=np.stack([np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])],1)
        f=np.array([wd(z) and abs(z).max()<285 for z in q]);i=0
        while i<n:
            if not f[i]: i+=1;continue
            j=i
            while j<n and f[j]: j+=1
            ln=(j-i)*.8
            if i>0 and j<n and 2.5<ln<130:
                m=q[(i+j)//2];b,_=nearsel(m,None,24,None);hw_=nearsel(m,(q[j-1]-q[i])/(np.hypot(*(q[j-1]-q[i]))+1e-9),24,.8)[0]
                if hw_>18:
                    a_=q[max(0,i-6)];z_=q[min(n-1,j+5)];na,pa=nearsel(a_,None,30,None);nz,pz=nearsel(z_,None,30,None)
                    if pa and pz and na<26 and nz<26 and np.hypot(*(np.array(pa)-pz))>ln*.8:
                        r=rdp(np.vstack([[pa],q[max(0,i-6):min(n,j+6)],[pz]]),.5);sel.append((2 if ln>14 else 1,r));stamp(r,1);nb+=1
            i=j+1
    print(c,'bridges',nb)
    out=dict(roads=sel,hw=HWs,water=WP,hills=HP,cov=cov);pickle.dump(out,open(f'out_{c}.pkl','wb'))
    im=np.full((900,900,3),(216,232,222),np.uint8);sc=lambda p:np.round((np.asarray(p)+HALF)*1.5*8).astype(np.int32)
    cv2.fillPoly(im,[sc(p) for p in HP],(150,190,150),8,3);cv2.fillPoly(im,[sc(p) for p in WP],(200,160,90),8,3)
    for k_,r in sel: cv2.polylines(im,[sc(r)],False,(90,90,90) if k_==1 else (30,30,200),k_,cv2.LINE_AA,3)
    for h in HWs: cv2.polylines(im,[sc(h)],False,(0,140,255),4,cv2.LINE_AA,3)
    cv2.imwrite(f'r_{c}.jpg',im,[1,82]);print(c,len(ed),len(st),'roads',len(sel),'pts',sum(len(r) for _,r in sel),'len',int(tot),'water',sum(map(len,WP)),'hill',sum(map(len,HP)),round(time.time()-t0),'s',flush=True)
for c in sys.argv[1:]:
    try: go(c)
    except Exception as e: import traceback;print(c,'FAIL');traceback.print_exc()
