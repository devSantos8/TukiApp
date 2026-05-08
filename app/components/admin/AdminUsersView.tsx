"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Ban,
  Check,
  ChevronRight,
  Clock3,
  Mail,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { fetchAdminUsers, updateAdminUser } from "@/lib/admin-users";
import type { UserProfile } from "@/lib/firestore";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminUsersView({ userName }: { userName: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminUsers();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los usuarios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const selectedUser = useMemo(
    () => users.find((user) => user.uid === selectedUid) || null,
    [selectedUid, users],
  );

  useEffect(() => {
    if (!selectedUser) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedUid(null);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedUser]);

  const filteredUsers = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return users
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((user) => {
        if (!normalized) return true;
        return [user.name, user.email, user.role]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      });
  }, [search, users]);

  const metrics = useMemo(() => {
    const total = users.length;
    const suspended = users.filter((user) => user.isSuspended).length;
    const admins = users.filter((user) => user.role?.toLowerCase().includes("admin")).length;
    return { total, suspended, admins, active: total - suspended };
  }, [users]);

  const handleToggleSuspended = async (user: UserProfile) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await updateAdminUser({
        uid: user.uid,
        isSuspended: !user.isSuspended,
      });
      setSuccess(user.isSuspended ? "Usuario reactivado" : "Usuario suspendido");
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[1200px] mx-auto space-y-6 sm:space-y-8">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-6 sm:p-8">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Gestión de usuarios</p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                Usuarios del sistema
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                Administra altas, cambios de perfil y suspensiones. Hola, {userName}.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl bg-background/60 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Activos</p>
                <p className="text-xl font-black" style={premiumFontStyle}>{metrics.active}</p>
              </div>
              <div className="rounded-2xl bg-background/60 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Admins</p>
                <p className="text-xl font-black" style={premiumFontStyle}>{metrics.admins}</p>
              </div>
              <div className="rounded-2xl bg-background/60 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Suspendidos</p>
                <p className="text-xl font-black" style={premiumFontStyle}>{metrics.suspended}</p>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 flex items-center gap-2">
            <Check className="h-4 w-4" />
            {success}
          </div>
        )}
        <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-background/60 px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar usuarios"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
            />
          </div>

          <div className="overflow-x-auto overflow-hidden rounded-[1.75rem] border border-border/40 bg-background/40">
            {loading && (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Cargando usuarios...
              </div>
            )}
            {!loading && (
              <table className="w-full border-collapse min-w-[780px]">
                <thead className="bg-background/70">
                  <tr className="text-left text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">
                    <th className="px-4 py-3 w-14">#</th>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => {
                    const isSelected = selectedUid === user.uid;
                    const suspended = !!user.isSuspended;
                    return (
                      <tr
                        key={user.uid}
                        className={cn(
                          "border-t border-border/30 transition-colors",
                          isSelected ? "bg-primary/5" : "hover:bg-background/60",
                        )}
                        onClick={() => setSelectedUid(user.uid)}
                      >
                        <td className="px-4 py-4 text-sm font-black text-muted-foreground">{String(index + 1).padStart(2, "0")}</td>
                        <td className="px-4 py-4">
                          <p className="font-black leading-tight" style={premiumFontStyle}>{user.name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[240px]">{user.email}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center rounded-full border border-border/40 bg-card px-3 py-1 text-xs font-black uppercase tracking-widest text-primary">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={cn(
                            "inline-flex items-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                            suspended ? "bg-red-500/10 text-red-600" : "bg-emerald-500/10 text-emerald-600",
                          )}>
                            {suspended ? "Suspendido" : "Activo"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedUid(user.uid);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-border/40 bg-background/60 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest transition-transform hover:scale-[1.02]"
                            >
                              Ver
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleToggleSuspended(user);
                              }}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-widest disabled:opacity-60",
                                suspended ? "bg-emerald-500 text-white" : "bg-red-500/10 text-red-600",
                              )}
                            >
                              <Ban className="h-3 w-3" />
                              {suspended ? "Reactivar" : "Suspender"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {!loading && filteredUsers.length === 0 && (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No hay usuarios que coincidan con la búsqueda.
              </div>
            )}
          </div>

          {selectedUser && (
            <AnimatePresence>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[250] flex items-end justify-center bg-black/60 backdrop-blur-xl px-3 py-3 sm:p-6"
                onClick={() => setSelectedUid(null)}
              >
                <motion.div
                  initial={{ y: 50, opacity: 0, scale: 0.98 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 50, opacity: 0, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 280, damping: 28 }}
                  className="w-full max-w-3xl overflow-hidden rounded-[2.5rem] border border-border/50 bg-[#f7f7f4] text-foreground shadow-[0_40px_100px_rgba(0,0,0,0.35)] dark:bg-[#111113]"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="relative overflow-hidden border-b border-border/30 px-6 py-6 sm:px-8">
                    <motion.div
                      animate={{ opacity: [0.12, 0.24, 0.12], scale: [1, 1.1, 1] }}
                      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute -right-14 -top-10 h-36 w-36 rounded-full bg-primary/20 blur-3xl"
                    />
                    <div className="relative flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/60 mb-2">Ficha de usuario</p>
                        <h3 className="text-3xl sm:text-4xl font-black tracking-tight" style={premiumFontStyle}>
                          {selectedUser.name}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">{selectedUser.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedUid(null)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/40 bg-background/80 transition-transform hover:scale-105"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        {[
                          { label: "Rol", value: selectedUser.role, icon: <ShieldCheck className="h-4 w-4" /> },
                          { label: "Tarifa", value: `$${selectedUser.hourlyRate.toLocaleString("es-CL")}`, icon: <Clock3 className="h-4 w-4" /> },
                          { label: "Tema", value: selectedUser.theme, icon: <Palette className="h-4 w-4" /> },
                        ].map((item) => (
                          <div key={item.label} className="rounded-[1.5rem] border border-border/40 bg-background/70 p-4">
                            <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                              {item.icon}
                            </div>
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/50">{item.label}</p>
                            <p className="mt-2 text-sm font-black" style={premiumFontStyle}>{item.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-[1.75rem] border border-border/40 bg-background/70 p-5">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-3">Estado</p>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className={cn(
                            "inline-flex items-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
                            selectedUser.isSuspended ? "bg-red-500/10 text-red-600" : "bg-emerald-500/10 text-emerald-600",
                          )}>
                            {selectedUser.isSuspended ? "Suspendido" : "Activo"}
                          </span>
                          <span className="inline-flex items-center rounded-full border border-border/40 bg-card px-3 py-1 text-[10px] font-black uppercase tracking-widest text-primary">
                            UID {selectedUser.uid.slice(0, 6)}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                          <Mail className="h-3.5 w-3.5" />
                          {selectedUser.email}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-[1.75rem] border border-border/40 bg-background/70 p-5">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-3">Acciones</p>
                        <div className="space-y-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleToggleSuspended(selectedUser)}
                            className={cn(
                              "group inline-flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-black transition-transform hover:scale-[1.01] disabled:opacity-60",
                              selectedUser.isSuspended ? "bg-emerald-500 text-white" : "bg-red-500 text-white",
                            )}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Ban className="h-4 w-4" />
                              {selectedUser.isSuspended ? "Reactivar usuario" : "Suspender usuario"}
                            </span>
                            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedUid(null)}
                            className="inline-flex w-full items-center justify-center rounded-2xl border border-border/40 bg-background/60 px-4 py-3 text-sm font-black transition-transform hover:scale-[1.01]"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>

                      <div className="rounded-[1.75rem] border border-border/40 bg-background/70 p-5">
                        <div className="flex items-center gap-3">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Vista premium</p>
                            <p className="text-sm font-black" style={premiumFontStyle}>Ficha lista para próximas acciones</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </motion.div>
  );
}
