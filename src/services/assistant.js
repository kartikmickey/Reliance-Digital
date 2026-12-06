// AI shopping assistant.
// 1. parseIntent(): offline natural-language understanding (category, budget,
//    brand, use-case) used to retrieve candidate products from the catalogue.
// 2. askAssistant(): sends the candidates to /api/chat (Google Gemini free tier, server-side key)
//    for a grounded recommendation. If the endpoint is unavailable it falls
//    back to a local, rule-based answer so the feature never hard-fails.
import { fetchCatalog } from "../api/products";
import { formatINR, shortName } from "../utils/format";

const CATEGORY_WORDS = {
  Laptop: ["laptop", "notebook", "macbook", "computer"],
  Mobile: ["phone", "mobile", "smartphone", "iphone", "android"],
  TV: ["tv", "television", "smart tv", "led", "oled", "qled"],
  Audio: ["audio", "headphone", "earphone", "earbud", "speaker", "soundbar", "neckband"],
  HomeAppliances: ["ac", "air conditioner", "fridge", "refrigerator", "washing machine", "appliance", "cooler"],
};
const USE_CASES = {
  student: ["student", "college", "school", "study"],
  gaming: ["gaming", "gamer", "games"],
  office: ["office", "work", "business", "productivity"],
  family: ["family", "home", "living room"],
};

const num = (s) => {
  const m = s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|thousand|lakh|lac)?/i);
  if (!m) return null;
  const mult = { k: 1e3, thousand: 1e3, lakh: 1e5, lac: 1e5 }[(m[2] || "").toLowerCase()] || 1;
  return Math.round(parseFloat(m[1]) * mult);
};

export function parseIntent(text, brands = []) {
  const t = text.toLowerCase();
  const intent = { category: null, maxPrice: null, minPrice: null, brand: null, useCase: null, cheapest: false, best: false };
  for (const [cat, words] of Object.entries(CATEGORY_WORDS))
    if (words.some((w) => new RegExp(`\\b${w}s?\\b`).test(t))) { intent.category = cat; break; }
  const under = t.match(/(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of)?)\s*(?:rs\.?|₹|inr)?\s*([\d,.]+\s*(?:k|thousand|lakh|lac)?)/);
  if (under) intent.maxPrice = num(under[1]);
  const above = t.match(/(?:above|over|more than|at least|minimum)\s*(?:rs\.?|₹|inr)?\s*([\d,.]+\s*(?:k|thousand|lakh|lac)?)/);
  if (above) intent.minPrice = num(above[1]);
  const between = t.match(/between\s*(?:rs\.?|₹)?\s*([\d,.]+\s*(?:k|lakh)?)\s*(?:and|to|-)\s*(?:rs\.?|₹)?\s*([\d,.]+\s*(?:k|lakh)?)/);
  if (between) { intent.minPrice = num(between[1]); intent.maxPrice = num(between[2]); }
  intent.brand = brands.find((b) => new RegExp(`\\b${b.toLowerCase()}\\b`).test(t)) || null;
  for (const [k, words] of Object.entries(USE_CASES))
    if (words.some((w) => t.includes(w))) { intent.useCase = k; break; }
  intent.cheapest = /cheap|lowest|affordable|budget/.test(t);
  intent.best = /best|top|premium|flagship/.test(t);
  return intent;
}

const USE_CASE_HINTS = {
  student: /i3|i5|ryzen 5|8 ?gb|ssd|lightweight/i,
  gaming: /gaming|rtx|gtx|ryzen 7|i7|144 ?hz|16 ?gb/i,
  office: /i5|i7|ryzen|ssd|microsoft office|mso/i,
  family: /smart|4k|uhd|inverter|star/i,
};

export function retrieve(catalog, intent, limit = 5) {
  let items = catalog.filter(
    (p) =>
      (!intent.category || p.category === intent.category) &&
      (!intent.brand || p.brand === intent.brand) &&
      (!intent.maxPrice || p.price <= intent.maxPrice) &&
      (!intent.minPrice || p.price >= intent.minPrice)
  );
  const hint = intent.useCase && USE_CASE_HINTS[intent.useCase];
  const score = (p) =>
    p.save * 0.5 +
    (hint && hint.test(`${p.name} ${(p.keyfeatures || []).join(" ")}`) ? 25 : 0) +
    (intent.best ? p.price / 5000 : 0) -
    (intent.cheapest ? p.price / 2000 : 0);
  items = items.sort((a, b) => score(b) - score(a));
  return items.slice(0, limit);
}

function localAnswer(question, intent, picks) {
  if (!picks.length)
    return "I couldn't find an exact match. Try widening your budget or removing the brand - or browse all products.";
  const top = picks[0];
  const bits = [];
  if (intent.category) bits.push(intent.category === "HomeAppliances" ? "home appliances" : intent.category.toLowerCase() + "s");
  if (intent.maxPrice) bits.push(`under ${formatINR(intent.maxPrice)}`);
  if (intent.useCase) bits.push(`for ${intent.useCase} use`);
  return `Here are ${picks.length} pick${picks.length > 1 ? "s" : ""}${bits.length ? " for " + bits.join(" ") : ""}. My top choice is the ${shortName(top.name).slice(0, 60)} at ${formatINR(top.price)} (${top.save}% off).`;
}

export async function askAssistant(history) {
  const catalog = await fetchCatalog();
  const brands = [...new Set(catalog.map((p) => p.brand).filter(Boolean))];
  const question = history[history.length - 1].content;
  const intent = parseIntent(question, brands);
  // Merge context from earlier turns (e.g. "what about Dell?")
  const prevUser = history.filter((m) => m.role === "user").slice(0, -1).pop();
  if (prevUser) {
    const prev = parseIntent(prevUser.content, brands);
    for (const k of ["category", "maxPrice", "minPrice", "useCase"]) intent[k] = intent[k] || prev[k];
  }
  const picks = retrieve(catalog, intent, 5);
  const candidates = picks.map((p) => ({
    id: p.id, name: shortName(p.name), brand: p.brand, price: p.price, mrp: p.mrp,
    discount: p.save, emi: p.emi, features: p.keyfeatures,
  }));

  let reply;
  let source = "local";
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-8), candidates }),
    });
    if (!res.ok) throw new Error("no ai endpoint");
    const data = await res.json();
    reply = data.reply;
    source = "ai";
  } catch {
    reply = localAnswer(question, intent, picks);
  }
  return { reply, products: picks, source };
}
