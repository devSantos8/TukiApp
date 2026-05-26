"use client";

import React, { useEffect, useState } from "react";
import { Bell, BellRing, Smartphone, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { listenForForegroundMessages, notificationsSupported, registerNotificationToken, showLocalNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

type Status = "idle" | "loading" | "enabled" | "error";

export function NotificationControls() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("Activa alertas para recibir avisos en navegador y teléfono.");

  useEffect(() => {
    let unsubscribe = () => {};

    notificationsSupported().then((supported) => {
      if (!supported) return;
      unsubscribe = listenForForegroundMessages((title, body) => {
        showLocalNotification(title, body).catch(() => undefined);
      });
    });

    return () => unsubscribe();
  }, []);

  const handleEnable = async () => {
    setStatus("loading");
    setMessage("Solicitando permiso...");

    try {
      await registerNotificationToken();
      setStatus("enabled");
      setMessage("Alertas activadas.");
    } catch (error) {
      const err = error as { message?: string };
      setStatus("error");
      setMessage(err.message || "No se pudieron activar las alertas.");
    }
  };

  return (
    <div className="flex items-center justify-between p-5 min-h-[4.5rem]">
      <div className="flex items-center gap-4 mr-2">
        <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-sm shrink-0">
          <Bell className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold tracking-tight text-foreground">Notificaciones</span>
          <span className="text-[10px] sm:text-xs text-muted-foreground font-medium mt-0.5 line-clamp-2">
            {message}
          </span>
        </div>
      </div>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={handleEnable}
          disabled={status === "loading" || status === "enabled"}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all",
            status === "enabled"
              ? "bg-green-500/10 text-green-600 dark:text-green-400"
              : status === "loading"
              ? "bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground active:scale-95 shadow-sm",
          )}
        >
          {status === "loading" ? <Smartphone className="w-3.5 h-3.5 animate-pulse" /> : status === "enabled" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{status === "enabled" ? "Activadas" : "Activar"}</span>
        </button>
      </div>
    </div>
  );
}
