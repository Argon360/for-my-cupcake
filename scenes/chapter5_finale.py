"""Chapter V: Twin orbiting stars coalescing into Shruti ♥ Dhiraj constellation finale."""

from __future__ import annotations

import math

import numpy as np

from engine.canvas import SOFT_RAMP, AsciiCanvas, palette_map
from engine.text_overlay import ChapterMeta


NEBULA_PALETTE = (
    (12, 10, 28),
    (52, 26, 86),
    (145, 58, 128),
    (242, 138, 178),
    (255, 224, 198),
)


class ChapterFinale:
    """Binary stars, cosmic nebula spiral, and the forever promise."""

    duration = 18.0
    meta = ChapterMeta(
        number="CHAPTER V",
        title="Every Single Day",
        subtitle="Shruti  ♥  Dhiraj",
        couplet="\"Abhi na jao chhod kar, ke dil abhi bhara nahi\"",
        quotes=(
            "You were never 'too much.' You were simply... You.",
            "Meeting every version of you all over again — I'd still choose you. Every single day.",
            "Yours always, Dhiraj (Bub)  ♥  For my sweet little Shanti.",
        ),
        letter_excerpt=(
            "Whether you read this after a week, after a year, or many years from now, I hope one thing never changes. I hope you never again feel unheard. I hope you never again think you're \"too much.\" I hope you never again believe your past decides what your future deserves.",
            "Remember that there was once someone who looked at every version of you — the happy one, the emotional one, the scared one, the overthinking one, the healing one — and loved every single one of them.",
            "And if life ever asked me to choose again — knowing everything I know today, meeting every version of you all over again, I'd still choose you. Every single day.",
        ),
        accent_color=(255, 208, 162),
    )

    def render(self, canvas: AsciiCanvas, t: float, dt: float) -> None:
        canvas.clear((6, 5, 14))
        canvas.add_starfield(t, seed=99, density=0.026, tint=(210, 195, 245))

        ax = canvas.aspect_x
        ay = canvas.aspect_y
        r = np.sqrt(ax * ax + ay * ay) + 1e-5
        theta = np.arctan2(ay, ax)

        # 1. Soft spiral nebula swirling gently behind the binary stars
        spiral = np.sin(theta * 2.0 - r * 5.2 + t * 0.75) * 0.5 + 0.5
        radial_falloff = np.exp(-(r ** 2) / 0.85)
        nebula = radial_falloff * (0.35 + 0.65 * spiral)
        neb_mask = nebula > 0.14
        if np.any(neb_mask):
            n_cols = palette_map(np.clip(nebula, 0.0, 1.0), NEBULA_PALETTE)
            canvas.apply_mask_ramp(neb_mask, nebula, n_cols, ramp=" .:-=+*")

        # 2. Twin orbiting stars ("Shruti" & "Dhiraj") in a graceful wide orbit
        local_t = t % self.duration
        orbit_rx = 0.62 * (0.78 + 0.22 * (0.5 + 0.5 * math.cos(t * 0.45)))
        orbit_ry = 0.44
        ang = t * 1.05
        stars = [
            (math.cos(ang) * orbit_rx, math.sin(ang) * orbit_ry, (255, 145, 185), "Shruti"),
            (-math.cos(ang) * orbit_rx, -math.sin(ang) * orbit_ry, (255, 212, 138), "Dhiraj"),
        ]

        center_r = canvas.rows // 2
        center_c = canvas.cols // 2

        for sx, sy, s_rgb, label in stars:
            dist = np.sqrt((ax - sx) ** 2 + (ay - sy) ** 2)
            glow = np.exp(-(dist ** 2) / 0.012)
            s_mask = glow > 0.18
            if np.any(s_mask):
                s_cols = np.empty(ax.shape + (3,), dtype=np.uint8)
                s_cols[..., 0] = np.clip(glow * s_rgb[0] * 1.2, 0, 255).astype(np.uint8)
                s_cols[..., 1] = np.clip(glow * s_rgb[1] * 1.2, 0, 255).astype(np.uint8)
                s_cols[..., 2] = np.clip(glow * s_rgb[2] * 1.2, 0, 255).astype(np.uint8)
                canvas.apply_mask_ramp(s_mask, glow, s_cols, ramp=" .+*#@")

            col = int((sx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            row = int((sy + 1.0) * 0.5 * canvas.rows)
            label_row = row - 2 if sy < 0 else row + 2
            # Keep star labels from overlapping the central dedication plaque.
            if abs(label_row - center_r) <= 2 and abs(col - center_c) <= 23:
                label_row = center_r - 3 if sy < 0 else center_r + 3
            canvas.draw_text(label_row, col, label, s_rgb, align="center")

        # 3. Central glowing ASCII dedication plaque with clean breathing room
        reveal = min(1.0, local_t / 2.2)
        if reveal > 0.15:
            for rr in range(center_r - 2, center_r + 3):
                for cc in range(max(0, center_c - 20), min(canvas.cols, center_c + 21)):
                    canvas.chars[rr, cc] = 0
                    canvas.colors[rr, cc] = (0, 0, 0)
            shimmer = 0.85 + 0.15 * math.sin(t * 2.5)
            gold = (int(255 * shimmer), int(218 * shimmer), int(165 * shimmer))
            rose = (int(255 * shimmer), int(152 * shimmer), int(186 * shimmer))
            canvas.draw_text(center_r - 1, center_c, "*  S H R U T I   ♥   D H I R A J  *", gold, align="center")
            canvas.draw_text(center_r + 1, center_c, "~  Cupcake  &  Bub  ~", rose, align="center")
