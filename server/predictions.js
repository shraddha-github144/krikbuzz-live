import { Router } from "express";
import mongoose from "mongoose";
import { Ball } from "./simulator.js";
import { requireAuth } from "./middleware.js";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  matchId: String, game: Number, innings: Number, over: Number,
  bucket: String, points: { type: Number, default: 0 },
});
schema.index({ userId: 1, matchId: 1, game: 1, innings: 1, over: 1 }, { unique: true });
const Prediction = mongoose.model("Prediction", schema);

const buckets = ["0-5", "6-10", "11+"];
export const predictions = Router();

predictions.post("/:id/predictions", requireAuth, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  if (![1, 2].includes(innings) || !Number.isInteger(over) || over < 1 || over > 20 || !buckets.includes(bucket))
    return res.status(400).json({ error: "Invalid prediction" });
  const now = await Ball.findOne({ matchId: req.params.id }).sort({ seq: -1 }).lean();
  if (!now) return res.status(404).json({ error: "Match not found" });
  const nextOver = now.state.innings !== now.innings ? 1 : now.over + 1;
  if (now.state.game !== now.game || innings !== now.state.innings || over !== nextOver)
    return res.status(409).json({ error: "You can only predict the next over" });
  try {
    await Prediction.create({ userId: req.user.id, matchId: req.params.id, game: now.game, innings, over, bucket });
    res.status(201).json({ message: "Prediction saved" });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "Already predicted this over" });
    throw e;
  }
});

predictions.get("/:id/leaderboard", async (req, res) => {
  const leaderboard = await Prediction.aggregate([
    { $match: { matchId: req.params.id } },
    { $group: { _id: "$userId", points: { $sum: "$points" } } },
    { $sort: { points: -1 } },
    { $limit: 10 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $project: { _id: 0, points: 1, name: { $first: "$user.name" } } },
  ]);
  res.json({ leaderboard });
});

export async function scoreOver(ball) {
  const { matchId, game, innings, over, state } = ball;
  const overDone = !ball.extra && ball.overs.endsWith(".0");
  const inningsDone = state.game !== game || state.innings !== innings;
  if (!overDone && !inningsDone) return;
  const key = { matchId, game, innings, over };
  const balls = await Ball.find(key).lean();
  const runs = balls.reduce((sum, b) => sum + b.runs, 0);
  const right = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
  for (const [i, bucket] of buckets.entries()) {
    const points = i === right ? 10 : Math.abs(i - right) === 1 ? 3 : 0;
    await Prediction.updateMany({ ...key, bucket }, { points });
  }
}