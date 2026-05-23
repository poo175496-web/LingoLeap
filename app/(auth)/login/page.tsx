'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { createDefaultProfile } from '@/types'
import { setStorageJSON } from '@/lib/utils'

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = () => {
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) { setError('请输入正确的邮箱地址'); return }
    if (password.length < 6) { setError('密码至少6位'); return }
    setError(''); setLoading(true)
    setTimeout(() => {
      const stored = localStorage.getItem(`user_${email}`)
      if (!stored) { setError('账号不存在，请先注册'); setLoading(false); return }
      const profile = JSON.parse(stored)
      if (profile.password !== password) { setError('密码错误'); setLoading(false); return }
      localStorage.setItem('current_user', stored)
      router.push('/home')
      setLoading(false)
    }, 500)
  }

  const handleRegister = () => {
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) { setError('请输入正确的邮箱地址'); return }
    if (password.length < 6) { setError('密码至少6位'); return }
    setError(''); setLoading(true)
    setTimeout(() => {
      const existing = localStorage.getItem(`user_${email}`)
      if (existing) { setError('该邮箱已注册，请直接登录'); setLoading(false); return }
      const profile = { ...createDefaultProfile(email), password }
      setStorageJSON(`user_${email}`, profile)
      setStorageJSON('current_user', profile)
      router.push('/home?onboarding=true')
      setLoading(false)
    }, 500)
  }

  const handleSubmit = () => {
    if (mode === 'login') handleLogin()
    else handleRegister()
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="flex items-center px-4 pt-safe h-12">
        <button onClick={() => router.push('/')} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      </div>

      <div className="flex-1 flex flex-col px-8 pt-6">
        {/* Logo */}
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[#FF6B00] to-[#FF9248] rounded-2xl flex items-center justify-center shadow-glow mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /><path d="M8 7h6" /><path d="M8 11h8" /></svg>
          </div>
        </motion.div>

        <motion.h1
          initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
          className="text-[24px] font-extrabold text-[#1A1A1A] mb-1"
        >
          {mode === 'login' ? '欢迎回来 👋' : '加入我们 🎉'}
        </motion.h1>
        <motion.p
          initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}
          className="text-sm text-[#999] mb-8"
        >
          {mode === 'login' ? '登录后继续你的学习之旅' : '注册后开启你的词汇冒险'}
        </motion.p>

        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ x: mode === 'login' ? -20 : 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: mode === 'login' ? 20 : -20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div>
              <label className="text-xs font-semibold text-[#666] mb-2 block">邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError('') }}
                placeholder="请输入邮箱地址"
                className="w-full px-4 py-4 rounded-2xl bg-[#F5F5F0] text-[15px] outline-none focus:ring-2 focus:ring-[#FF6B00]/30 transition-all placeholder-[#CCC] border-2 border-transparent focus:border-[#FF6B00]/20"
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#666] mb-2 block">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError('') }}
                placeholder="请输入密码（至少6位）"
                className="w-full px-4 py-4 rounded-2xl bg-[#F5F5F0] text-[15px] outline-none focus:ring-2 focus:ring-[#FF6B00]/30 transition-all placeholder-[#CCC] border-2 border-transparent focus:border-[#FF6B00]/20"
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              />
            </div>

            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-[#FF4B4B] bg-[#FFF0F0] px-4 py-2 rounded-xl font-medium">
                {error}
              </motion.p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading || !email || !password}
              className="btn-3d w-full py-[16px] bg-[#FF6B00] text-white font-bold rounded-2xl text-[16px] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all shadow-glow"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  请稍候...
                </span>
              ) : mode === 'login' ? '登录' : '注册'}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#EEEEEE]" /></div>
              <div className="relative flex justify-center"><span className="bg-white px-4 text-xs text-[#CCC]">或</span></div>
            </div>

            <p className="text-center text-sm text-[#999]">
              {mode === 'login' ? '还没有账号？' : '已有账号？'}
              <button
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                className="text-[#FF6B00] font-bold ml-1"
              >
                {mode === 'login' ? '立即注册' : '去登录'}
              </button>
            </p>
          </motion.div>
        </AnimatePresence>

        <p className="text-[11px] text-[#CCC] mt-auto mb-8 text-center">
          登录即表示同意《用户协议》和《隐私政策》
        </p>
      </div>
    </div>
  )
}
