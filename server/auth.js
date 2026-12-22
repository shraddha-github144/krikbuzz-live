import { Router } from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const User = mongoose.model("User", new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  name: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["fan", "admin"], default: "fan" },
}));

const reply = (user) => ({
  token: jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" }),
  user: { id: user._id, email: user.email, name: user.name, role: user.role },
});

export const auth = Router();

auth.post("/signup", async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (![email, password, name].every((v) => typeof v === "string" && v))
    return res.status(400).json({ error: "email, password and name are required" });
  const hash = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ email, name, password: hash });
    res.status(201).json(reply(user));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "Email already registered" });
    throw e;
  }
});

auth.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string")
    return res.status(400).json({ error: "email and password are required" });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ error: "Wrong email or password" });
  res.json(reply(user));
});