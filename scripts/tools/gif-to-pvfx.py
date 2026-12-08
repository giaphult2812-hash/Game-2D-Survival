"""
Chuyển các file GIF trong VFX_skills/ thành sprite sheet PNG + atlas cho hệ thống PVFX.

- Tách nền trắng bằng Flood-Fill từ biên + làm mượt viền (Color De-fringing) để loại bỏ hoàn toàn viền răng cưa trắng
- Cắt sát vùng có hình (union bounding box của mọi frame)
- Tính trọng tâm vụ nổ ở 1/3 cuối chiêu làm điểm neo (px, py)
- Xuất VFX_skills/sheets/<ten>.png và sinh scripts/linh-thu/custom-pvfx-atlas.js

Chạy: python scripts/tools/gif-to-pvfx.py
"""
import json
import os
from collections import deque
from PIL import Image, ImageSequence

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC_DIR = os.path.join(ROOT, "VFX_skills")
OUT_DIR = os.path.join(SRC_DIR, "sheets")
ATLAS_JS = os.path.join(ROOT, "scripts", "linh-thu", "custom-pvfx-atlas.js")
MAX_FRAME_PX = 180
MAX_COLS = 8


def clean_white_bg_smooth(rgba):
    """Tách nền trắng từ ngoài biên vào + làm mượt & khử viền trắng (anti-aliased de-fringe)."""
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def is_bg_like(r, g, b, a):
        if a < 20:
            return True
        return r >= 232 and g >= 232 and b >= 232 and (max(r, g, b) - min(r, g, b)) <= 22

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_bg_like(r, g, b, a):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, a = px[x, y]
                if is_bg_like(r, g, b, a):
                    visited[y][x] = True
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, a = px[nx, ny]
                if is_bg_like(r, g, b, a):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Xóa thêm các túi nền trắng bị kẹt bên trong các vòng tròn khép kín (như vòng sóng âm Gầm Vang)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and r >= 240 and g >= 240 and b >= 240 and (max(r, g, b) - min(r, g, b)) <= 16:
                px[x, y] = (0, 0, 0, 0)

    # Khử viền trắng (de-fringe) cho các pixel rìa tiếp giáp nền trong suốt
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            touches_bg = False
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                    touches_bg = True
                    break
            if touches_bg:
                lum = (r + g + b) / 3.0
                if lum > 175:
                    alpha_f = max(0.08, min(1.0, (242.0 - lum) / 67.0))
                    na = int(a * alpha_f)
                    nr = max(0, min(255, int((r - (1.0 - alpha_f) * 255.0) / alpha_f)))
                    ng = max(0, min(255, int((g - (1.0 - alpha_f) * 255.0) / alpha_f)))
                    nb = max(0, min(255, int((b - (1.0 - alpha_f) * 255.0) / alpha_f)))
                    px[x, y] = (nr, ng, nb, na)
    return rgba


def load_frames(path):
    im = Image.open(path)
    frames, durations = [], []
    for f in ImageSequence.Iterator(im):
        rgba = clean_white_bg_smooth(f.convert("RGBA"))
        frames.append(rgba)
        durations.append(max(30, int(f.info.get("duration", 60) or 60)))
    return frames, durations


def build(name, path):
    frames, durations = load_frames(path)
    boxes = [f.getchannel("A").getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    if not boxes:
        print(f"[bo qua] {name}: khong co pixel nao")
        return None
    left = min(b[0] for b in boxes)
    top = min(b[1] for b in boxes)
    right = max(b[2] for b in boxes)
    bottom = max(b[3] for b in boxes)
    cw, ch = right - left, bottom - top
    scale = min(1.0, MAX_FRAME_PX / max(cw, ch))
    fw, fh = max(1, round(cw * scale)), max(1, round(ch * scale))

    cols = min(MAX_COLS, len(frames))
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))
    atlas_frames = []
    for i, f in enumerate(frames):
        cell = f.crop((left, top, right, bottom)).resize((fw, fh), Image.LANCZOS)
        x, y = (i % cols) * fw, (i // cols) * fh
        sheet.paste(cell, (x, y))
        atlas_frames.append({"x": x, "y": y, "w": fw, "h": fh, "ms": durations[i]})

    # Trọng tâm vụ nổ ở 1/3 cuối chiêu
    tail = range(len(frames) * 2 // 3, len(frames))
    def solid_px(i):
        return [(x, y) for (x, y) in ((k % frames[i].width, k // frames[i].width)
                for k, a in enumerate(frames[i].getchannel("A").get_flattened_data()) if a > 160)]
    best = max(tail, key=lambda i: len(solid_px(i)))
    pts = solid_px(best)
    if pts:
        cx_raw = sum(p[0] for p in pts) / len(pts)
        cy_raw = sum(p[1] for p in pts) / len(pts)
    else:
        cx_raw, cy_raw = (left + right) / 2, (top + bottom) / 2
    impact_x = (cx_raw - left) * scale
    impact_y = (cy_raw - top) * scale

    os.makedirs(OUT_DIR, exist_ok=True)
    sheet.save(os.path.join(OUT_DIR, f"{name}.png"), optimize=True)
    print(f"[ok] {name}: {len(frames)} frames, frame {fw}x{fh}, neo ({round(impact_x)},{round(impact_y)})")
    return {
        "src": f"/VFX_skills/sheets/{name}.png",
        "sw": fw, "sh": fh,
        "px": round(impact_x), "py": round(impact_y),
        "frames": atlas_frames,
    }


def main():
    atlas = {}
    for fn in sorted(os.listdir(SRC_DIR)):
        if not fn.lower().endswith(".gif"):
            continue
        name = os.path.splitext(fn)[0].strip().replace(" ", "_")
        entry = build(name, os.path.join(SRC_DIR, fn))
        if entry:
            atlas[f"custom/{name}"] = entry
    with open(ATLAS_JS, "w", encoding="utf-8") as fp:
        fp.write("// TỰ SINH bởi scripts/tools/gif-to-pvfx.py — không sửa tay.\n")
        fp.write("export const CUSTOM_PVFX_ATLAS = ")
        fp.write(json.dumps(atlas, ensure_ascii=False))
        fp.write(";\n")
    print(f"[atlas] {len(atlas)} hieu ung -> {ATLAS_JS}")


if __name__ == "__main__":
    main()
