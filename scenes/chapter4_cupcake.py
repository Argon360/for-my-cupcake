"""Chapter IV: Cozy animated ASCII Cupcake with steam hearts and little daily routines."""

from __future__ import annotations

import math

import numpy as np

from engine.canvas import SOFT_RAMP, AsciiCanvas, palette_map
from engine.text_overlay import ChapterMeta


WRAPPER_PALETTE = (
    (95, 52, 26),
    (168, 98, 48),
    (222, 148, 84),
    (248, 200, 132),
)

FROSTING_PALETTE = (
    (175, 62, 108),
    (235, 118, 158),
    (255, 182, 206),
    (255, 240, 246),
)


class ChapterCupcake:
    """Sweet ASCII cupcake with rising steam hearts and playful inside-joke routines."""

    duration = 16.0
    meta = ChapterMeta(
        number="CHAPTER IV",
        title="My Sweet Little Cupcake",
        subtitle="Routines, Space & 15% Irritation",
        couplet="\"Main zindagi ka saath nibhata chala gaya...\"",
        quotes=(
            "Loving you is understanding you, respecting you, and giving you space whenever you need it.",
            "Responsible adults when life asks for it, and two absolute idiots when it doesn't.",
            "Eat well, drink your water, sleep on time — Your Bub, ready to irritate you again tomorrow.",
        ),
        letter_excerpt=(
            "Because I love you, My sweet little Cupcake. And for me loving you is not always staying with you. Tujhe samajhna bhi hai, tujhe respect karna bhi hai aur jab tujhe space chahiye ho tab woh space dena bhi hai.",
            "I want a relationship where we can have serious heart-to-hearts one night and argue over something completely pointless the next morning. Responsible adults when life asks for it, and two absolute idiots when it doesn't.",
            "Take care of yourself, my little Shanti. Eat well, drink your water, sleep on time, and please get back to yoga — aur jab start karegi, mujhe bhi sikhana.",
        ),
        accent_color=(255, 168, 202),
    )

    def __init__(self) -> None:
        self._notes = (
            "drink water ♥",
            "sleep on time",
            "yoga (teach me!)",
            "15% irritation limit",
            "your space matters",
            "two idiots ♥",
        )

    def render(self, canvas: AsciiCanvas, t: float, dt: float) -> None:
        canvas.clear((11, 7, 16))
        canvas.add_starfield(t, seed=44, density=0.014, tint=(230, 185, 210))

        ax = canvas.aspect_x
        ay = canvas.aspect_y
        bob = 0.025 * math.sin(t * 2.0)

        # 1. Cupcake Wrapper (trapezoid with vertical golden pleats)
        wy = ay - bob
        in_y = (wy >= 0.06) & (wy <= 0.44)
        # Half-width tapers from 0.36 at top (y=0.06) to 0.25 at bottom (y=0.44)
        half_w = 0.36 - (wy - 0.06) / 0.38 * 0.11
        wrapper_mask = in_y & (np.abs(ax) <= half_w)
        if np.any(wrapper_mask):
            pleats = 0.5 + 0.5 * np.cos(ax / np.maximum(half_w, 0.1) * math.pi * 9.0)
            cylinder = np.sqrt(np.maximum(0.0, 1.0 - (ax / np.maximum(half_w, 0.1)) ** 2))
            w_int = np.clip(0.22 + 0.45 * cylinder + 0.30 * pleats, 0.1, 1.0)
            w_cols = palette_map(w_int, WRAPPER_PALETTE)
            canvas.apply_mask_ramp(wrapper_mask, w_int, w_cols, ramp=" .:|I#*@")

        # 2. Swirled Frosting Dome (3 stacked soft rounded tiers)
        tiers = [
            (0.00, 0.02 + bob, 0.41, 0.14),
            (0.00, -0.10 + bob, 0.32, 0.12),
            (0.00, -0.21 + bob, 0.20, 0.11),
        ]
        for tx, ty, rx_rad, ry_rad in tiers:
            swirl_x = tx + 0.015 * math.sin(t * 1.8 + ty * 8.0)
            dist2 = ((ax - swirl_x) / rx_rad) ** 2 + ((ay - ty) / ry_rad) ** 2
            f_mask = dist2 <= 1.0
            if np.any(f_mask):
                nx = (ax - swirl_x) / rx_rad
                ny = (ay - ty) / ry_rad
                nz = np.sqrt(np.maximum(0.0, 1.0 - dist2))
                light = np.clip(0.32 + 0.55 * (nz * 0.7 - nx * 0.35 - ny * 0.45), 0.12, 1.0)
                f_cols = palette_map(light, FROSTING_PALETTE)
                canvas.apply_mask_ramp(f_mask, light, f_cols, ramp=SOFT_RAMP)

        # 3. Sugar sprinkles on the frosting
        rng = np.random.default_rng(77)
        sprinkle_cols = [
            (255, 224, 110),
            (130, 235, 200),
            (255, 130, 165),
            (170, 205, 255),
        ]
        for i in range(18):
            sx = float(rng.uniform(-0.28, 0.28))
            sy = float(rng.uniform(-0.22, 0.04)) + bob
            col = int((sx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            row = int((sy + 1.0) * 0.5 * canvas.rows)
            if 2 <= row < canvas.rows - 4 and 2 <= col < canvas.cols - 2:
                tw = 0.75 + 0.25 * math.sin(t * 3.5 + i)
                base_c = sprinkle_cols[i % len(sprinkle_cols)]
                c_rgb = (int(base_c[0] * tw), int(base_c[1] * tw), int(base_c[2] * tw))
                canvas.set_cell(row, col, "*" if i % 2 == 0 else ".", c_rgb)

        # 4. Glowing Cherry / Heart on top
        cherry_y = -0.34 + bob
        cdist = np.sqrt(ax ** 2 + (ay - cherry_y) ** 2)
        c_mask = cdist < 0.075
        if np.any(c_mask):
            c_int = np.clip(1.0 - (cdist / 0.075) ** 1.5 * 0.45, 0.25, 1.0)
            c_pal = ((135, 12, 38), (225, 28, 68), (255, 115, 140), (255, 235, 240))
            c_cols = palette_map(c_int, c_pal)
            canvas.apply_mask_ramp(c_mask, c_int, c_cols, ramp=" .:+*#@")

        # 5. Rising warm steam hearts above the cupcake
        for i in range(7):
            prog = (t * 0.28 + i / 7.0) % 1.0
            sx = 0.08 * math.sin(prog * 8.0 + i * 1.4) + (i - 3) * 0.055
            sy = -0.40 + bob - prog * 0.34
            fade = math.sin(prog * math.pi)
            col = int((sx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            row = int((sy + 1.0) * 0.5 * canvas.rows)
            if 3 <= row < canvas.rows - 5 and 2 <= col < canvas.cols - 2:
                ch = "♥" if i % 2 == 0 else "~"
                rgb = (int(255 * fade), int(180 * fade), int(210 * fade))
                canvas.set_cell(row, col, ch, rgb)

        # 6. Orbiting playful little routine reminders on left & right
        for idx, note in enumerate(self._notes):
            side = -1 if idx % 2 == 0 else 1
            lane = idx // 2
            nx = side * (0.78 + 0.06 * math.sin(t * 0.9 + idx))
            ny = -0.30 + lane * 0.26 + 0.03 * math.cos(t * 1.3 + idx)
            c = int((nx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            r = int((ny + 1.0) * 0.5 * canvas.rows)
            pulse = 0.55 + 0.45 * math.sin(t * 1.4 + idx * 1.1)
            rgb = (int(235 * pulse), int(195 * pulse), int(225 * pulse))
            if 4 <= r < canvas.rows - 5:
                canvas.draw_text(r, c, note, rgb, align="center")
