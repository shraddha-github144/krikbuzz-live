import { useEffect, useState } from "react";
import Predict from "./Predict.jsx";
import Chat from "./Chat.jsx";
import Ask from "./Ask.jsx";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:4000/ws";
const API = WS_URL.replace(/^ws/, "http").replace(/\/ws$/, "");

const merge = (a, b) =>
  [...new Map([...a, ...b].map((m) => [m.updatedAt + m.name, m])).values()]
    .sort((x, y) => x.updatedAt.localeCompare(y.updatedAt))
    .slice(-30);

export default function App() {
  const [balls, setBalls] = useState(() => JSON.parse(localStorage.getItem("balls") || "[]"));
  useEffect(() => localStorage.setItem("balls", JSON.stringify(balls)), [balls]);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("Connecting...");

  useEffect(() => {
    let socket, timer, lastSeq, stopped = false;

    function connect() {
      const since = lastSeq ? `&since=${lastSeq}` : "";
      socket = new WebSocket(`${WS_URL}?matchId=demo${since}`);
      socket.onopen = () => {
        setStatus("Live");
        fetch(`${API}/api/matches/demo/chat`)
          .then((r) => r.json())
          .then((d) => setMessages((old) => merge(old, d.messages)))
          .catch(() => {});
      };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.type === "chat") return setMessages((old) => merge(old, [data]));
        if (data.type === "commentary")
          return setBalls((old) => old.map((b) => (b.seq === data.seq ? { ...b, commentary: data.text } : b)));
        if (data.type !== "ball" || data.seq <= lastSeq) return;
        lastSeq = data.seq;
        setBalls((old) => (old[0]?.seq === data.seq - 1 ? [data, ...old].slice(0, 30) : [data]));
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
          <Ask api={API} />
          <Chat api={API} messages={messages} />

          <ul>
            {balls.map((b) => (
              <li key={b.seq}>
                {b.over - 1}.{b.ball} {b.wicket ? "WICKET" : b.extra ? `${b.extra} +${b.runs}` : `${b.runs} run(s)`}
                <br />
                {b.commentary}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}