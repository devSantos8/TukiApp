"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  CheckCircle2,
  CircleOff,
  ShieldCheck,
  Users,
  ArrowRight,
} from "lucide-react";
import {
  subscribeToAllUserProfiles,
  type UserProfile,
} from "@/lib/firestore";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminDashboardView({ userName, userRole }: { userName: string; userRole: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    const unsubUsers = subscribeToAllUserProfiles(setUsers, (error) => {
      console.error("Failed to load admin users:", error);
    });

    return () => {
      unsubUsers();
    };
  }, []);

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const adminUsers = users.filter((user) => user.role.toLowerCase().includes("admin")).length;
    const suspendedUsers = users.filter((user) => user.isSuspended).length;
    const activeRoles = new Set(users.map((user) => user.role).filter(Boolean)).size;

    return { totalUsers, adminUsers, suspendedUsers, activeRoles };
  }, [users]);

  const roleGroups = useMemo(() => {
    const groups = new Map<string, number>();
    users.forEach((user) => {
      const role = user.role || "Sin rol";
      groups.set(role, (groups.get(role) || 0) + 1);
    });
    return Array.from(groups.entries()).sort((a, b) => b[1] - a[1]);
  }, [users]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[1200px] mx-auto space-y-6 sm:space-y-8">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-6 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Panel Admin</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                Hola, {userName}
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                {userRole} • control de usuarios, suspensiones y roles.
              </p>
            </div>
            <Link
              href="/horario"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-sm font-black text-background"
            >
              Gestionar usuarios <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: "Usuarios", value: metrics.totalUsers, icon: <Users className="h-4 w-4" />, tone: "bg-blue-500/10 text-blue-500" },
            { label: "Admins", value: metrics.adminUsers, icon: <ShieldCheck className="h-4 w-4" />, tone: "bg-emerald-500/10 text-emerald-500" },
            { label: "Suspendidos", value: metrics.suspendedUsers, icon: <CircleOff className="h-4 w-4" />, tone: "bg-violet-500/10 text-violet-500" },
            { label: "Roles", value: metrics.activeRoles, icon: <Activity className="h-4 w-4" />, tone: "bg-amber-500/10 text-amber-500" },
            { label: "Activos", value: metrics.totalUsers - metrics.suspendedUsers, icon: <CheckCircle2 className="h-4 w-4" />, tone: "bg-green-500/10 text-green-500" },
          ].map((metric) => (
            <div key={metric.label} className="rounded-[1.75rem] border border-border/50 bg-card/30 p-4 sm:p-5">
              <div className={cn("mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl", metric.tone)}>
                {metric.icon}
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">{metric.label}</p>
              <p className="mt-2 text-xl sm:text-2xl font-black tracking-tight" style={premiumFontStyle}>
                {metric.value}
              </p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
          <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Usuarios</p>
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Tabla de acceso</h2>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                {users.length} usuarios
              </span>
            </div>

            <div className="overflow-x-auto overflow-hidden rounded-[1.5rem] border border-border/40 bg-background/50">
              <table className="w-full border-collapse">
                <thead className="bg-background/70">
                  <tr className="text-left text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">
                    <th className="px-4 py-3 w-14">#</th>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {users
                    .slice()
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((user, index) => (
                      <tr key={user.uid} className="border-t border-border/30 hover:bg-background/70 transition-colors">
                        <td className="px-4 py-4 text-sm font-black text-muted-foreground">{String(index + 1).padStart(2, "0")}</td>
                        <td className="px-4 py-4">
                          <div>
                            <p className="font-black leading-tight" style={premiumFontStyle}>{user.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center rounded-full border border-border/40 bg-card px-3 py-1 text-[10px] font-black uppercase tracking-widest text-primary">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span className={cn(
                            "inline-flex items-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                            user.isSuspended ? "bg-red-500/10 text-red-600" : "bg-emerald-500/10 text-emerald-600",
                          )}>
                            {user.isSuspended ? "Suspendido" : "Activo"}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {users.length === 0 && (
                <div className="border-t border-border/30 p-6 text-center text-sm text-muted-foreground">
                  No hay usuarios cargados aún.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Roles</p>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Distribución</h2>
            </div>
            <div className="space-y-3">
              {roleGroups.map(([role, count]) => (
                <div key={role} className="flex items-center justify-between rounded-2xl bg-background/50 px-4 py-3">
                  <span className="font-bold">{role}</span>
                  <span className="text-sm font-black text-primary">{count}</span>
                </div>
              ))}
              {roleGroups.length === 0 && (
                <p className="text-sm text-muted-foreground">Sin roles registrados.</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
