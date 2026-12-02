import type { User } from "firebase/auth";
import type { Analytics } from "firebase/analytics";

export const firebaseConfig = {
  apiKey: "AIzaSyBbDck24DJ-udQpClYIyK0S5YtFGOpf5FE",
  authDomain: "kyxgo-technology.firebaseapp.com",
  projectId: "kyxgo-technology",
  storageBucket: "kyxgo-technology.firebasestorage.app",
  messagingSenderId: "13010340788",
  appId: "1:13010340788:web:e4cc5d43bbf48016d500e1",
  measurementId: "G-LK68VMD4J3",
};

export async function getFirebaseApp() {
  if (typeof window === "undefined") {
    throw new Error("Firebase Authentication is only available in the browser.");
  }
  const { getApps, initializeApp } = await import("firebase/app");
  const existing = getApps().find((app) => app.name === "[DEFAULT]");
  return existing ?? initializeApp(firebaseConfig);
}

export async function subscribeToFirebaseAuth(listener: (user: User | null) => void) {
  const [{ getAuth, onAuthStateChanged }, app] = await Promise.all([
    import("firebase/auth"),
    getFirebaseApp(),
  ]);
  return onAuthStateChanged(getAuth(app), listener);
}

export async function signInWithFirebase(email: string, password: string) {
  const [{ getAuth, signInWithEmailAndPassword }, app] = await Promise.all([
    import("firebase/auth"),
    getFirebaseApp(),
  ]);
  const result = await signInWithEmailAndPassword(getAuth(app), email, password);
  return result.user;
}

export async function createFirebaseAccount(email: string, password: string, displayName: string) {
  const [{ createUserWithEmailAndPassword, getAuth, updateProfile }, app] = await Promise.all([
    import("firebase/auth"),
    getFirebaseApp(),
  ]);
  const result = await createUserWithEmailAndPassword(getAuth(app), email, password);
  const cleanDisplayName = displayName.trim().replace(/\s+/g, " ");
  if (cleanDisplayName) await updateProfile(result.user, { displayName: cleanDisplayName });
  return result.user;
}

export async function signInWithGoogleFirebase() {
  const [{ getAuth, GoogleAuthProvider, signInWithPopup }, app] = await Promise.all([
    import("firebase/auth"),
    getFirebaseApp(),
  ]);
  return (await signInWithPopup(getAuth(app), new GoogleAuthProvider())).user;
}

export async function sendFirebasePasswordReset(email: string) {
  const [{ getAuth, sendPasswordResetEmail }, app] = await Promise.all([
    import("firebase/auth"),
    getFirebaseApp(),
  ]);
  return sendPasswordResetEmail(getAuth(app), email);
}

export async function signOutFromFirebase() {
  const [{ getAuth, signOut }, app] = await Promise.all([import("firebase/auth"), getFirebaseApp()]);
  return signOut(getAuth(app));
}

export async function initializeFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === "undefined") return null;
  const analyticsModule = await import("firebase/analytics");
  if (!(await analyticsModule.isSupported())) return null;
  const app = await getFirebaseApp();
  return analyticsModule.getAnalytics(app);
}