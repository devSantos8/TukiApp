import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  setPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { auth } from "./firebase";
import { createUserProfile, getUserProfile } from "./firestore";

const AUTH_EMAIL_DOMAIN = "tuki.local";

const toAuthEmail = (username: string) => {
  const safeUsername = username
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]/g, ".")
    .replace(/^\.+|\.+$/g, "") || "usuario";
  return `${safeUsername}@${AUTH_EMAIL_DOMAIN}`;
};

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
  username: string,
  password: string,
  name: string,
  role: string = "Cajera",
) => {
  try {
    // Set session persistence
    await setPersistence(auth, browserSessionPersistence);

    // Create user
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      toAuthEmail(username),
      password,
    );

    // Create user profile in Firestore
    await createUserProfile(userCredential.user.uid, {
      name,
      email: toAuthEmail(username),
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
  } catch (error: any) {
    throw new AuthError(
      error.code,
      getAuthErrorMessage(error.code),
    );
  }
};

export const loginUser = async (username: string, password: string) => {
  try {
    // Set session persistence
    await setPersistence(auth, browserSessionPersistence);

    const userCredential = await signInWithEmailAndPassword(
      auth,
      toAuthEmail(username),
      password,
    );

    // Get user profile from Firestore
    const profile = await getUserProfile(userCredential.user.uid);

    return {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      name: profile?.name || "Usuario",
      role: profile?.role || "Cajera",
      hourlyRate: profile?.hourlyRate || 5000,
      theme: profile?.theme || "blanco",
    };
  } catch (error: any) {
    throw new AuthError(
      error.code,
      getAuthErrorMessage(error.code),
    );
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error: any) {
    throw new AuthError(
      error.code,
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
