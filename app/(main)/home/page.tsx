'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { WORD_LIBRARIES } from '@/lib/words'
import type { LibraryData } from '@/lib/words'
import type { Profile, UserAchievements } from '@/types'
import { getLevel } from '@/types'
import { getStorageJSON, setStorageJSON, todayStr, getGreeting, getMotivationalQuote, getMaxHearts, getHeartRegenMinutes } from '@/lib/utils'

interface UnitProgressMap { [key: string]: string }

export default function HomePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [selectedLib, setSelectedLib] = useState<string | null>(null)
  const [unitProgress, setUnitProgress] = useState<UnitProgressMap>({})
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showLibPicker, setShowLibPicker] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [quote] = useState(getMotivationalQuote)
  const [hearts, setHearts] = useState(5)
  const [nextRegenMin, setNextRegenMin] = useState<number | null>(null)

  // Real-time heart regen timer
  useEffect(() => {
    if (!profile) return
    const compute = () => {
      const maxH = getMaxHearts()
      if (profile.hearts >= maxH) { setHearts(maxH); setNextRegenMin(null); return }
      if (!profile.hearts_updated_at) { setHearts(profile.hearts); setNextRegenMin(null); return }
      const elapsed = Date.now() - new Date(profile.hearts_updated_at).getTime()
      const regenMs = getHeartRegenMinutes() * 60 * 1000
      const regened = Math.floor(elapsed / regenMs)
      const newH = Math.min(maxH, profile.hearts + regened)
      setHearts(newH)
      if (newH < maxH) {
        setNextRegenMin(Math.ceil((regenMs - (elapsed % regenMs)) / 60000))
      } else {
        setNextRegenMin(null)
      }
    }
    compute()
    const interval = setInterval(compute, 15000)
    return () => clearInterval(interval)
  }, [profile])

  useEffect(() => {
    const p = getStorageJSON<Profile | null>('current_user', null)
    setProfile(p)
    let lib = localStorage.getItem('selected_library')
    if (lib && ['cet4', 'cet6', 'ielts'].includes(lib)) {
      lib = 'chuzhong'
      localStorage.setItem('selected_library', lib)
    }
    setSelectedLib(lib)
    if (lib) {
      const key = `progress_${lib}`
      setUnitProgress(getStorageJSON<UnitProgressMap>(key, {}))
    }
    const params = new URLSearchParams(window.location.search)
    if (params.get('onboarding') === 'true') setShowOnboarding(true)
    setMounted(true)
  }, [])

  const handleSelectLibrary = useCallback((lib: LibraryData) => {
    setSelectedLib(lib.id)
    localStorage.setItem('selected_library', lib.id)
    const key = `progress_${lib.id}`
    const existing = getStorageJSON<UnitProgressMap>(key, {})
    if (Object.keys(existing).length === 0) {
      const init: UnitProgressMap = {}
      lib.units.forEach((_, i) => { init[`unit_${i}`] = i === 0 ? 'unlocked' : 'locked' })
      setStorageJSON(key, init)
      setUnitProgress(init)
    } else {
      setUnitProgress(existing)
    }
    setShowLibPicker(false)
  }, [])

  const handleStartUnit = useCallback((unitIndex: number) => {
    if (hearts <= 0) return // Can't start with no hearts
    if (unitProgress[`unit_${unitIndex}`] === 'locked') return
    router.push(`/learn/${unitIndex}`)
  }, [unitProgress, router, hearts])

  const handleSetGoal = (goal: number) => {
    if (!profile) return
    const updated = { ...profile, daily_goal: goal, updated_at: new Date().toISOString() }
    setStorageJSON('current_user', updated)
    setStorageJSON(`user_${profile.email}`, updated)
    setProfile(updated)
    setShowOnboarding(false)
  }

  const currentLib = WORD_LIBRARIES.find(l => l.id === selectedLib)
  const todayLearned = getStorageJSON<number>(`learned_${todayStr()}`, 0)
  const dailyGoal = profile?.daily_goal || 15
  const dailyProgress = Math.min(1, todayLearned / dailyGoal)
  const achievements = getStorageJSON<UserAchievements>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })
  const totalMastered = achievements.totalWordsMastered

  if (!mounted) return <div className="min-h-screen bg-[#F5F5F0]" />

  // ====== Onboarding ======
  if (showOnboarding) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-8">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-sm text-center">
          <motion.div animate={{ rotate: [0, -10, 10, -5, 5, 0] }} transition={{ delay: 0.3, duration: 0.6 }} className="text-6xl mb-6">🎉</motion.div>
          <h2 className="text-[24px] font-extrabold text-[#1A1A1A] mb-2">欢迎加入 LingoLeap!</h2>
          <p className="text-sm text-[#999] mb-10">设置每日目标，开始你的词汇冒险</p>
          <div className="grid grid-cols-2 gap-3 mb-8">
            {[10, 15, 20, 30].map(n => (
              <motion.button key={n} whileTap={{ scale: 0.95 }} onClick={() => handleSetGoal(n)}
                className={`py-4 rounded-2xl font-bold text-[15px] transition-all ${profile?.daily_goal === n ? 'bg-[#FF6B00] text-white shadow-glow' : 'bg-[#F5F5F0] text-[#666] hover:bg-[#EEEEEE]'}`}>
                {n} 个/天
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  // ====== Library Picker ======
  if (!selectedLib || showLibPicker) {
    return (
      <div className="min-h-screen bg-[#F5F5F0]">
        <div className="bg-white px-5 pt-safe pb-4">
          <div className="flex items-center h-12">
            {selectedLib && (
              <button onClick={() => setShowLibPicker(false)} className="w-10 h-10 flex items-center justify-center rounded-xl">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
            )}
            <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">选择词书</h1>
          </div>
        </div>
        <div className="px-4 py-4 space-y-3">
          {WORD_LIBRARIES.map((lib, i) => {
            const totalWords = lib.units.reduce((s, u) => s + u.words.length, 0)
            return (
              <motion.button key={lib.id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.08 }} whileTap={{ scale: 0.98 }}
                onClick={() => handleSelectLibrary(lib)}
                className="w-full flex items-center gap-4 bg-white rounded-2xl p-4 text-left shadow-card active:shadow-sm transition-all">
                <div className="w-16 h-16 bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-md">
                  {lib.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[16px] text-[#1A1A1A]">{lib.name}</h3>
                  <p className="text-xs text-[#999] mt-1 line-clamp-1">{lib.description}</p>
                  <p className="text-xs text-[#CCC] mt-1">{totalWords} 词 · {lib.units.length} 单元</p>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
              </motion.button>
            )
          })}
        </div>
      </div>
    )
  }

  if (!currentLib) return <div className="min-h-screen bg-[#F5F5F0]" />

  // ====== Main Home ======
  const completedCount = Object.values(unitProgress).filter(v => v === 'completed').length
  const totalWords = currentLib.units.reduce((s, u) => s + u.words.length, 0)
  const learnedWords = currentLib.units.filter((_, i) => unitProgress[`unit_${i}`] === 'completed').reduce((s, u) => s + u.words.length, 0)

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-4">
      {/* Header card */}
      <div className="bg-gradient-to-br from-[#FF6B00] via-[#FF8534] to-[#FF9248] px-5 pt-safe pb-8 rounded-b-[28px] shadow-glow">
        <div className="flex items-center justify-between h-12 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></svg>
            </div>
            <div>
              <p className="text-white font-bold text-sm">{getGreeting()} 👋</p>
              <p className="text-white/60 text-[10px]">{profile?.nickname || '学习者'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Hearts with regen timer */}
            <div className="flex items-center gap-1 bg-white/15 rounded-full px-2.5 py-1">
              <span className={`text-sm ${hearts <= 2 ? 'animate-heart-beat' : ''}`}>❤️</span>
              <span className="text-white font-bold text-xs">{hearts}</span>
              {nextRegenMin && hearts < getMaxHearts() && (
                <span className="text-white/50 text-[9px] ml-0.5">⏱{nextRegenMin}m</span>
              )}
            </div>
            {/* Streak */}
            {profile && profile.streak_days > 0 && (
              <div className="flex items-center gap-1 bg-white/15 rounded-full px-2.5 py-1">
                <span className="text-sm animate-fire">🔥</span>
                <span className="text-white font-bold text-xs">{profile.streak_days}</span>
              </div>
            )}
          </div>
        </div>

        {/* Daily progress ring */}
        <div className="flex items-center gap-5">
          <div className="relative w-20 h-20 shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" stroke="rgba(255,255,255,0.2)" strokeWidth="6" fill="none" />
              <motion.circle cx="40" cy="40" r="34" stroke="white" strokeWidth="6" fill="none" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 34}
                initial={{ strokeDashoffset: 2 * Math.PI * 34 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 34 * (1 - dailyProgress) }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-white font-extrabold text-lg">{todayLearned}</span>
              <span className="text-white/60 text-[10px]">/{dailyGoal}词</span>
            </div>
          </div>

          <div className="flex-1">
            <p className="text-white font-bold text-base">
              {dailyProgress >= 1 ? '今日目标已完成! 🎉' : `还差 ${Math.max(0, dailyGoal - todayLearned)} 个词`}
            </p>
            <p className="text-white/70 text-xs mt-1">{quote}</p>
            {dailyProgress >= 1 && (
              <motion.p initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-white text-xs mt-1 font-semibold">
                ✅ 继续学习可获得额外经验
              </motion.p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-3">
        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-2.5">
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push('/practice')}
            className="bg-white rounded-2xl p-3.5 text-center shadow-card">
            <div className="text-2xl mb-1">🎯</div>
            <p className="text-xs font-bold text-[#1A1A1A]">随机练习</p>
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push('/review')}
            className="bg-white rounded-2xl p-3.5 text-center shadow-card">
            <div className="text-2xl mb-1">🔄</div>
            <p className="text-xs font-bold text-[#1A1A1A]">智能复习</p>
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push('/stats')}
            className="bg-white rounded-2xl p-3.5 text-center shadow-card">
            <div className="text-2xl mb-1">📊</div>
            <p className="text-xs font-bold text-[#1A1A1A]">学习统计</p>
          </motion.button>
        </div>

        {/* Hearts depleted warning */}
        {hearts <= 0 && (
          <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="bg-[#FFF0F0] border border-[#FF4B4B]/20 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">💔</span>
            <div className="flex-1">
              <p className="font-bold text-[13px] text-[#FF4B4B]">心用完了</p>
              <p className="text-[11px] text-[#999]">
                {nextRegenMin ? `${nextRegenMin}分钟后恢复1颗心` : '每30分钟恢复1颗心'}
              </p>
            </div>
          </motion.div>
        )}

        {/* Current book card */}
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => setShowLibPicker(true)}
          className="w-full flex items-center gap-4 bg-white rounded-2xl p-4 shadow-card text-left">
          <div className="w-14 h-14 bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-sm">
            {currentLib.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-[15px] text-[#1A1A1A]">{currentLib.name}</h3>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-[#999]">{totalWords} 词</span>
              <span className="text-xs text-[#58CC02] font-semibold">已学 {learnedWords}</span>
            </div>
            <div className="h-1.5 bg-[#F0F0E8] rounded-full overflow-hidden mt-2">
              <motion.div className="h-full bg-[#58CC02] rounded-full progress-striped"
                initial={{ width: 0 }}
                animate={{ width: `${totalWords > 0 ? (learnedWords / totalWords * 100) : 0}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
          <span className="text-xs text-[#FF6B00] font-semibold">换书</span>
        </motion.button>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: '🔥', val: profile?.streak_days || 0, label: '连续天数' },
            { icon: '⭐', val: profile?.total_xp || 0, label: '总经验' },
            { icon: '🏅', val: achievements.unlocked.length, label: '成就' },
            { icon: '📖', val: totalMastered, label: '已掌握' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-2xl p-3 text-center shadow-card">
              <span className="text-lg">{s.icon}</span>
              <p className="text-base font-extrabold text-[#1A1A1A] mt-0.5">{s.val}</p>
              <p className="text-[10px] text-[#999]">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Unit Map */}
        <div className="bg-white rounded-2xl p-4 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[15px] text-[#1A1A1A]">单元地图</h2>
            <span className="text-xs text-[#999]">{completedCount}/{currentLib.units.length} 已完成</span>
          </div>

          <div className="space-y-2.5">
            {currentLib.units.map((unit, i) => {
              const status = unitProgress[`unit_${i}`] || 'locked'
              const isLocked = status === 'locked'
              const isCompleted = status === 'completed'

              return (
                <motion.button key={i} initial={{ x: i % 2 === 0 ? -12 : 12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.04 }}
                  whileTap={!isLocked ? { scale: 0.98 } : undefined}
                  onClick={() => handleStartUnit(i)}
                  disabled={isLocked || hearts <= 0}
                  className={`w-full flex items-center gap-3.5 rounded-2xl p-3.5 text-left transition-all ${
                    isLocked ? 'bg-[#F5F5F0] opacity-50' : isCompleted ? 'bg-[#F0FFF4] border border-[#58CC02]/20' : 'bg-[#FFF3E8] border border-[#FF6B00]/20'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0 ${
                    isLocked ? 'bg-[#DDD]' : isCompleted ? 'bg-[#58CC02]' : 'bg-[#FF6B00]'
                  }`}>
                    {isLocked ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    ) : isCompleted ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold text-[14px] ${isLocked ? 'text-[#CCC]' : 'text-[#1A1A1A]'}`}>
                      {unit.name}
                    </h3>
                    <p className="text-xs text-[#999] mt-0.5">{unit.words.length} 个单词</p>
                  </div>
                  {!isLocked && (
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
                    </div>
                  )}
                </motion.button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
