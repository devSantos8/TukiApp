"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronLeft, DollarSign, LogOut, ShieldCheck, User, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSettings } from "@/app/contexts/SettingsContext";
import { subscribeToAllUserProfiles, type UserProfile } from "@/lib/firestore";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminProfileView() {
  const { hourlyRate, setHourlyRate, userName, setUserName, userRole, setUserRole } = useSettings();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [localRate, setLocalRate] = useState(() => hourlyRate.toString());
  const [localName, setLocalName] = useState(() => userName);
  const [localRole, setLocalRole] = useState(() => userRole);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = subscribeToAllUserProfiles(setUsers, (error) => {
      console.error("Failed to load admin users:", error);
    });
    return () => unsubscribe();
  }, []);

  const roleSummary = useMemo(() => {
    const groups = new Map<string, number>();
    users.forEach((user) => {
      const role = user.role || "Sin rol";
      groups.set(role, (groups.get(role) || 0) + 1);
    });
    return Array.from(groups.entries()).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const handleSave = () => {
    const parsed = parseInt(localRate, 10);
    if (!isNaN(parsed) && parsed > 0) setHourlyRate(parsed);
    if (localName.trim()) setUserName(localName.trim());
    if (localRole.trim()) setUserRole(localRole.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 w-full min-h-screen pb-10"
      style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
    >
      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="w-12 h-12 rounded-full bg-card/40 backdrop-blur-xl border border-border/40 flex items-center justify-center shadow-sm active:scale-90 transition-transform"
          >
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <button className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500" onClick={() => router.push("/")}>
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <section className="rounded-[2.5rem] border border-border/40 bg-card/30 backdrop-blur-2xl p-6 lg:p-10">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Modo administrador</p>
          <h1 className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
            Control del sistema
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Aquí puedes ajustar tu perfil y revisar la distribución general de usuarios.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          <motion.div whileHover={{ y: -5 }} className="lg:col-span-7 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><ShieldCheck className="w-6 h-6" /></div>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Perfil de admin</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Nombre</label>
                <div className="relative group">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                  <input
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    className="w-full bg-muted/20 border-none rounded-3xl pl-14 pr-6 py-5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    style={premiumFontStyle}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Rol</label>
                <input
                  type="text"
                  value={localRole}
                  onChange={(e) => setLocalRole(e.target.value)}
                  className="w-full bg-muted/20 border-none rounded-3xl px-6 py-5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  style={premiumFontStyle}
                />
              </div>
            </div>
          </motion.div>

          <motion.div whileHover={{ y: -5 }} className="lg:col-span-5 bg-foreground text-background rounded-[2.5rem] p-6 lg:p-10 flex flex-col justify-between overflow-hidden relative">
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4 text-background/60">
                <div className="w-12 h-12 rounded-2xl bg-background/10 flex items-center justify-center text-background"><DollarSign className="w-6 h-6" /></div>
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Tarifa base</h2>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">CLP</label>
                <div className="flex items-end gap-2">
                  <span className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>$</span>
                  <input
                    type="number"
                    value={localRate}
                    onChange={(e) => setLocalRate(e.target.value)}
                    className="bg-transparent border-none p-0 text-4xl lg:text-6xl font-black outline-none w-full tracking-tighter"
                    style={premiumFontStyle}
                  />
                </div>
              </div>
            </div>

            <motion.button
              onClick={handleSave}
              className={cn(
                "relative z-10 w-full h-16 rounded-3xl font-black text-sm flex items-center justify-center gap-3 mt-12 transition-all active:scale-95",
                saved ? "bg-green-500 text-white shadow-lg shadow-green-500/20" : "bg-background text-foreground shadow-xl",
              )}
            >
              {saved ? <Check className="w-5 h-5" /> : <Check className="w-5 h-5" />}
              {saved ? "Guardado" : "Actualizar"}
            </motion.button>
          </motion.div>

          <div className="lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl mb-3"><Users className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Usuarios</p>
              <p className="text-xl font-black" style={premiumFontStyle}>{users.length}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl mb-3"><ShieldCheck className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Roles</p>
              <p className="text-xl font-black" style={premiumFontStyle}>{roleSummary.length}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-purple-500/10 text-purple-500 rounded-2xl mb-3"><Check className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Nombre</p>
              <p className="text-lg font-black truncate" style={premiumFontStyle}>{userName}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl mb-3"><LogOut className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Sesión</p>
              <p className="text-lg font-black text-green-500" style={premiumFontStyle}>Activa</p>
            </div>
          </div>

          <div className="lg:col-span-12 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><Users className="w-6 h-6" /></div>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Usuarios del sistema</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {users
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((user) => (
                  <div key={user.uid} className="rounded-2xl border border-border/40 bg-background/50 px-4 py-3">
                    <p className="font-black truncate" style={premiumFontStyle}>{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary mt-2">{user.role}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
