# I love you Riya

[Watch the flower bloom](https://legendaryakshat.github.io/love-words-flower/)

A 3D rose made from “I love you Riya” in 117 languages. One sentence floats into a bud as thousands more form the stem and leaves. Seven rings of petals open around a spiral center above a black mirror. The animation takes 30 seconds.

![Close-up of the flower in full bloom](src/bloom.jpg)

Once the rose blooms, drag to rotate it. Point at any leaf or petal and scroll, or pinch on a touchscreen. **Drag while zoomed in** to move up, down or sideways. Right-drag with a mouse to rotate the rose even in close-up.

Double-click or double-tap a word for a close-up. Repeat to return to the full view. Press **R** or refresh the page to replay. The animation needs WebGL 2. A still from the scene is available if the 3D renderer cannot start.

## Run locally

Use Node.js 22 and npm. All font subsets are included.

```bash
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/` or `npm run build:single` for a standalone `dist-single/index.html`.

GitHub Actions builds and publishes `dist/` to GitHub Pages on every push to `main`. The [deployment workflow](.github/workflows/pages.yml) can also run manually.

Append `?seek=18&pause` to preview the bloom at 18 seconds. Add `&view=9.6,206,38,6.98` to choose a camera radius, azimuth, elevation and target height.

## Structure

```
src/
  App.jsx                         fonts -> atlas -> flower guides -> <Experience>
  components/
    Experience.jsx                scene, lights, fog, post-processing, master timeline
    TypographyFlower.jsx          all sentences: one instanced geometry, 2 draw calls
    ReflectiveFloor.jsx           real planar reflection (drei MeshReflectorMaterial) + contact shadows
    ParticleSystem.jsx            fine floating light motes
    CameraController.jsx          scripted cinematography, then OrbitControls
  animations/growthTimeline.js    the 30 s GSAP timeline (flower + camera in one)
  shaders/wordShaders.js          flight, assembly, unfolding, bending, growth, sway, lighting
  utils/
    languageData.json             117 translations
    petalCoordinates.js           guides for the stem, leaves, sepals, 42 rose petals and spiral center
    typographyPlacement.js        lays sentences end-to-end along guide lines, packs GPU attributes
    textAtlas.js / fonts.js       shaped multilingual glyph atlas from subsetted Noto fonts
tools/build_fonts.py              re-subsets fonts after editing languageData.json
```

### Timeline
| s | What happens |
|---|---|
| 0–5 | “I love you Riya” moves toward the bud as the first words arrive |
| 5–10 | The bud grows and rises, sepals and leaves form, the camera follows |
| 10–16 | Outer petals unfold one at a time |
| 16–23 | Inner petals assemble and bloom, and the spiral centre closes in |
| 23–27 | The camera pulls back to show the rose and its reflection |
| 27–30 | The camera moves in for a closer view, then hands over to free orbit |

### How the words form a flower
The app adds “Riya” to each translated phrase before the browser lays out the text, preserving the name in Latin letters for every script. Rows of complete phrases follow the curve of each petal. A shader folds the rows into a bud and opens them one ring at a time. The glow fades as each phrase lands.

## Tuning
- Adjust petal count, radius, crown height and curl with `rings` in `petalCoordinates.js`.
- Set the text density in `App.jsx`. Small screens use 0.6 automatically.
- Edit timing and camera moves in `growthTimeline.js`.
- Change the reflection strength and blur in `ReflectiveFloor.jsx`.

## Credits

Adapted from [Arpita Tech AI’s original Love Words Flower](https://github.com/Argupta99/creative-code-reels/tree/5c3e62887cec64b56503b7457be063b7513b3605/love-words-flower) and the accompanying source PDF. This edition restores the PDF’s neon arrival effect and adjusts the camera for portrait screens and close-up reading.

The Cormorant Garamond and Noto subsets retain their [SIL Open Font License and copyright notices](public/FONT-LICENSE.txt).
