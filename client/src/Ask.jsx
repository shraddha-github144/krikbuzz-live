import { useState } from "react";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function Ask({ api }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  async function ask(q) {
    setLoading(true);
    setAnswer("");
    try {
      const res = await fetch(`${api}/api/matches/demo/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setAnswer(data.answer || data.error);
    } catch {
      setAnswer("Network error, please try again");
    }
    setLoading(false);
  }

  function speak() {
    const mic = new Recognition();
    mic.lang = "en-IN";
    mic.onresult = (e) => {
      const said = e.results[0][0].transcript;
      setQuestion(said);
      ask(said);
    };
    mic.onerror = () => setAnswer("Could not hear you. Please allow the mic or type.");
    mic.onend = () => setListening(false);
    setListening(true);
    mic.start();
  }

  return (
    <section aria-label="Ask the match">
      <h3>Ask the match</h3>
      <form onSubmit={(e) => { e.preventDefault(); ask(question); }}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)}
          aria-label="Your question" placeholder="Who is the top scorer?" maxLength={200} required />
        <button disabled={loading}>{loading ? "Thinking..." : "Ask"}</button>
        {Recognition && (
          <button type="button" onClick={speak} disabled={listening || loading}>
            {listening ? "Listening..." : "🎤 Speak"}
          </button>
        )}
      </form>
      <p role="status">{answer}</p>
    </section>
  );
}