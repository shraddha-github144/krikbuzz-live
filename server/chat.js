import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth } from "./middleware.js";
import { isAbusive } from "./ai.js";

const Message = mongoose.model("Message", new mongoose.Schema({
  matchId: String, name: String, text: String,
}, { timestamps: true }));

const recent = new Map(); // userId -> times of recent messages

export function chat(publish) {
  const router = Router();

  router.get("/:id/chat", async (req, res) => {
    const messages = await Message.find({ matchId: req.params.id }).sort({ _id: -1 }).limit(30).lean();
    res.json({ messages: messages.reverse() });
  });

  router.post("/:id/chat", requireAuth, async (req, res) => {
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim() || text.length > 200)
      return res.status(400).json({ error: "Message must be 1 to 200 characters" });

    const times = (recent.get(req.user.id) || []).filter((t) => Date.now() - t < 10000);
    if (times.length >= 5) return res.status(429).json({ error: "Too many messages, wait a few seconds" });
    recent.set(req.user.id, [...times, Date.now()]);

    if (await isAbusive(text))
      return res.status(422).json({ error: "Message blocked: please be respectful" });
    const user = await mongoose.model("User").findById(req.user.id);
    if (!user) return res.status(401).json({ error: "Please log in" });
    const saved = await Message.create({ matchId: req.params.id, name: user.name, text: text.trim() });
    publish({ ...saved.toObject(), type: "chat" });
    res.status(201).json({ message: "Sent" });
  });

  return router;
}