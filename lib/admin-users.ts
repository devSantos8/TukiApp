import { collection, getDocs } from "firebase/firestore";
import { getCurrentUser, getUserIdToken } from "@/lib/auth";
import { db } from "@/lib/firebase";
import type { UserProfile } from "@/lib/firestore";

type AdminCreateResponse = {
  user: UserProfile;
  tempPassword: string;
};

async function adminRequest<T>(method: string, body?: unknown): Promise<T> {
  const token = await getUserIdToken();
  if (!token) {
    throw new Error("No authenticated user");
  }

  const response = await fetch("/api/admin/users", {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || "Admin request failed");
  }

  return payload as T;
}

export const fetchAdminUsers = async (): Promise<UserProfile[]> => {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error("No authenticated user");
  }

  const snapshot = await getDocs(collection(db, "users"));
  return snapshot.docs
    .map((doc) => ({ uid: doc.id, ...(doc.data() as UserProfile) }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const createAdminUser = async (data: {
  name: string;
  email: string;
  password?: string;
  role?: string;
  hourlyRate?: number;
  theme?: "blanco" | "negro";
}) => {
  return adminRequest<AdminCreateResponse>("POST", data);
};

export const updateAdminUser = async (data: {
  uid: string;
  name?: string;
  email?: string;
  role?: string;
  hourlyRate?: number;
  password?: string;
  theme?: "blanco" | "negro";
  isSuspended?: boolean;
}) => {
  return adminRequest<{ user: UserProfile }>("PATCH", data);
};
