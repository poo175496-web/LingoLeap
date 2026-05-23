'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter, useParams } from 'next/navigation'
import { WORD_LIBRARIES } from '@/lib/words'
import { buildQuestion } from '@/lib/questions'
import { getWordEmoji } from '@/lib/word-visuals'
import type { Word, Question, Profile } from '@/types'
import { getLevel } from '@/types'
import { shuffle, getStorageJSON, setStorageJSON, todayStr, getMaxHearts } from '@/lib/utils'
import { playCorrect, playWrong, playComplete, playCombo, playHeartBreak } from '@/lib/sounds'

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
  const [combo, setCombo] = useState(0)
  const [xpEarned, setXpEarned] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [isComplete, setIsComplete] = useState(false)
  const [showComboAnim, setShowComboAnim] = useState(false)
  const [showXpFloat, setShowXpFloat] = useState(false)
  const [xpFloatVal, setXpFloatVal] = useState(0)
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
    if (p) setHearts(Math.min(p.hearts, getMaxHearts()))
    setMounted(true)
  }, [])

  // Generate questions
  useEffect(() => {
    if (words.length > 0) {
      setQuestions(shuffle(words).map(w => buildQuestion(w, words)))
      startTime.current = Date.now()
    }
  }, [words])

  // Focus spell input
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
      const newCombo = combo + 1
      setCombo(newCombo)
      const bonus = Math.min(newCombo - 1, 5) * 2 // 0, 2, 4, 6, 8, 10 bonus
      const xpGain = 10 + bonus
      setXpEarned(x => x + xpGain)
      setXpFloatVal(xpGain)
      setShowXpFloat(true)
      setTimeout(() => setShowXpFloat(false), 800)
      setCorrectCount(c => c + 1)

      playCorrect()
      if (newCombo >= 3 && newCombo % 3 === 0) {
        playCombo()
        setShowComboAnim(true)
        setTimeout(() => setShowComboAnim(false), 600)
      }
    } else {
      setCombo(0)
      const newHearts = Math.max(0, hearts - 1)
      setHearts(newHearts)
      playWrong()
      playHeartBreak()
    }

    startTime.current = Date.now()
  }, [q, showFeedback, combo, hearts])

  const handleNext = useCallback(() => {
    if (currentIdx >= questions.length - 1) {
      setIsComplete(true)
      playComplete()

      // Save completion
      const libId = localStorage.getItem('selected_library')
      if (libId) {
        const key = `progress_${libId}`
        const prog = getStorageJSON<Record<string, string>>(key, {})
        prog[`unit_${unitId}`] = 'completed'
        if (currentLib && unitId + 1 < currentLib.units.length) {
          prog[`unit_${unitId + 1}`] = 'unlocked'
        }
        setStorageJSON(key, prog)
      }

      // Update profile with XP, hearts, streak
      const p = getStorageJSON<Profile | null>('current_user', null)
      if (p) {
        p.total_xp += xpEarned
        p.hearts = hearts
        const today = todayStr()
        const lastDate = p.last_study_date
        if (lastDate !== today) {
          const yesterday = new Date()
          yesterday.setDate(yesterday.getDate() - 1)
          const yStr = yesterday.toISOString().split('T')[0]
          if (lastDate === yStr) {
            p.streak_days += 1
          } else {
            p.streak_days = 1
          }
        }
        p.last_study_date = today
        p.level = getLevel(p.total_xp)
        p.updated_at = new Date().toISOString()
        setStorageJSON('current_user', p)
        setStorageJSON(`user_${p.email}`, p)
      }

      // Daily learned count
      const learnedKey = `learned_${todayStr()}`
      const prevLearned = getStorageJSON<number>(learnedKey, 0)
      setStorageJSON(learnedKey, prevLearned + correctCount)

      // Check achievements
      const ach = getStorageJSON<{ unlocked: string[]; perfectStreak: number; totalWordsMastered: number }>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })
      if (!ach.unlocked.includes('first_learn')) ach.unlocked.push('first_learn')
      const hour = new Date().getHours()
      if (hour >= 23 && !ach.unlocked.includes('night_owl')) ach.unlocked.push('night_owl')
      if (hour < 6 && !ach.unlocked.includes('early_bird')) ach.unlocked.push('early_bird')
      if (correctCount === questions.length && !ach.unlocked.includes('speed_perfect')) {
        ach.unlocked.push('speed_perfect')
        ach.perfectStreak += 1
      }
      if (ach.perfectStreak >= 3 && !ach.unlocked.includes('speed_3perfect')) ach.unlocked.push('speed_3perfect')
      setStorageJSON('user_achievements', ach)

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
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center w-full max-w-sm">
          <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: 2, duration: 0.5 }} className="text-6xl mb-6">💔</motion.div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">心用完了</h2>
          <p className="text-sm text-[#999] mb-2">每 30 分钟恢复 1 颗心</p>
          <p className="text-xs text-[#CCC] mb-8">休息一下，稍后再来吧 💪</p>
          <button
            onClick={() => router.push('/home')}
            className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] active:scale-[0.98] transition-transform shadow-md"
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
    const p = getStorageJSON<Profile | null>('current_user', null)
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', bounce: 0.3 }}
          className="w-full max-w-sm text-center"
        >
          <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ delay: 0.3, duration: 0.5 }} className="text-6xl mb-4">
            {accuracy >= 90 ? '🏆' : accuracy >= 70 ? '🎉' : '💪'}
          </motion.div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] mb-1">单元完成!</h2>
          <p className="text-sm text-[#999] mb-6">{currentUnit?.name}</p>

          <div className="flex gap-3 mb-6">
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

          {/* Level up indicator */}
          {p && (
            <div className="bg-[#F5F5F0] rounded-2xl p-3 mb-6 flex items-center justify-center gap-2">
              <span className="text-sm">🏅</span>
              <span className="text-sm font-semibold text-[#1A1A1A]">等级 {p.level}</span>
              <span className="text-xs text-[#999]">· {p.total_xp} XP</span>
            </div>
          )}

          {accuracy === 100 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="bg-[#FFD700]/10 rounded-2xl p-3 mb-6">
              <p className="text-sm font-bold text-[#FFD700]">🌟 完美通关！太厉害了！</p>
            </motion.div>
          )}

          <div className="space-y-3">
            <button
              onClick={() => {
                if (currentLib && unitId + 1 < currentLib.units.length) {
                  router.push(`/learn/${unitId + 1}`)
                } else {
                  router.push('/home')
                }
              }}
              className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] active:scale-[0.98] transition-transform shadow-md shadow-orange-200"
            >
              {currentLib && unitId + 1 < currentLib.units.length ? '下一单元 →' : '继续学习'}
            </button>
            <button onClick={() => router.push('/home')} className="w-full py-[14px] bg-[#F5F5F0] text-[#666] font-semibold rounded-full text-[15px] active:scale-[0.98]">
              返回首页
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  if (!q || !mounted) return <div className="min-h-screen bg-white" />

  const wordEmoji = getWordEmoji(q.word.english)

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
          <span className={`text-sm ${hearts <= 2 ? 'animate-heart-beat' : ''}`}>❤️</span>
          <span className="text-sm font-bold text-[#F44336]">{hearts}</span>
        </div>
      </div>

      {/* Combo indicator */}
      <AnimatePresence>
        {combo >= 2 && (
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            className="mx-6 mb-2 text-center"
          >
            <span className="inline-flex items-center gap-1 bg-[#FF6B00]/10 text-[#FF6B00] px-3 py-1 rounded-full text-xs font-bold">
              🔥 {combo} 连击! +{Math.min(combo - 1, 5) * 2} XP加成
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* XP float animation */}
      {showXpFloat && (
        <div className="fixed top-1/3 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <motion.span
            initial={{ y: 0, opacity: 1, scale: 0.5 }}
            animate={{ y: -60, opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.8 }}
            className="text-2xl font-extrabold text-[#FF6B00]"
          >
            +{xpFloatVal} XP
          </motion.span>
        </div>
      )}

      {/* Combo burst animation */}
      {showComboAnim && (
        <div className="fixed top-1/4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <motion.span
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 2, opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="text-5xl"
          >
            🔥
          </motion.span>
        </div>
      )}

      {/* Question */}
      <div className="flex-1 flex flex-col px-6 pt-4">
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
            <p className="text-xs text-[#999] font-medium mb-4 tracking-wide">
              {q.type === 'en_to_cn' && '选择正确的中文释义'}
              {q.type === 'cn_to_en' && '选出对应的英文单词'}
              {q.type === 'listen_choose' && '听音选词'}
              {q.type === 'spell' && '拼写单词'}
              {q.type === 'fill_blank' && '选词填空'}
            </p>

            {/* Word display with emoji visual */}
            <div className="mb-8">
              {q.type === 'listen_choose' ? (
                <button onClick={() => speak(q.word.english)} className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-[#FF6B00] rounded-2xl flex items-center justify-center shadow-md shadow-orange-200">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  </div>
                  <span className="text-sm text-[#999]">点击播放</span>
                </button>
              ) : q.type === 'spell' ? (
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    {wordEmoji && <span className="text-4xl">{wordEmoji}</span>}
                    <div>
                      <p className="text-[28px] font-bold text-[#1A1A1A]">{q.word.chinese}</p>
                      <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                    </div>
                  </div>
                  {q.word.example_en && (
                    <p className="text-sm text-[#666] mt-3 leading-relaxed bg-[#F5F5F0] p-3 rounded-xl">
                      {q.word.example_en.replace(new RegExp(q.word.english, 'gi'), '______')}
                    </p>
                  )}
                </div>
              ) : q.type === 'fill_blank' ? (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    {wordEmoji && <span className="text-2xl">{wordEmoji}</span>}
                    <p className="text-[17px] font-semibold text-[#1A1A1A] leading-relaxed">
                      {q.word.example_en?.replace(new RegExp(q.word.english, 'gi'), '______') || `${q.word.english} is useful.`}
                    </p>
                  </div>
                  <p className="text-sm text-[#999]">{q.word.example_cn}</p>
                </div>
              ) : q.type === 'en_to_cn' ? (
                <div>
                  <div className="flex items-center gap-3">
                    {wordEmoji && <span className="text-4xl">{wordEmoji}</span>}
                    <div>
                      <p className="text-[32px] font-bold text-[#1A1A1A] mb-1">{q.word.english}</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                        <button onClick={() => speak(q.word.english)} className="text-[#FF6B00]">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-3">
                    {wordEmoji && <span className="text-3xl">{wordEmoji}</span>}
                    <div>
                      <p className="text-[28px] font-bold text-[#1A1A1A]">{q.word.chinese}</p>
                      <p className="text-sm text-[#999]">{q.word.part_of_speech}</p>
                    </div>
                  </div>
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
                    className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-full text-[15px] disabled:opacity-40 active:scale-[0.98] transition-all btn-3d"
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
                      {showFeedback && isSel && !isCorrect && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F44336" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg>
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
                  {isCorrect ? (combo >= 3 ? `答对了! 🔥${combo}连击` : '答对了!') : '答错了'}
                </p>
                {!isCorrect && (
                  <p className="text-white/80 text-sm mt-0.5">
                    {q.word.english} — {q.word.chinese}
                  </p>
                )}
                {isCorrect && combo >= 2 && (
                  <p className="text-white/80 text-xs mt-0.5">
                    连击加成 +{Math.min(combo - 1, 5) * 2} XP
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
