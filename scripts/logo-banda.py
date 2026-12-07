# Superpone el logo real (public/brand/hiper-pozuelo-logo-transparent.png, blanco) sobre la banda roja lisa
# de las portadas, con la perspectiva de la banda medida en la propia foto.
# Uso: python -I logo_overlay.py entrada.png salida.png
import sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert("RGB")
a = np.asarray(img).astype(np.int32)
H, W, _ = a.shape
r, g, b = a[..., 0], a[..., 1], a[..., 2]
red = (r > 90) & (r > 2.6 * g) & (r > 2.2 * b)

# Bordes de la banda por fila (tramo rojo más largo en la mitad izquierda), en la parte baja de la cara frontal.
rows, L, R = [], [], []
for y in range(int(H * 0.42), int(H * 0.95)):
    xs = np.flatnonzero(red[y, : int(W * 0.6)])
    if len(xs) < 20:
        continue
    runs = np.split(xs, np.flatnonzero(np.diff(xs) > 2) + 1)
    run = max(runs, key=len)
    if len(run) < 20:
        continue
    rows.append(y); L.append(run[0]); R.append(run[-1])
rows, L, R = map(np.array, (rows, L, R))
w = np.median(R - L)
ok = np.abs((R - L) - w) < w * 0.15  # fuera la lengüeta y ruidos
rows, L, R = rows[ok], L[ok], R[ok]
fl = np.polyfit(rows, L, 1)
fr = np.polyfit(rows, R, 1)
top, bot = rows.min(), rows.max()
pad = w * 0.2
y0 = top + (bot - top) * 0.2
y1 = bot - (bot - top) * 0.08
xl = lambda y: np.polyval(fl, y) + pad
xr = lambda y: np.polyval(fr, y) - pad

logo = Image.open("public/brand/hiper-pozuelo-logo-transparent.png").convert("RGBA").rotate(90, expand=True)  # se lee de abajo arriba
lw, lh = logo.size
# Ajuste de proporción: el logo ocupa el ancho de la banda; el alto según su proporción, centrado en [y0, y1].
band_w = xr((y0 + y1) / 2) - xl((y0 + y1) / 2)
need = band_w * lh / lw
cy = (y0 + y1) / 2
if need < (y1 - y0):
    y0, y1 = cy - need / 2, cy + need / 2
quad = [(xl(y0), y0), (xr(y0), y0), (xr(y1), y1), (xl(y1), y1)]  # TL TR BR BL en la foto


def coeffs(dst_pts, src_pts):
    A, B = [], []
    for (x, y), (u, v) in zip(dst_pts, src_pts):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float))


c = coeffs(quad, [(0, 0), (lw, 0), (lw, lh), (0, lh)])
warped = logo.transform((W, H), Image.Transform.PERSPECTIVE, tuple(c), Image.Resampling.BICUBIC)
# El blanco del logo sigue la luz de la banda (más oscuro donde la banda está en sombra).
lum = a.max(axis=2).astype(np.float32)
band_lum = np.percentile(lum[red], 90)
shade = np.clip(lum / band_lum, 0.55, 1.0)
wa = np.asarray(warped).astype(np.float32)
alpha = wa[..., 3:4] / 255 * 0.96
col = wa[..., :3] * shade[..., None]
out = a * (1 - alpha) + col * alpha
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(dst)
print("ok", dst, "banda", round(float(w)), "px")
