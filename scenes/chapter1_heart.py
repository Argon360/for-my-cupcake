"""Chapter I: 3D rotating & beating ASCII heart with fireflies and daily habit echoes."""

from __future__ import annotations

import math

import numpy as np

from engine.canvas import CHAR_TO_IDX, HEART_RAMP, AsciiCanvas, palette_map
from engine.text_overlay import ChapterMeta


HEART_PALETTE = (
    (65, 10, 32),
    (165, 24, 68),
    (235, 62, 105),
    (255, 130, 160),
    (255, 212, 224),
)


class ChapterHeart:
    """3D implicit-surface beating heart surrounded by fireflies."""

    duration = 16.0
    meta = ChapterMeta(
        number="CHAPTER I",
        title="The Girl Who Felt Like Home",
        subtitle="For Shruti",
        couplet="\"Ek ajnabee haseena se, yun mulaqat ho gayi...\"",
        quotes=(
            "You quietly became a habit — a beautiful one. You became a part of my everyday life.",
            "With you, I don't feel the need to measure every word. I can simply be... me.",
            "Random calls, singing songs, your 'Dhirajjj', and 'Good night' texts that never felt enough.",
        ),
        letter_excerpt=(
            "There are some people we prepare ourselves to meet. And then there are people who quietly walk into our lives when we aren't even looking. You belong to the second category.",
            "Somewhere between random calls, worrying about whether I'd eaten, your endless questions, singing songs, Siddhivinayak, Dadar beach, your random \"Dhirajjj\", and countless \"Good morning\" and \"Good night\" messages... you quietly became a habit — a beautiful one.",
            "With you, I don't feel judged for being emotional. I don't feel weak for caring. I can simply be... me. And that is far rarer than people realise.",
        ),
        accent_color=(255, 118, 152),
    )

    def __init__(self) -> None:
        self._rng = np.random.default_rng(101)
        self._fly_angles = self._rng.uniform(0.0, math.tau, size=24)
        self._fly_radii = self._rng.uniform(0.55, 1.05, size=24)
        self._fly_speeds = self._rng.uniform(0.35, 0.9, size=24)
        self._fly_heights = self._rng.uniform(-0.55, 0.55, size=24)
        self._echoes = ("Dhirajjj ♥", "good morning", "did you eat?", "good night", "pal pal")

    def render(self, canvas: AsciiCanvas, t: float, dt: float) -> None:
        canvas.clear((8, 5, 14))
        canvas.add_starfield(t, seed=11, density=0.015, tint=(180, 165, 215))

        # Lub-dub heartbeat pulse.
        lub = math.sin(max(0.0, math.sin(t * 2.7)) * math.pi) ** 2
        dub = math.sin(max(0.0, math.sin(t * 2.7 - 0.52)) * math.pi) ** 4
        pulse = 1.0 + 0.065 * lub + 0.035 * dub

        aspect_fit = min(1.0, (canvas.width / canvas.height) * 1.12)
        scale = 1.48 / (pulse * max(0.55, aspect_fit))
        rx = canvas.aspect_x * scale
        ry = (-canvas.aspect_y - 0.04) * scale

        # Bounding circle to skip empty screen regions quickly.
        bound = (rx * rx + ry * ry) < 1.95
        bx = rx[bound]
        by = ry[bound]

        rot = t * 0.68
        cos_a = math.cos(rot)
        sin_a = math.sin(rot)
        tilt = 0.14 * math.sin(t * 0.9)
        cos_t = math.cos(tilt)
        sin_t = math.sin(tilt)

        def eval_heart(sx: np.ndarray, sy: np.ndarray, sz: np.ndarray) -> np.ndarray:
            # Rotate around Y, then gentle X tilt.
            wx = sx * cos_a + sz * sin_a
            wz0 = -sx * sin_a + sz * cos_a
            wy = sy * cos_t - wz0 * sin_t
            wz = sy * sin_t + wz0 * cos_t

            x2 = wx * wx
            y2 = wy * wy
            z2 = wz * wz
            core = x2 + 2.25 * z2 + y2 - 1.0
            y3 = y2 * wy
            return core * core * core - x2 * y3 - 0.1125 * z2 * y3

        # March front-to-back in z to find the closest surface hit.
        z_slices = np.linspace(1.15, -1.15, 36, dtype=np.float32)
        hit = np.zeros(bx.shape, dtype=bool)
        z_front = np.zeros(bx.shape, dtype=np.float32)
        z_back = np.zeros(bx.shape, dtype=np.float32)
        prev_z = np.full(bx.shape, 1.22, dtype=np.float32)

        for z_val in z_slices:
            z_arr = np.full(bx.shape, z_val, dtype=np.float32)
            val = eval_heart(bx, by, z_arr)
            newly_hit = (~hit) & (val <= 0.0)
            if np.any(newly_hit):
                hit[newly_hit] = True
                z_front[newly_hit] = prev_z[newly_hit]
                z_back[newly_hit] = z_val
            prev_z = np.where(~hit, z_val, prev_z)

        if np.any(hit):
            hx = bx[hit]
            hy = by[hit]
            lo = z_front[hit]
            hi = z_back[hit]
            # 4 bisection steps for crisp surface depth & normals.
            for _ in range(4):
                mid = 0.5 * (lo + hi)
                inside = eval_heart(hx, hy, mid) <= 0.0
                hi = np.where(inside, mid, hi)
                lo = np.where(inside, lo, mid)
            hz = 0.5 * (lo + hi)

            eps = 0.015
            gx = eval_heart(hx + eps, hy, hz) - eval_heart(hx - eps, hy, hz)
            gy = eval_heart(hx, hy + eps, hz) - eval_heart(hx, hy - eps, hz)
            gz = eval_heart(hx, hy, hz + eps) - eval_heart(hx, hy, hz - eps)
            norm = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-6
            nx, ny, nz = gx / norm, gy / norm, gz / norm

            # Key light + warm rim light.
            lx, ly, lz = 0.52, 0.58, 0.78
            l_norm = math.sqrt(lx * lx + ly * ly + lz * lz)
            diff = np.maximum(0.0, (nx * lx + ny * ly + nz * lz) / l_norm)

            # Rim highlight at grazing view angles.
            rim = np.power(np.maximum(0.0, 1.0 - np.abs(nz)), 2.2) * 0.42
            spec = np.power(np.maximum(0.0, nz * 0.7 + ny * 0.5 + nx * 0.45), 14.0) * 0.45

            lum = np.clip(0.16 + diff * 0.74 + rim + spec, 0.08, 1.0)
            # Subtle pulse warmth boost.
            lum = np.clip(lum + 0.08 * lub, 0.08, 1.0)

            intensity_full = np.zeros(canvas.aspect_x.shape, dtype=np.float32)
            mask_full = np.zeros(canvas.aspect_x.shape, dtype=bool)

            hit_indices = np.flatnonzero(bound)[hit]
            mask_flat = mask_full.ravel()
            int_flat = intensity_full.ravel()
            mask_flat[hit_indices] = True
            int_flat[hit_indices] = lum

            colors = palette_map(intensity_full, HEART_PALETTE)
            canvas.apply_mask_ramp(mask_full, intensity_full, colors, ramp=HEART_RAMP)

        # Orbiting fireflies & quiet whispered habit words.
        for i in range(len(self._fly_angles)):
            ang = self._fly_angles[i] + t * self._fly_speeds[i]
            rad = self._fly_radii[i] * (0.92 + 0.08 * math.sin(t + i))
            fx = math.cos(ang) * rad
            fz = math.sin(ang) * rad
            fy = self._fly_heights[i] + 0.07 * math.sin(t * 1.4 + i)
            if fz < -0.15:
                continue
            col = int((fx / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            row = int((fy + 1.0) * 0.5 * canvas.rows)
            if 2 <= row < canvas.rows - 4 and 1 <= col < canvas.cols - 1:
                if canvas.chars[row, col] == 0:
                    glow = 0.65 + 0.35 * math.sin(t * 3.1 + i)
                    rgb = (int(255 * glow), int(205 * glow), int(150 * glow))
                    canvas.set_cell(row, col, "*" if i % 3 == 0 else ".", rgb)

        # Faint floating echoes in empty space around the heart.
        for idx, word in enumerate(self._echoes):
            phase = t * 0.42 + idx * 1.35
            ex = 0.85 * math.cos(phase + idx * 0.7)
            ey = -0.58 + 0.28 * idx + 0.05 * math.sin(t + idx)
            c = int((ex / (canvas.width / canvas.height) + 1.0) * 0.5 * canvas.cols)
            r = int((ey + 1.0) * 0.5 * canvas.rows)
            if 4 <= r < canvas.rows - 5 and 4 <= c < canvas.cols - len(word) - 2:
                # Only place if space is mostly free.
                if np.all(canvas.chars[r, c : c + len(word)] == 0):
                    alpha = 0.35 + 0.35 * math.sin(t * 1.2 + idx * 1.7)
                    col_rgb = (int(180 * alpha), int(140 * alpha), int(175 * alpha))
                    canvas.draw_text(r, c, word, col_rgb)
