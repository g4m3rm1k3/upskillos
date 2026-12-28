type LessonProgress = { quiz?: { correct: number }; completedCheckpoints?: string[] }

// XP: 5 for each correct quiz answer, 2 for each checkpoint earned. Reading checkpoints (read-*,
// recorded when a learner scrolls past 60% of a tab) earn nothing: XP measures answers and
// finished work, and scrolling is neither.
export function computeXp(progress: Record<string, LessonProgress>): number {
  return Object.values(progress).reduce(
    (sum, p) => sum + (p.quiz?.correct ?? 0) * 5 + (p.completedCheckpoints?.filter(c => !c.startsWith('read-')).length ?? 0) * 2,
    0
  )
}

export function xpToLevel(xp: number): { level: number; xpInLevel: number } {
  return { level: Math.floor(xp / 100) + 1, xpInLevel: xp % 100 }
}
