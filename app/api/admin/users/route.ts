import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import type { UpdateRequest } from "firebase-admin/auth";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

const USERS_COLLECTION = "users";

async function verifyAdmin(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const auth = adminAuth();
  const db = adminDb();
  const decoded = await auth.verifyIdToken(token);
  const profileSnap = await db.collection(USERS_COLLECTION).doc(decoded.uid).get();
  const profile = profileSnap.exists ? profileSnap.data() : null;

  if (!profile || !String(profile.role || "").toLowerCase().includes("admin")) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { uid: decoded.uid, email: decoded.email || null };
}

export async function GET(request: Request) {
  try {
    const admin = await verifyAdmin(request);
    if ("error" in admin) return admin.error;

    const db = adminDb();
    const snapshot = await db.collection(USERS_COLLECTION).orderBy("updatedAt", "desc").get();
    return NextResponse.json({
      users: snapshot.docs.map((doc) => ({
        uid: doc.id,
        ...doc.data(),
      })),
    });
  } catch (error) {
    console.error("Error loading admin users:", error);
    return NextResponse.json({ error: "No se pudieron cargar los usuarios" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await verifyAdmin(request);
    if ("error" in admin) return admin.error;

    const auth = adminAuth();
    const db = adminDb();
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || "Cajera").trim() || "Cajera";
    const password = String(body.password || "").trim() || crypto.randomBytes(6).toString("base64url");
    const hourlyRate = Number(body.hourlyRate || 5000);
    const theme = body.theme === "negro" ? "negro" : "blanco";

    if (!name || !email) {
      return NextResponse.json({ error: "Nombre y email son requeridos" }, { status: 400 });
    }

    const authUser = await auth.createUser({
      email,
      password,
      displayName: name,
      disabled: false,
    });

    await db.collection(USERS_COLLECTION).doc(authUser.uid).set({
      uid: authUser.uid,
      name,
      email,
      role,
      hourlyRate,
      theme,
      isSuspended: false,
      mustChangePassword: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });

    return NextResponse.json({
      user: {
        uid: authUser.uid,
        name,
        email,
        role,
        hourlyRate,
        theme,
        isSuspended: false,
        mustChangePassword: true,
      },
      tempPassword: password,
    });
  } catch (error) {
    console.error("Error creating admin user:", error);
    return NextResponse.json({ error: "No se pudo crear el usuario" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await verifyAdmin(request);
    if ("error" in admin) return admin.error;

    const auth = adminAuth();
    const db = adminDb();
    const body = await request.json();
    const uid = String(body.uid || "").trim();
    if (!uid) {
      return NextResponse.json({ error: "UID requerido" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    const authUpdates: UpdateRequest = {};

    if (typeof body.name === "string") {
      updates.name = body.name.trim();
      authUpdates.displayName = body.name.trim();
    }
    if (typeof body.email === "string") {
      updates.email = body.email.trim().toLowerCase();
      authUpdates.email = body.email.trim().toLowerCase();
    }
    if (typeof body.role === "string") updates.role = body.role.trim();
    if (body.hourlyRate !== undefined) updates.hourlyRate = Number(body.hourlyRate);
    if (body.theme === "blanco" || body.theme === "negro") updates.theme = body.theme;
    if (typeof body.isSuspended === "boolean") {
      updates.isSuspended = body.isSuspended;
      authUpdates.disabled = body.isSuspended;
    }
    if (typeof body.password === "string" && body.password.trim()) {
      authUpdates.password = body.password.trim();
      updates.mustChangePassword = true;
    }

    const authUserUpdates = Object.keys(authUpdates).length > 0 ? authUpdates : null;
    if (authUserUpdates) {
      await auth.updateUser(uid, authUserUpdates);
    }

    await db.collection(USERS_COLLECTION).doc(uid).set(
      {
        ...updates,
        uid,
        updatedAt: Timestamp.now(),
      },
      { merge: true },
    );

    const docSnap = await db.collection(USERS_COLLECTION).doc(uid).get();
    return NextResponse.json({ user: { uid: docSnap.id, ...docSnap.data() } });
  } catch (error) {
    console.error("Error updating admin user:", error);
    return NextResponse.json({ error: "No se pudo actualizar el usuario" }, { status: 500 });
  }
}
