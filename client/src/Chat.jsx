import { useState } from "react";

export default function Chat({ api, messages }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function send(e) {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return setError("Log in above to chat");
    try {
      const res = await fetch(`${api}/api/matches/demo/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (res.status === 401) {
        localStorage.removeItem("token");
        window.location.reload();
     }
      setError(data.error || "");
      if (res.ok) setText("");
    } catch {
      setError("Network error, please try again");
    }
  }

  return (
    <section aria-label="Fan chat">
      <h3>Fan chat</h3>
      <div role="log" style={{ maxHeight: 200, overflowY: "auto" }}>
        {messages.length === 0 && <p>No messages yet</p>}
        {messages.map((m, i) => (
          <p key={i}><strong>{m.name}:</strong> {m.text}</p>
        ))}
      </div>
      <form onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)}
          aria-label="Chat message" placeholder="Say something" maxLength={200} required />
        <button>Send</button>
      </form>
      <p role="alert">{error}</p>
    </section>
  );
}