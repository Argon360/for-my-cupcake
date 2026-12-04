"""Poetic typography, typewriter captions, letter viewer, and subtle HUD."""

from __future__ import annotations

import textwrap
from dataclasses import dataclass

import pygame

from engine.canvas import pick_monospace_font


@dataclass(frozen=True)
class ChapterMeta:
    """Metadata and curated personal quotes for each chapter."""

    number: str
    title: str
    subtitle: str
    couplet: str
    quotes: tuple[str, ...]
    letter_excerpt: tuple[str, ...]
    accent_color: tuple[int, int, int]


class TextOverlay:
    """Renders atmospheric captions, Hindi/Urdu couplets, and a toggleable letter card."""

    def __init__(self, width: int, height: int) -> None:
        self.width = width
        self.height = height
        self.font_title = pick_monospace_font(18)
        self.font_sub = pick_monospace_font(13)
        self.font_quote = pick_monospace_font(15)
        self.font_hud = pick_monospace_font(12)
        self.font_letter = pick_monospace_font(14)

    def draw_chapter_chrome(
        self,
        surface: pygame.Surface,
        meta: ChapterMeta,
        chapter_time: float,
        chapter_duration: float,
        chapter_idx: int,
        total_chapters: int,
        show_letter: bool,
        show_hud: bool,
        paused: bool,
        muted: bool,
    ) -> None:
        """Draw chapter header, rotating typewriter quotes, and optional letter card."""
        fade_in = min(1.0, chapter_time / 1.2)
        fade_out = min(1.0, max(0.0, (chapter_duration - chapter_time) / 1.0))
        alpha_scale = min(fade_in, fade_out)

        # Subtle dark scrims at top and bottom so text stays crisp over bright ASCII art.
        top_scrim = pygame.Surface((self.width, 72), pygame.SRCALPHA)
        top_scrim.fill((7, 6, 15, 165))
        surface.blit(top_scrim, (0, 0))

        bot_h = 114 if show_hud else 84
        bot_scrim = pygame.Surface((self.width, bot_h), pygame.SRCALPHA)
        bot_scrim.fill((7, 6, 15, 215))
        surface.blit(bot_scrim, (0, self.height - bot_h))

        # Top poetic header
        header_text = f"{meta.number}  ·  {meta.title}"
        self._blit_centered(
            surface,
            self.font_title,
            header_text,
            self.width // 2,
            24,
            self._fade_color(meta.accent_color, alpha_scale),
        )
        self._blit_centered(
            surface,
            self.font_sub,
            meta.couplet,
            self.width // 2,
            48,
            self._fade_color((225, 205, 220), alpha_scale * 0.88),
        )

        # Bottom rotating letter quote with gentle typewriter reveal
        if meta.quotes:
            slot_len = chapter_duration / len(meta.quotes)
            q_idx = min(len(meta.quotes) - 1, int(chapter_time / slot_len))
            local_t = chapter_time - q_idx * slot_len
            quote = meta.quotes[q_idx]

            chars_shown = min(len(quote), max(1, int(local_t * 36)))
            visible_quote = quote[:chars_shown]
            q_fade = min(1.0, local_t / 0.5) * min(
                1.0, max(0.0, (slot_len - local_t) / 0.6)
            )
            q_color = self._fade_color((248, 232, 238), q_fade * fade_out)

            max_chars = max(36, (self.width - 100) // 9)
            lines = textwrap.wrap(visible_quote, width=max_chars)
            base_y = self.height - 76 - (len(lines) - 1) * 20
            for idx, line in enumerate(lines):
                self._blit_centered(
                    surface,
                    self.font_quote,
                    line,
                    self.width // 2,
                    base_y + idx * 20,
                    q_color,
                    shadow=True,
                )

        # Progress dots + subtle controls bar
        if show_hud:
            self._draw_hud(
                surface,
                chapter_idx,
                total_chapters,
                chapter_time,
                chapter_duration,
                meta.accent_color,
                paused,
                muted,
                show_letter,
            )

        if show_letter:
            self._draw_letter_modal(surface, meta)

    def _draw_hud(
        self,
        surface: pygame.Surface,
        chapter_idx: int,
        total_chapters: int,
        chapter_time: float,
        chapter_duration: float,
        accent: tuple[int, int, int],
        paused: bool,
        muted: bool,
        show_letter: bool,
    ) -> None:
        dots = []
        for i in range(total_chapters):
            dots.append("●" if i == chapter_idx else "○")
        dot_str = " ".join(dots)
        pct = min(1.0, max(0.0, chapter_time / chapter_duration))

        bar_w = 180
        bar_x = (self.width - bar_w) // 2
        bar_y = self.height - 34
        pygame.draw.rect(surface, (45, 38, 60), (bar_x, bar_y, bar_w, 3), border_radius=2)
        pygame.draw.rect(
            surface, accent, (bar_x, bar_y, int(bar_w * pct), 3), border_radius=2
        )

        status_bits = [dot_str]
        if paused:
            status_bits.append("PAUSED")
        if muted:
            status_bits.append("MUTED")
        if show_letter:
            status_bits.append("LETTER OPEN")

        hint = (
            "[←/→] Chapter  [L] Letter  [Space] Pause  [M] Sound  [Click] Sparkle"
            if self.width < 720
            else "[←/→] Chapter   [L] Read Letter   [Space] Pause   [M] Sound   [Click] Sparkle"
        )
        self._blit_centered(
            surface,
            self.font_hud,
            "   ·   ".join(status_bits),
            self.width // 2,
            self.height - 48,
            (185, 175, 200),
        )
        self._blit_centered(
            surface,
            self.font_hud,
            hint,
            self.width // 2,
            self.height - 18,
            (130, 122, 150),
        )

    def _draw_letter_modal(self, surface: pygame.Surface, meta: ChapterMeta) -> None:
        """Render a translucent velvet letter card containing full excerpts."""
        pad_x = max(36, int(self.width * 0.11))
        pad_y = max(72, int(self.height * 0.14))
        card_w = self.width - pad_x * 2
        card_h = self.height - pad_y * 2

        overlay = pygame.Surface((card_w, card_h), pygame.SRCALPHA)
        overlay.fill((14, 11, 24, 224))
        pygame.draw.rect(
            overlay, (*meta.accent_color, 150), (0, 0, card_w, card_h), width=1, border_radius=12
        )

        y = 26
        title_wrap_cols = max(24, (card_w - 56) // 11)
        for tline in textwrap.wrap(
            f"For Shruti (Cupcake) — {meta.title}", width=title_wrap_cols
        ):
            title_surf = self.font_title.render(tline, True, meta.accent_color)
            overlay.blit(title_surf, (28, y))
            y += 26
        y += 4

        sub_wrap_cols = max(28, (card_w - 56) // 8)
        for sline in textwrap.wrap(meta.couplet, width=sub_wrap_cols):
            sub_surf = self.font_sub.render(sline, True, (215, 190, 210))
            overlay.blit(sub_surf, (28, y))
            y += 20
        y += 12

        wrap_cols = max(34, (card_w - 56) // 9)
        for paragraph in meta.letter_excerpt:
            wrapped = textwrap.wrap(paragraph, width=wrap_cols)
            for line in wrapped:
                if y > card_h - 48:
                    break
                line_surf = self.font_letter.render(line, True, (242, 234, 240))
                overlay.blit(line_surf, (28, y))
                y += 22
            y += 12

        footer = self.font_hud.render(
            "Press [L] or [Esc] to return to the stars", True, (170, 158, 185)
        )
        overlay.blit(footer, (28, card_h - 28))
        surface.blit(overlay, (pad_x, pad_y))

    @staticmethod
    def _fade_color(
        color: tuple[int, int, int], factor: float
    ) -> tuple[int, int, int]:
        f = max(0.0, min(1.0, factor))
        return (int(color[0] * f), int(color[1] * f), int(color[2] * f))

    @staticmethod
    def _blit_centered(
        surface: pygame.Surface,
        font: pygame.font.Font,
        text: str,
        cx: int,
        cy: int,
        color: tuple[int, int, int],
        shadow: bool = False,
    ) -> None:
        if color[0] + color[1] + color[2] < 8:
            return
        if shadow:
            sh = font.render(text, True, (8, 6, 14))
            surface.blit(sh, sh.get_rect(center=(cx + 1, cy + 1)))
        img = font.render(text, True, color)
        surface.blit(img, img.get_rect(center=(cx, cy)))
