'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import type { Profile } from '@/types'
import { getStorageJSON, formatNumber } from '@/lib/utils'

interface LeaderboardEntry {
  rank: number
  name: string
  avatar: string
  xp: number
  streak: number
  isMe: boolean
}

// Generate mock leaderboard with user's real data
function generateLeaderboard(profile: Profile): LeaderboardEntry[] {
  const mockNames = ['学霸小王', '英语达人Lucy', '学神张三', '词汇女王', '努力的小李', '坚持者Amy', '晨读小赵', '夜猫子阿明', '进步少年', '勤奋蜗牛', '快乐学英语', '单词猎人', '知识探险家', '语言小天才']
  const avatars = ['🧑‍🎓', '👩‍💻', '👨‍🎓', '👩‍🏫', '🧑‍🔧', '👩‍🎨', '👨‍🍳', '🧑‍🚀', '👩‍🔬', '👨‍⚕️', '🧑‍🌾', '👩‍✈️', '👨‍🚒', '🧑‍🎤']

  const entries: LeaderboardEntry[] = mockNames.map((name, i) => ({
    rank: i + 1,
    name,
    avatar: avatars[i % avatars.length],
    xp: Math.floor(Math.random() * 8000) + 500,
    streak: Math.floor(Math.random() * 60) + 1,
    isMe: false,
  }))

  // Add the real user
  const myEntry: LeaderboardEntry = {
    rank: 0,
    name: profile.nickname,
    avatar: profile.nickname ? profile.nickname[0].toUpperCase() : '👤',
    xp: profile.total_xp,
    streak: profile.streak_days,
    isMe: true,
  }
  entries.push(myEntry)

  // Sort by XP
  entries.sort((a, b) => b.xp - a.xp)
  entries.forEach((e, i) => { e.rank = i + 1 })

  return entries
}

export default function LeaderboardPage() {
  const router = useRouter()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [tab, setTab] = useState<'xp' | 'streak'>('xp')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const p = getStorageJSON<Profile | null>('current_user', null)
    if (p) setEntries(generateLeaderboard(p))
    setMounted(true)
  }, [])

  const sorted = tab === 'xp' ? [...entries].sort((a, b) => b.xp - a.xp) : [...entries].sort((a, b) => b.streak - a.streak)
  sorted.forEach((e, i) => { e.rank = i + 1 })

  const myEntry = sorted.find(e => e.isMe)

  if (!mounted) return <div className="min-h-screen bg-[#F5F5F0]" />

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-24">
      <div className="bg-white px-4 pt-safe pb-4">
        <div className="flex items-center h-12">
          <button onClick={() => router.push('/home')} className="w-10 h-10 flex items-center justify-center rounded-xl">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 className="text-lg font-bold text-[#1A1A1A] flex-1 text-center">排行榜</h1>
        </div>
      </div>

      {/* Tab toggle */}
      <div className="px-4 pt-2 pb-3">
        <div className="flex bg-white rounded-xl p-1 shadow-sm">
          <button onClick={() => setTab('xp')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === 'xp' ? 'bg-[#FF6B00] text-white shadow-sm' : 'text-[#999]'}`}>
            🏆 经验榜
          </button>
          <button onClick={() => setTab('streak')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === 'streak' ? 'bg-[#FF6B00] text-white shadow-sm' : 'text-[#999]'}`}>
            🔥 连续榜
          </button>
        </div>
      </div>

      {/* Top 3 podium */}
      {sorted.length >= 3 && (
        <div className="px-4 mb-4">
          <div className="bg-gradient-to-br from-[#FFF8F0] to-[#FFF3E8] rounded-2xl p-6 shadow-card">
            <div className="flex items-end justify-center gap-4">
              {/* 2nd place */}
              <div className="text-center flex-1">
                <div className="w-12 h-12 bg-[#C0C0C0] rounded-full flex items-center justify-center text-lg mx-auto shadow-sm">
                  {sorted[1].avatar}
                </div>
                <p className="text-xs font-bold text-[#1A1A1A] mt-2 truncate">{sorted[1].name}</p>
                <p className="text-[10px] text-[#999]">{tab === 'xp' ? formatNumber(sorted[1].xp) + ' XP' : sorted[1].streak + '天'}</p>
                <div className="h-16 bg-[#C0C0C0]/20 rounded-t-xl mt-2 flex items-center justify-center">
                  <span className="text-lg font-extrabold text-[#C0C0C0]">2</span>
                </div>
              </div>
              {/* 1st place */}
              <div className="text-center flex-1">
                <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
                  <div className="text-xl mb-1">👑</div>
                </motion.div>
                <div className="w-14 h-14 bg-[#FFD700] rounded-full flex items-center justify-center text-xl mx-auto shadow-md">
                  {sorted[0].avatar}
                </div>
                <p className="text-xs font-bold text-[#1A1A1A] mt-2 truncate">{sorted[0].name}</p>
                <p className="text-[10px] text-[#999]">{tab === 'xp' ? formatNumber(sorted[0].xp) + ' XP' : sorted[0].streak + '天'}</p>
                <div className="h-24 bg-[#FFD700]/20 rounded-t-xl mt-2 flex items-center justify-center">
                  <span className="text-xl font-extrabold text-[#FFD700]">1</span>
                </div>
              </div>
              {/* 3rd place */}
              <div className="text-center flex-1">
                <div className="w-12 h-12 bg-[#CD7F32] rounded-full flex items-center justify-center text-lg mx-auto shadow-sm">
                  {sorted[2].avatar}
                </div>
                <p className="text-xs font-bold text-[#1A1A1A] mt-2 truncate">{sorted[2].name}</p>
                <p className="text-[10px] text-[#999]">{tab === 'xp' ? formatNumber(sorted[2].xp) + ' XP' : sorted[2].streak + '天'}</p>
                <div className="h-12 bg-[#CD7F32]/20 rounded-t-xl mt-2 flex items-center justify-center">
                  <span className="text-lg font-extrabold text-[#CD7F32]">3</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="px-4 space-y-2">
        {sorted.map((entry, i) => (
          <motion.div
            key={i}
            initial={{ x: 12, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: i * 0.03 }}
            className={`flex items-center gap-3 p-3 rounded-2xl ${
              entry.isMe ? 'bg-[#FFF3E8] border-2 border-[#FF6B00]/30 shadow-sm' : 'bg-white shadow-card'
            }`}
          >
            <span className={`w-7 text-center font-bold text-sm ${entry.rank <= 3 ? 'text-[#FF6B00]' : 'text-[#CCC]'}`}>
              {entry.rank}
            </span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
              entry.isMe ? 'bg-[#FF6B00] text-white' : 'bg-[#F5F5F0]'
            }`}>
              {entry.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`font-semibold text-[13px] truncate ${entry.isMe ? 'text-[#FF6B00]' : 'text-[#1A1A1A]'}`}>
                {entry.name} {entry.isMe && '(我)'}
              </p>
              <p className="text-[11px] text-[#999]">
                {tab === 'xp' ? formatNumber(entry.xp) + ' XP' : `🔥 ${entry.streak}天连续`}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
