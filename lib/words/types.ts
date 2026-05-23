export interface WordData {
  english: string
  chinese: string
  phonetic: string
  part_of_speech: string
  example_en: string
  example_cn: string
}

export interface UnitData {
  name: string
  words: WordData[]
}

export interface LibraryData {
  id: string
  name: string
  description: string
  icon: string
  units: UnitData[]
}
