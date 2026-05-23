'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import type { Profile, UserAchievements } from '@/types'
import { getStorageJSON, todayStr, formatNumber } from '@/lib/utils'

export default function StatsPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [mounted, setMounted] = useState(false)
  const [achievements, setAchievements] = useState<UserAchievements>({ unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })

  useEffect(() => {
    setProfile(getStorageJSON<Profile | null>('current_user', null))
    setAchievements(getStorageJSON<UserAchievements>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 }))
    setMounted(true)
  }, [])

  // Build last 30 days heatmap
  const heatmap = useMemo(() => {
    const days = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const count = getStorageJSON<number>(`learned_${dateStr}`, 0)
      days.push({ date: dateStr, count, day: d.getDay() })
    }
    return days
  }, [])

  const weeklyData = useMemo(() => {
    const days = ['日', '一', '二', '三', '四', '五', '六']
    const data = days.map((label, i) => {
      const d = new Date()
      d.setDate(d.getDate() - d.getDay() + i)
      const dateStr = d.toISOString().split('T')[0]
      return { label, count: getStorageJSON<number>(`learned_${dateStr}`, 0) }
    })
    return data
  }, [])

  const todayLearned = getStorageJSON<number>(`learned_${todayStr()}`, 0)
  const totalStudyDays = heatmap.filter(d => d.count > 0).length
  const totalWordsLearned = heatmap.reduce((s, d) => s + d.count, 0)
  const maxDay = Math.max(...weeklyData.map(d => d.count), 1)

  if (!mounted) return <div className="min-h-screen bg-[#F5F5F0]" />

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-24">
      <div className="bg-white px-4 pt-safe pb-4">
        <div className="flex items-center h-12">
          <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">学习统计</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Today highlight */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-2xl p-5 text-white shadow-glow">
          <p className="text-white/70 text-sm">今日学习</p>
          <div className="flex items-end gap-3 mt-1">
            <p className="text-4xl font-extrabold">{todayLearned}</p>
            <p className="text-white/60 text-sm mb-1">/ {profile?.daily_goal || 15} 个词</p>
          </div>
          <div className="h-2 bg-white/20 rounded-full mt-3 overflow-hidden">
            <motion.div
              className="h-full bg-white rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (todayLearned / (profile?.daily_goal || 15)) * 100)}%` }}
              transition={{ duration: 0.8 }}
            />
          </div>
        </motion.div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { icon: '🔥', val: profile?.streak_days || 0, label: '连续天数', color: '#FF6B00' },
            { icon: '📖', val: totalWordsLearned, label: '累计学词', color: '#1CB0F6' },
            { icon: '📅', val: totalStudyDays, label: '学习天数', color: '#58CC02' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.06 }} className="bg-white rounded-2xl p-3 text-center shadow-card">
              <span className="text-xl">{s.icon}</span>
              <p className="text-xl font-extrabold text-[#1A1A1A] mt-1">{formatNumber(s.val)}</p>
              <p className="text-[10px] text-[#999]">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Weekly bar chart */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="bg-white rounded-2xl p-4 shadow-card">
          <h3 className="font-bold text-[14px] text-[#1A1A1A] mb-4">本周学习</h3>
          <div className="flex items-end gap-2 h-32">
            {weeklyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-[#999]">{d.count || ''}</span>
                <div className="w-full bg-[#F0F0E8] rounded-t-lg relative" style={{ height: '100%' }}>
                  <motion.div
                    className="absolute bottom-0 left-0 right-0 rounded-t-lg"
                    style={{ backgroundColor: d.count > 0 ? '#FF6B00' : '#E8E8E0' }}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(4, (d.count / maxDay) * 100)}%` }}
                    transition={{ duration: 0.5, delay: i * 0.05 }}
                  />
                </div>
                <span className={`text-[10px] ${d.label === ['日','一','二','三','四','五','六'][new Date().getDay()] ? 'text-[#FF6B00] font-bold' : 'text-[#CCC]'}`}>{d.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Heatmap */}
        <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="bg-white rounded-2xl p-4 shadow-card">
          <h3 className="font-bold text-[14px] text-[#1A1A1A] mb-3">学习热力图（30天）</h3>
          <div className="flex flex-wrap gap-[3px]">
            {heatmap.map((d, i) => (
              <div
                key={i}
                className="heatmap-cell"
                title={`${d.date}: ${d.count}词`}
                style={{
                  backgroundColor: d.count === 0 ? '#F0F0E8' :
                    d.count < 5 ? '#FFD9B3' :
                    d.count < 10 ? '#FFB366' :
                    d.count < 20 ? '#FF8C1A' : '#FF6B00'
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 mt-2 justify-end">
            <span className="text-[10px] text-[#CCC]">少</span>
            {['#F0F0E8', '#FFD9B3', '#FFB366', '#FF8C1A', '#FF6B00'].map((c, i) => (
              <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
            ))}
            <span className="text-[10px] text-[#CCC]">多</span>
          </div>
        </motion.div>

        {/* Level progress */}
        {profile && (
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="bg-white rounded-2xl p-4 shadow-card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-[14px] text-[#1A1A1A]">等级进度</h3>
              <span className="text-xs text-[#FF6B00] font-semibold">Lv.{profile.level}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-[#FFF3E8] rounded-xl flex items-center justify-center">
                <span className="text-2xl font-extrabold text-[#FF6B00]">{profile.level}</span>
              </div>
              <div className="flex-1">
                <div className="h-2 bg-[#F0F0E8] rounded-full overflow-hidden">
                  <div className="h-full bg-[#FF6B00] rounded-full progress-striped" style={{ width: '60%' }} />
                </div>
                <p className="text-[11px] text-[#999] mt-1">{formatNumber(profile.total_xp)} XP</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
