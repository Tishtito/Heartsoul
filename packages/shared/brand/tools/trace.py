"""Trace the Heart and Soul logo (rendered at 600 dpi) into SVG paths."""
import sys, json
import cv2, numpy as np

src = sys.argv[1]
im = cv2.imread(src)
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
H, W = g.shape
S = 600 / 72  # px per pt; output coords in pt (page is 521 pt wide)

def paths(mask, eps=0.9):
    cs, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < 6:
            continue
        a = cv2.approxPolyDP(c, eps, True).reshape(-1, 2) / S
        out.append("M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in a) + "Z")
    return "".join(out)

# Dancer: the large yellow shape in the middle band
yel = cv2.inRange(hsv, (18, 120, 150), (40, 255, 255))
band = np.zeros_like(yel); band[int(H*.15):int(H*.72), :int(W*.55)] = 255
yel = cv2.bitwise_and(yel, band)
n, lab, st, _ = cv2.connectedComponentsWithStats(yel)
i = max(range(1, n), key=lambda k: st[k, 4])
dancer = (lab == i).astype(np.uint8) * 255
dancer = cv2.morphologyEx(dancer, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
dx, dy, dw, dh = st[i, :4]

dark = (g < 110).astype(np.uint8) * 255
x0, x1 = int(W*.44), int(W*.9)
lines = {"Heart": (848, 1116), "and": (1223, 1491), "Soul": (1592, 1866), "STUDIO": (1998, 2089),
         "tag1": (2210, 2272), "tag2": (2314, 2369)}
out = {"dancer": {"d": paths(dancer), "bbox": [dx/S, dy/S, dw/S, dh/S]}}
for name, (a, b) in lines.items():
    m = np.zeros_like(dark); m[a-4:b+4, x0:x1] = dark[a-4:b+4, x0:x1]
    if name == "Heart":
        # The dancer's hand covers the H's left stem; rebuild it by mirroring the right half of the H.
        top = m[a:a+40, :]
        cols = np.nonzero(top.sum(0))[0]
        # first glyph = H: contiguous run of columns from the left at the top serif row
        hx0 = cols.min(); hx1 = hx0
        while hx1 + 1 in set(cols): hx1 += 1
        # H spans both top serifs: extend to the second serif run
        runs = np.split(cols, np.where(np.diff(cols) > 1)[0] + 1)
        hx1 = runs[1].max()
        Hm = m[:, hx0:hx1+1]
        m[:, hx0:hx1+1] = np.maximum(Hm, Hm[:, ::-1])
    ys, xs = np.nonzero(m)
    out[name] = {"d": paths(m, 0.7), "bbox": [xs.min()/S, ys.min()/S, (xs.max()-xs.min()+1)/S, (ys.max()-ys.min()+1)/S]}
json.dump(out, open(sys.argv[2], "w"))
print({k: [round(v, 1) for v in o["bbox"]] for k, o in out.items()}, {k: len(o["d"]) for k, o in out.items()})
