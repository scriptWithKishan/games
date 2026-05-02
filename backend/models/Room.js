import mongoose from "mongoose"

const PlayerSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  username: String,
  userId: String,
  chips: {
    type: Number,
    default: 0,
  },
  currentBet: {
    type: Number,
    default: 0,
  },
  totalBet: {
    type: Number,
    default: 0,
  },
  folded: {
    type: Boolean,
    default: false,
  },
  isAllIn: {
    type: Boolean,
    default: false,
  },
  hasActed: {
    type: Boolean,
    default: false,
  },
  lastHandRank: {
    type: String,
    default: "",
  },
  hand: {
    type: [String],
    default: [],
  },
}, { _id: false })

const RoomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  gameKey: {
    type: String,
    default: "poker",
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  chipSet: {
    chip500: { type: Number, default: 4 },
    chip1000: { type: Number, default: 3 },
    chip2000: { type: Number, default: 2 },
  },
  players: {
    type: [PlayerSchema],
    default: [],
  },
  invitedUserIds: {
    type: [String],
    default: [],
  },
  messages: {
    type: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      username: String,
      text: String,
      createdAt: {
        type: Date,
        default: Date.now,
      },
    }],
    default: [],
  },
  deck: {
    type: [String],
    default: [],
  },
  communityCards: {
    type: [String],
    default: [],
  },
  burnCards: {
    type: [String],
    default: [],
  },
  pot: {
    type: Number,
    default: 0,
  },
  pots: {
    type: [{
      amount: Number,
      eligibleUserIds: [String],
      winners: [String],
    }],
    default: [],
  },
  currentTurnIndex: {
    type: Number,
    default: 0,
  },
  dealerIndex: {
    type: Number,
    default: 0,
  },
  smallBlindIndex: {
    type: Number,
    default: -1,
  },
  bigBlindIndex: {
    type: Number,
    default: -1,
  },
  smallBlind: {
    type: Number,
    default: 500,
  },
  bigBlind: {
    type: Number,
    default: 1000,
  },
  currentBet: {
    type: Number,
    default: 0,
  },
  minRaise: {
    type: Number,
    default: 1000,
  },
  street: {
    type: String,
    enum: ["lobby", "preflop", "flop", "turn", "river", "showdown"],
    default: "lobby",
  },
  handNumber: {
    type: Number,
    default: 0,
  },
  phase: {
    type: String,
    enum: ["lobby", "playing", "ended"],
    default: "lobby",
  },
  winner: {
    type: String,
    default: "",
  },
  lastAction: {
    type: String,
    default: "Room created",
  },
}, {
  timestamps: true,
})

const Room = mongoose.model("Room", RoomSchema)

export default Room
