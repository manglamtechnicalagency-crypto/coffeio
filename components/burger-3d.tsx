'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { mountBurgerScene } from '@/lib/burger-scene'
import { DishViewerControls } from './dish-viewer-controls'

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
    let cancelled = false
    const cleanup = mountBurgerScene(container, {
      onFail: () => {
        if (!cancelled) setFailed(true)
      },
      isExploded: () => explodedRef.current,
      requestFrameRef,
      resetViewRef,
    })
    return () => {
      cancelled = true
      cleanup()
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
      <DishViewerControls
        exploded={exploded}
        stackedLabel="Stack burger"
        onToggleExplode={() => setExploded((v) => !v)}
        onResetView={() => resetViewRef.current?.()}
      />
    </div>
  )
}
