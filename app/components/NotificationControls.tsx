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

  const handleTest = async () => {
    try {
      await showLocalNotification("Tuki", "Esta es una alerta de prueba.");
    } catch (error) {
      const err = error as { message?: string };
      setStatus("error");
      setMessage(err.message || "No se pudo mostrar la alerta.");
    }
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="lg:col-span-12 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-6"
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
          <Bell className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-black tracking-tight">Notificaciones</h2>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={handleEnable}
          disabled={status === "loading"}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-3xl px-5 py-4 font-black transition-all",
            status === "enabled"
              ? "bg-green-500 text-white"
              : "bg-foreground text-background",
          )}
        >
          {status === "loading" ? <Smartphone className="w-5 h-5 animate-pulse" /> : <BellRing className="w-5 h-5" />}
          {status === "enabled" ? "Activadas" : "Activar alertas"}
        </button>

        <button
          type="button"
          onClick={handleTest}
          className="inline-flex items-center justify-center gap-2 rounded-3xl px-5 py-4 font-black bg-card border border-border/60 text-foreground transition-all"
        >
          <Send className="w-5 h-5" />
          Probar alerta
        </button>
      </div>

      {status === "error" && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="w-4 h-4" />
          Revisa que estés usando HTTPS o localhost y que exista la clave VAPID.
        </div>
      )}

      {status === "enabled" && (
        <div className="flex items-center gap-2 text-sm text-green-500">
          <CheckCircle2 className="w-4 h-4" />
          Este dispositivo quedó registrado para recibir alertas.
        </div>
      )}
    </motion.div>
  );
}
