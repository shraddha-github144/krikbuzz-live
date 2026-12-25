const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

export async function askAI(prompt, models = MODELS, timeout = 5000) {
  let error;
  for (const model of models) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(timeout),
    });
    const data = await res.json();
    if (res.ok) return data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "";
    error = new Error(`AI request failed: ${res.status} ${data.error?.message ?? ""}`);
    if (res.status !== 429) break; // try the backup only when the quota is used up
  }
  throw error;
}