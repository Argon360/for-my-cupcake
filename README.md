# Home For Shruti

An interactive animated ASCII-art experience (both a **static website** for GitHub Pages and a **Python desktop / reel exporter**), inspired by the style of [@dwcminh.ascii](https://github.com/dwcminh/ascii-art) and built around Dhiraj's letters to Shruti (*Cupcake* / *Shanti*).

## Chapters

1. **Chapter I — The Girl Who Felt Like Home**: A 3D rotating, softly beating ASCII heart surrounded by fireflies and quiet daily echoes (*"Dhirajjj"*, *"good morning"*, *"good night"*).
2. **Chapter II — Stability. Peace. Home.**: Moonlit ASCII ocean waves at Dadar Beach with a warm Siddhivinayak lantern glow on the horizon.
3. **Chapter III — Watering The Plant**: Gentle water droplets nourishing an unhurried, blooming procedural ASCII rose and falling petals.
4. **Chapter IV — My Sweet Little Cupcake**: A glowing ASCII cupcake with rising steam hearts and affectionate reminders (*"drink water"*, *"yoga"*, *"15% irritation limit"*).
5. **Chapter V — Every Single Day**: Twin orbiting stars coalescing into a `Shruti ♥ Dhiraj` (*Cupcake & Bub*) constellation finale.

## Interactive Website (`docs/`) & GitHub Pages

Open locally:

```bash
python3 -m http.server --directory docs 8080
```

Then visit `http://localhost:8080`.

To host via GitHub Pages, push the repo to GitHub (the included [pages.yml](.github/workflows/pages.yml) workflow deploys `docs/` automatically when Pages is set to **GitHub Actions**, or you can set Pages **Deploy from a branch** to `main` -> `/docs`).

## Python Desktop App & Video Exporter

```bash
./run.sh
```

Or with options:

```bash
./run.sh --reel                 # 9:16 portrait layout (phone / WhatsApp status proportion)
./run.sh --chapter 3            # Start directly on Chapter III
./run.sh --export-mp4 exports/for_shruti.mp4
./run.sh --export-gif exports/preview.gif
./run.sh --reel --export-mp4 exports/for_shruti_reel.mp4
```

## Controls

| Key / Input | Action |
|---|---|
| `←` / `→` or `1`–`5` | Switch between chapters |
| `L` | Open / close the full letter card for the current chapter |
| `Space` / `P` | Pause / resume animation |
| `M` | Mute / unmute the synthesized music-box soundtrack |
| `H` | Toggle bottom hints HUD |
| `S` | Save a PNG snapshot to `exports/` |
| Mouse click | Spawn glowing ASCII starlight ripples |
| `Esc` / `Q` | Close letter card or exit |
