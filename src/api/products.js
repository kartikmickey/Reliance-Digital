import axios from "axios";
import { collection, getDocs } from "firebase/firestore";
import { db, useFirebase } from "../services/firebase";

const BASE =
  process.env.REACT_APP_API_URL || "https://electronicsproductdata.onrender.com";

const http = axios.create({ baseURL: BASE, timeout: 30000 });
const cache = new Map();

const discountOf = (price, mrp) => (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

const normalise = (p) => ({
  ...p,
  price: Number(p.price),
  mrp: Number(p.mrp) || Number(p.price),
  // Always derived from price + MRP so it can never be stale or missing.
  save: discountOf(Number(p.price), Number(p.mrp) || Number(p.price)),
  emi: Number(p.emi) || 0,
  warranty: Number(p.warranty) || 0,
  stock: p.stock === undefined || p.stock === null ? undefined : Number(p.stock),
});

// Original data source: hosted API, with the bundled copy as a fallback.
// Also used by the admin "Import starter catalogue" button to seed Firestore.
export async function fetchSeedProducts() {
  let data;
  try {
    data = (await http.get("/products", { params: { _limit: 500 } })).data;
  } catch {
    // Free hosting can sleep or disappear: fall back to the bundled copy of the data.
    data = (await axios.get(`${process.env.PUBLIC_URL || ""}/products.json`)).data;
  }
  return dedupe(data.map(normalise));
}

const dedupe = (list) => {
  const seen = new Set();
  return list.filter((p) => {
    const key = (p.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

async function fetchFromFirestore() {
  const snap = await getDocs(collection(db, "products"));
  return snap.docs
    .map((d) => normalise({ ...d.data(), id: d.id }))
    .filter((p) => p.active !== false && p.name);
}

export const clearCatalogCache = () => cache.clear();

// The catalogue is small, so it is fetched once and cached; searching, filtering,
// sorting and pagination then run client-side (instant, no request per click).
// Source order: Firestore (managed from /admin) -> hosted API -> bundled JSON.
export async function fetchCatalog() {
  if (cache.has("catalog")) return cache.get("catalog");
  let items = [];
  if (useFirebase) {
    try { items = await fetchFromFirestore(); } catch (e) { console.warn("Firestore catalogue unavailable:", e.message); }
  }
  if (!items.length) items = await fetchSeedProducts();
  cache.set("catalog", items);
  return items;
}

export async function fetchProducts(params = {}) {
  const { page = 1, limit = 12, q, sort, order = "asc", category, brand, minPrice, maxPrice } = params;
  const catalog = await fetchCatalog();
  const terms = (q || "").toLowerCase().split(/\s+/).filter(Boolean);
  let items = catalog.filter(
    (p) =>
      (!category || p.category === category) &&
      (!brand || p.brand === brand) &&
      (!minPrice || p.price >= Number(minPrice)) &&
      (!maxPrice || p.price <= Number(maxPrice)) &&
      terms.every((t) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(t))
  );
  if (sort) {
    const dir = order === "desc" ? -1 : 1;
    items = [...items].sort((a, b) => (a[sort] - b[sort]) * dir);
  }
  const total = items.length;
  return { items: items.slice((page - 1) * limit, page * limit), total };
}

export async function fetchProduct(id) {
  const catalog = await fetchCatalog();
  const found = catalog.find((p) => String(p.id) === String(id));
  if (found) return found;
  const err = new Error("Product not found");
  err.response = { status: 404 };
  throw err;
}

export async function fetchBrands(category) {
  const items = await fetchCatalog();
  const set = new Set(
    items.filter((p) => !category || p.category === category).map((p) => p.brand)
  );
  return [...set].filter(Boolean).sort();
}
