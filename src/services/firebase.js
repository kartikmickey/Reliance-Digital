// Single Firebase initialisation shared by auth + Firestore.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const cfg = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

export const useFirebase = Boolean(cfg.apiKey && cfg.projectId);
const app = useFirebase ? initializeApp(cfg) : null;
export const fbAuth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
