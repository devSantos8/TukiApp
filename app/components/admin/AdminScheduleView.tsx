"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import {
  subscribeToAllShiftsAcrossUsers,
  subscribeToAllUserProfiles,
  type AdminShiftRecord,
  type UserProfile,
} from "@/lib/firestore";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminScheduleView({ userName }: { userName: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [shifts, setShifts] = useState<AdminShiftRecord[]>([]);
  const [query, setQuery] = useState("");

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

  const userMap = useMemo(
    () => new Map(users.map((user) => [user.uid, user] as const)),
    [users],
  );

  const filteredShifts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const sorted = [...shifts].sort((a, b) => b.dateStr.localeCompare(a.dateStr));
    if (!normalized) return sorted;
    return sorted.filter((shift) => {
      const user = userMap.get(shift.uid);
      const haystack = [shift.role, shift.location, shift.dateStr, user?.name, user?.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [query, shifts, userMap]);

  const totalHours = useMemo(
    () =>
      filteredShifts.reduce((acc, shift) => {
        const [sh, sm] = shift.startTime.split(":").map(Number);
        const [eh, em] = shift.endTime.split(":").map(Number);
        let diff = eh + em / 60 - (sh + sm / 60);
        if (diff < 0) diff += 24;
        return acc + diff;
      }, 0),
    [filteredShifts],
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[1200px] mx-auto space-y-6">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-6 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Gestión de horarios</p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                Turnos globales
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                Vista administrativa de los registros del equipo. Hola, {userName}.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <div className="rounded-2xl bg-background/60 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Turnos</p>
                <p className="text-xl font-black" style={premiumFontStyle}>{filteredShifts.length}</p>
              </div>
              <div className="rounded-2xl bg-background/60 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Horas</p>
                <p className="text-xl font-black" style={premiumFontStyle}>{Math.round(totalHours)}h</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-5">
          <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-background/60 px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, cargo, fecha o correo"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
            />
          </div>
        </section>

        <section className="grid gap-4">
          {filteredShifts.map((shift) => {
            const user = userMap.get(shift.uid);
            return (
              <div key={`${shift.uid}-${shift.dateStr}`} className="rounded-[1.75rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/50 mb-1">Usuario</p>
                    <h3 className="text-lg font-black truncate" style={premiumFontStyle}>{user?.name ?? "Usuario desconocido"}</h3>
                    <p className="text-sm text-muted-foreground truncate">{user?.email ?? shift.uid}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-background/60 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Fecha</p>
                      <p className="text-sm font-bold">{shift.dateStr}</p>
                    </div>
                    <div className="rounded-2xl bg-background/60 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Cargo</p>
                      <p className="text-sm font-bold truncate">{shift.role}</p>
                    </div>
                    <div className="rounded-2xl bg-background/60 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Horario</p>
                      <p className="text-sm font-bold">{shift.startTime} - {shift.endTime}</p>
                    </div>
                    <div className="rounded-2xl bg-background/60 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Pago</p>
                      <p className="text-sm font-bold text-primary">${shift.earnings.toLocaleString("es-CL")}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredShifts.length === 0 && (
            <div className="rounded-[1.75rem] border border-dashed border-border/60 bg-card/20 p-10 text-center text-sm text-muted-foreground">
              No hay turnos globales que coincidan con la búsqueda.
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
