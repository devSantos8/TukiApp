"use client";

import React, { useEffect, useState } from "react";
import { AdminModulesView } from "@/app/components/admin/AdminModulesView";
import { fetchAdminUsers } from "@/lib/admin-users";
import type { UserProfile } from "@/lib/firestore";
import { auth } from "@/lib/firebase";
import { motion } from "framer-motion";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export default function ModulosPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminUsers();
      const currentUserUid = auth.currentUser?.uid;
      const filteredData = currentUserUid ? data.filter((u) => u.uid !== currentUserUid) : data;
      setUsers(filteredData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los usuarios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTimeout(() => {
      void loadUsers();
    }, 0);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 px-3 sm:px-6 lg:px-10 pt-[max(1.25rem,env(safe-area-inset-top))] pb-32 lg:pb-12"
    >
      <div className="max-w-[1200px] mx-auto space-y-5 sm:space-y-8">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-5 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-1.5">Administración</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                Módulos del Sistema
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                Habilita o deshabilita accesos a herramientas de manera individual para cada usuario.
              </p>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="rounded-[2.25rem] border border-border/30 bg-card/15 p-7 space-y-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-muted/25 animate-pulse" />
                  <div className="h-6 w-24 rounded-full bg-muted/20 animate-pulse" />
                </div>
                <div className="space-y-2.5 mt-2">
                  <div className="h-5 w-32 rounded-xl bg-muted/25 animate-pulse" />
                  <div className="h-3 w-full rounded-full bg-muted/15 animate-pulse" />
                </div>
                <div className="border-t border-border/15 pt-5 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {[0, 1, 2].map((j) => (
                      <div key={j} className="h-7 w-7 rounded-full bg-muted/20 animate-pulse ring-2 ring-background" />
                    ))}
                  </div>
                  <div className="h-9 w-36 rounded-2xl bg-muted/20 animate-pulse" />
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <AdminModulesView users={users} />
        )}
      </div>
    </motion.div>
  );
}
