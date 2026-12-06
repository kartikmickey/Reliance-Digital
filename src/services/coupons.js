// Coupons live in Firestore (coupons/{CODE}); managed from /admin.
// NOTE: without a server (Cloud Functions need a paid plan) the discount is computed
// in the browser, so this is demo-grade. Real stores must re-validate on the server.
import { doc, getDoc } from "firebase/firestore";
import { db, useFirebase } from "./firebase";

export async function validateCoupon(code, subtotal) {
  if (!useFirebase) throw new Error("Coupons need Firebase to be configured.");
  const id = code.trim().toUpperCase();
  if (!id) throw new Error("Enter a coupon code.");
  const snap = await getDoc(doc(db, "coupons", id));
  const c = snap.exists() ? snap.data() : null;
  if (!c || c.active === false) throw new Error("This coupon isn't valid.");
  if (c.minOrder && subtotal < c.minOrder) throw new Error(`Add items worth ₹${c.minOrder} or more to use this coupon.`);
  let amount = c.type === "flat" ? c.value : Math.round((subtotal * c.value) / 100);
  if (c.maxDiscount) amount = Math.min(amount, c.maxDiscount);
  amount = Math.min(amount, subtotal);
  return { code: id, amount, label: c.type === "flat" ? `₹${c.value} off` : `${c.value}% off` };
}
