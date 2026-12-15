// Loads the subsetted Noto / Cormorant faces (one family per subset file) and
// returns a CSS font stack for each script key, e.g. stacks.jp -> '"lw-jp-0","lw-jp-1",serif'.
import manifest from '../fonts/manifest.json'

const urls = import.meta.glob('../fonts/*.woff2', { eager: true, query: '?url', import: 'default' })

const FALLBACK = '"Nirmala UI","Noto Sans","Segoe UI","Yu Gothic","Malgun Gothic","Microsoft YaHei","Leelawadee UI",serif'

export async function loadFonts() {
  const stacks = {}
  await Promise.all(
    manifest.map(async (m) => {
      const url = urls[`../fonts/${m.file}`]
      ;(stacks[m.key] ||= []).push(m.family)
      try {
        const face = new FontFace(m.family, `url(${url})`, { weight: '600', style: 'normal' })
        await face.load()
        document.fonts.add(face)
      } catch (e) {
        console.warn('font failed', m.family, e)
      }
    })
  )
  // The name uses the bundled Latin face even alongside non-Latin scripts.
  const latin = stacks.latin || []
  for (const [key, faces] of Object.entries(stacks)) {
    const families = key === 'latin' ? faces : [...faces, ...latin]
    stacks[key] = families.map(f => `"${f}"`).join(',') + ',' + FALLBACK
  }
  return stacks
}
