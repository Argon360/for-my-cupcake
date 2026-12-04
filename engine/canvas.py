"""Vectorized ASCII glyph atlas renderer with soft bloom and palette helpers."""

from __future__ import annotations

import math
from typing import Iterable, Sequence

import numpy as np
import pygame


# Ordered from sparse to dense visual weight for general shading.
DEFAULT_RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
SOFT_RAMP = " .·:-=+*#%@"
HEART_RAMP = " .,:;+*#%@"
WAVE_RAMP = " .~-=+*#"

# Extra printable characters that scenes or captions may place on the grid.
EXTRA_CHARS = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "abcdefghijklmnopqrstuvwxyz"
    "0123456789"
    ".,;:'\"!?-_/\\()[]{}<>@#$%^&*+=~`|•·°♥—"
)


def _build_charset() -> tuple[str, dict[str, int]]:
    """Build a deduplicated character table starting with space at index 0."""
    seen: set[str] = {" "}
    chars: list[str] = [" "]
    for ch in DEFAULT_RAMP + SOFT_RAMP + WAVE_RAMP + EXTRA_CHARS:
        if ch not in seen:
            seen.add(ch)
            chars.append(ch)
    table = "".join(chars)
    lookup = {ch: idx for idx, ch in enumerate(chars)}
    return table, lookup


CHARSET, CHAR_TO_IDX = _build_charset()


def palette_map(t: np.ndarray, stops: Sequence[tuple[int, int, int]]) -> np.ndarray:
    """Map a normalized [0, 1] array onto a multi-stop RGB color gradient."""
    t_clamped = np.clip(t, 0.0, 1.0)
    n = len(stops)
    if n == 1:
        out = np.empty(t_clamped.shape + (3,), dtype=np.uint8)
        out[...] = stops[0]
        return out

    scaled = t_clamped * (n - 1)
    idx0 = np.floor(scaled).astype(np.int32)
    idx0 = np.clip(idx0, 0, n - 2)
    frac = (scaled - idx0)[..., None]

    stops_arr = np.asarray(stops, dtype=np.float32)
    c0 = stops_arr[idx0]
    c1 = stops_arr[idx0 + 1]
    rgb = c0 + (c1 - c0) * frac
    return np.clip(rgb, 0, 255).astype(np.uint8)


def pick_monospace_font(size: int) -> pygame.font.Font:
    """Pick the cleanest available monospace font on the system."""
    preferred = [
        "JetBrainsMono Nerd Font Mono",
        "JetBrainsMono Nerd Font",
        "JetBrains Mono",
        "DejaVu Sans Mono",
        "Ubuntu Mono",
        "Liberation Mono",
        "monospace",
    ]
    for name in preferred:
        path = pygame.font.match_font(name)
        if path:
            return pygame.font.Font(path, size)
    return pygame.font.SysFont("monospace", size)


class AsciiCanvas:
    """High-speed NumPy-backed ASCII character canvas rendered via Pygame."""

    def __init__(
        self,
        cols: int = 112,
        rows: int = 54,
        font_size: int = 15,
        bg_color: tuple[int, int, int] = (7, 6, 15),
    ) -> None:
        self.cols = cols
        self.rows = rows
        self.bg_color = bg_color
        self.font = pick_monospace_font(font_size)

        # Measure consistent monospace cell dimensions.
        sample_w, sample_h = self.font.size("M")
        self.cell_w = max(7, sample_w)
        self.cell_h = max(12, int(sample_h * 0.92))
        self.width = self.cols * self.cell_w
        self.height = self.rows * self.cell_h
        self.char_aspect = self.cell_w / self.cell_h

        self.chars = np.zeros((self.rows, self.cols), dtype=np.int32)
        self.colors = np.zeros((self.rows, self.cols, 3), dtype=np.uint8)

        # Normalized coordinates centered at (0, 0), corrected for character aspect.
        xs = (np.arange(self.cols, dtype=np.float32) + 0.5) / self.cols * 2.0 - 1.0
        ys = (np.arange(self.rows, dtype=np.float32) + 0.5) / self.rows * 2.0 - 1.0
        self.grid_x, self.grid_y = np.meshgrid(xs, ys)
        self.aspect_x = self.grid_x * (self.width / self.height)
        self.aspect_y = self.grid_y

        self._glyph_alphas = self._build_glyph_atlas()
        self._bg_arr = np.asarray(self.bg_color, dtype=np.uint16)
        self._buf_u16 = np.empty(
            (self.cols, self.cell_w, self.rows, self.cell_h, 3), dtype=np.uint16
        )
        self._inv_buf_u16 = np.empty(
            (self.cols, self.cell_w, self.rows, self.cell_h, 3), dtype=np.uint16
        )
        self._base_surf = pygame.Surface((self.width, self.height))

        # Precompute reusable index arrays for fast ramp mapping.
        self._ramp_cache: dict[str, np.ndarray] = {}

    def _build_glyph_atlas(self) -> np.ndarray:
        """Pre-render every glyph into a (N, cell_w, cell_h) uint16 alpha mask."""
        atlas = np.zeros((len(CHARSET), self.cell_w, self.cell_h), dtype=np.uint16)
        for idx, ch in enumerate(CHARSET):
            if ch == " ":
                continue
            surf = self.font.render(ch, True, (255, 255, 255))
            # Center glyph inside the cell.
            cell = pygame.Surface((self.cell_w, self.cell_h), pygame.SRCALPHA)
            ox = (self.cell_w - surf.get_width()) // 2
            oy = (self.cell_h - surf.get_height()) // 2
            cell.blit(surf, (ox, oy))
            alpha = pygame.surfarray.pixels_alpha(cell).copy()
            atlas[idx] = alpha.astype(np.uint16)
        return atlas

    def get_ramp_indices(self, ramp: str) -> np.ndarray:
        """Return cached glyph indices for an intensity ramp string."""
        if ramp not in self._ramp_cache:
            indices = [CHAR_TO_IDX.get(c, 0) for c in ramp]
            self._ramp_cache[ramp] = np.asarray(indices, dtype=np.int32)
        return self._ramp_cache[ramp]

    def clear(self, tint: tuple[int, int, int] | None = None) -> None:
        """Reset all cells to blank spaces."""
        self.chars.fill(0)
        self.colors.fill(0)
        if tint is not None:
            self._bg_arr = np.asarray(tint, dtype=np.uint16)

    def set_cell(
        self, row: int, col: int, ch: str, color: tuple[int, int, int]
    ) -> None:
        """Write a single character and RGB color if within grid bounds."""
        if 0 <= row < self.rows and 0 <= col < self.cols:
            self.chars[row, col] = CHAR_TO_IDX.get(ch, CHAR_TO_IDX["*"])
            self.colors[row, col] = color

    def draw_text(
        self,
        row: int,
        col: int,
        text: str,
        color: tuple[int, int, int],
        align: str = "left",
    ) -> None:
        """Draw a string directly into the ASCII character grid."""
        if not (0 <= row < self.rows):
            return
        start_col = col
        if align == "center":
            start_col = col - len(text) // 2
        elif align == "right":
            start_col = col - len(text)

        for i, ch in enumerate(text):
            c = start_col + i
            if 0 <= c < self.cols and ch != " ":
                self.chars[row, c] = CHAR_TO_IDX.get(ch, CHAR_TO_IDX.get("?", 0))
                self.colors[row, c] = color

    def apply_mask_ramp(
        self,
        mask: np.ndarray,
        intensity: np.ndarray,
        colors: np.ndarray,
        ramp: str = SOFT_RAMP,
    ) -> None:
        """Write characters and colors where `mask` is True."""
        ramp_idx = self.get_ramp_indices(ramp)
        n = len(ramp_idx)
        norm = np.clip(intensity, 0.0, 0.9999)
        picked = ramp_idx[(norm * n).astype(np.int32)]
        self.chars = np.where(mask, picked, self.chars)
        mask3 = mask[..., None]
        self.colors = np.where(mask3, colors, self.colors)

    def add_starfield(
        self, t: float, seed: int = 42, density: float = 0.018, tint=(190, 185, 235)
    ) -> None:
        """Scatter softly twinkling background ASCII stars on empty cells."""
        rng = np.random.default_rng(seed)
        count = max(12, int(self.rows * self.cols * density))
        rs = rng.integers(0, self.rows, size=count)
        cs = rng.integers(0, self.cols, size=count)
        phases = rng.uniform(0.0, math.tau, size=count)
        speeds = rng.uniform(0.8, 2.4, size=count)

        twinkle = 0.5 + 0.5 * np.sin(t * speeds + phases)
        glyphs = [".", ",", "+", "*"]
        for r, c, tw in zip(rs, cs, twinkle):
            if self.chars[r, c] != 0:
                continue
            if tw < 0.22:
                continue
            g = glyphs[min(3, int(tw * 3.8))]
            b = 0.25 + 0.75 * float(tw)
            col = (
                int(tint[0] * b),
                int(tint[1] * b),
                int(tint[2] * b),
            )
            self.set_cell(int(r), int(c), g, col)

    def add_ripples(self, ripples: Iterable[dict]) -> None:
        """Draw interactive mouse click/hover ASCII starlight ripples."""
        for rp in ripples:
            age = rp["age"]
            life = rp["life"]
            if age >= life:
                continue
            progress = age / life
            fade = (1.0 - progress) ** 1.5
            radius = 0.04 + progress * 0.48
            ring_width = 0.045

            dx = self.aspect_x - rp["x"]
            dy = self.aspect_y - rp["y"]
            dist = np.sqrt(dx * dx + dy * dy)
            band = np.abs(dist - radius)
            hit = band < ring_width
            if not np.any(hit):
                continue

            spark = (1.0 - band / ring_width) * fade
            ch = "*" if progress < 0.35 else ("." if progress > 0.7 else "+")
            ch_idx = CHAR_TO_IDX.get(ch, CHAR_TO_IDX["*"])
            rgb = np.array(rp.get("color", (255, 195, 220)), dtype=np.float32)

            rs, cs = np.where(hit)
            for r, c in zip(rs, cs):
                s = float(spark[r, c])
                if s < 0.15:
                    continue
                new_col = np.clip(rgb * s, 0, 255).astype(np.uint8)
                # Blend brightly onto whatever is underneath or empty space.
                if self.chars[r, c] == 0:
                    self.chars[r, c] = ch_idx
                    self.colors[r, c] = new_col
                else:
                    blended = np.clip(
                        self.colors[r, c].astype(np.int32) + new_col.astype(np.int32),
                        0,
                        255,
                    ).astype(np.uint8)
                    self.colors[r, c] = blended

    def render(self, target: pygame.Surface, bloom: bool = True) -> None:
        """Rasterize the ASCII grid onto `target` with optional additive bloom."""
        # alphas shape: (cols, cell_w, rows, cell_h, 1) without expanding colors via .repeat().
        alphas = self._glyph_alphas[self.chars].transpose(1, 2, 0, 3)[..., None]
        cols_t = self.colors.transpose(1, 0, 2)[:, None, :, None, :].astype(np.uint16)

        np.multiply(cols_t, alphas, out=self._buf_u16)
        np.multiply(255 - alphas, self._bg_arr, out=self._inv_buf_u16)
        self._buf_u16 += self._inv_buf_u16
        self._buf_u16 >>= 8

        pixels_u8 = self._buf_u16.reshape(self.width, self.height, 3).astype(np.uint8)
        pygame.surfarray.blit_array(self._base_surf, pixels_u8)
        target.blit(self._base_surf, (0, 0))

        if bloom:
            small_w = max(1, self.width // 4)
            small_h = max(1, self.height // 4)
            down = pygame.transform.smoothscale(self._base_surf, (small_w, small_h))
            up = pygame.transform.smoothscale(down, (self.width, self.height))
            up.set_alpha(105)
            target.blit(up, (0, 0), special_flags=pygame.BLEND_RGB_ADD)
