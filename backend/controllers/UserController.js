import User from "../models/User.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Register new user
export const registerUser = async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" })
    }

    const existingUser = await User.findOne({ username })
    if (existingUser) {
      return res.status(409).json({ message: "Username is already taken" })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({
      username,
      password: passwordHash,
      userId: `PKR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    })

    res.status(201).json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        username: user.username,
        userId: user.userId,
      },
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}


// Login user
export const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body
    const user = await User.findOne({ username })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid username or password" })
    }

    res.json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        username: user.username,
        userId: user.userId,
      },
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export const getProfile = async (req, res) => {
  const user = await User.findById(req.user.id).populate("friends", "username userId")
  res.json({
    id: user._id,
    username: user.username,
    userId: user.userId,
    friends: user.friends,
  })
}

export const addFriend = async (req, res) => {
  try {
    const { userId } = req.body
    const friend = await User.findOne({ userId })

    if (!friend) return res.status(404).json({ message: "User not found" })
    if (friend._id.equals(req.user.id)) return res.status(400).json({ message: "You cannot add yourself" })

    const user = await User.findById(req.user.id)
    if (!user.friends.some((friendId) => friendId.equals(friend._id))) {
      user.friends.push(friend._id)
      await user.save()
    }

    res.json({ message: "Friend added", friend: { id: friend._id, username: friend.username, userId: friend.userId } })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
