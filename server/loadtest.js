const URL = "wss://krikbuzz-live-rl0j.onrender.com/ws?matchId=demo";
const CLIENTS = 50;
const seen = new Map(); // seq -> times when clients received it
let open = 0;

const sockets = Array.from({ length: CLIENTS }, () => {
  const ws = new WebSocket(URL);
  ws.onopen = () => open++;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type !== "ball") return;
    if (!seen.has(m.seq)) seen.set(m.seq, []);
    seen.get(m.seq).push(Date.now());
  };
  return ws;
});

setTimeout(() => {
  // skip the first and last ball, which may be only partly received
  const balls = [...seen.entries()].sort((a, b) => a[0] - b[0]).slice(1, -1);
  const full = balls.filter(([, times]) => times.length === CLIENTS);
  const spread = Math.max(0, ...full.map(([, t]) => Math.max(...t) - Math.min(...t)));
  console.log(`Connected: ${open}/${CLIENTS}`);
  console.log(`Balls received by all clients: ${full.length}/${balls.length}`);
  console.log(`Slowest gap between first and last client: ${spread} ms`);
  sockets.forEach((ws) => ws.close());
}, 30000);