"""Three original winter puppets. Distances here are fractions of standing height.
Coordinates in this file are (right, forward, up); convert at the kit boundary.
"""
from math import sin, cos, pi
from random import Random

from kit import mesh, ball, tube, bind

TAU = 2*pi
IVORY, SNOW, RED, WINE, GOLD = 0xffefcc, 0xf1faff, 0xd92636, 0x861934, 0xf8b846
FIR, MINT, BLUE, DARK = 0x124238, 0x60c29a, 0x23314c, 0x26151e


def mix(a, b, t):
    return tuple(x+(y-x)*t for x, y in zip(a,b,strict=True))


def tint(a, b, t):
    return sum(round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)<<k for k in (0,8,16))


class Puppet:
    def __init__(self,height):
        self.h = height

    def p(self,q):
        x,d,z = q
        return (x*self.h,-d*self.h,z*self.h)

    def oval(self, q, r, c, m='cloth', n=20, tilt=0, roll=0, yaw=0):
        if isinstance(r, (int,float)):
            r = (r,r,r)
        ball(self.p(q), tuple(v*self.h for v in r), c, m, n, max(5,n*5//8), (tilt,roll,yaw))

    def bead(self, q, r, c, m='cloth'):
        self.oval(q,r,c,m,8)

    def line(self, points, r, c, m='cloth', n=7):
        sizes = [k*self.h for k in r] if isinstance(r,(tuple,list)) else r*self.h
        tube([self.p(v) for v in points],sizes,c,m,n)

    def limb(self,a,b,r1,r2,c,m='cloth'):
        # The end-cap triangles sit inside the rounded shoulder/knee, leaving
        # the long sides free of radial normal pinching under a rim light.
        self.line([a,mix(a,b,.05),mix(a,b,.95),b],
                  [r1*.94,r1*.95+r2*.05,r2*.95+r1*.05,r2*.94],c,m,n=18)

    def hoop(self,q,x,d,r,c,m='cloth',wave=0,freq=12,n=32,sides=6):
        self.line([(q[0]+x*sin(a),q[1]+d*cos(a),q[2]+wave*sin(a*freq))
                   for a in (i*TAU/n for i in range(n+1))],r,c,m,sides)

    def form(self, rows, m='cloth', n=26, grain=0):
        # Turn an elliptical profile with offset centers, baked per-ring shading,
        # and a little irregularity along the surface of the baked dough.
        vertices, faces, colors = [], [], []
        rng=Random(247)
        for j,(z,x,d,center,c) in enumerate(rows):
            for i in range(n):
                a=TAU*i/n
                dr=grain*(rng.random()-.5)
                vertices.append(self.p(((x+dr)*sin(a),center+(d+dr)*cos(a),z)))
                colors.append(tint(c,0x311209,rng.random()*grain*13))
                if j:
                    lo=(j-1)*n+i
                    nxt=(j-1)*n+(i+1)%n
                    faces.append((lo,nxt,nxt+n,lo+n))
        end=n*(len(rows)-1)
        for i in range(1,n-1):
            faces.append((0,i+1,i))
            faces.append((end,end+i,end+i+1))
        mesh(vertices,faces,colors,m,True)

    def eye(self,s,x,d,z,r):
        # Porcelain sclera, glassy espresso iris, dark lid and two catchlights.
        self.oval((x*s,d,z),(.96*r,.58*r,1.15*r),0xffedd0,'skin',18)
        self.oval((x*s,d+.21*r,z),(.87*r,.63*r,1.08*r),0x3a1b19,'eye',16)
        self.oval((x*s-.06*r,d+.55*r,z+.10*r),(.73*r,.42*r,.85*r),0x140e18,'eye',16)
        self.oval((x*s-.31*r,d+.92*r,z+.48*r),(.254*r,.111*r,.26*r),0xfff6ea,'shine',10)
        self.bead((x*s+.30*r,d+.93*r,z-.205*r),.107*r,0xffd48b,'shine')
        self.line([(x*s+s*.5*r,d+1.04*r,z+.79*r),
                   (x*s+s*.89*r,d+.32*r,z+.58*r),
                   (x*s+s*1.18*r,d+.24*r,z+.74*r)],
                   [.022*r,.095*r,.028*r],0x3a1919,'eye',5)

    def holly(self,x,d,z,r):
        for s in [-1,1]:
            self.oval((x+r*s*.49,d,z+r*.35),(.265*r,.14*r,.64*r),0x176b47,'cloth',10,roll=s*.78)
            self.line([(x,d+r*.11,z),(x+r*s*.83,d+r*.11,z+.71*r)],.033*r,0x82a654,n=5)
        for a,b in [(-.25,0),(.24,.03),(.04,-.31)]:
            self.oval((x+a*r,d+r*.21,z+b*r),r*.253,0xc81326,'eye',10)
            self.bead((x+(a-.07)*r,d+.439*r,z+(b+.07)*r),.047*r,0xffc9ae,'shine')

    def snowflake(self,x,d,z,r,c):
        for i in range(6):
            a=i*TAU/6
            def offset(scale,b,a=a):
                return (x+sin(a)*scale*r+cos(a)*b*r,d,z+cos(a)*scale*r-sin(a)*b*r)
            self.line([offset(0,0),offset(1,0)],.064*r,c,n=5)
            self.line([offset(.77,-.215),offset(.545,0),offset(.77,.215)],.048*r,c,n=5)

    def bell(self,x,d,z,r):
        self.oval((x,d,z),r,GOLD,'metal',12)
        self.hoop((x,d,z),r,r,r*.058,0xffde88,'metal',n=16,sides=5)
        self.line([(x-.48*r,d+.83*r,z-.29*r),(x,d+.92*r,z-.34*r),
                   (x+.48*r,d+.83*r,z-.29*r)],.057*r,0x62311f,n=5)
        for s in [-1,1]:
            self.bead((x+s*.47*r,d+.83*r,z-.29*r),.127*r,0x67371b)

def snowman(p):
    bind('spine')
    p.form([(0,.141,.139,0,0xa9bbd7),(.026,.181,.174,0,0xcbdced),
            (.059,.205,.196,0,0xf4f9ff),(.095,.221,.21,0,SNOW),
            (.138,.232,.22,0,SNOW),(.178,.234,.221,0,SNOW),
            (.21,.23,.218,0,SNOW),(.243,.221,.21,0,0xf7faff),
            (.277,.201,.194,0,0xf7faff),(.305,.178,.178,0,0xe3eef8),
            (.33,.148,.149,0,0xa7bed6)],n=40)
    p.oval((0,0,.408),(.193,.178,.172),SNOW,'cloth',28)
    for z,d in [(.232,.214),(.35,.164),(.428,.177)]:
        p.oval((0,d,z),(.025,.012,.024),BLUE,'eye',12)
        for s in [-1,1]:
            p.bead((s*.008,d+.011,z),.0038,0x94857f)
    # Knitted muffler, with a tartan end curled around the chest.
    p.form([(.478,.143,.15,0,0x48102a),(.493,.167,.166,0,WINE),
            (.53,.17,.168,0,0xc52238),(.565,.161,.158,0,0xe53538),
            (.572,.135,.143,0,WINE)])
    for z,c in [(.501,GOLD),(.547,IVORY)]:
        p.hoop((0,0,z),.167,.166,.004,c,wave=.003,freq=3)
    for i in range(24):
        a=i*TAU/24
        def stitch(da,h,a=a):
            return (.171*sin(a+da),.17*cos(a+da),h)
        p.line([stitch(-.093,.522),stitch(0,.537),stitch(.093,.522),
                stitch(0,.509),stitch(-.093,.522)],.0035,IVORY,n=5)
    p.oval((-.088,.166,.405),(.045,.02,.124),WINE,roll=.123)
    for i in range(4):
        p.line([(-.131+i*.019,.154,.342),(-.125+i*.019,.175,.301),
                (-.138+i*.019,.204,.273)],.004,IVORY,n=5)
    p.oval((-.082,.156,.528),(.057,.049,.046),RED)
    p.snowflake(-.087,.187,.403,.035,IVORY)
    for z in [.324,.341,.452,.465]:
        p.line([(-.126,.17,z),(-.091,.188,z-.005),(-.059,.18,z)],.004,GOLD,n=5)

    # The trailing scarf end reads clearly when walking away from the camera.
    p.oval((.067,-.168,.417),(.043,.023,.139),WINE,roll=-.18)
    for z in [.333,.35]:
        p.line([(.049,-.171,z),(.08,-.185,z-.006),(.115,-.17,z)],.0045,GOLD)
    for j in range(4):
        p.line([(.055+.018*j,-.168,.32),(.064+.018*j,-.205,.244)],.005,IVORY)
    p.snowflake(.068,-.191,.409,.034,IVORY)
    bind('head')
    p.oval((0,0,.677),(.187,.176,.165),0xfffcf5,'cloth',32)
    for s in [-1,1]:
        p.eye(s,.068,.16,.693,.024)
        p.oval((s*.105,.143,.648),(.033,.007,.02),0xf8ac9b,'skin',12,yaw=.59*s)
        p.line([(s*.042,.15,.734),(s*.064,.148,.743),(s*.09,.136,.738)],
               [.002,.006,.002],0x4c2c21)
        for i in range(3):
            p.bead((s*(.093+i*.011),.155-.006*i,.652-.004*(i%2)),.003,0xd97954)
    # Crooked, ridged carrot and pebble smile.
    p.line([(0,.161,.669),(0,.192,.67),(.01,.221,.672),(.017,.266,.687),(.024,.286,.697)],
           [.03,.033,.025,.012,.002],0xff7622,'skin',13)
    for i in range(4):
        d=.193+i*.017
        p.line([(-.014+i*.006,d,.695-i*.001),(.001+i*.005,d-.003,.701-i*.001)],
               .0023,0xc6450c,n=5)
    for i in range(-4,5):
        p.bead((i*.018,.165-.00051*i*i,.612+.0018*i*i),.0081,0x311d25,'eye')

    # Velvet top hat with inset brass trim, a berry boutonnière and soft snow.
    p.oval((0,0,.794),(.221,.219,.024),BLUE,'cloth',28)
    p.form([(.788,.156,.152,0,0x080f1d),(.86,.147,.144,0,0x19263e),
            (.96,.162,.164,0,0x27344a),(.971,.153,.153,0,0x0f1d30)],n=32)
    p.form([(.81,.157,.157,0,WINE),(.83,.158,.155,0,0xd12c39),(.863,.151,.151,0,0xb52035)])
    p.hoop((0,0,.86),.153,.153,.0038,GOLD)
    p.hoop((0,0,.816),.158,.158,.0038,GOLD)
    p.holly(.082,.137,.856,.069)
    p.oval((0,0,.967),(.162,.166,.029),SNOW,'cloth',24)
    for i in range(12):
        a=i*TAU/12
        p.oval((.14*sin(a),.14*cos(a),.967),(.031,.03,.018+.008*sin(4*a)),SNOW,'cloth',10)
    for i,(a,b,c) in enumerate([
            ((-.16,-.059,.416),(-.255,-.08,.49),(-.33,-.065,.55)),
            ((.15,.07,.446),(.27,.115,.53),(.34,.15,.615))]):
        s=i*2-1
        bind(f'arm{i}')
        p.line([a,mix(a,b,.56),b],[.025,.019,.017],0x70432b,n=10)
        p.oval(b,.019,0x492b20,n=10)
        bind(f'fore{i}')
        p.line([b,c],[.018,.013],0x62382a,n=10)
        p.line([mix(b,c,.22),(b[0]+.004,b[1],b[2]+.048)],[.009,.002],0x63351a)
        bind(f'hand{i}')
        x,d,z=c
        p.oval((x,d,z),(.05,.044,.07),RED,roll=s*.6)
        p.oval((x-s*.039,d+.013,z+.003),(.019,.026,.034),WINE,roll=-s*.29,n=12)
        p.oval((x-s*.035,d,z-.04),(.052,.048,.027),IVORY,roll=s*.6)
        p.snowflake(x+s*.006,d+.044,z+.009,.026,IVORY)

def gingerbread(p):
    dough, toasted, icing = 0xcd7331, 0x8c3e1b, 0xfff2d9
    bind('spine')
    p.form([(.227,.087,.065,0,toasted),(.247,.129,.078,0,dough),
            (.331,.141,.091,0,0xda883b),(.387,.13,.086,0,dough),
            (.504,.157,.089,0,0xd87a2e),(.574,.137,.077,0,toasted),
            (.61,.098,.07,0,toasted)],'skin',32,.006)
    # Embroidered forest waistcoat. The back carries the same icing piping.
    p.form([(.31,.15,.099,0,0x0f382f),(.36,.145,.093,0,0x246551),
            (.519,.158,.095,0,0x2e7151),(.564,.144,.09,0,FIR),
            (.592,.112,.084,0,0x102623)])
    p.hoop((0,0,.325),.151,.099,.007,icing)
    p.hoop((0,0,.354),.15,.097,.005,GOLD,wave=.012,freq=12,n=60)
    for s in [-1,1]:
        p.line([(s*.139,.039,.54),(s*.081,.081,.456),(s*.039,.096,.413)],.006,icing)
        p.line([(s*.113,-.065,.563),(s*.089,-.079,.445),(s*.074,-.082,.323)],.0056,icing)
        p.oval((s*.058,.107,.546),(.057,.025,.038),RED,roll=-s*.18)
        p.line([(s*.023,.123,.546),(s*.06,.129,.543),(s*.08,.132,.548)],.003,WINE)
    p.oval((0,.132,.546),.027,WINE)
    for i,c in enumerate([0xf4c044,0xf27249,0xffbe42]):
        p.oval((0,.097,.39+i*.051),(.022,.014,.022),c,'eye',12)
        p.bead((-.008,.11,.397+i*.051),.004,icing,'shine')
    p.snowflake(0,-.095,.451,.053,icing)
    for s in [-1,1]:
        for j in range(4):
            z=.373+j*.048
            d=-.099+.008*j/3
            p.bead((s*.052,d+.004,z),.006,GOLD)
        p.line([(s*.042,-.09,.523),(s*.063,-.088,.536),(s*.082,-.081,.527)],.004,icing)
    bind('head')
    # A broad, softly beveled cookie with a baked edge and raised sugar pearls.
    p.form([(.555,.064,.057,0,toasted),(.578,.117,.088,0,dough),
            (.621,.171,.113,0,dough),(.704,.211,.128,0,0xe08c48),
            (.777,.219,.135,0,0xe79a50),(.859,.206,.127,0,0xe18c44),
            (.923,.161,.109,0,0xe19347),(.966,.093,.074,0,0xd87d32),
            (.981,.034,.036,0,0xb45b26)],'skin',40,.004)
    for s in [-1,1]:
        p.eye(s,.082,.119,.781,.033)
        p.oval((s*.126,.104,.718),(.041,.009,.027),0xf86e5e,'skin',14,yaw=.38*s)
        p.line([(s*.05,.121,.835),(s*.063,.118,.847),(s*.092,.111,.85),(s*.115,.098,.837)],
               [.003,.008,.009,.003],0x532311,n=8)
        for i in range(3):
            p.bead((s*(.112+i*.013),.117-.005*i,.722-.008*(i%2)),.0048,icing)
    p.oval((0,.133,.743),(.019,.014,.014),0xd7662d,'skin',12)
    p.line([(i*.018,.12-.00075*i*i,.671+.00265*i*i) for i in range(-4,5)],
           [.006,.009,.01,.011,.013,.011,.01,.009,.006],icing,n=9)
    for s in [-1,1]:
        p.bead((s*.075,.111,.714),.011,icing)
    # Piped royal icing all the way around the crown, with a peppermint rosette.
    p.hoop((0,0,.892),.187,.121,.011,icing,wave=.017,freq=10,n=60)
    p.hoop((0,0,.915),.176,.114,.006,0xd23442,wave=.015,freq=10,n=60)
    p.oval((-.087,.095,.918),(.059,.024,.059),icing,'skin',20)
    for i in range(6):
        a=i*TAU/6
        p.line([(-.087+.05*t*sin(a+t),.12-.011*t*t,.918+.05*t*cos(a+t))
                for t in [.1,.36,.65,.93]],[.004,.008,.01,.006],RED,n=7)
    p.holly(-.132,.098,.882,.046)
    rng=Random(8)
    for i in range(26):
        a=i*TAU/26
        z=.768+.138*cos(a)
        if z>.858 or abs(sin(a))>.7 or z<.674:
            p.bead((sin(a)*.18,.076+.016*abs(cos(a)),z),rng.uniform(.002,.005),0x974216)

    for i,(a,b,c) in enumerate([
            ((-.134,0,.523),(-.225,.018,.441),(-.301,.047,.376)),
            ((.134,0,.523),(.235,.019,.49),(.331,.045,.525))]):
        s=i*2-1
        bind(f'arm{i}')
        p.limb(a,b,.071,.054,dough,'skin')
        p.oval(a,(.074,.07,.067),dough,'skin')
        p.oval(b,.055,dough,'skin')
        bind(f'fore{i}')
        for t,w,r,col in [(.48,1,.055,dough),(.19,.092,.059,icing),(.40,.079,.058,RED),(.61,.097,.06,icing)]:
            p.limb(mix(b,c,t-w*.5),mix(b,c,t+w*.5),r,r,col,'skin')
        bind(f'hand{i}')
        p.oval(c,(.072,.057,.065),dough,'skin',18)
        p.oval((c[0]+s*.006,c[1]+.006,c[2]+.049),.027,dough,'skin',12)
        p.snowflake(c[0],c[1]+.057,c[2],.031,icing)
        bind(f'leg{i}')
        thigh=(s*.083,0,.275)
        knee=(s*.102,.018,.173)
        ankle=(s*.113,.014,.065)
        p.limb(thigh,knee,.075,.064,dough,'skin')
        p.oval(thigh,.075,dough,'skin',16)
        p.oval(knee,.065,dough,'skin')
        bind(f'shin{i}')
        p.limb(knee,ankle,.065,.067,dough,'skin')
        p.hoop((s*.106,.017,.157),.066,.067,.008,icing,wave=.011,freq=7,n=32)
        p.hoop((s*.109,.017,.123),.067,.067,.007,RED)
        bind(f'foot{i}')
        p.oval((s*.113,.041,.064),(.083,.101,.064),dough,'skin',20)
        p.hoop((s*.113,.041,.042),.079,.094,.007,icing)
        p.oval((s*.113,.108,.103),(.04,.029,.011),icing,'skin',12,tilt=-.35)

def reindeer(p):
    fur, honey, milk, coffee, rose = 0x97512b, 0xc77739, 0xffdfa4, 0x4b2721, 0xf09580
    bind('spine')
    p.oval((0,-.029,.43),(.158,.283,.163),honey,'cloth',28)
    p.oval((0,-.04,.377),(.148,.242,.124),milk,'cloth',22)
    p.oval((0,-.229,.503),(.066,.109,.046),IVORY,tilt=-.36)
    p.oval((0,-.256,.521),(.055,.091,.037),fur,tilt=-.4)
    p.oval((0,.135,.484),(.136,.133,.188),honey,'cloth',24,tilt=.293)
    p.oval((0,.206,.44),(.097,.083,.138),milk,'cloth',18,tilt=-.05)
    # Felt saddle blanket with scalloped edges, snowflake embroidery and bells.
    for s in [-1,1]:
        p.oval((s*.128,-.063,.468),(.046,.126,.112),WINE,roll=-s*.13)
        p.oval((s*.143,-.064,.465),(.035,.113,.099),FIR,roll=-s*.16)
        for i in range(10):
            a=i*TAU/10
            p.bead((s*.16,-.066+.101*cos(a),.461+.084*sin(a)),.0079,GOLD)
        for i in range(4):
            a=i*TAU/4
            p.line([(s*.177,-.066,.469),(s*.179,-.066+.047*sin(a),.469+.047*cos(a))],.0045,IVORY)
            p.line([(s*.179,-.066+.029*sin(a)+.016*cos(a),.469+.029*cos(a)-.016*sin(a)),
                    (s*.18,-.066+.016*sin(a),.469+.016*cos(a)),
                    (s*.179,-.066+.029*sin(a)-.016*cos(a),.469+.029*cos(a)+.016*sin(a))],.0029,IVORY,n=5)
        p.bell(s*.164,-.069,.354,.019)
        for i in range(6):
            a=i*.662
            p.bead((s*(.153-.051*(i/6)),-.1-.11*sin(a),.389+.03*cos(a)),.011,IVORY)
    p.oval((0,-.076,.537),(.149,.12,.064),WINE, n=20)
    p.oval((0,-.076,.557),(.14,.101,.059),FIR, n=20)
    p.oval((0,.168,.546),(.155,.145,.047),RED,n=24)
    p.hoop((0,.168,.548),.156,.146,.007,GOLD)
    p.bell(0,.313,.504,.039)

    bind('head')
    p.oval((0,.23,.68),(.168,.164,.152),honey,'cloth',30)
    # Ear shells and antlers branch from the brow, with contrasting velvet tips.
    for s in [-1,1]:
        p.oval((s*.174,.194,.738),(.063,.046,.113),fur,roll=s*1.12)
        p.oval((s*.181,.216,.74),(.045,.038,.093),milk,roll=s*1.12)
        p.oval((s*.185,.243,.741),(.034,.017,.076),rose,roll=s*1.12)
        branches=[
            [(s*.075,.193,.756),(s*.098,.177,.83),(s*.161,.166,.879),(s*.175,.14,.961)],
            [(s*.103,.18,.83),(s*.083,.165,.896),(s*.098,.16,.965)],
            [(s*.146,.164,.867),(s*.202,.142,.881),(s*.24,.131,.926)]]
        for j,pts in enumerate(branches):
            p.line(pts,[.033,.029,.023,.014] if not j else [.022,.02,.013],coffee,n=12)
            p.oval(pts[-1],.0147,0x975c31,n=12)
            p.line([mix(pts[-2],pts[-1],.72),pts[-1]],[.017,.0145],0x975c31,n=10)
        p.oval((s*.079,.342,.691),(.063,.028,.071),milk,'cloth',18,yaw=s*.38)
        p.eye(s,.078,.364,.692,.033)
        p.line([(s*.06,.37,.751),(s*.086,.353,.762),(s*.108,.337,.75)],
               [.004,.009,.004],coffee,'cloth',9)
        p.oval((s*.109,.343,.645),(.032,.015,.023),rose,'skin',16,yaw=s*.6)
        for j in range(3):
            p.bead((s*(.109+.012*j),.357-.006*j,.647-.007*(j%2)),.0036,IVORY)
    p.oval((0,.356,.612),(.112,.094,.078),milk,'cloth',28)
    p.oval((0,.43,.645),(.063,.053,.051),0xe02032,'eye',22)
    p.oval((-.019,.476,.664),(.015,.006,.01),0xffe7c3,'shine',12)
    p.bead((.019,.479,.635),.005,0xffb0a2,'shine')
    p.line([(0,.451,.619),(0,.447,.589)],.0044,coffee)
    for s in [-1,1]:
        p.line([(0,.445,.592),(s*.019,.439,.582),(s*.036,.438,.588),(s*.045,.435,.597)],
               [.004,.004,.004,.002],coffee)
    for i in range(3):
        p.oval((.023*(i-1),.282,.808),(.024,.034,.051),fur,roll=.33*i+.06)
    p.holly(-.119,.227,.813,.069)
    for i in range(4):
        s=2*(i%2)-1
        if i<2:
            a,b,c = (s*.096,-.16,.437),(s*.10,-.103,.236),(s*.108,-.17,.064)
        else:
            a,b,c = (s*.098,.136,.443),(s*.104,.12,.221),(s*.103,.16,.064)
        bind(f'leg{i}')
        p.oval(a,(.08,.102,.123) if i<2 else (.068,.069,.094),fur,n=16)
        p.limb(a,b,.068,.041,fur)
        p.oval(b,.042,fur,n=14)
        bind(f'shin{i}')
        p.limb(b,c,.04,.033,fur)
        p.line([mix(b,c,.48),c],[.037,.041],milk,n=14)
        p.line([mix(b,c,.38),mix(b,c,.565)],.043,RED,n=14)
        p.line([mix(b,c,.45),mix(b,c,.48)],.044,GOLD,n=14)
        bind(f'foot{i}')
        p.oval((c[0],c[1]+.009,.048),(.052,.063,.048),coffee,'skin',16)
        for side in [-1,1]:
            p.oval((c[0]+side*.023,c[1]+.042,.036),(.027,.037,.035),0x371d1d,'skin',12)


def build(kind):
    scale, painter = {
        'snowman': (1.77,snowman),
        'gingerbread': (1.52,gingerbread),
        'reindeer': (1.66,reindeer),
    }[kind]
    painter(Puppet(scale))
