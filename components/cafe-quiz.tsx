'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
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
  moodQuestions,
  sipResults,
  triviaBank,
  type LeaderboardEntry,
  type SipId,
} from '@/lib/quiz'

type StoredStats = {
  streak: number
  lastTriviaDay: string | null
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
  bestScore: 0,
  lastSip: null,
  points: 0,
  nickname: 'Bikaner Guest',
  lastScratchDay: null,
  board: [],
}

const subscribeNoop = () => () => {}

function sanitizeName(value: string): string {
  const trimmed = value.replace(/\s+/g, ' ').trim().slice(0, 20)
  return trimmed || 'Bikaner Guest'
}

function readStats(): StoredStats {
  if (typeof window === 'undefined') return DEFAULT_STATS
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_KEY)
    if (!raw) return DEFAULT_STATS
    const parsed = JSON.parse(raw) as Partial<StoredStats>
    const board = Array.isArray(parsed.board)
      ? parsed.board
          .filter(
            (e): e is LeaderboardEntry =>
              !!e &&
              typeof e.id === 'string' &&
              typeof e.name === 'string' &&
              typeof e.score === 'number' &&
              typeof e.total === 'number' &&
              typeof e.streak === 'number' &&
              typeof e.day === 'string'
          )
          .slice(0, 5)
      : []
    return {
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      lastTriviaDay: typeof parsed.lastTriviaDay === 'string' ? parsed.lastTriviaDay : null,
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      lastSip: parsed.lastSip && parsed.lastSip in sipResults ? parsed.lastSip : null,
      points: typeof parsed.points === 'number' && parsed.points >= 0 ? parsed.points : 0,
      nickname: typeof parsed.nickname === 'string' ? sanitizeName(parsed.nickname) : 'Bikaner Guest',
      lastScratchDay: typeof parsed.lastScratchDay === 'string' ? parsed.lastScratchDay : null,
      board,
    }
  } catch {
    return DEFAULT_STATS
  }
}

function writeStats(next: StoredStats) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota or private-browsing errors.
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
  const strokes = useRef(0)

  useEffect(() => {
    if (revealed) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    ctx.globalCompositeOperation = 'source-over'
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#322017')
    grad.addColorStop(0.55, '#5b3926')
    grad.addColorStop(1, '#322017')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Subtle sparkle speckles
    ctx.fillStyle = '#fff6e822'
    for (let i = 0; i < 42; i++) {
      const x = (i * 73) % w
      const y = (i * 41) % h
      ctx.beginPath()
      ctx.arc(x, y, (i % 3) + 1.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#fff6e8'
    ctx.font = '700 26px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Scratch to reveal today’s perk', w / 2, h / 2 - 12)
    ctx.font = '500 15px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#ffdfbe'
    ctx.fillText('Drag here with mouse or finger', w / 2, h / 2 + 20)
  }, [revealed])

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current
    if (!canvas || revealed) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * canvas.width
    const y = ((clientY - rect.top) / rect.height) * canvas.height
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(x, y, 36, 0, Math.PI * 2)
    ctx.fill()
    strokes.current += 1
    if (strokes.current >= 14) {
      onReveal()
    }
  }

  if (revealed) return null

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={240}
      aria-hidden="true"
      className="scratch-canvas"
      onPointerDown={(e) => {
        drawing.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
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
    />
  )
}

export function CafeQuiz({
  onOpenMenuCategory,
}: {
  onOpenMenuCategory: (category: string) => void
}) {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
  const [mode, setMode] = useState<QuizMode>('match')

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
  const [feedback, setFeedback] = useState('')
  const [draftName, setDraftName] = useState('')
  const [savedToBoard, setSavedToBoard] = useState(false)

  // Persistent client stats (hydrated safely via isClient)
  const [statsOverride, setStatsOverride] = useState<StoredStats | null>(null)

  const today = isClient ? getLocalDayKey() : ''
  const yesterday = isClient ? getYesterdayKey() : ''
  const questions = isClient ? getDailyTrivia(today) : triviaBank.slice(0, 3)
  const dailyPerk = isClient ? getDailyPerk(today) : dailyPerks[0]

  const stats: StoredStats = (() => {
    if (statsOverride) return statsOverride
    if (!isClient) return DEFAULT_STATS
    const saved = readStats()
    const activeStreak =
      saved.lastTriviaDay === today || saved.lastTriviaDay === yesterday ? saved.streak : 0
    return { ...saved, streak: activeStreak }
  })()

  const scratchRevealed = isClient && stats.lastScratchDay === today
  const rank = getCafeRank(stats.points)

  function saveStats(updated: StoredStats) {
    setStatsOverride(updated)
    writeStats(updated)
  }

  function pickMoodOption(optIdx: number) {
    const next = [...moodAnswers]
    next[moodStep] = optIdx
    setMoodAnswers(next)
    setCopiedKey(null)

    if (moodStep < moodQuestions.length - 1) {
      setMoodStep(moodStep + 1)
      return
    }
    const winner = resolveSip(next)
    setSipResult(winner)
    saveStats({ ...stats, lastSip: winner, points: stats.points + 10 })
    setFeedback(`Your Coffeio sip is ${sipResults[winner].title}. Plus 10 points!`)
  }

  function resetMood() {
    setMoodStep(0)
    setMoodAnswers([null, null, null])
    setSipResult(null)
    setCopiedKey(null)
  }

  async function copyText(key: string, text: string, msg: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      }
      setCopiedKey(key)
      setFeedback(msg)
    } catch {
      setFeedback('Could not copy automatically.')
    }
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
  }

  function nextTrivia() {
    if (triviaStep < questions.length - 1) {
      setTriviaStep(triviaStep + 1)
      setSelectedOption(null)
      setFeedback('')
      return
    }
    setTriviaDone(true)
    setSavedToBoard(false)
    setDraftName(stats.nickname)
    const currentDay = getLocalDayKey()
    const prevDay = getYesterdayKey()
    let nextStreak = stats.streak
    if (stats.lastTriviaDay !== currentDay) {
      nextStreak = stats.lastTriviaDay === prevDay ? stats.streak + 1 : 1
    }
    const earned = score * 15 + 10
    const nextBest = Math.max(stats.bestScore, score)
    saveStats({
      ...stats,
      streak: nextStreak,
      lastTriviaDay: currentDay,
      bestScore: nextBest,
      points: stats.points + earned,
    })
    setFeedback(`Quiz complete. You scored ${score} out of ${questions.length} and earned ${earned} points.`)
  }

  function saveScoreToBoard() {
    const cleanName = sanitizeName(draftName)
    const currentDay = getLocalDayKey()
    const entry: LeaderboardEntry = {
      id: `${currentDay}-${cleanName}-${score}-${stats.points}-${stats.board.length}`,
      name: cleanName,
      score,
      total: questions.length,
      streak: stats.streak,
      day: currentDay,
    }
    const nextBoard = sortBoard([...stats.board, entry])
    saveStats({ ...stats, nickname: cleanName, board: nextBoard })
    setSavedToBoard(true)
    setFeedback(`Saved ${cleanName} to the leaderboard.`)
  }

  function clearBoard() {
    saveStats({ ...stats, board: [] })
    setFeedback('Leaderboard cleared on this device.')
  }

  function replayTrivia() {
    setTriviaStep(0)
    setSelectedOption(null)
    setScore(0)
    setTriviaDone(false)
    setSavedToBoard(false)
    setFeedback('')
  }

  function revealDailyScratch() {
    const currentDay = getLocalDayKey()
    if (stats.lastScratchDay === currentDay) return
    saveStats({
      ...stats,
      lastScratchDay: currentDay,
      points: stats.points + 15,
    })
    setFeedback(`Daily perk unlocked: ${dailyPerk.title}. Code ${dailyPerk.code}. Plus 15 points!`)
  }

  function handleViewInMenu(category: string) {
    onOpenMenuCategory(category)
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })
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
                  <legend className="quiz-prompt">{currentMood.prompt}</legend>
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
                    onClick={() => setMoodStep(moodStep - 1)}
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
                  <p className="quiz-kicker">{matched.vibe} · +10 pts</p>
                  <h3>{matched.title}</h3>
                  <p className="quiz-result-tag">{matched.tagline}</p>
                  <p className="quiz-result-desc">{matched.description}</p>
                  <p className="quiz-pairing">
                    <strong>Best pairing:</strong> {matched.pairing}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-5">
                    <Button onClick={() => handleViewInMenu(matched.category)}>
                      See on menu <ArrowRight aria-hidden />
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
                  <legend className="quiz-prompt">{currentTrivia.prompt}</legend>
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
                          className={`quiz-option ${stateClass}`}
                          disabled={reveal}
                          onClick={() => answerTrivia(idx)}
                        >
                          <span className="quiz-option-label">{opt}</span>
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
                    <Button onClick={nextTrivia} className="mt-4">
                      {triviaStep < questions.length - 1 ? 'Next question' : 'See score'}{' '}
                      <ArrowRight aria-hidden />
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="quiz-result quiz-trivia-end">
                <div className="quiz-result-copy">
                  <p className="quiz-kicker">Today’s trivia done · +{score * 15 + 10} pts</p>
                  <h3>
                    {score}/{questions.length}{' '}
                    {score === 3 ? '— Barista level!' : score === 2 ? '— Almost a regular!' : '— Time for a visit!'}
                  </h3>
                  <p className="quiz-result-desc">
                    Fresh set of 3 unlocks tomorrow from our {triviaBank.length}-question café bank.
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
                    <p className="quiz-pairing mt-3">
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
                    <Button variant="ghost" onClick={() => setMode('scratch')}>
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
                <div className="scratch-reward">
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
                  Best: {stats.bestScore}/3 · {stats.points} pts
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
                  <Button onClick={() => setMode('trivia')} className="mt-3">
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
                      `My Coffeio Café rank is ${rank.label} (${stats.points} pts, best ${stats.bestScore}/3, ${stats.streak}-day streak)! Try beating me at https://coffeio.pages.dev/#quiz`,
                      'Challenge message copied!'
                    )
                  }
                >
                  {copiedKey === 'board' ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copiedKey === 'board' ? 'Copied!' : 'Challenge a friend'}
                </Button>
                {stats.board.length > 0 && (
                  <Button variant="ghost" onClick={clearBoard}>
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
}
