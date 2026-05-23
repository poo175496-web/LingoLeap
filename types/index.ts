export interface Profile {
  id: string
  email: string
  nickname: string
  avatar_url: string | null
  total_xp: number
  level: number
  streak_days: number
  last_study_date: string | null
  daily_goal: number
  hearts: number
  hearts_updated_at: string | null
  created_at: string
  updated_at: string
}

export interface WordLibrary {
  id: string
  name: string
  description: string
  icon: string
  total_words: number
  total_units: number
  sort_order: number
}

export interface Unit {
  id: string
  library_id: string
  name: string
  unit_number: number
  word_count: number
}

export interface Word {
  id: string
  unit_id: string
  english: string
  chinese: string
  phonetic: string | null
  part_of_speech: string | null
  example_en: string | null
  example_cn: string | null
  audio_url: string | null
  difficulty: number
}

export interface UserProgress {
  id: string
  user_id: string
  word_id: string
  status: 'new' | 'learning' | 'mastered'
  ease_factor: number
  interval_days: number
  repetitions: number
  next_review: string | null
  correct_count: number
  wrong_count: number
  last_reviewed: string | null
}

export interface UserUnitProgress {
  id: string
  user_id: string
  unit_id: string
  status: 'locked' | 'unlocked' | 'completed'
  progress_percent: number
  unlocked_at: string | null
  completed_at: string | null
}

export type QuestionType = 'en_to_cn' | 'cn_to_en' | 'listen_choose' | 'spell' | 'fill_blank'

export interface Question {
  type: QuestionType
  word: Word
  options: string[]
  correctIndex: number
  sentence?: { en: string; cn: string; blank: string }
}

export const LEVEL_THRESHOLDS = [
  0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000,
  4000, 5200, 6600, 8200, 10000, 12000, 14500, 17500, 21000, 25000,
  30000, 36000, 43000, 51000, 60000,
]

export function getLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1
  }
  return 1
}

export function getXpForNextLevel(level: number): number {
  if (level >= LEVEL_THRESHOLDS.length) return Infinity
  return LEVEL_THRESHOLDS[level]
}

export function createDefaultProfile(email: string): Profile {
  return {
    id: crypto.randomUUID(),
    email,
    nickname: email.split('@')[0],
    avatar_url: null,
    total_xp: 0,
    level: 1,
    streak_days: 0,
    last_study_date: null,
    daily_goal: 15,
    hearts: 5,
    hearts_updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

// ========== Achievement System ==========
export interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  category: 'streak' | 'xp' | 'words' | 'speed' | 'special'
  requirement: number
  requirementLabel: string
}

export const ACHIEVEMENTS: Achievement[] = [
  // Streak
  { id: 'streak_3', title: '初露锋芒', description: '连续学习3天', icon: '🔥', category: 'streak', requirement: 3, requirementLabel: '3天' },
  { id: 'streak_7', title: '一周坚持', description: '连续学习7天', icon: '🔥', category: 'streak', requirement: 7, requirementLabel: '7天' },
  { id: 'streak_14', title: '习惯养成', description: '连续学习14天', icon: '🔥', category: 'streak', requirement: 14, requirementLabel: '14天' },
  { id: 'streak_30', title: '月度学霸', description: '连续学习30天', icon: '🔥', category: 'streak', requirement: 30, requirementLabel: '30天' },
  { id: 'streak_100', title: '百日铸剑', description: '连续学习100天', icon: '🔥', category: 'streak', requirement: 100, requirementLabel: '100天' },
  // XP
  { id: 'xp_100', title: '小试牛刀', description: '累计获得100 XP', icon: '⭐', category: 'xp', requirement: 100, requirementLabel: '100 XP' },
  { id: 'xp_500', title: '崭露头角', description: '累计获得500 XP', icon: '⭐', category: 'xp', requirement: 500, requirementLabel: '500 XP' },
  { id: 'xp_1000', title: '学有所成', description: '累计获得1000 XP', icon: '🌟', category: 'xp', requirement: 1000, requirementLabel: '1000 XP' },
  { id: 'xp_5000', title: '词汇大师', description: '累计获得5000 XP', icon: '🌟', category: 'xp', requirement: 5000, requirementLabel: '5000 XP' },
  { id: 'xp_10000', title: '英语之王', description: '累计获得10000 XP', icon: '👑', category: 'xp', requirement: 10000, requirementLabel: '10000 XP' },
  // Words
  { id: 'words_50', title: '入门学徒', description: '掌握50个单词', icon: '📚', category: 'words', requirement: 50, requirementLabel: '50词' },
  { id: 'words_200', title: '词汇新星', description: '掌握200个单词', icon: '📚', category: 'words', requirement: 200, requirementLabel: '200词' },
  { id: 'words_500', title: '词汇达人', description: '掌握500个单词', icon: '📖', category: 'words', requirement: 500, requirementLabel: '500词' },
  { id: 'words_1000', title: '词汇专家', description: '掌握1000个单词', icon: '📖', category: 'words', requirement: 1000, requirementLabel: '1000词' },
  { id: 'words_3000', title: '词汇宗师', description: '掌握3000个单词', icon: '🎓', category: 'words', requirement: 3000, requirementLabel: '3000词' },
  // Speed
  { id: 'speed_perfect', title: '完美答题', description: '一次练习全部答对', icon: '🎯', category: 'speed', requirement: 1, requirementLabel: '1次' },
  { id: 'speed_3perfect', title: '三连完美', description: '连续3次练习全部答对', icon: '🎯', category: 'speed', requirement: 3, requirementLabel: '3次' },
  // Special
  { id: 'first_learn', title: '第一步', description: '完成第一次学习', icon: '🚀', category: 'special', requirement: 1, requirementLabel: '1次' },
  { id: 'night_owl', title: '夜猫子', description: '在23:00后学习', icon: '🦉', category: 'special', requirement: 1, requirementLabel: '1次' },
  { id: 'early_bird', title: '早起鸟儿', description: '在6:00前学习', icon: '🐦', category: 'special', requirement: 1, requirementLabel: '1次' },
]

export interface UserAchievements {
  unlocked: string[]  // achievement IDs
  perfectStreak: number // consecutive perfect practices
  totalWordsMastered: number
}
