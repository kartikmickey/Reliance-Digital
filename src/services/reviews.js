// Product reviews: products/{productId}/reviews/{uid} (one review per user). Needs Firebase.
import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import { db, useFirebase } from "./firebase";

export const reviewsEnabled = useFirebase;

export async function getReviews(productId) {
  if (!useFirebase) return [];
  const snap = await getDocs(collection(db, "products", String(productId), "reviews"));
  return snap.docs.map((d) => d.data()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function saveReview(productId, user, { rating, text }) {
  return setDoc(doc(db, "products", String(productId), "reviews", user.uid), {
    uid: user.uid,
    name: user.name,
    rating: Number(rating),
    text: text.trim().slice(0, 1000),
    createdAt: new Date().toISOString(),
  });
}

export const deleteReview = (productId, uid) => deleteDoc(doc(db, "products", String(productId), "reviews", uid));

export const summarise = (reviews) => ({
  count: reviews.length,
  avg: reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0,
});
