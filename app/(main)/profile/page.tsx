'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import type { Profile, UserAchievements } from '@/types'
import { ACHIEVEMENTS } from '@/types'
import { getLevel } from '@/types'
import { getStorageJSON, setStorageJSON, todayStr, formatNumber, getMaxHearts, getHeartRegenMinutes } from '@/lib/utils'

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [achievements, setAchievements] = useState<UserAchievements>({ unlocked: [], perfectStreak: 0, totalWordsMastered: 0 })
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState(15)
  const [mounted, setMounted] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [hearts, setHearts] = useState(5)
  const [nextRegenMin, setNextRegenMin] = useState<number | null>(null)

  // Real-time heart regen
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
    if (p) { setProfile(p); setGoalInput(p.daily_goal) }
    setAchievements(getStorageJSON<UserAchievements>('user_achievements', { unlocked: [], perfectStreak: 0, totalWordsMastered: 0 }))
    setMounted(true)
  }, [])

  const recentAchievements = ACHIEVEMENTS.filter(a => achievements.unlocked.includes(a.id)).slice(-4).reverse()
  const unlockedCount = achievements.unlocked.length
  const level = profile ? getLevel(profile.total_xp) : 1
  const xpForNext = profile ? (() => {
    const { LEVEL_THRESHOLDS } = require('@/types')
    return level < LEVEL_THRESHOLDS.length ? LEVEL_THRESHOLDS[level] : Infinity
  })() : 100
  const xpForCurrent = profile ? (() => {
    const { LEVEL_THRESHOLDS } = require('@/types')
    return level > 0 ? LEVEL_THRESHOLDS[level - 1] : 0
  })() : 0
  const levelProgress = profile && xpForNext !== Infinity ? (profile.total_xp - xpForCurrent) / (xpForNext - xpForCurrent) : 1

  const updateGoal = (goal: number) => {
    if (!profile) return
    const updated = { ...profile, daily_goal: goal, updated_at: new Date().toISOString() }
    setStorageJSON('current_user', updated)
    setStorageJSON(`user_${profile.email}`, updated)
    setProfile(updated)
    setEditingGoal(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('current_user')
    router.push('/login')
  }

  if (!mounted || !profile) return <div className="min-h-screen bg-[#F5F5F0]" />

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-24">
      <div className="bg-gradient-to-br from-[#FF6B00] via-[#FF8534] to-[#FF9248] px-5 pt-safe pb-10 rounded-b-[28px]">
        <div className="flex items-center justify-between h-12 mb-4">
          <h1 className="text-lg font-bold text-white">我的</h1>
          <button onClick={() => setShowLogoutConfirm(true)} className="text-white/70 text-xs font-medium px-3 py-1 rounded-full bg-white/10">
            退出登录
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-3xl">
            {profile.nickname ? profile.nickname[0].toUpperCase() : '👤'}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{profile.nickname}</h2>
            <p className="text-white/60 text-xs mt-0.5">{profile.email}</p>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-5 space-y-3">
        {/* Stats row */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: '🔥', val: profile.streak_days, label: '连续' },
            { icon: '⭐', val: formatNumber(profile.total_xp), label: '经验' },
            { icon: '❤️', val: hearts, label: nextRegenMin ? `${nextRegenMin}分恢复` : '满心' },
            { icon: '🏅', val: unlockedCount, label: '成就' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-2xl p-3 text-center shadow-card">
              <span className="text-lg">{s.icon}</span>
              <p className="text-base font-extrabold text-[#1A1A1A] mt-0.5">{s.val}</p>
              <p className="text-[10px] text-[#999]">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Level card */}
        <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="bg-white rounded-2xl p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#FF6B00] rounded-xl flex items-center justify-center">
              <span className="text-white font-extrabold text-lg">Lv.{level}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[#1A1A1A]">学习等级</p>
                <p className="text-[11px] text-[#999]">{profile.total_xp} / {xpForNext === Infinity ? '∞' : xpForNext} XP</p>
              </div>
              <div className="h-2 bg-[#F0F0E8] rounded-full mt-1.5 overflow-hidden">
                <motion.div
                  className="h-full bg-[#FF6B00] rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, levelProgress * 100)}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Hearts detail card */}
        {hearts < getMaxHearts() && (
          <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-white rounded-2xl p-4 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {Array.from({ length: getMaxHearts() }).map((_, i) => (
                    <span key={i} className={`text-lg ${i < hearts ? '' : 'opacity-20'}`}>❤️</span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                {nextRegenMin && (
                  <p className="text-xs text-[#FF6B00] font-semibold">⏱ {nextRegenMin}分钟后恢复1颗</p>
                )}
                <p className="text-[10px] text-[#CCC] mt-0.5">每30分钟恢复1颗心</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Recent achievements */}
        {recentAchievements.length > 0 && (
          <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="bg-white rounded-2xl p-4 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-[14px] text-[#1A1A1A]">最近成就</h3>
              <button onClick={() => router.push('/achievements')} className="text-xs text-[#FF6B00] font-semibold">查看全部 →</button>
            </div>
            <div className="flex gap-3 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
              {recentAchievements.map(a => (
                <div key={a.id} className="shrink-0 w-20 text-center">
                  <div className="w-14 h-14 bg-[#FFF3E8] rounded-2xl flex items-center justify-center text-2xl mx-auto">
                    {a.icon}
                  </div>
                  <p className="text-[11px] font-semibold text-[#1A1A1A] mt-1.5 truncate">{a.title}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Settings */}
        <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="bg-white rounded-2xl overflow-hidden shadow-card">
          <div className="p-4 border-b border-[#F0F0F0]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#FFF3E8] rounded-xl flex items-center justify-center">
                  <span className="text-lg">🎯</span>
                </div>
                <div>
                  <p className="font-semibold text-[13px] text-[#1A1A1A]">每日目标</p>
                  <p className="text-[11px] text-[#999]">当前: {profile.daily_goal} 个词/天</p>
                </div>
              </div>
              <button onClick={() => setEditingGoal(true)} className="text-xs text-[#FF6B00] font-semibold px-3 py-1.5 rounded-lg bg-[#FF6B00]/5">
                修改
              </button>
            </div>
          </div>

          <button onClick={() => router.push('/stats')} className="w-full p-4 flex items-center gap-3 border-b border-[#F0F0F0] text-left">
            <div className="w-9 h-9 bg-[#F0F8FF] rounded-xl flex items-center justify-center">
              <span className="text-lg">📊</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[13px] text-[#1A1A1A]">学习统计</p>
              <p className="text-[11px] text-[#999]">查看详细学习数据</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
          </button>

          <button onClick={() => router.push('/achievements')} className="w-full p-4 flex items-center gap-3 border-b border-[#F0F0F0] text-left">
            <div className="w-9 h-9 bg-[#FFF8E1] rounded-xl flex items-center justify-center">
              <span className="text-lg">🏆</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[13px] text-[#1A1A1A]">成就殿堂</p>
              <p className="text-[11px] text-[#999]">{unlockedCount}/{ACHIEVEMENTS.length} 已解锁</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
          </button>

          <button onClick={() => router.push('/leaderboard')} className="w-full p-4 flex items-center gap-3 text-left">
            <div className="w-9 h-9 bg-[#F0FFF4] rounded-xl flex items-center justify-center">
              <span className="text-lg">🏅</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[13px] text-[#1A1A1A]">排行榜</p>
              <p className="text-[11px] text-[#999]">和好友比拼</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </motion.div>

        <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-center py-4">
          <p className="text-[11px] text-[#CCC]">LingoLeap v1.1.0</p>
          <p className="text-[10px] text-[#DDD] mt-0.5">图文并茂，轻松记单词</p>
        </motion.div>
      </div>

      {/* Edit goal modal */}
      {editingGoal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditingGoal(false)} />
          <motion.div initial={{ y: 200 }} animate={{ y: 0 }} className="relative bg-white w-full max-w-md rounded-t-3xl p-6 pb-safe">
            <h3 className="font-bold text-lg text-[#1A1A1A] mb-4 text-center">设置每日目标</h3>
            <div className="grid grid-cols-3 gap-3 mb-6">
              {[5, 10, 15, 20, 30, 50].map(n => (
                <button
                  key={n}
                  onClick={() => { setGoalInput(n); updateGoal(n) }}
                  className={`py-3 rounded-xl font-bold text-[15px] transition-all ${
                    goalInput === n ? 'bg-[#FF6B00] text-white shadow-glow' : 'bg-[#F5F5F0] text-[#666]'
                  }`}
                >
                  {n} 词
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Logout confirm */}
      {showLogoutConfirm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center px-8">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowLogoutConfirm(false)} />
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative bg-white rounded-3xl p-6 w-full max-w-sm text-center">
            <div className="text-4xl mb-3">👋</div>
            <h3 className="font-bold text-lg text-[#1A1A1A] mb-1">确定退出登录？</h3>
            <p className="text-sm text-[#999] mb-6">学习进度会保留，下次登录可继续</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLogoutConfirm(false)} className="flex-1 py-3 bg-[#F5F5F0] rounded-xl font-semibold text-[14px]">取消</button>
              <button onClick={handleLogout} className="flex-1 py-3 bg-[#FF4B4B] text-white rounded-xl font-semibold text-[14px]">退出</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
