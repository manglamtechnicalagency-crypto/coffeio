'use client'

import Image from 'next/image'
import type { MenuCategoryId } from '@/lib/menu'
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  Gift,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  dailyPerks,
  getCafeRank,
  getDailyPerk,
  getDailyTrivia,
  getLocalDayKey,
  getYesterdayKey,
  makeEntryId,
  moodQuestions,
  sipResults,
  triviaBank,
  type LeaderboardEntry,
  type SipId,
} from '@/lib/quiz'

type StoredStats = {
  streak: number
  lastTriviaDay: string | null
  lastMoodDay: string | null
  bestScore: number
  lastSip: SipId | null
  points: number
  nickname: string
  lastScratchDay: string | null
  board: LeaderboardEntry[]
}

type QuizMode = 'match' | 'trivia' | 'scratch' | 'board'

const STORAGE_KEY = 'coffeio_quiz_v2'
const LEGACY_KEY = 'coffeio_quiz_v1'
const DEFAULT_STATS: StoredStats = {
  streak: 0,
  lastTriviaDay: null,
  lastMoodDay: null,
  bestScore: 0,
  lastSip: null,
  points: 0,
  nickname: 'Bikaner Guest',
  lastScratchDay: null,
  board: [],
}

const subscribeNoop = () => () => {}

function sanitizeName(value: string): string {
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20)
  return cleaned || 'Bikaner Guest'
}

function validNonNeg(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function validDay(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

function readStats(): StoredStats {
  if (typeof window === 'undefined') return DEFAULT_STATS
  try {
    const v2 = window.localStorage.getItem(STORAGE_KEY)
    const raw = v2 || window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return DEFAULT_STATS
    const parsed = JSON.parse(raw) as Partial<StoredStats>
    const board = sortBoard(
      Array.isArray(parsed.board)
        ? parsed.board
            .filter(
              (e): e is LeaderboardEntry =>
                !!e &&
                typeof e.id === 'string' &&
                typeof e.name === 'string' &&
                typeof e.score === 'number' &&
                Number.isFinite(e.score) &&
                typeof e.total === 'number' &&
                Number.isFinite(e.total) &&
                e.total > 0 &&
                e.score >= 0 &&
                e.score <= e.total &&
                typeof e.streak === 'number' &&
                Number.isFinite(e.streak) &&
                e.streak >= 0 &&
                validDay(e.day) !== null
            )
            .map((e) => ({ ...e, name: sanitizeName(e.name) }))
        : []
    )
    const next: StoredStats = {
      streak: validNonNeg(parsed.streak),
      lastTriviaDay: validDay(parsed.lastTriviaDay),
      lastMoodDay: validDay(parsed.lastMoodDay),
      bestScore: validNonNeg(parsed.bestScore),
      lastSip: parsed.lastSip && parsed.lastSip in sipResults ? parsed.lastSip : null,
      points: validNonNeg(parsed.points),
      nickname: typeof parsed.nickname === 'string' ? sanitizeName(parsed.nickname) : 'Bikaner Guest',
      lastScratchDay: validDay(parsed.lastScratchDay),
      board,
    }
    if (!v2) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        window.localStorage.removeItem(LEGACY_KEY)
      } catch {
        // Keep parsed v1 stats in memory even if migration write fails.
      }
    }
    return next
  } catch {
    return DEFAULT_STATS
  }
}

function writeStats(next: StoredStats): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

function resolveSip(answers: (number | null)[]): SipId {
  const tally: Record<SipId, number> = { latte: 0, flat: 0, matcha: 0 }
  moodQuestions.forEach((q, idx) => {
    const chosen = answers[idx]
    if (chosen === null || chosen === undefined) return
    const opt = q.options[chosen]
    if (!opt) return
    tally.latte += opt.scores.latte
    tally.flat += opt.scores.flat
    tally.matcha += opt.scores.matcha
  })
  const order: SipId[] = ['latte', 'flat', 'matcha']
  return order.reduce((best, id) => (tally[id] > tally[best] ? id : best), 'latte')
}

function sortBoard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || b.streak - a.streak || b.day.localeCompare(a.day))
    .slice(0, 5)
}

function ScratchCanvas({
  revealed,
  onReveal,
}: {
  revealed: boolean
  onReveal: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const cellsHit = useRef<Set<string>>(new Set())
  const lastSize = useRef<{w: number; h: number; dpr: number} | null>(null)

  useEffect(() => {
    if (revealed) return
    const canvas = canvasRef.current
    if (!canvas) return
    const paint = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const prev = lastSize.current
      if (prev && Math.abs(prev.w - rect.width) < 1 && Math.abs(prev.h - rect.height) < 1 && prev.dpr === dpr) return
      lastSize.current = { w: rect.width, h: rect.height, dpr }
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'

      const w = rect.width
      const h = rect.height
      const grad = ctx.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#322017')
      grad.addColorStop(0.55, '#5b3926')
      grad.addColorStop(1, '#322017')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      ctx.fillStyle = '#fff6e822'
      for (let i = 0; i < 42; i++) {
        ctx.beginPath()
        ctx.arc((i * 73) % w, (i * 41) % h, (i % 3) + 1.5, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = '#fff6e8'
      ctx.font = `700 ${Math.max(17, Math.min(24, w * 0.048))}px system-ui, -apple-system, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('Scratch to reveal today’s perk', w / 2, h / 2 - 12)
      ctx.font = `500 ${Math.max(13, Math.min(15, w * 0.032))}px system-ui, -apple-system, sans-serif`
      ctx.fillStyle = '#ffdfbe'
      ctx.fillText('Drag here with mouse or finger', w / 2, h / 2 + 18)
      cellsHit.current.clear()
    }

    paint()
    const ro = new ResizeObserver(paint)
    ro.observe(canvas)

    const cancelDraw = () => {
      drawing.current = false
    }
    window.addEventListener('blur', cancelDraw)
    document.addEventListener('visibilitychange', cancelDraw)
    return () => {
      ro.disconnect()
      window.removeEventListener('blur', cancelDraw)
      document.removeEventListener('visibilitychange', cancelDraw)
    }
  }, [revealed])

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current
    if (!canvas || revealed) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const x = clientX - rect.left
    const y = clientY - rect.top
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(x, y, 28, 0, Math.PI * 2)
    ctx.fill()

    // Track distinct grid cells so clicking 1 pixel repeatedly cannot unlock the card.
    const cellX = Math.floor((x / rect.width) * 10)
    const cellY = Math.floor((y / rect.height) * 5)
    cellsHit.current.add(`${cellX}:${cellY}`)
    if (cellsHit.current.size >= 12) {
      onReveal()
    }
  }

  if (revealed) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="scratch-canvas"
      onPointerDown={(e) => {
        drawing.current = true
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Ignore unsupported pointer capture environments.
        }
        scratchAt(e.clientX, e.clientY)
      }}
      onPointerMove={(e) => {
        if (!drawing.current) return
        scratchAt(e.clientX, e.clientY)
      }}
      onPointerUp={() => {
        drawing.current = false
      }}
      onPointerCancel={() => {
        drawing.current = false
      }}
      onLostPointerCapture={() => {
        drawing.current = false
      }}
    />
  )
}

export const CafeQuiz = memo(function CafeQuiz({
  onOpenMenuCategory,
}: {
  onOpenMenuCategory: (category: MenuCategoryId) => void
}) {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
  const [mode, setMode] = useState<QuizMode>('match')

  // Focus refs for accessible step/result transitions
  const moodPromptRef = useRef<HTMLLegendElement>(null)
  const moodResultRef = useRef<HTMLHeadingElement>(null)
  const triviaPromptRef = useRef<HTMLLegendElement>(null)
  const triviaNextRef = useRef<HTMLButtonElement>(null)
  const triviaResultRef = useRef<HTMLHeadingElement>(null)
  const scratchCopyRef = useRef<HTMLButtonElement>(null)
  const emptyCtaRef = useRef<HTMLButtonElement>(null)
  const savedNoteRef = useRef<HTMLParagraphElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  // Mood matcher state
  const [moodStep, setMoodStep] = useState(0)
  const [moodAnswers, setMoodAnswers] = useState<(number | null)[]>([null, null, null])
  const [sipResult, setSipResult] = useState<SipId | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Daily trivia state
  const [triviaStep, setTriviaStep] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [triviaDone, setTriviaDone] = useState(false)
  const [triviaEarnedToday, setTriviaEarnedToday] = useState(0)
  const [moodEarnedToday, setMoodEarnedToday] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [draftName, setDraftName] = useState('')
  const [savedToBoard, setSavedToBoard] = useState(false)

  // Sync trigger for storage events and midnight rollover
  const [storageVersion, setStorageVersion] = useState(0)
  const [sessionStats, setSessionStats] = useState<StoredStats | null>(null)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [triviaDay, setTriviaDay] = useState(() => (isClient ? getLocalDayKey() : ''))

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY || e.key === LEGACY_KEY) {
        setStorageVersion((v) => v + 1)
      }
    }
    window.addEventListener('storage', onStorage)

    // Schedule refresh just after local midnight so streak & daily trivia roll over
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2)
    const timer = window.setTimeout(() => setStorageVersion((v) => v + 1), Math.max(1000, nextMidnight.getTime() - now.getTime()))

    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearTimeout(timer)
    }
  }, [storageVersion])

  const today = isClient ? getLocalDayKey() : ''
  const yesterday = isClient ? getYesterdayKey() : ''
  const storageUnavailable = useMemo(() => {
    if (!isClient) return false
    try {
      const k = '__coffeio_probe__'
      window.localStorage.setItem(k, '1')
      window.localStorage.removeItem(k)
      return false
    } catch {
      return true
    }
  }, [isClient])

  useEffect(() => {
    if (!isClient || triviaDay === today) return
    queueMicrotask(() => {
      const rolledOver = triviaDay !== ''
      setTriviaDay(today)
      if (!rolledOver) return
      setTriviaStep(0)
      setSelectedOption(null)
      setScore(0)
      setTriviaDone(false)
      setSavedToBoard(false)
      setTriviaEarnedToday(0)
    })
  }, [isClient, today, triviaDay])

  const questions = useMemo(() => (isClient ? getDailyTrivia(today) : triviaBank.slice(0, 3)), [isClient, today])
  const dailyPerk = useMemo(() => (isClient ? getDailyPerk(today) : dailyPerks[0]), [isClient, today])

  const stats: StoredStats = useMemo(() => {
    void storageVersion
    if (!isClient) return DEFAULT_STATS
    const saved = sessionStats ?? readStats()
    const activeStreak =
      saved.lastTriviaDay === today || saved.lastTriviaDay === yesterday ? saved.streak : 0
    return { ...saved, streak: activeStreak }
  }, [isClient, sessionStats, storageVersion, today, yesterday])

  const scratchRevealed = isClient && stats.lastScratchDay === today
  const rank = getCafeRank(stats.points)

  function focusSoon(ref: { current: HTMLElement | null }) {
    // Result headings and replay prompts mount after the click handler returns.
    requestAnimationFrame(() => ref.current?.focus())
  }

  function saveStats(updated: StoredStats) {
    setSessionStats(writeStats(updated) ? null : updated)
    setStorageVersion((v) => v + 1)
  }

  function pickMoodOption(optIdx: number) {
    const next = [...moodAnswers]
    next[moodStep] = optIdx
    setMoodAnswers(next)
    setCopiedKey(null)

    if (moodStep < moodQuestions.length - 1) {
      const nextStep = moodStep + 1
      setMoodStep(nextStep)
      setFeedback(`Question ${nextStep + 1} of ${moodQuestions.length}: ${moodQuestions[nextStep].prompt}`)
      focusSoon(moodPromptRef)
      return
    }
    const winner = resolveSip(next)
    const currentDay = getLocalDayKey()
    const canEarn = stats.lastMoodDay !== currentDay
    const earned = canEarn ? 10 : 0
    setMoodEarnedToday(earned)
    setSipResult(winner)
    saveStats({
      ...stats,
      lastSip: winner,
      lastMoodDay: currentDay,
      points: stats.points + earned,
    })
    setFeedback(
      `Your Coffeio sip is ${sipResults[winner].title}.${earned ? ' Plus 10 points!' : ''}`
    )
    focusSoon(moodResultRef)
  }

  function resetMood() {
    setMoodStep(0)
    setMoodAnswers([null, null, null])
    setSipResult(null)
    setCopiedKey(null)
    setFeedback(`Question 1 of ${moodQuestions.length}: ${moodQuestions[0].prompt}`)
    focusSoon(moodPromptRef)
  }

  async function copyText(key: string, text: string, msg: string) {
    let ok = false
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        ta.setSelectionRange(0, text.length)
        ok = document.execCommand('copy')
        document.body.removeChild(ta)
        prevFocus?.focus()
      }
    } catch {
      ok = false
    }
    if (!ok) {
      setCopyError('Could not copy automatically. Please copy manually.')
      setFeedback('Could not copy automatically.')
      return
    }
    setCopyError(null)
    setCopiedKey(key)
    setFeedback(msg)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 2500)
  }

  function answerTrivia(optIdx: number) {
    if (selectedOption !== null) return
    const q = questions[triviaStep]
    if (!q) return
    setSelectedOption(optIdx)
    const correct = optIdx === q.answer
    if (correct) {
      setScore((s) => s + 1)
      setFeedback(`Correct! ${q.fact}`)
    } else {
      setFeedback(`Not quite. ${q.fact}`)
    }
    focusSoon(triviaNextRef)
  }

  function nextTrivia() {
    if (triviaStep < questions.length - 1) {
      const nextStep = triviaStep + 1
      setTriviaStep(nextStep)
      setSelectedOption(null)
      setFeedback(`Question ${nextStep + 1} of ${questions.length}: ${questions[nextStep].prompt}`)
      focusSoon(triviaPromptRef)
      return
    }
    setTriviaDone(true)
    setSavedToBoard(false)
    setDraftName(stats.nickname)
    const currentDay = getLocalDayKey()
    const prevDay = getYesterdayKey()
    const firstToday = stats.lastTriviaDay !== currentDay
    const nextStreak = firstToday
      ? stats.lastTriviaDay === prevDay
        ? stats.streak + 1
        : 1
      : stats.streak
    const earned = firstToday ? score * 15 + 10 : 0
    setTriviaEarnedToday(earned)
    const nextBest = Math.max(stats.bestScore, score)
    saveStats({
      ...stats,
      streak: nextStreak,
      lastTriviaDay: currentDay,
      bestScore: nextBest,
      points: stats.points + earned,
    })
    setFeedback(
      `Quiz complete. You scored ${score} out of ${questions.length}${earned ? ` and earned ${earned} points` : ' (daily points already claimed today)'}.`
    )
    focusSoon(triviaResultRef)
  }

  function saveScoreToBoard() {
    const cleanName = sanitizeName(draftName)
    const currentDay = getLocalDayKey()
    const fresh = sessionStats ?? readStats()
    const entry: LeaderboardEntry = {
      id: makeEntryId(currentDay),
      name: cleanName,
      score,
      total: questions.length,
      streak: stats.streak,
      day: currentDay,
    }
    const nextBoard = sortBoard([...fresh.board, entry])
    saveStats({ ...fresh, nickname: cleanName, board: nextBoard })
    setSavedToBoard(true)
    setFeedback(`Saved ${cleanName} to the leaderboard.`)
    focusSoon(savedNoteRef)
  }

  function clearBoard() {
    const fresh = sessionStats ?? readStats()
    saveStats({ ...fresh, board: [] })
    setFeedback('Leaderboard cleared on this device.')
    focusSoon(emptyCtaRef)
  }

  function replayTrivia() {
    setTriviaStep(0)
    setSelectedOption(null)
    setScore(0)
    setTriviaDone(false)
    setSavedToBoard(false)
    setTriviaEarnedToday(0)
    setFeedback(`Question 1 of ${questions.length}: ${questions[0].prompt}`)
    focusSoon(triviaPromptRef)
  }

  function revealDailyScratch() {
    const currentDay = getLocalDayKey()
    const fresh = sessionStats ?? readStats()
    if (fresh.lastScratchDay === currentDay) return
    saveStats({
      ...fresh,
      lastScratchDay: currentDay,
      points: fresh.points + 15,
    })
    setFeedback(`Daily perk unlocked: ${dailyPerk.title}. Code ${dailyPerk.code}. Plus 15 points!`)
    focusSoon(scratchCopyRef)
  }

  const currentMood = moodQuestions[moodStep]
  const currentTrivia = questions[triviaStep]
  const matched = sipResult ? sipResults[sipResult] : null
  const savedSip = stats.lastSip ? sipResults[stats.lastSip] : null

  return (
    <section id="quiz" className="quiz section-pad" aria-labelledby="quiz-title">
      <div className="quiz-header">
        <div className="quiz-intro">
          <h2 id="quiz-title">
            Sip <em>quiz</em>
          </h2>
          <p className="quiz-sub">
            Match your cup, play today’s rotating café trivia ({triviaBank.length} questions), scratch a daily perk, and climb your local leaderboard.
          </p>
          <div className="quiz-badges">
            <span className="quiz-badge">
              <Trophy size={15} aria-hidden /> {rank.label}
              {stats.points > 0 ? ` · ${stats.points} pts` : ''}
            </span>
            {stats.streak > 0 && (
              <span className="quiz-badge">
                <Flame size={15} aria-hidden /> {stats.streak}-day streak
              </span>
            )}
            {savedSip && !sipResult && (
              <span className="quiz-badge">
                <Sparkles size={15} aria-hidden /> Last match: {savedSip.title}
              </span>
            )}
          </div>
          {rank.nextAt && (
            <p className="quiz-rank-hint">
              {Math.max(0, rank.nextAt - stats.points)} pts to next café rank
            </p>
          )}
        </div>
      </div>

      <div className="quiz-card">
        {(sessionStats || storageUnavailable) && <p role="status">Storage is unavailable. Progress lasts until you reload this page.</p>}
        {copyError && <p role="alert" className="text-sm font-medium mb-3">{copyError}</p>}
        <Tabs
          value={mode}
          onValueChange={(v) => {
            if (v === 'trivia' || v === 'scratch' || v === 'board') setMode(v)
            else setMode('match')
          }}
          className="gap-6"
        >
          <TabsList aria-label="Quiz modes" className="quiz-tablist">
            <TabsTrigger value="match">Find your sip</TabsTrigger>
            <TabsTrigger value="trivia">Daily trivia</TabsTrigger>
            <TabsTrigger value="scratch">Daily scratch</TabsTrigger>
            <TabsTrigger value="board">Leaderboard</TabsTrigger>
          </TabsList>

          <TabsContent value="match">
            {!matched ? (
              <div>
                <div className="quiz-progress">
                  <span>
                    Question {moodStep + 1} of {moodQuestions.length}
                  </span>
                  <div className="quiz-dots" aria-hidden="true">
                    {moodQuestions.map((q, i) => (
                      <span
                        key={q.id}
                        className={i <= moodStep ? 'is-active' : undefined}
                      />
                    ))}
                  </div>
                </div>
                <fieldset>
                  <legend ref={moodPromptRef} tabIndex={-1} className="quiz-prompt outline-none">
                    {currentMood.prompt}
                  </legend>
                  <div className="quiz-options">
                    {currentMood.options.map((opt, idx) => (
                      <button
                        key={opt.label}
                        type="button"
                        className="quiz-option"
                        onClick={() => pickMoodOption(idx)}
                      >
                        <span className="quiz-option-label">{opt.label}</span>
                        <span className="quiz-option-hint">{opt.hint}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                {moodStep > 0 && (
                  <button
                    type="button"
                    className="quiz-back"
                    onClick={() => {
                      setMoodStep(moodStep - 1)
                      focusSoon(moodPromptRef)
                    }}
                  >
                    Back to previous question
                  </button>
                )}
              </div>
            ) : (
              <div className="quiz-result" style={{ backgroundColor: matched.color }}>
                <div className="quiz-result-media">
                  <Image
                    src={matched.image}
                    alt={matched.alt}
                    width={420}
                    height={420}
                    className="quiz-result-img"
                  />
                </div>
                <div className="quiz-result-copy">
                  <p className="quiz-kicker">
                    {matched.vibe}
                    {moodEarnedToday > 0 ? ` · +${moodEarnedToday} pts` : ' · Daily bonus claimed'}
                  </p>
                  <h3 ref={moodResultRef} tabIndex={-1} className="outline-none">
                    {matched.title}
                  </h3>
                  <p className="quiz-result-tag">{matched.tagline}</p>
                  <p className="quiz-result-desc">{matched.description}</p>
                  <p className="quiz-pairing">
                    <strong>Best pairing:</strong> {matched.pairing}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-5">
                    <Button asChild>
                      <a href="#menu" onClick={() => onOpenMenuCategory(matched.category)}>
                        See on menu <ArrowRight aria-hidden />
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        copyText(
                          'match',
                          `My Coffeio sip match: ${matched.title} (${matched.vibe}) paired with ${matched.pairing}! Find yours at https://coffeio.pages.dev/#quiz`,
                          'Match copied to clipboard.'
                        )
                      }
                    >
                      {copiedKey === 'match' ? <Check aria-hidden /> : <Copy aria-hidden />}
                      {copiedKey === 'match' ? 'Copied!' : 'Share match'}
                    </Button>
                    <Button variant="ghost" onClick={resetMood}>
                      <RotateCcw aria-hidden /> Retake
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="trivia">
            {!triviaDone && currentTrivia ? (
              <div>
                <div className="quiz-progress">
                  <span>
                    Question {triviaStep + 1} of {questions.length}
                  </span>
                  <span className="font-semibold">Score: {score}</span>
                </div>
                <fieldset>
                  <legend ref={triviaPromptRef} tabIndex={-1} className="quiz-prompt outline-none">
                    {currentTrivia.prompt}
                  </legend>
                  <div className="quiz-options">
                    {currentTrivia.options.map((opt, idx) => {
                      const isChosen = selectedOption === idx
                      const isRight = idx === currentTrivia.answer
                      const reveal = selectedOption !== null
                      let stateClass = ''
                      if (reveal && isRight) stateClass = 'is-correct'
                      else if (reveal && isChosen && !isRight) stateClass = 'is-wrong'
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`quiz-option quiz-option-row ${stateClass}`}
                          disabled={reveal}
                          onClick={() => answerTrivia(idx)}
                        >
                          <span className="quiz-option-label">{opt}</span>
                          {reveal && isRight && (
                            <>
                              <Check size={18} className="shrink-0" aria-hidden />
                              <span className="sr-only"> (correct answer)</span>
                            </>
                          )}
                          {reveal && isChosen && !isRight && (
                            <>
                              <X size={18} className="shrink-0" aria-hidden />
                              <span className="sr-only"> (your wrong answer)</span>
                            </>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
                {selectedOption !== null && (
                  <div className="quiz-feedback-box">
                    <p>
                      <strong>
                        {selectedOption === currentTrivia.answer ? 'Nice! ' : 'Good try! '}
                      </strong>
                      {currentTrivia.fact}
                    </p>
                    <Button ref={triviaNextRef} onClick={nextTrivia} className="mt-4">
                      {triviaStep < questions.length - 1 ? 'Next question' : 'See score'}{' '}
                      <ArrowRight aria-hidden />
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="quiz-result quiz-trivia-end">
                <div className="quiz-result-copy">
                  <p className="quiz-kicker">
                    Today’s trivia done
                    {triviaEarnedToday > 0 ? ` · +${triviaEarnedToday} pts` : ' · Daily bonus claimed'}
                  </p>
                  <h3 ref={triviaResultRef} tabIndex={-1} className="outline-none">
                    {score}/{questions.length}{' '}
                    {score === questions.length
                      ? '— Barista level!'
                      : score >= Math.max(1, questions.length - 1)
                        ? '— Almost a regular!'
                        : '— Time for a visit!'}
                  </h3>
                  <p className="quiz-result-desc">
                    Play again for practice, or come back tomorrow for a fresh set of {questions.length} from our {triviaBank.length}-question café bank.
                    {stats.streak > 0 ? ` You are on a ${stats.streak}-day streak.` : ''}
                  </p>
                  {!savedToBoard ? (
                    <form
                      className="quiz-save-form"
                      onSubmit={(e) => {
                        e.preventDefault()
                        saveScoreToBoard()
                      }}
                    >
                      <label htmlFor="quiz-nickname" className="sr-only">
                        Your name for the leaderboard
                      </label>
                      <input
                        id="quiz-nickname"
                        type="text"
                        maxLength={20}
                        placeholder="Your name (e.g. Aarav)"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="quiz-input"
                      />
                      <Button type="submit">
                        <Trophy aria-hidden /> Save to board
                      </Button>
                    </form>
                  ) : (
                    <p ref={savedNoteRef} tabIndex={-1} className="quiz-pairing mt-3 outline-none">
                      <Check size={16} className="inline mr-1" aria-hidden />
                      Saved to your leaderboard!
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 mt-5">
                    <Button variant="outline" onClick={replayTrivia}>
                      <RotateCcw aria-hidden /> Play again
                    </Button>
                    <Button variant="outline" onClick={() => setMode('board')}>
                      View leaderboard <ArrowRight aria-hidden />
                    </Button>
                    <Button variant="outline" onClick={() => setMode('scratch')}>
                      <Gift aria-hidden /> Daily scratch
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="scratch">
            <div className="quiz-scratch-wrap">
              <div className="quiz-progress">
                <span>Daily Café Scratch Card</span>
                <span className="font-semibold">
                  {scratchRevealed ? 'Unlocked today' : '1 scratch left today'}
                </span>
              </div>
              <div
                className="scratch-card"
                style={{ backgroundColor: dailyPerk.color }}
              >
                <div className="scratch-reward" aria-hidden={!scratchRevealed}>
                  <p className="quiz-kicker">Today’s café pick · +15 pts</p>
                  <h3>{dailyPerk.title}</h3>
                  <p className="scratch-code">{dailyPerk.code}</p>
                  <p className="quiz-result-desc mx-auto">{dailyPerk.note}</p>
                </div>
                <ScratchCanvas revealed={scratchRevealed} onReveal={revealDailyScratch} />
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-4">
                {!scratchRevealed ? (
                  <Button onClick={revealDailyScratch}>
                    <Gift aria-hidden /> Reveal today’s perk
                  </Button>
                ) : (
                  <>
                    <Button
                      ref={scratchCopyRef}
                      onClick={() =>
                        copyText(
                          'perk',
                          `${dailyPerk.title} (${dailyPerk.code}) from Coffeio Sip Quiz — https://coffeio.pages.dev/#quiz`,
                          'Perk code copied to clipboard.'
                        )
                      }
                    >
                      {copiedKey === 'perk' ? <Check aria-hidden /> : <Copy aria-hidden />}
                      {copiedKey === 'perk' ? 'Copied!' : 'Copy code'}
                    </Button>
                    <span className="text-sm font-medium opacity-80">
                      New scratch card unlocks tomorrow.
                    </span>
                  </>
                )}
              </div>
              <p className="quiz-disclaimer">
                Preview fun perk card — confirm active in-store offers with the Coffeio counter.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="board">
            <div>
              <div className="quiz-progress">
                <span>Top runs on this device</span>
                <span className="font-semibold">
                  Best: {stats.bestScore}/{questions.length} · {stats.points} pts
                </span>
              </div>

              <div className="quiz-rank-card">
                <Trophy size={22} aria-hidden />
                <div>
                  <p className="font-bold text-base leading-tight">
                    Rank: {rank.label}
                  </p>
                  <p className="text-sm opacity-80">
                    {rank.nextAt
                      ? `Earn ${Math.max(0, rank.nextAt - stats.points)} more pts to reach the next tier.`
                      : 'Top café rank unlocked!'}
                  </p>
                </div>
              </div>

              {stats.board.length > 0 ? (
                <ol className="quiz-board-list">
                  {stats.board.map((entry, idx) => (
                    <li key={entry.id} className="quiz-board-row">
                      <span className="quiz-board-pos">#{idx + 1}</span>
                      <div className="quiz-board-name">
                        <strong>{entry.name}</strong>
                        <span>{entry.day}</span>
                      </div>
                      <span className="quiz-board-score">
                        {entry.score}/{entry.total}
                      </span>
                      <span className="quiz-board-streak">
                        <Flame size={14} aria-hidden /> {entry.streak}d
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="quiz-board-empty">
                  <p>No scores saved yet. Finish a round of Daily trivia to claim #1!</p>
                  <Button ref={emptyCtaRef} onClick={() => setMode('trivia')} className="mt-3">
                    Play Daily trivia <ArrowRight aria-hidden />
                  </Button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-5">
                <Button
                  variant="outline"
                  onClick={() =>
                    copyText(
                      'board',
                      `My Coffeio Café rank is ${rank.label} (${stats.points} pts, best ${stats.bestScore}/${questions.length}, ${stats.streak}-day streak)! Try beating me at https://coffeio.pages.dev/#quiz`,
                      'Challenge message copied!'
                    )
                  }
                >
                  {copiedKey === 'board' ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copiedKey === 'board' ? 'Copied!' : 'Challenge a friend'}
                </Button>
                {stats.board.length > 0 && (
                  <Button variant="outline" onClick={clearBoard}>
                    <Trash2 aria-hidden /> Clear board
                  </Button>
                )}
              </div>
              <p className="quiz-disclaimer">
                Scores are stored privately on this device (no account required).
              </p>
            </div>
          </TabsContent>
        </Tabs>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {feedback}
        </span>
      </div>
    </section>
  )
})
