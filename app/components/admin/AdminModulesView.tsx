"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MODULE_REGISTRY } from "@/app/modules/registry";
import type { ModulesState } from "@/app/modules/types";
import type { UserProfile } from "@/lib/firestore";
import { cn } from "@/lib/utils";
import { useToast } from "@/app/contexts/ToastContext";
import { Avatar } from "@heroui/react";
import { CalendarDays, Receipt, Calculator, Settings, Search, X, Users, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminModulesView({ users }: { users: UserProfile[] }) {
  const { showToast } = useToast();
  const [allUsersModules, setAllUsersModules] = useState<Record<string, ModulesState>>({});
  const [loadingModules, setLoadingModules] = useState(false);
  const [activeModuleIdForModal, setActiveModuleIdForModal] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (users.length === 0) return;

    let isMounted = true;
    const loadAllModules = async () => {
      setLoadingModules(true);
      const states: Record<string, ModulesState> = {};
      await Promise.all(
        users.map(async (u) => {
          try {
            const docRef = doc(db, "users", u.uid, "config", "modules");
            const snap = await getDoc(docRef);
            if (snap.exists()) {
              states[u.uid] = snap.data() as ModulesState;
            } else {
              const defaults: ModulesState = {};
              MODULE_REGISTRY.forEach((mod, index) => {
                defaults[mod.id] = { enabled: mod.defaultEnabled, order: index + 1 };
              });
              states[u.uid] = defaults;
            }
          } catch (err) {
            console.error(`Error loading modules for ${u.uid}:`, err);
          }
        })
      );
      if (isMounted) {
        setAllUsersModules(states);
        setLoadingModules(false);
      }
    };
    void loadAllModules();

    return () => {
      isMounted = false;
    };
  }, [users]);

  const handleToggleUserModule = async (userUid: string, moduleId: string, isSelected: boolean) => {
    try {
      const docRef = doc(db, "users", userUid, "config", "modules");
      const userModules = allUsersModules[userUid] || {};
      const currentModuleConfig = userModules[moduleId] || {};
      const order = currentModuleConfig.order ?? (MODULE_REGISTRY.findIndex(m => m.id === moduleId) + 1);

      const updatedConfig = {
        ...userModules,
        [moduleId]: {
          enabled: isSelected,
          order: order
        }
      };

      await setDoc(docRef, {
        [moduleId]: {
          enabled: isSelected,
          order: order
        }
      }, { merge: true });

      setAllUsersModules(prev => ({
        ...prev,
        [userUid]: updatedConfig
      }));
      
      showToast("Módulo actualizado con éxito");
    } catch (err) {
      console.error("Error toggling module for user:", err);
      showToast("Error al guardar: falta de permisos en Firebase");
    }
  };

  const getModuleIcon = (iconName: string) => {
    switch (iconName) {
      case "CalendarDays":
        return <CalendarDays className="w-6 h-6 text-primary" />;
      case "Receipt":
        return <Receipt className="w-6 h-6 text-emerald-500" />;
      case "Calculator":
        return <Calculator className="w-6 h-6 text-indigo-500" />;
      default:
        return <Settings className="w-6 h-6 text-muted-foreground" />;
    }
  };

  if (loadingModules) {
    return (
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
              <div className="h-3 w-3/4 rounded-full bg-muted/10 animate-pulse" />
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
    );
  }

  const selectedModule = MODULE_REGISTRY.find(m => m.id === activeModuleIdForModal);

  // Filter users inside modal
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
      {MODULE_REGISTRY.map((mod) => {
        // Find users with active access
        const activeUsers = users.filter((u) => {
          const userMods = allUsersModules[u.uid];
          return userMods?.[mod.id]?.enabled ?? mod.defaultEnabled;
        });

        return (
          <div 
            key={mod.id} 
            className="rounded-[2.25rem] border border-border/50 bg-card/30 backdrop-blur-xl p-7 flex flex-col justify-between space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-300 relative overflow-hidden group hover:border-primary/20 transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="p-3 bg-card rounded-2xl border border-border/30 shadow-sm">
                  {getModuleIcon(mod.icon)}
                </div>
                <span className="text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-600 px-3.5 py-1.5 rounded-full">
                  {activeUsers.length} Con Acceso
                </span>
              </div>

              <div className="mt-5">
                <h3 className="text-xl font-black tracking-tight" style={premiumFontStyle}>
                  {mod.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                  {mod.description}
                </p>
              </div>
            </div>

            <div className="border-t border-border/20 pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex -space-x-2.5 overflow-hidden">
                  {activeUsers.slice(0, 4).map((u) => (
                    <Avatar 
                      key={u.uid}
                      size="sm" 
                      className="size-7 ring-2 ring-background border-none shrink-0"
                    >
                      {u.photoURL && <Avatar.Image src={u.photoURL} />}
                      <Avatar.Fallback className="text-[10px] font-bold">{u.name.charAt(0)}</Avatar.Fallback>
                    </Avatar>
                  ))}
                  {activeUsers.length > 4 && (
                    <div className="flex items-center justify-center size-7 rounded-full bg-muted border-2 border-background text-[9px] font-black text-muted-foreground shrink-0">
                      +{activeUsers.length - 4}
                    </div>
                  )}
                  {activeUsers.length === 0 && (
                    <p className="text-[10px] text-muted-foreground font-medium">Sin miembros activos</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveModuleIdForModal(mod.id);
                    setSearchQuery("");
                  }}
                  className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-foreground text-background px-4 py-2.5 rounded-2xl hover:scale-[1.03] active:scale-[0.97] transition-all cursor-pointer shadow-md"
                >
                  <Users className="size-3" />
                  Gestionar Accesos
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* OVERLAY MODAL FOR MANAGING ACCESS */}
      {activeModuleIdForModal && selectedModule && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-background/80 backdrop-blur-2xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg bg-card/75 backdrop-blur-3xl border border-border/50 rounded-[2.5rem] shadow-2xl shadow-black/10 overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="p-6 sm:p-8 border-b border-border/20 flex items-start justify-between">
                <div className="flex gap-4">
                  <div className="p-3 bg-card rounded-2xl border border-border/30 shadow-sm shrink-0">
                    {getModuleIcon(selectedModule.icon)}
                  </div>
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/60">Configuración de Accesos</span>
                    <h2 className="text-2xl font-black tracking-tight mt-0.5" style={premiumFontStyle}>
                      {selectedModule.name}
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModuleIdForModal(null)}
                  className="p-2.5 rounded-full bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="size-4.5" />
                </button>
              </div>

              {/* Search bar */}
              <div className="px-6 sm:px-8 py-4 border-b border-border/10">
                <div className="relative flex items-center gap-3 rounded-2xl border border-border/40 bg-background/60 px-4 py-3">
                  <Search className="h-4 w-4 text-muted-foreground/60" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar usuarios..."
                    className="w-full bg-transparent text-xs font-medium outline-none placeholder:text-muted-foreground/40"
                  />
                </div>
              </div>

              {/* User List */}
              <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-4 space-y-2.5 min-h-[150px]">
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-xs text-muted-foreground font-medium">No se encontraron usuarios</p>
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const userMods = allUsersModules[u.uid];
                    const isEnabled = userMods?.[selectedModule.id]?.enabled ?? selectedModule.defaultEnabled;

                    return (
                      <div 
                        key={u.uid} 
                        className={cn(
                          "flex items-center justify-between p-3.5 rounded-2xl border transition-colors duration-250",
                          isEnabled 
                            ? "bg-emerald-500/5 border-emerald-500/15" 
                            : "bg-background/40 border-border/20"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar size="sm" className="size-8">
                            {u.photoURL && <Avatar.Image src={u.photoURL} />}
                            <Avatar.Fallback className="text-xs font-bold">{u.name.charAt(0)}</Avatar.Fallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold truncate">{u.name}</p>
                              {isEnabled && (
                                <span className="inline-flex items-center gap-0.5 text-[8px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded-md">
                                  <Check className="size-2 shrink-0" /> Activo
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate mt-0.5">{u.email}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleUserModule(u.uid, selectedModule.id, !isEnabled)}
                          className={cn(
                            "relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-255 ease-in-out focus:outline-none focus:ring-1 focus:ring-primary focus:ring-offset-1",
                            isEnabled ? "bg-emerald-500" : "bg-muted-foreground/30"
                          )}
                          aria-label={`Alternar ${selectedModule.name} para ${u.name}`}
                        >
                          <span
                            className={cn(
                              "pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-255 ease-in-out",
                              isEnabled ? "translate-x-4.5" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-border/10 bg-muted/20 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveModuleIdForModal(null)}
                  className="h-11 px-6 rounded-2xl bg-foreground text-background text-xs font-black uppercase tracking-wider hover:scale-[1.01] active:scale-[0.99] transition-transform cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </motion.div>
          </div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
