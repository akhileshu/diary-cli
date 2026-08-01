# Convert the Diary Demo to GIF

Use FFmpeg's adaptive palette generation and dithering to preserve screen-text
and interface colors while keeping the README asset practical in size:

```bash
ffmpeg -y -i docs/diary-cli-demo.mp4 \
  -filter_complex "[0:v]fps=8,scale=960:-2:flags=lanczos,split[palette_input][gif_input];[palette_input]palettegen=stats_mode=diff:max_colors=256[palette];[gif_input][palette]paletteuse=dither=sierra2_4a" \
  -loop 0 docs/diary-cli-demo.gif
```

The output is 960×540 at 8 frames per second and loops continuously.
