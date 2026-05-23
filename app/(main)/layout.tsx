'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, useMemo } from 'react'
import { getStorageJSON } from '@/lib/utils'
import type { Profile } from '@/types'
import BottomNav from '@/components/layout/BottomNav'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = getStorageJSON<Profile | null>('current_user', null)
    if (!stored) {
      router.push('/login')
      return
    }
    setProfile(stored)
    setMounted(true)
  }, [router])

  // Refresh profile when navigating
  useEffect(() => {
    if (mounted) {
      const stored = getStorageJSON<Profile | null>('current_user', null)
      if (stored) setProfile(stored)
    }
  }, [pathname, mounted])

  const isLearning = pathname.startsWith('/learn/')

  if (!mounted || !profile) {
    return <div className="min-h-screen bg-[#F5F5F5]" />
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <main className={isLearning ? '' : 'pb-20'}>
        {children}
      </main>
      {!isLearning && <BottomNav />}
    </div>
  )
}
