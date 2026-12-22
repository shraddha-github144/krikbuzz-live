import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { auth } from "./auth.js";
import { requireAuth, requireAdmin } from "./middleware.js";

const app = express();
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", auth);
app.post("/api/matches/:id/simulate", requireAuth, requireAdmin, (req, res) => {
  res.json({ message: "Simulator coming next" });
});

await mongoose.connect(process.env.MONGO_URI);
console.log("MongoDB connected");

app.listen(process.env.PORT || 4000, () => console.log("Server running on port 4000"));