'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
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

export type StoredStats = {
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

export type QuizMode = 'match' | 'trivia' | 'scratch' | 'board'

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

function sortBoard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || b.streak - a.streak || b.day.localeCompare(a.day))
    .slice(0, 5)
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
                validDay(e.day) !== null,
            )
            .map((e) => ({ ...e, name: sanitizeName(e.name) }))
        : [],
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

export function useCafeQuiz() {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )
  const [mode, setMode] = useState<QuizMode>('match')

  const moodPromptRef = useRef<HTMLLegendElement>(null)
  const moodResultRef = useRef<HTMLHeadingElement>(null)
  const triviaPromptRef = useRef<HTMLLegendElement>(null)
  const triviaNextRef = useRef<HTMLButtonElement>(null)
  const triviaResultRef = useRef<HTMLHeadingElement>(null)
  const scratchCopyRef = useRef<HTMLButtonElement>(null)
  const emptyCtaRef = useRef<HTMLButtonElement>(null)
  const savedNoteRef = useRef<HTMLParagraphElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  const [moodStep, setMoodStep] = useState(0)
  const [moodAnswers, setMoodAnswers] = useState<(number | null)[]>([null, null, null])
  const [sipResult, setSipResult] = useState<SipId | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const [triviaStep, setTriviaStep] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [triviaDone, setTriviaDone] = useState(false)
  const [triviaEarnedToday, setTriviaEarnedToday] = useState(0)
  const [moodEarnedToday, setMoodEarnedToday] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [draftName, setDraftName] = useState('')
  const [savedToBoard, setSavedToBoard] = useState(false)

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

    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2)
    const timer = window.setTimeout(
      () => setStorageVersion((v) => v + 1),
      Math.max(1000, nextMidnight.getTime() - now.getTime()),
    )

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
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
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
    return () => {
      cancelled = true
    }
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
  const savedSip = stats.lastSip ? sipResults[stats.lastSip] : null

  function focusSoon(ref: { current: HTMLElement | null }) {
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
    const earned = stats.lastMoodDay !== currentDay ? 10 : 0
    setMoodEarnedToday(earned)
    setSipResult(winner)
    saveStats({
      ...stats,
      lastSip: winner,
      lastMoodDay: currentDay,
      points: stats.points + earned,
    })
    setFeedback(`Your Coffeio sip is ${sipResults[winner].title}.${earned ? ' Plus 10 points!' : ''}`)
    focusSoon(moodResultRef)
  }

  function goBackMood() {
    setMoodStep((s) => s - 1)
    focusSoon(moodPromptRef)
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
    if (optIdx === q.answer) {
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
    saveStats({
      ...stats,
      streak: nextStreak,
      lastTriviaDay: currentDay,
      bestScore: Math.max(stats.bestScore, score),
      points: stats.points + earned,
    })
    setFeedback(
      `Quiz complete. You scored ${score} out of ${questions.length}${earned ? ` and earned ${earned} points` : ' (daily points already claimed today)'}.`,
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
    saveStats({ ...fresh, nickname: cleanName, board: sortBoard([...fresh.board, entry]) })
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
    saveStats({ ...fresh, lastScratchDay: currentDay, points: fresh.points + 15 })
    setFeedback(`Daily perk unlocked: ${dailyPerk.title}. Code ${dailyPerk.code}. Plus 15 points!`)
    focusSoon(scratchCopyRef)
  }

  return {
    mode,
    setMode,
    refs: {
      moodPromptRef,
      moodResultRef,
      triviaPromptRef,
      triviaNextRef,
      triviaResultRef,
      scratchCopyRef,
      emptyCtaRef,
      savedNoteRef,
    },
    moodStep,
    sipResult,
    copiedKey,
    triviaStep,
    selectedOption,
    score,
    triviaDone,
    triviaEarnedToday,
    moodEarnedToday,
    feedback,
    draftName,
    setDraftName,
    savedToBoard,
    storageUnavailable: Boolean(sessionStats || storageUnavailable),
    copyError,
    questions,
    dailyPerk,
    stats,
    scratchRevealed,
    rank,
    savedSip,
    pickMoodOption,
    goBackMood,
    resetMood,
    copyText,
    answerTrivia,
    nextTrivia,
    saveScoreToBoard,
    clearBoard,
    replayTrivia,
    revealDailyScratch,
  }
}
