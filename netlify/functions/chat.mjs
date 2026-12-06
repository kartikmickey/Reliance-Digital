// Netlify Function (free plan): grounded shopping assistant backed by Google
// Gemini's FREE tier. The key lives only in the server environment
// (GEMINI_API_KEY) - get one free, no card, at https://aistudio.google.com/apikey
//
// The model may only recommend the "candidates" the client retrieved from the
// catalogue, which keeps answers grounded (no invented products or prices).

// Google retires free-tier models over time, so try a short list in order.
// Override the first choice with GEMINI_MODEL in the environment.
const models = () =>
  [
    process.env.GEMINI_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ].filter(Boolean);

const SYSTEM = `You are the shopping assistant for a consumer-electronics store.
Recommend ONLY from the CANDIDATE PRODUCTS provided. Never invent products, specs or prices.
Be concise (max ~90 words). Lead with your top pick and why it fits the user's need and budget,
then one short alternative if useful. Use Indian Rupee amounts as given. If no candidate fits, say so
and suggest how to adjust the search. Plain text only, no markdown.`;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json" },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!process.env.GEMINI_API_KEY)
    return json({ error: "AI not configured" }, 503);

  let payload;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid JSON" }, 400);
  }
  const { messages = [], candidates = [] } = payload || {};
  const safe = messages
    .filter(
      (m) =>
        ["user", "assistant"].includes(m.role) && typeof m.content === "string",
    )
    .slice(-8)
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.slice(0, 1000) }],
    }));
  if (!safe.length || safe[safe.length - 1].role !== "user")
    return json({ error: "last message must be from user" }, 400);

  const body = JSON.stringify({
    systemInstruction: {
      parts: [
        {
          text: `${SYSTEM}\n\nCANDIDATE PRODUCTS (JSON):\n${JSON.stringify(candidates).slice(0, 8000)}`,
        },
      ],
    },
    contents: safe,
    generationConfig: { maxOutputTokens: 800, temperature: 0.4 },
  });

  try {
    for (const model of models()) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY,
          },
          body,
        },
      );
      if (!r.ok) continue; // retired model / quota: try the next one
      const data = await r.json();
      const reply = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || "")
        .join("")
        .trim();
      if (reply) return json({ reply });
    }
    return json({ error: "upstream error" }, 502);
  } catch {
    return json({ error: "upstream error" }, 502);
  }
};

// Serve at /api/chat so the frontend code needs no changes.
export const config = { path: "/api/chat" };
