# Love Words Flower

[Watch the flower bloom](https://legendaryakshat.github.io/love-words-flower/)

A 3D peony-rose made from “I love you” in 117 languages. In 30 seconds, glowing words gather into a bud, climb a stem, and open into 72 pink petals above a black mirror.

![Close-up of the flower in full bloom](src/bloom.jpg)

After the bloom, **drag** to orbit and **scroll or pinch** to zoom into the words. Press **R** or refresh the page to replay. The animation needs WebGL 2. A still from the scene is available if the 3D renderer cannot start.

## Run locally

Use Node.js 22 and npm. All font subsets are included.

```bash
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/` or `npm run build:single` for a standalone `dist-single/index.html`.

GitHub Actions builds and publishes `dist/` to GitHub Pages on every push to `main`. The [deployment workflow](.github/workflows/pages.yml) can also run manually.

Append `?seek=18&pause` to preview the bloom at 18 seconds. Add `&view=9.6,143,25,6` to choose a camera radius, azimuth, elevation and target height.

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
    petalCoordinates.js           invisible guides: stem, leaves, sepals, 72 phyllotaxis petals, spiral centre
    typographyPlacement.js        lays sentences end-to-end along guide lines, packs GPU attributes
    textAtlas.js / fonts.js       shaped multilingual glyph atlas from subsetted Noto fonts
tools/build_fonts.py              re-subsets fonts after editing languageData.json
```

### Timeline
| s | What happens |
|---|---|
| 0–5 | A tiny closed bud of sentences appears on a short stem |
| 5–10 | The bud grows and rises, sepals and leaves form, the camera follows |
| 10–16 | Outer petals unfold one at a time |
| 16–23 | Inner petals assemble and bloom, and the spiral centre closes in |
| 23–27 | Full bloom settles and starts a gentle sway |
| 27–30 | The camera pulls back to reveal the flower and its reflection, then hands over to free orbit |

### How the words form a flower
The browser lays out each phrase once in its own script and stores the result in a texture atlas. A shader wraps the phrases around invisible guides for the petals, leaves, stem and spiral centre. The glow fades as each phrase lands. Desktop views use about 22,000 phrases, with fewer on small screens.

## Tuning
- Petal count, shape and opening: the `NP` loop in `petalCoordinates.js` (`phi` / `bend` are bud→bloom angles)
- Density: `buildFlower(..., { density })` in `App.jsx` (phones use 0.6 automatically)
- Timing and camera: `growthTimeline.js`
- Mirror: `ReflectiveFloor.jsx` (`mixStrength`, `blur`, `mixBlur`)

## Credits

Adapted from [Arpita Tech AI’s original Love Words Flower](https://github.com/Argupta99/creative-code-reels/tree/5c3e62887cec64b56503b7457be063b7513b3605/love-words-flower) and the accompanying source PDF. This edition restores the PDF’s neon arrival effect and adjusts the camera for portrait screens and close-up reading.

The Cormorant Garamond and Noto subsets retain their [SIL Open Font License and copyright notices](public/FONT-LICENSE.txt).
