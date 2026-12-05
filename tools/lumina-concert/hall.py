# The proposal on the owner's own photo of the hall: the big centre screen (not installed yet), the two side screens as
# ambience, and the lights in the colours of each moment. A simulation: the photo (lit red) is turned into a map of
# "how much light reaches each place", then lit again in new colours; the screens are drawn in and their light spills.
#   python3 hall.py <look> [<look> …]      → hall/<look>.jpg
import cv2, numpy as np, sys, os
D = os.path.dirname(os.path.abspath(__file__))
X0, Y0, X1, Y1, K = 96, 398, 1512, 1130, 2
base = cv2.imread(f'{D}/hall-red.png').astype(np.float32)/255.0
big = cv2.resize(base[Y0:Y1, X0:X1], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
H, W = big.shape[:2]
P = lambda pts: np.array([[(x - X0)*K, (y - Y0)*K] for x, y in pts], np.float32)

# ---- the places in the photo (photo coordinates)
CENTRE = [(632, 656), (896, 656), (896, 804.5), (632, 804.5)]                    # the new screen: ~3 m wide, hung high
TV_L = [(195, 682), (406, 703), (403.5, 821), (193.5, 807.5)]
TV_R = [(1339.5, 741), (1506, 743), (1504, 836.5), (1334, 836.5)]
ALC_L = [(440, 790), (482, 757), (538, 760), (582, 803), (582, 972), (440, 972)]
ALC_R = [(1077, 830), (1150, 783), (1218, 783), (1292, 828), (1292, 972), (1076, 972)]
CEIL = [(0, 0), (1512, 0), (1512, 738), (1400, 716), (1300, 694), (1200, 672), (1100, 655), (1050, 648), (948, 678), (880, 650), (800, 620), (715, 611), (605, 640), (602, 612), (405, 628), (300, 641), (200, 653), (96, 668), (0, 680)]
COL_L = [(607, 815), (680, 815), (680, 985), (607, 985)]
COL_R = [(842, 815), (918, 815), (918, 985), (842, 985)]
BLOCK = [(690, 800), (835, 800), (835, 985), (690, 985)]
F1, F2 = (985, 540), (1265, 562)                                                 # the two heads on the truss

def poly(pts, blur=0.0):
    m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.round(P(pts)*16).astype(np.int32)], 1.0, lineType=cv2.LINE_AA, shift=4)
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m

# ---- how much light reaches each place (from the red photo: red carries it, green keeps the detail in the hot spots)
I = (big[..., 2] + 0.6*big[..., 1])/1.6
I = cv2.bilateralFilter(I, 9, 0.06, 5)
for q in (TV_L, TV_R):                                                           # the TVs' own light is not room light
    m = poly(q, 3); I = I*(1 - m) + cv2.GaussianBlur(I, (0, 0), 25)*m*0.5
mCeil = poly(CEIL, 3)
mAlc = np.clip(poly(ALC_L, 9)*1.15 + poly(ALC_R, 9)*1.15 + 0.30*(poly(ALC_L, 60) + poly(ALC_R, 60)), 0, 1)*(1 - mCeil)   # the niche itself, and a little of its light on the wall and floor around
mRest = np.clip(1 - mCeil - mAlc, 0, 1)
wood = np.clip(poly(COL_L, 7) + poly(COL_R, 7) + poly(BLOCK, 7), 0, 1)
yy = np.mgrid[0:H, 0:W][0].astype(np.float32)/K + Y0
grazeUp = np.clip((yy - 808)/(985 - 808), 0, 1)**1.35*wood                       # light from bars on the floor, fading upward
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
# the light belongs to the stage: the walls far from it and the seats stay darker than in the photo (it was a long exposure)
_cx, _cy = P([(770, 860)])[0]
focus = 0.30 + 0.70*np.exp(-(((xs - _cx)/(520*K))**2 + ((ys - _cy)/(250*K))**2))

BLUE, DEEP = (0.10, 0.24, 1.0), (0.05, 0.12, 0.62)
AMBER, GOLD, WARM, WHITE = (1.0, 0.44, 0.07), (1.0, 0.58, 0.14), (1.0, 0.78, 0.50), (1.0, 0.93, 0.84)
bgr = lambda c: np.array(c[::-1], np.float32)

def beam(F, T, w0, w1, col, gain, soft=7):
    f, t = P([F])[0], P([T])[0]; d = t - f; L = np.linalg.norm(d); d /= L; n = np.array([-d[1], d[0]])
    m = np.zeros((H, W), np.float32)
    cv2.fillPoly(m, [np.int32([f - n*w0*K, f + n*w0*K, t + n*w1*K, t - n*w1*K])], 1.0, lineType=cv2.LINE_AA)
    along = ((xs - f[0])*d[0] + (ys - f[1])*d[1])/L
    m = cv2.GaussianBlur(m, (0, 0), soft*K)*np.clip(1.10 - along*0.85, 0, 1)*np.clip(along*10, 0, 1)
    return m[..., None]*bgr(col)*gain

def screen_img(path, crop):                                                      # crop: 'L' | 'C' | 'R' of a 3-screen picture, or None
    im = cv2.imread(path).astype(np.float32)/255.0
    if crop: w = im.shape[1]//3; im = im[:, {'L': 0, 'C': 1, 'R': 2}[crop]*w:({'L': 0, 'C': 1, 'R': 2}[crop] + 1)*w]
    return im

def put(E, M, img, quad, gain):
    q = P(quad); x0, y0 = np.floor(q.min(0)).astype(int) - 2; x1, y1 = np.ceil(q.max(0)).astype(int) + 2
    w = max(8, int((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3]))/2)); h = max(8, int((np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1]))/2))
    small = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
    T = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q)
    E += cv2.warpPerspective(small*gain, T, (W, H), flags=cv2.INTER_LINEAR)
    m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.round(q*16).astype(np.int32)], 1.0, lineType=cv2.LINE_AA, shift=4); M += m

def render(name, L):
    # 1. the room, lit again
    lit = (mCeil[..., None]*bgr(L['ceil'][0])*L['ceil'][1] + mAlc[..., None]*bgr(L['alc'][0])*L['alc'][1]
           + (mRest*focus)[..., None]*(bgr(L['ceil'][0])*L['ceil'][1]*0.55 + bgr(L['alc'][0])*L['alc'][1]*0.45))
    room = (I[..., None]**1.12)*lit*2.3 + (I**1.2)[..., None]*np.array([0.030, 0.024, 0.020], np.float32)*L.get('fill', 1.0)   # a breath of light everywhere: the hall is never a black hole
    if L.get('graze'): room += (np.clip(I*2.6, 0, 1)**0.8*grazeUp)[..., None]*bgr(L['graze'][0])*L['graze'][1]*1.5
    if L.get('cross'): room += (poly(ALC_R, 6)*np.clip(I*1.4, 0, 1))[..., None]*bgr(L['cross'][0])*L['cross'][1]
    # 2. the three screens
    E = np.zeros((H, W, 3), np.float32); M = np.zeros((H, W), np.float32)
    put(E, M, screen_img(L['C'], None), CENTRE, L.get('cGain', 1.0))
    put(E, M, screen_img(L['plate'], 'L'), TV_L, L.get('sGain', 0.8))
    put(E, M, screen_img(L['plate'], 'R'), TV_R, L.get('sGain', 0.8))
    M = np.clip(M, 0, 1)
    spill = 0.34*cv2.GaussianBlur(E, (0, 0), 7) + 0.26*cv2.GaussianBlur(E, (0, 0), 28) + 0.36*cv2.GaussianBlur(E, (0, 0), 110)
    room += spill*(0.22 + 0.78*np.clip(I*1.7, 0, 1))[..., None]
    for b in L.get('beams', []): room += beam(*b)
    room = 1 - np.exp(-room*1.75)                                                # bright light clips softly, like in the photo (a little brighter than the eye would see it, so the hall can be read on a phone)
    lum = room @ np.array([0.1, 0.6, 0.3], np.float32); warm = np.clip((room[..., 2] - room[..., 0])*6, 0, 1); dark = 1 - np.clip((lum - 0.05)/0.55, 0, 1)
    room[..., 1] *= 1 - 0.16*warm*dark; room[..., 0] *= 1 - 0.30*warm*dark       # warm light stays amber in the shadows, never olive
    out = room*(1 - M[..., None]) + np.clip(E + 0.5*cv2.GaussianBlur(E, (0, 0), 3), 0, 1)*M[..., None]
    out += 0.10*cv2.GaussianBlur(E, (0, 0), 5)*(1 - M[..., None])               # the edge of a bright screen blooms a little
    edge = cv2.GaussianBlur(M, (0, 0), 1.2) - cv2.erode(M, np.ones((5, 5), np.uint8)); out *= (1 - 0.75*np.clip(edge, 0, 1))[..., None]   # a thin dark frame
    out += np.random.default_rng(7).normal(0, 0.010, out.shape).astype(np.float32)
    out = cv2.resize(np.clip(out, 0, 1), (2400, int(H*2400/W)), interpolation=cv2.INTER_AREA)
    os.makedirs(f'{D}/hall', exist_ok=True); cv2.imwrite(f'{D}/hall/{name}.jpg', (out*255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(name, out.shape)

pl = lambda n: f'{D}/plate/{n}.png'
tx = lambda n: f'{D}/text/{n}.png' if os.path.exists(f'{D}/text/{n}.png') else None
def look(plate, **kw):
    d = dict(plate=pl(plate), C=tx(plate) or pl(plate)); d.update(kw)
    if not tx(plate): d['Ccrop'] = True
    return d
STAGE_C, STAGE_L, STAGE_R = (770, 985), (690, 990), (1010, 990)
LOOKS = {
  'noapte':  look('noapte',  ceil=(DEEP, 0.12), alc=(BLUE, 0.10), fill=1.5),
  'raza':    look('raza',    ceil=(DEEP, 0.17), alc=(AMBER, 0.20), graze=(AMBER, 0.12), fill=1.3),
  'cortina': look('cortina', ceil=(DEEP, 0.15), alc=(AMBER, 0.44), graze=(AMBER, 0.34), fill=1.2),
  'aur':     look('aur',     ceil=(GOLD, 0.15), alc=(GOLD, 0.70), graze=(GOLD, 0.65), beams=[(F1, STAGE_L, 2.5, 30, WARM, 0.15), (F2, STAGE_R, 2.5, 30, WARM, 0.15)]),
  'cer':     look('cer',     ceil=(DEEP, 0.22), alc=(WARM, 0.50), graze=(WARM, 0.38), beams=[(F1, (985, 1010), 2.5, 20, WHITE, 0.22), (F2, (1265, 1030), 2.5, 20, WHITE, 0.22)]),
  'slava':   look('slava',   ceil=(GOLD, 0.26), alc=(WARM, 0.80), graze=(GOLD, 0.90), beams=[(F1, (610, 985), 2.5, 36, WARM, 0.20), (F2, (1110, 990), 2.5, 36, WARM, 0.20)]),
  'pace':    look('pace',    ceil=(AMBER, 0.07), alc=(WARM, 0.26), graze=(AMBER, 0.22), cross=(WARM, 0.45), fill=1.3),
  'betleem': look('betleem', ceil=(DEEP, 0.24), alc=(AMBER, 0.24), graze=(AMBER, 0.16), fill=1.2),
  'ieslea':  look('ieslea',  ceil=(AMBER, 0.04), alc=(AMBER, 0.32), graze=(AMBER, 0.26), fill=1.3),
  'pamant':  look('pamant',  ceil=(DEEP, 0.20), alc=(GOLD, 0.34), graze=(GOLD, 0.22), fill=1.2),
  'val':     look('val',     ceil=(AMBER, 0.10), alc=(GOLD, 0.60), graze=(GOLD, 0.50)),
}
if __name__ == '__main__':
    for n in (sys.argv[1:] or list(LOOKS)):
        L = dict(LOOKS[n])
        if L.pop('Ccrop', False):                                                # no text version yet: the centre third of the wide picture
            im = cv2.imread(L['C']); w = im.shape[1]//3; cv2.imwrite(f'{D}/_c.png', im[:, w:2*w]); L['C'] = f'{D}/_c.png'
        render(n, L)
