'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { ACHIEVEMENTS } from '@/types'
import type { UserAchievements } from '@/types'
import { getStorageJSON } from '@/lib/utils'

const CATEGORIES = [
  { key: 'all', label: '全部' },
  { key: 'streak', label: '连续' },
  { key: 'xp', label: '经验' },
  { key: 'words', label: '词汇' },
  { key: 'speed', label: '速度' },
  { key: 'special', label: '特殊' },
] as const

export default function AchievementsPage() {
  const router = useRouter()
  const [filter, setFilter] = useState<string>('all')
  const [achievements, setAchievements] = useState<UserAchievements>({ unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setAchievements(getStorageJSON<UserAchievements>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 }))
    setMounted(true)
  }, [])

  const filtered = filter === 'all' ? ACHIEVEMENTS : ACHIEVEMENTS.filter(a => a.category === filter)
  const unlockedCount = ACHIEVEMENTS.filter(a => achievements.unlocked.includes(a.id)).length

  if (!mounted) return <div className="min-h-screen bg-[#F5F5F0]" />

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-24">
      <div className="bg-white px-4 pt-safe pb-4">
        <div className="flex items-center h-12">
          <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">成就殿堂</h1>
          <span className="text-xs text-[#FF6B00] font-bold">{unlockedCount}/{ACHIEVEMENTS.length}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-2 pb-3">
        <div className="h-2 bg-[#EEEEEE] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-[#FF6B00] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(unlockedCount / ACHIEVEMENTS.length) * 100}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </div>

      {/* Filter tabs */}
      <div className="px-4 pb-3 flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {CATEGORIES.map(c => (
          <button
            key={c.key}
            onClick={() => setFilter(c.key)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              filter === c.key ? 'bg-[#FF6B00] text-white shadow-glow' : 'bg-white text-[#999] shadow-card'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Achievement grid */}
      <div className="px-4 space-y-2.5">
        {filtered.map((ach, i) => {
          const unlocked = achievements.unlocked.includes(ach.id)
          return (
            <motion.div
              key={ach.id}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
                unlocked ? 'bg-white shadow-card' : 'bg-white/50 opacity-60'
              }`}
            >
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                unlocked ? 'bg-[#FFF3E8] shadow-sm' : 'bg-[#F5F5F0] grayscale'
              }`}>
                {ach.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className={`font-bold text-[14px] ${unlocked ? 'text-[#1A1A1A]' : 'text-[#CCC]'}`}>
                    {ach.title}
                  </h3>
                  {unlocked && (
                    <span className="text-[10px] bg-[#58CC02]/10 text-[#58CC02] px-2 py-0.5 rounded-full font-semibold">
                      已解锁
                    </span>
                  )}
                </div>
                <p className={`text-xs mt-0.5 ${unlocked ? 'text-[#999]' : 'text-[#CCC]'}`}>
                  {ach.description}
                </p>
              </div>
              {!unlocked && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DDD" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
