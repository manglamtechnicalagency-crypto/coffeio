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
    // Browned crown, amber shoulders, then the narrow pale proof line at the heel.
    g.addColorStop(0.0, '#844015')
    g.addColorStop(0.34, '#914116')
    g.addColorStop(0.66, '#b35c1c')
    g.addColorStop(0.8, '#d08132')
    g.addColorStop(0.88, '#dfa75c')
    g.addColorStop(0.96, '#d09049')
    g.addColorStop(1.0, '#bc7736')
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
    const rad = size * (0.013 + rng() * 0.048)
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const dark = rng() > 0.45
    grad.addColorStop(0, dark ? 'rgba(98,33,6,0.25)' : 'rgba(255,219,158,0.24)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }

  if (isTop) {
    for (let i = 0; i < 104; i++) {
      const x = rng() * size
      const y = size * (0.46 + rng() * 0.44)
      const length = size * (0.006 + rng() ** 2 * 0.09)
      const bend = (rng() - 0.5) * length * 0.85
      // Hairline folds are darkest on one lip and catch light on the opposite side.
      for (const [context, stroke, delta] of [
        [ctx, 'rgba(116,52,12,.19)', 0], [ctx, 'rgba(255,219,148,.27)', 0.9],
        [hctx, 'rgba(34,34,34,.25)', 0],
      ] as const) {
        context.strokeStyle = stroke
        context.lineWidth = size / 512
        context.beginPath()
        context.moveTo(x + delta, y)
        context.quadraticCurveTo(x + bend + delta, y + length * 0.65, x + bend * 0.42 + delta, y + length)
        context.stroke()
      }
    }
  }

  // Fine brioche bread pores & wrinkles
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = (0.6 + rng() * 1.5) * size / 512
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

  ctx.fillStyle = '#b2652a'
  ctx.fillRect(0, 0, size, size)
  hctx.fillStyle = '#707070'
  hctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#d8d8d8'
  rctx.fillRect(0, 0, size, size)

  const rng = createRng(333)
  // Broken islands of golden breading, exposed paneer and toasted masala. The same
  // irregular outline drives color and height, rather than unrelated circular spots.
  const shades = ['#e1a557', '#aa5924', '#cf8a39', '#8f4924', '#f2d093']
  for (let i = 0; i < 470; i++) {
    const x = rng() * size
    const y = rng() * size
    const radius = (0.008 + rng() ** 1.4 * 0.031) * size
    const rot = rng() * Math.PI
    const shade = Math.floor(rng() * shades.length)
    const pts = Array.from({ length: 8 }, (_, j) => {
      const a = j * Math.PI / 4
      const r = radius * (0.50 + rng() * 0.56)
      const px = r * Math.cos(a)
      const py = r * Math.sin(a) * 0.65
      return [x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]
    })
    for (const target of [ctx, hctx]) {
      target.globalAlpha = 0.72
      target.fillStyle = target === ctx ? shades[shade] : (shade % 2 ? '#595959' : '#c8c8c8')
      target.beginPath()
      pts.forEach(([px, py], j) => j ? target.lineTo(px, py) : target.moveTo(px, py))
      target.closePath()
      target.fill()
      target.globalAlpha = 1
    }
  }

  // High-density crunchy crumbs, chili flakes & chopped coriander
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = size * (0.0011 + rng() ** 1.5 * 0.0048)
    const pick = rng()
    let col = '#e48320'
    let hVal = 205
    if (pick < 0.34) {
      col = '#e48320'
      hVal = 220
    } else if (pick < 0.64) {
      col = '#82421c'
      hVal = 70
    } else if (pick < 0.80) {
      col = '#f4c76e'
      hVal = 245
    } else if (pick < 0.89) {
      col = '#efd7a6'
      hVal = 170
    } else if (pick < 0.95) {
      col = '#993e1c' // red chili flake
      hVal = 215
    } else {
      col = '#536036' // green coriander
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

function makeMayoPBR(size = 256) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const hCanvas = document.createElement('canvas')
  hCanvas.width = size
  hCanvas.height = size
  const hctx = hCanvas.getContext('2d')!

  ctx.fillStyle = '#e49b52'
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

  ctx.scale(size / 512, size / 512)
  hctx.scale(size / 512, size / 512)
  const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 256)
  rg.addColorStop(0.0, '#f47855')
  rg.addColorStop(0.28, '#e34b2a')
  rg.addColorStop(0.68, '#cc2314')
  rg.addColorStop(0.9, '#b0180c')
  rg.addColorStop(1.0, '#851006')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 512, 512)

  hctx.fillStyle = '#909090'
  hctx.fillRect(0, 0, 512, 512)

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

  ctx.scale(size / 512, size / 512)
  hctx.scale(size / 512, size / 512)
  const g = ctx.createLinearGradient(0, 0, 512, 0)
  g.addColorStop(0, '#508329')
  g.addColorStop(0.32, '#76a735')
  g.addColorStop(0.5, '#a6bf54')
  g.addColorStop(0.75, '#73a032')
  g.addColorStop(1, '#4c7826')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)
  hctx.fillStyle = '#808080'
  hctx.fillRect(0, 0, 512, 512)
  const rng = createRng(1781)
  for (const target of [ctx, hctx]) {
    target.strokeStyle = target === ctx ? 'rgba(212,231,146,.78)' : '#c8c8c8'
    target.lineCap = 'round'
    target.lineWidth = 4
    target.beginPath()
    target.moveTo(256, 512)
    target.quadraticCurveTo(248, 250, 256, 12)
    target.stroke()
    for (let i = 0; i < 11; i++) {
      for (const side of [-1, 1]) {
        const y = 484 - i * 36
        const endX = 256 + side * (180 + 62 * Math.sin(i * 0.46))
        target.lineWidth = 2.2 - i * 0.08
        target.beginPath()
        target.moveTo(254, y)
        target.quadraticCurveTo(255 + side * 75, y - 2, endX, y - 56 - 12 * Math.sin(i))
        target.stroke()
      }
    }
  }
  for (let i = 0; i < 1150; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(43,99,29,.16)' : 'rgba(209,227,117,.19)'
    ctx.fillRect(rng() * 512, rng() * 512, 1 + rng() * 4, 1.5)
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
  rg.addColorStop(0.0, 'rgba(52,22,9,0.66)')
  rg.addColorStop(0.52, 'rgba(62,27,12,0.31)')
  rg.addColorStop(1.0, 'rgba(64,22,6,0)')
  ctx.fillStyle = rg
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

// Shared proofed surface for both the brioche and the seeds. Mapping the seeds
// through the exact same deformation keeps them embedded at every orbit angle.
function shapeBun(x: number, y: number, z: number, isTop: boolean, out: THREE.Vector3) {
  const r = Math.hypot(x, z)
  const a = Math.atan2(z, x)
  const shoulder = Math.min(1, r / 1.44)
  const scallop = 0.018 * Math.sin(3*a + 0.7) + 0.012 * Math.cos(5*a - 0.8)
  const fold = Math.cos(13*a + 0.8*Math.sin(4*a))
  const crown = isTop ? THREE.MathUtils.clamp((y - 0.12)/0.9, 0, 1) : 0
  const wave = shoulder * (scallop + 0.013*fold*(1-crown))
  const height = shoulder * (0.026*Math.sin(3*a - 0.4) + 0.014*fold) * (1-crown)
  return out.set(x*(1.025 + wave) - 0.05*crown, y + height + 0.018*x, z*(0.98 + wave) + 0.023*crown)
}

function proofBun(geo: THREE.LatheGeometry, isTop: boolean) {
  const p = geo.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    shapeBun(p.getX(i), p.getY(i), p.getZ(i), isTop, v)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  // LatheGeometry duplicates the UV seam; average the two normals for a clean turntable.
  const normals = geo.attributes.normal
  const rows = geo.parameters.points.length
  for (let i = 0; i < rows; i++) {
    const last = p.count - rows + i
    v.set(normals.getX(i) + normals.getX(last), normals.getY(i) + normals.getY(last), normals.getZ(i) + normals.getZ(last)).normalize()
    normals.setXYZ(i, v.x, v.y, v.z)
    normals.setXYZ(last, v.x, v.y, v.z)
  }
  return geo
}

function crownPoint(polar: number, a: number, out: THREE.Vector3) {
  const r = 1.42 * Math.sin(polar)
  return shapeBun(r * Math.cos(a), 0.20 + 0.77*Math.cos(polar), r*Math.sin(a), true, out)
}

// A hand-cut paneer cutlet has broad triangular faces, rounded corners and a
// broken crumb silhouette. Map its side in world-like units so flakes stay round.
function cutletPoint(a: number, h: number, radius: number, out: THREE.Vector3) {
  const ca = Math.cos(a), sa = Math.sin(a)
  const boundary = 1 / Math.pow(Math.abs(ca)**4.4 + Math.abs(sa)**4.4, 1/4.4)
  const nx = boundary*ca, nz = boundary*sa
  const noise = fbm3(4.3*nx + 8.1, 2.3*h + 4.4, 4.3*nz + 2.6) - 0.5
  const bevel = 1 - 0.085 * Math.abs(h)**3
  const r = radius * (bevel + noise*0.097 + 0.025*Math.sin(a*3 + 0.45))
  const wobble = 0.025*Math.sin(a*4.0 + 0.3) + noise*0.068
  return out.set(1.065*nx*r, h*0.235 + radius*wobble, 1.035*nz*r)
}

function buildOrganicPatty(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, 2, 96, 9)
  const p = geo.attributes.position
  const uv = geo.attributes.uv
  const col = new Float32Array(p.count*3)
  const out = new THREE.Vector3()
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), h=p.getY(i), z=p.getZ(i)
    const a = Math.atan2(z,x), r = Math.hypot(x,z)
    cutletPoint(a,h,r,out)
    p.setXYZ(i,out.x,out.y,out.z)
    // CylinderGeometry stores side rows first, followed by cap vertices.
    if (i < 97*10) uv.setXY(i, uv.getX(i)*4.1, 0.30 + uv.getY(i)*0.29)
    const toast = 0.57 + 0.37*Math.sin((h+1)*1.3) + 0.065*Math.sin(5*a + 1.3*h)
    col.set([toast, toast*0.92, toast*0.80],i*3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col,3))
  geo.computeVertexNormals()
  return geo
}

function makeCoating(isCoarse: boolean) {
  // A single instanced mesh gives the crumb edge real parallax in the exploded view.
  const n = isCoarse ? 145 : 210
  const geometry = new THREE.IcosahedronGeometry(1, 0)
  const material = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.91})
  const flakes = new THREE.InstancedMesh(geometry, material, n)
  const rng = createRng(13871), dummy = new THREE.Object3D(), tint = new THREE.Color()
  const palette = ['#83421c','#9c5321','#d18438','#e6a34c','#e8b972','#96532a']
  for(let i=0;i<n;i++){
    const a=rng()*Math.PI*2
    const h=rng()*1.94-0.97
    cutletPoint(a,h,1,dummy.position)
    const size = 0.014 + 0.024*rng()**1.5
    dummy.scale.set(size*(0.75+0.70*rng()), size*0.57, size*(0.7+rng()*0.68))
    dummy.rotation.set(rng()*2, a, rng()*2)
    dummy.updateMatrix()
    flakes.setMatrixAt(i,dummy.matrix)
    flakes.setColorAt(i,tint.set(palette[Math.floor(rng()*palette.length)]))
  }
  flakes.instanceMatrix.needsUpdate = true
  if(flakes.instanceColor) flakes.instanceColor.needsUpdate = true
  return flakes
}

// Build an individual romaine blade, not a flattened disk: taper at both ends,
 // cup along a curved midrib, then scallop and fold only its free outer edge.
function buildRuffledLettuce(mat: THREE.Material, phase: number, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(1, 1, 24, 28)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const t = uv.getY(i)
    const u = uv.getX(i) * 2 - 1
    const edge = Math.abs(u)
    const width = (0.024 + 0.94 * Math.pow(Math.sin(Math.PI * t), 0.64)) * (0.56 + 0.65*t)
    const curl = Math.sin(t*25 + phase + u*1.6) + 0.43*Math.sin(t*49 - phase*1.8)
    const x = 0.13 * Math.sin(t*3.2 + phase) + u*width*(1 + 0.13*edge*curl)
    const z = -0.43 + t*(radius + 0.46) + 0.055*edge*Math.cos(t*16 + phase)
    const y = 0.038*Math.sin(t*4.2 + phase) + 0.07*edge*edge +
      (0.020 + 0.12*Math.pow(edge, 1.6))*curl*Math.sin(Math.PI*t)**0.65 - 0.14*t**4
    pos.setXYZ(i, x, y, z)
  }
  // The blade extends toward +Z; reverse winding so the main lit face points up.
  const idx = geo.getIndex()!
  for (let i = 0; i < idx.count; i += 3) {
    const b = idx.getX(i + 1)
    idx.setX(i + 1, idx.getX(i + 2))
    idx.setX(i + 2, b)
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
    renderer.toneMappingExposure = 0.78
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

    // Procedural HDR-like studio environment (zero network request!)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envRT = pmrem.fromScene(roomEnv, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.38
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
    const removeCameraKeys = enableCameraKeys(container, controls)
    controls.minPolarAngle = Math.PI * 0.18
    controls.maxPolarAngle = Math.PI * 0.78
    controls.target.set(0, 0.15, 0)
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

    // Studio 3-point lighting with real soft shadows on key light
    const hemi = new THREE.HemisphereLight('#fff9ed', '#927357', 0.37)
    scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff2dd', 2.15)
    key.position.set(-3.8, 6.5, 4.2)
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

    const rim = new THREE.DirectionalLight('#ffe8c9', 1.28)
    rim.position.set(4.5, 3.8, -3.5)
    scene.add(rim)

    const fill = new THREE.DirectionalLight('#eef3ff', 0.56)
    fill.position.set(4.5, 1.0, 4)
    scene.add(fill)

    const textures: THREE.Texture[] = []
    const disposables: { dispose: () => void }[] = []

    const texSize = isCoarse ? 256 : 512
    const topBunPBR = makeBunPBR(true, texSize)
    const botBunPBR = makeBunPBR(false, texSize)
    const paneerPBR = makePaneerPBR(texSize)
    const mayoPBR = makeMayoPBR(isCoarse ? 128 : 256)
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
    const shadowGeo = new THREE.PlaneGeometry(3.55, 3.55)
    shadowGeo.rotateX(-Math.PI / 2)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat)
    shadowMesh.position.set(0.045, -1.18, -0.035)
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
    const botGeo = proofBun(new THREE.LatheGeometry(botPoints, 60), false)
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
    const mayoGeo = new THREE.TorusGeometry(1.18, 0.2, 14, 80)
    mayoGeo.rotateX(Math.PI / 2)
    const mPos = mayoGeo.attributes.position
    for (let i = 0; i < mPos.count; i++) {
      const x = mPos.getX(i)
      const z = mPos.getZ(i)
      const a = Math.atan2(z, x)
      const radius = Math.hypot(x, z)
      const crest = 0.52 + 0.19*Math.sin(3*a + 0.4) + 0.13*Math.cos(5*a - 1.1)
      const bead = (radius - 1.18) * (0.64 + crest*0.46)
      const pooling = 1.14 + 0.09*Math.sin(3*a+0.6) - 0.042*Math.cos(4*a) + bead
      const dip = (0.5 + 0.5*Math.cos(a - 1.05))**32 + 0.6*(0.5 + 0.5*Math.cos(a + 1.42))**41
      mPos.setXYZ(i, Math.cos(a)*pooling, mPos.getY(i)*0.57 + 0.036*Math.sin(a*5) - 0.10*dip, Math.sin(a)*pooling)
    }
    mayoGeo.computeVertexNormals()
    const mayoMat = new THREE.MeshPhysicalMaterial({
      map: mayoPBR.map,
      normalMap: mayoPBR.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.28,
      clearcoatRoughness: 0.18,
    })
    const mayoMesh = new THREE.Mesh(mayoGeo, mayoMat)
    mayoMesh.castShadow = true
    mayoMesh.receiveShadow = true
    const mayoCoreGeo = new THREE.CylinderGeometry(1.09, 1.09, 0.10, 42)
    const mayoCore = new THREE.Mesh(mayoCoreGeo, mayoMat)
    mayoCore.receiveShadow = true
    mayoLayer.add(mayoMesh, mayoCore)
    disposables.push(mayoGeo, mayoCoreGeo, mayoMat)

    // 3. Organic Crispy Spiced Paneer Patty
    const paneerLayer = addLayer(-0.24, -0.06)
    const pattyGeo = buildOrganicPatty()
    const pattyMat = new THREE.MeshPhysicalMaterial({
      map: paneerPBR.map,
      vertexColors: true,
      roughnessMap: paneerPBR.roughnessMap,
      normalMap: paneerPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.96,
      metalness: 0.0,
      sheen: 0.12,
      sheenColor: new THREE.Color('#ffbe78'),
    })
    const pattyMesh = new THREE.Mesh(pattyGeo, pattyMat)
    pattyMesh.rotation.y = 0.26
    pattyMesh.position.set(0.05, 0, 0.025)
    pattyMesh.castShadow = true
    pattyMesh.receiveShadow = true
    const flakes = makeCoating(isCoarse)
    pattyMesh.add(flakes)
    paneerLayer.add(pattyMesh)
    disposables.push(flakes.geometry, flakes.material, flakes)
    disposables.push(pattyGeo, pattyMat)

    // 4. Glossy Juicy Tomato Slices (3 overlapping)
    const tomatoLayer = addLayer(0.045, 0.22)
    const tomatoGeo = new THREE.CylinderGeometry(0.68, 0.7, 0.115, 42)
    const tomatoSideMat = new THREE.MeshPhysicalMaterial({
      color: '#a62912',
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.14,
    })
    const tomatoMat = new THREE.MeshPhysicalMaterial({
      map: tomatoPBR.map,
      normalMap: tomatoPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.2,
      metalness: 0.0,
      clearcoat: 0.21,
      clearcoatRoughness: 0.12,
    })
    const tomatoPositions: [number, number, number, number][] = [
      [-0.61, 0.018, 0.40, 0.10],
      [0.565, 0.0, 0.36, -0.07],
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
    const onionLayer = addLayer(0.14, 0.48)
    const onionGeo = new THREE.TorusGeometry(0.55, 0.064, 10, 42)
    onionGeo.rotateX(Math.PI / 2)
    onionGeo.scale(1.04, 0.82, 0.86)
    const onionMat = new THREE.MeshPhysicalMaterial({
      map: onionTex,
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    })
    const onionConfigs: [number, number, number, number][] = [
      [-0.44, 0.0, 0.53, 0.095],
      [0.42, 0.03, 0.485, -0.13],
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

    // 6. Overlapping, hand-folded lettuce leaves
    const lettuceLayer = addLayer(0.235, 0.74)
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
    const blades = [1.57, 1.53, 1.59, 1.50, 1.56].map((radius, i) => {
      const phase = i * 1.79 + 0.35
      const leaf = buildRuffledLettuce(lettuceMat, phase, radius)
      leaf.rotation.y = i * Math.PI * 2 / 5 + 0.25
      leaf.position.y = i * 0.012 - 0.018
      return leaf
    })
    lettuceLayer.add(...blades)
    disposables.push(...blades.map(leaf => leaf.geometry), lettuceMat)

    // 7. Glazed Top Brioche Dome Bun + Teardrop Instanced Sesame Seeds
    const topLayer = addLayer(0.315, 1.02)
    const topPoints: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.36, 0),
      new THREE.Vector2(1.45, 0.1),
      new THREE.Vector2(1.42, 0.20),
    ]
    for (let i = 1; i <= 20; i++) {
      const t = i / 20
      const angle = t * (Math.PI / 2)
      const r = Math.cos(angle) * 1.42
      const y = 0.20 + Math.sin(angle) * 0.77
      topPoints.push(new THREE.Vector2(r, y))
    }
    const topGeo = proofBun(new THREE.LatheGeometry(topPoints, 64), true)
    const topMat = new THREE.MeshPhysicalMaterial({
      color: '#edc39c',
      map: topBunPBR.map,
      roughnessMap: topBunPBR.roughnessMap,
      normalMap: topBunPBR.normalMap,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughness: 0.78,
      metalness: 0.0,
      clearcoat: 0.24,
      clearcoatRoughness: 0.44,
      sheen: 0.16,
      sheenColor: new THREE.Color('#ffd39a'),
    })
    const topMesh = new THREE.Mesh(topGeo, topMat)
    topMesh.castShadow = true
    topMesh.receiveShadow = true
    topLayer.add(topMesh)

    // Teardrop sesame seeds with natural toasted color variation
    const seedCount = isCoarse ? 72 : 94
    const seedProfile = [
      new THREE.Vector2(0, -0.056),
      new THREE.Vector2(0.022, -0.04),
      new THREE.Vector2(0.032, -0.008),
      new THREE.Vector2(0.024, 0.032),
      new THREE.Vector2(0.009, 0.052),
      new THREE.Vector2(0, 0.058),
    ]
    const seedGeo = new THREE.LatheGeometry(seedProfile, 8)
    seedGeo.rotateX(Math.PI / 2)
    seedGeo.scale(1, 0.45, 1)
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#e6bb92',
      roughness: 0.68,
      metalness: 0.02,
    })
    const seeds = new THREE.InstancedMesh(seedGeo, seedMat, seedCount)
    seeds.castShadow = false
    const dummy = new THREE.Object3D()
    const seedColor = new THREE.Color()
    const rng = createRng(707)
    const tangent = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const posVec = new THREE.Vector3()
    const normVec = new THREE.Vector3()
    const seedPalette = ['#f8e0ad', '#f0cf8f', '#e5ba72', '#fcefcd']
    for (let i = 0; i < seedCount; i++) {
      // Seed clusters are densest on the crown, with irregular gaps from hand scattering.
      const polar = Math.acos(1 - rng()*0.84)
      const azimuth = rng() * Math.PI * 2
      crownPoint(polar, azimuth, posVec)
      crownPoint(polar + 0.002, azimuth, normVec).sub(posVec)
      crownPoint(polar, azimuth + 0.002, tangent).sub(posVec)
      normVec.crossVectors(tangent, normVec).normalize()
      if (normVec.y < 0) normVec.negate()
      dummy.position.copy(posVec).addScaledVector(normVec, 0.001)
      dummy.quaternion.setFromUnitVectors(up, normVec)
      dummy.rotateY(rng() * Math.PI * 2)
      const s = 0.71 + rng() * 0.54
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

    // Synchronous resize render avoids brief blank frames on viewport jumps (skip when offscreen)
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

      const targetScale = expFactor ? 0.78 : 1
      const scaleT = reducedMotion ? 1 : 1 - Math.exp(-7 * dt)
      const nextScale = root.scale.x + (targetScale - root.scale.x) * scaleT
      root.scale.setScalar(nextScale)
      const targetRootY = expFactor ? -0.14 : Math.sin(elapsed * 1.4) * 0.045

      const rotating = !reducedMotion && !dragging
      if (rotating) {
        root.rotation.y += dt * 0.28
        root.position.y += (targetRootY - root.position.y) * scaleT
      } else {
        root.position.y += ((expFactor ? -0.14 : 0) - root.position.y) * scaleT
      }

      const shadowScale = reducedMotion
        ? expFactor ? 0.8 : 1
        : expFactor ? 0.8 : 1 - Math.sin(elapsed * 1.4) * 0.03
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
        tabIndex={0}
        aria-label="Interactive 3D Spicy Paneer Burger. Drag or use the arrow keys to rotate."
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
