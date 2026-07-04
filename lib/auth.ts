import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth";
import { auth } from "./firebase";
import { createUserProfile, getUserProfile } from "./firestore";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

// Error handling
export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const getAuthErrorMessage = (code: string): string => {
  const errorMessages: Record<string, string> = {
    "auth/user-not-found": "Usuario no encontrado",
    "auth/wrong-password": "Contraseña incorrecta",
    "auth/invalid-credential": "Usuario o contraseña inválidos",
    "auth/email-already-in-use": "El email ya está en uso",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres",
    "auth/invalid-email": "Email inválido",
    "auth/user-disabled": "La cuenta ha sido deshabilitada",
    "auth/too-many-login-attempts": "Demasiados intentos de login, intenta después",
    "auth/too-many-requests": "Demasiados intentos, intenta después",
    "auth/operation-not-allowed": "Operación no permitida",
  };
  return errorMessages[code] || "Error de autenticación";
};

// ===== AUTHENTICATION OPERATIONS =====
export const registerUser = async (
  email: string,
  password: string,
  name: string,
  role: string = "Cajera",
) => {
  try {
    // Set local persistence
    await setPersistence(auth, browserLocalPersistence);

    // Create user
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      normalizeEmail(email),
      password,
    );

    // Create user profile in Firestore
    await createUserProfile(userCredential.user.uid, {
      name,
      email: normalizeEmail(email),
      role,
      hourlyRate: 5000,
      theme: "blanco",
    });

    return {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      name,
      role,
    };
  } catch (error) {
    const err = error as { code: string };
    throw new AuthError(
      err.code,
      getAuthErrorMessage(err.code),
    );
  }
};

export const loginUser = async (username: string, password: string) => {
  try {
    // Set local persistence
    await setPersistence(auth, browserLocalPersistence);

    const userCredential = await signInWithEmailAndPassword(
      auth,
      normalizeEmail(username),
      password,
    );

    // Get user profile from Firestore
    const profile = await getUserProfile(userCredential.user.uid);
    if (profile?.isSuspended) {
      throw new AuthError("auth/user-disabled", "La cuenta ha sido deshabilitada");
    }

    return {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      name: profile?.name || "Usuario",
      role: profile?.role || "Cajera",
      hourlyRate: profile?.hourlyRate || 5000,
      theme: profile?.theme || "blanco",
    };
  } catch (error) {
    const err = error as { code: string };
    throw new AuthError(
      err.code,
      getAuthErrorMessage(err.code),
    );
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    const err = error as { code: string };
    throw new AuthError(
      err.code,
      "Error al cerrar sesión",
    );
  }
};

// ===== AUTH STATE LISTENER =====
export const onAuthStateChange = (
  callback: (user: User | null) => void,
) => {
  return onAuthStateChanged(auth, callback);
};

// ===== HELPER FUNCTIONS =====
export const getCurrentUser = () => {
  return auth.currentUser;
};

export const isUserAuthenticated = (): boolean => {
  return !!auth.currentUser;
};

export const getUserIdToken = async (): Promise<string | null> => {
  try {
    return await auth.currentUser?.getIdToken() || null;
  } catch (error) {
    console.error("Error getting ID token:", error);
    return null;
  }
};
