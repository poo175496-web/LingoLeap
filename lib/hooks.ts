import { useState, useEffect, useCallback } from 'react'
import type { Profile } from '@/types'
import { getStorageJSON, setStorageJSON, getMaxHearts, getHeartRegenMinutes } from '@/lib/utils'

export function useHearts() {
  const [hearts, setHearts] = useState(5)
  const [nextRegenIn, setNextRegenIn] = useState<number | null>(null) // seconds until next heart
  const [profile, setProfile] = useState<Profile | null>(null)

  // Load profile and compute hearts
  useEffect(() => {
    const p = getStorageJSON<Profile | null>('current_user', null)
    if (p) {
      setProfile(p)
      computeHearts(p)
    }
  }, [])

  // Real-time countdown timer
  useEffect(() => {
    if (!profile || hearts >= getMaxHearts()) {
      setNextRegenIn(null)
      return
    }

    const interval = setInterval(() => {
      computeHearts(profile)
    }, 10000) // update every 10 seconds

    return () => clearInterval(interval)
  }, [profile, hearts])

  function computeHearts(p: Profile) {
    const maxHearts = getMaxHearts()
    if (p.hearts >= maxHearts) {
      setHearts(maxHearts)
      setNextRegenIn(null)
      return
    }

    if (!p.hearts_updated_at) {
      setHearts(p.hearts)
      setNextRegenIn(null)
      return
    }

    const elapsed = Date.now() - new Date(p.hearts_updated_at).getTime()
    const regenMs = getHeartRegenMinutes() * 60 * 1000
    const regened = Math.floor(elapsed / regenMs)
    const newHearts = Math.min(maxHearts, p.hearts + regened)
    setHearts(newHearts)

    if (newHearts < maxHearts) {
      const nextRegenMs = regenMs - (elapsed % regenMs)
      setNextRegenIn(Math.ceil(nextRegenMs / 1000))
    } else {
      setNextRegenIn(null)
    }

    // If hearts regenerated, save back
    if (newHearts !== p.hearts) {
      const updated = { ...p, hearts: newHearts, updated_at: new Date().toISOString() }
      setStorageJSON('current_user', updated)
      setStorageJSON(`user_${p.email}`, updated)
      setProfile(updated)
    }
  }

  const loseHeart = useCallback(() => {
    if (!profile) return false
    const newHearts = Math.max(0, hearts - 1)
    const updated = {
      ...profile,
      hearts: newHearts,
      hearts_updated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    setStorageJSON('current_user', updated)
    setStorageJSON(`user_${profile.email}`, updated)
    setProfile(updated)
    setHearts(newHearts)
    return newHearts > 0
  }, [profile, hearts])

  const formatRegenTime = useCallback((): string => {
    if (nextRegenIn === null) return ''
    const m = Math.floor(nextRegenIn / 60)
    const s = nextRegenIn % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }, [nextRegenIn])

  return { hearts, nextRegenIn, loseHeart, formatRegenTime, setHearts, profile, setProfile }
}
