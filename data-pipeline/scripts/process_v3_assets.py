import os
from collections import deque
from PIL import Image, ImageFilter

BRAIN_DIR = r"C:\Users\li251\.gemini\antigravity\brain\2f02d8d9-bc93-4a7b-a1ba-2574fcc47bdd"
FRONTEND_ASSETS = r"c:\Users\li251\Desktop\新媒体地图\frontend\public\assets"
INTERLUDES_DIR = os.path.join(FRONTEND_ASSETS, "interludes")
os.makedirs(INTERLUDES_DIR, exist_ok=True)


def flood_remove_bg(img: Image.Image, tol: int = 26) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    corners = [px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    def is_bg(r: int, g: int, b: int, t: int = tol) -> bool:
        return abs(r - bg_r) <= t and abs(g - bg_g) <= t and abs(b - bg_b) <= t

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx] and is_bg(*px[x, y][:3]):
                visited[idx] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx] and is_bg(*px[x, y][:3]):
                visited[idx] = 1
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (px[cx, cy][0], px[cx, cy][1], px[cx, cy][2], 0)
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg(r, g, b):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # Remove tiny isolated bright white pockets inside closed loops (e.g. between arm/staff)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a > 0 and r > 248 and g > 248 and b > 248:
                # Only clear if adjacent pixels are also near pure white so highlights on eyes stay intact
                nbrs = [px[x + 1, y], px[x - 1, y], px[x, y + 1], px[x, y - 1]]
                if sum(1 for nr, ng, nb, na in nbrs if nr > 242 and ng > 242 and nb > 242) >= 3:
                    px[x, y] = (r, g, b, 0)

    # Anti-alias 1px boundary where alpha transitions
    alpha = rgba.split()[3]
    blurred = alpha.filter(ImageFilter.GaussianBlur(radius=0.6))
    apx = alpha.load()
    bpx = blurred.load()
    for y in range(h):
        for x in range(w):
            if apx[x, y] == 0:
                continue
            r, g, b, _ = px[x, y]
            if bpx[x, y] < 228 and is_bg(r, g, b, tol + 20):
                apx[x, y] = min(apx[x, y], bpx[x, y])
    rgba.putalpha(alpha)
    return rgba


# 1. Process Q-version Xu Xiake transparent PNG (256x256)
sprite_src = os.path.join(BRAIN_DIR, "xu_xiake_chibi_sprite_1797055260752.jpg")
sprite_img = Image.open(sprite_src)
sprite_rgba = flood_remove_bg(sprite_img, tol=24)
bbox = sprite_rgba.getbbox()
if bbox:
    sprite_rgba = sprite_rgba.crop(bbox)

canvas = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
sprite_rgba.thumbnail((236, 236), Image.Resampling.LANCZOS)
ox = (256 - sprite_rgba.width) // 2
oy = (256 - sprite_rgba.height) // 2
canvas.paste(sprite_rgba, (ox, oy), sprite_rgba)

out_sprite = os.path.join(FRONTEND_ASSETS, "xu_xiake_q.png")
canvas.save(out_sprite, "PNG", optimize=True)
print("Saved transparent xu_xiake_q.png:", canvas.size, "bytes:", os.path.getsize(out_sprite))

# 2. Optimize the 2 raster interlude artworks to 1280x720 progressive JPEGs
for dst_name, src_name in [
    ("rain.jpg", "morning_rain_pine_ridge_1797055220047.jpg"),
    ("volcano.jpg", "tengchong_boiling_hot_springs_1797055235034.jpg"),
]:
    src_path = os.path.join(BRAIN_DIR, src_name)
    im = Image.open(src_path).convert("RGB")
    im = im.resize((1280, 720), Image.Resampling.LANCZOS)
    dst_path = os.path.join(INTERLUDES_DIR, dst_name)
    im.save(dst_path, "JPEG", quality=86, progressive=True, optimize=True)
    print(f"Saved {dst_path}: {im.size}, bytes: {os.path.getsize(dst_path)}")
