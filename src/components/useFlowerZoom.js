import { useLayoutEffect } from 'react'
import { MathUtils } from 'three'

const MAX_ZOOM = 30
const TAP_ZOOM = 14

// Render a smaller part of the perspective frustum at full resolution.
// The point under the pointer stays put at any depth in the scene.
export function useFlowerZoom(controls, free) {
  useLayoutEffect(() => {
    if (!free) return
    const orbit = controls.current
    const camera = orbit.object
    const el = orbit.domElement
    const pointers = new Map()
    let zoom = 1, left = 0, top = 0
    let lastTap = null

    function moveView(scale, from, to = from) {
      const { x, y, width, height } = el.getBoundingClientRect()
      if (!width || !height) return
      const next = zoom * scale < 1.001 ? 1 : Math.min(zoom * scale, MAX_ZOOM)
      const ratio = next / zoom
      // Store offsets in viewport units so resizing doesn't invalidate them.
      left = MathUtils.clamp((left + (from.x - x) / width) * ratio - (to.x - x) / width, 0, next - 1)
      top = MathUtils.clamp((top + (from.y - y) / height) * ratio - (to.y - y) / height, 0, next - 1)
      zoom = next
      if (zoom === 1) camera.clearViewOffset()
      else camera.setViewOffset(width * zoom, height * zoom, left * width, top * height, width, height)
      el.style.cursor = zoom > 1 ? 'move' : 'grab'
    }

    function wheel(e) {
      e.preventDefault()
      lastTap = null
      orbit.autoRotate = false
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1
      const delta = e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0016)
      moveView(Math.exp(-delta), { x: e.clientX, y: e.clientY })
    }

    function down(e) {
      orbit.autoRotate = false
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: e.button !== 0 })
      if (pointers.size > 1) {
        lastTap = null
        for (const p of pointers.values()) p.moved = true
      }
      // Hand a single drag to OrbitControls at full view. Keep right-drag
      // available for turning the flower when inspecting it up close.
      orbit.enableRotate = pointers.size === 1 && (zoom === 1 || e.button === 2)
      el.setPointerCapture(e.pointerId)
    }

    function move(e) {
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      const next = { ...prev, x: e.clientX, y: e.clientY }
      if (Math.hypot(next.x - prev.startX, next.y - prev.startY) > 6) next.moved = true
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(p => p !== prev)
        const distance = p => Math.hypot(p.x - other.x, p.y - other.y)
        const middle = p => ({ x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 })
        moveView(distance(next) / Math.max(1, distance(prev)), middle(prev), middle(next))
      } else if (pointers.size === 1 && !orbit.enableRotate) {
        moveView(1, prev, next)
      }
      pointers.set(e.pointerId, next)
    }

    function up(e) {
      const p = pointers.get(e.pointerId)
      pointers.delete(e.pointerId)
      if (!p || p.moved || e.type !== 'pointerup') {
        lastTap = null
        return
      }
      if (lastTap && e.timeStamp - lastTap.time < 350 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 24) {
        const { x, y, width, height } = el.getBoundingClientRect()
        moveView(zoom > 1 ? 1 / zoom : TAP_ZOOM, p, { x: x + width / 2, y: y + height / 2 })
        lastTap = null
      } else {
        lastTap = { ...p, time: e.timeStamp }
      }
    }

    el.style.cursor = 'grab'
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down, true)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down, true)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.style.cursor = ''
      camera.clearViewOffset()
    }
  }, [controls, free])
}
