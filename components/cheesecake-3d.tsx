'use client'

import { enableCameraKeys } from './dish-viewer'
import Image from 'next/image'
import { createDishRenderer } from '@/lib/dish-renderer'
import { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

function createRng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash3(ix, iy, iz)
  const b = hash3(ix + 1, iy, iz)
  const c = hash3(ix, iy + 1, iz)
  const d = hash3(ix + 1, iy + 1, iz)
  const e = hash3(ix, iy, iz + 1)
  const f = hash3(ix + 1, iy, iz + 1)
  const g = hash3(ix, iy + 1, iz + 1)
  const h = hash3(ix + 1, iy + 1, iz + 1)
  const x00 = a + (b - a) * ux
  const x10 = c + (d - c) * ux
  const x01 = e + (f - e) * ux
  const x11 = g + (h - g) * ux
  const y0 = x00 + (x10 - x00) * uy
  const y1 = x01 + (x11 - x01) * uy
  return y0 + (y1 - y0) * uz
}

function heightToNormal(heightCanvas: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data
  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const outCtx = outCanvas.getContext('2d')!
  const out = outCtx.createImageData(w, h)
  const dst = out.data
  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * strength
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * w + x) * 4
      dst[i] = Math.round(((dx / len) * 0.5 + 0.5) * 255)
      dst[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255)
      dst[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255)
      dst[i + 3] = 255
    }
  }
  outCtx.putImageData(out, 0, 0)
  const tex = new THREE.CanvasTexture(outCanvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

// Tiny, seeded pastry surfaces; colour maps are sRGB and bump/roughness maps stay linear.
function makeCrustPBR(size: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = hc.height = size
  const hctx = hc.getContext('2d')!
  const rc = document.createElement('canvas')
  rc.width = rc.height = size
  const rctx = rc.getContext('2d')!
  const rng = createRng(501)
  ctx.fillStyle = '#8f552e'; ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#606060'; hctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#e0e0e0'; rctx.fillRect(0, 0, size, size)
  const tones = ['#7b451e', '#a45d2f', '#c18a48', '#d3a261', '#69391e', '#96592b']
  const unit = size / 256
  // Brittle angular flakes embedded in a compact sandy base, not uniformly round dots.
  for (let i = 0; i < 4100; i++) {
    const x = rng() * size, y = rng() * size
    const r = (0.85 + Math.pow(rng(), 2.5) * 5.2) * unit
    const angle = rng() * Math.PI
    const aspect = 0.48 + rng() * 0.55
    const shade = Math.round(55 + rng() * 160)
    const gloss = Math.round(176 + rng() * 64)
    const path = new Path2D()
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4, rr = r * (0.72 + rng() * 0.35)
      const dx = rr * Math.cos(a), dy = rr * aspect * Math.sin(a)
      const px = x + dx * Math.cos(angle) - dy * Math.sin(angle)
      const py = y + dx * Math.sin(angle) + dy * Math.cos(angle)
      if (j === 0) path.moveTo(px, py)
      else path.lineTo(px, py)
    }
    path.closePath()
    ctx.fillStyle = tones[Math.floor(rng() * tones.length)]; ctx.fill(path)
    hctx.fillStyle = `rgb(${shade},${shade},${shade})`; hctx.fill(path)
    rctx.fillStyle = `rgb(${gloss},${gloss},${gloss})`; rctx.fill(path)
  }
  const map = new THREE.CanvasTexture(c), roughnessMap = new THREE.CanvasTexture(rc)
  map.colorSpace = THREE.SRGBColorSpace
  const normalMap = heightToNormal(hc, 2.3)
  for (const tex of [map, normalMap, roughnessMap]) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return { map, roughnessMap, normalMap }
}

function makeCreamPBR(size: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = hc.height = size
  const hctx = hc.getContext('2d')!
  // Fine curd and infrequent tear-shaped pockets on an ivory cut surface.
  ctx.fillStyle = '#edd9ab'; ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#b0b0b0'; hctx.fillRect(0, 0, size, size)
  const rng = createRng(602), unit = size / 256
  for (let i = 0; i < 2200; i++) {
    const x = rng() * size, y = rng() * size
    const r = (0.3 + Math.pow(rng(), 5) * 4) * unit
    const aspect = 0.28 + rng() * 0.73, tilt = (rng() - 0.5) * 1.8
    const height = r * aspect
    // The pale lower edge and darker pocket read as a concavity, not a vanilla dot.
    ctx.fillStyle = 'rgba(255,248,216,0.62)'
    ctx.beginPath(); ctx.ellipse(x, y + height * 0.43, r * 1.06, height, tilt, 0, 2 * Math.PI); ctx.fill()
    const cavity = rng() < 0.13 ? 'rgba(154,113,65,0.53)' : 'rgba(184,146,92,0.29)'
    ctx.fillStyle = cavity
    ctx.beginPath(); ctx.ellipse(x, y, r, height, tilt, 0, 2 * Math.PI); ctx.fill()
    hctx.fillStyle = 'rgba(36,36,36,0.62)'
    hctx.beginPath(); hctx.ellipse(x, y, r, height, tilt, 0, 2 * Math.PI); hctx.fill()
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return { map, normalMap: heightToNormal(hc, 2.0) }
}

function makeCaramelPBR(size: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = hc.height = size
  const hctx = hc.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, size, size)
  g.addColorStop(0, '#91501d'); g.addColorStop(0.48, '#ad6327'); g.addColorStop(1, '#834419')
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#929292'; hctx.fillRect(0, 0, size, size)
  // Broad overlapping spatula swipes. Curves break up rather than striping the whole cut.
  const rng = createRng(412)
  for (let i = 0; i < 12; i++) {
    const y = (i + rng()) * size / 12, x = rng() * size * 0.55 - size * 0.20
    const w = size * (0.21 + rng() * 0.58), lift = (rng() - 0.23) * size * 0.16
    const path = new Path2D()
    path.moveTo(x, y); path.bezierCurveTo(x + w * 0.22, y - lift, x + w * 0.61, y - lift, x + w, y + 0.018 * size)
    ctx.lineCap = hctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(229,150,77,0.15)'; ctx.lineWidth = size * 0.014; ctx.stroke(path)
    hctx.strokeStyle = 'rgba(208,208,208,0.47)'; hctx.lineWidth = size * 0.012; hctx.stroke(path)
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return { map, normalMap: heightToNormal(hc, 1.9) }
}

function makeBiscuitFacePBR(w = 512) {
  const h = Math.round(w / 2)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = w
  hc.height = h
  const hctx = hc.getContext('2d')!

  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0.0, '#c97828')
  g.addColorStop(0.5, '#b25e18')
  g.addColorStop(1.0, '#8f440e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, w, h)

  // Baked biscuit speckles
  const rng = createRng(777)
  for (let i = 0; i < 1600; i++) {
    const x = rng() * w
    const y = rng() * h
    const r = 0.7 + rng() * 2.1
    ctx.fillStyle = rng() > 0.45 ? 'rgba(92,38,8,0.18)' : 'rgba(248,194,120,0.18)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    const shade = Math.floor(100 + rng() * 90)
    hctx.fillStyle = `rgb(${shade},${shade},${shade})`
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()
  }

  // Iconic fluted border ridges around the outer rim (matches reference biscuit)
  const pad = 26
  for (let x = pad; x <= w - pad; x += 18) {
    hctx.strokeStyle = '#ececec'
    hctx.lineWidth = 7
    hctx.beginPath()
    hctx.moveTo(x, 6)
    hctx.lineTo(x + 4, 34)
    hctx.moveTo(x, h - 6)
    hctx.lineTo(x - 4, h - 34)
    hctx.stroke()

    ctx.strokeStyle = 'rgba(255,204,132,0.34)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(x, 6)
    ctx.lineTo(x + 4, 34)
    ctx.moveTo(x, h - 6)
    ctx.lineTo(x - 4, h - 34)
    ctx.stroke()
  }
  for (let y = pad; y <= h - pad; y += 18) {
    hctx.strokeStyle = '#ececec'
    hctx.lineWidth = 7
    hctx.beginPath()
    hctx.moveTo(6, y)
    hctx.lineTo(36, y + 3)
    hctx.moveTo(w - 6, y)
    hctx.lineTo(w - 36, y - 3)
    hctx.stroke()

    ctx.strokeStyle = 'rgba(255,204,132,0.34)'
    ctx.lineWidth = 5
    hctx.beginPath()
    ctx.moveTo(6, y)
    ctx.lineTo(36, y + 3)
    hctx.moveTo(w - 6, y)
    ctx.lineTo(w - 36, y - 3)
    hctx.stroke()
  }

  // Pressed, rounded inset follows the biscuit shoulders (no synthetic lettering).
  for (const [surface, dark, light] of [
    [ctx, '#914d24', '#e19b50'], [hctx, '#555555', '#afafaf'],
  ] as const) {
    surface.lineWidth = 7; surface.strokeStyle = dark
    surface.beginPath(); surface.roundRect(50, 39, w - 100, h - 78, 28); surface.stroke()
    surface.lineWidth = 3; surface.strokeStyle = light
    surface.beginPath(); surface.roundRect(54, 43, w - 108, h - 86, 23); surface.stroke()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const normalMap = heightToNormal(hc, 4.2)
  return { map, normalMap }
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const rg = ctx.createRadialGradient(128, 128, 12, 128, 128, 124)
  rg.addColorStop(0.0, 'rgba(64,22,6,0.44)')
  rg.addColorStop(0.55, 'rgba(64,22,6,0.18)')
  rg.addColorStop(1.0, 'rgba(64,22,6,0)')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

type PastryLayer = 'crust' | 'cream' | 'glaze'

// A cut sector of a round cake. Independent cap/side UVs keep crumb size consistent
// and give a sharp change of normal at each knife-cut edge without extra meshes.
function buildWedgeGeometry(radius: number, angle: number, height: number, kind: PastryLayer) {
  const geo = new THREE.BufferGeometry()
  const xyz: number[] = [], uv: number[] = [], indices: number[] = []
  const n = 24, m = 12, half = angle * 0.5
  const point = (t: number, a: number) => {
    const r = radius * (0.018 + 0.982 * t)
    const x = r * Math.cos(a) - radius * 0.45, z = r * Math.sin(a)
    const edge = Math.pow(t, 4)
    const wobble = (noise3(x * 6.8, 3.1, z * 6.4) - 0.5) * (kind === 'crust' ? 0.030 : 0.011)
    return { x: x + edge * wobble, z: z + wobble * Math.sin(a) }
  }
  const surfaceY = (x: number, z: number, t: number, isTop: boolean) => {
    const noise = noise3(x * 4.3 + 7, 1.1, z * 6.1) - 0.5
    if (kind === 'glaze') {
      // A stretched knife ridge in the spread and small sags at the uncut outer rim.
      if (!isTop) return -0.008 - Math.pow(t, 11) * (0.025 + Math.pow(0.5 + 0.5 * Math.sin(z * 12.5 + x * 4.1), 5) * 0.094)
      return height + noise * 0.021 + 0.013 * Math.sin(z * 7.6 - x * 3.1 + 0.8 * Math.sin(x * 2.3))
    }
    return (isTop ? height : 0) + noise * (kind === 'crust' ? 0.037 : 0.014)
  }
  const add = (x: number, y: number, z: number, u: number, v: number) => {
    const idx = xyz.length / 3; xyz.push(x, y, z); uv.push(u,v); return idx
  }
  const tri = (a: number, b: number, c: number, d: number, flip = false) => {
    if (flip) indices.push(a,c,b, b,c,d)
    else indices.push(a,b,c, b,d,c)
  }
  // Two smoothly tessellated surfaces. Unlike a triangulated flat ngon, the glaze
  // catches an uninterrupted ribbon of changing light as the user rotates the model.
  for (const top of [false, true]) {
    const offset = xyz.length / 3
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, p = point(t, angle * (j / m - 0.5))
      add(p.x, surfaceY(p.x, p.z, t, top), p.z, p.x / radius + 0.45, 0.5 + p.z / (2 * radius * Math.sin(half)))
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const k = offset + i * (m + 1) + j
      tri(k, k + m + 1, k + 1, k + m + 2, top)
    }
  }
  const bevel = kind === 'glaze' ? 0.018 : kind === 'crust' ? 0.012 : 0.009
  // Slightly fuller midsection for the baked filling, and a rolled lip on the spread.
  const rings = [0, 0.075, 0.22, 0.52, 0.84, 0.95, 1]
  const sides: [number, (k: number) => [number,number]][] = [
    [n, k => [k / n, -half]], [m, k => [1, -half + angle * k / m]],
    [n, k => [1 - k / n, half]], [m, k => [0, half - angle * k / m]],
  ]
  for (const [steps, sample] of sides) {
    const off = xyz.length / 3
    let distance = 0, last: { x: number; z: number } | undefined
    for (let i = 0; i <= steps; i++) {
      const [t, a] = sample(i), p = point(t, a)
      if (last) distance += Math.hypot(p.x - last.x, p.z - last.z)
      last = p
      const lo = surfaceY(p.x,p.z,t,false), hi = surfaceY(p.x,p.z,t,true)
      for (const f of rings) {
        const belly = Math.min(1, 4.4 * Math.min(f,1-f))
        const bump = (bevel + (kind === 'crust' ? 0.016 : 0.008) * (noise3(p.x*8, f*9, p.z*6)-0.5)) * belly
        const x = p.x + (p.x - 0.23) * bump, z = p.z * (1 + bump)
        const y = lo + f * (hi-lo)
        const freq = kind === 'crust' ? 1.03 : 0.92
        add(x,y,z,distance * freq, y * freq)
      }
    }
    for (let i=0;i<steps;i++) for (let j=0;j<rings.length-1;j++) {
      const k=off+i*rings.length+j
      tri(k,k+rings.length,k+1,k+rings.length+1,true)
    }
  }
  geo.setIndex(indices)
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  return geo
}

function buildBiscuitGeometry() {
  const w = 1.30, h = 0.72, thickness = 0.136
  const shape = new THREE.Shape()
  // Sample a rounded rectangle by arc length so the baked scallops never bunch
  // up at corners. Z both sides of the centreline makes the garnish double-sided.
  const rim = new THREE.Shape(), corner = 0.13, a = w / 2, b = h / 2
  rim.moveTo(-a + corner, -b); rim.lineTo(a-corner,-b); rim.absarc(a-corner,-b+corner,corner,-Math.PI/2,0,false)
  rim.lineTo(a,b-corner); rim.absarc(a-corner,b-corner,corner,0,Math.PI/2,false)
  rim.lineTo(-a+corner,b); rim.absarc(-a+corner,b-corner,corner,Math.PI/2,Math.PI,false)
  rim.lineTo(-a,-b+corner); rim.absarc(-a+corner,-b+corner,corner,Math.PI,1.5*Math.PI,false)
  const count = 160
  for (let i=0;i<count;i++) {
    const t=i/count, p=rim.getPointAt(t), tangent=rim.getTangentAt(t)
    const flute = 0.010*Math.cos(t*Math.PI*2*35) + 0.002*Math.sin(t*Math.PI*2*11)
    const x=p.x+tangent.y*flute, y=p.y-tangent.x*flute
    if (!i) shape.moveTo(x,y); else shape.lineTo(x,y)
  }
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape,{ depth:thickness, bevelEnabled:true, bevelThickness:0.018, bevelSize:0.014, bevelSegments:2, curveSegments:1 })
  geo.translate(0,0,-thickness/2)
  const pos=geo.attributes.position, uv=geo.attributes.uv
  for(let i=0;i<pos.count;i++) uv.setXY(i,0.5+pos.getX(i)/(w+0.036),0.5+pos.getY(i)/(h+0.036))
  return geo
}

export function Cheesecake3D() {
  const mountRef = useRef<HTMLDivElement>(null)
  const [exploded, setExploded] = useState(false)
  const [failed, setFailed] = useState(false)
  const explodedRef = useRef(false)
  const requestFrameRef = useRef<(() => void) | null>(null)
  const resetViewRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    explodedRef.current = exploded
    requestFrameRef.current?.()
  }, [exploded])

  useEffect(() => {
    const container = mountRef.current
    if (!container || failed) return

    let renderer: THREE.WebGLRenderer | null
    try {
      renderer = createDishRenderer()
    } catch {
      renderer = null
    }
    if (!renderer) {
      queueMicrotask(() => setFailed(true))
      return
    }

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = reducedQuery.matches
    const isCoarse = window.matchMedia('(pointer: coarse)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 2))
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 360, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.98
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    container.appendChild(renderer.domElement)

    let contextLost = false
    const onContextLost = () => {
      contextLost = true
      setFailed(true)
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)

    const scene = new THREE.Scene()

    // Studio HDR reflections (zero external download)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envRT = pmrem.fromScene(roomEnv, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.57
    roomEnv.dispose()

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 360) / (container.clientHeight || 360),
      0.1,
      50
    )
    const defaultCam = new THREE.Vector3(0.26, 3.12, 5.72)
    camera.position.copy(defaultCam)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.enableZoom = false
    const removeCameraKeys = enableCameraKeys(container, controls)
    controls.minPolarAngle = Math.PI * 0.16
    controls.maxPolarAngle = Math.PI * 0.76
    controls.target.set(0.18, 0.20, 0)
    controls.update()
    controls.saveState()
    // Override OrbitControls inline touchAction so mobile vertical scroll passes through
    renderer.domElement.style.touchAction = 'pan-y'
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches
      controls.enableDamping = !reducedMotion
      requestFrameRef.current?.()
    }
    reducedQuery.addEventListener('change', onMotionChange)

    resetViewRef.current = () => {
      controls.reset()
      renderer.render(scene, camera)
    }

    // Studio 3-point lighting with soft directional shadows
    const hemi = new THREE.HemisphereLight('#fff8eb', '#8a694e', 0.38)
    scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff4e4', 2.16)
    key.position.set(-3.0, 5.8, 1.3)
    key.castShadow = true
    const shadowRes = isCoarse ? 512 : 1024
    key.shadow.mapSize.set(shadowRes, shadowRes)
    key.shadow.camera.near = 2
    key.shadow.camera.far = 18
    key.shadow.camera.left = -3
    key.shadow.camera.right = 3
    key.shadow.camera.top = 3.2
    key.shadow.camera.bottom = -2.6
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.025
    key.shadow.radius = 4
    scene.add(key)

    const rim = new THREE.DirectionalLight('#ffe8c9', 1.42)
    rim.position.set(3.0, 3.4, -4.0)
    scene.add(rim)

    const fill = new THREE.DirectionalLight('#edf1ff', 0.49)
    fill.position.set(3.2, 1.3, 3.3)
    scene.add(fill)

    const textures: THREE.Texture[] = []
    const disposables: { dispose: () => void }[] = []

    const texSize = isCoarse ? 256 : 512
    const crustPBR = makeCrustPBR(texSize)
    const creamPBR = makeCreamPBR(texSize)
    const caramelPBR = makeCaramelPBR(texSize)
    const biscuitPBR = makeBiscuitFacePBR(isCoarse ? 256 : 512)
    const shadowTex = makeShadowTexture()

    textures.push(
      crustPBR.map,
      crustPBR.roughnessMap,
      crustPBR.normalMap,
      creamPBR.map,
      creamPBR.normalMap,
      caramelPBR.map,
      caramelPBR.normalMap,
      biscuitPBR.map,
      biscuitPBR.normalMap,
      shadowTex
    )

    const root = new THREE.Group()
    // Match appetizing front-three-quarter angle of the reference photo
    root.rotation.y = 0.96
    scene.add(root)

    // Soft contact shadow
    const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2)
    shadowGeo.rotateX(-Math.PI / 2)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.position.y = -0.67
    scene.add(shadowMesh)
    disposables.push(shadowGeo, shadowMat)

    type LayerItem = { group: THREE.Group; baseY: number; explodeOffset: number }
    const layers: LayerItem[] = []
    const addLayer = (baseY: number, explodeOffset: number) => {
      const g = new THREE.Group()
      g.position.y = baseY
      root.add(g)
      layers.push({ group: g, baseY, explodeOffset })
      return g
    }

    const WEDGE_R = 2.75
    const WEDGE_ANGLE = Math.PI * 0.285 // A tapered, hand-cut slice from a round cheesecake.

    // 1. Spiced Biscuit Crumb Base
    const crustLayer = addLayer(-0.62, -0.38)
    const crustGeo = buildWedgeGeometry(WEDGE_R, WEDGE_ANGLE, 0.276, 'crust')
    const crustMat = new THREE.MeshStandardMaterial({
      map: crustPBR.map,
      roughnessMap: crustPBR.roughnessMap,
      normalMap: crustPBR.normalMap,
      normalScale: new THREE.Vector2(0.94, 0.94),
      roughness: 0.96,
      metalness: 0.0,
    })
    const crustMesh = new THREE.Mesh(crustGeo, crustMat)
    crustMesh.castShadow = true
    crustMesh.receiveShadow = true
    crustLayer.add(crustMesh)

    // 140 instanced rough crumbs along the base edges
    const crumbGeo = new THREE.DodecahedronGeometry(0.04, 0)
    const crumbMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.9,
      metalness: 0.0,
    })
    const baseCrumbs = new THREE.InstancedMesh(crumbGeo, crumbMat, 140)
    baseCrumbs.castShadow = false
    baseCrumbs.receiveShadow = true
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const rng = createRng(808)
    const crumbPalette = ['#975729', '#b8753c', '#cb904b', '#854b23', '#d9a563']
    for (let i = 0; i < 140; i++) {
      const side = rng()
      let x = 0
      let z = 0
      if (side < 0.45) {
        const a = (rng() - 0.5) * WEDGE_ANGLE
        const r = WEDGE_R + (rng() - 0.4) * 0.08
        x = Math.cos(a) * r - WEDGE_R * 0.45
        z = Math.sin(a) * r
      } else {
        const r = rng() * WEDGE_R
        const a = (side < 0.725 ? -0.5 : 0.5) * WEDGE_ANGLE
        x = Math.cos(a) * r - WEDGE_R * 0.45 + (rng() - 0.5) * 0.06
        z = Math.sin(a) * r + (rng() - 0.5) * 0.06
      }
      dummy.position.set(x, rng() * 0.268, z)
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
      const s = 0.55 + rng() * 0.95
      dummy.scale.set(s * (0.8 + rng() * 0.5), s * 0.8, s * (0.8 + rng() * 0.5))
      dummy.updateMatrix()
      baseCrumbs.setMatrixAt(i, dummy.matrix)
      col.set(crumbPalette[Math.floor(rng() * crumbPalette.length)])
      baseCrumbs.setColorAt(i, col)
    }
    baseCrumbs.instanceMatrix.needsUpdate = true
    if (baseCrumbs.instanceColor) baseCrumbs.instanceColor.needsUpdate = true
    crustLayer.add(baseCrumbs)
    disposables.push(crustGeo, crustMat, crumbGeo, crumbMat, baseCrumbs)

    // 2. Creamy Vanilla Cheesecake Filling
    const creamLayer = addLayer(-0.347, -0.05)
    const creamGeo = buildWedgeGeometry(WEDGE_R - 0.012, WEDGE_ANGLE, 0.795, 'cream')
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: '#fff7e4',
      map: creamPBR.map,
      normalMap: creamPBR.normalMap,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: 0.42,
      sheen: 0.14,
      sheenColor: new THREE.Color('#fff1ce'),
      sheenRoughness: 0.72,
    })
    const creamMesh = new THREE.Mesh(creamGeo, creamMat)
    creamMesh.castShadow = true
    creamMesh.receiveShadow = true
    creamLayer.add(creamMesh)
    disposables.push(creamGeo, creamMat)

    // 3. Glossy Swirled Biscoff Caramel Glaze Top
    const caramelLayer = addLayer(0.444, 0.25)
    const caramelGeo = buildWedgeGeometry(WEDGE_R + 0.008, WEDGE_ANGLE + 0.004, 0.082, 'glaze')
    const caramelMat = new THREE.MeshPhysicalMaterial({
      color: '#dcb78e',
      map: caramelPBR.map,
      normalMap: caramelPBR.normalMap,
      normalScale: new THREE.Vector2(0.40, 0.40),
      roughness: 0.32,
      metalness: 0.0,
      envMapIntensity: 0.32,
      clearcoat: 0.30,
      clearcoatRoughness: 0.28,
    })
    const caramelMesh = new THREE.Mesh(caramelGeo, caramelMat)
    caramelMesh.castShadow = true
    caramelMesh.receiveShadow = true
    caramelLayer.add(caramelMesh)
    disposables.push(caramelGeo, caramelMat)

    // 4. Crushed Biscoff Crumble Mound (concentrated along back crust edge)
    const crumbleLayer = addLayer(0.526, 0.5)
    const topCrumbMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.0,
    })
    // A compact bank of crushed biscuit sits under the loose flakes; it also
    // keeps the garnish grounded at low densities on phones.
    const bankHeight = (r: number, a: number) => {
      const ridge = Math.max(0, 1 - ((r - 0.85 - 0.024*Math.sin(a*10)) / 0.118) ** 2)
      const shoulder = Math.max(0, 1 - (a / (WEDGE_ANGLE*0.48)) ** 2)
      return ridge * shoulder * (0.09 + 0.072*noise3(r*35,a*9,8))
    }
    const bed = new THREE.BufferGeometry(), bp: number[]=[], buv: number[]=[], bi: number[]=[]
    for(let i=0;i<=10;i++) for(let j=0;j<=20;j++) {
      const a=(j/20-0.5)*WEDGE_ANGLE*0.96
      const r=0.85 + 0.024*Math.sin(a*10) + (i/10-0.5)*0.236
      const x=WEDGE_R*Math.cos(a)*r-WEDGE_R*0.45, z=WEDGE_R*Math.sin(a)*r
      const edge=bankHeight(r,a)
      bp.push(x,edge-0.012+0.013*Math.sin(z*7.6-x*3.1+0.8*Math.sin(x*2.3)),z)
      buv.push(x*1.02,z*1.02)
      if(i<10 && j<20) { const k=i*21+j; bi.push(k,k+1,k+21,k+1,k+22,k+21) }
    }
    bed.setIndex(bi); bed.setAttribute('position',new THREE.Float32BufferAttribute(bp,3))
    bed.setAttribute('uv',new THREE.Float32BufferAttribute(buv,2)); bed.computeVertexNormals()
    const bedMesh=new THREE.Mesh(bed,crustMat)
    bedMesh.castShadow=bedMesh.receiveShadow=true; crumbleLayer.add(bedMesh); disposables.push(bed)
    const count = isCoarse ? 150 : 200
    const topCrumbs = new THREE.InstancedMesh(crumbGeo, topCrumbMat, count)
    topCrumbs.castShadow = false
    topCrumbs.receiveShadow = true
    const rng2 = createRng(909)
    for (let i = 0; i < count; i++) {
      // Cluster heavily along the back arc where the biscuit stands
      const rFrac = i % 10 ? 0.72 + rng2() * 0.255 : 0.37 + rng2() * 0.48
      const r = WEDGE_R * rFrac
      const a = (rng2() - 0.5) * WEDGE_ANGLE * 0.96
      const x = Math.cos(a) * r - WEDGE_R * 0.45
      const z = Math.sin(a) * r
      // Arrange flakes on the glaze rather than suspending particles above it.
      const s = 0.48 + Math.pow(rng2(), 1.75) * 1.23
      const pileHeight = bankHeight(rFrac, a)
      const swipe = 0.013 * Math.sin(z * 7.6 - x * 3.1 + 0.8 * Math.sin(x * 2.3))
      dummy.position.set(x, swipe + s * 0.017 + pileHeight, z)
      dummy.rotation.set(rng2() * Math.PI, rng2() * Math.PI, rng2() * Math.PI)
      dummy.scale.set(s * (1.05 + rng2() * 0.7), s * (0.48 + rng2() * 0.5), s * (0.60 + rng2() * 0.65))
      dummy.updateMatrix()
      topCrumbs.setMatrixAt(i, dummy.matrix)
      col.set(crumbPalette[Math.floor(rng2() * crumbPalette.length)])
      topCrumbs.setColorAt(i, col)
    }
    topCrumbs.instanceMatrix.needsUpdate = true
    if (topCrumbs.instanceColor) topCrumbs.instanceColor.needsUpdate = true
    crumbleLayer.add(topCrumbs)
    disposables.push(topCrumbMat, topCrumbs)

    // 5. Standing Embossed Caramelised Biscuit
    const biscuitLayer = addLayer(0.83, 0.72)
    const biscuitGeo = buildBiscuitGeometry()
    const biscuitSideMat = new THREE.MeshStandardMaterial({
      color: '#9e4c14',
      roughness: 0.9,
      metalness: 0.0,
    })
    const biscuitFaceMat = new THREE.MeshStandardMaterial({
      map: biscuitPBR.map,
      normalMap: biscuitPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.84,
      metalness: 0.0,
    })
    const biscuitMesh = new THREE.Mesh(biscuitGeo, [biscuitFaceMat, biscuitSideMat])
    biscuitMesh.position.set(WEDGE_R * 0.35, 0.017, -0.12)
    biscuitMesh.rotation.set(-0.20, -0.59, 0.32)
    biscuitMesh.castShadow = true
    biscuitMesh.receiveShadow = true
    biscuitLayer.add(biscuitMesh)
    disposables.push(biscuitGeo, biscuitSideMat, biscuitFaceMat)

    // Sync resize render prevents blank frame during viewport transitions (skip when offscreen)
    let visible = false
    let docVisible = !document.hidden
    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let disposed = false
    let inTick = false
    let prevExpFactor = -1
    let shadowDirty = true

    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = Math.max(1, Math.round(container.clientWidth))
      const h = Math.max(1, Math.round(container.clientHeight))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      if (visible && docVisible) renderer.render(scene, camera)
    })
    ro.observe(container)

    const tick = (now: number) => {
      if (disposed || !visible || !docVisible) {
        rafId = 0
        return
      }
      inTick = true
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      elapsed += dt
      const expFactor = explodedRef.current ? 1 : 0
      const lerpT = reducedMotion ? 1 : 1 - Math.exp(-8 * dt)
      let layersMoving = false
      layers.forEach((layer) => {
        const targetY = layer.baseY + layer.explodeOffset * expFactor
        const delta = targetY - layer.group.position.y
        if (Math.abs(delta) > 0.001) layersMoving = true
        layer.group.position.y += delta * lerpT
      })

      const targetScale = expFactor ? 0.62 : 1
      const scaleT = reducedMotion ? 1 : 1 - Math.exp(-7 * dt)
      const nextScale = root.scale.x + (targetScale - root.scale.x) * scaleT
      root.scale.setScalar(nextScale)
      const targetRootY = expFactor ? -0.22 : Math.sin(elapsed * 1.3 + 1.2) * 0.045

      const rotating = !reducedMotion && !dragging
      if (rotating) {
        root.rotation.y += dt * 0.24
        root.position.y += (targetRootY - root.position.y) * scaleT
      } else {
        root.position.y += ((expFactor ? -0.22 : 0) - root.position.y) * scaleT
      }

      const shadowScale = reducedMotion
        ? expFactor ? 0.84 : 1
        : expFactor ? 0.84 : 1 - Math.sin(elapsed * 1.3 + 1.2) * 0.03
      shadowMesh.scale.set(shadowScale, shadowScale, shadowScale)

      if (shadowDirty || layersMoving || rotating || expFactor !== prevExpFactor) {
        renderer.shadowMap.needsUpdate = true
        shadowDirty = false
        prevExpFactor = expFactor
      }

      controls.update()
      renderer.render(scene, camera)
      inTick = false
      // Static dishes only need another frame after an interaction or resize.
      rafId = reducedMotion ? 0 : requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (inTick || rafId || disposed || !visible || !docVisible) return
      lastTime = performance.now()
      rafId = requestAnimationFrame(tick)
    }

    const onVisibility = () => {
      docVisible = !document.hidden
      if (docVisible && visible) startLoop()
      else if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    requestFrameRef.current = startLoop
    controls.addEventListener('change', startLoop)
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
        if (visible && docVisible) startLoop()
        else if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      },
      { threshold: 0.05 }
    )
    io.observe(container)

    let dragging = false
    const onDragStart = () => { dragging = true }
    const onDragEnd = () => { dragging = false }
    controls.addEventListener('start', onDragStart)
    controls.addEventListener('end', onDragEnd)

    return () => {
      disposed = true
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reducedQuery.removeEventListener('change', onMotionChange)
      controls.removeEventListener('change', startLoop)
      controls.removeEventListener('start', onDragStart)
      controls.removeEventListener('end', onDragEnd)
      requestFrameRef.current = null
      resetViewRef.current = null
      removeCameraKeys()
      controls.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      key.shadow.dispose()
      key.dispose()
      disposables.forEach((d) => d.dispose())
      textures.forEach((t) => t.dispose())
      scene.environment = null
      envRT.dispose()
      pmrem.dispose()
      if (!contextLost) renderer.forceContextLoss()
      renderer.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [failed])

  if (failed) {
    return (
      <div className="dish-image">
        <Image
          src="/images/cake.webp"
          width={800}
          height={800}
          alt="A slice of cheesecake with a caramelised biscuit"
        />
      </div>
    )
  }

  return (
    <div className="burger-3d-wrap">
      <div
        ref={mountRef}
        className="burger-3d-canvas"
        role="img"
        tabIndex={0}
        aria-label="Interactive 3D Biscoff Cheesecake slice. Drag or use the arrow keys to rotate."
      />
      <div className="burger-3d-controls">
        <span className="burger-3d-hint">Drag to spin 3D</span>
        <button
          type="button"
          className="burger-3d-btn"
          aria-pressed={exploded}
          onClick={() => setExploded((v) => !v)}
        >
          <Layers size={14} aria-hidden />
          {exploded ? 'Stack slice' : 'Explode layers'}
        </button>
        <button
          type="button"
          className="burger-3d-btn"
          aria-label="Reset 3D camera view"
          onClick={() => resetViewRef.current?.()}
        >
          <RotateCcw size={14} aria-hidden />
        </button>
      </div>
    </div>
  )
}
