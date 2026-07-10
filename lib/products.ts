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

export interface PackagingConfig {
  unitsPerBox: number;
  boxesPerPallet: number;
  palletsPerTruck: number;
  unitsPerPallet: number;
  unitsPerTruck: number;
  boxesPerTruck: number;
}

export interface PricingConfig {
  unitPrice: number;
  boxPrice: number;
  palletPrice: number;
  truckPrice: number;
}

export interface ProductDefinition {
  id: string;
  name: string;
  sku?: string;
  category: string;
  packaging: PackagingConfig;
  pricing: PricingConfig;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export const DEFAULT_PRODUCT_CATEGORIES = [
  "Lácteos",
  "Bebidas",
  "Limpieza",
  "Abarrotes",
  "Otros",
];

const PRODUCTS_COLLECTION = "products";
const USERS_COLLECTION = "users";
const CATEGORIES_DOC = "product_categories";

/**
 * Escucha los productos de un usuario en tiempo real.
 */
export const subscribeToProducts = (
  uid: string,
  onData: (products: ProductDefinition[]) => void,
  onError: (error: Error) => void,
): Unsubscribe => {
  const productsRef = collection(db, USERS_COLLECTION, uid, PRODUCTS_COLLECTION);
  const q = query(productsRef, orderBy("createdAt", "desc"));
  
  return onSnapshot(
    q,
    (snap) => {
      const products: ProductDefinition[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        products.push({
          ...(data as Omit<ProductDefinition, "id">),
          id: doc.id,
        });
      });
      onData(products);
    },
    onError,
  );
};

/**
 * Crea un nuevo producto.
 */
export const createProduct = async (
  uid: string,
  productData: Omit<ProductDefinition, "id" | "createdAt" | "updatedAt">,
): Promise<string> => {
  try {
    const productsRef = collection(db, USERS_COLLECTION, uid, PRODUCTS_COLLECTION);
    const cleanData = { ...productData };
    if (cleanData.sku === undefined) {
      delete cleanData.sku;
    }
    const docRef = await addDoc(productsRef, {
      ...cleanData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error creating product:", error);
    throw error;
  }
};

/**
 * Actualiza un producto existente.
 */
export const updateProduct = async (
  uid: string,
  productId: string,
  updates: Partial<Omit<ProductDefinition, "id" | "createdAt" | "updatedAt">>,
): Promise<void> => {
  try {
    const productRef = doc(db, USERS_COLLECTION, uid, PRODUCTS_COLLECTION, productId);
    const cleanUpdates = { ...updates };
    if (cleanUpdates.sku === undefined) {
      delete cleanUpdates.sku;
    }
    await updateDoc(productRef, {
      ...cleanUpdates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error updating product:", error);
    throw error;
  }
};

/**
 * Elimina un producto.
 */
export const deleteProduct = async (uid: string, productId: string): Promise<void> => {
  try {
    const productRef = doc(db, USERS_COLLECTION, uid, PRODUCTS_COLLECTION, productId);
    await deleteDoc(productRef);
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

/**
 * Escucha las categorías de productos de un usuario en tiempo real.
 * Si no existen, crea el documento con las categorías por defecto.
 */
export const subscribeToProductCategories = (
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
        onData(data.items || DEFAULT_PRODUCT_CATEGORIES);
      } else {
        try {
          await setDoc(categoriesRef, { items: DEFAULT_PRODUCT_CATEGORIES });
          onData(DEFAULT_PRODUCT_CATEGORIES);
        } catch (err) {
          console.error("Error initializing default product categories:", err);
          onError(err as Error);
        }
      }
    },
    onError,
  );
};

/**
 * Actualiza la lista de categorías de productos del usuario.
 */
export const updateProductCategories = async (
  uid: string,
  categories: string[],
): Promise<void> => {
  try {
    const categoriesRef = doc(db, USERS_COLLECTION, uid, "config", CATEGORIES_DOC);
    await setDoc(categoriesRef, { items: categories });
  } catch (error) {
    console.error("Error updating product categories:", error);
    throw error;
  }
};
