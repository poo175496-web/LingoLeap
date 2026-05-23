// Emoji visual associations for common English words
// This provides a lightweight "图背单词" experience similar to Baicizhan
// Each word maps to an emoji that creates a visual memory link

const WORD_EMOJIS: Record<string, string> = {
  // Nature
  sun: '☀️', moon: '🌙', star: '⭐', sky: '🌌', cloud: '☁️', rain: '🌧️', snow: '❄️',
  wind: '💨', mountain: '⛰️', river: '🏞️', sea: '🌊', ocean: '🌊', lake: '🏊',
  tree: '🌳', flower: '🌸', grass: '🌿', forest: '🌲', desert: '🏜️', island: '🏝️',
  fire: '🔥', water: '💧', earth: '🌍', air: '💨', stone: '🪨', sand: '🏖️',

  // Animals
  cat: '🐱', dog: '🐕', bird: '🐦', fish: '🐟', horse: '🐎', cow: '🐄',
  pig: '🐷', sheep: '🐑', chicken: '🐔', duck: '🦆', rabbit: '🐰', mouse: '🐭',
  lion: '🦁', tiger: '🐯', bear: '🐻', elephant: '🐘', monkey: '🐒', snake: '🐍',
  wolf: '🐺', deer: '🦌', fox: '🦊', whale: '🐋', shark: '🦈', eagle: '🦅',
  bee: '🐝', ant: '🐜', butterfly: '🦋', frog: '🐸', turtle: '🐢', penguin: '🐧',

  // Body
  head: '🗣️', eye: '👁️', ear: '👂', nose: '👃', mouth: '👄', hand: '✋',
  foot: '🦶', heart: '❤️', brain: '🧠', bone: '🦴', blood: '🩸', finger: '👆',
  face: '😊', hair: '💇', leg: '🦵', arm: '💪', back: '🔙', tooth: '🦷',

  // Food & Drink
  apple: '🍎', banana: '🍌', orange: '🍊', grape: '🍇', watermelon: '🍉',
  bread: '🍞', rice: '🍚', meat: '🥩', fish_food: '🐟', egg: '🥚', milk: '🥛',
  tea: '🍵', coffee: '☕', cake: '🎂', ice: '🧊', sugar: '🍬', salt: '🧂',
  cheese: '🧀', pizza: '🍕', hamburger: '🍔', cookie: '🍪', chocolate: '🍫',
  soup: '🍲', noodle: '🍜', juice: '🧃', beer: '🍺', wine: '🍷', butter: '🧈',

  // Clothing
  hat: '🎩', shirt: '👔', dress: '👗', shoe: '👞', sock: '🧦', coat: '🧥',
  glove: '🧤', scarf: '🧣', tie: '🎀', belt: '🔗', pocket: '👜', uniform: '🎽',

  // Transport
  car: '🚗', bus: '🚌', train: '🚆', plane: '✈️', ship: '🚢', bike: '🚲',
  boat: '⛵', taxi: '🚕', truck: '🚚', subway: '🚇', airplane: '✈️',
  rocket: '🚀', helicopter: '🚁', motorcycle: '🏍️', bicycle: '🚲',

  // Buildings & Places
  house: '🏠', school: '🏫', hospital: '🏥', bank: '🏦', hotel: '🏨',
  church: '⛪', museum: '🏛️', library: '📚', park: '🏞️', bridge: '🌉',
  tower: '🗼', castle: '🏰', factory: '🏭', farm: '🌾', garden: '🌻',
  airport: '🛫', station: '🚉', market: '🏪', restaurant: '🍽️', zoo: '🦁',

  // People & Family
  mother: '👩', father: '👨', sister: '👧', brother: '👦', baby: '👶',
  friend: '🤝', teacher: '👨‍🏫', doctor: '👨‍⚕️', student: '👩‍🎓', king: '🤴',
  queen: '👸', soldier: '🎖️', nurse: '👩‍⚕️', farmer: '👨‍🌾', artist: '🎨',

  // Emotions
  happy: '😊', sad: '😢', angry: '😠', afraid: '😨', love: '❤️', hate: '😡',
  hope: '🌟', fear: '😱', joy: '🥰', surprise: '😲', worry: '😟', brave: '🦁',

  // Time
  morning: '🌅', afternoon: '☀️', evening: '🌆', night: '🌃', today: '📅',
  tomorrow: '📆', yesterday: '⏪', week: '🗓️', month: '📅', year: '🎊',
  hour: '⏰', minute: '⏱️', second: '⏲️', birthday: '🎂', holiday: '🎉',

  // Weather
  hot: '🥵', cold: '🥶', warm: '🌤️', cool: '😎', dry: '🏜️', wet: '🌧️',

  // Colors
  red: '🔴', blue: '🔵', green: '🟢', yellow: '🟡', white: '⚪', black: '⚫',
  brown: '🟤', pink: '🩷', purple: '🟣', orange_color: '🟠', gray: '🔘',

  // Numbers
  one: '1️⃣', two: '2️⃣', three: '3️⃣', four: '4️⃣', five: '5️⃣',
  six: '6️⃣', seven: '7️⃣', eight: '8️⃣', nine: '9️⃣', ten: '🔟',
  hundred: '💯', thousand: '1️⃣', zero: '0️⃣',

  // School
  book: '📖', pen: '🖊️', pencil: '✏️', paper: '📄', desk: '🪑', chair: '💺',
  class: '🏫', lesson: '📝', homework: '📚', exam: '📝', test: '📋', answer_mark: '✅',
  question: '❓', mistake: '❌', grade: '📊', mark: '💯',

  // Technology
  computer: '💻', phone: '📱', internet: '🌐', email: '📧', camera: '📷',
  television: '📺', radio: '📻', screen: '🖥️', keyboard: '⌨️', computer_mouse: '🖱️',
  clock: '🕐', watch: '⌚', lamp: '💡', key: '🔑', lock: '🔒', mirror: '🪞',

  // Music & Art
  music: '🎵', song: '🎶', dance: '💃', paint: '🎨', draw: '✏️', sing: '🎤',
  guitar: '🎸', piano: '🎹', drum: '🥁',

  // Sports
  football: '⚽', basketball: '🏀', tennis: '🎾', swim: '🏊', run: '🏃',
  jump: '🦘', fight: '🥊', game: '🎮', ball: '⚽', race: '🏎️', sports_team: '👥',
  win: '🏆', lose: '😞', score: '🎯',

  // Kitchen
  knife: '🔪', fork: '🍴', spoon: '🥄', plate: '🍽️', cup: '☕', bowl: '🥣',
  pot: '🍲', pan: '🍳', bottle: '🍼', box: '📦', bag: '👜',

  // Actions
  eat: '🍽️', drink: '🥤', sleep: '😴', walk: '🚶', read: '📖', write: '✍️',
  speak: '🗣️', listen: '👂', see: '👀', think: '💭', know: '🧠', learn: '📚',
  play: '🎮', work: '💼', study: '📖', travel: '✈️', cook: '👨‍🍳', clean: '🧹',
  open: '📂', close: '📁', buy: '🛒', sell: '💰', give: '🎁', take: '✊',
  make: '🔨', build: '🏗️', break: '💔', fix: '🔧', find: '🔍', lose_game: '🙁',
  fly: '🦅', drive: '🚗', ride: '🚲', sit: '🪑', stand: '🧍', turn: '🔄',
  grow: '🌱', change: '🔄', move: '📦', stop: '🛑', start: '▶️', help: '🆘',
  try: '💪', wait: '⏳', remember: '🧠', forget: '🤷', believe: '🙏', wish: '🌟',

  // Abstract
  idea: '💡', dream: '💭', truth: '⚖️', secret: '🤫', power: '⚡', freedom: '🕊️',
  peace: '☮️', war: '⚔️', money: '💰', health: '🏥', luck: '🍀', magic: '✨',
  science: '🔬', history: '📜', culture: '🎭', nature: '🌿', future: '🔮',
  world: '🌍', country: '🗺️', city: '🌆', village: '🏘️', society: '👥',
  family: '👨‍👩‍👧‍👦', language: '🗣️', story: '📖', problem: '🧩', answer_idea: '💡',
  reason: '🧠', example: '📝', difference: '≠', result: '📊', method: '📋',
  part: '🧩', piece: '🧩', whole: '⭕', half: '🌗', group: '👥', collab: '🤝',
}

/**
 * Get an emoji visual association for a word
 * Returns the emoji if found, or null
 */
export function getWordEmoji(word: string): string | null {
  const lower = word.toLowerCase().trim()
  // Direct lookup
  if (WORD_EMOJIS[lower]) return WORD_EMOJIS[lower]
  // Try removing common suffixes
  for (const suffix of ['ing', 'ed', 'es', 's', 'er', 'est', 'ly', 'tion', 'ment', 'ness']) {
    if (lower.endsWith(suffix)) {
      const base = lower.slice(0, -suffix.length)
      if (WORD_EMOJIS[base]) return WORD_EMOJIS[base]
    }
  }
  // Try compound words (e.g., "schoolbag" → "school")
  for (const [key, emoji] of Object.entries(WORD_EMOJIS)) {
    if (key.length >= 4 && lower.includes(key)) return emoji
  }
  return null
}

/**
 * Get a visual hint for a word - returns emoji or first letter as fallback
 */
export function getVisualHint(word: string): { type: 'emoji' | 'letter', value: string } {
  const emoji = getWordEmoji(word)
  if (emoji) return { type: 'emoji', value: emoji }
  return { type: 'letter', value: word[0].toUpperCase() }
}
