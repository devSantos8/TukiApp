import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  Timestamp,
  onSnapshot,
  Unsubscribe,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db } from "./firebase";
import { ShiftData, BudgetData } from "@/app/contexts/SettingsContext";

// Types
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: string;
  hourlyRate: number;
  theme: "blanco" | "negro";
  isSuspended?: boolean;
  mustChangePassword?: boolean;
  photoURL?: string;
  notificationTokens?: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Collections
const USERS_COLLECTION = "users";
const SHIFTS_COLLECTION = "shifts";
const BUDGETS_COLLECTION = "budgets";

// ===== USER OPERATIONS =====
export const createUserProfile = async (
  uid: string,
  data: Omit<UserProfile, "uid" | "createdAt" | "updatedAt">,
) => {
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    const userProfile: UserProfile = {
      mustChangePassword: true,
      ...data,
      uid,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    await setDoc(userRef, userProfile);
    return userProfile;
  } catch (error) {
    console.error("Error creating user profile:", error);
    throw error;
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? ({ ...(userSnap.data() as UserProfile), uid: userSnap.id }) : null;
  } catch (error) {
    console.error("Error getting user profile:", error);
    throw error;
  }
};

export const getAllUserProfiles = async (): Promise<UserProfile[]> => {
  try {
    const usersRef = collection(db, USERS_COLLECTION);
    const querySnap = await getDocs(usersRef);
    return querySnap.docs.map((userDoc) => ({ ...(userDoc.data() as UserProfile), uid: userDoc.id }));
  } catch (error) {
    console.error("Error getting all user profiles:", error);
    throw error;
  }
};

export const updateUserProfile = async (
  uid: string,
  updates: Partial<Omit<UserProfile, "uid" | "createdAt">>,
) => {
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw error;
  }
};

export const saveNotificationToken = async (uid: string, token: string) => {
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    await setDoc(userRef, {
      notificationTokens: arrayUnion(token),
      updatedAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error("Error saving notification token:", error);
    throw error;
  }
};

export const removeNotificationToken = async (uid: string, token: string) => {
  try {
    const userRef = doc(db, USERS_COLLECTION, uid);
    await setDoc(userRef, {
      notificationTokens: arrayRemove(token),
      updatedAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error("Error removing notification token:", error);
    throw error;
  }
};

// ===== SHIFTS OPERATIONS =====
export const createShift = async (
  uid: string,
  dateStr: string,
  shiftData: ShiftData,
) => {
  try {
    const shiftRef = doc(
      db,
      USERS_COLLECTION,
      uid,
      SHIFTS_COLLECTION,
      dateStr,
    );
    await setDoc(shiftRef, {
      ...shiftData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error creating shift:", error);
    throw error;
  }
};

export const getShift = async (
  uid: string,
  dateStr: string,
): Promise<ShiftData | null> => {
  try {
    const shiftRef = doc(
      db,
      USERS_COLLECTION,
      uid,
      SHIFTS_COLLECTION,
      dateStr,
    );
    const shiftSnap = await getDoc(shiftRef);
    return shiftSnap.exists() ? (shiftSnap.data() as ShiftData) : null;
  } catch (error) {
    console.error("Error getting shift:", error);
    throw error;
  }
};

export const getAllShifts = async (uid: string): Promise<Record<string, ShiftData>> => {
  try {
    const shiftsRef = collection(db, USERS_COLLECTION, uid, SHIFTS_COLLECTION);
    const querySnap = await getDocs(shiftsRef);
    const shifts: Record<string, ShiftData> = {};
    querySnap.forEach((doc) => {
      shifts[doc.id] = doc.data() as ShiftData;
    });
    return shifts;
  } catch (error) {
    console.error("Error getting all shifts:", error);
    throw error;
  }
};

export type AdminShiftRecord = ShiftData & {
  uid: string;
  userName?: string;
  userEmail?: string;
};

export const getAllShiftsAcrossUsers = async (): Promise<AdminShiftRecord[]> => {
  try {
    const shiftsRef = collectionGroup(db, SHIFTS_COLLECTION);
    const querySnap = await getDocs(shiftsRef);
    return querySnap.docs.map((shiftDoc) => {
      const uid = shiftDoc.ref.parent.parent?.id ?? "unknown";
      return {
        ...(shiftDoc.data() as ShiftData),
        uid,
      };
    });
  } catch (error) {
    console.error("Error getting all shifts across users:", error);
    throw error;
  }
};

export const updateShift = async (
  uid: string,
  dateStr: string,
  updates: Partial<ShiftData>,
) => {
  try {
    const shiftRef = doc(
      db,
      USERS_COLLECTION,
      uid,
      SHIFTS_COLLECTION,
      dateStr,
    );
    await updateDoc(shiftRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating shift:", error);
    throw error;
  }
};

export const deleteShift = async (uid: string, dateStr: string) => {
  try {
    const shiftRef = doc(
      db,
      USERS_COLLECTION,
      uid,
      SHIFTS_COLLECTION,
      dateStr,
    );
    await deleteDoc(shiftRef);
  } catch (error) {
    console.error("Error deleting shift:", error);
    throw error;
  }
};

// ===== BUDGETS OPERATIONS =====
export const updateBudget = async (
  uid: string,
  monthStr: string,
  budgetData: BudgetData,
) => {
  try {
    const budgetRef = doc(
      db,
      USERS_COLLECTION,
      uid,
      BUDGETS_COLLECTION,
      monthStr,
    );
    await setDoc(budgetRef, {
      ...budgetData,
      updatedAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error("Error updating budget:", error);
    throw error;
  }
};

// ===== REAL-TIME LISTENERS =====
export const subscribeToUserProfile = (
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const userRef = doc(db, USERS_COLLECTION, uid);
  return onSnapshot(
    userRef,
    (snap) => {
      onData(snap.exists() ? ({ ...(snap.data() as UserProfile), uid: snap.id }) : null);
    },
    onError,
  );
};

export const subscribeToAllUserProfiles = (
  onData: (profiles: UserProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const usersRef = collection(db, USERS_COLLECTION);
  return onSnapshot(
    usersRef,
    (querySnap) => {
      onData(querySnap.docs.map((userDoc) => ({ ...(userDoc.data() as UserProfile), uid: userDoc.id })));
    },
    onError,
  );
};

export const subscribeToAllShifts = (
  uid: string,
  onData: (shifts: Record<string, ShiftData>) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const shiftsRef = collection(db, USERS_COLLECTION, uid, SHIFTS_COLLECTION);
  return onSnapshot(
    shiftsRef,
    (querySnap) => {
      const shifts: Record<string, ShiftData> = {};
      querySnap.forEach((doc) => {
        shifts[doc.id] = doc.data() as ShiftData;
      });
      onData(shifts);
    },
    onError,
  );
};

export const subscribeToAllShiftsAcrossUsers = (
  onData: (shifts: AdminShiftRecord[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const shiftsRef = collectionGroup(db, SHIFTS_COLLECTION);
  return onSnapshot(
    shiftsRef,
    (querySnap) => {
      onData(
        querySnap.docs.map((shiftDoc) => ({
          ...(shiftDoc.data() as ShiftData),
          uid: shiftDoc.ref.parent.parent?.id ?? "unknown",
        })),
      );
    },
    onError,
  );
};

// ===== MODULES CONFIGURATION =====
const CONFIG_COLLECTION = "config";
const MODULES_DOC = "modules";

export const getModulesConfig = async (uid: string): Promise<Record<string, unknown> | null> => {
  try {
    const modulesRef = doc(db, USERS_COLLECTION, uid, CONFIG_COLLECTION, MODULES_DOC);
    const modulesSnap = await getDoc(modulesRef);
    return modulesSnap.exists() ? modulesSnap.data() as Record<string, unknown> : null;
  } catch (error) {
    console.error("Error getting modules config:", error);
    throw error;
  }
};

export const setModulesConfig = async (uid: string, config: Record<string, unknown>): Promise<void> => {
  try {
    const modulesRef = doc(db, USERS_COLLECTION, uid, CONFIG_COLLECTION, MODULES_DOC);
    await setDoc(modulesRef, config, { merge: true });
  } catch (error) {
    console.error("Error setting modules config:", error);
    throw error;
  }
};

export const subscribeToModulesConfig = (
  uid: string,
  onData: (config: Record<string, unknown> | null) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const modulesRef = doc(db, USERS_COLLECTION, uid, CONFIG_COLLECTION, MODULES_DOC);
  return onSnapshot(
    modulesRef,
    (snap) => {
      onData(snap.exists() ? snap.data() as Record<string, unknown> : null);
    },
    onError,
  );
};

export const subscribeToAllBudgets = (
  uid: string,
  onData: (budgets: Record<string, BudgetData>) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const budgetsRef = collection(db, USERS_COLLECTION, uid, BUDGETS_COLLECTION);
  return onSnapshot(
    budgetsRef,
    (querySnap) => {
      const budgets: Record<string, BudgetData> = {};
      querySnap.forEach((doc) => {
        budgets[doc.id] = doc.data() as BudgetData;
      });
      onData(budgets);
    },
    onError,
  );
};
