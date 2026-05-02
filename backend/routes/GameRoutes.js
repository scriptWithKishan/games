import express from "express"
import {
  createRoom,
  deleteRoom,
  getRoom,
  inviteToRoom,
  joinRoom,
  listGames,
  listRooms,
  playerAction,
  sendMessage,
  startHand,
} from "../controllers/GameController.js"
import auth from "../middleware/auth.js"

const router = express.Router()

router.get("/games", auth, listGames)
router.get("/rooms", auth, listRooms)
router.post("/rooms", auth, createRoom)
router.get("/rooms/:id", auth, getRoom)
router.delete("/rooms/:id", auth, deleteRoom)
router.post("/rooms/:id/join", auth, joinRoom)
router.post("/rooms/:id/invite", auth, inviteToRoom)
router.post("/rooms/:id/start", auth, startHand)
router.post("/rooms/:id/action", auth, playerAction)
router.post("/rooms/:id/messages", auth, sendMessage)

export default router
