import express from "express"
import { addFriend, getProfile, loginUser, registerUser } from "../controllers/UserController.js"
import auth from "../middleware/auth.js"

const router = express.Router()

router.post("/register", registerUser)
router.post("/login", loginUser)
router.get("/me", auth, getProfile)
router.post("/friends", auth, addFriend)

export default router
