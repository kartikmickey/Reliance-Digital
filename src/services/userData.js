// Per-user data (cart, wishlist, saved addresses). With Firebase configured this
// lives in Firestore at users/{uid}; in demo mode saved addresses use localStorage.
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, useFirebase } from "./firebase";

export const cloudEnabled = useFirebase;

export async function loadUserData(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

// merge:true so saving the cart never overwrites addresses (and vice versa).
export function saveUserData(uid, data) {
  return setDoc(doc(db, "users", uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ---- addresses ----
const MAX_ADDRESSES = 5;
const key = (uid) => `rd_addresses_${uid}`;

export async function getAddresses(uid) {
  if (cloudEnabled) return (await loadUserData(uid))?.addresses || [];
  try { return JSON.parse(localStorage.getItem(key(uid))) || []; } catch { return []; }
}

async function putAddresses(uid, list) {
  if (cloudEnabled) await saveUserData(uid, { addresses: list });
  else localStorage.setItem(key(uid), JSON.stringify(list));
  return list;
}

export async function addAddress(uid, address) {
  const list = await getAddresses(uid);
  const dup = list.find((a) => a.address === address.address && a.pincode === address.pincode);
  if (dup) return list;
  const next = [{ ...address, id: crypto.randomUUID() }, ...list].slice(0, MAX_ADDRESSES);
  return putAddresses(uid, next);
}

export async function removeAddress(uid, id) {
  return putAddresses(uid, (await getAddresses(uid)).filter((a) => a.id !== id));
}
