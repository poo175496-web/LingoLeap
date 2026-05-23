'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { WORD_LIBRARIES, getLibraryById } from '@/lib/words'
import type { Word } from '@/types'
import { sm2, qualityFromCorrect } from '@/lib/srs'
import { getStorageJSON, setStorageJSON, todayStr, shuffle } from '@/lib/utils'
import { getWordEmoji } from '@/lib/word-visuals'
import { playCorrect, playWrong, playComplete } from '@/lib/sounds'

interface SRSItem {
  word: Word
  easeFactor: number
  interval: number
  repetitions: number
  nextReview: string
}

function toWord(wd: { english: string; chinese: string; phonetic: string; part_of_speech: string; example_en: string; example_cn: string }, index: number, unitId: string): Word {
  return { id: `${unitId}_${index}`, unit_id: unitId, english: wd.english, chinese: wd.chinese, phonetic: wd.phonetic, part_of_speech: wd.part_of_speech, example_en: wd.example_en, example_cn: wd.example_cn, audio_url: null, difficulty: 1 }
}

function speak(text: string) {
  if (typeof window === 'undefined') return
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.speak(u)
}

type ReviewMode = 'flip' | 'quiz'

export default function ReviewPage() {
  const router = useRouter()
  const [mode, setMode] = useState<ReviewMode>('flip')
  const [reviewItems, setReviewItems] = useState<SRSItem[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [selfAssessment, setSelfAssessment] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [xpEarned, setXpEarned] = useState(0)
  const [isDone, setIsDone] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const libId = localStorage.getItem('selected_library')
    const lib = libId ? getLibraryById(libId) : null
    if (!lib) { setMounted(true); return }

    const allWords = lib.units.flatMap((u, ui) => u.words.map((w, wi) => toWord(w, wi, String(ui))))
    const srsData = getStorageJSON<Record<string, { easeFactor: number; interval: number; repetitions: number; nextReview: string }>>(`srs_${libId}`, {})

    // Get words due for review or new words
    const now = new Date()
    const due: SRSItem[] = []
    const newWords: SRSItem[] = []

    allWords.forEach(w => {
      const srs = srsData[w.english]
      if (srs) {
        const next = new Date(srs.nextReview)
        if (next <= now) {
          due.push({ word: w, easeFactor: srs.easeFactor, interval: srs.interval, repetitions: srs.repetitions, nextReview: srs.nextReview })
        }
      } else {
        newWords.push({ word: w, easeFactor: 2.5, interval: 0, repetitions: 0, nextReview: new Date().toISOString() })
      }
    })

    // If no due words, add some new words
    const items = due.length > 0 ? shuffle(due).slice(0, 20) : shuffle(newWords).slice(0, 15)
    setReviewItems(items)
    setMounted(true)
  }, [])

  const current = reviewItems[currentIdx]
  const progress = reviewItems.length > 0 ? currentIdx / reviewItems.length : 0

  // Generate quiz options for current word
  const quizOptions = useMemo(() => {
    if (!current || mode !== 'quiz') return []
    const libId = typeof window !== 'undefined' ? localStorage.getItem('selected_library') : null
    const lib = libId ? getLibraryById(libId) : null
    if (!lib) return []
    const allWords = lib.units.flatMap(u => u.words)
    const wrongs = shuffle(allWords.filter(w => w.english !== current.word.english)).slice(0, 3)
    const options = shuffle([current.word.chinese, ...wrongs.map(w => w.chinese)])
    return options
  }, [current, mode])

  const correctOptionIdx = quizOptions.indexOf(current?.word.chinese || '')

  const handleFlip = () => setFlipped(!flipped)

  const handleSelfAssess = useCallback((quality: number) => {
    if (!current) return
    const result = sm2(quality, { easeFactor: current.easeFactor, interval: current.interval, repetitions: current.repetitions })

    // Save SRS data
    const libId = localStorage.getItem('selected_library')
    if (libId) {
      const key = `srs_${libId}`
      const data = getStorageJSON<Record<string, any>>(key, {})
      data[current.word.english] = { easeFactor: result.easeFactor, interval: result.interval, repetitions: result.repetitions, nextReview: result.nextReview.toISOString() }
      setStorageJSON(key, data)
    }

    const isCorrect = quality >= 3
    if (isCorrect) { setXpEarned(x => x + 8); playCorrect() }
    else { playWrong() }
    setSelfAssessment(quality)
    setReviewed(r => r + 1)

    setTimeout(() => {
      if (currentIdx >= reviewItems.length - 1) {
        setIsDone(true)
      } else {
        setCurrentIdx(i => i + 1)
        setFlipped(false)
        setSelfAssessment(null)
      }
    }, 600)
  }, [current, currentIdx, reviewItems.length])

  const handleQuizAnswer = useCallback((idx: number) => {
    if (showFeedback || !current) return
    const correct = idx === correctOptionIdx
    setSelected(idx); setIsCorrect(correct); setShowFeedback(true)
    const quality = qualityFromCorrect(correct, 3000)
    const result = sm2(quality, { easeFactor: current.easeFactor, interval: current.interval, repetitions: current.repetitions })
    const libId = localStorage.getItem('selected_library')
    if (libId) {
      const key = `srs_${libId}`
      const data = getStorageJSON<Record<string, any>>(key, {})
      data[current.word.english] = { easeFactor: result.easeFactor, interval: result.interval, repetitions: result.repetitions, nextReview: result.nextReview.toISOString() }
      setStorageJSON(key, data)
    }
    if (correct) { setXpEarned(x => x + 10); playCorrect() }
    else { playWrong() }
    setReviewed(r => r + 1)
  }, [current, correctOptionIdx, showFeedback])

  const handleQuizNext = useCallback(() => {
    if (currentIdx >= reviewItems.length - 1) { setIsDone(true); return }
    setSelected(null); setShowFeedback(false); setCurrentIdx(i => i + 1); setFlipped(false)
  }, [currentIdx, reviewItems.length])

  if (!mounted) return <div className="min-h-screen bg-white" />

  // No review items
  if (reviewItems.length === 0 && mounted) {
    return (
      <div className="min-h-screen bg-[#F5F5F0]">
        <div className="bg-white px-4 pt-safe pb-4">
          <div className="flex items-center h-12">
            <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">智能复习</h1>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center px-8 py-20">
          <div className="text-6xl mb-6">✨</div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">暂无待复习单词</h2>
          <p className="text-sm text-[#999] text-center mb-8">先去学习一些新单词吧，它们会自动出现在复习列表中</p>
          <button onClick={() => router.push('/home')} className="py-3 px-8 bg-[#FF6B00] text-white font-semibold rounded-2xl active:scale-[0.98]">去学习</button>
        </div>
      </div>
    )
  }

  // Done
  if (isDone) {
    // Play completion sound
    playComplete()
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-8">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <div className="text-6xl mb-6">🎉</div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">复习完成!</h2>
          <p className="text-sm text-[#999] mb-8">已复习 {reviewed} 个单词</p>
          <div className="flex gap-3 mb-6">
            <div className="flex-1 bg-[#FFF8F0] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#FF6B00]">+{xpEarned}</p>
              <p className="text-xs text-[#999] mt-1">经验</p>
            </div>
            <div className="flex-1 bg-[#F0F8FF] rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#1CB0F6]">{reviewed}</p>
              <p className="text-xs text-[#999] mt-1">已复习</p>
            </div>
          </div>
          <button onClick={() => router.push('/home')} className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-2xl active:scale-[0.98] shadow-md">返回首页</button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col">
      {/* Top bar */}
      <div className="bg-white px-4 pt-safe pb-3">
        <div className="flex items-center h-12">
          <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">智能复习</h1>
          <div className="flex items-center gap-1 bg-[#F5F5F0] rounded-full px-3 py-1">
            <span className="text-xs text-[#999]">{currentIdx + 1}/{reviewItems.length}</span>
          </div>
        </div>
        <div className="h-1.5 bg-[#EEEEEE] rounded-full overflow-hidden mt-1">
          <motion.div className="h-full bg-[#58CC02] rounded-full" animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.3 }} />
        </div>
      </div>

      {/* Mode toggle */}
      <div className="px-4 pt-3">
        <div className="flex bg-white rounded-xl p-1 shadow-sm">
          <button onClick={() => setMode('flip')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode === 'flip' ? 'bg-[#FF6B00] text-white shadow-sm' : 'text-[#999]'}`}>
            翻卡模式
          </button>
          <button onClick={() => setMode('quiz')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode === 'quiz' ? 'bg-[#FF6B00] text-white shadow-sm' : 'text-[#999]'}`}>
            答题模式
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col px-4 py-4">
        <AnimatePresence mode="wait">
          <motion.div key={`${currentIdx}-${mode}`} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} transition={{ duration: 0.2 }} className="flex-1 flex flex-col">
            {mode === 'flip' ? (
              /* ====== FLIP MODE ====== */
              <div className="flex-1 flex flex-col items-center justify-center">
                <motion.div
                  onClick={handleFlip}
                  whileTap={{ scale: 0.98 }}
                  className="w-full max-w-sm min-h-[280px] cursor-pointer"
                  style={{ perspective: 1000 }}
                >
                  <motion.div
                    animate={{ rotateY: flipped ? 180 : 0 }}
                    transition={{ duration: 0.5 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative w-full h-full"
                  >
                    {/* Front */}
                    <div className="absolute inset-0 bg-white rounded-3xl p-8 flex flex-col items-center justify-center shadow-elevated" style={{ backfaceVisibility: 'hidden' }}>
                      {(() => { const emoji = getWordEmoji(current?.word.english || ''); return emoji ? <span className="text-5xl mb-3">{emoji}</span> : null })()}
                      <p className="text-[36px] font-extrabold text-[#1A1A1A] mb-2">{current?.word.english}</p>
                      <p className="text-sm text-[#999] mb-4">{current?.word.phonetic}</p>
                      <button onClick={(e) => { e.stopPropagation(); speak(current?.word.english || '') }} className="w-12 h-12 bg-[#FF6B00]/10 rounded-xl flex items-center justify-center">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF6B00" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                      </button>
                      <p className="text-xs text-[#CCC] mt-6">点击翻转查看释义</p>
                    </div>
                    {/* Back */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-3xl p-8 flex flex-col items-center justify-center shadow-elevated text-white" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                      <p className="text-[28px] font-bold mb-1">{current?.word.chinese}</p>
                      <p className="text-sm opacity-80 mb-2">{current?.word.part_of_speech}</p>
                      {current?.word.example_en && (
                        <div className="mt-4 text-center">
                          <p className="text-sm opacity-90 leading-relaxed">{current.word.example_en}</p>
                          <p className="text-xs opacity-60 mt-1">{current.word.example_cn}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </motion.div>

                {/* Self-assessment buttons */}
                {flipped && (
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-6 w-full max-w-sm space-y-2">
                    <p className="text-xs text-[#999] text-center mb-2">你记住了吗？</p>
                    <div className="grid grid-cols-3 gap-2">
                      <button onClick={() => handleSelfAssess(1)} className="py-3 bg-[#FF4B4B]/10 text-[#FF4B4B] rounded-xl font-semibold text-sm">😭 没记住</button>
                      <button onClick={() => handleSelfAssess(3)} className="py-3 bg-[#FFB300]/10 text-[#FFB300] rounded-xl font-semibold text-sm">🤔 模糊</button>
                      <button onClick={() => handleSelfAssess(5)} className="py-3 bg-[#58CC02]/10 text-[#58CC02] rounded-xl font-semibold text-sm">😎 记住了</button>
                    </div>
                  </motion.div>
                )}
              </div>
            ) : (
              /* ====== QUIZ MODE ====== */
              <div className="flex-1 flex flex-col">
                <p className="text-xs text-[#999] font-medium mb-4">选择正确的中文释义</p>
                <div className="mb-8">
                  <p className="text-[32px] font-bold text-[#1A1A1A] mb-1">{current?.word.english}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-[#999]">{current?.word.phonetic}</p>
                    <button onClick={() => speak(current?.word.english || '')} className="text-[#FF6B00]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {quizOptions.map((opt, i) => {
                    const isSel = selected === i; const isCorr = i === correctOptionIdx
                    let cls = 'bg-white border-[#EEEEEE]'
                    if (showFeedback) {
                      if (isCorr) cls = 'bg-[#F0FFF4] border-[#4CAF50]'
                      else if (isSel && !isCorrect) cls = 'bg-[#FFF0F0] border-[#F44336] animate-shake'
                      else cls = 'bg-[#FAFAFA] border-[#EEEEEE] opacity-50'
                    }
                    return (
                      <button key={i} onClick={() => !showFeedback && handleQuizAnswer(i)}
                        className={`flex items-center gap-3 p-4 border-2 rounded-2xl text-left transition-all ${cls}`}>
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${showFeedback && isCorr ? 'bg-[#4CAF50] text-white' : showFeedback && isSel && !isCorrect ? 'bg-[#F44336] text-white' : 'bg-[#F5F5F5] text-[#999]'}`}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="flex-1 text-[15px] font-medium">{opt}</span>
                      </button>
                    )
                  })}
                </div>
                {showFeedback && (
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-6">
                    <button onClick={handleQuizNext} className="w-full py-[14px] bg-[#FF6B00] text-white font-semibold rounded-2xl active:scale-[0.98]">
                      下一题
                    </button>
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
