import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";

export interface Expense {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  isRecurring: boolean;
  recurringDay?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Comida",
  "Transporte",
  "Servicios",
  "Salud",
  "Entretenimiento",
  "Educación",
  "Otros",
];

const EXPENSES_COLLECTION = "expenses";
const USERS_COLLECTION = "users";
const CATEGORIES_DOC = "expense_categories";

/**
 * Escucha los gastos de un usuario en tiempo real, ordenados por fecha descendente.
 */
export const subscribeToExpenses = (
  uid: string,
  onData: (expenses: Expense[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const expensesRef = collection(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION);
  const q = query(expensesRef, orderBy("date", "desc"), orderBy("createdAt", "desc"));
  
  return onSnapshot(
    q,
    (snap) => {
      const expenses: Expense[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        expenses.push({
          ...(data as Omit<Expense, "id">),
          id: doc.id,
        });
      });
      onData(expenses);
    },
    onError,
  );
};

/**
 * Crea un nuevo gasto para el usuario.
 */
export const createExpense = async (
  uid: string,
  expenseData: Omit<Expense, "id" | "createdAt" | "updatedAt">,
): Promise<string> => {
  try {
    const expensesRef = collection(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION);
    const docRef = await addDoc(expensesRef, {
      ...expenseData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error creating expense:", error);
    throw error;
  }
};

/**
 * Actualiza un gasto existente.
 */
export const updateExpense = async (
  uid: string,
  expenseId: string,
  updates: Partial<Omit<Expense, "id" | "createdAt">>,
): Promise<void> => {
  try {
    const expenseRef = doc(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION, expenseId);
    await updateDoc(expenseRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating expense:", error);
    throw error;
  }
};

/**
 * Elimina un gasto.
 */
export const deleteExpense = async (uid: string, expenseId: string): Promise<void> => {
  try {
    const expenseRef = doc(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION, expenseId);
    await deleteDoc(expenseRef);
  } catch (error) {
    console.error("Error deleting expense:", error);
    throw error;
  }
};

/**
 * Escucha las categorías personalizadas de gastos del usuario en tiempo real.
 * Si no existen categorías personalizadas, crea el documento con las categorías por defecto.
 */
export const subscribeToExpenseCategories = (
  uid: string,
  onData: (categories: string[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const categoriesRef = doc(db, USERS_COLLECTION, uid, "config", CATEGORIES_DOC);
  
  return onSnapshot(
    categoriesRef,
    async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        onData(data.items || DEFAULT_EXPENSE_CATEGORIES);
      } else {
        // Inicializar categorías por defecto
        try {
          await setDoc(categoriesRef, { items: DEFAULT_EXPENSE_CATEGORIES });
          onData(DEFAULT_EXPENSE_CATEGORIES);
        } catch (err) {
          console.error("Error initializing default expense categories:", err);
          onError(err as Error);
        }
      }
    },
    onError,
  );
};

/**
 * Actualiza la lista de categorías personalizadas del usuario.
 */
export const updateExpenseCategories = async (
  uid: string,
  categories: string[],
): Promise<void> => {
  try {
    const categoriesRef = doc(db, USERS_COLLECTION, uid, "config", CATEGORIES_DOC);
    await setDoc(categoriesRef, { items: categories });
  } catch (error) {
    console.error("Error updating expense categories:", error);
    throw error;
  }
};
