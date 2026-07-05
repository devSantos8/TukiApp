import { NextResponse } from "next/server";
import { adminAuth, adminDb, adminMessaging } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const auth = adminAuth();
    let decodedToken;
    try {
      decodedToken = await auth.verifyIdToken(token);
    } catch (e: unknown) {
      const err = e as { message?: string };
      console.error("Token Verification Error:", err.message || e);
      return NextResponse.json({ error: "Token inválido", details: err.message }, { status: 401 });
    }

    // Check if the user is an admin by querying Firestore
    const userDoc = await adminDb().collection("users").doc(decodedToken.uid).get();
    if (!userDoc.exists || userDoc.data()?.role !== "Admin") {
      return NextResponse.json({ error: "Permisos insuficientes" }, { status: 403 });
    }

    const { title, body } = await request.json();

    if (!title || !body) {
      return NextResponse.json({ error: "Faltan datos de la notificación" }, { status: 400 });
    }

    // Fetch all user tokens
    const usersSnapshot = await adminDb().collection("users").get();
    const tokens: string[] = [];
    
    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.notificationTokens && Array.isArray(data.notificationTokens)) {
        tokens.push(...data.notificationTokens);
      }
    });

    if (tokens.length === 0) {
      return NextResponse.json({ message: "No hay usuarios con tokens registrados" });
    }

    // Send multicast message
    const message = {
      notification: {
        title,
        body,
      },
      tokens: Array.from(new Set(tokens)), // unique tokens
    };

    const response = await adminMessaging().sendEachForMulticast(message);

    return NextResponse.json({ 
      success: true, 
      successCount: response.successCount, 
      failureCount: response.failureCount 
    });

  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("Error enviando push:", error);
    return NextResponse.json({ error: err.message || "Error interno" }, { status: 500 });
  }
}
