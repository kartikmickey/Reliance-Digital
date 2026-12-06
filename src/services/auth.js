// Auth service. Uses Firebase Auth when REACT_APP_FIREBASE_* variables are set;
// otherwise falls back to a clearly-labelled local demo mode (localStorage) so
// the app still works with zero configuration.
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from "firebase/auth";
import { fbAuth, useFirebase } from "./firebase";

export const mode = useFirebase ? "firebase" : "demo";
const toUser = (u) => (u ? { uid: u.uid, email: u.email, name: u.displayName || u.email.split("@")[0] } : null);

// ---- demo mode helpers ----
const USERS = "rd_demo_users";
const SESSION = "rd_demo_session";
const listeners = new Set();
const readJSON = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
};
const emit = () => listeners.forEach((l) => l(readJSON(SESSION, null)));
const hash = (s) => btoa(unescape(encodeURIComponent(s))); // demo only - NOT secure

export function onChange(cb) {
  if (useFirebase) return onAuthStateChanged(fbAuth, (u) => cb(toUser(u)));
  listeners.add(cb);
  cb(readJSON(SESSION, null));
  return () => listeners.delete(cb);
}

export async function register({ name, email, password }) {
  if (useFirebase) {
    const cred = await createUserWithEmailAndPassword(fbAuth, email, password);
    await updateProfile(cred.user, { displayName: name });
    return toUser({ ...cred.user, displayName: name });
  }
  const users = readJSON(USERS, []);
  if (users.some((u) => u.email === email.toLowerCase()))
    throw new Error("An account with this email already exists.");
  const user = { uid: crypto.randomUUID(), email: email.toLowerCase(), name, pw: hash(password) };
  localStorage.setItem(USERS, JSON.stringify([...users, user]));
  const session = { uid: user.uid, email: user.email, name };
  localStorage.setItem(SESSION, JSON.stringify(session));
  emit();
  return session;
}

export async function login({ email, password }) {
  if (useFirebase) {
    const cred = await signInWithEmailAndPassword(fbAuth, email, password);
    return toUser(cred.user);
  }
  const u = readJSON(USERS, []).find((x) => x.email === email.toLowerCase() && x.pw === hash(password));
  if (!u) throw new Error("Incorrect email or password.");
  const session = { uid: u.uid, email: u.email, name: u.name };
  localStorage.setItem(SESSION, JSON.stringify(session));
  emit();
  return session;
}

export async function resetPassword(email) {
  if (!useFirebase) throw new Error("Password reset needs Firebase to be configured.");
  await sendPasswordResetEmail(fbAuth, email);
}

export async function logout() {
  if (useFirebase) return signOut(fbAuth);
  localStorage.removeItem(SESSION);
  emit();
}
