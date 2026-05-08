import { NextResponse } from "next/server";

export function GET() {
  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const script = `
    importScripts("https://www.gstatic.com/firebasejs/12.12.1/firebase-app-compat.js");
    importScripts("https://www.gstatic.com/firebasejs/12.12.1/firebase-messaging-compat.js");

    firebase.initializeApp(${JSON.stringify(firebaseConfig)});
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      const title = payload.notification?.title || "Tuki";
      const options = {
        body: payload.notification?.body || "Tienes una nueva alerta",
        icon: "/tuki.png",
      };
      self.registration.showNotification(title, options);
    });

    self.addEventListener("notificationclick", (event) => {
      event.notification.close();
      event.waitUntil(clients.openWindow("/dashboard"));
    });
  `;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
