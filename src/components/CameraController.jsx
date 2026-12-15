import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

const DEG = Math.PI / 180

/**
 * Scripted cinematography while the flower grows (values tweened by the master timeline),
 * then hands over to mouse/touch orbit + zoom with a slow auto-orbit.
 */
export default function CameraController({ cam, uniforms, free }) {
  const { camera, size } = useThree()
  const controls = useRef()
  const target = useRef(new THREE.Vector3(0, 1, 0))
  const overview = useRef(25)
  const curve = useMemo(() => new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  const view = useMemo(() => new URLSearchParams(window.location.search).get('view')?.split(',').map(Number), [])

  useFrame(() => {
    if (free) {
      // Move the pivot up the stem as the viewer zooms in to read the petals.
      const orbit = controls.current
      const zoom = 1 - THREE.MathUtils.smoothstep(orbit.getDistance(), 6, overview.current)
      const y = THREE.MathUtils.lerp(target.current.y, STEM.P3.y + 0.5, zoom)
      camera.position.y += y - orbit.target.y
      orbit.target.y = y
      return
    }
    if (view) Object.assign(cam, { radius: view[0], az: view[1], el: view[2], ty: view[3], follow: 0 })
    // follow the bud as the stem lifts it; keep the whole sculpture in frame on any aspect
    curve.getPoint(uniforms.uGrow.value, tmp)
    tmp.y += 0.3 + 0.5 * uniforms.uBudScale.value
    target.current.set(0, cam.ty, 0).lerp(tmp, cam.follow)
    const aspect = size.width / size.height
    // Portrait needs room for the petals, but the final pullback is already wide.
    const widthFit = Math.min(0.94 * cam.radius, 9 + 0.1 * cam.radius)
    const r = Math.max(cam.radius, widthFit / aspect)
    overview.current = r
    const az = cam.az * DEG, el = cam.el * DEG
    camera.position.set(
      target.current.x + r * Math.cos(el) * Math.sin(az),
      Math.max(0.25, target.current.y + r * Math.sin(el)),
      target.current.z + r * Math.cos(el) * Math.cos(az)
    )
    camera.lookAt(target.current)
  })

  useLayoutEffect(() => {
    if (free && controls.current) {
      controls.current.target.copy(target.current)
      controls.current.update()
    }
  }, [free])

  return (
    <OrbitControls
      ref={controls}
      enabled={free}
      enableDamping
      dampingFactor={0.06}
      autoRotate={free}
      autoRotateSpeed={0.35}
      minDistance={2.5}
      maxDistance={Math.max(32, 13 * size.height / size.width)}
      maxPolarAngle={Math.PI / 2 - 0.04}
      enablePan={false}
    />
  )
}
