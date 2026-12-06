// Orders: Firestore `orders/{id}` when Firebase is configured, otherwise localStorage.
import { collection, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db, useFirebase } from "./firebase";

const KEY = "rd_orders";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const byNewest = (a, b) => (a.placedAt < b.placedAt ? 1 : -1);

export async function saveOrder({ uid, items, totals, address, payment, coupon }) {
  const order = {
    id: "RD" + Date.now().toString(36).toUpperCase(),
    uid, items, totals, address, payment,
    ...(coupon ? { coupon } : {}),
    status: "confirmed",
    placedAt: new Date().toISOString(),
  };
  if (useFirebase) await setDoc(doc(db, "orders", order.id), order);
  else localStorage.setItem(KEY, JSON.stringify([order, ...read()]));
  return order;
}

export async function getOrders(uid) {
  if (useFirebase) {
    const snap = await getDocs(query(collection(db, "orders"), where("uid", "==", uid)));
    return snap.docs.map((d) => d.data()).sort(byNewest);
  }
  return read().filter((o) => o.uid === uid).sort(byNewest);
}

export async function getOrder(id) {
  if (useFirebase) {
    const snap = await getDoc(doc(db, "orders", id));
    return snap.exists() ? snap.data() : null;
  }
  return read().find((o) => o.id === id) || null;
}
