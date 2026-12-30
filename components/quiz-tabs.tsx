'use client'

import Image from 'next/image'
import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'
import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  Gift,
  RotateCcw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MenuCategoryId } from '@/lib/menu'
import {
  moodQuestions,
  sipResults,
  triviaBank,
  type LeaderboardEntry,
  type SipId,
} from '@/lib/quiz'

type TriviaQuestion = (typeof triviaBank)[number]
type DailyPerk = { title: string; code: string; note: string; color: string }
type CafeRank = { label: string; nextAt: number | null }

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
  const lastSize = useRef<{ w: number; h: number; dpr: number } | null>(null)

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

export function MoodMatchTab({
  moodStep,
  sipResult,
  moodEarnedToday,
  copiedKey,
  moodPromptRef,
  moodResultRef,
  onPickOption,
  onBack,
  onReset,
  onCopy,
  onOpenMenuCategory,
}: {
  moodStep: number
  sipResult: SipId | null
  moodEarnedToday: number
  copiedKey: string | null
  moodPromptRef: RefObject<HTMLLegendElement | null>
  moodResultRef: RefObject<HTMLHeadingElement | null>
  onPickOption: (optIdx: number) => void
  onBack: () => void
  onReset: () => void
  onCopy: (key: string, text: string, msg: string) => void
  onOpenMenuCategory: (category: MenuCategoryId) => void
}) {
  const matched = sipResult ? sipResults[sipResult] : null
  const currentMood = moodQuestions[moodStep]

  if (matched) {
    return (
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
                onCopy(
                  'match',
                  `My Coffeio sip match: ${matched.title} (${matched.vibe}) paired with ${matched.pairing}! Find yours at https://coffeio.pages.dev/#quiz`,
                  'Match copied to clipboard.',
                )
              }
            >
              {copiedKey === 'match' ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copiedKey === 'match' ? 'Copied!' : 'Share match'}
            </Button>
            <Button variant="ghost" onClick={onReset}>
              <RotateCcw aria-hidden /> Retake
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="quiz-progress">
        <span>
          Question {moodStep + 1} of {moodQuestions.length}
        </span>
        <div className="quiz-dots" aria-hidden="true">
          {moodQuestions.map((q, i) => (
            <span key={q.id} className={i <= moodStep ? 'is-active' : undefined} />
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
              onClick={() => onPickOption(idx)}
            >
              <span className="quiz-option-label">{opt.label}</span>
              <span className="quiz-option-hint">{opt.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {moodStep > 0 && (
        <button type="button" className="quiz-back" onClick={onBack}>
          Back to previous question
        </button>
      )}
    </div>
  )
}

export function DailyTriviaTab({
  triviaStep,
  questions,
  selectedOption,
  score,
  triviaDone,
  triviaEarnedToday,
  streak,
  draftName,
  savedToBoard,
  triviaPromptRef,
  triviaNextRef,
  triviaResultRef,
  savedNoteRef,
  onAnswer,
  onNext,
  onDraftNameChange,
  onSaveScore,
  onReplay,
  onSwitchMode,
}: {
  triviaStep: number
  questions: TriviaQuestion[]
  selectedOption: number | null
  score: number
  triviaDone: boolean
  triviaEarnedToday: number
  streak: number
  draftName: string
  savedToBoard: boolean
  triviaPromptRef: RefObject<HTMLLegendElement | null>
  triviaNextRef: RefObject<HTMLButtonElement | null>
  triviaResultRef: RefObject<HTMLHeadingElement | null>
  savedNoteRef: RefObject<HTMLParagraphElement | null>
  onAnswer: (optIdx: number) => void
  onNext: () => void
  onDraftNameChange: (val: string) => void
  onSaveScore: () => void
  onReplay: () => void
  onSwitchMode: (mode: 'board' | 'scratch') => void
}) {
  const currentTrivia = questions[triviaStep]

  if (!triviaDone && currentTrivia) {
    return (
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
                  onClick={() => onAnswer(idx)}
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
              <strong>{selectedOption === currentTrivia.answer ? 'Nice! ' : 'Good try! '}</strong>
              {currentTrivia.fact}
            </p>
            <Button ref={triviaNextRef} onClick={onNext} className="mt-4">
              {triviaStep < questions.length - 1 ? 'Next question' : 'See score'}{' '}
              <ArrowRight aria-hidden />
            </Button>
          </div>
        )}
      </div>
    )
  }

  const headline =
    score === questions.length
      ? '— Barista level!'
      : score >= Math.max(1, questions.length - 1)
        ? '— Almost a regular!'
        : '— Time for a visit!'

  return (
    <div className="quiz-result quiz-trivia-end">
      <div className="quiz-result-copy">
        <p className="quiz-kicker">
          Today’s trivia done
          {triviaEarnedToday > 0 ? ` · +${triviaEarnedToday} pts` : ' · Daily bonus claimed'}
        </p>
        <h3 ref={triviaResultRef} tabIndex={-1} className="outline-none">
          {score}/{questions.length} {headline}
        </h3>
        <p className="quiz-result-desc">
          Play again for practice, or come back tomorrow for a fresh set of {questions.length} from our {triviaBank.length}-question café bank.
          {streak > 0 ? ` You are on a ${streak}-day streak.` : ''}
        </p>
        {!savedToBoard ? (
          <form
            className="quiz-save-form"
            onSubmit={(e) => {
              e.preventDefault()
              onSaveScore()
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
              onChange={(e) => onDraftNameChange(e.target.value)}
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
          <Button variant="outline" onClick={onReplay}>
            <RotateCcw aria-hidden /> Play again
          </Button>
          <Button variant="outline" onClick={() => onSwitchMode('board')}>
            View leaderboard <ArrowRight aria-hidden />
          </Button>
          <Button variant="outline" onClick={() => onSwitchMode('scratch')}>
            <Gift aria-hidden /> Daily scratch
          </Button>
        </div>
      </div>
    </div>
  )
}

export function DailyScratchTab({
  dailyPerk,
  scratchRevealed,
  copiedKey,
  scratchCopyRef,
  onReveal,
  onCopy,
}: {
  dailyPerk: DailyPerk
  scratchRevealed: boolean
  copiedKey: string | null
  scratchCopyRef: RefObject<HTMLButtonElement | null>
  onReveal: () => void
  onCopy: (key: string, text: string, msg: string) => void
}) {
  return (
    <div className="quiz-scratch-wrap">
      <div className="quiz-progress">
        <span>Daily Café Scratch Card</span>
        <span className="font-semibold">
          {scratchRevealed ? 'Unlocked today' : '1 scratch left today'}
        </span>
      </div>
      <div className="scratch-card" style={{ backgroundColor: dailyPerk.color }}>
        <div className="scratch-reward" aria-hidden={!scratchRevealed}>
          <p className="quiz-kicker">Today’s café pick · +15 pts</p>
          <h3>{dailyPerk.title}</h3>
          <p className="scratch-code">{dailyPerk.code}</p>
          <p className="quiz-result-desc mx-auto">{dailyPerk.note}</p>
        </div>
        <ScratchCanvas revealed={scratchRevealed} onReveal={onReveal} />
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-4">
        {!scratchRevealed ? (
          <Button onClick={onReveal}>
            <Gift aria-hidden /> Reveal today’s perk
          </Button>
        ) : (
          <>
            <Button
              ref={scratchCopyRef}
              onClick={() =>
                onCopy(
                  'perk',
                  `${dailyPerk.title} (${dailyPerk.code}) from Coffeio Sip Quiz — https://coffeio.pages.dev/#quiz`,
                  'Perk code copied to clipboard.',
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
  )
}

export function LeaderboardTab({
  board,
  bestScore,
  totalQuestions,
  points,
  streak,
  rank,
  copiedKey,
  emptyCtaRef,
  onPlayTrivia,
  onCopy,
  onClear,
}: {
  board: LeaderboardEntry[]
  bestScore: number
  totalQuestions: number
  points: number
  streak: number
  rank: CafeRank
  copiedKey: string | null
  emptyCtaRef: RefObject<HTMLButtonElement | null>
  onPlayTrivia: () => void
  onCopy: (key: string, text: string, msg: string) => void
  onClear: () => void
}) {
  return (
    <div>
      <div className="quiz-progress">
        <span>Top runs on this device</span>
        <span className="font-semibold">
          Best: {bestScore}/{totalQuestions} · {points} pts
        </span>
      </div>

      <div className="quiz-rank-card">
        <Trophy size={22} aria-hidden />
        <div>
          <p className="font-bold text-base leading-tight">Rank: {rank.label}</p>
          <p className="text-sm opacity-80">
            {rank.nextAt
              ? `Earn ${Math.max(0, rank.nextAt - points)} more pts to reach the next tier.`
              : 'Top café rank unlocked!'}
          </p>
        </div>
      </div>

      {board.length > 0 ? (
        <ol className="quiz-board-list">
          {board.map((entry, idx) => (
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
          <Button ref={emptyCtaRef} onClick={onPlayTrivia} className="mt-3">
            Play Daily trivia <ArrowRight aria-hidden />
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 mt-5">
        <Button
          variant="outline"
          onClick={() =>
            onCopy(
              'board',
              `My Coffeio Café rank is ${rank.label} (${points} pts, best ${bestScore}/${totalQuestions}, ${streak}-day streak)! Try beating me at https://coffeio.pages.dev/#quiz`,
              'Challenge message copied!',
            )
          }
        >
          {copiedKey === 'board' ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copiedKey === 'board' ? 'Copied!' : 'Challenge a friend'}
        </Button>
        {board.length > 0 && (
          <Button variant="outline" onClick={onClear}>
            <Trash2 aria-hidden /> Clear board
          </Button>
        )}
      </div>
      <p className="quiz-disclaimer">
        Scores are stored privately on this device (no account required).
      </p>
    </div>
  )
}
