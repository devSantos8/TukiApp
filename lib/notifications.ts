import { getToken, onMessage, isSupported, getMessaging } from "firebase/messaging";
import app from "@/lib/firebase";
import { saveNotificationToken } from "@/lib/firestore";
import { getCurrentUser } from "@/lib/auth";

const FIREBASE_VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export const notificationsSupported = async () => {
  if (typeof window === "undefined") return false;
  return await isSupported();
};

export const requestBrowserNotificationPermission = async () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { granted: false, reason: "Notificaciones no soportadas" };
  }

  const permission = await Notification.requestPermission();
  return {
    granted: permission === "granted",
    reason:
      permission === "denied"
        ? "Permiso denegado"
        : permission === "default"
          ? "Permiso pendiente"
          : "Permiso concedido",
  };
};

export const registerNotificationToken = async () => {
  const user = getCurrentUser();
  if (!user) {
    throw new Error("Debes iniciar sesión para activar notificaciones");
  }

  if (!FIREBASE_VAPID_KEY) {
    throw new Error("Falta NEXT_PUBLIC_FIREBASE_VAPID_KEY en el entorno");
  }

  if (!(await notificationsSupported())) {
    throw new Error("Este navegador no soporta notificaciones push");
  }

  const permissionResult = await requestBrowserNotificationPermission();
  if (!permissionResult.granted) {
    throw new Error(permissionResult.reason);
  }

  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error("No se pudo generar el token de notificación");
  }

  await saveNotificationToken(user.uid, token);
  return token;
};

export const listenForForegroundMessages = (callback: (title: string, body: string) => void) => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return () => {};
  }

  const messaging = getMessaging(app);
  return onMessage(messaging, (payload) => {
    callback(
      payload.notification?.title || "Tuki",
      payload.notification?.body || "Tienes una nueva alerta",
    );
  });
};

export const showLocalNotification = async (title: string, body: string) => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    throw new Error("Notificaciones no soportadas");
  }

  if (Notification.permission !== "granted") {
    throw new Error("Debes conceder permiso para mostrar notificaciones");
  }

  new Notification(title, { body, icon: "/tuki.png" });
};
