export interface SRSState {
  easeFactor: number
  interval: number
  repetitions: number
}

export function sm2(
  quality: number,
  prev: SRSState
): SRSState & { nextReview: Date } {
  let { easeFactor, interval, repetitions } = { ...prev }

  if (quality >= 3) {
    if (repetitions === 0) interval = 1
    else if (repetitions === 1) interval = 6
    else interval = Math.round(interval * easeFactor)
    repetitions++
  } else {
    repetitions = 0
    interval = 1
  }

  easeFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  if (easeFactor < 1.3) easeFactor = 1.3

  const nextReview = new Date()
  nextReview.setDate(nextReview.getDate() + interval)

  return { easeFactor, interval, repetitions, nextReview }
}

export function qualityFromCorrect(correct: boolean, timeSpent: number): number {
  if (!correct) return 1
  if (timeSpent < 3000) return 5
  if (timeSpent < 6000) return 4
  return 3
}
