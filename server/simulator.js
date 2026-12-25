import mongoose from "mongoose";

const schema = new mongoose.Schema({
  matchId: String, seq: Number, type: { type: String, default: "ball" },
  game: Number, innings: Number, over: Number, ball: Number,
  batter: String, bowler: String, runs: Number, extra: String, wicket: Boolean,
  score: Number, wickets: Number, overs: String, runRate: Number, target: Number,
  state: Object,
    commentary: { type: String, default() {
      return `${this.bowler} to ${this.batter}: ${this.wicket ? "OUT!" : this.extra || this.runs + " run(s)"}`;
    } },
  createdAt: { type: Date, default: Date.now, expires: 86400 }, // delete after 1 day
});
schema.index({ matchId: 1, seq: 1 }, { unique: true });
export const Ball = mongoose.model("Ball", schema);

const fresh = (game = 1, innings = 1, target = null) =>
  ({ game, innings, target, score: 0, wickets: 0, legal: 0, striker: 0, other: 1 });

function play(s) {
  const [bat, bowl] = s.innings === 1 ? ["Lions", "Tigers"] : ["Tigers", "Lions"];
  const options = ["0","0","0","1","1","1","1","2","2","3","4","4","6","W","wide","noball"];
  const pick = options[Math.floor(Math.random() * options.length)];
  const extra = pick === "wide" || pick === "noball" ? pick : null;
  const wicket = pick === "W";
  const runs = extra ? 1 : wicket ? 0 : Number(pick);

  const ball = {
    game: s.game, innings: s.innings, target: s.target,
    over: Math.floor(s.legal / 6) + 1, ball: (s.legal % 6) + 1,
    batter: `${bat} ${s.striker + 1}`,
    bowler: `${bowl} ${7 + (Math.floor(s.legal / 6) % 5)}`,
    runs, extra, wicket,
  };

  s.score += runs;
  if (!extra) s.legal++;
  if (wicket) s.striker = ++s.wickets + 1; // next batter comes in
  else if (!extra && runs % 2) [s.striker, s.other] = [s.other, s.striker];
  if (!extra && s.legal % 6 === 0) [s.striker, s.other] = [s.other, s.striker];

  Object.assign(ball, {
    score: s.score, wickets: s.wickets,
    overs: `${Math.floor(s.legal / 6)}.${s.legal % 6}`,
    runRate: s.legal ? Number(((s.score * 6) / s.legal).toFixed(2)) : 0,
  });

  const ended = s.wickets === 10 || s.legal === 120 || (s.target && s.score >= s.target);
  const state = !ended ? s : s.innings === 1 ? fresh(s.game, 2, s.score + 1) : fresh(s.game + 1);
  return { ...ball, state };
}

export async function startSimulator(onBall) {
  const last = await Ball.findOne({ matchId: "demo" }).sort({ seq: -1 }).lean();
  let seq = last?.seq ?? 0;
  let state = last?.state ?? fresh();

  async function tick() {
    try {
      const ball = await Ball.create({ matchId: "demo", seq: seq + 1, ...play({ ...state }) });
      seq = ball.seq;
      state = ball.state;
      onBall(ball.toObject());
    } catch (e) {
      console.error("Simulator:", e.message);
      const last = await Ball.findOne({ matchId: "demo" }).sort({ seq: -1 }).lean().catch(() => null);
      if (last) { seq = last.seq; state = last.state; }
    }
    setTimeout(tick, 2500);
  }
  tick();
}