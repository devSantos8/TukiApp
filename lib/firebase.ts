import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const isConfigured = !!firebaseConfig.apiKey && firebaseConfig.apiKey !== "tu_api_key_aqui";

if (!isConfigured) {
  if (typeof window !== "undefined") {
    console.warn(
      "%c🚨 Tuki App: Firebase credentials are not configured. Please create .env.local with your keys.",
      "color: red; font-weight: bold; font-size: 14px;"
    );
  } else {
    console.warn(
      "\x1b[31m%s\x1b[0m",
      "🚨 Tuki App: Firebase credentials are not configured. Please create .env.local with your keys."
    );
  }
}

// Initialize Firebase (prevent duplicate initialization in Next.js)
const app = getApps().length
  ? getApp()
  : isConfigured
    ? initializeApp(firebaseConfig)
    : null;

// Initialize Services (safe fallback to prevent module evaluation crashes)
export const auth: Auth = app ? getAuth(app) : ({} as Auth);
export const db: Firestore = app ? getFirestore(app) : ({} as Firestore);
export const storage: FirebaseStorage = app ? getStorage(app) : ({} as FirebaseStorage);

export default app;
