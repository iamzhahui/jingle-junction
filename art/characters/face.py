"""Hand-sculpted parametric faces in metres. Local forward is Blender -Y."""
from math import cos, exp, pi, sin, sqrt, tau
from random import Random

from kit import ball, bind, mesh, tube


# skin, blush, lips, brows, iris, bronze freckles
_PALETTE = {
    'visitor': (0xF5BA94, 0xF0675E, 0xC94B51, 0x5E301D, 0x439797, 0xB56B47),
    'nora': (0xB6714E, 0xC34A3F, 0x952F38, 0x3D1F1B, 0xAA6024, 0x804531),
    'mia': (0xFFD0AA, 0xF37961, 0xD65A55, 0x942F13, 0x5F9755, 0xB96335),
    'elf': (0xF6B583, 0xE5644C, 0xBD5F51, 0x935522, 0x48799B, 0xA65B36),
    'santa': (0xF4B590, 0xF26453, 0xB7534E, 0xEEEBDE, 0x4C95B3, 0xB97152),
    'john': (0xDFA482, 0xCA6754, 0xA65C4E, 0xA7A9AC, 0x92703D, 0xA56445),
    'walker': (0xBB7957, 0xCB654A, 0x8B4136, 0x352226, 0x6C5437, 0x964F33),
}
_EYE = 1.411


def mix(a, b, t):
    t = max(0, min(1, t))
    return sum(round((a >> k & 255) * (1-t) + (b >> k & 255) * t) << k
               for k in (0, 8, 16))


def spot(x, z, px, pz, rx, rz):
    return exp(-((x-px)/rx)**2 - ((z-pz)/rz)**2)


def grid(rows, cols, point, mat='skin', flip=False, closed=False):
    verts, colors, faces = [], [], []
    for j in range(rows+1):
        for i in range(cols if closed else cols+1):
            xyz, pigment = point(i/cols, j/rows)
            verts.append(xyz)
            colors.append(pigment)
    stride = cols if closed else cols+1
    for j in range(rows):
        for i in range(cols):
            a = j*stride+i
            b = j*stride+(i+1) % stride
            quad = (a,b,b+stride,a+stride)
            faces.append(quad[::-1] if flip else quad)
    mesh(verts, faces, colors, mat)


class Portrait:
    def __init__(self, kind):
        self.kind = kind
        self.skin, self.rose, self.lip, self.brow, self.iris, self.freckle = _PALETTE[kind]
        self.female = kind in ('visitor', 'nora', 'mia')
        self.old = kind in ('john', 'santa')
        self.pointed = kind in ('elf', 'mia')
        self.santa = kind == 'santa'
        self.eye_x = .091 if self.female else .094
        self.nose = {'nora':1.17, 'walker':1.19, 'santa':1.65, 'john':1.23}.get(kind,1)
        if not self.female:
            self.lip = mix(self.lip, self.skin, .4)
        self.taper = .103 if self.female else (-.053 if self.santa else .02)

    def profile(self, z):
        q = (z-1.412)/.286
        scale = sqrt(max(0, 1-q*q))
        jaw = max(0, -q-.05)
        rx = .255*scale*(1-self.taper*min(1, jaw*1.31)**2)
        ry = .226*scale
        return rx, ry

    def relief(self, x, z):
        # Sockets, brow, malar fat pads, muzzle, chin, dorsum and alar wings.
        x = abs(x)
        nx = x/self.nose
        bridge = .014*spot(nx,z,0,1.392,.024,.060)
        tip = (.049 if self.santa else .032)*spot(nx,z,0,1.347,.026,.028 if self.santa else .022)
        ala = .012*spot(nx,z,.023,1.341,.012,.012)
        return (bridge+tip+ala
                - .010*spot(x,z,self.eye_x,_EYE,.060,.039)
                + .006*spot(x,z,.088,1.471,.064,.025)
                + (.019 if self.santa else .014)*spot(x,z,.123,1.345,.061,.054)
                + .018*spot(x,z,0,1.275,.094,.059)
                + .021*spot(x,z,0,1.183,.071,.045))

    def front(self, x, z):
        rx, ry = self.profile(z)
        cos_u = sqrt(max(0, 1-(x/max(.000001,rx))**2))
        return -ry*cos_u-self.relief(x,z)*cos_u*cos_u

    def color(self, x, z, facing):
        x = abs(x)
        low = max(0, min(1, (1.32-z)*6))
        pigment = mix(self.skin, 0x804338, low*.22)
        if facing <= 0:
            return pigment
        tint = (.86 if self.santa else .65)*spot(x,z,.132,1.352,.058,.037)
        tint += (.87 if self.santa else .51)*spot(x,z,0,1.341,.034*self.nose,.022)
        tint += .18*spot(x,z,.099,1.433,.074,.043)
        pigment = mix(pigment, self.rose, tint*min(1, 1.63*facing))
        shadow = .31*spot(x,z,.087,1.431,.069,.023)
        shadow += .31*spot(x,z,0,1.324,.029,.009)
        shadow += .24*spot(x,z,0,1.244,.049,.012)
        shadow += .27*spot(x,z,.065,1.287,.012,.015)
        return mix(pigment, 0x692D32, shadow)

    def skull(self):
        def head(u,v):
            theta = (u-.5)*tau
            theta -= .57*sin(theta)
            lat = (v-.5)*(pi-.002)
            lat -= .13*sin(2*lat)
            z = 1.412+.286*sin(lat)
            rx, ry = self.profile(z)
            facing = cos(theta)
            x = rx*sin(theta)
            y = -ry*facing - self.relief(x,z)*max(0,facing)**2
            return (x,y,z), self.color(x,z,facing)
        grid(66,94,head,closed=True)
        for s in (-1,1):
            nostril = []
            for j in range(7):
                u = j/6
                x = s*(.010+u*.014)*self.nose
                z = 1.333+.002*sin(pi*u)
                nostril.append((x,self.front(x,z)-.00058,z))
            tube(nostril,[.0003,.001,.0015,.0017,.00165,.0011,.00028],
                 mix(self.skin,0x69302B,.73),'skin',5)
        self.freckles()

    def freckles(self):
        count = {'mia': 27, 'elf': 12, 'visitor': 6, 'nora': 5}.get(self.kind,0)
        rng = Random(807+count)
        for sign in (-1,1):
            for i in range(count):
                x = sign*rng.uniform(.061 if i % 4 else .012, .166)
                z = rng.uniform(1.34,1.371)+.003*sin(65*x)
                r = rng.uniform(.00085,.00247)
                c = mix(self.skin,self.freckle,rng.uniform(.46,.91))
                ball((x,self.front(x,z)-.00009,z),r,c,'skin',6,4)

    def ear(self,s):
        # Asymmetrically stretched upper helix for the two elves.
        def ear_surface(u,v):
            a = tau*u
            t = pi*(v-.5)*.998
            k = cos(t)*sin(a)
            up = sin(t)
            hook = max(0, k*.73+up*.73)**3 if self.pointed else 0
            x = .246 + .043*k + hook*.081
            z = 1.365 + .060*up + hook*.065
            y = -.012-.028*cos(t)*cos(a)+.024*k
            pigment = mix(self.skin,self.rose,.15+.3*max(0,cos(a)))
            return (s*x,y,z),pigment
        grid(12,20,ear_surface,closed=True,flip=s<0)
        ball((s*.257,-.034,1.365),(.022,.009,.038),
             mix(self.skin,self.rose,.81),'skin',12,8,rot=(0,s*.21,s*.42))
        helix = []
        for i in range(15):
            t = i/14
            a = -1.3+4*t
            point = exp(-((.55-t)/.138)**2) if self.pointed else 0
            x = .252+.024*cos(a)+point*.051
            y = -.042+.012*cos(a)+point*.009
            z = 1.365+.042*sin(a)+point*.048
            helix.append((s*x,y,z))
        tube(helix,[.003+.002*sin(i/14*pi) for i in range(15)],self.skin,'skin',6)
        if self.female:
            ball((.26*s,-.031,1.319),.010,0xE2A14D,'metal',10,7)
            if self.kind=='visitor':
                ball((.26*s,-.031,1.303),(.007,.007,.012),0xFAEAC5,'eye',10,7)

    def eyebrow(self,s):
        width = .120 if self.old else .109
        thick = .014 if self.old else (.0098 if not self.female else .0074)
        def arch(u,v):
            x = self.eye_x-.052+u*width
            z = 1.478+.017*sin(pi*u*.991)-.007*u+.004*s
            if self.old:
                z += .006*(1-u)
            radius = (sin(pi*u)**.46*(1.46-u)+.04)*thick
            z += (2*v-1)*radius
            y = self.front(x,z)-.0014-.004*sin(v*pi)
            color = mix(self.brow,0xFFFFFF,.25*v if self.old else .077*v)
            return (s*x,y,z), color
        grid(4,17,arch,'cloth',flip=s<0)
        if self.old:
            for j in range(3):
                points=[]
                for i in range(8):
                    t=i/7
                    x=self.eye_x-.03+t*.087
                    z=1.481+.016*sin(t*2.7+.5)+.006*j-.011*t+.004*s
                    points.append((x*s,self.front(x,z)-.005,z))
                tube(points,[.001,.002,.002,.003,.002,.002,.001,.0001],
                     mix(self.brow,0xFFFFF3,j*.24),'cloth',5)

    def smile(self):
        length = .069 if self.female else .074
        center = 1.269 if not self.old else 1.263

        def seam(t):
            return center+.021*t*t+.0028*t

        def lip(u,v):
            t = 2*u-1
            x = t*length
            k = max(0,1-abs(t)**1.6)**.79*(1 if self.female else .79)
            upper = (.009+.004*sin(t*pi*2.05)**2)*k
            lower = .0145*k
            q = 2*v-1
            z = seam(t)+(upper if q>0 else lower)*q
            y = self.front(x,z)-.001-k*(.005+.002*(q<0))*(1-q*q)
            light = .28*exp(-((q+.45)/.25)**2)*exp(-(t/.54)**2)
            c = mix(self.lip,0xFFDAC2,light+.05)
            c = mix(c,0x662332,.51*exp(-(q/.22)**2))
            return (x,y,z),c
        grid(10,32,lip)
        line=[]
        for i in range(23):
            t=i/11-1
            k=max(0,1-abs(t)**1.6)**.79*(1 if self.female else .79)
            x=t*length
            z=seam(t)
            line.append((x,self.front(x,z)-.0017-k*.0068,z))
        tube(line,[.00046+.0013*sin(i*pi/22)**.5 for i in range(23)],0x752832,'skin',6)
        for s in (-1,1):
            x=s*length
            z=seam(s)
            ball((x,self.front(x,z)-.0002,z),(.0027,.0012,.0036),
                 mix(self.skin,0x8E3C34,.7),'skin',8,5)

    def eye(self, s):
        cx = self.eye_x
        wide = .050 if self.female else (.046 if self.old else .048)
        high = .035 if self.female else (.025 if self.old else .030)
        lift = .005 if self.female else .002
        iris_size = high*(.858 if self.female else .873)

        def contour(u, v):
            # Sculpted almond silhouette and slightly raised outer canthus.
            return (cx+u*wide, _EYE+u*lift+high*v*(1-.26*u*u)*(1 if v>0 else .83))

        def dome(x,z):
            u=(x-cx)/wide
            v=z-_EYE-u*lift
            v/=high*(1-.26*u*u)*(1 if v>0 else .83)
            return self.front(x,z)-.002-.015*max(0,1-u*u-v*v)

        def white(u, v):
            x, z=contour(v*cos(tau*u),v*sin(tau*u))
            c=mix(0xFFFAEC,0xA96355,v**4*.36)
            c=mix(c,0x70515B,.27*max(0,sin(tau*u)*v))
            return (s*x,dome(x,z),z),c
        grid(7,32,white,'eye',flip=s>0,closed=True)

        # Separate domed iris, dark limbal ring, radial fibres and two catchlights.
        ix=cx-.003
        iz=_EYE+.0019
        radii=(.0001,.52,.56,.63,.76,.87,.94,1)
        def iris(u,v):
            j=round(v*(len(radii)-1))
            r=radii[j]
            a=u*tau
            x=ix+cos(a)*iris_size*r
            z=iz+sin(a)*iris_size*r
            shade=.49+.32*sin(a)+.1*sin(11*a)+.045*cos(15*a)
            c=mix(self.iris,0x111B20,shade)
            c=mix(c,0xF5C36F,.24*max(0,-sin(a))**1.5)
            if j<=2:
                c=0x190F16 if j<2 else 0x201A22
            if j==3:
                c=mix(c,0xE6AC62,.22)
            if j>=6:
                c=mix(c,0x24191E,.78)
            return (s*x,dome(x,z)-.00096-.002*(1-r*r),z),c
        grid(len(radii)-1,36,iris,'eye',flip=s>0,closed=True)
        for hx,hz,sz in ((-.31,.38,.225),(.40,-.29,.095)):
            x=ix+hx*s*iris_size
            z=iz+hz*iris_size
            r=iris_size*sz
            ball((x*s,dome(x,z)-.0034,z),(r,r*.68,r),0xFFFDF4,'shine',10,6)

        # Inner peach eyelid, dark upper lash line and the soft lower lid.
        for upper in (-1,1):
            points, rim, sizes, rim_width = [],[],[],[]
            for j in range(23):
                u=j/22
                a=pi*(1-u)
                x,z=contour(cos(a),upper*sin(a))
                points.append((s*x,dome(x,z)-.001,z))
                rim.append((s*x,dome(x,z)+.0013,z+upper*.003*sin(a)))
                rim_width.append(.00054+.0066*sin(a)**.62)
                sizes.append(.00065+(.0033 if upper>0 else .00095)*sin(a)**.44*(.52+.77*u))
            tube(rim,rim_width,mix(self.skin,self.rose,.37 if upper>0 else .21),'skin',6)
            tube(points,sizes,0x301B23 if upper>0 else mix(self.skin,0x68322F,.63),'eye',6)
        if self.female:
            for j in range(3):
                a=.23+j*.215
                x,z=contour(cos(a),sin(a))
                y=dome(x,z)
                tube([(x*s,y-.002,z),((x+.005)*s,y-.007,z+.002),
                      ((x+.013-.001*j)*s,y-.008,z+.008+j*.002)],
                     [.0025,.0019,.00013],0x311C20,'eye',5)

    def silver(self):
        # Hero Santa has an overlapping scalloped beard with parted whiskers.
        # The watchmaker wears a swept pair of curled moustaches and wire frames.
        if not self.old:
            return
        fur = 0xFFEFD6 if self.santa else 0xBDC1C2
        if self.santa:
            for j in range(15):
                u=j/7-1
                x=.209*u
                y=-.176+.071*u*u
                top=1.235+.138*u*u
                low=.986+.253*abs(u)**1.8+.027*sin(2.3*j)
                c=mix(0xCFC7BF,fur,.52+.38*cos(j*3))
                pts=[]
                for k in range(8):
                    t=k/7
                    xx=x*(1-.15*t*t)+.015*sin(j+8*t)*t
                    yy=y-.045*sin(t*2.31)-.03*sin(t*4.4)
                    pts.append((xx,yy,top+(low-top)*t))
                tube(pts,[.012,.035,.043,.047,.054,.048,.038,.009],c,'cloth',8)
                lock=[(xx+.009,yy-.035,zz+.009) for xx,yy,zz in pts]
                tube(lock,[.004,.014,.016,.019,.021,.018,.009,.001],fur,'cloth',6)
        for s in (-1,1):
            def whisker(u,v,side=s):
                angle=u*tau
                arc=sin(pi*v)**.57
                width=(.0003+.026*arc*(1.58-v))*(1 if self.santa else .76)
                width*=1+.037*sin(angle*7+3*v)
                x=.0002+.143*v+.019*sin(v*pi)
                y=-.245+.066*v*v-.014*sin(v*pi)+width*cos(angle)
                z=1.313-.054*v+.043*v**8+.006*cos(6*v)+width*sin(angle)
                if not self.santa:
                    y+=.006
                    z-=.007
                pigment=mix(fur,0xFFFEF5,.25+.18*sin(angle*7+3*v))
                return (x*side,y,z),pigment
            grid(20,24,whisker,'cloth',closed=True,flip=s<0)
        if self.kind=='john':
            for s in (-1,1):
                pts=[]
                for i in range(37):
                    a=tau*i/36
                    xx=.093+.066*cos(a)
                    pts.append((s*xx,-.249+.029*cos(a),1.405+.056*sin(a)))
                tube(pts,.0037,0xB67C39,'metal',6)
                tube([(s*.159,-.22,1.407),(s*.196,-.18,1.405),(s*.255,-.012,1.407)],
                     .0036,0xA97439,'metal',6)
            tube([(-.028,-.277,1.401),(0,-.278,1.413),(.028,-.277,1.401)],.0036,0xBF955C,'metal',6)


def build(kind):
    bind('head')
    face=Portrait(kind)
    face.skull()
    face.smile()
    for side in (-1,1):
        face.ear(side)
        face.eyebrow(side)
    face.silver()
    bind('eyes')
    for side in (-1,1):
        face.eye(side)
    bind('head')
