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
      className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[1200px] mx-auto space-y-6 sm:space-y-8">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-6 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Administración</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                Módulos del Sistema
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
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
          <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-12 flex flex-col items-center justify-center min-h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3" />
            <span className="text-sm text-muted-foreground animate-pulse">Cargando usuarios...</span>
          </div>
        ) : (
          <AdminModulesView users={users} />
        )}
      </div>
    </motion.div>
  );
}
