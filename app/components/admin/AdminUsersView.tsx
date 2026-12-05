"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Ban,
  Check,
  ChevronRight,
  Clock3,
  DollarSign,
  Mail,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
  CalendarDays,
  Receipt,
  Calculator,
  Settings,
} from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { MODULE_REGISTRY } from "@/app/modules/registry";
import type { ModulesState } from "@/app/modules/types";
import { fetchAdminUsers, updateAdminUser } from "@/lib/admin-users";
import type { UserProfile } from "@/lib/firestore";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  Avatar,
  Button,
  Checkbox,
  Chip,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  TableContent,
  TableScrollContainer,
  Selection,
  SortDescriptor,
} from "@heroui/react";
import { Icon } from "@iconify/react";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

function SortableColumnHeader({
  children,
  sortDirection,
}: {
  children: React.ReactNode;
  sortDirection?: "ascending" | "descending";
}) {
  return (
    <span className="flex items-center gap-2 group cursor-pointer py-2">
      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 group-hover:text-foreground transition-colors">
        {children}
      </span>
      {!!sortDirection && (
        <Icon
          icon="gravity-ui:chevron-up"
          className={cn(
            "size-3 text-primary transition-all duration-200",
            sortDirection === "descending" ? "rotate-180" : "",
          )}
        />
      )}
    </span>
  );
}

function UserModulesEditor({ uid }: { uid: string }) {
  const [modulesState, setModulesState] = useState<Record<string, { enabled: boolean; order: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const docRef = doc(db, "users", uid, "config", "modules");
    const unsubscribe = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        setModulesState(snap.data() as ModulesState);
      } else {
        const defaults: Record<string, { enabled: boolean; order: number }> = {};
        MODULE_REGISTRY.forEach((mod, index) => {
          defaults[mod.id] = { enabled: mod.defaultEnabled, order: index + 1 };
        });
        setModulesState(defaults);
      }
      setLoading(false);
    }, (err) => {
      console.error("Error loading user modules:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [uid]);

  const getModuleIcon = (iconName: string) => {
    switch (iconName) {
      case "CalendarDays":
        return <CalendarDays className="w-5 h-5 text-primary" />;
      case "Receipt":
        return <Receipt className="w-5 h-5 text-emerald-500" />;
      case "Calculator":
        return <Calculator className="w-5 h-5 text-indigo-500" />;
      default:
        return <Settings className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const activeModules = MODULE_REGISTRY.filter((mod) => {
    const config = modulesState[mod.id];
    return config?.enabled ?? mod.defaultEnabled;
  });

  if (loading) {
    return (
      <div className="rounded-[1.75rem] border border-border/40 bg-background/70 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border/20 pb-3">
          <div className="space-y-1.5">
            <div className="h-2.5 w-28 rounded-full bg-muted/30 ios-skeleton" />
            <div className="h-4 w-24 rounded-lg bg-muted/25 ios-skeleton" />
          </div>
          <div className="h-5 w-20 rounded-full bg-muted/20 ios-skeleton" />
        </div>
        <div className="space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4 p-3.5 rounded-2xl border border-border/15 bg-muted/5" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="h-9 w-9 rounded-xl bg-muted/25 ios-skeleton" />
              <div className="flex-1 space-y-1">
                <div className="h-3 w-20 rounded-md bg-muted/25 ios-skeleton" />
                <div className="h-2 w-32 rounded-md bg-muted/15 ios-skeleton" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[1.75rem] border border-border/40 bg-background/70 p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-border/20 pb-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground/60">Servicios Contratados</p>
          <h4 className="text-sm font-bold mt-0.5">Módulos Activos</h4>
        </div>
        <span className="text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded-full">
          {activeModules.length} Habilitados
        </span>
      </div>

      {activeModules.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground">Esta cuenta no tiene ningún módulo activo.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeModules.map((mod) => (
            <div 
              key={mod.id} 
              className="flex items-center gap-4 p-3.5 rounded-2xl border border-emerald-500/10 bg-emerald-500/5 shadow-sm"
            >
              <div className="p-2 bg-card rounded-xl border border-border/30">
                {getModuleIcon(mod.icon)}
              </div>
              <div>
                <p className="text-xs font-bold">{mod.name}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                  {mod.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}



export function AdminUsersView({ userName }: { userName: string }) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: "", email: "", role: "Usuario Regular", hourlyRate: "2500" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "name",
    direction: "ascending",
  });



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
    const filtered = users.filter((user) => {
      if (!normalized) return true;
      return [user.name, user.email, user.role]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });

    return [...filtered].sort((a, b) => {
      const col = sortDescriptor.column as keyof UserProfile;
      const first = String(a[col] || "");
      const second = String(b[col] || "");
      let cmp = first.localeCompare(second);

      if (sortDescriptor.direction === "descending") {
        cmp *= -1;
      }

      return cmp;
    });
  }, [search, users, sortDescriptor]);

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

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { getUserIdToken } = await import("@/lib/auth");
      const token = await getUserIdToken();
      if (!token) throw new Error("No tienes autorización");

      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newUserForm.name,
          email: newUserForm.email,
          role: newUserForm.role,
          hourlyRate: parseInt(newUserForm.hourlyRate, 10),
          theme: "blanco"
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Error al crear el usuario");
      }

      setSuccess(`Usuario creado exitosamente. (Contraseña temporal: ${data.tempPassword})`);
      setIsCreateModalOpen(false);
      setNewUserForm({ name: "", email: "", role: "Usuario Regular", hourlyRate: "2500" });
      await loadUsers();
    } catch {
      setError("Error al crear el usuario. Por favor intenta de nuevo.");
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
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="flex-1 w-full flex items-center gap-3 rounded-2xl border border-border/40 bg-background/60 px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar usuarios"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
              />
            </div>
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full sm:w-auto h-[46px] px-6 rounded-2xl bg-foreground text-background font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-xl flex items-center justify-center gap-2 hover:bg-foreground/90"
            >
              <Plus className="w-4 h-4" />
              Nuevo Usuario
            </button>
          </div>

          <div className="rounded-[1.75rem] border border-border/40 bg-background/40 overflow-hidden">
            {loading && (
              <div className="p-4 sm:p-6 space-y-2.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06, duration: 0.4 }}
                    className="flex items-center gap-3 p-3 sm:p-4 rounded-2xl border border-border/20 bg-muted/5"
                  >
                    <div className="h-8 w-8 rounded-full bg-muted/25 ios-skeleton shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-28 rounded-lg bg-muted/25 ios-skeleton" />
                      <div className="h-2.5 w-40 rounded-md bg-muted/15 ios-skeleton" />
                    </div>
                    <div className="h-6 w-16 rounded-full bg-muted/20 ios-skeleton shrink-0" />
                  </motion.div>
                ))}
              </div>
            )}
            {!loading && (
              <>
                {/* VISTA DESKTOP (TABLA) */}
                <div className="hidden md:block overflow-x-auto">
                  <Table
                    aria-label="Tabla de usuarios"
                    className="min-w-[800px] overflow-hidden rounded-[1.75rem] -m-[1px]"
                  >
                    <TableScrollContainer className="rounded-[1.75rem]">
                      <TableContent
                        selectedKeys={selectedKeys}
                        selectionMode="multiple"
                        sortDescriptor={sortDescriptor}
                        onSelectionChange={setSelectedKeys}
                        onSortChange={setSortDescriptor}
                      >
                        <TableHeader className="[&_th]:bg-transparent border-b border-border/40">
                          <TableColumn className="pr-0 w-12">
                            <Checkbox aria-label="Seleccionar todo" slot="selection">
                              <Checkbox.Control>
                                <Checkbox.Indicator />
                              </Checkbox.Control>
                            </Checkbox>
                          </TableColumn>
                          <TableColumn id="uid" allowsSorting className="after:hidden">
                            {({ sortDirection }) => (
                              <SortableColumnHeader sortDirection={sortDirection}>ID</SortableColumnHeader>
                            )}
                          </TableColumn>
                          <TableColumn id="name" allowsSorting isRowHeader>
                            {({ sortDirection }) => (
                              <SortableColumnHeader sortDirection={sortDirection}>Miembro</SortableColumnHeader>
                            )}
                          </TableColumn>
                          <TableColumn id="role" allowsSorting>
                            {({ sortDirection }) => (
                              <SortableColumnHeader sortDirection={sortDirection}>Rol</SortableColumnHeader>
                            )}
                          </TableColumn>
                          <TableColumn id="status" allowsSorting>
                            {({ sortDirection }) => (
                              <SortableColumnHeader sortDirection={sortDirection}>Estado</SortableColumnHeader>
                            )}
                          </TableColumn>
                          <TableColumn className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70 py-2 pr-6">Acciones</TableColumn>
                        </TableHeader>
                        <TableBody>
                          {filteredUsers.map((user) => (
                            <TableRow key={user.uid} id={user.uid} onClick={() => setSelectedUid(user.uid)} className="cursor-pointer">
                              <TableCell className="pr-0">
                                <Checkbox aria-label={`Seleccionar ${user.name}`} slot="selection" variant="secondary">
                                  <Checkbox.Control>
                                    <Checkbox.Indicator />
                                  </Checkbox.Control>
                                </Checkbox>
                              </TableCell>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  #{user.uid.slice(0, 6)}
                                  <Button
                                    isIconOnly
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(user.uid);
                                    }}
                                    aria-label="Copiar UID"
                                  >
                                    <Icon className="size-4 text-muted" icon="gravity-ui:copy" />
                                  </Button>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <Avatar size="sm" aria-label={user.name}>
                                    {user.photoURL && <Avatar.Image src={user.photoURL} />}
                                    <Avatar.Fallback>{user.name.charAt(0)}</Avatar.Fallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold">{user.name}</span>
                                    <span className="text-xs text-muted-foreground">{user.email}</span>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="min-w-52">
                                <span className="text-xs font-medium">{user.role}</span>
                              </TableCell>
                              <TableCell className="min-w-25">
                                <Chip
                                  color={user.isSuspended ? "danger" : "success"}
                                  size="sm"
                                  variant="soft"
                                >
                                  {user.isSuspended ? "Suspendido" : "Activo"}
                                </Chip>
                              </TableCell>
                              <TableCell className="pr-6">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    isIconOnly
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedUid(user.uid);
                                    }}
                                    aria-label="Ver detalles de usuario"
                                  >
                                    <Icon className="size-4" icon="gravity-ui:eye" />
                                  </Button>
                                  <AlertDialog>
                                    <Button
                                      isIconOnly
                                      size="sm"
                                      variant={user.isSuspended ? "ghost" : "danger-soft"}
                                      isDisabled={saving}
                                      onClick={(e) => e.stopPropagation()}
                                      aria-label={user.isSuspended ? "Reactivar usuario" : "Suspender usuario"}
                                    >
                                      <Icon
                                        className={cn("size-4", user.isSuspended ? "text-success" : "text-danger")}
                                        icon={user.isSuspended ? "gravity-ui:play" : "gravity-ui:ban"}
                                      />
                                    </Button>
                                    <AlertDialog.Backdrop>
                                      <AlertDialog.Container>
                                        <AlertDialog.Dialog className="sm:max-w-[400px]">
                                          <AlertDialog.CloseTrigger />
                                          <AlertDialog.Header>
                                            <AlertDialog.Icon status={user.isSuspended ? "success" : "danger"} />
                                            <AlertDialog.Heading>
                                              {user.isSuspended ? "¿Reactivar cuenta de usuario?" : "¿Suspender acceso al sistema?"}
                                            </AlertDialog.Heading>
                                          </AlertDialog.Header>
                                          <AlertDialog.Body>
                                            <p className="text-sm text-muted-foreground">
                                              {user.isSuspended 
                                                ? `Al reactivar la cuenta de ${user.name}, recuperará el acceso inmediato al sistema.`
                                                : `Al suspender a ${user.name}, se le revocará el acceso inmediatamente.`}
                                            </p>
                                          </AlertDialog.Body>
                                          <AlertDialog.Footer>
                                            <Button slot="close" variant="tertiary">
                                              Cancelar
                                            </Button>
                                            <Button 
                                              slot="close" 
                                              variant={user.isSuspended ? "primary" : "danger"}
                                              onPress={() => handleToggleSuspended(user)}
                                            >
                                              {user.isSuspended ? "Sí, Reactivar" : "Sí, Suspender"}
                                            </Button>
                                          </AlertDialog.Footer>
                                        </AlertDialog.Dialog>
                                      </AlertDialog.Container>
                                    </AlertDialog.Backdrop>
                                  </AlertDialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </TableContent>
                    </TableScrollContainer>
                  </Table>
                  {filteredUsers.length === 0 && (
                    <div className="p-12 text-center text-sm text-muted-foreground">
                      No hay usuarios que coincidan con la búsqueda.
                    </div>
                  )}
                </div>

                {/* VISTA MOBILE (TARJETAS RESPONSIVAS) */}
                <div className="block md:hidden p-4 space-y-4">
                  {filteredUsers.map((user) => (
                    <div
                      key={user.uid}
                      onClick={() => setSelectedUid(user.uid)}
                      className="p-5 rounded-[1.75rem] border border-border/40 bg-background/30 backdrop-blur-xl space-y-4 cursor-pointer active:scale-[0.99] transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Avatar size="sm" className="shrink-0" aria-label={user.name}>
                            {user.photoURL && <Avatar.Image src={user.photoURL} />}
                            <Avatar.Fallback>{user.name.charAt(0)}</Avatar.Fallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-black truncate" style={premiumFontStyle}>{user.name}</h4>
                            <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </div>
                        <Chip
                          color={user.isSuspended ? "danger" : "success"}
                          size="sm"
                          variant="soft"
                          className="font-black uppercase tracking-widest text-[9px]"
                        >
                          {user.isSuspended ? "Suspendido" : "Activo"}
                        </Chip>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-b border-border/20 py-3">
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/50">Rol</p>
                          <p className="text-xs font-bold mt-1 text-primary">{user.role}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/50">Tarifa</p>
                          <p className="text-xs font-bold mt-1">${user.hourlyRate.toLocaleString("es-CL")}/hr</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/40">
                            ID: {user.uid.slice(0, 6)}
                          </span>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(user.uid);
                            }}
                            aria-label="Copiar UID"
                          >
                            <Icon className="size-3.5 text-muted" icon="gravity-ui:copy" />
                          </Button>
                        </div>
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <Button
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedUid(user.uid)}
                            aria-label="Ver detalles de usuario"
                          >
                            <Icon className="size-4" icon="gravity-ui:eye" />
                          </Button>
                          <AlertDialog>
                            <Button
                              isIconOnly
                              size="sm"
                              variant={user.isSuspended ? "ghost" : "danger-soft"}
                              isDisabled={saving}
                              aria-label={user.isSuspended ? "Reactivar usuario" : "Suspender usuario"}
                            >
                              <Icon
                                className={cn("size-4", user.isSuspended ? "text-success" : "text-danger")}
                                icon={user.isSuspended ? "gravity-ui:play" : "gravity-ui:ban"}
                              />
                            </Button>
                            <AlertDialog.Backdrop>
                              <AlertDialog.Container>
                                <AlertDialog.Dialog className="sm:max-w-[400px]">
                                  <AlertDialog.CloseTrigger />
                                  <AlertDialog.Header>
                                    <AlertDialog.Icon status={user.isSuspended ? "success" : "danger"} />
                                    <AlertDialog.Heading>
                                      {user.isSuspended ? "¿Reactivar cuenta de usuario?" : "¿Suspender acceso al sistema?"}
                                    </AlertDialog.Heading>
                                  </AlertDialog.Header>
                                  <AlertDialog.Body>
                                    <p className="text-sm text-muted-foreground">
                                      {user.isSuspended 
                                        ? `Al reactivar la cuenta de ${user.name}, recuperará el acceso inmediato al sistema.`
                                        : `Al suspender a ${user.name}, se le revocará el acceso inmediatamente.`}
                                    </p>
                                  </AlertDialog.Body>
                                  <AlertDialog.Footer>
                                    <Button slot="close" variant="tertiary">
                                      Cancelar
                                    </Button>
                                    <Button 
                                      slot="close" 
                                      variant={user.isSuspended ? "primary" : "danger"}
                                      onPress={() => handleToggleSuspended(user)}
                                    >
                                      {user.isSuspended ? "Sí, Reactivar" : "Sí, Suspender"}
                                    </Button>
                                  </AlertDialog.Footer>
                                </AlertDialog.Dialog>
                              </AlertDialog.Container>
                            </AlertDialog.Backdrop>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredUsers.length === 0 && (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      No hay usuarios que coincidan con la búsqueda.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {typeof document !== "undefined" && createPortal(
            <AnimatePresence>
              {selectedUser && (
                <motion.div
                  key="user-details-modal"
                  initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-xl px-3 py-3 sm:p-6"
                onClick={() => setSelectedUid(null)}
              >
                <motion.div
                  initial={{ y: 50, opacity: 0, scale: 0.98 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 50, opacity: 0, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 280, damping: 28 }}
                  className="w-full max-w-3xl overflow-y-auto max-h-[85vh] rounded-[2.5rem] border border-border/50 bg-[#f7f7f4] text-foreground shadow-[0_40px_100px_rgba(0,0,0,0.35)] dark:bg-[#111113]"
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

                      <UserModulesEditor uid={selectedUser.uid} />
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
              )}
            </AnimatePresence>,
            document.body
          )}
        </div>
      </div>

      {/* CREATE USER PREMIUM MODAL */}
      {isCreateModalOpen && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-background/80 backdrop-blur-2xl"
          >
            {/* Modal Overlay Gradient Mesh */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                className="absolute top-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-primary/5 blur-[120px]"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-lg bg-card/60 backdrop-blur-3xl border border-border/50 rounded-[2.5rem] shadow-2xl shadow-black/10 overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary via-indigo-500 to-purple-500" />
              
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="absolute top-6 right-6 p-2 rounded-full bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors z-10"
              >
                <X className="size-4" />
              </button>

              <form onSubmit={handleCreateUser} className="p-8 sm:p-10">
                <div className="mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                    <Plus className="w-6 h-6" />
                  </div>
                  <h2 className="text-3xl font-black tracking-tight mb-2" style={premiumFontStyle}>
                    Añadir Usuario
                  </h2>
                  <p className="text-sm text-muted-foreground font-medium">
                    Registra un nuevo miembro en el ecosistema Shiftly.
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">
                      Nombre Completo
                    </label>
                    <div className="relative group">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                      <input
                        required
                        type="text"
                        value={newUserForm.name}
                        onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                        className="w-full h-14 pl-12 pr-4 rounded-2xl bg-muted/30 border border-border/40 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all placeholder:text-muted-foreground/40"
                        placeholder="Ej. Juan Pérez"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">
                      Correo Electrónico
                    </label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                      <input
                        required
                        type="email"
                        value={newUserForm.email}
                        onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                        className="w-full h-14 pl-12 pr-4 rounded-2xl bg-muted/30 border border-border/40 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all placeholder:text-muted-foreground/40"
                        placeholder="juan@shiftly.cl"
                        style={premiumFontStyle}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">
                        Rol
                      </label>
                      <div className="relative group">
                        <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                        <select
                          value={newUserForm.role}
                          onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                          className="w-full h-14 pl-12 pr-4 rounded-2xl bg-muted/30 border border-border/40 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all appearance-none cursor-pointer"
                          style={premiumFontStyle}
                        >
                          <option value="Usuario Regular">Regular</option>
                          <option value="Supervisor">Supervisor</option>
                          <option value="Administrador">Admin</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">
                        Tarifa Base (CLP)
                      </label>
                      <div className="relative group">
                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                        <input
                          required
                          type="number"
                          value={newUserForm.hourlyRate}
                          onChange={(e) => setNewUserForm({ ...newUserForm, hourlyRate: e.target.value })}
                          className="w-full h-14 pl-12 pr-4 rounded-2xl bg-muted/30 border border-border/40 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all placeholder:text-muted-foreground/40"
                          placeholder="2500"
                          style={premiumFontStyle}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-10">
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full h-14 rounded-2xl bg-foreground text-background font-black text-sm tracking-wide shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: "linear", duration: 1 }} className="w-5 h-5 border-2 border-background/20 border-t-background rounded-full" />
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        Crear Cuenta
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

    </motion.div>
  );
}
