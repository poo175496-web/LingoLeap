'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter, useParams } from 'next/navigation'
import { WORD_LIBRARIES } from '@/lib/words'
import { buildQuestion } from '@/lib/questions'
import type { Word, Question, Profile } from '@/types'
import { shuffle, getStorageJSON, setStorageJSON, todayStr } from '@/lib/utils'

function toWord(wd: { english: string; chinese: string; phonetic: string; part_of_speech: string; example_en: string; example_cn: string }, index: number, unitId: string): Word {
  return {
    id: `${unitId}_${index}`,
    unit_id: unitId,
    english: wd.english,
    chinese: wd.chinese,
    phonetic: wd.phonetic,
    part_of_speech: wd.part_of_speech,
    example_en: wd.example_en,
    example_cn: wd.example_cn,
    audio_url: null,
    difficulty: 1,
  }
}

function speak(text: string) {
  if (typeof window === 'undefined') return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = 0.9
  speechSynthesis.speak(u)
}

export default function LearnPage() {
  const router = useRouter()
  const params = useParams()
  const unitId = parseInt(params.unitId as string)

  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [selected, setSelected] = useState<number | string | null>(null)
  const [spellInput, setSpellInput] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [hearts, setHearts] = useState(5)
  const [streak, setStreak] = useState(0)
  const [xpEarned, setXpEarned] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [isComplete, setIsComplete] = useState(false)
  const [mounted, setMounted] = useState(false)
  const spellRef = useRef<HTMLInputElement>(null)
  const startTime = useRef(Date.now())

  // Memoize library and unit lookup
  const { currentLib, currentUnit, words } = useMemo(() => {
    const libId = typeof window !== 'undefined' ? localStorage.getItem('selected_library') : null
    const lib = WORD_LIBRARIES.find(l => l.id === libId)
    const unit = lib?.units[unitId]
    const w = unit?.words.map((wd, i) => toWord(wd, i, String(unitId))) || []
    return { currentLib: lib, currentUnit: unit, words: w }
  }, [unitId])

  // Load profile hearts
  useEffect(() => {
    const p = getStorageJSON<Profile | null>('current_user', null)
    if (p) setHearts(p.hearts)
    setMounted(true)
  }, [])

  // Generate questions
  useEffect(() => {
    if (words.length > 0) {
      setQuestions(shuffle(words).map(w => buildQuestion(w, words)))
      startTime.current = Date.now()
    }
  }, [words])

  // Focus spell input when new spell question appears
  useEffect(() => {
    if (!showFeedback && questions[currentIdx]?.type === 'spell') {
      setTimeout(() => spellRef.current?.focus(), 150)
    }
  }, [currentIdx, showFeedback, questions])

  const q = questions[currentIdx]
  const progress = questions.length > 0 ? currentIdx / questions.length : 0

  const handleAnswer = useCallback((answer: number | string) => {
    if (showFeedback || !q) return

    let correct = false
    if (q.type === 'spell') {
      correct = (answer as string).toLowerCase().trim() === q.word.english.toLowerCase()
    } else {
      correct = answer === q.correctIndex
    }

    setSelected(answer)
    setIsCorrect(correct)
    setShowFeedback(true)

    if (correct) {
      setStreak(s => s + 1)
      // Use functional update to read current streak
      setXpEarned(x => {
        // streak hasn't updated yet in closure, use the new value via callback
        return x + 10
      })
      setCorrectCount(c => c + 1)
    } else {
      setStreak(0)
      setHearts(h => Math.max(0, h - 1))
    }

    startTime.current = Date.now()
  }, [q, showFeedback])

  const handleNext = useCallback(() => {
    if (currentIdx >= questions.length - 1) {
      setIsComplete(true)
      // Save completion
      const libId = localStorage.getItem('selected_library')
      if (libId) {
        const key = `progress_${libId}`
        const prog = getStorageJSON<Record<string, string>>(key, {})
        prog[`unit_${unitId}`] = 'completed'
        // Unlock next unit
        if (currentLib && unitId + 1 < currentLib.units.length) {
          prog[`unit_${unitId + 1}`] = 'unlocked'
        }
        setStorageJSON(key, prog)
      }
      // Update XP
      const p = getStorageJSON<Profile | null>('current_user', null)
      if (p) {
        p.total_xp += xpEarned
        p.hearts = hearts
        p.last_study_date = todayStr()
        // Update streak
        const lastDate = p.last_study_date
        const today = todayStr()
        if (lastDate !== today) {
          const yesterday = new Date()
          yesterday.setDate(yesterday.getDate() - 1)
          if (lastDate === yesterday.toISOString().split('T')[0]) {
            p.streak_days += 1
          } else if (lastDate !== today) {
            p.streak_days = 1
          }
        }
        p.updated_at = new Date().toISOString()
        setStorageJSON('current_user', p)
        setStorageJSON(`user_${p.email}`, p)
      }
      // Update daily learned count
      const learnedKey = `learned_${todayStr()}`
      const prevLearned = getStorageJSON<number>(learnedKey, 0)
      setStorageJSON(learnedKey, prevLearned + correctCount)
      return
    }

    setSelected(null)
    setSpellInput('')
    setShowFeedback(false)
    setIsCorrect(false)
    setCurrentIdx(i => i + 1)
    startTime.current = Date.now()
  }, [currentIdx, questions.length, unitId, currentLib, xpEarned, hearts, correctCount])

  // Hearts depleted
  if (hearts <= 0 && !isComplete && mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <div className="w-20 h-20 bg-[#FFF0F0] rounded-full flex items-center justify-center mx-auto mb-6">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#F44336" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
          </div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">心用完了</h2>
          <p className="text-sm text-[#999] mb-8">休息一下，稍后再来吧</p>
          <button
            onClick={() => router.push('/home')}
            className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] active:scale-[0.98] transition-transform"
          >
            返回首页
          </button>
        </motion.div>
      </div>
    )
  }

  // Lesson complete
  if (isComplete) {
    const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', bounce: 0.3 }}
          className="w-full max-w-sm text-center"
        >
          <div className="w-24 h-24 bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-orange-200">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 15l-2 5l9-9l-5-2z" /><circle cx="12" cy="12" r="10" /></svg>
          </div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] mb-1">单元完成!</h2>
          <p className="text-sm text-[#999] mb-8">{currentUnit?.name}</p>

          <div className="flex gap-4 mb-8">
            <div className="flex-1 bg-[#FFF8F0] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#FF6B00]">+{xpEarned}</p>
              <p className="text-xs text-[#999] mt-1">经验值</p>
            </div>
            <div className="flex-1 bg-[#F0FFF4] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#4CAF50]">{accuracy}%</p>
              <p className="text-xs text-[#999] mt-1">正确率</p>
            </div>
            <div className="flex-1 bg-[#F0F8FF] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#1CB0F6]">{correctCount}/{questions.length}</p>
              <p className="text-xs text-[#999] mt-1">答对</p>
            </div>
          </div>

          <button
            onClick={() => router.push('/home')}
            className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] active:scale-[0.98] transition-transform shadow-md shadow-orange-200"
          >
            继续学习
          </button>
        </motion.div>
      </div>
    )
  }

  if (!q || !mounted) return <div className="min-h-screen bg-white" />

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-[env(safe-area-inset-top)] h-12">
        <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
        <div className="flex-1 h-2 bg-[#EEEEEE] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[#FF6B00] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <div className="flex items-center gap-1">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#F44336" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
          <span className="text-sm font-bold text-[#F44336]">{hearts}</span>
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col px-6 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -40, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            {/* Question type label */}
            <p className="text-xs text-[#999] font-medium mb-6 tracking-wide">
              {q.type === 'en_to_cn' && '选择正确的中文释义'}
              {q.type === 'cn_to_en' && '选出对应的英文单词'}
              {q.type === 'listen_choose' && '听音选词'}
              {q.type === 'spell' && '拼写单词'}
              {q.type === 'fill_blank' && '选词填空'}
            </p>

            {/* Word display */}
            <div className="mb-8">
              {q.type === 'listen_choose' ? (
                <button
                  onClick={() => speak(q.word.english)}
                  className="flex items-center gap-3"
                >
                  <div className="w-16 h-16 bg-[#FF6B00] rounded-2xl flex items-center justify-center shadow-md shadow-orange-200">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  </div>
                  <span className="text-sm text-[#999]">点击播放</span>
                </button>
              ) : q.type === 'spell' ? (
                <div>
                  <p className="text-[28px] font-bold text-[#1A1A1A] mb-1">{q.word.chinese}</p>
                  <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                  {q.word.example_en && (
                    <p className="text-sm text-[#666] mt-4 leading-relaxed">
                      {q.word.example_en.replace(new RegExp(q.word.english, 'gi'), '______')}
                    </p>
                  )}
                </div>
              ) : q.type === 'fill_blank' ? (
                <div>
                  <p className="text-[17px] font-semibold text-[#1A1A1A] mb-3 leading-relaxed">
                    {q.word.example_en?.replace(new RegExp(q.word.english, 'gi'), '______') || `${q.word.english} is useful.`}
                  </p>
                  <p className="text-sm text-[#999]">{q.word.example_cn}</p>
                </div>
              ) : q.type === 'en_to_cn' ? (
                <div>
                  <p className="text-[32px] font-bold text-[#1A1A1A] mb-1">{q.word.english}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                    <button onClick={() => speak(q.word.english)} className="text-[#FF6B00]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-[28px] font-bold text-[#1A1A1A] mb-1">{q.word.chinese}</p>
                  <p className="text-sm text-[#999]">{q.word.part_of_speech}</p>
                </div>
              )}
            </div>

            {/* Options */}
            {q.type === 'spell' ? (
              <div className="space-y-4">
                <input
                  ref={spellRef}
                  type="text"
                  value={spellInput}
                  onChange={e => setSpellInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && spellInput.trim()) handleAnswer(spellInput) }}
                  placeholder="输入英文单词..."
                  disabled={showFeedback}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`w-full px-4 py-4 rounded-2xl text-[17px] font-medium text-center outline-none border-2 transition-colors ${
                    showFeedback
                      ? isCorrect ? 'border-[#4CAF50] bg-[#F0FFF4]' : 'border-[#F44336] bg-[#FFF0F0]'
                      : 'border-[#EEEEEE] focus:border-[#FF6B00]'
                  }`}
                />
                {!showFeedback && (
                  <button
                    onClick={() => handleAnswer(spellInput)}
                    disabled={!spellInput.trim()}
                    className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] disabled:opacity-40 active:scale-[0.98] transition-all"
                  >
                    确认
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {q.options.map((opt, i) => {
                  const isSel = selected === i
                  const isCorr = i === q.correctIndex

                  let cls = 'bg-white border-[#EEEEEE]'
                  if (showFeedback) {
                    if (isCorr) cls = 'bg-[#F0FFF4] border-[#4CAF50] text-[#4CAF50]'
                    else if (isSel && !isCorrect) cls = 'bg-[#FFF0F0] border-[#F44336] text-[#F44336] animate-shake'
                    else cls = 'bg-[#FAFAFA] border-[#EEEEEE] opacity-50'
                  }

                  return (
                    <motion.button
                      key={i}
                      whileTap={!showFeedback ? { scale: 0.98 } : undefined}
                      onClick={() => !showFeedback && handleAnswer(i)}
                      className={`flex items-center gap-3 p-4 border-2 rounded-2xl text-left transition-all ${cls}`}
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                        showFeedback && isCorr ? 'bg-[#4CAF50] text-white' :
                        showFeedback && isSel && !isCorrect ? 'bg-[#F44336] text-white' :
                        'bg-[#F5F5F5] text-[#999]'
                      }`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1 text-[15px] font-medium">{opt}</span>
                      {showFeedback && isCorr && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Feedback bar */}
      <AnimatePresence>
        {showFeedback && (
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            className={`px-6 py-5 pb-safe ${isCorrect ? 'bg-[#4CAF50]' : 'bg-[#F44336]'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-bold text-lg">
                  {isCorrect ? '答对了!' : '答错了'}
                </p>
                {!isCorrect && (
                  <p className="text-white/80 text-sm mt-0.5">
                    {q.word.english} — {q.word.chinese}
                  </p>
                )}
              </div>
              <button
                onClick={handleNext}
                className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center active:scale-95 transition-transform"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
