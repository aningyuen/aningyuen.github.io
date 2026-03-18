# Marker targets

This folder holds `targets.mind` — the compiled marker file MindAR uses to detect your doll images.

## How to create targets.mind

1. Go to https://hiukim.github.io/mind-ar-js-doc/tools/compile
2. Upload your 6 marker images (one per doll — high contrast, avoid plain white/black).
   Order matters: image 0 = kick, 1 = hi-hat, 2 = bass, 3 = chords, 4 = melody, 5 = fx.
3. Click **Compile** — download the `.mind` file.
4. Place it here as `targets.mind`.

## Tips for good markers
- Use images with lots of detail and sharp edges (no gradients, no blurry photos).
- Size: print at least 4×4 cm on each doll.
- Avoid symmetrical patterns — MindAR needs to tell orientation.
- Different colours per doll helps visually but doesn't affect tracking.
