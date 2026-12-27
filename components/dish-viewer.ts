import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export function enableCameraKeys(container: HTMLElement, controls: OrbitControls) {
  function rotate(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const step = Math.PI / 12
    switch (event.key) {
      case 'ArrowLeft': controls.rotateLeft(step); break
      case 'ArrowRight': controls.rotateLeft(-step); break
      case 'ArrowUp': controls.rotateUp(step); break
      case 'ArrowDown': controls.rotateUp(-step); break
      default: return
    }
    event.preventDefault()
    controls.update()
  }
  container.addEventListener('keydown', rotate)
  return () => container.removeEventListener('keydown', rotate)
}
