'use client'

import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'

const NAV_ITEMS = [
  {
    label: '学习',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? '#FF6B00' : 'none'} stroke={active ? '#FF6B00' : '#CCC'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        <path d="M8 7h6" /><path d="M8 11h8" />
      </svg>
    ),
    path: '/home',
  },
  {
    label: '复习',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? '#FF6B00' : 'none'} stroke={active ? '#FF6B00' : '#CCC'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
    ),
    path: '/review',
  },
  {
    label: '排行',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? '#FF6B00' : 'none'} stroke={active ? '#FF6B00' : '#CCC'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    ),
    path: '/leaderboard',
  },
  {
    label: '我的',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? '#FF6B00' : 'none'} stroke={active ? '#FF6B00' : '#CCC'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    path: '/profile',
  },
]

export default function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()

  // Don't show on these paths
  const hidden = pathname === '/' || pathname === '/login' || pathname.startsWith('/learn/')
  if (hidden) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 glass border-t border-black/5">
      <nav className="max-w-md mx-auto flex items-center justify-around h-16 pb-safe">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.path || (item.path === '/home' && pathname === '/')
          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className="flex flex-col items-center justify-center gap-0.5 w-16 h-full relative"
            >
              {active && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-[3px] bg-[#FF6B00] rounded-full"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                />
              )}
              {item.icon(active)}
              <span className={`text-[10px] font-semibold transition-colors ${active ? 'text-[#FF6B00]' : 'text-[#CCC]'}`}>
                {item.label}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
