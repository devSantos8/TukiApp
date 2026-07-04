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

  const [isStandalone, setIsStandalone] = useState(true);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    let unsubscribe = () => {};

    // Check PWA status in the next tick to avoid cascading render warn
    setTimeout(() => {
      const nav = window.navigator as Navigator & { standalone?: boolean };
      const standalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
      setIsStandalone(standalone);
      setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    }, 0);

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
      </div>

      {isIOS && !isStandalone && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex gap-3 text-amber-600 dark:text-amber-400">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-black uppercase tracking-widest mb-1">Paso Requerido en iOS</p>
            <p className="font-medium opacity-80">Para recibir alertas en iPhone, debes añadir esta app a tu <b>Inicio</b> (botón Compartir → Añadir a pantalla de inicio).</p>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="w-4 flex-shrink-0 h-4" />
          <span>{message}</span>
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
