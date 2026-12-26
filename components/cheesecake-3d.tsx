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

function makeCrustPBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = size
  hc.height = size
  const hctx = hc.getContext('2d')!
  const rc = document.createElement('canvas')
  rc.width = size
  rc.height = size
  const rctx = rc.getContext('2d')!

  ctx.fillStyle = '#8b4312'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#707070'
  hctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#dcdcdc'
  rctx.fillRect(0, 0, size, size)

  const rng = createRng(501)
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 1.0 + rng() * 3.8
    const p = rng()
    if (p < 0.35) ctx.fillStyle = '#b45e1c'
    else if (p < 0.65) ctx.fillStyle = '#6c300a'
    else if (p < 0.88) ctx.fillStyle = '#cf7c2e'
    else ctx.fillStyle = '#4f2005'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()

    const hv = Math.floor(45 + rng() * 205)
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`
    hctx.beginPath()
    hctx.arc(x, y, r * 1.15, 0, Math.PI * 2)
    hctx.fill()

    const rv = Math.floor(175 + rng() * 72)
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`
    rctx.beginPath()
    rctx.arc(x, y, r, 0, Math.PI * 2)
    rctx.fill()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(1.6, 1.6)
  const roughnessMap = new THREE.CanvasTexture(rc)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(1.6, 1.6)
  const normalMap = heightToNormal(hc, 4.6)
  normalMap.repeat.set(1.6, 1.6)
  return { map, roughnessMap, normalMap }
}

function makeCreamPBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = size
  hc.height = size
  const hctx = hc.getContext('2d')!

  const g = ctx.createLinearGradient(0, 0, 0, size)
  g.addColorStop(0.0, '#e5bc78')
  g.addColorStop(0.28, '#f5dea6')
  g.addColorStop(0.75, '#fae8ba')
  g.addColorStop(1.0, '#e7c688')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  const rng = createRng(602)
  // Soft aerated cream-cheese texture & tiny vanilla bean specks
  for (let i = 0; i < 1900; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.8 + rng() * 3.0
    const air = rng() > 0.35
    ctx.fillStyle = air ? 'rgba(255,250,235,0.22)' : 'rgba(218,176,108,0.16)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()

    hctx.fillStyle = air ? 'rgba(165,165,165,0.38)' : 'rgba(95,95,95,0.38)'
    hctx.beginPath()
    hctx.arc(x, y, r, 0, Math.PI * 2)
    hctx.fill()
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = 'rgba(105,65,24,0.26)'
    ctx.beginPath()
    ctx.arc(rng() * size, rng() * size, 0.7 + rng() * 0.9, 0, Math.PI * 2)
    ctx.fill()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  const normalMap = heightToNormal(hc, 1.9)
  return { map, normalMap }
}

function makeCaramelPBR(size = 512) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hc = document.createElement('canvas')
  hc.width = size
  hc.height = size
  const hctx = hc.getContext('2d')!

  const g = ctx.createLinearGradient(0, 0, size, size)
  g.addColorStop(0.0, '#b85c10')
  g.addColorStop(0.45, '#994208')
  g.addColorStop(0.85, '#b0550e')
  g.addColorStop(1.0, '#7c3204')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, size, size)

  // Spread-knife swirl bands across the caramel glaze
  for (let i = 0; i < 24; i++) {
    const y0 = (i / 24) * size
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(244,162,74,0.22)' : 'rgba(122,48,6,0.2)'
    ctx.lineWidth = 8 + (i % 4) * 5
    ctx.beginPath()
    ctx.moveTo(0, y0)
    ctx.bezierCurveTo(size * 0.3, y0 + 28, size * 0.65, y0 - 24, size, y0 + 14)
    ctx.stroke()

    hctx.strokeStyle = i % 2 === 0 ? 'rgba(210,210,210,0.45)' : 'rgba(65,65,65,0.45)'
    hctx.lineWidth = 8 + (i % 4) * 5
    hctx.beginPath()
    hctx.moveTo(0, y0)
    hctx.bezierCurveTo(size * 0.3, y0 + 28, size * 0.65, y0 - 24, size, y0 + 14)
    hctx.stroke()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  const normalMap = heightToNormal(hc, 2.8)
  return { map, normalMap }
}

function makeBiscuitFacePBR() {
  const w = 512
  const h = 256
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

  // Inner embossed frame rectangle
  ctx.strokeStyle = 'rgba(92,36,6,0.52)'
  ctx.lineWidth = 10
  ctx.strokeRect(48, 44, w - 96, h - 88)
  ctx.strokeStyle = 'rgba(252,202,130,0.42)'
  ctx.lineWidth = 5
  ctx.strokeRect(56, 52, w - 112, h - 104)

  hctx.strokeStyle = '#383838'
  hctx.lineWidth = 10
  hctx.strokeRect(48, 44, w - 96, h - 88)
  hctx.strokeStyle = '#e0e0e0'
  hctx.lineWidth = 6
  hctx.strokeRect(56, 52, w - 112, h - 104)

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

function buildWedgeGeometry(
  radius: number,
  angle: number,
  depth: number,
  bevelSize: number,
  bevelThickness: number,
  roughAmount = 0,
  swirlTop = false
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const half = angle / 2
  shape.moveTo(0, 0)
  shape.absarc(0, 0, radius, -half, half, false)
  shape.lineTo(0, 0)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 36,
  })
  // Rotate so the wedge sits flat on XZ with tip at (-radius*0.48, 0, 0)
  geo.rotateX(-Math.PI / 2)
  geo.translate(-radius * 0.45, 0, 0)

  if (roughAmount > 0 || swirlTop) {
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      let nx = x
      let ny = y
      let nz = z
      if (roughAmount > 0) {
        const n = (noise3(x * 4.5 + 3.1, y * 5.2, z * 4.5 + 8.7) - 0.5) * roughAmount
        nx += n
        ny += n * 0.45
        nz += n
      }
      if (swirlTop && y > depth * 0.55) {
        const wave = Math.sin(x * 4.8 + z * 3.1) * 0.028 + Math.cos(z * 6.2 - x * 2.4) * 0.018
        ny += wave
      }
      pos.setXYZ(i, nx, ny, nz)
    }
    geo.computeVertexNormals()
  }
  return geo
}

export function Cheesecake3D() {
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
    renderer.toneMappingExposure = 1.06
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

    // Studio HDR reflections (zero external download)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envRT = pmrem.fromScene(roomEnv, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.78
    roomEnv.dispose()

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 360) / (container.clientHeight || 360),
      0.1,
      50
    )
    const defaultCam = new THREE.Vector3(-0.35, 1.95, 5.75)
    camera.position.copy(defaultCam)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.enableZoom = false
    controls.minPolarAngle = Math.PI * 0.16
    controls.maxPolarAngle = Math.PI * 0.76
    controls.target.set(0.05, 0.18, 0)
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
      controls.target.set(0.05, 0.18, 0)
      controls.update()
      renderer.render(scene, camera)
    }

    // Studio 3-point lighting with soft directional shadows
    const hemi = new THREE.HemisphereLight('#fff9ee', '#9e5628', 0.68)
    scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff1d4', 2.45)
    key.position.set(4, 7.5, 4.5)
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

    const rim = new THREE.DirectionalLight('#ffd8b5', 1.15)
    rim.position.set(-5, 3.2, -4)
    scene.add(rim)

    const fill = new THREE.DirectionalLight('#ffe9d2', 0.66)
    fill.position.set(-3.5, -1, 4)
    scene.add(fill)

    const textures: THREE.Texture[] = []
    const disposables: { dispose: () => void }[] = []

    const texSize = isCoarse ? 256 : 512
    const crustPBR = makeCrustPBR(texSize)
    const creamPBR = makeCreamPBR(texSize)
    const caramelPBR = makeCaramelPBR(texSize)
    const biscuitPBR = makeBiscuitFacePBR()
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
    root.rotation.y = 2.68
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
    shadowMesh.position.y = -0.82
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
    const WEDGE_ANGLE = Math.PI * 0.36 // ~65° classic cheesecake slice

    // 1. Spiced Biscuit Crumb Base
    const crustLayer = addLayer(-0.62, -0.38)
    const crustGeo = buildWedgeGeometry(WEDGE_R, WEDGE_ANGLE, 0.34, 0.04, 0.03, 0.055, false)
    const crustMat = new THREE.MeshPhysicalMaterial({
      map: crustPBR.map,
      roughnessMap: crustPBR.roughnessMap,
      normalMap: crustPBR.normalMap,
      normalScale: new THREE.Vector2(1.5, 1.5),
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
    baseCrumbs.castShadow = true
    baseCrumbs.receiveShadow = true
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const rng = createRng(808)
    const crumbPalette = ['#7d3a0e', '#994e16', '#b86822', '#612a07', '#c4782e']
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
      dummy.position.set(x, rng() * 0.34, z)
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
    const creamLayer = addLayer(-0.24, -0.05)
    const creamGeo = buildWedgeGeometry(WEDGE_R - 0.01, WEDGE_ANGLE, 0.74, 0.03, 0.03, 0.012, false)
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: '#ffecc2',
      map: creamPBR.map,
      normalMap: creamPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.82,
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
    const caramelLayer = addLayer(0.51, 0.25)
    const caramelGeo = buildWedgeGeometry(WEDGE_R + 0.035, WEDGE_ANGLE, 0.12, 0.045, 0.04, 0.01, true)
    const caramelMat = new THREE.MeshPhysicalMaterial({
      color: '#d97a26',
      map: caramelPBR.map,
      normalMap: caramelPBR.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.24,
      metalness: 0.0,
      envMapIntensity: 0.45,
      clearcoat: 0.58,
      clearcoatRoughness: 0.18,
    })
    const caramelMesh = new THREE.Mesh(caramelGeo, caramelMat)
    caramelMesh.castShadow = true
    caramelMesh.receiveShadow = true
    caramelLayer.add(caramelMesh)
    disposables.push(caramelGeo, caramelMat)

    // 4. Crushed Biscoff Crumble Mound (concentrated along back crust edge)
    const crumbleLayer = addLayer(0.62, 0.5)
    const topCrumbMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.0,
    })
    const topCrumbs = new THREE.InstancedMesh(crumbGeo, topCrumbMat, 260)
    topCrumbs.castShadow = true
    topCrumbs.receiveShadow = true
    const rng2 = createRng(909)
    for (let i = 0; i < 260; i++) {
      // Cluster heavily along the back arc where the biscuit stands
      const rFrac = 0.56 + Math.pow(rng2(), 0.7) * 0.44
      const r = WEDGE_R * rFrac
      const a = (rng2() - 0.5) * WEDGE_ANGLE * 0.96
      const x = Math.cos(a) * r - WEDGE_R * 0.45
      const z = Math.sin(a) * r
      const moundBoost = Math.pow(rFrac, 3) * (1 - Math.abs(a) / (WEDGE_ANGLE * 0.6)) * 0.24
      dummy.position.set(x, 0.04 + rng2() * (0.14 + moundBoost), z)
      dummy.rotation.set(rng2() * Math.PI, rng2() * Math.PI, rng2() * Math.PI)
      const s = 0.5 + rng2() * 1.35
      dummy.scale.set(s * (0.7 + rng2() * 0.6), s * (0.7 + rng2() * 0.5), s * (0.7 + rng2() * 0.6))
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
    const biscuitLayer = addLayer(1.02, 0.72)
    const biscuitGeo = new RoundedBoxGeometry(1.52, 0.86, 0.14, 5, 0.035)
    const biscuitSideMat = new THREE.MeshStandardMaterial({
      color: '#9e4c14',
      roughness: 0.9,
      metalness: 0.0,
    })
    const biscuitFaceMat = new THREE.MeshPhysicalMaterial({
      map: biscuitPBR.map,
      normalMap: biscuitPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.84,
      metalness: 0.0,
    })
    const biscuitMesh = new THREE.Mesh(biscuitGeo, [
      biscuitSideMat,
      biscuitSideMat,
      biscuitSideMat,
      biscuitSideMat,
      biscuitFaceMat,
      biscuitFaceMat,
    ])
    biscuitMesh.position.set(WEDGE_R * 0.34, 0.08, -0.05)
    biscuitMesh.rotation.set(-0.18, 0.42, -0.26)
    biscuitMesh.castShadow = true
    biscuitMesh.receiveShadow = true
    biscuitLayer.add(biscuitMesh)
    disposables.push(biscuitGeo, biscuitSideMat, biscuitFaceMat)

    // Sync resize render prevents blank frame during viewport transitions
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

      const targetScale = expFactor ? 0.62 : 1
      const scaleT = reducedMotion ? 1 : Math.min(1, dt * 7)
      const nextScale = root.scale.x + (targetScale - root.scale.x) * scaleT
      root.scale.setScalar(nextScale)
      const targetRootY = expFactor ? -0.22 : Math.sin(elapsed * 1.3 + 1.2) * 0.045

      if (!reducedMotion && !dragging) {
        root.rotation.y += dt * 0.24
        root.position.y += (targetRootY - root.position.y) * scaleT
      } else {
        root.position.y += ((expFactor ? -0.22 : 0) - root.position.y) * scaleT
      }

      const shadowScale = reducedMotion
        ? expFactor ? 0.84 : 1
        : expFactor ? 0.84 : 1 - Math.sin(elapsed * 1.3 + 1.2) * 0.03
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
        aria-label="Interactive 3D Biscoff Cheesecake slice. Drag to rotate 360 degrees."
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
