'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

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

// Fast deterministic value noise for organic patty displacement & baking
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

function fbm3(x: number, y: number, z: number): number {
  return (
    noise3(x, y, z) * 0.55 +
    noise3(x * 2.13, y * 2.13, z * 2.13) * 0.3 +
    noise3(x * 4.41, y * 4.41, z * 4.41) * 0.15
  )
}

// Convert grayscale height canvas to tangent-space normal map
function heightToNormal(heightCanvas: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const srcCtx = heightCanvas.getContext('2d')!
  const src = srcCtx.getImageData(0, 0, w, h).data

  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const outCtx = outCanvas.getContext('2d')!
  const out = outCtx.createImageData(w, h)
  const dst = out.data

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w
    const cy = (y + h) % h
    return src[(cy * w + cx) * 4] / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * strength
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const idx = (y * w + x) * 4
      dst[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255)
      dst[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255)
      dst[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255)
      dst[idx + 3] = 255
    }
  }
  outCtx.putImageData(out, 0, 0)
  const tex = new THREE.CanvasTexture(outCanvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeBunPBR(isTop: boolean, size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!

  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  const rCanvas = document.createElement('canvas')
  rCanvas.width = size
  rCanvas.height = size
  const rctx = rCanvas.getContext('2d')!

  // Lathe UV: v=0 (canvas y=size) is base/rim, v=1 (canvas y=0) is crown apex
  const g = ctx.createLinearGradient(0, 0, 0, size)
  if (isTop) {
    g.addColorStop(0.0, '#7d2f06')
    g.addColorStop(0.28, '#a8470d')
    g.addColorStop(0.58, '#cb721f')
    g.addColorStop(0.84, '#e3ae62')
    g.addColorStop(1.0, '#ebcb96')
  } else {
    g.addColorStop(0.0, '#9b5817')
    g.addColorStop(0.32, '#c98532')
    g.addColorStop(0.75, '#e2b165')
    g.addColorStop(1.0, '#edd09a')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  // Roughness: egg-washed crown (canvas y=0) is glossier (darker = smoother), skirt matte
  const rg = rctx.createLinearGradient(0, 0, 0, size)
  if (isTop) {
    rg.addColorStop(0.0, '#6a6a6a')
    rg.addColorStop(0.3, '#7c7c7c')
    rg.addColorStop(0.68, '#b4b4b4')
    rg.addColorStop(1.0, '#dcdcdc')
  } else {
    rg.addColorStop(0.0, '#cfcfcf')
    rg.addColorStop(1.0, '#e8e8e8')
  }
  rctx.fillStyle = rg
  rctx.fillRect(0, 0, size, size)

  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  const rng = createRng(isTop ? 111 : 222)
  // Soft baked mottling patches
  for (let i = 0; i < 240; i++) {
    const x = rng() * size
    const y = rng() * size
    const rad = 10 + rng() * 34
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const dark = rng() > 0.45
    grad.addColorStop(0, dark ? 'rgba(92,34,6,0.14)' : 'rgba(255,226,170,0.12)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }

  // Fine brioche bread pores & wrinkles
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.7 + rng() * 2.4
    const dimple = rng() > 0.35
    hctx.fillStyle = dimple ? 'rgba(42,42,42,0.5)' : 'rgba(220,220,220,0.4)'
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()

    ctx.fillStyle = dimple ? 'rgba(72,26,5,0.12)' : 'rgba(255,232,188,0.1)'
    ctx.beginPath()
    ctx.arc(x, y, r * 0.9, 0, Math.PI * 2)
    ctx.fill()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const roughnessMap = new THREE.CanvasTexture(rCanvas)
  const normalMap = heightToNormal(hCanvas, 2.2)
  return { map, roughnessMap, normalMap }
}

function makePaneerPBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!

  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  const rCanvas = document.createElement('canvas')
  rCanvas.width = size
  rCanvas.height = size
  const rctx = rCanvas.getContext('2d')!

  ctx.fillStyle = '#bc4c09'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#707070'
  hctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#d8d8d8'
  rctx.fillRect(0, 0, size, size)

  const rng = createRng(333)
  // Soft crispy golden-orange coating patches + occasional peek of ivory paneer
  for (let i = 0; i < 360; i++) {
    const x = rng() * size
    const y = rng() * size
    const rx = 5 + rng() * 18
    const ry = 4 + rng() * 14
    const pick = rng()
    if (pick < 0.24) ctx.fillStyle = 'rgba(255,232,182,0.42)' // soft paneer peek
    else if (pick < 0.62) ctx.fillStyle = 'rgba(222,106,20,0.52)'
    else ctx.fillStyle = 'rgba(138,38,4,0.5)'
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()

    const shade = Math.floor(80 + rng() * 150)
    hctx.fillStyle = `rgba(${shade},${shade},${shade},0.48)`
    hctx.beginPath()
    hctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2)
    hctx.fill()
  }

  // High-density crunchy crumbs, chili flakes & chopped coriander
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.9 + rng() * 3.1
    const pick = rng()
    let col = '#e48320'
    let hVal = 205
    if (pick < 0.34) {
      col = '#e48320'
      hVal = 220
    } else if (pick < 0.64) {
      col = '#8c2d05'
      hVal = 70
    } else if (pick < 0.80) {
      col = '#f4c76e'
      hVal = 245
    } else if (pick < 0.89) {
      col = '#fff0cb'
      hVal = 170
    } else if (pick < 0.95) {
      col = '#a51408' // red chili flake
      hVal = 215
    } else {
      col = '#225918' // green coriander
      hVal = 190
    }
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * (0.65 + rng() * 0.6), rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()

    hctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`
    hctx.beginPath()
    hctx.arc(x, y, r * 1.15, 0, Math.PI * 2)
    hctx.fill()

    // Slight oil sheen on fried peaks
    const rv = pick > 0.8 ? 145 : Math.floor(175 + rng() * 68)
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`
    rctx.beginPath()
    rctx.arc(x, y, r, 0, Math.PI * 2)
    rctx.fill()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  const roughnessMap = new THREE.CanvasTexture(rCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  const normalMap = heightToNormal(hCanvas, 4.2)
  return { map, roughnessMap, normalMap }
}

function makeMayoPBR() {
  const size = 256
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  ctx.fillStyle = '#ed8f45'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  const rng = createRng(444)
  for (let i = 0; i < 420; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.7 + rng() * 2.2
    const p = rng()
    ctx.fillStyle = p < 0.45 ? '#ffd4a3' : p < 0.78 ? '#bf2d12' : '#2a6621'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = '#c8c8c8'
    hctx.beginPath()
    hctx.arc(x, y, r * 1.1, 0, Math.PI * 2)
    hctx.fill()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const normalMap = heightToNormal(hCanvas, 1.8)
  return { map, normalMap }
}

function makeTomatoPBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 256)
  rg.addColorStop(0.0, '#f47855')
  rg.addColorStop(0.28, '#e34b2a')
  rg.addColorStop(0.68, '#cc2314')
  rg.addColorStop(0.9, '#b0180c')
  rg.addColorStop(1.0, '#851006')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, size, size)

  hctx.fillStyle = '#909090'
  hctx.fillRect(0, 0, size, size)

  // Juicy gel cavities (4 chambers)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35
    const cx = 256 + Math.cos(a) * 112
    const cy = 256 + Math.sin(a) * 112
    ctx.fillStyle = 'rgba(176,22,12,0.55)'
    ctx.beginPath()
    ctx.ellipse(cx, cy, 56, 36, a + Math.PI / 2, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = '#404040'
    hctx.beginPath()
    hctx.ellipse(cx, cy, 54, 34, a + Math.PI / 2, 0, Math.PI * 2)
    hctx.fill()
  }

  // Glossy tomato seeds
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    const rad = i % 2 === 0 ? 105 : 132
    const sx = 256 + Math.cos(a) * rad
    const sy = 256 + Math.sin(a) * rad
    ctx.fillStyle = '#ffd573'
    ctx.beginPath()
    ctx.ellipse(sx, sy, 9, 4.5, a, 0, Math.PI * 2)
    ctx.fill()
    hctx.fillStyle = '#e8e8e8'
    hctx.beginPath()
    hctx.ellipse(sx, sy, 9, 4.5, a, 0, Math.PI * 2)
    hctx.fill()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const normalMap = heightToNormal(hCanvas, 2.5)
  return { map, normalMap }
}

function makeOnionTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0.0, '#7a194b')
  g.addColorStop(0.22, '#b84b84')
  g.addColorStop(0.5, '#f2d9e7')
  g.addColorStop(0.78, '#b84b84')
  g.addColorStop(1.0, '#7a194b')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeLettucePBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  const rg = ctx.createRadialGradient(256, 256, 24, 256, 256, 256)
  rg.addColorStop(0.0, '#dff089')
  rg.addColorStop(0.32, '#99c93c')
  rg.addColorStop(0.68, '#55911f')
  rg.addColorStop(1.0, '#2e5d10')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, size, size)

  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  // Branching veins
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    ctx.strokeStyle = 'rgba(232,248,162,0.45)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(256, 256)
    ctx.quadraticCurveTo(
      256 + Math.cos(a + 0.14) * 120,
      256 + Math.sin(a + 0.14) * 120,
      256 + Math.cos(a) * 245,
      256 + Math.sin(a) * 245
    )
    ctx.stroke()

    hctx.strokeStyle = '#dadada'
    hctx.lineWidth = 5
    hctx.beginPath()
    hctx.moveTo(256, 256)
    hctx.quadraticCurveTo(
      256 + Math.cos(a + 0.14) * 120,
      256 + Math.sin(a + 0.14) * 120,
      256 + Math.cos(a) * 245,
      256 + Math.sin(a) * 245
    )
    hctx.stroke()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const normalMap = heightToNormal(hCanvas, 2.8)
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

function buildOrganicPatty(): THREE.BufferGeometry {
  const geo = new RoundedBoxGeometry(2.24, 0.56, 2.24, 10, 0.15)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const bump = (fbm3(x * 2.1 + 11.4, y * 2.6 + 3.2, z * 2.1 + 7.7) - 0.5) * 0.16
    const edgeWeight = Math.min(1, (Math.abs(x) + Math.abs(z)) * 0.35)
    pos.setXYZ(
      i,
      x + bump * (x >= 0 ? 1 : -1) * edgeWeight * 0.72,
      y + bump * 0.42,
      z + bump * (z >= 0 ? 1 : -1) * edgeWeight * 0.72
    )
  }
  geo.computeVertexNormals()
  return geo
}

function buildRuffledLettuce(mat: THREE.Material, seedOffset: number, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, 52, 52)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let z = pos.getZ(i)
    const r = Math.hypot(x, z)
    const a = Math.atan2(z, x)
    const norm = Math.min(1, r / radius)
    const edgeR =
      radius * (0.9 + Math.sin(a * 7 + seedOffset) * 0.09 + Math.cos(a * 13 - seedOffset) * 0.055)
    if (r > edgeR) {
      const s = edgeR / r
      x *= s
      z *= s
      pos.setX(i, x)
      pos.setZ(i, z)
    }
    const wave =
      Math.pow(norm, 1.45) *
      (Math.sin(a * 10 + seedOffset) * 0.1 + Math.cos(a * 17 + seedOffset * 1.4) * 0.055)
    pos.setY(i, wave)
  }
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function Burger3D() {
  const mountRef = useRef<HTMLDivElement>(null)
  const [exploded, setExploded] = useState(false)
  const [failed, setFailed] = useState(false)
  const explodedRef = useRef(false)
  const resetViewRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    explodedRef.current = exploded
  }, [exploded])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setFailed(true))
      return
    }

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = reducedQuery.matches
    const isCoarse = window.matchMedia('(pointer: coarse)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.75 : 2))
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 360, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    const onContextLost = (e: Event) => {
      e.preventDefault()
      setFailed(true)
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)

    const scene = new THREE.Scene()

    // Procedural HDR-like studio environment (zero network request!)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envRT = pmrem.fromScene(roomEnv, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.72
    roomEnv.dispose()

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 360) / (container.clientHeight || 360),
      0.1,
      50
    )
    const defaultCam = new THREE.Vector3(0, 1.32, 6.2)
    camera.position.copy(defaultCam)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.enableZoom = false
    controls.minPolarAngle = Math.PI * 0.18
    controls.maxPolarAngle = Math.PI * 0.78
    controls.target.set(0, 0.15, 0)
    controls.update()
    // Override OrbitControls inline touchAction so mobile vertical scroll passes through
    renderer.domElement.style.touchAction = 'pan-y'
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches
      controls.enableDamping = !reducedMotion
    }
    reducedQuery.addEventListener('change', onMotionChange)

    resetViewRef.current = () => {
      camera.position.copy(defaultCam)
      controls.target.set(0, 0.15, 0)
      controls.update()
      renderer.render(scene, camera)
    }

    // Studio 3-point lighting with real soft shadows on key light
    const hemi = new THREE.HemisphereLight('#fff9ee', '#9c5228', 0.65)
    scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff1d6', 2.4)
    key.position.set(4.5, 7, 4.5)
    key.castShadow = true
    const shadowRes = isCoarse ? 512 : 1024
    key.shadow.mapSize.set(shadowRes, shadowRes)
    key.shadow.camera.near = 2
    key.shadow.camera.far = 18
    key.shadow.camera.left = -2.8
    key.shadow.camera.right = 2.8
    key.shadow.camera.top = 3.2
    key.shadow.camera.bottom = -2.6
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.03
    key.shadow.radius = 4
    scene.add(key)

    const rim = new THREE.DirectionalLight('#ffd5ae', 1.15)
    rim.position.set(-5, 3.2, -4)
    scene.add(rim)

    const fill = new THREE.DirectionalLight('#ffead2', 0.62)
    fill.position.set(-3.5, -1.5, 4)
    scene.add(fill)

    const textures: THREE.Texture[] = []
    const disposables: { dispose: () => void }[] = []

    const texSize = isCoarse ? 256 : 512
    const topBunPBR = makeBunPBR(true, texSize)
    const botBunPBR = makeBunPBR(false, texSize)
    const paneerPBR = makePaneerPBR(texSize)
    const mayoPBR = makeMayoPBR()
    const tomatoPBR = makeTomatoPBR(texSize)
    const onionTex = makeOnionTexture()
    const lettucePBR = makeLettucePBR(texSize)
    const shadowTex = makeShadowTexture()

    textures.push(
      topBunPBR.map,
      topBunPBR.roughnessMap,
      topBunPBR.normalMap,
      botBunPBR.map,
      botBunPBR.roughnessMap,
      botBunPBR.normalMap,
      paneerPBR.map,
      paneerPBR.roughnessMap,
      paneerPBR.normalMap,
      mayoPBR.map,
      mayoPBR.normalMap,
      tomatoPBR.map,
      tomatoPBR.normalMap,
      onionTex,
      lettucePBR.map,
      lettucePBR.normalMap,
      shadowTex
    )

    const root = new THREE.Group()
    scene.add(root)

    // Soft ambient contact shadow
    const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8)
    shadowGeo.rotateX(-Math.PI / 2)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.position.y = -1.24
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

    // 1. Bottom Brioche Bun
    const bottomLayer = addLayer(-0.85, -0.58)
    const botPoints = [
      new THREE.Vector2(0, -0.26),
      new THREE.Vector2(1.18, -0.26),
      new THREE.Vector2(1.36, -0.18),
      new THREE.Vector2(1.44, 0.02),
      new THREE.Vector2(1.42, 0.16),
      new THREE.Vector2(1.3, 0.22),
      new THREE.Vector2(0, 0.22),
    ]
    const botGeo = new THREE.LatheGeometry(botPoints, 60)
    const botMat = new THREE.MeshPhysicalMaterial({
      map: botBunPBR.map,
      roughnessMap: botBunPBR.roughnessMap,
      normalMap: botBunPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.15,
      sheenColor: new THREE.Color('#f7d8a8'),
    })
    const botMesh = new THREE.Mesh(botGeo, botMat)
    botMesh.castShadow = true
    botMesh.receiveShadow = true
    bottomLayer.add(botMesh)
    disposables.push(botGeo, botMat)

    // 2. Glossy Spicy Mayo Sauce Layer
    const mayoLayer = addLayer(-0.56, -0.34)
    const mayoGeo = new THREE.TorusGeometry(1.18, 0.2, 22, 72)
    mayoGeo.rotateX(Math.PI / 2)
    const mPos = mayoGeo.attributes.position
    for (let i = 0; i < mPos.count; i++) {
      const x = mPos.getX(i)
      const z = mPos.getZ(i)
      const a = Math.atan2(z, x)
      const drip = Math.sin(a * 6) * 0.07 + Math.cos(a * 11) * 0.035
      mPos.setX(i, x * (1 + drip * 0.35))
      mPos.setZ(i, z * (1 + drip * 0.35))
      mPos.setY(i, mPos.getY(i) * 0.56 + Math.sin(a * 8) * 0.035)
    }
    mayoGeo.computeVertexNormals()
    const mayoMat = new THREE.MeshPhysicalMaterial({
      map: mayoPBR.map,
      normalMap: mayoPBR.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18,
    })
    const mayoMesh = new THREE.Mesh(mayoGeo, mayoMat)
    mayoMesh.castShadow = true
    mayoMesh.receiveShadow = true
    const mayoCoreGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.14, 42)
    const mayoCore = new THREE.Mesh(mayoCoreGeo, mayoMat)
    mayoCore.receiveShadow = true
    mayoLayer.add(mayoMesh, mayoCore)
    disposables.push(mayoGeo, mayoCoreGeo, mayoMat)

    // 3. Organic Crispy Spiced Paneer Patty
    const paneerLayer = addLayer(-0.24, -0.06)
    const pattyGeo = buildOrganicPatty()
    const pattyMat = new THREE.MeshPhysicalMaterial({
      map: paneerPBR.map,
      roughnessMap: paneerPBR.roughnessMap,
      normalMap: paneerPBR.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughness: 0.96,
      metalness: 0.0,
      sheen: 0.12,
      sheenColor: new THREE.Color('#ffbe78'),
    })
    const pattyMesh = new THREE.Mesh(pattyGeo, pattyMat)
    pattyMesh.rotation.y = 0.22
    pattyMesh.castShadow = true
    pattyMesh.receiveShadow = true
    paneerLayer.add(pattyMesh)
    disposables.push(pattyGeo, pattyMat)

    // 4. Glossy Juicy Tomato Slices (3 overlapping)
    const tomatoLayer = addLayer(0.11, 0.22)
    const tomatoGeo = new THREE.CylinderGeometry(0.68, 0.7, 0.115, 42)
    const tomatoSideMat = new THREE.MeshPhysicalMaterial({
      color: '#a8180c',
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
    const tomatoMat = new THREE.MeshPhysicalMaterial({
      map: tomatoPBR.map,
      normalMap: tomatoPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.2,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    })
    const tomatoPositions: [number, number, number, number][] = [
      [-0.55, 0.02, 0.36, 0.08],
      [0.52, 0.0, 0.28, -0.07],
      [0.02, -0.01, -0.46, 0.03],
    ]
    tomatoPositions.forEach(([x, y, z, rz]) => {
      const m = new THREE.Mesh(tomatoGeo, [tomatoSideMat, tomatoMat, tomatoMat])
      m.position.set(x, y, z)
      m.rotation.set(rz * 0.5, 0, rz)
      m.castShadow = true
      m.receiveShadow = true
      tomatoLayer.add(m)
    })
    disposables.push(tomatoGeo, tomatoSideMat, tomatoMat)

    // 5. Crisp Purple-White Red Onion Rings (4 fanned out)
    const onionLayer = addLayer(0.24, 0.48)
    const onionGeo = new THREE.TorusGeometry(0.5, 0.056, 18, 48)
    onionGeo.rotateX(Math.PI / 2)
    const onionMat = new THREE.MeshPhysicalMaterial({
      map: onionTex,
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    })
    const onionConfigs: [number, number, number, number][] = [
      [-0.42, 0.0, 0.38, 0.12],
      [0.4, 0.04, 0.32, -0.1],
      [-0.08, 0.06, -0.25, 0.06],
      [0.14, 0.01, 0.52, -0.08],
    ]
    onionConfigs.forEach(([x, y, z, tilt]) => {
      const m = new THREE.Mesh(onionGeo, onionMat)
      m.position.set(x, y, z)
      m.rotation.set(tilt, 0, tilt * 0.7)
      m.castShadow = true
      m.receiveShadow = true
      onionLayer.add(m)
    })
    disposables.push(onionGeo, onionMat)

    // 6. Multi-layer Ruffled Green Lettuce (3 staggered leaves)
    const lettuceLayer = addLayer(0.38, 0.74)
    const lettuceMat = new THREE.MeshPhysicalMaterial({
      map: lettucePBR.map,
      normalMap: lettucePBR.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.42,
      sheenColor: new THREE.Color('#d8f279'),
      sheenRoughness: 0.5,
      side: THREE.DoubleSide,
    })
    const leaf1 = buildRuffledLettuce(lettuceMat, 0.4, 1.54)
    const leaf2 = buildRuffledLettuce(lettuceMat, 2.3, 1.46)
    leaf2.position.y = 0.055
    leaf2.rotation.y = 0.78
    const leaf3 = buildRuffledLettuce(lettuceMat, 4.1, 1.38)
    leaf3.position.y = 0.095
    leaf3.rotation.y = 2.05
    lettuceLayer.add(leaf1, leaf2, leaf3)
    disposables.push(leaf1.geometry, leaf2.geometry, leaf3.geometry, lettuceMat)

    // 7. Glazed Top Brioche Dome Bun + Teardrop Instanced Sesame Seeds
    const topLayer = addLayer(0.55, 1.02)
    const topPoints: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.36, 0),
      new THREE.Vector2(1.45, 0.1),
      new THREE.Vector2(1.43, 0.24),
    ]
    for (let i = 1; i <= 20; i++) {
      const t = i / 20
      const angle = t * (Math.PI / 2)
      const r = Math.cos(angle) * 1.43
      const y = 0.24 + Math.sin(angle) * 0.88
      topPoints.push(new THREE.Vector2(r, y))
    }
    const topGeo = new THREE.LatheGeometry(topPoints, 64)
    const topMat = new THREE.MeshPhysicalMaterial({
      map: topBunPBR.map,
      roughnessMap: topBunPBR.roughnessMap,
      normalMap: topBunPBR.normalMap,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughness: 0.78,
      metalness: 0.0,
      clearcoat: 0.36,
      clearcoatRoughness: 0.34,
      sheen: 0.16,
      sheenColor: new THREE.Color('#ffd39a'),
    })
    const topMesh = new THREE.Mesh(topGeo, topMat)
    topMesh.castShadow = true
    topMesh.receiveShadow = true
    topLayer.add(topMesh)

    // Teardrop sesame seeds with natural toasted color variation
    const seedCount = 112
    const seedProfile = [
      new THREE.Vector2(0, -0.056),
      new THREE.Vector2(0.022, -0.04),
      new THREE.Vector2(0.032, -0.008),
      new THREE.Vector2(0.024, 0.032),
      new THREE.Vector2(0.009, 0.052),
      new THREE.Vector2(0, 0.058),
    ]
    const seedGeo = new THREE.LatheGeometry(seedProfile, 10)
    seedGeo.rotateX(Math.PI / 2)
    seedGeo.scale(1, 0.45, 1)
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.48,
      metalness: 0.02,
    })
    const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount)
    seeds.castShadow = true
    const dummy = new THREE.Object3D()
    const seedColor = new THREE.Color()
    const rng = createRng(707)
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    const up = new THREE.Vector3(0, 1, 0)
    const posVec = new THREE.Vector3()
    const normVec = new THREE.Vector3()
    const seedPalette = ['#f8e0ad', '#f0cf8f', '#e5ba72', '#fcefcd']
    for (let i = 0; i < seedCount; i++) {
      const frac = (i + 0.5) / seedCount
      const polar = Math.acos(1 - frac * 0.72)
      const azimuth = i * goldenAngle + (rng() - 0.5) * 0.22
      const r = Math.sin(polar) * 1.425
      const y = 0.24 + Math.cos(polar) * 0.88
      posVec.set(Math.cos(azimuth) * r, y, Math.sin(azimuth) * r)
      normVec
        .set(
          (Math.cos(azimuth) * Math.sin(polar)) / 1.425,
          Math.cos(polar) / 0.88,
          (Math.sin(azimuth) * Math.sin(polar)) / 1.425
        )
        .normalize()
      dummy.position.copy(posVec).addScaledVector(normVec, 0.004)
      dummy.quaternion.setFromUnitVectors(up, normVec)
      dummy.rotateY(rng() * Math.PI * 2)
      const s = 0.85 + rng() * 0.34
      dummy.scale.set(s, s, s)
      dummy.updateMatrix()
      seeds.setMatrixAt(i, dummy.matrix)
      seedColor.set(seedPalette[Math.floor(rng() * seedPalette.length)])
      seeds.setColorAt(i, seedColor)
    }
    seeds.instanceMatrix.needsUpdate = true
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true
    topLayer.add(seeds)
    disposables.push(topGeo, topMat, seedGeo, seedMat, seeds)

    // Synchronous resize render avoids brief blank frames on viewport jumps
    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = Math.max(1, Math.round(container.clientWidth))
      const h = Math.max(1, Math.round(container.clientHeight))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      renderer.render(scene, camera)
    })
    ro.observe(container)

    let visible = true
    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let disposed = false

    const tick = (now: number) => {
      if (disposed || !visible) {
        rafId = 0
        return
      }
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      elapsed += dt
      const expFactor = explodedRef.current ? 1 : 0
      const lerpT = reducedMotion ? 1 : Math.min(1, dt * 8)
      layers.forEach((layer) => {
        const targetY = layer.baseY + layer.explodeOffset * expFactor
        layer.group.position.y += (targetY - layer.group.position.y) * lerpT
      })

      const targetScale = expFactor ? 0.78 : 1
      const scaleT = reducedMotion ? 1 : Math.min(1, dt * 7)
      const nextScale = root.scale.x + (targetScale - root.scale.x) * scaleT
      root.scale.setScalar(nextScale)
      const targetRootY = expFactor ? -0.14 : Math.sin(elapsed * 1.4) * 0.045

      if (!reducedMotion && !dragging) {
        root.rotation.y += dt * 0.28
        root.position.y += (targetRootY - root.position.y) * scaleT
      } else {
        root.position.y += ((expFactor ? -0.14 : 0) - root.position.y) * scaleT
      }

      const shadowScale = reducedMotion
        ? expFactor ? 0.8 : 1
        : expFactor ? 0.8 : 1 - Math.sin(elapsed * 1.4) * 0.03
      shadowMesh.scale.set(shadowScale, shadowScale, shadowScale)

      controls.update()
      renderer.render(scene, camera)
    }

    const startLoop = () => {
      if (!rafId && !disposed && visible) {
        lastTime = performance.now()
        rafId = requestAnimationFrame(tick)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
        if (visible) startLoop()
        else if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      },
      { threshold: 0.05 }
    )
    io.observe(container)

    let dragging = false
    controls.addEventListener('start', () => {
      dragging = true
    })
    controls.addEventListener('end', () => {
      dragging = false
    })

    startLoop()

    return () => {
      disposed = true
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      reducedQuery.removeEventListener('change', onMotionChange)
      controls.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      disposables.forEach((d) => d.dispose())
      textures.forEach((t) => t.dispose())
      scene.environment = null
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  if (failed) {
    return (
      <div className="dish-image">
        <Image
          src="/images/burger.webp"
          width={800}
          height={800}
          alt="A paneer burger in a sesame bun"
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
        aria-label="Interactive 3D Spicy Paneer Burger. Drag to rotate 360 degrees."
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
          {exploded ? 'Stack burger' : 'Explode layers'}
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
