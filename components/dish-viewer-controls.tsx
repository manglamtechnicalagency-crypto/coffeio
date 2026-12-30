'use client'

import { Layers, RotateCcw } from 'lucide-react'

export function DishViewerControls({
  exploded,
  onToggleExplode,
  onResetView,
  stackedLabel,
}: {
  exploded: boolean
  onToggleExplode: () => void
  onResetView: () => void
  stackedLabel: string
}) {
  return (
    <div className="burger-3d-controls">
      <span className="burger-3d-hint">Drag to spin 3D</span>
      <button
        type="button"
        className="burger-3d-btn"
        aria-pressed={exploded}
        onClick={onToggleExplode}
      >
        <Layers size={14} aria-hidden />
        {exploded ? stackedLabel : 'Explode layers'}
      </button>
      <button
        type="button"
        className="burger-3d-btn"
        aria-label="Reset 3D camera view"
        onClick={onResetView}
      >
        <RotateCcw size={14} aria-hidden />
      </button>
    </div>
  )
}
