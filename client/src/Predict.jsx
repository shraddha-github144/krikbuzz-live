import { useEffect, useState } from "react";

const API = (import.meta.env.VITE_WS_URL || "ws://localhost:4000/ws")
  .replace(/^ws/, "http").replace(/\/ws$/, "");

export default function Predict({ now }) {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState("");
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    fetch(`${API}/api/matches/demo/leaderboard`)
      .then((r) => r.json())
      .then((d) => setLeaders(d.leaderboard))
      .catch(() => setMessage("Could not load the leaderboard"));
  }, [now.over]);

  async function post(path, body) {
    try {
      const res = await fetch(API + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.status === 401 && token) { localStorage.removeItem("token"); setToken(null); }
      setMessage(data.error || data.message || "");
      return data;
    } catch {
      setMessage("Network error, please try again");
    }
  }

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    const data = await post(`/api/auth/${isNew ? "signup" : "login"}`, body);
    if (data?.token) { localStorage.setItem("token", data.token); setToken(data.token); }
  }

  return (
    <section aria-label="Predictions">
      <h2>Predict over {now.over + 1}</h2>

      {token ? ["0-5", "6-10", "11+"].map((bucket) => (
        <button key={bucket} onClick={() => post("/api/matches/demo/predictions",
          { innings: now.innings, over: now.over + 1, bucket })}>
          {bucket} runs
        </button>
      )) : (
        <form onSubmit={submit}>
          {isNew && <input name="name" aria-label="Name" placeholder="Name" required />}
          <input name="email" type="email" aria-label="Email" placeholder="Email" required />
          <input name="password" type="password" aria-label="Password" placeholder="Password" required />
          <button>{isNew ? "Sign up" : "Log in"}</button>
          <button type="button" onClick={() => setIsNew(!isNew)}>
            {isNew ? "I have an account" : "Create account"}
          </button>
        </form>
      )}

      <p role="status">{message}</p>
      <h3>Leaderboard</h3>
      {leaders.length === 0 ? <p>No predictions yet</p> : (
        <ol>{leaders.map((l, i) => <li key={i}>{l.name}: {l.points}</li>)}</ol>
      )}
    </section>
  );
}