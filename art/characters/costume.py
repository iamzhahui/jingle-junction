"""Tailored winter outfits. The cuff, boot and mitten seams hide the joints."""
from math import sin,cos,tau,pi,copysign
from kit import mesh,ball,tube,bind

# coat, shadow, scarf, main trim, trousers
dyes={
 'visitor':(0x14616b,0x123c4d,0xb22939,0xffe0a1,0x392c40),
 'nora':(0x943846,0x5a2028,0x46736a,0xffedca,0x452536),
 'mia':(0x2b426c,0x172747,0xd45629,0xffc253,0x21243c),
 'elf':(0x177356,0x123c37,0xac2435,0xffcf6c,0x693732),
 'john':(0x64432e,0x382329,0x277577,0xdaa759,0x373037),
 'santa':(0xc42c32,0x6c1424,0x55775e,0xffebcf,0x792834),
 'walker':(0x89532a,0x502927,0x214d58,0xecbe88,0x2a3342)
}
gold=0xf4ad46
cream=0xfce6c6
sole=0x241c2a
cognac=0xa55227
edge=0x502523

def tint(c,k):
    return sum(min(255,int(((c>>i)&255)*k))<<i for i in [0,8,16])

def sp(a,n):
    return copysign(abs(a)**n,a)

def loft(center,rows,col,seg=24,power=1,mat='cloth',flute=0):
    v,f,cs=[],[],[]
    for j,row in enumerate(rows):
        z,x,y,*more=row
        dx,dy=more or (0,0)
        for i in range(seg):
            a=i*tau/seg
            q=1+flute*(cos(9*a)+.28*sin(18*a))
            v.append((center[0]+dx+q*sp(cos(a),power)*x,center[1]+dy+q*sp(sin(a),power)*y,center[2]+z))
            cs.append(tint(col, (.77 if j==0 or j==len(rows)-1 else .97)+.038*cos(3*a)+.043*sin(a*7)))
            k=j*seg+i
            l=j*seg+(i+1)%seg
            if j:f.append((k-seg,l-seg,l,k))
    n=len(v)-seg
    for i in range(1,seg-1):f.extend([(0,i+1,i),(n,n+i,n+i+1)])
    mesh(v,f,cs,mat)

def ring(center,rx,ry,r,color,mat='cloth',n=24,power=1,wave=0):
    x,y,z=center
    tube([(x+rx*sp(cos(i*tau/n),power),y+ry*sp(sin(i*tau/n),power),z+wave*sin(3*i*tau/n)) for i in range(n+1)],r,color,mat,5)

def patch(x,y,z,w,h,d,c):
    loft((x,y,z),[(-h,w*.78,d*.76),(-h*.88,w*.95,d*.98),(-h*.7,w,d),(h*.73,w,d),(h*.91,w*.94,d*.96),(h,w*.75,d*.8)],c,16,.41)

def stud(x,y,z,r=.014,col=gold):
    ball((x,y,z),(r,.0065,r),col,'metal',10,6)

def buckle(x,y,z,w,h,r):
    tube([(x+a*w,y,z+b*h) for a,b in [(-.78,-1),(.78,-1),(1,-.78),(1,.78),(.78,1),(-.78,1),(-1,.78),(-1,-.78),(-.78,-1)]],r,gold,'metal',6)
    tube([(x,y,z),(x,y-.001,z+h)],r*.6,gold,'metal',5)

def flake(x,y,z,size,c):
    for i in range(6):
        a=tau*i/6
        def p(k,t=0,a=a):return (x+size*(k*cos(a)+t*sin(a)),y,z+size*(k*sin(a)-t*cos(a)))
        tube([p(.02),p(.96)],size*.053,c,'cloth',5)
        tube([p(.81,-.23),p(.56),p(.81,.23)],size*.046,c,'cloth',4)

def backpack():
    # Cognac leather satchel with convex gusset, piping, flap and hand stitching.
    patch(0,.217,.804,.178,.164,.083,edge)
    patch(0,.264,.797,.169,.154,.066,cognac)
    for s in [-1,1]:
        patch(.17*s,.24,.75,.036,.068,.055,0x743319)
        patch(.174*s,.24,.792,.039,.026,.059,0xd17a39)
        stud(.173*s,.299,.789,.009)
        tube([(s*.16,.32,.9),(s*.16,.32,.71),(s*.14,.32,.665),(s*.10,.32,.654),(0,.32,.654)],.006,edge)
    patch(0,.316,.893,.173,.065,.021,0x6d2c1c)
    patch(0,.322,.901,.175,.064,.022,0xba642c)
    for i in range(19):
        x=-.151+i*.0165
        tube([(x,.343,.851),(x+.009,.343,.851)],.0016,0xf5bb73,'cloth',4)
    for s in [-1,1]:
        x=.104*s
        patch(x,.337,.823,.021,.114,.009,0x64291b)
        patch(x,.346,.827,.015,.102,.006,0x8a4120)
        buckle(x,.354,.8,.023,.021,.005)
        stud(x,.354,.746,.006)
        stud(x,.354,.91,.009)
    patch(0,.335,.757,.055,.053,.01,edge)
    flake(0,.347,.758,.041,0xffcf6d)
    tube([(-.065,.239,.954),(-.064,.233,.995),(-.04,.232,1.018),(.04,.232,1.018),(.064,.233,.995),(.065,.239,.954)],.012,edge)
    # Rolled plaid blanket below the satchel
    ball((0,.223,.62),(.218,.069,.062),0x8c2534,seg=24)
    for side in [-1,1]:
        for dx,r,c in [(.1,.014,edge),(.134,.004,0xf6b16f),(.153,.005,0xffe1ac),(.167,.002,0xffe1ac)]:
            k=(1-(dx/.218)**2)**.5
            tube([(dx*side,.223+k*.069*cos(a*.25),.62+k*.062*sin(a*.25)) for a in range(27)],r,c,'cloth',5)
    for s in [-1,1]:
        tube([(s*x,y,z) for x,y,z in [(.142,.221,.69),(.184,.127,.72),(.19,-.025,.78),(.164,-.118,.9),(.158,-.128,1.021),(.173,-.055,1.083),(.161,.05,1.08),(.131,.15,.947)]],.024,0x733320,'cloth',9)
        buckle(s*.168,-.145,.951,.023,.022,.005)

def boots(i,s,x,kind,trim):
    bind('leg'+str(i))
    pants=dyes[kind][-1]
    loft((s*x,0,0),[(.333,.065,.066,0,-.013),(.366,.086,.087,0,-.013),(.46,.091,.095),(.56,.097,.101),(.627,.092,.088),(.65,.051,.049)],pants,16)
    bind('shin'+str(i))
    color=0x562c22 if kind in ('visitor','walker','nora') else 0x36232a
    loft((s*x,0,0),[(.103,.073,.076),(.18,.077,.081),(.305,.074,.08,0,-.008),(.353,.083,.084,0,-.013),(.396,.076,.066,0,-.015),(.42,.041,.045,0,-.016)],pants,16)
    loft((s*x,0,0),[(.109,.072,.085),(.14,.086,.098),(.18,.083,.09),(.238,.087,.093),(.262,.08,.082)],color,16)
    ring((s*x,0,.251),.08,.09,.019,trim if kind=='elf' else cream,n=18)
    ring((s*x,0,.223),.086,.093,.006,0xba7244,n=18)
    for j in range(3):
        z=.146+j*.023
        for sign in [-1,1]:
            tube([(s*x+sign*.033,-.086,z),(s*x-sign*.033,-.089,z+.02)],.0047,0xc99972,'cloth',5)
    bind('foot'+str(i))
    loft((x*s,-.044,0),[(.008,.087,.146),(.015,.094,.158),(.047,.094,.155),(.054,.09,.15)],sole,20,.68)
    ring((x*s,-.044,.048),.092,.153,.0055,0xab7044,n=20,power=.68)
    loft((x*s,-.044,0),[(.05,.089,.15),(.074,.092,.149),(.108,.086,.141),(.13,.077,.109,0,.024),(.146,.062,.084,0,.043),(.158,.049,.055,0,.045)],color,20,.72)
    tube([(x*s+.076*cos(a*pi/10),-.097-.074*sin(a*pi/10),.115-.013*sin(a*pi/10)) for a in range(11)],.0036,0xcb8656,'cloth',5)

def build(kind):
    coat,shade,scarf,trim,_=dyes[kind]
    santa=kind=='santa'
    wide=kind in ('santa','john')
    w=.30 if santa else .245 if wide else .21
    d=w*.78
    bind('spine')
    ball((0,0,1.096),(.135,.114,.16),0xad6340,'skin')
    # Slight bell flare, hem roll, waist shaping, fitted shoulders.
    loft((0,0,0),[(.51,w*.95,d*.96),(.526,w*1.04,d*1.055),(.567,w*1.064,d*1.09),(.66,w*1.02,d*1.1),(.78,w*.96,d*1.1),(.84,w*.91,d*1.056),(.941,w*.956,d*1.022),(1.01,w*.99,d*.93),(1.053,w*.87,d*.82),(1.09,.113,.104)],coat,54,flute=.018)
    ring((0,0,.543),w*1.037,d*1.047,.025 if santa else .016,cream if santa else shade,n=42)
    ring((0,0,.579),w*1.065,d*1.092,.006,trim,n=40)
    for j in range(12):
        a=tau*(j+.5)/12
        tube([((w*1.065)*cos(a+t*.062),d*1.105*sin(a+t*.062),.597+.017*(1-abs(t))) for t in [-1,0,1]],.0035,trim,'cloth',4)
    if kind=='nora':
        # Bib, flared pleated apron and knotted sash at the waist.
        v,f=[],[]
        for j in range(8):
            z=.462+.076*j
            width=[1.28,1.24,1.21,1.13,1,.94,.66,.62][j]
            for i in range(33):
                a=(i/16-1)*width
                k=(1.132-.022*j)+.034*cos(a*21)
                v.append((w*k*sin(a),-d*(k+.143)*cos(a),z+.006*sin(a*14)))
                u=j*33+i
                if i and j:f.append((u-34,u-33,u,u-1))
        mesh(v,f,cream)
        for j in [0,1,7]:tube(v[j*33:j*33+33],.008,scarf,'cloth',5)
        ring((0,0,.818),w*.99,d*1.23,.026,scarf)
        for side in [-1,1]:
            ball((side*.065,.196,.807),(.076,.029,.047),scarf,rot=(0,side*.44,0))
            tube([(0,.2,.804),(.05*side,.193,.73),(.087*side,.214,.626)],.024,scarf)
        patch(.077,-.219,.637,.068,.062,.011,0xecc195)
        flake(.077,-.234,.637,.042,0xad3840)
        for s in [-1,1]:
            stud(s*.10,-.167,.973)
    else:
        tube([(0,-d*k,z) for z,k in [(.56,1.095),(.69,1.105),(.8,1.102),(.93,1.046),(1.05,.93)]],.022,cream if santa else shade)
        for j in range(5):
            z=.631+j*.081
            stud(0,-d*(1.1-max(0,z-.8)*.37)-.022,z,.017)
        for side in [-1,1]:
            patch(side*w*.665,-.82*d,.69,.055,.058,.017,shade)
            patch(side*w*.665,-.86*d,.73,.06,.018,.016,coat)
            stud(side*w*.665,-.86*d-.023,.73,.009)
    if kind in ('santa','john','elf','mia'):
        loft((0,0,.793),[(-.035,w*1.01,d*1.135),(-.025,w*1.02,d*1.156),(.026,w*1.01,d*1.14),(.039,w*.988,d*1.116)],edge,32)
        buckle(0,-d*1.16-.012,.793,.062,.041,.009)
    if kind=='john':
        tube([(.05+.16*t/18,-d*1.15+.102*(t/18)**2,.86+.07*(1-cos(t*pi/9))*(-.5)+.036*t/18) for t in range(19)],.0055,gold,'metal')
        stud(.18,-.135,.866,.039);stud(.18,-.143,.866,.03,cream)
    if kind in ('mia','walker'):
        tube([(-w*.81,.01,1.047),(-.14,-.15,1.033),(.01,-d*1.15,.889),(.16,-.147,.75),(.208,-.091,.665)],.022,edge)
        patch(.188,-.122,.659,.107,.09,.043,cognac)
        patch(.188,-.16,.693,.108,.049,.022,edge)
        stud(.188,-.184,.659)
        if kind=='mia':
            patch(.172,-.177,.739,.067,.036,.008,cream)
            tube([(.11,-.187,.763),(.172,-.187,.727),(.233,-.187,.763)],.0037,0x9f4230)
    if kind=="visitor":
        bind("pack")
        backpack()
        bind("spine")
    # Wrapped wool collar and striped scarf tail.
    if kind!='santa':
        loft((0,0,0),[(1.003,.17,.166),(1.029,.218,.204),(1.087,.224,.207),(1.13,.204,.187),(1.151,.164,.156)],scarf,48)
        for j in range(3):
            ring((0,0,1.04+j*.037),.219-j*.006,.202-j*.004,.013,scarf,n=48,wave=.014)
        for i in range(38):
            a=tau*i/38
            tube([(.226*cos(a),.21*sin(a),1.051),(.222*cos(a+.014),.211*sin(a+.014),1.09),(.209*cos(a+.02),.195*sin(a+.02),1.119)],.0037,tint(scarf,1.21),'cloth',4)
        if kind!='john':
            patch(-.081,-.204,.953,.052,.123,.021,scarf)
            for z in [.867,.881,1.002]:
                tube([(-.13,-.226,z),(-.032,-.226,z)],.004,trim)
            for j in range(8):
                x=-.128+j*.013
                tube([(x,-.208,.842),(x-.009,-.211,.797+.012*(j%2))],.004,scarf,'cloth',4)
    else:ring((0,0,1.043),.25,.191,.043,cream)
    for i,s in enumerate([-1,1]):
        ax=w*.952
        ex=ax+.079
        wx=ex+.038
        bind('arm'+str(i))
        loft((s*ax,0,0),[(.754,.06,.059,s*.08,-.018),(.783,.081,.087,s*.077,-.018),(.835,.089,.093,s*.058,-.017),(.937,.093,.107,s*.026,-.008),(1.005,.089,.092),(1.052,.056,.068),(1.063,.018,.018)],coat,18)
        if kind=='visitor':
            ball((s*(ax+.119),-.005,.922),(.012,.066,.062),shade)
            ball((s*(ax+.128),-.005,.922),(.009,.051,.05),0xe3a04b)
        bind('fore'+str(i))
        loft((s*ex,-.018,0),[(.602,.068,.068,s*.037,-.065),(.636,.084,.082,s*.032,-.057),(.71,.081,.088,s*.016,-.029),(.779,.083,.088),(.811,.081,.084),(.85,.061,.065),(.868,.023,.028)],coat,18)
        ring((s*wx,-.081,.636),.077,.076,.019,cream if santa else shade)
        ring((s*wx,-.081,.661),.08,.078,.0055,trim)
        bind('hand'+str(i))
        glove=scarf if kind in ('visitor','elf','santa') else 0x713622
        if santa:glove=0x503029
        if kind=='nora':glove=0xb46242
        ball((s*wx,-.097,.56),(.062,.078,.093),glove,seg=16)
        ball((s*(wx-.036),-.151,.568),(.035,.047,.054),glove,rot=(.5,0,0))
        if kind=='visitor':flake(s*wx,-.174,.552,.029,cream)
        boots(i,s,.147 if wide else .109,kind,trim)
