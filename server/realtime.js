import { WebSocketServer } from "ws";
import { Ball } from "./simulator.js";

const send = (socket, { _id, __v, state, createdAt, ...ball }) =>
  socket.send(JSON.stringify(ball));

export let viewers = () => 0;
export function startRealtime(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });
  viewers = () => wss.clients.size;

  wss.on("connection", async (socket, req) => {
    const params = new URL(req.url, "http://localhost").searchParams;
    socket.matchId = params.get("matchId");
    socket.queue = []; // holds live balls while we send missed ones
    try {
      let last = 0;
      if (params.has("since")) {
        last = Number(params.get("since")) || 0;
        const missed = await Ball.find({ matchId: socket.matchId, seq: { $gt: last } }).sort({ seq: 1 }).lean();
        for (const ball of missed) send(socket, ball);
        last = missed.at(-1)?.seq ?? last;
      }
      for (const ball of socket.queue) if (ball.seq > last) send(socket, ball);
      socket.queue = null;
    } catch {
      socket.close();
    }
  });

  return (ball) => {
    for (const socket of wss.clients) {
      if (socket.matchId !== ball.matchId) continue;
      if (socket.queue) socket.queue.push(ball);
      else send(socket, ball);
    }
  };
}