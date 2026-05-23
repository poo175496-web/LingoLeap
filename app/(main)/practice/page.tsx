'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { WORD_LIBRARIES, getLibraryById } from '@/lib/words'
import type { LibraryData } from '@/lib/words'
import { generatePracticeQuestions } from '@/lib/questions'
import { getWordEmoji } from '@/lib/word-visuals'
import type { Word, Question, Profile } from '@/types'
import { getLevel } from '@/types'
import { getStorageJSON, setStorageJSON, todayStr, shuffle } from '@/lib/utils'
import { playCorrect, playWrong, playComplete, playHeartBreak } from '@/lib/sounds'

function toWord(wd: { english: string; chinese: string; phonetic: string; part_of_speech: string; example_en: string; example_cn: string }, index: number, unitId: string): Word {
  return {
    id: `${unitId}_${index}`, unit_id: unitId, english: wd.english, chinese: wd.chinese,
    phonetic: wd.phonetic, part_of_speech: wd.part_of_speech, example_en: wd.example_en,
    example_cn: wd.example_cn, audio_url: null, difficulty: 1,
  }
}

function speak(text: string) {
  if (typeof window === 'undefined') return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'; u.rate = 0.9
  speechSynthesis.speak(u)
}

export default function PracticePage() {
  const router = useRouter()
  const [step, setStep] = useState<'setup' | 'practice' | 'done'>('setup')
  const [selectedLib, setSelectedLib] = useState<string>('')
  const [questionCount, setQuestionCount] = useState(10)
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [selected, setSelected] = useState<number | string | null>(null)
  const [spellInput, setSpellInput] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [hearts, setHearts] = useState(5)
  const [xpEarned, setXpEarned] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [combo, setCombo] = useState(0)
  const spellRef = useRef<HTMLInputElement>(null)
  const startTime = useRef(Date.now())

  useEffect(() => {
    const p = getStorageJSON<Profile | null>('current_user', null)
    if (p) setHearts(p.hearts)
  }, [])

  const words = useMemo(() => {
    const lib = selectedLib ? getLibraryById(selectedLib) : null
    if (!lib) return []
    return lib.units.flatMap((u, ui) => u.words.map((w, wi) => toWord(w, wi, String(ui))))
  }, [selectedLib])

  const startPractice = useCallback(() => {
    if (words.length === 0) return
    setQuestions(generatePracticeQuestions(words, questionCount))
    setStep('practice')
    startTime.current = Date.now()
  }, [words, questionCount])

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
    setSelected(answer); setIsCorrect(correct); setShowFeedback(true)
    if (correct) {
      const newCombo = combo + 1
      setCombo(newCombo)
      setXpEarned(x => x + 10 + Math.min(newCombo - 1, 5) * 2)
      setCorrectCount(c => c + 1)
      playCorrect()
    } else {
      setCombo(0)
      setHearts(h => Math.max(0, h - 1))
      playWrong()
      playHeartBreak()
    }
  }, [q, showFeedback, combo])

  const handleNext = useCallback(() => {
    if (currentIdx >= questions.length - 1) {
      setStep('done')
      playComplete()
      const p = getStorageJSON<Profile | null>('current_user', null)
      if (p) {
        p.total_xp += xpEarned; p.hearts = hearts
        const today = todayStr()
        const lastDate = p.last_study_date
        if (lastDate !== today) {
          const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1)
          if (lastDate === yesterday.toISOString().split('T')[0]) { p.streak_days += 1 }
          else { p.streak_days = 1 }
        }
        p.last_study_date = today
        p.level = getLevel(p.total_xp)
        p.updated_at = new Date().toISOString()
        setStorageJSON('current_user', p); setStorageJSON(`user_${p.email}`, p)
      }
      const learnedKey = `learned_${todayStr()}`
      const prev = getStorageJSON<number>(learnedKey, 0)
      setStorageJSON(learnedKey, prev + correctCount)
      // Check perfect practice achievement
      if (correctCount === questions.length) {
        const ach = getStorageJSON<{ unlocked: string[]; perfectStreak: number; totalWordsMastered: number }>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })
        if (!ach.unlocked.includes('speed_perfect')) { ach.unlocked.push('speed_perfect') }
        ach.perfectStreak += 1
        if (ach.perfectStreak >= 3 && !ach.unlocked.includes('speed_3perfect')) { ach.unlocked.push('speed_3perfect') }
        setStorageJSON('user_achievements', ach)
      }
      return
    }
    setSelected(null); setSpellInput(''); setShowFeedback(false); setIsCorrect(false)
    setCurrentIdx(i => i + 1); startTime.current = Date.now()
  }, [currentIdx, questions.length, xpEarned, hearts, correctCount])

  // ====== SETUP ======
  if (step === 'setup') {
    return (
      <div className="min-h-screen bg-[#F5F5F0]">
        <div className="bg-white px-4 pt-safe pb-4">
          <div className="flex items-center h-12">
            <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">随机练习</h1>
          </div>
        </div>

        <div className="px-4 py-5 space-y-5">
          {/* Library selection */}
          <div className="bg-white rounded-2xl p-4 shadow-card">
            <h3 className="font-bold text-[14px] text-[#1A1A1A] mb-3">选择词库</h3>
            <div className="space-y-2">
              {WORD_LIBRARIES.map(lib => {
                const totalWords = lib.units.reduce((s, u) => s + u.words.length, 0)
                return (
                  <button
                    key={lib.id}
                    onClick={() => setSelectedLib(lib.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                      selectedLib === lib.id ? 'bg-[#FFF3E8] border-2 border-[#FF6B00]' : 'bg-[#F5F5F0] border-2 border-transparent'
                    }`}
                  >
                    <span className="text-2xl">{lib.icon}</span>
                    <div className="flex-1 text-left">
                      <p className="font-semibold text-[13px]">{lib.name}</p>
                      <p className="text-[11px] text-[#999]">{totalWords} 词</p>
                    </div>
                    {selectedLib === lib.id && (
                      <div className="w-5 h-5 bg-[#FF6B00] rounded-full flex items-center justify-center">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5" /></svg>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Question count */}
          <div className="bg-white rounded-2xl p-4 shadow-card">
            <h3 className="font-bold text-[14px] text-[#1A1A1A] mb-3">练习题数</h3>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map(n => (
                <button
                  key={n}
                  onClick={() => setQuestionCount(n)}
                  className={`py-3 rounded-xl font-bold text-[14px] transition-all ${
                    questionCount === n ? 'bg-[#FF6B00] text-white shadow-glow' : 'bg-[#F5F5F0] text-[#666]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Start button */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={startPractice}
            disabled={!selectedLib}
            className="w-full py-[16px] bg-[#FF6B00] text-white font-bold rounded-2xl text-[16px] disabled:opacity-40 shadow-glow active:scale-[0.98] transition-all"
          >
            开始练习 🚀
          </motion.button>
        </div>
      </div>
    )
  }

  // ====== DONE ======
  if (step === 'done') {
    const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-sm text-center">
          <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ delay: 0.3, duration: 0.5 }} className="text-7xl mb-6">
            {accuracy >= 90 ? '🏆' : accuracy >= 70 ? '🎉' : '💪'}
          </motion.div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] mb-1">练习完成!</h2>
          <p className="text-sm text-[#999] mb-8">
            {accuracy >= 90 ? '太厉害了，近乎完美!' : accuracy >= 70 ? '表现不错，继续加油!' : '再多练练，一定能行!'}
          </p>
          <div className="flex gap-3 mb-8">
            <div className="flex-1 bg-[#FFF8F0] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#FF6B00]">+{xpEarned}</p>
              <p className="text-xs text-[#999] mt-1">经验</p>
            </div>
            <div className="flex-1 bg-[#F0FFF4] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#4CAF50]">{accuracy}%</p>
              <p className="text-xs text-[#999] mt-1">正确率</p>
            </div>
            <div className="flex-1 bg-[#F0F8FF] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#1CB0F6]">{correctCount}</p>
              <p className="text-xs text-[#999] mt-1">答对</p>
            </div>
          </div>
          <div className="space-y-3">
            <button onClick={() => { setStep('setup'); setCurrentIdx(0); setXpEarned(0); setCorrectCount(0); setCombo(0) }} className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-2xl active:scale-[0.98] transition-transform shadow-md">
              再来一次
            </button>
            <button onClick={() => router.push('/home')} className="w-full py-[14px] bg-[#F5F5F0] text-[#666] font-semibold rounded-2xl active:scale-[0.98] transition-transform">
              返回首页
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  // ====== PRACTICE ======
  if (hearts <= 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <div className="text-center">
          <div className="text-6xl mb-6">💔</div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">心用完了</h2>
          <p className="text-sm text-[#999] mb-8">休息一下，稍后再来吧</p>
          <button onClick={() => router.push('/home')} className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-2xl active:scale-[0.98]">返回首页</button>
        </div>
      </div>
    )
  }

  if (!q) return null

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-[env(safe-area-inset-top)] h-12">
        <button onClick={() => setStep('setup')} className="w-10 h-10 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
        <div className="flex-1 h-2 bg-[#EEEEEE] rounded-full overflow-hidden">
          <motion.div className="h-full bg-[#1CB0F6] rounded-full" animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.3 }} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sm">❤️</span>
          <span className="text-sm font-bold text-[#F44336]">{hearts}</span>
        </div>
      </div>

      {/* Combo indicator */}
      {combo >= 3 && (
        <motion.div initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} className="mx-6 mb-2 text-center">
          <span className="inline-flex items-center gap-1 bg-[#FF6B00]/10 text-[#FF6B00] px-3 py-1 rounded-full text-xs font-bold">
            🔥 {combo} 连击!
          </span>
        </motion.div>
      )}

      {/* Question */}
      <div className="flex-1 flex flex-col px-6 pt-4">
        <AnimatePresence mode="wait">
          <motion.div key={currentIdx} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.2 }} className="flex-1 flex flex-col">
            <p className="text-xs text-[#999] font-medium mb-5 tracking-wide">
              {q.type === 'en_to_cn' && '选择正确的中文释义'}
              {q.type === 'cn_to_en' && '选出对应的英文单词'}
              {q.type === 'listen_choose' && '听音选词'}
              {q.type === 'spell' && '拼写单词'}
              {q.type === 'fill_blank' && '选词填空'}
            </p>

            <div className="mb-8">
              {(() => { const wordEmoji = getWordEmoji(q.word.english); return (
              q.type === 'listen_choose' ? (
                <button onClick={() => speak(q.word.english)} className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-[#1CB0F6] rounded-2xl flex items-center justify-center shadow-md shadow-blue-200">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  </div>
                  <span className="text-sm text-[#999]">点击播放发音</span>
                </button>
              ) : q.type === 'spell' ? (
                <div className="flex items-center gap-3">
                  {wordEmoji && <span className="text-4xl">{wordEmoji}</span>}
                  <div>
                    <p className="text-[28px] font-bold text-[#1A1A1A] mb-1">{q.word.chinese}</p>
                    <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                  </div>
                </div>
              ) : q.type === 'fill_blank' ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {wordEmoji && <span className="text-2xl">{wordEmoji}</span>}
                    <p className="text-[17px] font-semibold text-[#1A1A1A] leading-relaxed">{q.word.example_en?.replace(new RegExp(q.word.english, 'gi'), '______')}</p>
                  </div>
                  <p className="text-sm text-[#999] mt-2">{q.word.example_cn}</p>
                </div>
              ) : q.type === 'en_to_cn' ? (
                <div className="flex items-center gap-3">
                  {wordEmoji && <span className="text-4xl">{wordEmoji}</span>}
                  <div>
                    <p className="text-[32px] font-bold text-[#1A1A1A] mb-1">{q.word.english}</p>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-[#999]">{q.word.phonetic}</p>
                      <button onClick={() => speak(q.word.english)} className="text-[#1CB0F6]">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {wordEmoji && <span className="text-3xl">{wordEmoji}</span>}
                  <div>
                    <p className="text-[28px] font-bold text-[#1A1A1A] mb-1">{q.word.chinese}</p>
                    <p className="text-sm text-[#999]">{q.word.part_of_speech}</p>
                  </div>
                </div>
              )
              ) })() }
            </div>

            {q.type === 'spell' ? (
              <div className="space-y-4">
                <input ref={spellRef} type="text" value={spellInput} onChange={e => setSpellInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && spellInput.trim()) handleAnswer(spellInput) }} placeholder="输入英文单词..." disabled={showFeedback} autoComplete="off" autoCapitalize="none" spellCheck={false}
                  className={`w-full px-4 py-4 rounded-2xl text-[17px] font-medium text-center outline-none border-2 transition-colors ${showFeedback ? (isCorrect ? 'border-[#4CAF50] bg-[#F0FFF4]' : 'border-[#F44336] bg-[#FFF0F0]') : 'border-[#EEEEEE] focus:border-[#1CB0F6]'}`}
                />
                {!showFeedback && <button onClick={() => handleAnswer(spellInput)} disabled={!spellInput.trim()} className="w-full py-[14px] bg-[#1CB0F6] text-white font-semibold rounded-full text-[15px] disabled:opacity-40 active:scale-[0.98]">确认</button>}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {q.options.map((opt, i) => {
                  const isSel = selected === i; const isCorr = i === q.correctIndex
                  let cls = 'bg-white border-[#EEEEEE]'
                  if (showFeedback) {
                    if (isCorr) cls = 'bg-[#F0FFF4] border-[#4CAF50] text-[#4CAF50]'
                    else if (isSel && !isCorrect) cls = 'bg-[#FFF0F0] border-[#F44336] text-[#F44336] animate-shake'
                    else cls = 'bg-[#FAFAFA] border-[#EEEEEE] opacity-50'
                  }
                  return (
                    <motion.button key={i} whileTap={!showFeedback ? { scale: 0.98 } : undefined} onClick={() => !showFeedback && handleAnswer(i)}
                      className={`flex items-center gap-3 p-4 border-2 rounded-2xl text-left transition-all ${cls}`}>
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${showFeedback && isCorr ? 'bg-[#4CAF50] text-white' : showFeedback && isSel && !isCorrect ? 'bg-[#F44336] text-white' : 'bg-[#F5F5F5] text-[#999]'}`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="flex-1 text-[15px] font-medium">{opt}</span>
                      {showFeedback && isCorr && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>}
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
          <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} className={`px-6 py-5 pb-safe ${isCorrect ? 'bg-[#4CAF50]' : 'bg-[#F44336]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-bold text-lg">{isCorrect ? `答对了! ${combo >= 3 ? '🔥' : ''}` : '答错了'}</p>
                {!isCorrect && <p className="text-white/80 text-sm mt-0.5">{q.word.english} — {q.word.chinese}</p>}
              </div>
              <button onClick={handleNext} className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center active:scale-95">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
