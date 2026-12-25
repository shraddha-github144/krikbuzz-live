import { askAI } from "./ai.js";
import { Ball } from "./simulator.js";

export function startCommentary(publish, viewers) {
  let pending = [];

  setInterval(async () => {
    const balls = pending.splice(0).slice(-30);
    if (!balls.length) return;
    const data = balls.map(({ seq, batter, bowler, runs, extra, wicket }) =>
      ({ seq, batter, bowler, runs, extra, wicket }));
    try {
      const answer = await askAI(
        "Write one short, lively cricket commentary line for each ball, using only this data. " +
        "Do not mention scores or statistics. Reply only with a JSON array of {seq, text}.\n" + JSON.stringify(data), ["gemini-3.1-flash-lite"], 15000);
      for (const { seq, text } of JSON.parse(answer.match(/\[[\s\S]*\]/)[0])) {
        const ball = balls.find((b) => b.seq === seq);
        // guardrail: reject a wrong "six" or "four"
        if (!ball || typeof text !== "string" || (ball.runs !== 6 && /\bsix\b/i.test(text)) ||
            (ball.runs !== 4 && /\bfour\b/i.test(text))) continue;
        await Ball.updateOne({ matchId: ball.matchId, seq }, { commentary: text });
        publish({ type: "commentary", matchId: ball.matchId, seq, text });
      }
    } catch (e) {
      console.error("Commentary:", e.message);
    }
  }, 60000);

  return (ball) => { if (viewers()) pending.push(ball); };
}