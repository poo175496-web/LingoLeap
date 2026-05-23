import type { Word, Question, QuestionType } from '@/types'
import { shuffle } from '@/lib/utils'

const QUESTION_TYPES: QuestionType[] = ['en_to_cn', 'cn_to_en', 'listen_choose', 'spell', 'fill_blank']

export function buildQuestion(word: Word, allWords: Word[]): Question {
  const type = QUESTION_TYPES[Math.floor(Math.random() * QUESTION_TYPES.length)]
  const wrongWords = shuffle(allWords.filter(w => w.id !== word.id)).slice(0, 3)

  if (type === 'spell') {
    return { type, word, options: [], correctIndex: 0 }
  }

  const correctAnswer = type === 'en_to_cn' || type === 'fill_blank' ? word.chinese : word.english
  const wrongAnswers = type === 'en_to_cn' || type === 'fill_blank'
    ? wrongWords.map(w => w.chinese)
    : wrongWords.map(w => w.english)
  const options = shuffle([correctAnswer, ...wrongAnswers])
  return { type, word, options, correctIndex: options.indexOf(correctAnswer) }
}

export function generatePracticeQuestions(words: Word[], count: number): Question[] {
  const shuffled = shuffle(words)
  const selected = shuffled.slice(0, Math.min(count, shuffled.length))
  return selected.map(w => buildQuestion(w, words))
}
