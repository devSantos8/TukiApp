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
  Send,
  Bell,
} from "lucide-react";
import { getUserIdToken } from "@/lib/auth";
import { auth } from "@/lib/firebase";
import {
  subscribeToAllUserProfiles,
  type UserProfile,
} from "@/lib/firestore";
import {
  Avatar,
  Button,
  Chip,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  TableContent,
  TableScrollContainer,
  SortDescriptor,
} from "@heroui/react";
import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminDashboardView({ userName, userRole }: { userName: string; userRole: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "name",
    direction: "ascending",
  });
  
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [isPushing, setIsPushing] = useState(false);
  const [pushResult, setPushResult] = useState<{success?: boolean; message?: string} | null>(null);

  const handleSendPush = async () => {
    if (!pushTitle || !pushBody) return;
    setIsPushing(true);
    setPushResult(null);
    try {
      const token = await getUserIdToken();
      if (!token) throw new Error("No token");
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: pushTitle, body: pushBody })
      });
      const data = await res.json();
      if (res.ok) {
        setPushResult({ success: true, message: `Enviado a ${data.successCount} dispositivos` });
        setPushTitle("");
        setPushBody("");
      } else {
        setPushResult({ success: false, message: data.error || "Error al enviar" });
      }
    } catch (e) {
      setPushResult({ success: false, message: "Error de red o sesión" });
    } finally {
      setIsPushing(false);
      setTimeout(() => setPushResult(null), 5000);
    }
  };

  useEffect(() => {
    const unsubUsers = subscribeToAllUserProfiles((data) => {
      const currentUserUid = auth.currentUser?.uid;
      const filtered = currentUserUid ? data.filter((u) => u.uid !== currentUserUid) : data;
      setUsers(filtered);
    }, (error) => {
      console.error("Failed to load admin users:", error);
    });

    return () => {
      unsubUsers();
    };
  }, []);

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const col = sortDescriptor.column as keyof UserProfile;
      const first = String(a[col] || "");
      const second = String(b[col] || "");
      let cmp = first.localeCompare(second);

      if (sortDescriptor.direction === "descending") {
        cmp *= -1;
      }

      return cmp;
    });
  }, [users, sortDescriptor]);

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

            <div className="overflow-hidden rounded-[1.5rem] border border-border/60 bg-background/80 shadow-sm">
              <Table
                aria-label="Tabla de acceso"
                className="overflow-hidden rounded-[1.5rem] -m-[1px]"
              >
                <TableScrollContainer className="rounded-[1.5rem]">
                  <TableContent
                    sortDescriptor={sortDescriptor}
                    onSortChange={setSortDescriptor}
                  >
                    <TableHeader className="[&_th]:bg-transparent border-b border-border/40">
                      <TableColumn id="uid"><span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 py-2">ID</span></TableColumn>
                      <TableColumn id="name" isRowHeader><span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 py-2">Nombre</span></TableColumn>
                      <TableColumn id="role"><span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 py-2">Rol</span></TableColumn>
                      <TableColumn id="status">
                        <div className="text-right w-full text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 py-2">Estado</div>
                      </TableColumn>
                    </TableHeader>
                    <TableBody
                      items={sortedUsers}
                    >
                      {(user) => (
                        <TableRow id={user.uid}>
                          <TableCell className="text-xs font-black text-muted-foreground">
                            #{user.uid.slice(0, 6)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar size="sm">
                                <Avatar.Fallback>{user.name.charAt(0)}</Avatar.Fallback>
                              </Avatar>
                              <div>
                                <p className="font-black leading-tight text-sm" style={premiumFontStyle}>{user.name}</p>
                                <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center rounded-full border border-border/40 bg-card px-3 py-1 text-[10px] font-black uppercase tracking-widest text-primary">
                              {user.role}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Chip
                              color={user.isSuspended ? "danger" : "success"}
                              size="sm"
                              variant="soft"
                              className="font-black uppercase tracking-widest text-[9px]"
                            >
                              {user.isSuspended ? "Suspendido" : "Activo"}
                            </Chip>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </TableContent>
                </TableScrollContainer>
              </Table>
              {sortedUsers.length === 0 && (
                <div className="p-12 text-center text-sm text-muted-foreground">
                  No hay usuarios cargados aún.
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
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

            <div className="rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-xl text-primary">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Anuncios</p>
                  <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Push General</h2>
                </div>
              </div>
              
              <div className="space-y-3">
                <input 
                  type="text" 
                  placeholder="Título del mensaje" 
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  className="w-full bg-background/50 border border-border/40 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                />
                <textarea 
                  placeholder="Cuerpo de la notificación..." 
                  value={pushBody}
                  onChange={(e) => setPushBody(e.target.value)}
                  rows={3}
                  className="w-full bg-background/50 border border-border/40 rounded-xl px-4 py-3 text-sm outline-none focus:border-primary/50 transition-colors resize-none"
                />
                
                {pushResult && (
                  <p className={cn("text-xs font-bold", pushResult.success ? "text-emerald-500" : "text-red-500")}>
                    {pushResult.message}
                  </p>
                )}

                <button
                  onClick={handleSendPush}
                  disabled={isPushing || !pushTitle || !pushBody}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground font-black uppercase tracking-widest text-xs py-3 rounded-xl disabled:opacity-50 hover:bg-primary/90 transition-all active:scale-[0.98]"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isPushing ? "Enviando..." : "Enviar a todos"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
