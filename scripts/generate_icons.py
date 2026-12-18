"""Generate Quantara multiplatform PNG & ICO icons using pure Python (zero dependencies)."""
from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "frontend" / "assets" / "icons"
DESKTOP_ASSETS = ROOT / "desktop" / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)
DESKTOP_ASSETS.mkdir(parents=True, exist_ok=True)


def _write_png(path: Path, width: int, height: int, rgba_rows: list[bytes]) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = b"".join(b"\x00" + row for row in rgba_rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def _dist_segment(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    c1 = wx * vx + wy * vy
    if c1 <= 0:
        return math.hypot(px - ax, py - ay)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - bx, py - by)
    t = c1 / c2
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def render_quantara_icon(size: int) -> list[bytes]:
    """Render minimal Quantara obsidian rounded square with crisp waveform + ice-blue node."""
    bg = (9, 11, 15)
    card = (17, 20, 27)
    border = (44, 51, 68)
    line_col = (248, 250, 252)
    dot_col = (96, 165, 250)

    # Normalized waveform points
    pts = [
        (0.18 * size, 0.70 * size),
        (0.39 * size, 0.45 * size),
        (0.56 * size, 0.60 * size),
        (0.81 * size, 0.29 * size),
    ]
    stroke_r = max(1.8, size * 0.044)
    dot_r = max(2.8, size * 0.072)
    margin = size * 0.06
    corner_r = size * 0.19
    border_w = max(1.2, size * 0.025)

    rows: list[bytes] = []
    for y in range(size):
        row = bytearray(size * 4)
        for x in range(size):
            # Rounded rect signed distance
            cx = abs(x + 0.5 - size / 2.0) - (size / 2.0 - margin - corner_r)
            cy = abs(y + 0.5 - size / 2.0) - (size / 2.0 - margin - corner_r)
            outside = math.hypot(max(cx, 0.0), max(cy, 0.0)) + min(max(cx, cy), 0.0) - corner_r

            if outside > 0:
                r, g, b, a = bg[0], bg[1], bg[2], 255
            elif outside > -border_w:
                r, g, b, a = border[0], border[1], border[2], 255
            else:
                r, g, b, a = card[0], card[1], card[2], 255

            # Waveform polyline distance
            d_line = min(
                _dist_segment(x + 0.5, y + 0.5, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
                for i in range(len(pts) - 1)
            )
            if d_line <= stroke_r + 1.0:
                alpha = max(0.0, min(1.0, stroke_r + 0.6 - d_line))
                r = int(r * (1 - alpha) + line_col[0] * alpha)
                g = int(g * (1 - alpha) + line_col[1] * alpha)
                b = int(b * (1 - alpha) + line_col[2] * alpha)

            # Accent node at top-right tip
            d_dot = math.hypot(x + 0.5 - pts[-1][0], y + 0.5 - pts[-1][1])
            if d_dot <= dot_r + 1.0:
                alpha = max(0.0, min(1.0, dot_r + 0.6 - d_dot))
                r = int(r * (1 - alpha) + dot_col[0] * alpha)
                g = int(g * (1 - alpha) + dot_col[1] * alpha)
                b = int(b * (1 - alpha) + dot_col[2] * alpha)

            idx = x * 4
            row[idx] = r
            row[idx + 1] = g
            row[idx + 2] = b
            row[idx + 3] = a
        rows.append(bytes(row))
    return rows


def write_ico_from_png(png_path: Path, ico_path: Path, size: int = 256) -> None:
    """Wrap a 256x256 PNG inside a valid Windows .ico container (Vista+ standard)."""
    png_bytes = png_path.read_bytes()
    dim = 0 if size >= 256 else size
    header = struct.pack("<HHH", 0, 1, 1)
    entry = struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(png_bytes), 6 + 16)
    ico_path.write_bytes(header + entry + png_bytes)


def main() -> None:
    for sz in (192, 256, 512):
        rows = render_quantara_icon(sz)
        target = OUT_DIR / f"icon-{sz}.png"
        _write_png(target, sz, sz, rows)
        print(f"Generated {target} ({target.stat().st_size} bytes)")

    # Copy 512px PNG & create 256px Windows .ico for Electron Builder
    icon_512 = OUT_DIR / "icon-512.png"
    icon_256 = OUT_DIR / "icon-256.png"
    (DESKTOP_ASSETS / "icon.png").write_bytes(icon_512.read_bytes())
    write_ico_from_png(icon_256, DESKTOP_ASSETS / "icon.ico", size=256)
    print(f"Generated {DESKTOP_ASSETS / 'icon.ico'}")


if __name__ == "__main__":
    main()
