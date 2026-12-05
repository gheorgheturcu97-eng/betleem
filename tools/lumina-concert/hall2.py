# The hall as it will be dressed for the concert (owner's sketch, 5 Dec): burgundy velvet from the ceiling to the floor
# around the screen, and a white voile over it where the picture is projected. The three LED bars on the floor light
# them from below: left and right on the velvet, the centre one on the voile.
#   python3 hall2.py [look …]   → hall/v-<look>.jpg
import cv2, numpy as np, sys, os
import hall as h
from hall import P, poly, bgr, put, screen_img, H, W, K, I, D, CENTRE, TV_L, TV_R, mCeil, mAlc, mRest, focus, xs, ys

YF = 986.0                                                # where the fabric meets the stage floor
VEL = [(611, 590), (993, 590), (993, YF), (611, YF)]      # the velvet, ceiling to floor (the ceiling mask cuts its top)
VOI = [(625, 590), (903, 590), (903, YF), (625, YF)]      # the white voile, in front of it
PEL = [(606, 590), (1062, 590), (1062, 668), (606, 668)]  # the pelmet across the top (drawn only below the ceiling line)
px = xs/K + h.X0; py = ys/K + h.Y0                        # photo coordinates of every pixel
mVel = poly(VEL, 1.2)*(1 - mCeil); mVoi = poly(VOI, 1.2)*(1 - mCeil)
top = np.clip((py - 600)/40, 0, 1)                        # how far below the ceiling line a point is (for the pelmet's short drop)
ceilEdge = cv2.GaussianBlur(mCeil, (0, 0), 14*K)          # ≈ distance from the ceiling line
mPel = poly(PEL, 1.0)*(1 - mCeil)*np.clip((ceilEdge - 0.16)/0.10, 0, 1)
rng = np.random.default_rng(3)
def folds(period, depth, seed, sharp=1.6):
    x = px[0]; ph = np.cumsum(1 + 0.55*np.interp(x, np.linspace(x[0], x[-1], 40), rng.normal(0, 1, 40)))/K
    f = 0.5 + 0.5*np.cos(ph*2*np.pi/period + seed)
    f = (1 - depth) + depth*f**sharp
    sway = 1 + 0.03*np.sin(py/37.0 + px/11.0)             # a fold is never a perfectly straight line
    return np.tile(f, (H, 1))*sway
fVel, fVoi = folds(13.0, 0.72, 1.0), folds(21.0, 0.20, 2.2, 1.0)
VELVET = np.array([0.050, 0.014, 0.27], np.float32)       # what burgundy velvet gives back (b, g, r)
VOILE = np.array([0.88, 0.90, 0.92], np.float32)
BARS = {'L': 617, 'C': 764, 'R': 948}
def uplight(xb, half, soft):                              # a bar on the floor: brightest at the bottom, fading upward
    d = np.clip((np.abs(px - xb) - half)/soft, 0, None); horiz = np.exp(-d*d)
    up = np.clip((py - 640)/(YF - 640), 0, 1)**1.55
    return horiz*up*np.clip((YF + 6 - py)/8, 0, 1)

NIGHT, ICE, BURG, AMB, GOLD, WARM = (0.0, 0.13, 1.0), (0.24, 0.44, 1.0), (1.0, 0.0, 0.11), (1.0, 0.35, 0.0), (1.0, 0.55, 0.12), (1.0, 0.70, 0.30)

def render(name, L):
    lit = (mCeil[..., None]*bgr(L['ceil'][0])*L['ceil'][1] + mAlc[..., None]*bgr(L['alc'][0])*L['alc'][1]
           + (mRest*focus)[..., None]*(bgr(L['ceil'][0])*L['ceil'][1]*0.55 + bgr(L['alc'][0])*L['alc'][1]*0.45))
    room = (I[..., None]**1.12)*lit*2.3 + (I**1.2)[..., None]*np.array([0.030, 0.024, 0.020], np.float32)*L.get('fill', 1.0)
    # the light that reaches the fabric: a little of the room's, and the bars from below
    amb = cv2.GaussianBlur(room, (0, 0), 30*K)*0.30 + np.array([0.010, 0.009, 0.009], np.float32)
    light = amb.copy()
    for k, (half, soft) in {'L': (10, 46), 'C': (112, 40), 'R': (34, 50)}.items():
        if L['bars'].get(k): col, lv = L['bars'][k]; light += uplight(BARS[k], half, soft)[..., None]*bgr(col)*lv*1.25
    E = np.zeros((H, W, 3), np.float32); M = np.zeros((H, W), np.float32); Ec = np.zeros((H, W, 3), np.float32); Mc = np.zeros((H, W), np.float32)
    put(Ec, Mc, screen_img(L['C'], None), CENTRE, L.get('cGain', 0.92)); Mc = np.clip(Mc, 0, 1)
    put(E, M, screen_img(L['plate'], 'L'), TV_L, L.get('sGain', 0.8)); put(E, M, screen_img(L['plate'], 'R'), TV_R, L.get('sGain', 0.8)); M = np.clip(M, 0, 1)
    light += 0.10*cv2.GaussianBlur(Ec, (0, 0), 26*K)       # the projected picture lights the cloth around it a little
    velvet = light*VELVET*fVel[..., None]*1.25 + (light**1.6)*np.array([0.012, 0.010, 0.035], np.float32)*fVel[..., None]**3   # the pile catches a sheen
    voile = light*VOILE*fVoi[..., None]*0.90 + velvet*0.06
    proj = Ec*(0.90 + 0.10*fVoi[..., None])                # the picture on the voile: the folds show a little
    voile = voile + proj*Mc[..., None]
    room = room*(1 - mVel[..., None]) + velvet*mVel[..., None]
    room = room*(1 - mPel[..., None]) + (light*VELVET*1.25*(0.75 + 0.25*fVel[..., None]))*mPel[..., None]
    room = room*(1 - mVoi[..., None]) + voile*mVoi[..., None]
    floor = np.clip((py - YF)/26, 0, 1)*np.clip(1 - (py - YF)/120, 0, 1)   # the bars also graze the stage floor in front of them
    for k, (half, soft) in {'L': (10, 60), 'C': (112, 60), 'R': (34, 60)}.items():
        if L['bars'].get(k): col, lv = L['bars'][k]; d = np.clip((np.abs(px - BARS[k]) - half)/soft, 0, None); room += (np.exp(-d*d)*floor*np.clip(I*2.2, 0, 1))[..., None]*bgr(col)*lv*0.30
    spill = 0.34*cv2.GaussianBlur(E, (0, 0), 7) + 0.26*cv2.GaussianBlur(E, (0, 0), 28) + 0.36*cv2.GaussianBlur(E, (0, 0), 110)
    room += spill*(0.22 + 0.78*np.clip(I*1.7, 0, 1))[..., None]
    room = 1 - np.exp(-room*1.75)
    lum = room @ np.array([0.1, 0.6, 0.3], np.float32); warm = np.clip((room[..., 2] - room[..., 0])*6, 0, 1); dark = 1 - np.clip((lum - 0.05)/0.55, 0, 1)
    room[..., 1] *= 1 - 0.16*warm*dark; room[..., 0] *= 1 - 0.30*warm*dark
    out = room*(1 - M[..., None]) + np.clip(E + 0.5*cv2.GaussianBlur(E, (0, 0), 3), 0, 1)*M[..., None]
    edge = cv2.GaussianBlur(M, (0, 0), 1.2) - cv2.erode(M, np.ones((5, 5), np.uint8)); out *= (1 - 0.75*np.clip(edge, 0, 1))[..., None]
    out += np.random.default_rng(7).normal(0, 0.010, out.shape).astype(np.float32)
    out = cv2.resize(np.clip(out, 0, 1), (2000, int(H*2000/W)), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{D}/hall/v-{name}.jpg', (out*255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); print(name, out.shape)

pl = lambda n: f'{D}/plate/{n}.png'
tx = lambda n: f'{D}/text/{n}.png' if os.path.exists(f'{D}/text/{n}.png') else f'{D}/plate/{n}-C.png'
def look(plate, bars, **kw): d = dict(plate=pl(plate), C=tx(plate), bars=bars); d.update(kw); return d
A = lambda c, v: (c, v)
LOOKS = {
  'noapte':  look('noapte',  {'C': A(NIGHT, .55)}, ceil=(h.DEEP, 0.10), alc=(h.BLUE, 0.08), fill=1.4),
  'raza':    look('raza',    {'C': A(ICE, .55)}, ceil=(h.DEEP, 0.12), alc=(h.BLUE, 0.06), fill=1.3),
  'zori':    look('cortina', {'L': A(BURG, .6), 'C': A(GOLD, .6), 'R': A(BURG, .6)}, ceil=(h.DEEP, 0.12), alc=(h.AMBER, 0.30), fill=1.2),
  'aur':     look('aur',     {'L': A(AMB, .8), 'C': A(GOLD, 1.0), 'R': A(AMB, .8)}, ceil=(h.GOLD, 0.13), alc=(h.GOLD, 0.60)),
  'slava':   look('slava',   {'L': A(GOLD, 1.0), 'C': A(WARM, 1.0), 'R': A(GOLD, 1.0)}, ceil=(h.GOLD, 0.24), alc=(h.WARM, 0.80)),
  'val1':    look('val',     {'L': A(GOLD, 1.0), 'C': A(GOLD, .35), 'R': A(GOLD, .15)}, ceil=(h.AMBER, 0.09), alc=(h.GOLD, 0.45)),
  'val2':    look('val',     {'L': A(GOLD, .35), 'C': A(GOLD, 1.0), 'R': A(GOLD, .35)}, ceil=(h.AMBER, 0.09), alc=(h.GOLD, 0.45)),
  'val3':    look('val',     {'L': A(GOLD, .15), 'C': A(GOLD, .35), 'R': A(GOLD, 1.0)}, ceil=(h.AMBER, 0.09), alc=(h.GOLD, 0.45)),
  'centru':  look('ieslea',  {'C': A(WARM, 1.0)}, ceil=(h.AMBER, 0.04), alc=(h.AMBER, 0.14), fill=1.2),
}
if __name__ == '__main__':
    os.makedirs(f'{D}/hall', exist_ok=True)
    for n in (sys.argv[1:] or list(LOOKS)): render(n, dict(LOOKS[n]))
