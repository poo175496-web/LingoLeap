import { xiaoxueUnits } from './xiaoxue'
import { chuzhongUnits } from './chuzhong'
import { gaozhongUnits } from './gaozhong'
import type { LibraryData } from './types'

export type { WordData, UnitData, LibraryData } from './types'

export const WORD_LIBRARIES: LibraryData[] = [
  {
    id: 'xiaoxue',
    name: '小学英语词汇',
    description: '小学阶段核心英语词汇，打好英语基础',
    icon: '🌱',
    units: xiaoxueUnits,
  },
  {
    id: 'chuzhong',
    name: '初中英语词汇',
    description: '初中阶段必背英语词汇，提升阅读和写作能力',
    icon: '📖',
    units: chuzhongUnits,
  },
  {
    id: 'gaozhong',
    name: '高中英语词汇',
    description: '高中阶段核心词汇，备战高考英语',
    icon: '🎓',
    units: gaozhongUnits,
  },
]

export function getLibraryById(id: string): LibraryData | undefined {
  return WORD_LIBRARIES.find(lib => lib.id === id)
}

export function getAllWords() {
  return WORD_LIBRARIES.flatMap(lib =>
    lib.units.flatMap(unit => unit.words)
  )
}
