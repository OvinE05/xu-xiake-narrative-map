import os
import shutil
from collections import deque
from PIL import Image, ImageFilter

ART_DIR = r"C:\Users\li251\.gemini\antigravity\brain\fc988bad-ed43-41e0-8f84-45fde42b441b"
OUT_DIR = r"c:\Users\li251\Desktop\新媒体地图\assets\generated"
SYM_DIR = os.path.join(OUT_DIR, "symbols")
os.makedirs(SYM_DIR, exist_ok=True)

files = {
    "xu_xiake_hero.jpg": os.path.join(ART_DIR, "xu_xiake_hero_1795693660370.jpg"),
    "map_symbols_sheet_12.jpg": os.path.join(ART_DIR, "map_symbols_sheet_12_fixed_1795693700403.jpg"),
    "prologue_panorama.jpg": os.path.join(ART_DIR, "prologue_panorama_1795693665344.jpg"),
}

for dst_name, src in files.items():
    shutil.copy2(src, os.path.join(OUT_DIR, dst_name))

def flood_remove_bg(img: Image.Image, tol=22, extra_interior_pure_white=False) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # Estimate background color from 4 corners
    corners = [px[0, 0][:3], px[w-1, 0][:3], px[0, h-1][:3], px[w-1, h-1][:3]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    def is_bg(r, g, b, t=tol):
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
        for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg(r, g, b):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # Optional: remove enclosed pure-white archways/gaps if very close to pure bg and surrounded by dark linework
    if extra_interior_pure_white:
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a > 0 and r > 246 and g > 246 and b > 246:
                    px[x, y] = (r, g, b, 0)

    # Anti-alias 1px boundary where alpha transitions from 0 to 255
    alpha = rgba.split()[3]
    blurred = alpha.filter(ImageFilter.GaussianBlur(radius=0.6))
    apx = alpha.load()
    bpx = blurred.load()
    for y in range(h):
        for x in range(w):
            if apx[x, y] == 0:
                continue
            r, g, b, _ = px[x, y]
            # Soften near-bg pixels right on the edge
            if bpx[x, y] < 230 and is_bg(r, g, b, tol + 18):
                apx[x, y] = min(apx[x, y], bpx[x, y])
    rgba.putalpha(alpha)
    return rgba

# 1. Process Xu Xiake hero transparent PNG
hero_img = Image.open(os.path.join(OUT_DIR, "xu_xiake_hero.jpg"))
hero_rgba = flood_remove_bg(hero_img, tol=20, extra_interior_pure_white=False)
bbox = hero_rgba.getbbox()
if bbox:
    hero_rgba = hero_rgba.crop(bbox)
hero_rgba.save(os.path.join(OUT_DIR, "xu_xiake_hero.png"), "PNG")
print("Saved transparent xu_xiake_hero.png:", hero_rgba.size)

# 2. Save prologue_panorama.png (full quality)
pano = Image.open(os.path.join(OUT_DIR, "prologue_panorama.jpg"))
pano.save(os.path.join(OUT_DIR, "prologue_panorama.png"), "PNG")
print("Saved prologue_panorama.png:", pano.size)

# 3. Slice 4x3 symbol sheet into 12 transparent 256x256 PNGs
sheet = Image.open(os.path.join(OUT_DIR, "map_symbols_sheet_12.jpg"))
sw, sh = sheet.size
cw, ch = sw / 4.0, sh / 3.0

names = [
    "01_karst_cave",
    "02_karst_peaks",
    "03_underground_river",
    "04_volcano_geothermal",
    "05_ancient_pass",
    "06_mountain_temple",
    "07_ancient_postroad",
    "08_river_ferry",
    "09_bandit_ambush",
    "10_starvation_hardship",
    "11_jingwen_stupa",
    "12_famous_revisit",
]

# Indices where enclosed archways/pillars should also be transparent
arch_indices = {4, 5}  # 05_ancient_pass arch, 06_mountain_temple pillars

preview = Image.new("RGBA", (256 * 4 + 40 * 5, 256 * 3 + 40 * 4), (246, 242, 233, 255))

idx = 0
for row in range(3):
    for col in range(4):
        box = (int(col * cw), int(row * ch), int((col + 1) * cw), int((row + 1) * ch))
        cell = sheet.crop(box)
        cell_rgba = flood_remove_bg(cell, tol=22, extra_interior_pure_white=(idx in arch_indices))
        cb = cell_rgba.getbbox()
        if cb:
            cell_rgba = cell_rgba.crop(cb)
        # Fit into 232x232 centered inside 256x256
        target = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
        cell_rgba.thumbnail((232, 232), Image.Resampling.LANCZOS)
        ox = (256 - cell_rgba.width) // 2
        oy = (256 - cell_rgba.height) // 2
        target.paste(cell_rgba, (ox, oy), cell_rgba)
        out_path = os.path.join(SYM_DIR, f"{names[idx]}.png")
        target.save(out_path, "PNG")
        # Paste onto rice-paper preview
        px_x = 40 + col * (256 + 40)
        px_y = 40 + row * (256 + 40)
        preview.paste(target, (px_x, px_y), target)
        idx += 1

preview.convert("RGB").save(os.path.join(OUT_DIR, "symbols_preview_on_paper.png"), "PNG")
print("Saved 12 transparent symbols and symbols_preview_on_paper.png")
