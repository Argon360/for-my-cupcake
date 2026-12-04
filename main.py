"""Home For Shruti — Interactive animated ASCII art experience & reel exporter."""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pygame

from engine.audio import AmbientAudio
from engine.canvas import AsciiCanvas
from engine.text_overlay import TextOverlay
from scenes import ALL_SCENES


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Home For Shruti — Animated ASCII art letters & reel generator."
    )
    parser.add_argument(
        "--reel",
        action="store_true",
        help="Use 9:16 portrait layout ideal for phone viewing or WhatsApp reels.",
    )
    parser.add_argument(
        "--chapter",
        type=int,
        default=1,
        choices=range(1, len(ALL_SCENES) + 1),
        help="Start at chapter 1..5 (default: 1).",
    )
    parser.add_argument(
        "--mute",
        action="store_true",
        help="Start with ambient audio muted.",
    )
    parser.add_argument(
        "--no-hud",
        action="store_true",
        help="Hide bottom keyboard hints for a clean cinematic view.",
    )
    parser.add_argument(
        "--export-mp4",
        type=str,
        default=None,
        metavar="PATH",
        help="Render the full multi-chapter story headlessly to an MP4 file via ffmpeg.",
    )
    parser.add_argument(
        "--export-gif",
        type=str,
        default=None,
        metavar="PATH",
        help="Render a looping highlight preview GIF via ffmpeg.",
    )
    parser.add_argument(
        "--fps",
        type=int,
        default=30,
        help="Target FPS for export mode (default: 30). Interactive mode runs at 60 FPS.",
    )
    parser.add_argument(
        "--snapshot-all",
        action="store_true",
        help="Headlessly render a PNG snapshot of all 5 chapters into exports/ and exit.",
    )
    return parser.parse_args()


def make_canvas(reel_mode: bool) -> AsciiCanvas:
    """Create either landscape desktop or 9:16 portrait ASCII canvas."""
    if reel_mode:
        return AsciiCanvas(cols=68, rows=74, font_size=13)
    return AsciiCanvas(cols=110, rows=48, font_size=14)


def render_frame(
    canvas: AsciiCanvas,
    overlay: TextOverlay,
    scene,
    scene_idx: int,
    total_scenes: int,
    global_t: float,
    chapter_t: float,
    dt: float,
    ripples: list[dict],
    show_letter: bool,
    show_hud: bool,
    paused: bool,
    muted: bool,
    target: pygame.Surface,
) -> None:
    """Render one complete frame (ASCII art + ripples + poetic typography + fade)."""
    scene.render(canvas, global_t, dt)
    if ripples:
        canvas.add_ripples(ripples)
    canvas.render(target, bloom=True)

    overlay.draw_chapter_chrome(
        surface=target,
        meta=scene.meta,
        chapter_time=chapter_t,
        chapter_duration=scene.duration,
        chapter_idx=scene_idx,
        total_chapters=total_scenes,
        show_letter=show_letter,
        show_hud=show_hud,
        paused=paused,
        muted=muted,
    )

    # Gentle dark cross-fade at chapter boundaries.
    fade = 0.0
    if chapter_t < 0.65:
        fade = 1.0 - chapter_t / 0.65
    elif scene.duration - chapter_t < 0.65:
        fade = 1.0 - max(0.0, scene.duration - chapter_t) / 0.65
    if fade > 0.01:
        veil = pygame.Surface((canvas.width, canvas.height))
        veil.fill((7, 6, 15))
        veil.set_alpha(int(fade * 235))
        target.blit(veil, (0, 0))


def run_snapshot_all(args: argparse.Namespace) -> None:
    """Render one rich mid-chapter PNG for every chapter headlessly."""
    os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
    pygame.init()
    canvas = make_canvas(args.reel)
    overlay = TextOverlay(canvas.width, canvas.height)
    surf = pygame.Surface((canvas.width, canvas.height))
    out_dir = Path("exports")
    out_dir.mkdir(exist_ok=True)

    sample_times = [4.2, 5.0, 7.2, 5.5, 6.0]
    for idx, scene_cls in enumerate(ALL_SCENES):
        scene = scene_cls()
        t_val = sample_times[idx]
        render_frame(
            canvas=canvas,
            overlay=overlay,
            scene=scene,
            scene_idx=idx,
            total_scenes=len(ALL_SCENES),
            global_t=t_val,
            chapter_t=t_val,
            dt=1 / 30,
            ripples=[],
            show_letter=False,
            show_hud=False,
            paused=False,
            muted=True,
            target=surf,
        )
        out_path = out_dir / f"chapter_{idx + 1}.png"
        pygame.image.save(surf, str(out_path))
        print(f"Saved {out_path} ({canvas.width}x{canvas.height})")
    pygame.quit()


def run_export(args: argparse.Namespace) -> None:
    """Pipe frames directly into ffmpeg to produce MP4 or GIF."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        print("Error: ffmpeg is required for --export-mp4 / --export-gif.", file=sys.stderr)
        sys.exit(1)

    os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
    pygame.init()
    canvas = make_canvas(args.reel)
    overlay = TextOverlay(canvas.width, canvas.height)
    surf = pygame.Surface((canvas.width, canvas.height))

    scenes = [cls() for cls in ALL_SCENES]
    fps = args.fps
    dt = 1.0 / fps

    if args.export_gif:
        out_path = Path(args.export_gif)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        # Render a crisp 10-second loop across Chapter I (heart) & Chapter III (rose) or full condensed reel.
        clip_duration = 3.0
        vf = (
            f"fps={min(fps, 20)},scale=540:-1:flags=lanczos,"
            "split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse"
        )
        cmd = [
            ffmpeg,
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{canvas.width}x{canvas.height}",
            "-r",
            str(fps),
            "-i",
            "-",
            "-vf",
            vf,
            str(out_path),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        assert proc.stdin is not None
        for idx, scene in enumerate(scenes):
            frames = int(clip_duration * fps)
            for f in range(frames):
                local_t = 3.5 + f * dt
                render_frame(
                    canvas, overlay, scene, idx, len(scenes),
                    local_t, local_t, dt, [], False, False, False, True, surf,
                )
                proc.stdin.write(pygame.image.tobytes(surf, "RGB"))
        proc.stdin.close()
        proc.wait()
        print(f"Exported GIF: {out_path}")

    if args.export_mp4:
        out_path = Path(args.export_mp4)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        # Ensure even dimensions for libx264.
        w_even = canvas.width - (canvas.width % 2)
        h_even = canvas.height - (canvas.height % 2)
        cmd = [
            ffmpeg,
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{canvas.width}x{canvas.height}",
            "-r",
            str(fps),
            "-i",
            "-",
            "-vf",
            f"crop={w_even}:{h_even}:0:0",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "18",
            str(out_path),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        assert proc.stdin is not None
        global_t = 0.0
        for idx, scene in enumerate(scenes):
            frames = int(scene.duration * fps)
            for f in range(frames):
                chapter_t = f * dt
                render_frame(
                    canvas, overlay, scene, idx, len(scenes),
                    global_t, chapter_t, dt, [], False, False, False, True, surf,
                )
                proc.stdin.write(pygame.image.tobytes(surf, "RGB"))
                global_t += dt
        proc.stdin.close()
        proc.wait()
        print(f"Exported MP4: {out_path}")

    pygame.quit()


def run_interactive(args: argparse.Namespace) -> None:
    """Launch the real-time interactive Pygame window."""
    pygame.init()
    canvas = make_canvas(args.reel)
    screen = pygame.display.set_mode((canvas.width, canvas.height))
    pygame.display.set_caption("Home For Shruti  ♥  For My Sweet Little Cupcake")

    overlay = TextOverlay(canvas.width, canvas.height)
    audio = AmbientAudio(enabled=not args.mute)
    audio.start()

    scenes = [cls() for cls in ALL_SCENES]
    scene_idx = args.chapter - 1
    chapter_t = 0.0
    global_t = 0.0

    show_letter = False
    show_hud = not args.no_hud
    paused = False
    ripples: list[dict] = []
    clock = pygame.time.Clock()
    running = True

    while running:
        dt = min(0.05, clock.tick(60) / 1000.0)

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key in (pygame.K_q,):
                    running = False
                elif event.key == pygame.K_ESCAPE:
                    if show_letter:
                        show_letter = False
                    else:
                        running = False
                elif event.key in (pygame.K_RIGHT, pygame.K_n, pygame.K_RETURN):
                    scene_idx = (scene_idx + 1) % len(scenes)
                    chapter_t = 0.0
                elif event.key in (pygame.K_LEFT, pygame.K_b):
                    scene_idx = (scene_idx - 1) % len(scenes)
                    chapter_t = 0.0
                elif event.key in (
                    pygame.K_1,
                    pygame.K_2,
                    pygame.K_3,
                    pygame.K_4,
                    pygame.K_5,
                ):
                    scene_idx = event.key - pygame.K_1
                    chapter_t = 0.0
                elif event.key == pygame.K_l:
                    show_letter = not show_letter
                elif event.key in (pygame.K_SPACE, pygame.K_p):
                    paused = not paused
                elif event.key == pygame.K_m:
                    audio.toggle_mute()
                elif event.key == pygame.K_h:
                    show_hud = not show_hud
                elif event.key == pygame.K_s:
                    out_dir = Path("exports")
                    out_dir.mkdir(exist_ok=True)
                    snap = out_dir / f"snapshot_ch{scene_idx + 1}_{int(global_t * 10)}.png"
                    pygame.image.save(screen, str(snap))
            elif event.type == pygame.MOUSEBUTTONDOWN:
                mx, my = event.pos
                nx = (mx / canvas.width * 2.0 - 1.0) * (canvas.width / canvas.height)
                ny = my / canvas.height * 2.0 - 1.0
                ripples.append(
                    {
                        "x": nx,
                        "y": ny,
                        "age": 0.0,
                        "life": 1.15,
                        "color": scenes[scene_idx].meta.accent_color,
                    }
                )

        if not paused:
            global_t += dt
            chapter_t += dt
            if chapter_t >= scenes[scene_idx].duration:
                scene_idx = (scene_idx + 1) % len(scenes)
                chapter_t = 0.0

        for rp in ripples:
            rp["age"] += dt
        ripples = [rp for rp in ripples if rp["age"] < rp["life"]]

        render_frame(
            canvas=canvas,
            overlay=overlay,
            scene=scenes[scene_idx],
            scene_idx=scene_idx,
            total_scenes=len(scenes),
            global_t=global_t,
            chapter_t=chapter_t,
            dt=dt,
            ripples=ripples,
            show_letter=show_letter,
            show_hud=show_hud,
            paused=paused,
            muted=audio.muted,
            target=screen,
        )
        pygame.display.flip()

    audio.stop()
    pygame.quit()


def main() -> None:
    args = parse_args()
    if args.snapshot_all:
        run_snapshot_all(args)
    elif args.export_mp4 or args.export_gif:
        run_export(args)
    else:
        run_interactive(args)


if __name__ == "__main__":
    main()
