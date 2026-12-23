import { useEffect, useState } from "react";
import Predict from "./Predict.jsx";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:4000/ws";

export default function App() {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState("Connecting...");

  useEffect(() => {
    let socket, timer, lastSeq, stopped = false;

    function connect() {
      const since = lastSeq ? `&since=${lastSeq}` : "";
      socket = new WebSocket(`${WS_URL}?matchId=demo${since}`);
      socket.onopen = () => setStatus("Live");
      socket.onmessage = (e) => {
        const ball = JSON.parse(e.data);
        if (ball.type !== "ball" || ball.seq <= lastSeq) return;
        lastSeq = ball.seq;
        setBalls((old) => [ball, ...old].slice(0, 30));
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus("Reconnecting...");
        timer = setTimeout(connect, 2000);
      };
    }

    connect();
    return () => { stopped = true; clearTimeout(timer); socket.close(); };
  }, []);

  const now = balls[0];

  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Krikbuzz Live</h1>
      <p role="status">{status}</p>

      {!now ? <p>Waiting for the next ball...</p> : (
        <>
          <section aria-label="Scoreboard">
            <p>{now.innings === 1 ? "Lions" : "Tigers"} batting</p>
            <h2>{now.score}/{now.wickets} ({now.overs} overs)</h2>
            <p>Run rate: {now.runRate}{now.target && ` | Target: ${now.target}`}</p>
          </section>
          <Predict now={now} />
          <ul>
            {balls.map((b) => (
              <li key={b.seq}>
                {b.over - 1}.{b.ball} {b.bowler} to {b.batter}:{" "}
                {b.wicket ? "WICKET" : b.extra ? `${b.extra} +${b.runs}` : `${b.runs} run(s)`}
              </li>
            ))}
            
          </ul>
        </>
      )}
    </main>
  );
}