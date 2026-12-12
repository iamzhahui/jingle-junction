"""Sculpted locks, tailored hats and hand-stitched trim for the seven puppets.

All coordinates are local to the bind pose (metres, Z up, facing -Y).
The latitude profiles run bottom to top, azimuth zero at the brow.
"""
from math import cos, sin, sqrt, pi, tau
from random import Random

from mathutils import Vector
from kit import mesh, ball, tube, bind


# Shadow, body, and warm rim of each fibre bundle, in sRGB.
PALETTES = {
    "visitor": (0x431B19, 0x853D22, 0xC57539),
    "nora": (0x24141A, 0x4E2721, 0x895037),
    "mia": (0x772117, 0xC54A1D, 0xFA913D),
    "elf": (0x8C491F, 0xDB8936, 0xFFD585),
    "santa": (0xA59A9E, 0xECE3D7, 0xFFFDF2),
    "john": (0x64616B, 0xA6A6AF, 0xE6E3DC),
    "walker": (0x21151A, 0x412523, 0x744133),
}
GOLD = 0xE8AA43
IVORY = 0xFFF0CA


def shade(c, multiplier):
    return sum(max(0, min(255, round((c >> i & 255) * multiplier))) << i
               for i in (16, 8, 0))


def blend(a, b, t):
    return sum(round((a >> i & 255) * (1 - t) + (b >> i & 255) * t) << i
               for i in (16, 8, 0))


def grid(fn, columns, rows, wrap=True, mat="cloth"):
    vertices, colors, faces = [], [], []
    count = columns if wrap else columns + 1
    for j in range(rows + 1):
        for i in range(count):
            pos, col = fn(i / columns, j / rows)
            vertices.append(pos)
            colors.append(col)
        if j:
            for i in range(columns):
                l = (j - 1) * count + i
                r = (j - 1) * count + (i + 1) % count
                faces.append((l, r, r + count, l + count))
    mesh(vertices, faces, colors, mat)


def eval_curve(path, u):
    """Uniform cubic interpolation with extrapolated end tangents."""
    q = u * (len(path) - 1)
    i = min(len(path) - 2, int(q))
    t = q - i
    a, b = path[i], path[i + 1]
    c = path[i - 1] if i else [2*x-y for x, y in zip(a, b, strict=True)]
    d = path[i + 2] if i + 2 < len(path) else [2*y-x for x, y in zip(a, b, strict=True)]
    return tuple(x + .5*t*((y-w) + t*(2*w-5*x+4*y-z + t*(-w+3*x-3*y+z)))
                 for w, x, y, z in zip(c, a, b, d, strict=True))


def tuck(p):
    # Keep the roots behind the lining of the hat. The tilted opening rests
    # considerably lower at the nape than at the brow.
    x,y,z = p
    r = sqrt((x/.262)**2 + (y/.232)**2)
    lip = 1.472 - .05*y/(.232*max(.001,r))
    t = min(1,max(0,(z-lip+.022)/.050))
    shrink = 1 - t*t*(3-2*t)*max(0,1-.968/max(.01,r))
    return (x*shrink, y*shrink, z)


def lock(path, palette, normal, steps=12, sides=11, twist=.10, under_hat=False):
    """Asymmetric fluted sweep. Spend the extra vertices on the visible half."""
    axis = Vector(normal)
    roots, strand, glint = palette
    rings = []
    for j in range(steps + 1):
        v = j / steps
        x, y, z, w, d = eval_curve(path, v)
        p = Vector(eval_curve(path, min(1, v+.002))[:3])
        q = Vector(eval_curve(path, max(0, v-.002))[:3])
        t = (p - q).normalized()
        a = axis.cross(t).normalized()
        b = t.cross(a)
        rings.append((Vector((x, y, z)), a*max(.0006, w), b*max(.0004, d)))

    def surface(u, v):
        center, a, b = rings[round(v * steps)]
        j = round(u * sides)
        phi = (j / (sides - 3) if j <= sides - 3 else 1 + (j-sides+3)/3) * pi
        phi += twist * sin(v*tau-.8)
        ridge = .5 + .5*cos(j*pi)
        bright = max(0, sin(phi))
        radius = .88 + .15*ridge + .032*sin(7*phi+5*v)
        p = center + radius*(cos(phi)*a + sin(phi)*b)
        c = blend(roots, strand, bright**.45 * (.81+.19*ridge))
        gleam = .12 + .65 * max(0, sin(v*9.3-1.74))**4
        c = blend(c, glint, bright * ridge * gleam)
        return tuck(p) if under_hat else p, c

    grid(surface, sides, steps)


def shell(palette, long_hair):
    def surface(u, v):
        a = u*tau
        lower = 1.403 + .149*max(0, cos(a))**2 - (.21 if long_hair else .145)*max(0, -cos(a))
        z = lower + v*(1.717-lower)
        f = sqrt(max(.0002, 1-((z-1.412)/.306)**2))
        f += .009*cos(28*a + v*4)
        return tuck((.269*f*sin(a), -.242*f*cos(a), z)), blend(palette[0], palette[1], .42+.11*sin(a*21+v))
    grid(surface, 56, 7)


def fringe(pal, mirrored=1, lift=0):
    # Sweep a parting across the forehead, then peel back above each eyebrow.
    for i, (start, end, height, width) in enumerate([
        (.38, -.91, 1.534, .049), (.15, -.59, 1.522, .036),
        (-.25, -1.12, 1.504, .056), (.19, .95, 1.518, .045),
        (.56, 1.17, 1.478, .054)
    ]):
        path = []
        for v in (0, .30, .58, .84, 1):
            a = (start + (end-start)*(v**1.14))*mirrored
            z = 1.635 - (1.635-height-lift)*sin(v*pi*.62)
            f = sqrt(max(.01, 1-((z-1.412)/.31)**2))
            f += .043*sin(v*pi) + (.04 if i == 1 else 0)
            thick = (.84+sin(v*pi)*.24) * (1-v**4)
            path.append((.273*f*sin(a), -.245*f*cos(a), z, width*thick, .024*thick))
        a = .5 * (start+end)*mirrored
        lock(path, pal, (sin(a), -cos(a), .28), 10, 11, under_hat=True)


def waves(pal, rng):
    # A connected underlayer prevents bright scalp gaps even in the deep S bends.
    def wave(a, v, offset):
        theta = a + .106*sin(6.8*v+2.7*a) + .052*sin(12*v+a)
        fall = 1.542 - v*(.419+.039*cos(7*a)) + .016*sin(a*6+v*4)
        r = .261 + .013*sin(v*11+3*a) - .046*v**2 + offset
        x = sin(theta)*r
        y = -cos(theta)*r*.92 + .112*v**2
        return (x, y, fall)

    def base(u, v):
        return tuck(wave(1.26+u*(tau-2.52), 1-v, -.015)), pal[0]
    grid(base, 36, 12, False)
    for k in range(14):
        a = 1.26 + k*(tau-2.52)/13
        width = rng.uniform(.046, .059)
        path = []
        for v, amount in [(0, .51), (.19, .89), (.44, 1.03), (.66, .93), (.83, .72), (.94, .45), (1.04, .012)]:
            x, y, z = wave(a, v, .008+.014*(k % 2))
            path.append((x, y, z, width*amount, .037*amount))
        tint = rng.uniform(.91, 1.08)
        lock(path, [shade(c, tint) for c in pal], (sin(a), -cos(a), .04), 19, 15, .18, True)
    for s in (-1, 1):
        lock([
            (s*.207, -.108, 1.612, .042, .022),
            (s*.246, -.111, 1.512, .062, .034),
            (s*.257, -.109, 1.431, .058, .041),
            (s*.233, -.141, 1.350, .047, .036),
            (s*.252, -.136, 1.270, .042, .033),
            (s*.268, -.106, 1.203, .034, .024),
            (s*.235, -.080, 1.156, .018, .018),
            (s*.204, -.117, 1.173, .001, .001),
        ], pal, (s*.72, -.8, .1), 25, 17, .24, True)
        lock([
            (s*.194, -.170, 1.566, .018, .019),
            (s*.237, -.146, 1.490, .026, .018),
            (s*.224, -.166, 1.406, .018, .013),
            (s*.204, -.184, 1.357, .010, .009),
            (s*.210, -.179, 1.321, .001, .001)
        ], pal, (s*.6, -.85, 0), 13, 10, under_hat=True)


def close_crop(pal, kind):
    elfin = kind in ("elf", "mia")
    for i in range(10):
        theta = 1.44 + i * (tau-2.88)/9
        z0 = 1.217 if kind == "santa" else 1.25
        if kind == "nora":
            z0 = 1.266
        z0 += .036*sin(5*theta) + .052*abs(sin(theta))
        path = []
        for v, width in ((0,.041),(.3,.056),(.58,.061),(.82,.043),(1,.002)):
            r = .25 + .025*sin(pi*v) - .054*v**3
            a = theta - .13*cos(v*4.4 + theta*1.6)
            path.append((r*sin(a), -.935*r*cos(a)+v*.05, 1.576-(1.576-z0)*v, width, width*.56))
        lock(path, pal, (sin(theta), -cos(theta), .03), 9, 9, under_hat=True)
    for s in (-1,1):
        tip = 1.338 if elfin else (1.198 if kind=="santa" else 1.294)
        lock([(s*.183,-.117,1.596,.031,.025), (s*.232,-.117,1.504,.05,.029),
              (s*.242,-.092,1.432,.04,.026), (s*.236,-.110,1.365,.029,.020),
              (s*.211,-.122,tip,.001,.001)], pal, (s*.83,-.68,0), 12, 11, under_hat=True)


def lathe(profile, color, columns=48, rib=0, relief=0):
    """Rows contain height, two radii, forward rise, depth shift and luminance."""
    def face(u, v):
        a = u*tau
        z, x, y, rise, shift, hue = profile[round(v*(len(profile)-1))]
        seam = .5-.5*cos(a*rib)
        rr = relief*seam
        return ((x+rr)*sin(a), -(y+rr)*cos(a)+shift, z+rise*cos(a)), shade(color, hue*(1-.17*seam))
    grid(face,columns,len(profile)-1)


def pipe(x, y, z, rise, shift, thickness, color, mat="cloth", n=56):
    tube([(x*sin(tau*i/n), -y*cos(tau*i/n)+shift, z+rise*cos(tau*i/n)) for i in range(n+1)],
         thickness, color, mat, sides=5)


def pom(center, radius, color, rng, fluffy=True):
    # Crimped yarn ends on a slightly flattened felt core.
    n = 44 if fluffy else 28
    rows = n // 2
    center = Vector(center)
    def face(u, v):
        a = tau*u
        t = (v-.5)*3.12
        p = Vector((sin(a)*cos(t),-cos(a)*cos(t),sin(t)))
        variation = .46*sin(11*a+16*t) + .32*sin(17*a-19*t) + .22*sin(46*t+a*3)
        return center+p*radius*(.96+.085*variation), shade(color,.91+.115*variation+.1*sin(t))
    grid(face,n,rows)
    for i in range(198 if fluffy else 68):
        a = i * 2.399963
        h = rng.uniform(-.88,1.)
        r = sqrt(1-h*h)
        p = Vector((r*sin(a),-r*cos(a),h))
        q = Vector((cos(a),sin(a),0))
        tube([center+p*radius*.8, center+(p*rng.uniform(.942,1.034)+q*.06)*radius,
              center+(p*.92+q*.14)*radius], [radius*.046,radius*.028,radius*.013],
             shade(color,rng.uniform(.84,1.1)), sides=4)


def holly(center, reversed_side=False):
    p = Vector(center)
    s = -1 if reversed_side else 1
    for theta, col in [(.33, 0x277058), (1.05, 0x175644), (2.24, 0x347A51)]:
        v = Vector((s*cos(theta), .37*cos(theta), sin(theta)))
        q = Vector((-s*sin(theta), -.37*sin(theta), cos(theta)))
        pts, colors, faces = [], [], []
        for i,w in enumerate([.001,.014,.010,.018,.009,.014,.001]):
            mid = p + v*.012*i - Vector((0,.005*sin(i*pi/6),0))
            pts.extend([mid-q*w,mid+Vector((0,-.006,0)),mid+q*w])
            colors.extend([col,shade(col,1.48),col])
            if i:
                k = i*3
                faces.extend([(k-3,k,k+1,k-2),(k-2,k+1,k+2,k-1)])
        mesh(pts, [f[::-1] for f in faces] if reversed_side else faces,colors)
    for x, z in [(-.012,.003),(.007,.014),(.01,-.004)]:
        ball(p+Vector((x,-.016,z)), .012, 0xDB2B3F, seg=9, rings=6)


def beanie(rng):
    wine = 0xA21F42
    lathe([
        (1.521,.219,.193,.047,0,.51), (1.504,.270,.245,.047,0,.68),
        (1.511,.289,.265,.047,0,.93), (1.528,.298,.271,.047,0,1.10),
        (1.564,.299,.272,.047,0,1.06), (1.590,.296,.270,.047,0,1),
        (1.603,.287,.262,.047,0,.91), (1.609,.266,.241,.047,0,.66)
    ], wine, 192, 64, .0067)
    pipe(.292,.268,1.517,.047,0,.006,0xC03856)
    pipe(.297,.271,1.531,.047,0,.0036,0xE79D65)
    pipe(.299,.272,1.585,.047,0,.0036,0xE79D65)
    pipe(.291,.266,1.601,.047,0,.006,0xCB3C52)

    # Raised eight-petal Fair Isle snowflakes and small diamond stitches on the cuff.
    for i in range(16):
        a = tau*i/16
        for j in range(9):
            theta = j*pi/4
            th = a if j<8 else a+pi/16
            length = .029 if j==8 else (.026 if j%2==0 else .021)
            if j==8:
                theta=pi*.5
            points = []
            for along, across in [(0,0),(.45,-.22),(1,0),(.45,.22)]:
                xx = cos(theta)*along - sin(theta)*across
                zz = sin(theta)*along + cos(theta)*across
                aa = th + length*xx/.291
                h = length*(zz-(.5 if j==8 else 0))
                points.append((.307*sin(aa),-.280*cos(aa),1.558+h+.047*cos(aa)))
            mesh(points, [(0,1,2,3)], IVORY if j%2==0 and j<8 else 0xF7AC71)
    profile = [
        (1.578,.275,.251,.047,.000), (1.615,.281,.258,.044,.003),
        (1.663,.274,.251,.039,.009), (1.709,.248,.224,.028,.016),
        (1.754,.209,.193,.018,.024), (1.791,.146,.143,.011,.032),
        (1.816,.079,.082,.005,.040),(1.828,.003,.003,0,.045)
    ]

    def crown(a, v, lift=0):
        z, x, y, rise, shift = eval_curve(profile,v)
        seam = .004*cos(a*36+.3*sin(12*v))
        return Vector(((x+lift+seam)*sin(a),shift-(y+lift+seam)*cos(a),z+rise*cos(a)+lift*v*.75))

    def fabric(u, v):
        val = .86 + .11*cos(36*tau*u) + .12*v
        return crown(u*tau,v), shade(wine,val)
    grid(fabric,144,12)
    for i in range(12):
        # Two strands physically pass over and under one another, never coplanar.
        a = i*tau/12
        for sign, color in [(-1,0xAC2444),(1,0xBB2D4B)]:
            p, radii = [], []
            for j in range(23):
                v = .063+.869*j/22
                phase = 4.5*pi*v
                lift = .006 + sign*.010*sin(phase)
                p.append(crown(a+sign*.098*cos(phase),v,lift))
                radii.append(.0132*min(1,(1-v)*3.6,v*10))
            tube(p,radii,color,sides=6)
        p = [crown(a+pi/12,.09+.78*j/11,.0035) for j in range(12)]
        tube(p,.0041,0xD44C59,sides=4)
    holly((.147,-.245,1.580))
    pom((0,.044,1.901),.101,0xF6D5B9,rng)


def baker(pal):
    # Swept spiral chignon. Each section rolls under the next one at the crown.
    center = Vector((.012,.164,1.694))
    ball(center,(.143,.123,.129),pal[0],seg=22,rings=14)
    for i in range(10):
        a = i*tau/10
        path = []
        for j in range(8):
            v = j/7
            angle = a + v*1.8
            r = .149*sin(.05+v*3.05)
            pos = center+Vector((r*sin(angle),-r*.86*cos(angle),-.129*cos(v*pi)))
            width = .002 + .058*sin(pi*v)
            path.append((*pos,width,.58*width))
        lock(path,pal,(sin(a+.9),-cos(a+.9),.32),12,9)
    lathe([
        (1.55,.203,.179,.039,0,.85),(1.501,.268,.244,.057,0,.83),
        (1.518,.279,.255,.056,0,1),(1.55,.281,.254,.052,.002,.91),
        (1.589,.259,.239,.050,.005,1),(1.64,.235,.210,.038,.005,.92),
        (1.693,.158,.154,.019,.014,1),(1.718,.061,.058,0,.024,.94),
        (1.720,.001,.001,0,.024,.98)
    ],0xFFE8C1,56)
    for h in (1.52,1.536):
        pipe(.280,.256,h,.056,0,.0033,0xBA5841)
    # Bow with a pinched centre and folded tails.
    for sign in (-1,1):
        p = [(.14,-.212,1.631,.024,.020),
             (.141+sign*.041,-.219,1.676,.040,.015),
             (.145+sign*.075,-.210,1.71,.031,.018),
             (.143+sign*.094,-.183,1.704,.022,.014),
             (.142+sign*.062,-.189,1.668,.029,.012),
             (.14,-.206,1.627,.017,.014)]
        lock(p,(0xBD8261,0xFFE8BE,0xFFF5DB),(0,-1,.12),15,10)
    ball((.14,-.222,1.63),(.035,.024,.027),0xEFD2A2,seg=12,rings=8)
    for s in (-1,1):
        p=[]
        for j in range(9):
            u = j/8
            th = tau*u*1.18
            p.append((s*(.237+.028*sin(th)),-.133+.025*cos(th),1.49-.198*u,
                      .026*(1-u**2),.018*(1-u**3)))
        lock(p,pal,(s*.65,-1,.08),17,9,under_hat=True)


def plaits(pal):
    for side in (-1,1):
        for j in range(3):
            p, radii = [], []
            for i in range(31):
                v = i/30
                a = v*tau*2.6+j*tau/3
                x = side*(.236 + .075*sin(pi*v*.75)+.024*cos(a))
                y = .051-.194*v+.014*sin(a*2)
                p.append((x,y,1.354-.285*v))
                radii.append(.027-.013*v)
            tube(p,radii,blend(pal[1],pal[2],.22*j),sides=6)
        ball((side*.289,-.143,1.065),(.035,.034,.023),GOLD,"metal",10,6)
        lock([(side*.288,-.143,1.071,.022,.019),(side*.295,-.14,1.028,.038,.026),
              (side*.326,-.13,.992,.030,.023),(side*.343,-.107,1.002,.001,.001)],
             pal,(side*.34,-1,0),9,9)


def peak(color, edging):
    # Curved leather visor with a contrasting stitched edge.
    def surface(u,v):
        a = (u-.5)*2.64
        outer = (1-v)*cos(a*1.14)
        x = (.276+.044*outer)*sin(a)
        y = -(.238+.098*outer)*cos(a)
        z = 1.51+.060*cos(a)-.039*outer
        return (x,y,z),shade(color,.83+.18*v)
    grid(surface,30,4,False)
    tube([surface(i/30,0)[0] for i in range(31)],.005,edging,sides=5)


def postie(pal):
    plaits(pal)
    peak(0x3E2730,0xA85A35)
    lathe([(1.55,.206,.188,.058,0,.72),(1.492,.273,.249,.058,0,.73),
           (1.549,.277,.255,.058,0,.87),(1.57,.295,.274,.054,0,.96),
           (1.602,.314,.298,.056,-.004,1),(1.647,.316,.296,.063,-.014,.95),
           (1.663,.302,.289,.065,-.012,1.02),(1.686,.218,.224,.052,-.01,.89),
           (1.727,.096,.091,.019,-.012,1),(1.730,.001,.001,0,-.012,.94)],
          0x0C5960,54)
    pipe(.281,.259,1.549,.058,0,.007,GOLD,"metal")
    pipe(.313,.295,1.655,.063,-.013,.005,0xEC8A49)
    ball((0,-.312,1.641),(.06,.015,.057),0xAE6625,"metal",14,8)
    # Enamel envelope with raised fold.
    mesh([(-.038,-.329,1.622),(.038,-.329,1.622),(.038,-.329,1.662),(-.038,-.329,1.662)],
         [(0,1,2,3)],IVORY)
    tube([(-.039,-.33,1.662),(0,-.331,1.635),(.039,-.33,1.662)],.0034,0x904021,sides=5)
    for s in (-1,1):
        for i in range(3):
            tube([(s*.041,-.318,1.626+.013*i),(s*(.076+.014*i),-.307,1.632+.016*i)],
                 [.007,.0025],GOLD,"metal",sides=5)


def floppy(santa, rng):
    if santa:
        path = [(0,0,1.535,.28,.258),(-.007,.01,1.618,.271,.235),
                (-.033,.035,1.737,.226,.189),(-.075,.062,1.787,.155,.145),
                (-.183,.095,1.798,.098,.103),(-.295,.107,1.751,.073,.071),
                (-.341,.102,1.67,.041,.049),(-.347,.077,1.563,.015,.013)]
        color = 0xB82234
    else:
        path = [(0,0,1.538,.269,.247),(-.006,.008,1.632,.259,.214),
                (.006,.023,1.729,.196,.18),(.071,.056,1.813,.139,.115),
                (.159,.082,1.849,.079,.084),(.269,.064,1.822,.05,.054),
                (.302,.046,1.757,.019,.027),(.308,.033,1.719,.007,.007)]
        color = 0x177153

    def felt(u,v):
        a = tau*u
        x,y,z,dx,dy = eval_curve(path,v)
        before = eval_curve(path,max(0,v-.001))
        after = eval_curve(path,min(1,v+.001))
        side = Vector((after[2]-before[2],0,before[0]-after[0])).normalized()
        ripple = sin(a*7 + 8*v) + .48*sin(a*11 - 9*v)
        radial = 1 + .048*ripple
        shift = cos(a)*.05*max(0,1-4*v)
        p = Vector((x,y-dy*radial*cos(a),z+shift)) + dx*radial*sin(a)*side
        return p,shade(color,.94+.091*ripple)
    grid(felt,48,23)
    if santa:
        def fur(u,v):
            a = u*tau
            b = (v-.5)*pi*1.51
            fluff = .13*sin(a*36 + 8*v) + .09*cos(a*25 - 6*v) + .06*cos(a*47+18*v)
            r = (1+fluff)*cos(b)*.036
            return ((.268+r)*sin(a),-(.241+r)*cos(a),1.54+.05*cos(a)+.065*sin(b)*(1+fluff*.48)),shade(0xFFF0D8,.95+.32*fluff)
        grid(fur,132,9)
        pom(path[-1][:3],.079,0xF9ECD7,rng,False)
    else:
        def band(u,v):
            a=tau*u
            teeth = (.5+.5*cos(9*a))**1.7
            r = .294 - .008*(2*v-1)**2 - .022*teeth*v
            return (r*sin(a),-.92*r*cos(a),1.481+.06*cos(a)+v*(.065+.067*teeth)),shade(0x8EB54C,.8+.22*v)
        grid(band,108,4)
        pipe(.289,.266,1.495,.06,0,.0066,GOLD)
        for j in range(9):
            a = j*tau/9
            ball((.264*sin(a),-.246*cos(a),1.609+.06*cos(a)),.013,GOLD,"metal",8,5)
        ball(path[-1][:3],.041,0xF1B747,"metal",16,8)
        tube([(.296,.035,1.679),(.31,.004,1.689),(.323,-.001,1.709)],.004,0x854517,sides=5)


def gentleman():
    # Curled sides on a dark felt homburg. A tiny brass cog holds down the ribbon.
    def brim(u,v):
        a=tau*u
        r = .278+.074*(1-v)
        z = 1.489+.061*cos(a) + (.052*sin(a)**2-.018)*(1-v)**2
        return (r*sin(a),-.908*r*cos(a),z),shade(0x253249,1.28-.52*v)
    grid(brim,64,5,False)
    tube([brim(i/64,0)[0] for i in range(65)],.007,0x141C2B,sides=6)
    lathe([(1.532,.208,.199,.05,0,.87),(1.484,.279,.251,.061,0,.68),
           (1.534,.281,.256,.061,0,.89),(1.656,.26,.237,.042,.007,1),
           (1.738,.264,.24,.032,.011,1),(1.781,.269,.243,.025,.014,1.05),
           (1.801,.251,.229,.021,.015,1.11),(1.803,.218,.191,.016,.015,.93),
           (1.789,.143,.106,.009,.014,.88),(1.782,.001,.001,0,.014,.94)],0x283449,56)
    lathe([(1.498,.28,.256,.061,0,.73),(1.504,.285,.26,.061,0,.90),
           (1.56,.281,.255,.061,0,1.18),(1.57,.272,.243,.06,0,.85)],0x702834)
    theta = -.83
    mid = Vector((.286*sin(theta),-.261*cos(theta),1.575))
    side = Vector((cos(theta),sin(theta),0))
    def gear(u,v):
        a = tau*u
        r = .016 + (1-v)*(.019+.006*(cos(10*a)>0))
        return mid+side*r*cos(a)+Vector((0,0,r*sin(a))), GOLD
    grid(gear,60,2,True,"metal")
    ball(mid,.012,0xB87937,"metal",10,6)


def newsboy():
    peak(0x51403B,0x93694D)
    lathe([(1.54,.206,.191,.054,0,.91),(1.484,.268,.238,.053,0,.79),
           (1.562,.277,.252,.058,0,1.1)],0x51403C)
    profile = [(1.521,.262,.239,.056,0),(1.538,.291,.275,.055,-.022),
               (1.573,.306,.285,.043,-.035),(1.625,.292,.268,.024,-.036),
               (1.691,.224,.201,.016,-.032),(1.732,.131,.109,.011,-.024),
               (1.749,.001,.001,0,-.023)]
    def panels(u,v):
        a = u*tau
        z,x,y,rise,shift=eval_curve(profile,v)
        panel = .5-.5*cos(a*8)
        extra = .017*panel*sin(v*pi)
        return ((x+extra)*sin(a),shift-(y+extra)*cos(a),z+rise*cos(a)),shade(0x776055,.79+panel*.24+.057*cos(v*60))
    grid(panels,80,14)
    for j in range(8):
        tube([panels(j/8,k/14)[0] for k in range(15)],.0035,0x524441,sides=5)
    ball((0,-.023,1.751),(.024,.024,.011),0x533A33,seg=12,rings=6)


def build(kind):
    bind("head")
    pal = PALETTES[kind]
    rng = Random(4473)
    shell(pal,kind=="visitor")
    fringe(pal, -1 if kind in ("nora","john","elf") else 1, .013 if kind=="nora" else 0)
    if kind=="visitor":
        waves(pal,rng)
        beanie(rng)
        return
    close_crop(pal,kind)
    if kind=="nora":
        baker(pal)
    elif kind=="mia":
        postie(pal)
    elif kind in ("elf","santa"):
        floppy(kind=="santa",rng)
    elif kind=="john":
        gentleman()
    elif kind=="walker":
        newsboy()
