"""Chapter II: Dadar Beach moonlight waves and Siddhivinayak lantern calm."""

from __future__ import annotations

import math

import numpy as np

from engine.canvas import WAVE_RAMP, AsciiCanvas, palette_map
from engine.text_overlay import ChapterMeta


OCEAN_PALETTE = (
    (10, 18, 42),
    (24, 52, 95),
    (52, 108, 158),
    (145, 198, 228),
    (255, 232, 188),
)

MOON_PALETTE = (
    (80, 74, 105),
    (190, 185, 215),
    (245, 240, 235),
    (255, 250, 238),
)


class ChapterBeach:
    """Moonlit ocean waves, warm diya glow, and quiet peace."""

    duration = 16.0
    meta = ChapterMeta(
        number="CHAPTER II",
        title="Stability. Peace. Home.",
        subtitle="Dadar Beach & Siddhivinayak",
        couplet="\"Humne dekhi hai un aankhon ki mehakti khushboo...\"",
        quotes=(
            "Siddhivinayak, Dadar beach... Stability. Peace. Home.",
            "I found someone with whom imperfection doesn't feel scary anymore.",
            "Your thoughts matter. Your fears, your dreams, your silence... You matter. More than you know.",
        ),
        letter_excerpt=(
            "Everything life has taught me has made me realise one thing... stability is worth far more than constantly chasing excitement. When I think about you, that's the word that comes to my mind. Stability. Peace. Home.",
            "When I look at you, I don't see someone who's difficult to love. I see someone who loved deeply once, trusted completely once, got hurt badly, and still somehow found the courage to believe again. That doesn't make you complicated. That makes you brave.",
            "You once said you weren't heard enough, and I don't think you realise how much that sentence stayed with me. If there is one thing I hope I can always give you, it's the feeling that your thoughts matter.",
        ),
        accent_color=(142, 206, 245),
    )

    def render(self, canvas: AsciiCanvas, t: float, dt: float) -> None:
        canvas.clear((6, 9, 20))
        canvas.add_starfield(t, seed=29, density=0.02, tint=(185, 200, 240))

        ax = canvas.aspect_x
        ay = canvas.aspect_y
        horizon_y = -0.06

        # 1. Luminous Moon in upper-right sky
        moon_x = 0.42
        moon_y = -0.46
        mdist = np.sqrt((ax - moon_x) ** 2 + (ay - moon_y) ** 2)
        moon_disk = mdist < 0.19
        moon_halo = (mdist >= 0.19) & (mdist < 0.38)

        if np.any(moon_disk):
            # Subtle crater shading
            craters = 0.08 * np.sin((ax - moon_x) * 28.0) * np.cos((ay - moon_y) * 24.0)
            m_int = np.clip(1.0 - (mdist / 0.19) ** 2 * 0.35 + craters, 0.25, 1.0)
            m_cols = palette_map(m_int, MOON_PALETTE)
            canvas.apply_mask_ramp(moon_disk, m_int, m_cols, ramp=" .:-=+*#%@")

        if np.any(moon_halo):
            h_int = np.clip((0.38 - mdist) / 0.19 * 0.42, 0.0, 0.45)
            h_cols = palette_map(h_int, MOON_PALETTE)
            # Sparse soft glow
            sparse = moon_halo & (((np.arange(canvas.rows)[:, None] + np.arange(canvas.cols)[None, :]) % 2) == 0)
            canvas.apply_mask_ramp(sparse, h_int, h_cols, ramp=" .,:;")

        # 2. Warm Siddhivinayak lantern / diya glow on distant left shore
        diya_x = -0.68
        diya_y = horizon_y - 0.03
        flicker = 0.92 + 0.08 * math.sin(t * 6.5) + 0.05 * math.cos(t * 11.2)
        ddist = np.sqrt((ax - diya_x) ** 2 + (ay - diya_y) ** 2)
        diya_mask = ddist < 0.22 * flicker
        if np.any(diya_mask):
            d_int = np.clip((0.22 * flicker - ddist) / (0.22 * flicker), 0.0, 1.0)
            diya_pal = ((48, 20, 6), (165, 82, 18), (255, 178, 64), (255, 240, 180))
            d_cols = palette_map(d_int, diya_pal)
            canvas.apply_mask_ramp(diya_mask, d_int, d_cols, ramp=" .,:+*#@")

        # Draw subtle temple silhouette spire above the diya
        diya_col = int((diya_x / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
        hor_row = int((horizon_y + 1.0) * 0.5 * canvas.rows)
        spire = ["^", "/\\", "/||\\", "/||||\\"]
        for idx, seg in enumerate(spire):
            canvas.draw_text(hor_row - 4 + idx, diya_col, seg, (180, 128, 65), align="center")
        canvas.draw_text(hor_row - 1, diya_col, "*", (255, 215, 110), align="center")

        # 3. Rolling perspective ocean waves below horizon
        sea_mask = ay >= horizon_y
        if np.any(sea_mask):
            depth = np.clip((ay - horizon_y) / (1.0 - horizon_y), 0.001, 1.0)
            persp_x = ax / (depth * 1.4 + 0.25)

            w1 = np.sin(persp_x * 3.2 - t * 1.55 + depth * 12.0)
            w2 = np.sin(persp_x * 6.4 + t * 1.1 - depth * 18.0) * 0.5
            w3 = np.cos(depth * 24.0 - t * 2.3) * 0.45
            wave_height = 0.5 + 0.26 * (w1 + w2 + w3)

            # Moonlight shimmer column on the water
            shimmer_spread = 0.12 + 0.24 * depth
            moon_refl = np.exp(-((ax - moon_x * (0.75 + 0.25 * depth)) ** 2) / (shimmer_spread ** 2))
            sparkle = np.maximum(0.0, np.sin(persp_x * 11.0 + t * 3.8)) * moon_refl * 0.55

            # Warm reflection from diya on left water
            diya_refl = np.exp(-((ax - diya_x) ** 2) / 0.04) * (1.0 - depth * 0.6) * 0.35

            # Shoreline foam near bottom
            foam = np.exp(-((depth - (0.86 + 0.04 * np.sin(ax * 5.0 + t * 1.6))) ** 2) / 0.004) * 0.45

            intensity = np.clip(wave_height * 0.55 + sparkle + diya_refl + foam, 0.06, 1.0)
            colors = palette_map(intensity, OCEAN_PALETTE)
            # Tint warm gold near diya reflection
            warm = np.clip(diya_refl * 1.8, 0.0, 1.0)[..., None]
            gold = np.array([255, 188, 95], dtype=np.float32)
            colors = np.clip(colors.astype(np.float32) * (1.0 - warm) + gold * warm, 0, 255).astype(np.uint8)

            canvas.apply_mask_ramp(sea_mask, intensity, colors, ramp=WAVE_RAMP)
