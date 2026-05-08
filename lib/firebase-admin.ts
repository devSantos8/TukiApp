import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import type { App } from "firebase-admin/app";

type ServiceAccount = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

const loadServiceAccount = (): ServiceAccount => {
  const jsonValue = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (jsonValue) {
    const parsed = JSON.parse(jsonValue) as ServiceAccount;
    return {
      projectId: parsed.projectId,
      clientEmail: parsed.clientEmail,
      privateKey: parsed.privateKey.replace(/\\n/g, "\n"),
    };
  }

  const filePath = path.join(process.cwd(), "serviceAccountKey.json");
  if (fs.existsSync(filePath)) {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key,
    };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing Firebase Admin credentials");
  }

  return { projectId, clientEmail, privateKey };
};

let adminApp: App | null = null;

export const getAdminApp = () => {
  if (adminApp) return adminApp;
  adminApp = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: cert(loadServiceAccount()),
      });
  return adminApp;
};

export const adminAuth = () => getAuth(getAdminApp());
export const adminDb = () => getFirestore(getAdminApp());
export const adminMessaging = () => getMessaging(getAdminApp());
