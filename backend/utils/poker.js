const suits = ["S", "H", "D", "C"]
const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]
const rankValue = {
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
}

export const buildDeck = () => {
  const deck = []
  suits.forEach((suit) => {
    ranks.forEach((rank) => deck.push(`${rank}${suit}`))
  })
  return deck
}

export const shuffleDeck = () => {
  const deck = buildDeck()
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]]
  }
  return deck
}

const parseRank = (card) => card.slice(0, -1)
const parseSuit = (card) => card.slice(-1)

const topValues = (values, excluded = [], limit = 5) => (
  values.filter((value) => !excluded.includes(value)).sort((a, b) => b - a).slice(0, limit)
)

const straightHigh = (values) => {
  const unique = [...new Set(values)].sort((a, b) => b - a)
  if (unique.includes(14)) unique.push(1)

  for (let index = 0; index <= unique.length - 5; index += 1) {
    const run = unique.slice(index, index + 5)
    if (run[0] - run[4] === 4) return run[0]
  }

  return 0
}

// Scores are lexicographic: category first, then the exact kickers that break ties.
export const evaluateHand = (cards) => {
  const values = cards.map((card) => rankValue[parseRank(card)]).sort((a, b) => b - a)
  const counts = values.reduce((result, value) => {
    result[value] = (result[value] || 0) + 1
    return result
  }, {})
  const groups = Object.entries(counts)
    .map(([value, count]) => ({ value: Number(value), count }))
    .sort((a, b) => b.count - a.count || b.value - a.value)

  const flushSuit = suits.find((suit) => cards.filter((card) => parseSuit(card) === suit).length >= 5)
  const flushValues = flushSuit
    ? cards.filter((card) => parseSuit(card) === flushSuit).map((card) => rankValue[parseRank(card)]).sort((a, b) => b - a)
    : []
  const flushStraight = flushSuit ? straightHigh(flushValues) : 0
  const normalStraight = straightHigh(values)

  if (flushStraight === 14) return { score: [9, 14], label: "Royal flush" }
  if (flushStraight) return { score: [8, flushStraight], label: "Straight flush" }

  const four = groups.find((group) => group.count === 4)
  if (four) return { score: [7, four.value, ...topValues(values, [four.value], 1)], label: "Four of a kind" }

  const trips = groups.filter((group) => group.count === 3)
  const pairs = groups.filter((group) => group.count === 2)
  if (trips.length && (pairs.length || trips.length > 1)) {
    const housePair = pairs[0]?.value || trips[1].value
    return { score: [6, trips[0].value, housePair], label: "Full house" }
  }

  if (flushSuit) return { score: [5, ...flushValues.slice(0, 5)], label: "Flush" }
  if (normalStraight) return { score: [4, normalStraight], label: "Straight" }
  if (trips.length) return { score: [3, trips[0].value, ...topValues(values, [trips[0].value], 2)], label: "Three of a kind" }

  if (pairs.length >= 2) {
    const pairValues = pairs.slice(0, 2).map((pair) => pair.value)
    return { score: [2, ...pairValues, ...topValues(values, pairValues, 1)], label: "Two pair" }
  }

  if (pairs.length) return { score: [1, pairs[0].value, ...topValues(values, [pairs[0].value], 3)], label: "One pair" }
  return { score: [0, ...values.slice(0, 5)], label: "High card" }
}

export const compareScores = (left, right) => {
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    if ((left[index] || 0) > (right[index] || 0)) return 1
    if ((left[index] || 0) < (right[index] || 0)) return -1
  }
  return 0
}

export const startingChips = (chipSet) => (
  (Number(chipSet.chip500) || 0) * 500
  + (Number(chipSet.chip1000) || 0) * 1000
  + (Number(chipSet.chip2000) || 0) * 2000
)
