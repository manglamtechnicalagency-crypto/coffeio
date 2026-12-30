'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'

const HOLD_MS = 1800
const EXIT_MS = 460

const STAGES = [
  { atMs: 0, label: 'Grinding fresh beans…' },
  { atMs: 600, label: 'Pulling the espresso…' },
  { atMs: 1220, label: 'Pouring your cup.' },
] as const

type Phase = 'loading' | 'exiting' | 'done'

export function IntroLoader({
  onReady,
  onDone,
}: {
  onReady: () => void
  onDone?: () => void
}) {
  const [phase, setPhase] = useState<Phase>('loading')
  const [stageIdx, setStageIdx] = useState(0)
  const startedRef = useRef(false)
  const finishingRef = useRef(false)
  const onReadyRef = useRef(onReady)
  const onDoneRef = useRef(onDone)
  const timersRef = useRef<number[]>([])
  const unlockListenersRef = useRef<(() => void) | null>(null)
  const pctRef = useRef<HTMLParagraphElement>(null)

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }, [])

  useEffect(() => {
    onReadyRef.current = onReady
    onDoneRef.current = onDone
  }, [onReady, onDone])

  const finishImmediate = useCallback(() => {
    if (finishingRef.current) return
    finishingRef.current = true
    unlockListenersRef.current?.()
    clearAllTimers()
    document.documentElement.classList.remove('is-loading')
    document.documentElement.classList.add('skip-loader')
    setPhase('done')
    onReadyRef.current()
    onDoneRef.current?.()
  }, [clearAllTimers])

  const startExit = useCallback(() => {
    if (finishingRef.current) return
    finishingRef.current = true
    unlockListenersRef.current?.()
    clearAllTimers()
    if (pctRef.current) pctRef.current.textContent = '100%'
    document.documentElement.classList.remove('is-loading')
    if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: 'instant' })
    setPhase('exiting')
    onReadyRef.current()
    const exitId = window.setTimeout(() => {
      setPhase('done')
      onDoneRef.current?.()
    }, EXIT_MS)
    timersRef.current.push(exitId)
  }, [clearAllTimers])

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const root = document.documentElement
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hash = window.location.hash
    const shouldSkip =
      root.classList.contains('skip-loader') ||
      reducedQuery.matches ||
      (hash !== '' && hash !== '#drinks')

    if (shouldSkip) {
      queueMicrotask(finishImmediate)
      return
    }

    root.classList.add('is-loading')
    if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: 'instant' })

    const preventScroll = (e: Event) => {
      if (e.cancelable) e.preventDefault()
    }
    const clampScroll = () => {
      if (!finishingRef.current && window.scrollY !== 0) {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    }
    const preventScrollKeys = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        const target = e.target as HTMLElement | null
        if (target?.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return
        e.preventDefault()
      }
    }
    const removeScrollLocks = () => {
      window.removeEventListener('wheel', preventScroll)
      window.removeEventListener('touchmove', preventScroll)
      window.removeEventListener('keydown', preventScrollKeys)
      window.removeEventListener('scroll', clampScroll)
    }
    unlockListenersRef.current = removeScrollLocks

    window.addEventListener('wheel', preventScroll, { passive: false })
    window.addEventListener('touchmove', preventScroll, { passive: false })
    window.addEventListener('keydown', preventScrollKeys)
    window.addEventListener('scroll', clampScroll, { passive: true })

    const onReducedChange = (e: MediaQueryListEvent) => {
      if (e.matches) finishImmediate()
    }
    reducedQuery.addEventListener('change', onReducedChange)

    // Schedule lightweight caption updates (no per-frame React re-renders).
    const stage1Id = window.setTimeout(() => {
      if (!finishingRef.current) setStageIdx(1)
    }, STAGES[1].atMs)
    const stage2Id = window.setTimeout(() => {
      if (!finishingRef.current) setStageIdx(2)
    }, STAGES[2].atMs)

    // Lightweight percentage counter (~15fps DOM text update while CSS drives smooth 60fps fill).
    const start = performance.now()
    const pctInterval = window.setInterval(() => {
      if (finishingRef.current || !pctRef.current) return
      const t = Math.min(1, (performance.now() - start) / HOLD_MS)
      const eased = 1 - Math.pow(1 - t, 2.4)
      pctRef.current.textContent = `${String(Math.min(100, Math.round(eased * 100))).padStart(2, '0')}%`
    }, 65)

    // Guaranteed exit timer decoupled from rAF/hydration stalls.
    const exitTimerId = window.setTimeout(startExit, HOLD_MS)
    timersRef.current.push(stage1Id, stage2Id, exitTimerId)

    return () => {
      window.clearInterval(pctInterval)
      window.clearTimeout(stage1Id)
      window.clearTimeout(stage2Id)
      window.clearTimeout(exitTimerId)
      removeScrollLocks()
      reducedQuery.removeEventListener('change', onReducedChange)
      clearAllTimers()
      root.classList.remove('is-loading')
    }
  }, [clearAllTimers, finishImmediate, startExit])

  if (phase === 'done') return null

  const isExiting = phase === 'exiting'

  return (
    <div
      className={`intro-loader${isExiting ? ' is-exiting' : ''}`}
      role={isExiting ? undefined : 'dialog'}
      aria-modal={isExiting ? undefined : true}
      aria-label={isExiting ? undefined : 'Loading Coffeio'}
      aria-busy={phase === 'loading'}
      aria-hidden={isExiting ? true : undefined}
    >
      <div className="intro-loader-bar" aria-hidden="true">
        <span />
      </div>

      <div className="intro-loader-inner">
        <p className="intro-loader-kicker">JNV Colony · Bikaner</p>

        <div className="intro-loader-logo">
          <Image
            src="/images/coffeio-logo.webp"
            width={400}
            height={229}
            alt="Coffeio"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            draggable={false}
          />
        </div>

        <div className="intro-loader-cup-wrap" aria-hidden="true">
          <div className="intro-loader-steam">
            <span />
            <span />
            <span />
          </div>
          <svg className="intro-loader-cup" viewBox="0 0 120 88" fill="none">
            <defs>
              <clipPath id="loader-cup-clip">
                <path d="M18 16H86L80 62C78.4 71.5 70.5 78 61 78H43C33.5 78 25.6 71.5 24 62L18 16Z" />
              </clipPath>
              <linearGradient id="loader-coffee-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c97b36" />
                <stop offset="35%" stopColor="#6e3113" />
                <stop offset="100%" stopColor="#322017" />
              </linearGradient>
            </defs>
            <path
              d="M84 26H94C102.5 26 108 32 108 40C108 48 102.5 54 94 54H81"
              stroke="#322017"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <g clipPath="url(#loader-cup-clip)">
              <g className="intro-loader-liquid">
                <rect x="14" y="18" width="76" height="64" fill="url(#loader-coffee-grad)" />
                <ellipse cx="52" cy="18" rx="38" ry="4.5" fill="#e6a96b" />
              </g>
            </g>
            <path
              d="M18 16H86L80 62C78.4 71.5 70.5 78 61 78H43C33.5 78 25.6 71.5 24 62L18 16Z"
              stroke="#322017"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 83H92"
              stroke="#322017"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="intro-loader-status">
          <p className="intro-loader-label" aria-live="polite">
            {STAGES[stageIdx].label}
          </p>
          <p ref={pctRef} className="intro-loader-pct" aria-hidden="true">
            10%
          </p>
        </div>

        <div className="intro-loader-track" aria-hidden="true">
          <span />
        </div>
      </div>

      <button
        type="button"
        className="intro-loader-skip"
        onClick={startExit}
        disabled={phase !== 'loading'}
      >
        Skip intro
      </button>
    </div>
  )
}
