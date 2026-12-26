import { useState } from "react";


export default function Ask({ api }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setAnswer("");
    try {
      const res = await fetch(`${api}/api/matches/demo/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      setAnswer(data.answer || data.error);
    } catch {
      setAnswer("Network error, please try again");
    }
    setLoading(false);
  }

  return (
    <section aria-label="Ask the match">
      <h3>Ask the match</h3>
      <form onSubmit={submit}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)}
          aria-label="Your question" placeholder="Who is the top scorer?" maxLength={200} required />
        <button disabled={loading}>{loading ? "Thinking..." : "Ask"}</button>
      </form>
      <p role="status">{answer}</p>
    </section>
  );
}