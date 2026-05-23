export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function formatNumber(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
  return n.toString()
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function getStorageJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function setStorageJSON(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  localStorage.setItem(key, JSON.stringify(value))
}

export function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

export function yesterdayStr(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

export function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  if (h < 22) return '晚上好'
  return '夜深了'
}

export function getMotivationalQuote(): string {
  const quotes = [
    '坚持就是胜利 💪',
    '每天进步一点点',
    '积少成多，聚沙成塔',
    '学如逆水行舟，不进则退',
    '千里之行，始于足下',
    '书山有路勤为径',
    '今天也要加油鸭 🦆',
    '你比昨天更棒了',
    '词汇量暴增中 📈',
    '英语大佬正在加载...',
  ]
  return quotes[Math.floor(Math.random() * quotes.length)]
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m < 60) return `${m}分${s > 0 ? s + '秒' : ''}`
  const h = Math.floor(m / 60)
  return `${h}小时${m % 60 > 0 ? (m % 60) + '分' : ''}`
}

export function calculateStudyDays(): { total: number; thisWeek: number; thisMonth: number } {
  const profile = getStorageJSON<{ last_study_date?: string }[]>('study_dates', [])
  // Simple implementation - count unique dates
  return { total: profile.length, thisWeek: 0, thisMonth: 0 }
}

// Hearts system
export function getMaxHearts(): number {
  return 5
}

export function getHeartRegenMinutes(): number {
  return 30 // 30 minutes per heart
}

export function shouldRegenHeart(heartsUpdatedAt: string | null, currentHearts: number): boolean {
  if (currentHearts >= getMaxHearts()) return false
  if (!heartsUpdatedAt) return true
  const elapsed = Date.now() - new Date(heartsUpdatedAt).getTime()
  return elapsed >= getHeartRegenMinutes() * 60 * 1000
}

export function getHeartsWithRegen(profile: { hearts: number; hearts_updated_at: string | null }): number {
  if (profile.hearts >= getMaxHearts()) return getMaxHearts()
  if (!profile.hearts_updated_at) return profile.hearts

  const elapsed = Date.now() - new Date(profile.hearts_updated_at).getTime()
  const regenMs = getHeartRegenMinutes() * 60 * 1000
  const regened = Math.floor(elapsed / regenMs)

  return Math.min(getMaxHearts(), profile.hearts + regened)
}
