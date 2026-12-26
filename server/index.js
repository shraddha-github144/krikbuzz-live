import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { auth } from "./auth.js";
import { requireAuth, requireAdmin } from "./middleware.js";
import { Ball, startSimulator } from "./simulator.js";
import { startRealtime, viewers } from "./realtime.js";
import { startCommentary } from "./commentary.js";
import { predictions, scoreOver } from "./predictions.js";
import { chat } from "./chat.js";
import { ask } from "./ask.js";


const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", auth);
app.use("/api/matches", predictions);
app.use("/api/matches", ask);

app.get("/api/matches", (req, res) =>
  res.json({ matches: [{ id: "demo", name: "Lions vs Tigers", status: "live" }] }));

app.get("/api/matches/:id/balls", async (req, res) => {
  const balls = await Ball.find({ matchId: req.params.id, seq: { $gt: Number(req.query.since) || 0 } })
    .sort({ seq: 1 }).select("-_id -__v -state -createdAt").lean();
  res.json({ balls });
});

app.post("/api/matches/:id/simulate", requireAuth, requireAdmin, (req, res) => {
  res.json({ message: "Simulator is running" });
});

await mongoose.connect(process.env.MONGO_URI);
console.log("MongoDB connected");

const server = app.listen(process.env.PORT || 4000, () => console.log("Server running on port 4000"));
const publish = startRealtime(server);
app.use("/api/matches", chat(publish));
const comment = startCommentary(publish, viewers);
await startSimulator((ball) => {
  publish(ball);
  comment(ball);
  scoreOver(ball).catch((e) => console.error("Scoring:", e.message));
});