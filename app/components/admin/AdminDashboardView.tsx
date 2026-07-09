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
  Settings,
  Plus,
  CalendarDays,
  Receipt,
  Calculator,
  Sparkles,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import {
  subscribeToAllUserProfiles,
  type UserProfile,
} from "@/lib/firestore";
import {
  Avatar,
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
import { cn } from "@/lib/utils";
import { MODULE_REGISTRY } from "@/app/modules/registry";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminDashboardView({ userName, userRole }: { userName: string; userRole: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "name",
    direction: "ascending",
  });

  useEffect(() => {
    const unsubUsers = subscribeToAllUserProfiles((data) => {
      const currentUserUid = auth.currentUser?.uid;
      const filtered = currentUserUid ? data.filter((u) => u.uid !== currentUserUid) : data;
      setUsers(filtered);
      setLoading(false);
    }, (error) => {
      console.error("Failed to load admin users:", error);
      setLoading(false);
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

    // Calculate average hourly rate
    const activeRates = users.filter(u => !u.isSuspended && u.hourlyRate);
    const avgRate = activeRates.length 
      ? Math.round(activeRates.reduce((acc, curr) => acc + (curr.hourlyRate || 0), 0) / activeRates.length)
      : 0;

    return { totalUsers, adminUsers, suspendedUsers, activeRoles, avgRate };
  }, [users]);

  const roleGroups = useMemo(() => {
    const groups = new Map<string, number>();
    users.forEach((user) => {
      const role = user.role || "Sin rol";
      groups.set(role, (groups.get(role) || 0) + 1);
    });
    return Array.from(groups.entries()).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const getModuleIcon = (iconName: string) => {
    switch (iconName) {
      case "CalendarDays":
        return <CalendarDays className="w-4 h-4 text-primary" />;
      case "Receipt":
        return <Receipt className="w-4 h-4 text-emerald-500" />;
      case "Calculator":
        return <Calculator className="w-4 h-4 text-indigo-500" />;
      default:
        return <Settings className="w-4 h-4 text-muted-foreground" />;
    }
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-center min-h-[80dvh]"
      >
        <div className="flex flex-col items-center gap-5">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            className="size-14 rounded-full bg-gradient-to-br from-primary to-purple-500 p-[2px] shadow-xl shadow-primary/20"
          >
            <div className="size-full rounded-full bg-background flex items-center justify-center">
              <Sparkles className="size-6 text-primary" />
            </div>
          </motion.div>
          <div className="text-center">
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-sm font-bold text-muted-foreground"
            >
              Cargando panel de administración...
            </motion.p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[1200px] mx-auto space-y-4 sm:space-y-6 lg:space-y-8">
        <section className="rounded-[2rem] border border-border/50 bg-card/40 backdrop-blur-xl p-5 sm:p-8">
          <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 mb-2">Panel Admin</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-3xl lg:text-5xl font-black tracking-tight truncate" style={premiumFontStyle}>
                Hola, {userName}
              </h1>
              <p className="text-xs text-muted-foreground mt-1 font-medium truncate">
                {userRole} • Control de usuarios, suspensiones y roles.
              </p>
            </div>
            <Link
              href="/usuarios"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground px-4 py-2.5 text-xs font-black text-background hover:scale-[1.02] active:scale-[0.98] transition-transform shrink-0"
            >
              Gestionar usuarios <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* METRICS */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 lg:gap-4">
          {[
            { label: "Usuarios", value: metrics.totalUsers, icon: <Users className="h-4 w-4" />, tone: "bg-blue-500/10 text-blue-500" },
            { label: "Admins", value: metrics.adminUsers, icon: <ShieldCheck className="h-4 w-4" />, tone: "bg-emerald-500/10 text-emerald-600" },
            { label: "Suspendidos", value: metrics.suspendedUsers, icon: <CircleOff className="h-4 w-4" />, tone: "bg-red-500/10 text-red-600" },
            { label: "Tarifa Promedio", value: `$${metrics.avgRate.toLocaleString("es-CL")}/h`, icon: <Activity className="h-4 w-4" />, tone: "bg-amber-500/10 text-amber-600" },
            { label: "Activos", value: metrics.totalUsers - metrics.suspendedUsers, icon: <CheckCircle2 className="h-4 w-4" />, tone: "bg-green-500/10 text-green-600" },
          ].map((metric) => (
            <div key={metric.label} className="rounded-[1.5rem] border border-border/50 bg-card/30 p-3 sm:p-4 lg:p-5">
              <div className={cn("mb-2 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl", metric.tone)}>
                {metric.icon}
              </div>
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">{metric.label}</p>
              <p className="mt-1 text-base sm:text-xl lg:text-2xl font-black tracking-tight" style={premiumFontStyle}>
                {metric.value}
              </p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 sm:gap-6 lg:grid-cols-[1.4fr_0.9fr] items-start">
          {/* COLUMNA IZQUIERDA */}
          <div className="flex flex-col gap-4 sm:gap-6">
            {/* TABLA DE ACCESO */}
            <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Usuarios</p>
                <h2 className="text-base sm:text-xl font-black tracking-tight" style={premiumFontStyle}>Tabla de acceso</h2>
              </div>
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground">
                {users.length} usuarios
              </span>
            </div>

            <div className="overflow-x-auto rounded-[1.25rem] sm:rounded-[1.5rem] border border-border/60 bg-background/80 shadow-sm">
              {/* VISTA DESKTOP (TABLA) */}
              <div className="hidden md:block min-w-[600px]">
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
                                  <Avatar.Fallback className="text-xs font-bold">{user.name.charAt(0)}</Avatar.Fallback>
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
              </div>

              {/* VISTA MOBILE (TARJETAS) */}
              <div className="block md:hidden p-2 sm:p-4 space-y-2">
                {sortedUsers.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No hay usuarios cargados aún.
                  </div>
                ) : (
                  sortedUsers.map((user) => (
                    <div
                      key={user.uid}
                      className="p-3 rounded-[1.25rem] border border-border/40 bg-background/50 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar size="sm">
                            <Avatar.Fallback className="text-xs font-bold">{user.name.charAt(0)}</Avatar.Fallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-xs font-black truncate max-w-[120px]" style={premiumFontStyle}>{user.name}</p>
                            <p className="text-[9px] text-muted-foreground truncate max-w-[120px]">{user.email}</p>
                          </div>
                        </div>
                        <Chip
                          color={user.isSuspended ? "danger" : "success"}
                          size="sm"
                          variant="soft"
                          className="font-black uppercase tracking-widest text-[7px] sm:text-[8px] shrink-0"
                        >
                          {user.isSuspended ? "Suspendido" : "Activo"}
                        </Chip>
                      </div>
                      <div className="flex items-center justify-between border-t border-border/20 pt-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] font-black uppercase tracking-wider text-muted-foreground/50">Rol</span>
                          <span className="text-[9px] sm:text-[10px] font-black text-primary">{user.role}</span>
                        </div>
                        <span className="text-[8px] font-mono text-muted-foreground">#{user.uid.slice(0, 6)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

            {/* ACCIONES RÁPIDAS */}
            <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-6 space-y-3 sm:space-y-4">
              <div>
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Atajos</p>
                <h2 className="text-base sm:text-lg font-black tracking-tight" style={premiumFontStyle}>Acciones Rápidas</h2>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <Link
                  href="/usuarios"
                  className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl border border-border/30 bg-background/50 hover:bg-background hover:border-primary/30 transition-all text-center gap-2 cursor-pointer group shadow-sm"
                >
                  <div className="p-2 bg-primary/10 text-primary rounded-xl group-hover:scale-110 transition-transform">
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-foreground">Crear Usuario</span>
                </Link>

                <Link
                  href="/modulos"
                  className="flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl border border-border/30 bg-background/50 hover:bg-background hover:border-primary/30 transition-all text-center gap-2 cursor-pointer group shadow-sm"
                >
                  <div className="p-2 bg-primary/10 text-primary rounded-xl group-hover:scale-110 transition-transform">
                    <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-foreground">Configurar</span>
                </Link>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA */}
          <div className="flex flex-col gap-4 sm:gap-6">
            {/* DISTRIBUCIÓN DE ROLES */}
            <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-6 space-y-3 sm:space-y-4">
              <div>
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Roles</p>
                <h2 className="text-base sm:text-lg font-black tracking-tight" style={premiumFontStyle}>Distribución</h2>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                {roleGroups.map(([role, count]) => (
                  <div key={role} className="flex items-center justify-between rounded-xl sm:rounded-2xl bg-background/50 border border-border/20 px-3 py-2 sm:px-4 sm:py-3 shadow-sm">
                    <span className="text-xs font-bold text-foreground/80">{role}</span>
                    <span className="text-xs font-black text-primary bg-primary/10 px-2 py-1 rounded-md">{count}</span>
                  </div>
                ))}
                {roleGroups.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">Sin roles registrados.</p>
                )}
              </div>
            </div>

            {/* ECOSISTEMA DE MÓDULOS */}
            <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-border/50 bg-card/30 backdrop-blur-xl p-4 sm:p-6 space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Servicios</p>
                  <h2 className="text-base sm:text-lg font-black tracking-tight truncate" style={premiumFontStyle}>Ecosistema de Módulos</h2>
                </div>
                <Link
                  href="/modulos"
                  className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-primary hover:underline shrink-0"
                >
                  Gestionar
                </Link>
              </div>

              <div className="space-y-2 sm:space-y-2.5">
                {MODULE_REGISTRY.map((mod) => (
                  <div 
                    key={mod.id} 
                    className="flex items-center justify-between p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-border/20 bg-background/50 shadow-sm"
                  >
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div className="p-1.5 sm:p-2 bg-card rounded-lg sm:rounded-xl border border-border/30 shadow-sm">
                        {getModuleIcon(mod.icon)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-xs font-bold truncate">{mod.name}</p>
                        <p className="text-[8px] sm:text-[9px] text-muted-foreground truncate">{mod.description}</p>
                      </div>
                    </div>
                    <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-wider bg-primary/10 text-primary px-1.5 sm:px-2 py-1 sm:py-1 rounded-full shrink-0">
                      Activo
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </section>
      </div>
    </motion.div>
  );
}
