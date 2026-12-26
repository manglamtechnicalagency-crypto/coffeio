import { WebGLRenderer } from 'three'

// Use the actual rendering canvas, not a spare probe context. A browser with
// WebGL disabled should get the dish photograph, not a renderer exception.
export function createDishRenderer() {
  const canvas = document.createElement('canvas')
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance' } as const
  const context = canvas.getContext('webgl2', options)
  if (typeof WebGL2RenderingContext === 'undefined' || !(context instanceof WebGL2RenderingContext)) return null
  return new WebGLRenderer({ ...options, canvas, context })
}
