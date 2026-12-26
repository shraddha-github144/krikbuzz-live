import { test } from "node:test";
import assert from "node:assert";
import { isAbusive } from "../ai.js";

const API = process.env.API || "http://localhost:4000";
const post = (path, body, token) => fetch(API + path, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
  body: JSON.stringify(body),
});

test("unit: word list blocks abuse", async () => {
  assert.strictEqual(await isAbusive("you idiot"), true);
});

test("contract: health", async () => {
  const data = await (await fetch(`${API}/api/health`)).json();
  assert.deepStrictEqual(data, { status: "ok" });
});

test("contract: balls since seq are newer and in order", async () => {
  const { balls } = await (await fetch(`${API}/api/matches/demo/balls?since=5`)).json();
  assert.ok(balls.every((b, i) => b.seq > (i ? balls[i - 1].seq : 5)));
});

test("contract: signup, and a fan cannot simulate", async () => {
  const user = { email: `t${Date.now()}@test.com`, password: "test1234", name: "Tester" };
  const data = await (await post("/api/auth/signup", user)).json();
  assert.ok(data.token && data.user);
  assert.strictEqual((await post("/api/matches/demo/simulate", {}, data.token)).status, 403);
  assert.strictEqual((await post("/api/matches/demo/simulate", {})).status, 401);
});