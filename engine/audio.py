"""Pure-NumPy ambient music-box and warm harmonic pad synthesizer."""

from __future__ import annotations

import numpy as np
import pygame


class AmbientAudio:
    """Generates a gentle, looping lo-fi/music-box harmonic progression in memory."""

    def __init__(self, enabled: bool = True) -> None:
        self.available = False
        self.muted = not enabled
        self._channel: pygame.mixer.Channel | None = None
        self._sound: pygame.mixer.Sound | None = None

        if not enabled:
            return

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=22050, size=-16, channels=2, buffer=1024)
            self._sound = self._synthesize_loop()
            self.available = True
        except pygame.error:
            self.available = False

    def start(self) -> None:
        """Begin looping the synthesized soundtrack if audio is initialized."""
        if self.available and self._sound is not None and not self.muted:
            self._channel = self._sound.play(loops=-1, fade_ms=1200)

    def toggle_mute(self) -> bool:
        """Toggle mute state and return the new muted boolean."""
        self.muted = not self.muted
        if not self.available or self._sound is None:
            return self.muted
        if self.muted:
            if self._channel is not None:
                self._channel.pause()
        else:
            if self._channel is None:
                self._channel = self._sound.play(loops=-1, fade_ms=600)
            else:
                self._channel.unpause()
        return self.muted

    def stop(self) -> None:
        """Fade out audio cleanly on exit."""
        if self._channel is not None:
            self._channel.fadeout(300)

    @staticmethod
    def _synthesize_loop(sample_rate: int = 22050, duration: float = 16.0) -> pygame.mixer.Sound:
        """Synthesize a seamless 16-second warm major-7th / add9 progression."""
        n_samples = int(sample_rate * duration)
        t = np.linspace(0.0, duration, n_samples, endpoint=False, dtype=np.float32)

        # Warm romantic chord progression (Fmaj7 -> Dm9 -> Bbmaj7 -> C6), 4s each.
        chords = [
            (174.61, 220.00, 261.63, 329.63),  # Fmaj7
            (146.83, 220.00, 261.63, 329.63),  # Dm9
            (116.54, 174.61, 220.00, 293.66),  # Bbmaj7
            (130.81, 196.00, 220.00, 261.63),  # C6
        ]

        pad = np.zeros(n_samples, dtype=np.float32)
        bar_samples = n_samples // len(chords)

        for idx, freqs in enumerate(chords):
            start = idx * bar_samples
            end = (idx + 1) * bar_samples if idx < len(chords) - 1 else n_samples
            lt = np.linspace(0.0, 4.0, end - start, endpoint=False, dtype=np.float32)
            # Smooth crossfade envelope per chord bar so the loop clicks at zero.
            env = np.sin(np.pi * lt / 4.0) ** 0.75
            chord_wave = np.zeros_like(lt)
            for f in freqs:
                chord_wave += 0.25 * np.sin(2.0 * np.pi * f * lt)
                chord_wave += 0.06 * np.sin(2.0 * np.pi * (f * 2.0) * lt)
            pad[start:end] += chord_wave * env * 0.22

        # Delicate music-box arpeggio plucks on top.
        arpeggio = np.zeros(n_samples, dtype=np.float32)
        melody_notes = [
            (0.0, 523.25), (0.65, 659.25), (1.3, 698.46), (2.2, 880.00),
            (4.0, 587.33), (4.65, 659.25), (5.3, 880.00), (6.4, 783.99),
            (8.0, 466.16), (8.65, 587.33), (9.3, 698.46), (10.5, 659.25),
            (12.0, 523.25), (12.65, 587.33), (13.3, 659.25), (14.4, 783.99),
        ]
        for onset, freq in melody_notes:
            idx0 = int(onset * sample_rate)
            pluck_len = min(int(1.8 * sample_rate), n_samples - idx0)
            if pluck_len <= 0:
                continue
            pt = np.linspace(0.0, pluck_len / sample_rate, pluck_len, dtype=np.float32)
            attack = np.minimum(1.0, pt / 0.015)
            decay = np.exp(-pt * 2.6)
            bell = (
                np.sin(2.0 * np.pi * freq * pt)
                + 0.25 * np.sin(2.0 * np.pi * (freq * 2.0) * pt) * np.exp(-pt * 4.5)
            )
            arpeggio[idx0 : idx0 + pluck_len] += bell * attack * decay * 0.16

        mono = pad + arpeggio
        # Subtle stereo width via gentle phase offset.
        left = np.tanh(mono * 1.1)
        right = np.tanh(np.roll(mono, 240) * 1.1)
        stereo = np.stack([left, right], axis=1)
        pcm = np.clip(stereo * 24000.0, -32767, 32767).astype(np.int16)
        return pygame.sndarray.make_sound(pcm)
