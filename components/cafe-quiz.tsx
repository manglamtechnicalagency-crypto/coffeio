'use client'

import Image from 'next/image'
import { useState, useSyncExternalStore } from 'react'
import { ArrowRight, Check, Copy, Flame, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getDailyTrivia,
  getLocalDayKey,
  getYesterdayKey,
  moodQuestions,
  sipResults,
  triviaBank,
  type SipId,
} from '@/lib/quiz'

type StoredStats = {
  streak: number
  lastTriviaDay: string | null
  bestScore: number
  lastSip: SipId | null
}

const STORAGE_KEY = 'coffeio_quiz_v1'
const DEFAULT_STATS: StoredStats = {
  streak: 0,
  lastTriviaDay: null,
  bestScore: 0,
  lastSip: null,
}

const subscribeNoop = () => () => {}

function readStats(): StoredStats {
  if (typeof window === 'undefined') return DEFAULT_STATS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATS
    const parsed = JSON.parse(raw) as Partial<StoredStats>
    return {
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      lastTriviaDay: typeof parsed.lastTriviaDay === 'string' ? parsed.lastTriviaDay : null,
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      lastSip: parsed.lastSip && parsed.lastSip in sipResults ? parsed.lastSip : null,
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
  const [mode, setMode] = useState<'match' | 'trivia'>('match')

  // Mood matcher state
  const [moodStep, setMoodStep] = useState(0)
  const [moodAnswers, setMoodAnswers] = useState<(number | null)[]>([null, null, null])
  const [sipResult, setSipResult] = useState<SipId | null>(null)
  const [copied, setCopied] = useState(false)

  // Daily trivia state
  const [triviaStep, setTriviaStep] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [triviaDone, setTriviaDone] = useState(false)
  const [feedback, setFeedback] = useState('')

  // Session override on top of persisted stats (hydrated safely via isClient)
  const [statsOverride, setStatsOverride] = useState<StoredStats | null>(null)

  const today = isClient ? getLocalDayKey() : ''
  const yesterday = isClient ? getYesterdayKey() : ''
  const questions = isClient ? getDailyTrivia(today) : triviaBank.slice(0, 3)

  const stats: StoredStats = (() => {
    if (statsOverride) return statsOverride
    if (!isClient) return DEFAULT_STATS
    const saved = readStats()
    const activeStreak =
      saved.lastTriviaDay === today || saved.lastTriviaDay === yesterday ? saved.streak : 0
    return { ...saved, streak: activeStreak }
  })()

  function saveStats(updated: StoredStats) {
    setStatsOverride(updated)
    writeStats(updated)
  }

  function pickMoodOption(optIdx: number) {
    const next = [...moodAnswers]
    next[moodStep] = optIdx
    setMoodAnswers(next)
    setCopied(false)

    if (moodStep < moodQuestions.length - 1) {
      setMoodStep(moodStep + 1)
      return
    }
    const winner = resolveSip(next)
    setSipResult(winner)
    saveStats({ ...stats, lastSip: winner })
    setFeedback(`Your Coffeio sip is ${sipResults[winner].title}.`)
  }

  function resetMood() {
    setMoodStep(0)
    setMoodAnswers([null, null, null])
    setSipResult(null)
    setCopied(false)
  }

  async function copyResult(sip: SipId) {
    const r = sipResults[sip]
    const text = `My Coffeio sip match: ${r.title} (${r.vibe}) paired with ${r.pairing}! Find yours at https://coffeio.pages.dev/#quiz`
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      }
      setCopied(true)
      setFeedback('Result copied to clipboard.')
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
    const currentDay = getLocalDayKey()
    const prevDay = getYesterdayKey()
    let nextStreak = stats.streak
    if (stats.lastTriviaDay !== currentDay) {
      nextStreak = stats.lastTriviaDay === prevDay ? stats.streak + 1 : 1
    }
    const nextBest = Math.max(stats.bestScore, score)
    saveStats({
      ...stats,
      streak: nextStreak,
      lastTriviaDay: currentDay,
      bestScore: nextBest,
    })
    setFeedback(`Quiz complete. You scored ${score} out of ${questions.length}.`)
  }

  function replayTrivia() {
    setTriviaStep(0)
    setSelectedOption(null)
    setScore(0)
    setTriviaDone(false)
    setFeedback('')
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
            Three quick taps to match your cup — or play today’s rotating café trivia to keep your streak alive.
          </p>
          {(stats.streak > 0 || savedSip) && (
            <div className="quiz-badges">
              {stats.streak > 0 && (
                <span className="quiz-badge">
                  <Flame size={15} aria-hidden /> {stats.streak}-day streak
                </span>
              )}
              {stats.bestScore > 0 && (
                <span className="quiz-badge">
                  <Trophy size={15} aria-hidden /> Best {stats.bestScore}/3
                </span>
              )}
              {savedSip && !sipResult && (
                <span className="quiz-badge">
                  <Sparkles size={15} aria-hidden /> Last match: {savedSip.title}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="quiz-card">
        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v === 'trivia' ? 'trivia' : 'match')}
          className="gap-6"
        >
          <TabsList aria-label="Quiz modes">
            <TabsTrigger value="match">Find your sip</TabsTrigger>
            <TabsTrigger value="trivia">Daily trivia</TabsTrigger>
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
                  <p className="quiz-kicker">{matched.vibe}</p>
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
                    <Button variant="outline" onClick={() => copyResult(matched.id)}>
                      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                      {copied ? 'Copied!' : 'Share match'}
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
                  <p className="quiz-kicker">Today’s trivia done</p>
                  <h3>
                    {score}/{questions.length}{' '}
                    {score === 3 ? '— Barista level!' : score === 2 ? '— Almost a regular!' : '— Time for a visit!'}
                  </h3>
                  <p className="quiz-result-desc">
                    Come back tomorrow for a fresh set of 3 questions and grow your streak.
                    {stats.streak > 0 ? ` You are on a ${stats.streak}-day streak.` : ''}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-5">
                    <Button onClick={replayTrivia}>
                      <RotateCcw aria-hidden /> Play again
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setMode('match')}
                    >
                      Try sip matcher <ArrowRight aria-hidden />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {feedback}
        </span>
      </div>
    </section>
  )
}
