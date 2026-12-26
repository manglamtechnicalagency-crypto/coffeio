'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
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

function makeBunTexture(isTop: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  if (isTop) {
    g.addColorStop(0, '#853408')
    g.addColorStop(0.28, '#b5540e')
    g.addColorStop(0.58, '#d47f2a')
    g.addColorStop(0.84, '#e5b164')
    g.addColorStop(1, '#ecc890')
  } else {
    g.addColorStop(0, '#e8bd7b')
    g.addColorStop(0.42, '#d59642')
    g.addColorStop(0.8, '#b66e22')
    g.addColorStop(1, '#9b5a18')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)

  const rng = createRng(isTop ? 101 : 202)
  for (let i = 0; i < 620; i++) {
    const x = rng() * 512
    const y = rng() * 512
    const r = 1 + rng() * 4.5
    ctx.fillStyle = rng() > 0.45 ? 'rgba(84,32,4,0.14)' : 'rgba(255,228,175,0.12)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makePaneerTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!

  const b = document.createElement('canvas')
  b.width = 512
  b.height = 512
  const bctx = b.getContext('2d')!

  ctx.fillStyle = '#c4520c'
  ctx.fillRect(0, 0, 512, 512)
  bctx.fillStyle = '#808080'
  bctx.fillRect(0, 0, 512, 512)

  const rng = createRng(303)
  // Subtle cream paneer flecks peeking through the spiced crispy coating
  for (let i = 0; i < 180; i++) {
    const x = rng() * 512
    const y = rng() * 512
    const rx = 5 + rng() * 14
    const ry = 4 + rng() * 10
    ctx.fillStyle = rng() > 0.4 ? 'rgba(255,233,186,0.34)' : 'rgba(148,46,6,0.52)'
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  // Crispy crumbs + chili + coriander + bump
  for (let i = 0; i < 2400; i++) {
    const x = rng() * 512
    const y = rng() * 512
    const r = 1 + rng() * 3.4
    const pick = rng()
    if (pick < 0.42) ctx.fillStyle = '#de7618'
    else if (pick < 0.74) ctx.fillStyle = '#8f3006'
    else if (pick < 0.87) ctx.fillStyle = '#f5cb78'
    else if (pick < 0.94) ctx.fillStyle = '#a8180a' // chili flakes
    else ctx.fillStyle = '#245819' // coriander specks
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()

    const shade = Math.floor(65 + rng() * 185)
    bctx.fillStyle = `rgb(${shade},${shade},${shade})`
    bctx.beginPath()
    bctx.arc(x, y, r * 1.15, 0, Math.PI * 2)
    bctx.fill()
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const bumpMap = new THREE.CanvasTexture(b)
  return { map, bumpMap }
}

function makeMayoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f0944d'
  ctx.fillRect(0, 0, 256, 256)
  const rng = createRng(404)
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = rng() > 0.35 ? '#ffd4a3' : rng() > 0.5 ? '#c43415' : '#2e6a26'
    ctx.beginPath()
    ctx.arc(rng() * 256, rng() * 256, 0.8 + rng() * 2.1, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeTomatoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const rg = ctx.createRadialGradient(128, 128, 12, 128, 128, 128)
  rg.addColorStop(0, '#f26a48')
  rg.addColorStop(0.65, '#d62d1a')
  rg.addColorStop(0.9, '#b51e10')
  rg.addColorStop(1, '#8c1408')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 256, 256)

  ctx.fillStyle = '#ffd573'
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const rad = i % 2 === 0 ? 54 : 74
    ctx.beginPath()
    ctx.ellipse(128 + Math.cos(a) * rad, 128 + Math.sin(a) * rad, 5, 2.5, a, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeLettuceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const rg = ctx.createRadialGradient(128, 128, 20, 128, 128, 128)
  rg.addColorStop(0, '#c8e35b')
  rg.addColorStop(0.55, '#6fa829')
  rg.addColorStop(1, '#3b7316')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(220,242,140,0.4)'
  ctx.lineWidth = 3
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(128, 128)
    ctx.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const rg = ctx.createRadialGradient(128, 128, 16, 128, 128, 122)
  rg.addColorStop(0, 'rgba(72,28,8,0.42)')
  rg.addColorStop(0.58, 'rgba(72,28,8,0.18)')
  rg.addColorStop(1, 'rgba(72,28,8,0)')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

function buildRuffledLettuce(mat: THREE.Material, seedOffset: number, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, 42, 42)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let z = pos.getZ(i)
    const r = Math.hypot(x, z)
    const a = Math.atan2(z, x)
    const norm = Math.min(1, r / radius)
    // Trim square corners into ruffled organic leaf silhouette
    const edgeR = radius * (0.94 + Math.sin(a * 7 + seedOffset) * 0.08 + Math.cos(a * 11) * 0.05)
    if (r > edgeR) {
      const s = edgeR / r
      x *= s
      z *= s
      pos.setX(i, x)
      pos.setZ(i, z)
    }
    const wave =
      Math.pow(norm, 1.3) *
      (Math.sin(a * 9 + seedOffset) * 0.11 + Math.cos(a * 15 + seedOffset * 1.7) * 0.06)
    pos.setY(i, wave)
  }
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, mat)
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
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      queueMicrotask(() => setFailed(true))
      return
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 360, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    const onContextLost = (e: Event) => {
      e.preventDefault()
      setFailed(true)
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 360) / (container.clientHeight || 360),
      0.1,
      50
    )
    const defaultCam = new THREE.Vector3(0, 1.35, 6.2)
    camera.position.copy(defaultCam)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.enableZoom = false
    controls.minPolarAngle = Math.PI * 0.2
    controls.maxPolarAngle = Math.PI * 0.78
    controls.target.set(0, 0.15, 0)
    controls.update()

    resetViewRef.current = () => {
      camera.position.copy(defaultCam)
      controls.target.set(0, 0.15, 0)
      controls.update()
    }

    // Warm studio 3-point lighting
    const hemi = new THREE.HemisphereLight('#fff8eb', '#a65c32', 1.15)
    scene.add(hemi)
    const key = new THREE.DirectionalLight('#fff2da', 2.2)
    key.position.set(4, 6, 5)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#ffd7b5', 1.05)
    rim.position.set(-5, 3, -4)
    scene.add(rim)
    const fill = new THREE.DirectionalLight('#ffe4c7', 0.75)
    fill.position.set(-3, -2, 4)
    scene.add(fill)

    const textures: THREE.Texture[] = []
    const disposables: { dispose: () => void }[] = []

    const topBunTex = makeBunTexture(true)
    const botBunTex = makeBunTexture(false)
    const paneerTex = makePaneerTexture()
    const mayoTex = makeMayoTexture()
    const tomatoTex = makeTomatoTexture()
    const lettuceTex = makeLettuceTexture()
    const shadowTex = makeShadowTexture()
    textures.push(
      topBunTex,
      botBunTex,
      paneerTex.map,
      paneerTex.bumpMap,
      mayoTex,
      tomatoTex,
      lettuceTex,
      shadowTex
    )

    const root = new THREE.Group()
    scene.add(root)

    // Soft ground contact shadow
    const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8)
    shadowGeo.rotateX(-Math.PI / 2)
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.position.y = -1.25
    scene.add(shadowMesh)
    disposables.push(shadowGeo, shadowMat)

    // Layer builder helper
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
    const botGeo = new THREE.LatheGeometry(botPoints, 48)
    const botMat = new THREE.MeshStandardMaterial({
      map: botBunTex,
      roughness: 0.72,
      metalness: 0.02,
    })
    bottomLayer.add(new THREE.Mesh(botGeo, botMat))
    disposables.push(botGeo, botMat)

    // 2. Spicy Mayo Sauce Layer
    const mayoLayer = addLayer(-0.56, -0.34)
    const mayoGeo = new THREE.TorusGeometry(1.18, 0.19, 18, 60)
    mayoGeo.rotateX(Math.PI / 2)
    const mPos = mayoGeo.attributes.position
    for (let i = 0; i < mPos.count; i++) {
      const x = mPos.getX(i)
      const z = mPos.getZ(i)
      const a = Math.atan2(z, x)
      const drip = Math.sin(a * 6) * 0.06 + Math.cos(a * 11) * 0.03
      mPos.setX(i, x * (1 + drip * 0.35))
      mPos.setZ(i, z * (1 + drip * 0.35))
      mPos.setY(i, mPos.getY(i) * 0.55 + Math.sin(a * 8) * 0.03)
    }
    mayoGeo.computeVertexNormals()
    const mayoMat = new THREE.MeshStandardMaterial({
      map: mayoTex,
      roughness: 0.26,
      metalness: 0.04,
    })
    const mayoMesh = new THREE.Mesh(mayoGeo, mayoMat)
    const mayoCoreGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.14, 36)
    mayoLayer.add(mayoMesh, new THREE.Mesh(mayoCoreGeo, mayoMat))
    disposables.push(mayoGeo, mayoCoreGeo, mayoMat)

    // 3. Crispy Spiced Paneer Patty
    const paneerLayer = addLayer(-0.24, -0.06)
    const pattyGeo = new RoundedBoxGeometry(2.26, 0.54, 2.26, 5, 0.14)
    const pattyMat = new THREE.MeshStandardMaterial({
      map: paneerTex.map,
      bumpMap: paneerTex.bumpMap,
      bumpScale: 0.095,
      roughness: 0.92,
      metalness: 0.01,
    })
    const pattyMesh = new THREE.Mesh(pattyGeo, pattyMat)
    pattyMesh.rotation.y = 0.22
    paneerLayer.add(pattyMesh)
    disposables.push(pattyGeo, pattyMat)

    // 4. Tomato Slices (3 overlapping)
    const tomatoLayer = addLayer(0.11, 0.22)
    const tomatoGeo = new THREE.CylinderGeometry(0.68, 0.7, 0.11, 32)
    const tomatoMat = new THREE.MeshStandardMaterial({
      map: tomatoTex,
      roughness: 0.22,
      metalness: 0.05,
    })
    const tomatoPositions: [number, number, number, number][] = [
      [-0.55, 0.02, 0.36, 0.08],
      [0.52, 0, 0.28, -0.07],
      [0.02, -0.01, -0.46, 0.03],
    ]
    tomatoPositions.forEach(([x, y, z, rz]) => {
      const m = new THREE.Mesh(tomatoGeo, tomatoMat)
      m.position.set(x, y, z)
      m.rotation.set(rz * 0.5, 0, rz)
      tomatoLayer.add(m)
    })
    disposables.push(tomatoGeo, tomatoMat)

    // 5. Red Onion Rings (4 slightly fanned out)
    const onionLayer = addLayer(0.24, 0.48)
    const onionGeo = new THREE.TorusGeometry(0.5, 0.055, 14, 36)
    onionGeo.rotateX(Math.PI / 2)
    const onionMat = new THREE.MeshStandardMaterial({
      color: '#b4487e',
      emissive: '#3a0e25',
      emissiveIntensity: 0.18,
      roughness: 0.38,
      metalness: 0.02,
    })
    const onionConfigs: [number, number, number, number][] = [
      [-0.42, 0, 0.38, 0.12],
      [0.4, 0.04, 0.32, -0.1],
      [-0.08, 0.06, -0.25, 0.06],
      [0.14, 0.01, 0.52, -0.08],
    ]
    onionConfigs.forEach(([x, y, z, tilt]) => {
      const m = new THREE.Mesh(onionGeo, onionMat)
      m.position.set(x, y, z)
      m.rotation.set(tilt, 0, tilt * 0.7)
      onionLayer.add(m)
    })
    disposables.push(onionGeo, onionMat)

    // 6. Ruffled Green Lettuce
    const lettuceLayer = addLayer(0.38, 0.74)
    const lettuceMat = new THREE.MeshStandardMaterial({
      map: lettuceTex,
      roughness: 0.56,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
    const leaf1 = buildRuffledLettuce(lettuceMat, 0.4, 1.56)
    const leaf2 = buildRuffledLettuce(lettuceMat, 2.3, 1.48)
    leaf2.position.y = 0.06
    leaf2.rotation.y = 0.75
    lettuceLayer.add(leaf1, leaf2)
    disposables.push(leaf1.geometry, leaf2.geometry, lettuceMat)

    // 7. Top Brioche Dome Bun + Instanced Sesame Seeds
    const topLayer = addLayer(0.55, 1.02)
    const topPoints: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.36, 0),
      new THREE.Vector2(1.45, 0.1),
      new THREE.Vector2(1.43, 0.24),
    ]
    for (let i = 1; i <= 16; i++) {
      const t = i / 16
      const angle = t * (Math.PI / 2)
      const r = Math.cos(angle) * 1.43
      const y = 0.24 + Math.sin(angle) * 0.88
      topPoints.push(new THREE.Vector2(r, y))
    }
    const topGeo = new THREE.LatheGeometry(topPoints, 48)
    const topMat = new THREE.MeshStandardMaterial({
      map: topBunTex,
      roughness: 0.42,
      metalness: 0.03,
    })
    topLayer.add(new THREE.Mesh(topGeo, topMat))

    // Golden Sesame Seeds aligned to dome surface normals
    const seedCount = 96
    const seedGeo = new THREE.SphereGeometry(0.036, 8, 8)
    seedGeo.scale(1.55, 0.52, 0.82)
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#f7dca4',
      roughness: 0.48,
      metalness: 0.04,
    })
    const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount)
    const dummy = new THREE.Object3D()
    const rng = createRng(707)
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    const up = new THREE.Vector3(0, 1, 0)
    for (let i = 0; i < seedCount; i++) {
      const frac = (i + 0.5) / seedCount
      const polar = Math.acos(1 - frac * 0.72) // keep seeds on top & upper sides
      const azimuth = i * goldenAngle + (rng() - 0.5) * 0.18
      const r = Math.sin(polar) * 1.41
      const y = 0.24 + Math.cos(polar) * 0.88
      const pos = new THREE.Vector3(Math.cos(azimuth) * r, y, Math.sin(azimuth) * r)
      const normal = new THREE.Vector3(
        Math.cos(azimuth) * Math.sin(polar) / 1.41,
        Math.cos(polar) / 0.88,
        Math.sin(azimuth) * Math.sin(polar) / 1.41
      ).normalize()
      dummy.position.copy(pos).addScaledVector(normal, 0.014)
      dummy.quaternion.setFromUnitVectors(up, normal)
      dummy.rotateY(rng() * Math.PI * 2)
      const s = 0.82 + rng() * 0.36
      dummy.scale.set(s, s, s)
      dummy.updateMatrix()
      seeds.setMatrixAt(i, dummy.matrix)
    }
    seeds.instanceMatrix.needsUpdate = true
    topLayer.add(seeds)
    disposables.push(topGeo, topMat, seedGeo, seedMat)

    // ResizeObserver for responsive canvas
    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = Math.max(1, Math.round(container.clientWidth))
      const h = Math.max(1, Math.round(container.clientHeight))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    // Visibility-gated animation loop
    let visible = true
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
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

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (!visible) return

      elapsed += dt
      const expFactor = explodedRef.current ? 1 : 0
      layers.forEach((layer) => {
        const targetY = layer.baseY + layer.explodeOffset * expFactor
        layer.group.position.y += (targetY - layer.group.position.y) * Math.min(1, dt * 8)
      })

      // Smoothly pull back scale slightly when exploded so full top bun stays framed
      const targetScale = expFactor ? 0.78 : 1
      const nextScale = root.scale.x + (targetScale - root.scale.x) * Math.min(1, dt * 7)
      root.scale.setScalar(nextScale)
      const targetRootY = expFactor ? -0.14 : Math.sin(elapsed * 1.4) * 0.05

      if (!reducedMotion && !dragging) {
        root.rotation.y += dt * 0.28
        root.position.y += (targetRootY - root.position.y) * Math.min(1, dt * 7)
      } else {
        root.position.y += ((expFactor ? -0.14 : 0) - root.position.y) * Math.min(1, dt * 7)
      }

      const shadowScale = explodedRef.current ? 0.85 : 1 - Math.sin(elapsed * 1.4) * 0.03
      shadowMesh.scale.set(shadowScale, shadowScale, shadowScale)

      controls.update()
      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      disposables.forEach((d) => d.dispose())
      textures.forEach((t) => t.dispose())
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
