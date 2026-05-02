import Room from "../models/Room.js"
import User from "../models/User.js"
import { compareScores, evaluateHand, shuffleDeck, startingChips } from "../utils/poker.js"

const games = [{
  key: "poker",
  name: "Poker",
  info: "Texas Hold'em with rotating dealer button, blinds, four betting streets, all-in play, and side pots.",
  minPlayers: 2,
  maxPlayers: 10,
}]

const toId = (value) => String(value?._id || value)

const publicRoom = (room, currentUserId) => {
  const object = room.toObject ? room.toObject() : room
  const revealCards = object.phase === "ended" || object.street === "showdown"

  return {
    ...object,
    players: object.players.map((player) => ({
      ...player,
      hand: String(player.user) === String(currentUserId) || revealCards ? player.hand : player.hand.map(() => "Hidden"),
    })),
  }
}

const nextIndex = (players, fromIndex, predicate = () => true) => {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const index = (fromIndex + offset) % players.length
    if (predicate(players[index], index)) return index
  }
  return -1
}

const eligibleToStart = (player) => player.chips > 0
const activeInHand = (player) => player.hand.length === 2 && !player.folded
const canAct = (player) => activeInHand(player) && !player.isAllIn && player.chips > 0

const firstToActAfterDealer = (room) => (
  nextIndex(room.players, room.dealerIndex, canAct)
)

const postBlind = (room, playerIndex, amount, label) => {
  const player = room.players[playerIndex]
  const paid = Math.min(amount, player.chips)
  player.chips -= paid
  player.currentBet += paid
  player.totalBet += paid
  player.isAllIn = player.chips === 0
  room.pot += paid
  room.currentBet = Math.max(room.currentBet, player.currentBet)
  room.lastAction = `${player.username} posts ${label} ${paid}`
}

const resetBettingRound = (room) => {
  room.players.forEach((player) => {
    player.currentBet = 0
    player.hasActed = false
  })
  room.currentBet = 0
  room.minRaise = room.bigBlind
}

const dealStreet = (room, nextStreet) => {
  if (nextStreet === "flop") {
    room.burnCards.push(room.deck.pop())
    room.communityCards.push(room.deck.pop(), room.deck.pop(), room.deck.pop())
  }

  if (nextStreet === "turn" || nextStreet === "river") {
    room.burnCards.push(room.deck.pop())
    room.communityCards.push(room.deck.pop())
  }

  room.street = nextStreet
  resetBettingRound(room)
  room.currentTurnIndex = firstToActAfterDealer(room)
  room.lastAction = `${nextStreet.toUpperCase()} dealt`
}

const buildSidePots = (players) => {
  const levels = [...new Set(players.map((player) => player.totalBet).filter((amount) => amount > 0))]
    .sort((a, b) => a - b)
  let previousLevel = 0

  return levels.map((level) => {
    const contributors = players.filter((player) => player.totalBet >= level)
    const amount = (level - previousLevel) * contributors.length
    previousLevel = level

    return {
      amount,
      eligible: contributors.filter((player) => !player.folded),
      eligibleUserIds: contributors.filter((player) => !player.folded).map((player) => player.userId),
    }
  }).filter((pot) => pot.amount > 0 && pot.eligible.length)
}

const awardSplitPot = (pot, winners) => {
  const share = Math.floor(pot.amount / winners.length)
  const remainder = pot.amount % winners.length
  winners.forEach((winner, index) => {
    winner.chips += share + (index < remainder ? 1 : 0)
  })
}

const finishUncontested = (room) => {
  const winner = room.players.find(activeInHand)
  if (winner) winner.chips += room.pot

  room.pots = [{
    amount: room.pot,
    eligibleUserIds: winner ? [winner.userId] : [],
    winners: winner ? [winner.username] : [],
  }]
  room.phase = "ended"
  room.street = "showdown"
  room.winner = winner ? `${winner.username} wins ${room.pot}; everyone else folded` : "No winner"
  room.lastAction = room.winner
  room.pot = 0
  room.currentTurnIndex = -1
}

const finishShowdown = (room) => {
  const pots = buildSidePots(room.players)
  const resultLines = []

  pots.forEach((pot) => {
    let bestScore = null
    let winners = []

    pot.eligible.forEach((player) => {
      const result = evaluateHand([...player.hand, ...room.communityCards])
      player.lastHandRank = result.label

      if (!bestScore || compareScores(result.score, bestScore) > 0) {
        bestScore = result.score
        winners = [player]
      } else if (compareScores(result.score, bestScore) === 0) {
        winners.push(player)
      }
    })

    awardSplitPot(pot, winners)
    pot.winners = winners.map((winner) => winner.username)
    resultLines.push(`${pot.winners.join(" & ")} win ${pot.amount}`)
  })

  room.pots = pots.map((pot) => ({
    amount: pot.amount,
    eligibleUserIds: pot.eligibleUserIds,
    winners: pot.winners,
  }))
  room.phase = "ended"
  room.street = "showdown"
  room.winner = resultLines.join("; ")
  room.lastAction = room.winner || "Showdown complete"
  room.pot = 0
  room.currentTurnIndex = -1
}

const advanceAfterSettledRound = (room) => {
  const activePlayers = room.players.filter(activeInHand)
  if (activePlayers.length <= 1) {
    finishUncontested(room)
    return
  }

  const actors = room.players.filter(canAct)
  if (!actors.length) {
    while (room.street !== "river") {
      dealStreet(room, room.street === "preflop" ? "flop" : room.street === "flop" ? "turn" : "river")
    }
    finishShowdown(room)
    return
  }

  if (room.street === "preflop") dealStreet(room, "flop")
  else if (room.street === "flop") dealStreet(room, "turn")
  else if (room.street === "turn") dealStreet(room, "river")
  else finishShowdown(room)
}

const bettingRoundIsSettled = (room) => {
  const activePlayers = room.players.filter(activeInHand)
  if (activePlayers.length <= 1) return true

  return activePlayers.every((player) => (
    player.isAllIn || (player.hasActed && player.currentBet === room.currentBet)
  ))
}

const moveToNextTurnOrStreet = (room, currentIndex) => {
  if (bettingRoundIsSettled(room)) {
    advanceAfterSettledRound(room)
    return
  }

  room.currentTurnIndex = nextIndex(room.players, currentIndex, canAct)
}

const reopenActionForRaise = (room, raisingUser) => {
  room.players.forEach((player) => {
    if (!player.user.equals(raisingUser) && activeInHand(player) && !player.isAllIn) {
      player.hasActed = false
    }
  })
}

export const listGames = (req, res) => {
  res.json(games)
}

export const listRooms = async (req, res) => {
  const rooms = await Room.find({
    $or: [
      { "players.user": req.user._id },
      { invitedUserIds: req.user.userId },
      { phase: { $in: ["lobby", "ended"] } },
    ],
  }).sort({ updatedAt: -1 })

  res.json(rooms.map((room) => publicRoom(room, req.user._id)))
}

export const createRoom = async (req, res) => {
  try {
    const { name, chipSet, invitedUserIds = [] } = req.body
    const chips = startingChips(chipSet || {})
    const smallBlind = 500
    const bigBlind = 1000

    if (!name) return res.status(400).json({ message: "Room name is required" })
    if (chips <= 0) return res.status(400).json({ message: "Give players at least one chip" })

    const room = await Room.create({
      name,
      admin: req.user._id,
      chipSet,
      invitedUserIds,
      smallBlind,
      bigBlind,
      minRaise: bigBlind,
      players: [{
        user: req.user._id,
        username: req.user.username,
        userId: req.user.userId,
        chips,
      }],
    })

    res.status(201).json(publicRoom(room, req.user._id))
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getRoom = async (req, res) => {
  const room = await Room.findById(req.params.id)
  if (!room) return res.status(404).json({ message: "Room not found" })
  res.json(publicRoom(room, req.user._id))
}

export const deleteRoom = async (req, res) => {
  const room = await Room.findById(req.params.id)
  if (!room) return res.status(404).json({ message: "Room not found" })
  if (!room.admin.equals(req.user._id)) return res.status(403).json({ message: "Only the room admin can delete this group" })

  await room.deleteOne()
  res.json({ message: "Group deleted" })
}

export const joinRoom = async (req, res) => {
  const room = await Room.findById(req.params.id)
  if (!room) return res.status(404).json({ message: "Room not found" })
  if (room.phase === "playing") return res.status(400).json({ message: "This hand is already running" })
  if (room.players.length >= 10) return res.status(400).json({ message: "Texas Hold'em tables support up to 10 players" })
  if (room.players.some((player) => player.user.equals(req.user._id))) return res.json(publicRoom(room, req.user._id))

  room.players.push({
    user: req.user._id,
    username: req.user.username,
    userId: req.user.userId,
    chips: startingChips(room.chipSet),
  })
  room.invitedUserIds = room.invitedUserIds.filter((userId) => userId !== req.user.userId)
  room.lastAction = `${req.user.username} joined the room`
  await room.save()

  res.json(publicRoom(room, req.user._id))
}

export const inviteToRoom = async (req, res) => {
  const { userId } = req.body
  const room = await Room.findById(req.params.id)
  const user = await User.findOne({ userId })

  if (!room) return res.status(404).json({ message: "Room not found" })
  if (!room.admin.equals(req.user._id)) return res.status(403).json({ message: "Only the room admin can invite players" })
  if (!user) return res.status(404).json({ message: "No user exists with that ID" })
  if (!room.invitedUserIds.includes(userId)) room.invitedUserIds.push(userId)

  room.lastAction = `${user.username} was invited`
  await room.save()
  res.json(publicRoom(room, req.user._id))
}

export const startHand = async (req, res) => {
  const room = await Room.findById(req.params.id)
  if (!room) return res.status(404).json({ message: "Room not found" })
  if (!room.admin.equals(req.user._id)) return res.status(403).json({ message: "Only the admin can start a hand" })

  const eligiblePlayers = room.players.filter(eligibleToStart)
  if (eligiblePlayers.length < 2) return res.status(400).json({ message: "At least two players with chips are needed" })

  room.smallBlind = 500
  room.bigBlind = 1000
  room.handNumber = room.handNumber || 0
  room.dealerIndex = Number.isInteger(room.dealerIndex) && room.dealerIndex >= 0 ? room.dealerIndex : 0

  if (room.handNumber > 0) {
    room.dealerIndex = nextIndex(room.players, room.dealerIndex, eligibleToStart)
  } else if (!eligibleToStart(room.players[room.dealerIndex])) {
    room.dealerIndex = room.players.findIndex(eligibleToStart)
  }

  const smallBlindIndex = eligiblePlayers.length === 2
    ? room.dealerIndex
    : nextIndex(room.players, room.dealerIndex, eligibleToStart)
  const bigBlindIndex = nextIndex(room.players, smallBlindIndex, eligibleToStart)
  const firstPreflopIndex = eligiblePlayers.length === 2
    ? smallBlindIndex
    : nextIndex(room.players, bigBlindIndex, eligibleToStart)

  const deck = shuffleDeck()
  room.players.forEach((player) => {
    player.currentBet = 0
    player.totalBet = 0
    player.folded = player.chips <= 0
    player.isAllIn = false
    player.hasActed = false
    player.lastHandRank = ""
    player.hand = player.chips > 0 ? [deck.pop(), deck.pop()] : []
  })

  room.deck = deck
  room.communityCards = []
  room.burnCards = []
  room.pot = 0
  room.pots = []
  room.winner = ""
  room.phase = "playing"
  room.street = "preflop"
  room.currentBet = 0
  room.minRaise = room.bigBlind
  room.smallBlindIndex = smallBlindIndex
  room.bigBlindIndex = bigBlindIndex
  room.handNumber += 1

  postBlind(room, smallBlindIndex, room.smallBlind, "small blind")
  postBlind(room, bigBlindIndex, room.bigBlind, "big blind")
  room.currentTurnIndex = firstPreflopIndex
  room.lastAction = `Hand ${room.handNumber}: blinds posted, pre-flop action starts`
  await room.save()

  res.json(publicRoom(room, req.user._id))
}

export const playerAction = async (req, res) => {
  const { action, amount = 0 } = req.body
  const room = await Room.findById(req.params.id)
  if (!room) return res.status(404).json({ message: "Room not found" })
  if (room.phase !== "playing") return res.status(400).json({ message: "Start a hand before taking actions" })

  const playerIndex = room.players.findIndex((player) => player.user.equals(req.user._id))
  if (playerIndex !== room.currentTurnIndex) return res.status(400).json({ message: "It is not your turn" })

  const player = room.players[playerIndex]
  if (!canAct(player)) return res.status(400).json({ message: "This player cannot act" })

  const callAmount = Math.max(room.currentBet - player.currentBet, 0)
  let paid = 0

  if (action === "fold") {
    player.folded = true
    player.hasActed = true
    room.lastAction = `${player.username} folds`
  } else if (action === "check") {
    if (callAmount > 0) return res.status(400).json({ message: "You can only check when no bet is owed" })
    player.hasActed = true
    room.lastAction = `${player.username} checks`
  } else if (action === "call") {
    paid = Math.min(callAmount, player.chips)
    player.chips -= paid
    player.currentBet += paid
    player.totalBet += paid
    player.isAllIn = player.chips === 0
    player.hasActed = true
    room.pot += paid
    room.lastAction = `${player.username} calls ${paid}`
  } else if (action === "raise" || action === "all-in") {
    const requestedRaise = action === "all-in" ? player.chips : Number(amount)
    const targetBet = action === "all-in"
      ? player.currentBet + player.chips
      : room.currentBet + requestedRaise
    const toPay = Math.max(targetBet - player.currentBet, 0)

    if (requestedRaise <= 0) return res.status(400).json({ message: "Raise amount must be positive" })
    if (targetBet <= room.currentBet && action !== "all-in") return res.status(400).json({ message: "Raise must increase the current bet" })
    const minimumActionAmount = room.currentBet > 0 ? room.minRaise : room.smallBlind
    if (requestedRaise < minimumActionAmount && toPay < player.chips) {
      return res.status(400).json({ message: `Minimum ${room.currentBet ? "raise" : "bet"} is ${minimumActionAmount}` })
    }

    paid = Math.min(toPay, player.chips)
    const oldTableBet = room.currentBet
    player.chips -= paid
    player.currentBet += paid
    player.totalBet += paid
    player.isAllIn = player.chips === 0
    player.hasActed = true
    room.pot += paid

    if (player.currentBet > oldTableBet) {
      const raiseSize = player.currentBet - oldTableBet
      room.currentBet = player.currentBet
      if (raiseSize >= room.minRaise) room.minRaise = raiseSize
      reopenActionForRaise(room, player.user)
      player.hasActed = true
    }

    room.lastAction = action === "all-in"
      ? `${player.username} is all-in for ${paid}`
      : `${player.username} ${oldTableBet ? "raises" : "bets"} ${requestedRaise}`
  } else {
    return res.status(400).json({ message: "Unknown poker action" })
  }

  moveToNextTurnOrStreet(room, playerIndex)
  await room.save()

  res.json(publicRoom(room, req.user._id))
}

export const sendMessage = async (req, res) => {
  const { text } = req.body
  const room = await Room.findById(req.params.id)

  if (!room) return res.status(404).json({ message: "Room not found" })
  if (!room.players.some((player) => player.user.equals(req.user._id))) {
    return res.status(403).json({ message: "Join the room before sending messages" })
  }
  if (!text?.trim()) return res.status(400).json({ message: "Message cannot be empty" })

  room.messages.push({
    user: req.user._id,
    username: req.user.username,
    text: text.trim().slice(0, 240),
  })

  // Keep room payload small on free hosting by retaining recent table chat only.
  room.messages = room.messages.slice(-80)
  await room.save()

  res.json(publicRoom(room, req.user._id))
}
