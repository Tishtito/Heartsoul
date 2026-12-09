"""Build the Heart and Soul brand files (SVG logos + icon set) from traced paths."""
import json, os, subprocess, sys

P = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

YELLOW = "#FDD908"
INK = "#1A1A1A"
WHITE = "#FFFFFF"


def bbox(*names):
    xs, ys, xe, ye = [], [], [], []
    for n in names:
        x, y, w, h = P[n]["bbox"]
        xs.append(x); ys.append(y); xe.append(x + w); ye.append(y + h)
    return min(xs), min(ys), max(xe), max(ye)


def svg(view, body, title):
    x, y, w, h = view
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}" '
            f'role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')


def path(name, fill, transform=None):
    t = f' transform="{transform}"' if transform else ""
    return f'<path fill="{fill}" fill-rule="evenodd"{t} d="{P[name]["d"]}"/>'


def write(name, text):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(text)


# 1. Dancer mark on its own (yellow)
x0, y0, x1, y1 = bbox("dancer")
pad = 2
write("mark.svg", svg((x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), path("dancer", YELLOW), "Heart and Soul"))

# 2. Full logo as designed: dancer + Heart / and / Soul + STUDIO
words = ["Heart", "and", "Soul", "STUDIO"]
x0, y0, x1, y1 = bbox("dancer", *words)
pad = 4
view = (x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)
for suffix, ink in (("", INK), ("-light", WHITE)):
    body = path("dancer", YELLOW) + "".join(path(w, ink) for w in words)
    write(f"logo{suffix}.svg", svg(view, body, "Heart and Soul Studio"))

# 3. Horizontal lockup: dancer + "Heart and Soul" on one line + STUDIO under it (for app headers)
#    Words are moved onto one baseline (none of them has descenders, so the bbox bottom is the baseline).
space = 12.0
hx, hy, hw, hh = P["Heart"]["bbox"]
baseline = hy + hh
cursor = hx
parts = []
for w in ["Heart", "and", "Soul"]:
    x, y, ww, h = P[w]["bbox"]
    dx, dy = cursor - x, baseline - (y + h)
    parts.append((w, dx, dy))
    cursor += ww + space
line_w = cursor - space - hx

# dancer scaled to ~1.9x the text height, placed left of the text
dx0, dy0, dw, dh = P["dancer"]["bbox"]
target_h = hh * 2.15
s = target_h / dh
gap = 6.0
text_x = hx
dancer_x = text_x - gap - dw * s
mid = hy + hh / 2 + 7  # text block centre (line + STUDIO)
dancer_y = mid - target_h / 2 - 3
sx, sy, sw, sh = P["STUDIO"]["bbox"]
st_s = 0.82
studio_t = f"translate({text_x - sx * st_s:.2f} {baseline + 6 - sy * st_s:.2f}) scale({st_s})"
studio_bottom = baseline + 6 + sh * st_s

for suffix, ink in (("", INK), ("-light", WHITE)):
    body = f'<g transform="translate({dancer_x - dx0 * s:.2f} {dancer_y - dy0 * s:.2f}) scale({s:.4f})">{path("dancer", YELLOW)}</g>'
    body += "".join(path(w, ink, f"translate({dx:.2f} {dy:.2f})") for w, dx, dy in parts)
    body += path("STUDIO", ink, studio_t)
    vx0 = dancer_x - 2
    vy0 = min(dancer_y, hy) - 2
    vx1 = hx + line_w + 2
    vy1 = max(dancer_y + target_h, studio_bottom) + 2
    write(f"logo-horizontal{suffix}.svg", svg((vx0, vy0, vx1 - vx0, vy1 - vy0), body, "Heart and Soul Studio"))

# 4. App icon: yellow dancer on an ink tile
def icon(size, scale, radius, bg=INK, bold=0):
    dx0, dy0, dw, dh = P["dancer"]["bbox"]
    s = size * scale / dh
    tx = (size - dw * s) / 2 - dx0 * s
    ty = (size - dh * s) / 2 - dy0 * s
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="Heart and Soul">'
            f'<title>Heart and Soul</title><rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>'
            f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})">'
            + (f'<path fill="{YELLOW}" stroke="{YELLOW}" stroke-width="{bold}" stroke-linejoin="round" d="{P["dancer"]["d"]}"/>' if bold else path("dancer", YELLOW))
            + '</g></svg>\n')

write("icon.svg", icon(512, 0.80, 112))           # favicon.svg and in-app icon
write("favicon.svg", icon(512, 0.88, 96, bold=7))  # thicker dancer so it reads at 16-32 px
write("icon-square.svg", icon(512, 0.80, 0))       # apple-touch-icon (iOS rounds it)
write("icon-maskable.svg", icon(512, 0.58, 0))     # Android maskable: dancer inside the safe zone

# 5. Social share image (1200 x 630): light grey like the original artwork
x0, y0, x1, y1 = bbox("dancer", *words)
lw, lh = x1 - x0, y1 - y0
s = 470 / lh
tx = 600 - lw * s / 2 - x0 * s
ty = 315 - lh * s / 2 - y0 * s - 10
og = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#E4E4E2"/>'
      f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})">{path("dancer", YELLOW)}{"".join(path(w, INK) for w in words)}</g></svg>\n')
write("og-image.svg", og)

# Rasters
def png(src, dst, size, h="square"):
    args = ["rsvg-convert", "-w", str(size)]
    if h is not None:
        args += ["-h", str(size if h == "square" else h)]
    subprocess.run([*args, "-o", os.path.join(OUT, dst), os.path.join(OUT, src)], check=True)

for sz in (16, 32, 48):
    png("favicon.svg", f"_fav{sz}.png", sz)
png("icon-square.svg", "apple-touch-icon.png", 180)
png("icon.svg", "icon-192.png", 192)
png("icon.svg", "icon-512.png", 512)
png("icon-maskable.svg", "icon-maskable-512.png", 512)
png("og-image.svg", "og-image.png", 1200, 630)
png("logo.svg", "logo.png", 1200, None)
subprocess.run(["convert", *(os.path.join(OUT, f"_fav{s}.png") for s in (16, 32, 48)), os.path.join(OUT, "favicon.ico")], check=True)
for s in (16, 32, 48):
    os.remove(os.path.join(OUT, f"_fav{s}.png"))
print(sorted(os.listdir(OUT)))
