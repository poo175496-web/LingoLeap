'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'

const FEATURES = [
  { icon: '🎯', title: '图文记忆', desc: '情景化学习，告别死记硬背' },
  { icon: '🔄', title: '智能复习', desc: '艾宾浩斯遗忘曲线，科学安排复习' },
  { icon: '📊', title: '学习统计', desc: '全方位追踪，看得见的进步' },
  { icon: '🏆', title: '成就系统', desc: '收集勋章，越学越有动力' },
]

const STATS = [
  { num: '4000+', label: '核心词汇' },
  { num: '3套', label: '词库可选' },
  { num: '5种', label: '练习题型' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col overflow-hidden">
      {/* Floating decorative blobs */}
      <div className="fixed top-[-80px] right-[-60px] w-[240px] h-[240px] rounded-full bg-[#FF6B00]/5 pointer-events-none" />
      <div className="fixed bottom-[-100px] left-[-80px] w-[300px] h-[300px] rounded-full bg-[#1CB0F6]/5 pointer-events-none" />

      {/* Top section */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 pt-16 pb-8 relative">
        {/* Logo with pulse effect */}
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', bounce: 0.5, duration: 1 }}
          className="relative mb-8"
        >
          <div className="absolute inset-0 bg-[#FF6B00]/20 rounded-[32px] animate-ping opacity-20" style={{ animationDuration: '2s' }} />
          <div className="w-28 h-28 bg-gradient-to-br from-[#FF6B00] via-[#FF8534] to-[#FF9248] rounded-[32px] flex items-center justify-center shadow-glow relative">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              <path d="M8 7h6" />
              <path d="M8 11h8" />
            </svg>
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-[32px] font-extrabold text-[#1A1A1A] mb-2 tracking-tight"
        >
          LingoLeap
        </motion.h1>

        <motion.p
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="text-base text-[#999] text-center leading-relaxed mb-3"
        >
          图文并茂，轻松记单词
        </motion.p>

        <motion.p
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="text-sm text-[#FF6B00] font-medium"
        >
          每天15分钟，词汇量飙升 🚀
        </motion.p>

        {/* Stats */}
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex gap-8 mt-10 mb-10"
        >
          {STATS.map((s, i) => (
            <div key={i} className="text-center">
              <p className="text-2xl font-extrabold gradient-text">{s.num}</p>
              <p className="text-xs text-[#999] mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Features grid */}
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="grid grid-cols-2 gap-3 w-full max-w-sm"
        >
          {FEATURES.map((f, i) => (
            <div
              key={i}
              className="bg-[#F8F8F5] rounded-2xl p-4 text-center"
            >
              <span className="text-2xl">{f.icon}</span>
              <p className="text-sm font-bold text-[#1A1A1A] mt-2">{f.title}</p>
              <p className="text-xs text-[#999] mt-1 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Bottom CTA */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.5 }}
        className="px-8 pb-12 pt-4"
      >
        <Link
          href="/login"
          className="btn-3d block w-full py-[16px] bg-[#FF6B00] text-white font-bold text-[17px] rounded-2xl text-center shadow-glow active:scale-[0.98] transition-all"
        >
          开始学习 →
        </Link>
        <p className="text-center mt-4">
          <Link href="/login" className="text-sm text-[#999]">
            已有账号？<span className="text-[#FF6B00] font-semibold">登录</span>
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
