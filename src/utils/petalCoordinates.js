// Invisible positioning guides for the rose. Nothing here is ever rendered:
// every surface below only tells sentences where to stand.
import * as THREE from 'three'
import { v3, COMP, rng32, Picker, lerpColor, layLine, layRibbon, pack } from './typographyPlacement'

const DEG = Math.PI / 180
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

const PAL = {
  petal: [[0, '#420421'], [0.45, '#941039'], [0.74, '#e52d65'], [0.90, '#ff6596'], [0.97, '#ffa4bd'], [1, '#ffe0d6']],
  centre: [[0, '#ffbd81'], [0.5, '#ff7f86'], [1, '#df2956']],
  stem: [[0, '#0d3524'], [0.5, '#1d6a45'], [1, '#4f9d6e']],
  leaf: [[0, '#13492f'], [0.45, '#2f8f5c'], [1, '#a8d8b0']],
  sepal: [[0, '#164a31'], [1, '#86c196']],
}

/** Stem guide: a gently S-curved cubic from the mirror floor up to the receptacle. */
export const STEM = {
  P0: v3(0, 0, 0),
  P1: v3(0.25, 2.2, -0.38),
  P2: v3(-0.22, 4.25, 0.30),
  P3: v3(0, 6, 0),
}

export function buildFlower(entries, { seed = 11, density = 1 } = {}) {
  const rnd = rng32(seed)
  const ctx = { rnd, picker: new Picker(entries, rnd), out: [] }

  const stemCurve = new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3)
  const headBase = STEM.P3.clone()
  const axis = v3(-0.072, 1, -0.064).normalize()
  const headQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), axis)
  const headM = new THREE.Matrix4().compose(headBase, headQ, v3(1, 1, 1))
  const toWorld = (p) => p.applyMatrix4(headM)
  const sway = (P) => clamp(P.y / headBase.y, 0, 1.3)

  /* ------------------------------------------------ stem ---- */
  // parallel-transported frames along the *parametric* t, matching bez(t) in the shader
  const SEG = 300
  const frames = { normals: [], binormals: [] }
  {
    let Nn = v3(1, 0, 0)
    for (let i = 0; i <= SEG; i++) {
      const T = stemCurve.getTangent(i / SEG).normalize()
      Nn = Nn.clone().addScaledVector(T, -Nn.dot(T)).normalize()
      frames.normals.push(Nn)
      frames.binormals.push(T.clone().cross(Nn).normalize())
    }
  }
  const stemR = (t) => 0.075 + 0.045 * Math.pow(1 - t, 1.4) + 0.06 * Math.pow(1 - smooth(t, 0, 0.05), 2)
  const stemS = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1)
    const C = stemCurve.getPoint(tt)
    const i = Math.round(tt * SEG)
    const r = stemR(tt) * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  for (const L of [{ n: 9, r: 1, tw: 1.7, c: 1 }, { n: 7, r: 0.7, tw: -1.25, c: 0.6 }]) {
    const S = stemS(L.r)
    for (let s = 0; s < L.n; s++) {
      const a0 = (s / L.n) * Math.PI * 2 + rnd() * 0.25
      layLine(ctx, {
        S, line: (t) => [t, a0 + L.tw * Math.PI * 2 * t],
        next: (t) => [t, a0 + (Math.PI * 2) / L.n + L.tw * Math.PI * 2 * t],
        t0: 0.004, t1: 0.995, fill: 1.25, maxH: 0.14,
        decorate: (w) => {
          const c = lerpColor(PAL.stem, w.tc + (rnd() - 0.5) * 0.18).multiplyScalar(L.c * (1 - 0.45 * smooth(w.tc, 0.85, 1)))
          Object.assign(w, { comp: COMP.STEM, color: c, delay: w.tc, hinge: w.pose[1].P.clone(), sway: sway(w.pose[1].P) })
        },
      })
    }
  }

  /* ------------------------------------------------ leaves ---- */
  const leaves = [
    { t: 0.24, az: 128, L: 2.35, W: 0.66, elev: [80, 46], droop: [4, 42], fold: [1.2, 0.28], twist: 1.12 },
    { t: 0.43, az: 320, L: 2.1, W: 0.60, elev: [82, 50], droop: [4, 45], fold: [1.2, 0.3], twist: -1.10 },
    { t: 0.62, az: 118, L: 1.53, W: 0.44, elev: [84, 42], droop: [4, 32], fold: [1.2, 0.34], twist: 0.85 },
  ]
  leaves.forEach((lf, li) => {
    const base = stemCurve.getPoint(lf.t)
    const D = v3(Math.cos(lf.az * DEG), 0, Math.sin(lf.az * DEG))
    base.addScaledVector(D, stemR(lf.t) * 0.8)
    const up = v3(0, 1, 0), Lt = D.clone().cross(up).normalize()
    const N = 72
    const mid = [0, 1].map((pose) => {
      const arr = []
      let x = 0, y = 0
      for (let i = 0; i <= N; i++) {
        const e = (lf.elev[pose] - lf.droop[pose] * Math.pow(i / N, 1.4)) * DEG
        arr.push([x, y, e])
        x += (Math.cos(e) * lf.L) / N
        y += (Math.sin(e) * lf.L) / N
      }
      return arr
    })
    const shape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.62))), 0.85)
    const S = (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i
      const A = mid[pose][i], B = mid[pose][i + 1]
      const x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, e = A[2] + (B[2] - A[2]) * k
      const nUp = D.clone().multiplyScalar(-Math.sin(e)).addScaledVector(up, Math.cos(e))
      const tw = -lf.twist * (0.42 + 0.58 * u)
      const lat = Lt.clone().multiplyScalar(Math.cos(tw)).addScaledVector(nUp, Math.sin(tw))
      const nn = Lt.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(nUp, Math.cos(tw))
      const w = lf.W * shape(u) * (pose === 0 ? 0.4 : 1)
      return base.clone().addScaledVector(D, x).addScaledVector(up, y).addScaledVector(lat, v * w)
        .addScaledVector(nn, lf.fold[pose] * Math.abs(v) * w * 0.8 + 0.04 * lf.W * Math.sin(u * 11 + v * 3) * v * v)
    }
    const hinge = S(0, 0, 1)
    const deco = (kind) => (w) => {
      const [u, v] = w.ab
      // Follow the taper at both ends of the leaf, where the veins converge.
      w.h *= clamp(shape(u) * 1.12, 0.35, 1)
      const tone = kind === 'rib' ? 0.98 : kind === 'edge' ? 0.76 : 0.35 + 0.32 * Math.abs(v)
      const c = lerpColor(PAL.leaf, tone + (rnd() - 0.5) * 0.1)
      if (kind === 'rib') c.multiplyScalar(1.1)
      Object.assign(w, {
        comp: COMP.LEAF, color: c, hinge, sway: sway(hinge),
        delay: clamp(li * 0.14 + u * 0.5 + Math.abs(v) * 0.16 + rnd() * 0.08, 0, 1), open: li * 0.2,
      })
    }
    layRibbon(ctx, { S, line: t => [t, 0], height: 0.065, decorate: deco('rib') })
    const veins = Math.round(19 * Math.sqrt(density))
    for (const side of [-1, 1]) {
      for (let j = 1; j <= veins; j++) {
        const v = side * j / veins
        layRibbon(ctx, {
          S, line: t => [0.02 + 0.97 * t, v], height: 1.64 * lf.W / veins,
          decorate: deco(j === veins ? 'edge' : 'vein'),
        })
      }
    }
  })

  // Five pointed sepals hold the base of the flower.
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5
    const S = (u, v, pose) => {
      const a = angle + 0.42 * Math.sin(u * Math.PI) * v
      const r = 0.08 + (pose ? 1.30 : 0.82) * u
      const h = pose ? 0.33 * u + 0.10 * Math.sin(5 * u) : 1.3 * u
      return toWorld(v3(r * Math.cos(a), h - 0.10, r * Math.sin(a)))
    }
    const hinge = S(0, 0, 1)
    for (let j = -6; j <= 6; j++) {
      const v = j / 6
      layRibbon(ctx, {
        S, line: t => [t, v], height: 0.056,
        decorate: w => Object.assign(w, {
          comp: COMP.SEPAL, hinge, color: lerpColor(PAL.sepal, w.tc * 0.8),
          delay: 0.14 + w.tc * 0.08, open: 0.04 * i, sway: 1,
        }),
      })
    }
  }

  // Each ring overlaps the gaps of the one inside it. The rim rolls outward
  // and down, while the two corners tuck back into the adjacent petals.
  //                 count, radius, crown height, rolled lip, phase
  const rings = [
    [3, 0.34, 2.32, 0.04, 0.00],
    [4, 0.62, 2.29, 0.06, 0.94],
    [5, 0.96, 2.24, 0.10, 0.31],
    [6, 1.37, 2.15, 0.13, 0.76],
    [7, 1.81, 2.02, 0.17, 0.13],
    [8, 2.29, 1.89, 0.22, 0.52],
    [9, 2.78, 1.69, 0.27, 0.05],
  ]
  rings.forEach(([count, radius, height, roll, phase], layer) => {
    const k = layer / (rings.length - 1)
    const rows = Math.round((height + radius * 0.75) * 18 * Math.sqrt(density))
    for (let i = 0; i < count; i++) {
      const angle = phase + i * 2 * Math.PI / count
      const tilt = 0.04 * Math.sin(3.7 * i + layer)
      const S = (u, v, pose) => {
        const side = v * v
        // Tangent samples can fall just beyond the rim.
        const t = clamp(u, 0, 1) * (1 - 0.12 * side - 0.14 * side ** 3)
        const curl = smooth(t, 0.63, 1.07)
        const a = angle + (1.16 - 0.90 * k) * u + (Math.PI * 1.34 / count) * v
        let r, y
        if (pose === 0) {
          r = 0.08 + (0.32 + 0.68 * k) * (Math.sin(Math.PI * 0.96 * u) + 0.16 * u)
          y = (2.52 - 0.10 * k) * u - 0.44 * side * u * u
        } else {
          const flare = 0.16 + 0.12 * k
          const profile = (1 - flare) * (1 - (1 - t) ** 2.35) + flare * curl
          const wrap = (0.33 - 0.25 * k) * v - 0.07 * side
          r = 0.08 + (radius - 0.08) * profile * (1 + wrap * u)
          const rise = Math.sin(Math.PI * t * 0.5) ** (1.05 + 0.45 * k)
          const corner = (0.18 + 0.07 * k) * side + 0.15 * side ** 3
          const ripple = 0.026 * Math.cos(6 * v + 2 * angle) + tilt * v
          y = height * rise - roll * curl ** 2 + (ripple - corner) * u * u
        }
        return toWorld(v3(r * Math.cos(a), y, r * Math.sin(a)))
      }
      const hinge = S(0, 0, 1)
      const delay = (1 - k) * 0.75 + (i / count) * 0.045
      const shade = 0.94 + 0.07 * Math.cos(2.7 * i + layer)
      for (let row = 1; row <= rows; row++) {
        const u = row / rows
        const step = S(u, 0, 1).distanceTo(S(u - 1 / rows, 0, 1))
        layRibbon(ctx, {
          S, line: t => [u, 1 - 2 * t],
          height: clamp(step * 1.72, 0.037, 0.106),
          decorate: w => {
            const v = w.ab[1]
            const c = lerpColor(PAL.petal, u)
            c.multiplyScalar(shade * (1 - 0.48 * v * v) * (0.91 + rnd() * 0.18))
            Object.assign(w, {
              comp: COMP.PETAL, color: c, hinge, sway: 1,
              delay: delay + u * 0.07 + rnd() * 0.025,
              open: (1 - k) * 0.68 + (i / count) * 0.05,
            })
          },
        })
      }
    }
  })

  // A tightly wound rosette fills the small opening at the top of the bud.
  for (let arm = 0; arm < 3; arm++) {
    const S = (t, v) => {
      const r = 0.012 + 0.29 * t
      const a = arm * 2 * Math.PI / 3 + 13 * t
      return toWorld(v3(r * Math.cos(a), 2.28 - 0.13 * t * t + v, r * Math.sin(a)))
    }
    const hinge = S(0, 0)
    layRibbon(ctx, {
      S, line: t => [t, 0], height: 0.047,
      decorate: w => Object.assign(w, {
        comp: COMP.CENTRE, hinge, color: lerpColor(PAL.centre, w.tc),
        delay: 0.91 - 0.075 * w.tc, sway: 1,
      }),
    })
  }

  // One of the earliest English sentences starts close to the lens and
  // settles into its own place on the rose, with no separate title layer.
  const first = ctx.out.reduce((earliest, word) => {
    if (word.comp !== COMP.PETAL || word.ph.lang !== 'English') return earliest
    return !earliest || word.delay < earliest.delay ? word : earliest
  }, null)
  if (first) {
    first.lead = true
    first.delay = 0
  }
  const attributes = pack(ctx.out, rnd)
  const langs = new Set(ctx.out.map((w) => w.ph.lang))
  return { attributes, count: ctx.out.length, languages: langs.size, headBase }
}
