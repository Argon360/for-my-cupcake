"""Chapter III: Watering the plant and watching an unhurried ASCII rose bloom."""

from __future__ import annotations

import math

import numpy as np

from engine.canvas import CHAR_TO_IDX, SOFT_RAMP, AsciiCanvas, palette_map
from engine.text_overlay import ChapterMeta


PETAL_PALETTE = (
    (72, 12, 34),
    (168, 28, 72),
    (232, 74, 118),
    (255, 156, 184),
    (255, 224, 232),
)

LEAF_PALETTE = (
    (18, 56, 36),
    (36, 118, 72),
    (92, 186, 120),
    (170, 230, 175),
)


class ChapterGarden:
    """Procedural blooming ASCII rose with watering droplets and drifting petals."""

    duration = 16.0
    meta = ChapterMeta(
        number="CHAPTER III",
        title="Watering The Plant",
        subtitle="Unhurried & Growing Together",
        couplet="\"Tum jo mil gaye ho, to ye lagta hai...\"",
        quotes=(
            "I'm not looking for flowers tomorrow morning; I'm happy to water the plant every day.",
            "Protect it, and patiently wait for it to bloom. Not rushed — just growing together.",
            "I want the real Shruti — the one who laughs, overthinks, cries, and trusts me to be herself.",
        ),
        letter_excerpt=(
            "I don't know whether destiny exists, but if life has given us this chance, I want to do justice to it. I'm not looking for flowers tomorrow morning; I'm happy to water the plant every day, protect it, and patiently wait for it to bloom. That's how I see us — not rushed, just growing together.",
            "You once said, \"You don't have to be perfect. I need your honesty and consistency.\" I smiled because I don't want perfection from you either. I want the real Shruti — the one who laughs uncontrollably, overthinks, cries, and trusts me enough to be herself. That's the person I want, always.",
        ),
        accent_color=(244, 134, 168),
    )

    def __init__(self) -> None:
        rng = np.random.default_rng(303)
        self._drops = [
            {
                "x": float(rng.uniform(-0.32, 0.32)),
                "phase": float(rng.uniform(0.0, 1.0)),
                "speed": float(rng.uniform(0.55, 0.9)),
            }
            for _ in range(14)
        ]
        self._falling_petals = [
            {
                "x0": float(rng.uniform(-0.85, 0.85)),
                "phase": float(rng.uniform(0.0, 1.0)),
                "speed": float(rng.uniform(0.18, 0.32)),
                "sway": float(rng.uniform(0.06, 0.14)),
            }
            for _ in range(16)
        ]

    def render(self, canvas: AsciiCanvas, t: float, dt: float) -> None:
        canvas.clear((7, 9, 13))
        canvas.add_starfield(t, seed=37, density=0.012, tint=(190, 210, 195))

        # Cycle bloom gently over each 16s chapter view (grow 0->1 in first 7s, then breathe).
        local_t = t % self.duration
        bloom = min(1.0, max(0.12, local_t / 6.5))
        ease_bloom = 1.0 - (1.0 - bloom) ** 3

        ax = canvas.aspect_x
        ay = canvas.aspect_y

        # 1. Stem & leaves from bottom (y=0.72) up to blossom center (y=-0.16)
        stem_bottom = 0.72
        stem_top = 0.72 - 0.88 * min(1.0, local_t / 3.2)
        sway = 0.03 * np.sin(ay * 4.5 - t * 1.4) * (0.72 - ay)
        stem_mask = (ay <= stem_bottom) & (ay >= stem_top) & (np.abs(ax - sway) < 0.022)
        if np.any(stem_mask):
            s_int = 0.45 + 0.35 * (1.0 - np.abs(ax - sway) / 0.022)
            s_cols = palette_map(s_int, LEAF_PALETTE)
            canvas.apply_mask_ramp(stem_mask, s_int, s_cols, ramp=" .|i|I#")

        # Two leaves unfurling along the stem
        leaf_growth = min(1.0, max(0.0, (local_t - 1.5) / 2.5))
        if leaf_growth > 0.05:
            for side, ly in ((-1.0, 0.34), (1.0, 0.22)):
                lx = side * 0.21 * leaf_growth + 0.02 * math.sin(t * 1.4)
                dx = (ax - lx) * math.cos(side * 0.45) + (ay - ly) * math.sin(side * 0.45)
                dy = -(ax - lx) * math.sin(side * 0.45) + (ay - ly) * math.cos(side * 0.45)
                ell = (dx / (0.19 * leaf_growth)) ** 2 + (dy / (0.075 * leaf_growth)) ** 2
                l_mask = ell < 1.0
                if np.any(l_mask):
                    l_int = np.clip(0.85 - ell * 0.55, 0.15, 1.0)
                    l_cols = palette_map(l_int, LEAF_PALETTE)
                    canvas.apply_mask_ramp(l_mask, l_int, l_cols, ramp=" .:~=*#")

        # 2. Layered blooming 3D-shaded ASCII Rose centered at (0, -0.16)
        cx = 0.015 * math.sin(t * 1.2)
        cy = -0.17
        rx = ax - cx
        ry = ay - cy
        r = np.sqrt(rx * rx + ry * ry)
        theta = np.arctan2(ry, rx)

        rose_radius = 0.44 * ease_bloom
        if rose_radius > 0.05:
            # Symmetrical 5-petal rose bloom with inner spiral bud
            ang_twist = theta + r * 2.4 - t * 0.22
            petals_outer = 0.80 + 0.20 * np.cos(5.0 * ang_twist)
            petals_inner = 0.78 + 0.22 * np.cos(3.0 * (theta - r * 3.6 + t * 0.30))
            boundary = rose_radius * (0.62 * petals_outer + 0.38 * petals_inner)

            rose_mask = r < boundary
            if np.any(rose_mask):
                nr = np.clip(r / np.maximum(boundary, 1e-4), 0.0, 1.0)
                # Concentric petal ridges + soft bud center
                petal_ridges = 0.5 + 0.5 * np.cos(nr * 22.0 + np.cos(5.0 * ang_twist) * 1.6 - t * 0.5)
                light = 0.55 + 0.35 * (-rx * 0.5 - ry * 0.8) / (r + 0.18)
                lum = np.clip(0.18 + 0.44 * petal_ridges + 0.28 * (1.0 - nr) + 0.18 * light, 0.1, 1.0)
                r_cols = palette_map(lum, PETAL_PALETTE)
                canvas.apply_mask_ramp(rose_mask, lum, r_cols, ramp=SOFT_RAMP)

        # 3. Gentle water droplets falling during early growth
        if local_t < 9.0:
            drop_fade = min(1.0, (9.0 - local_t) / 2.0)
            for d in self._drops:
                prog = (d["phase"] + t * d["speed"]) % 1.0
                dx = d["x"]
                dy = -0.82 + prog * 1.45
                col = int((dx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
                row = int((dy + 1.0) * 0.5 * canvas.rows)
                if 3 <= row < canvas.rows - 4 and 2 <= col < canvas.cols - 2:
                    if canvas.chars[row, col] == 0:
                        b = int(235 * drop_fade)
                        canvas.set_cell(row, col, "|", (int(120 * drop_fade), int(205 * drop_fade), b))

        # 4. Drifting rose petals once bloomed
        if ease_bloom > 0.45:
            for idx, p in enumerate(self._falling_petals):
                prog = (p["phase"] + t * p["speed"]) % 1.0
                px = p["x0"] + p["sway"] * math.sin(t * 1.8 + idx)
                py = -0.35 + prog * 1.15
                col = int((px / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
                row = int((py + 1.0) * 0.5 * canvas.rows)
                if 3 <= row < canvas.rows - 4 and 2 <= col < canvas.cols - 2:
                    if canvas.chars[row, col] == 0:
                        ch = "♥" if idx % 4 == 0 else ("*" if idx % 2 == 0 else "~")
                        canvas.set_cell(row, col, ch, (245, 135, 168))
