"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  Calendar,
  Clock3,
  DollarSign,
  ShieldCheck,
  Users,
  ArrowRight,
} from "lucide-react";
import {
  subscribeToAllShiftsAcrossUsers,
  subscribeToAllUserProfiles,
  type AdminShiftRecord,
  type UserProfile,
} from "@/lib/firestore";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

const fmtCLP = (value: number) => value.toLocaleString("es-CL");

export function AdminDashboardView({ userName, userRole }: { userName: string; userRole: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [shifts, setShifts] = useState<AdminShiftRecord[]>([]);

  useEffect(() => {
    const unsubUsers = subscribeToAllUserProfiles(setUsers, (error) => {
      console.error("Failed to load admin users:", error);
    });
    const unsubShifts = subscribeToAllShiftsAcrossUsers(setShifts, (error) => {
      console.error("Failed to load admin shifts:", error);
    });

    return () => {
      unsubUsers();
      unsubShifts();
    };
  }, []);

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const adminUsers = users.filter((user) => user.role.toLowerCase().includes("admin")).length;
    const totalShifts = shifts.length;
    const totalEarnings = shifts.reduce((acc, shift) => acc + (shift.earnings || 0), 0);
    const activeRoles = new Set(users.map((user) => user.role).filter(Boolean)).size;

    return { totalUsers, adminUsers, totalShifts, totalEarnings, activeRoles };
  }, [users, shifts]);

  const recentShifts = useMemo(
    () =>
      [...shifts]
        .sort((a, b) => b.dateStr.localeCompare(a.dateStr))
        .slice(0, 6),
    [shifts],
  );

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
                {userRole} • control de usuarios, turnos y actividad general.
              </p>
            </div>
            <Link
              href="/horario"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground px-5 py-3 text-sm font-black text-background"
            >
              Ver turnos globales <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: "Usuarios", value: metrics.totalUsers, icon: <Users className="h-4 w-4" />, tone: "bg-blue-500/10 text-blue-500" },
            { label: "Admins", value: metrics.adminUsers, icon: <ShieldCheck className="h-4 w-4" />, tone: "bg-emerald-500/10 text-emerald-500" },
            { label: "Turnos", value: metrics.totalShifts, icon: <Calendar className="h-4 w-4" />, tone: "bg-violet-500/10 text-violet-500" },
            { label: "Roles", value: metrics.activeRoles, icon: <Activity className="h-4 w-4" />, tone: "bg-amber-500/10 text-amber-500" },
            { label: "Ventas", value: `$${fmtCLP(metrics.totalEarnings)}`, icon: <DollarSign className="h-4 w-4" />, tone: "bg-green-500/10 text-green-500" },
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
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Acceso y roles</h2>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                {users.length} activos
              </span>
            </div>

            <div className="space-y-3">
              {users
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((user) => (
                  <div key={user.uid} className="flex items-center justify-between gap-4 rounded-2xl border border-border/40 bg-background/50 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-black truncate" style={premiumFontStyle}>{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-black uppercase tracking-widest text-primary">{user.role}</p>
                      <p className="text-[10px] text-muted-foreground">UID: {user.uid.slice(0, 6)}</p>
                    </div>
                  </div>
                ))}
              {users.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
                  No hay usuarios cargados aún.
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Roles</p>
                  <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Distribución</h2>
                </div>
                <Clock3 className="h-5 w-5 text-muted-foreground" />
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

            <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Actividad reciente</p>
                  <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Últimos turnos</h2>
                </div>
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="space-y-3">
                {recentShifts.map((shift) => (
                  <div key={`${shift.uid}-${shift.dateStr}`} className="rounded-2xl bg-background/50 px-4 py-3">
                    <p className="font-bold truncate">{shift.role}</p>
                    <p className="text-xs text-muted-foreground">
                      {shift.dateStr} · {shift.startTime} - {shift.endTime} · {shift.uid}
                    </p>
                  </div>
                ))}
                {recentShifts.length === 0 && (
                  <p className="text-sm text-muted-foreground">No hay turnos globales registrados.</p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
