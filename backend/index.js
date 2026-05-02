import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import userRoutes from "./routes/UserRoutes.js"
import gameRoutes from "./routes/GameRoutes.js"

// Initialize app
const app = express();
dotenv.config();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
import connectDB from "./config/db.js"
connectDB();

// Routes
app.get("/", (req, res) => {
  res.json({ message: "Poker API is running" })
})
app.use("/api/auth", userRoutes)
app.use("/api", gameRoutes)

// Error handling
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" })
})
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
