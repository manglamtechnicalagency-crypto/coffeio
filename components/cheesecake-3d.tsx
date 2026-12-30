'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { mountCheesecakeScene } from '@/lib/cheesecake-scene'
import { DishViewerControls } from './dish-viewer-controls'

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
    let cancelled = false
    const cleanup = mountCheesecakeScene(container, {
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
      <DishViewerControls
        exploded={exploded}
        stackedLabel="Stack slice"
        onToggleExplode={() => setExploded((v) => !v)}
        onResetView={() => resetViewRef.current?.()}
      />
    </div>
  )
}
