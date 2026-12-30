'use client'

import { memo } from 'react'
import { Flame, Sparkles, Trophy } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { MenuCategoryId } from '@/lib/menu'
import { triviaBank } from '@/lib/quiz'
import { useCafeQuiz } from '@/lib/use-cafe-quiz'
import {
  DailyScratchTab,
  DailyTriviaTab,
  LeaderboardTab,
  MoodMatchTab,
} from './quiz-tabs'

export const CafeQuiz = memo(function CafeQuiz({
  onOpenMenuCategory,
}: {
  onOpenMenuCategory: (category: MenuCategoryId) => void
}) {
  const quiz = useCafeQuiz()
  const { stats, rank, savedSip, refs } = quiz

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
            {savedSip && !quiz.sipResult && (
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
        {quiz.storageUnavailable && (
          <p role="status">Storage is unavailable. Progress lasts until you reload this page.</p>
        )}
        {quiz.copyError && (
          <p role="alert" className="text-sm font-medium mb-3">
            {quiz.copyError}
          </p>
        )}
        <Tabs
          value={quiz.mode}
          onValueChange={(v) => {
            if (v === 'trivia' || v === 'scratch' || v === 'board') quiz.setMode(v)
            else quiz.setMode('match')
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
            <MoodMatchTab
              moodStep={quiz.moodStep}
              sipResult={quiz.sipResult}
              moodEarnedToday={quiz.moodEarnedToday}
              copiedKey={quiz.copiedKey}
              moodPromptRef={refs.moodPromptRef}
              moodResultRef={refs.moodResultRef}
              onPickOption={quiz.pickMoodOption}
              onBack={quiz.goBackMood}
              onReset={quiz.resetMood}
              onCopy={quiz.copyText}
              onOpenMenuCategory={onOpenMenuCategory}
            />
          </TabsContent>

          <TabsContent value="trivia">
            <DailyTriviaTab
              triviaStep={quiz.triviaStep}
              questions={quiz.questions}
              selectedOption={quiz.selectedOption}
              score={quiz.score}
              triviaDone={quiz.triviaDone}
              triviaEarnedToday={quiz.triviaEarnedToday}
              streak={stats.streak}
              draftName={quiz.draftName}
              savedToBoard={quiz.savedToBoard}
              triviaPromptRef={refs.triviaPromptRef}
              triviaNextRef={refs.triviaNextRef}
              triviaResultRef={refs.triviaResultRef}
              savedNoteRef={refs.savedNoteRef}
              onAnswer={quiz.answerTrivia}
              onNext={quiz.nextTrivia}
              onDraftNameChange={quiz.setDraftName}
              onSaveScore={quiz.saveScoreToBoard}
              onReplay={quiz.replayTrivia}
              onSwitchMode={quiz.setMode}
            />
          </TabsContent>

          <TabsContent value="scratch">
            <DailyScratchTab
              dailyPerk={quiz.dailyPerk}
              scratchRevealed={quiz.scratchRevealed}
              copiedKey={quiz.copiedKey}
              scratchCopyRef={refs.scratchCopyRef}
              onReveal={quiz.revealDailyScratch}
              onCopy={quiz.copyText}
            />
          </TabsContent>

          <TabsContent value="board">
            <LeaderboardTab
              board={stats.board}
              bestScore={stats.bestScore}
              totalQuestions={quiz.questions.length}
              points={stats.points}
              streak={stats.streak}
              rank={rank}
              copiedKey={quiz.copiedKey}
              emptyCtaRef={refs.emptyCtaRef}
              onPlayTrivia={() => quiz.setMode('trivia')}
              onCopy={quiz.copyText}
              onClear={quiz.clearBoard}
            />
          </TabsContent>
        </Tabs>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {quiz.feedback}
        </span>
      </div>
    </section>
  )
})
