// Admin operations. Every write is also enforced by Firestore security rules
// (isAdmin() = a document exists at admins/{uid}), not just hidden in the UI.
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import { clearCatalogCache, fetchSeedProducts } from "../api/products";

export async function checkIsAdmin(uid) {
  try { return (await getDoc(doc(db, "admins", uid))).exists(); } catch { return false; }
}

// "Processor: i5" -> { Processor: "i5" }
const specsFrom = (features = []) =>
  Object.fromEntries(features.filter((f) => f.includes(":")).map((f) => { const i = f.indexOf(":"); return [f.slice(0, i).trim(), f.slice(i + 1).trim()]; }));

export async function listAllProducts() {
  const snap = await getDocs(collection(db, "products"));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveProduct(p) {
  const id = String(p.id || Date.now());
  const price = Number(p.price), mrp = Number(p.mrp) || price;
  const data = {
    name: p.name.trim(), brand: p.brand.trim(), category: p.category,
    price, mrp, save: mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0,
    emi: Number(p.emi) || 0, warranty: Number(p.warranty) || 0, stock: Math.max(0, Number(p.stock) || 0),
    img: p.img.trim(), images: [p.img.trim(), ...(p.images || []).filter(Boolean)],
    description: p.description || "", keyfeatures: p.keyfeatures || [], specs: p.specs || {},
    active: p.active !== false,
  };
  await setDoc(doc(db, "products", id), data);
  clearCatalogCache();
  return { ...data, id };
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, "products", String(id)));
  clearCatalogCache();
}

// One-click import of the starter catalogue into Firestore.
export async function seedCatalog() {
  const items = await fetchSeedProducts();
  const batch = writeBatch(db);
  items.forEach((p) => {
    const { id, ...rest } = p;
    batch.set(doc(db, "products", String(id)), {
      ...rest,
      images: p.img ? [p.img] : [],
      stock: 25,
      description: (p.keyfeatures || []).join(". "),
      specs: specsFrom(p.keyfeatures),
      active: true,
    });
  });
  await batch.commit();
  clearCatalogCache();
  return items.length;
}

export async function listAllOrders() {
  const snap = await getDocs(collection(db, "orders"));
  return snap.docs.map((d) => d.data()).sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1));
}
export const setOrderStatus = (id, status) => updateDoc(doc(db, "orders", id), { status });

export async function listCoupons() {
  const snap = await getDocs(collection(db, "coupons"));
  return snap.docs.map((d) => ({ ...d.data(), code: d.id }));
}
export const saveCoupon = (c) =>
  setDoc(doc(db, "coupons", c.code.trim().toUpperCase()), {
    type: c.type, value: Number(c.value), minOrder: Number(c.minOrder) || 0,
    maxDiscount: Number(c.maxDiscount) || 0, active: c.active !== false,
  });
export const deleteCoupon = (code) => deleteDoc(doc(db, "coupons", code));
