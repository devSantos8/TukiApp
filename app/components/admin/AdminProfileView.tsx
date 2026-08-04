"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { 
  Bell, 
  Check, 
  ChevronLeft, 
  Database, 
  Download, 
  Key, 
  Lock, 
  LogOut, 
  Mail, 
  Server, 
  ShieldAlert, 
  ShieldCheck, 
  User, 
  Users 
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSettings } from "@/app/contexts/SettingsContext";
import { subscribeToAllUserProfiles, type UserProfile } from "@/lib/firestore";
import { logoutUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Switch } from "@heroui/react";
import { ConfirmationModal } from "@/app/components/ConfirmationModal";
import { ChangePasswordModal } from "@/app/components/ChangePasswordModal";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function AdminProfileView() {
  const { userName, setUserName, userRole, setUserRole, setIsNavHidden } = useSettings();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [localName, setLocalName] = useState(() => userName);
  const [localRole, setLocalRole] = useState(() => userRole);
  const [saved, setSaved] = useState(false);
  // Fake state for UI demonstration
  const [strictMode, setStrictMode] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  
  const router = useRouter();

  useEffect(() => {
    setIsNavHidden(showLogoutModal);
    return () => setIsNavHidden(false);
  }, [showLogoutModal, setIsNavHidden]);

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
    if (localName.trim()) setUserName(localName.trim());
    if (localRole.trim()) setUserRole(localRole.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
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
            className="w-12 h-12 rounded-full bg-card/40 backdrop-blur-xl border border-border/40 flex items-center justify-center shadow-sm active:scale-90 transition-transform hover:bg-muted/50"
          >
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <button className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 hover:bg-red-500/20 transition-colors" onClick={() => setShowLogoutModal(true)}>
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <section className="rounded-[2.5rem] border border-border/40 bg-card/30 backdrop-blur-2xl p-8 lg:p-12 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative z-10">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary mb-3">Configuración Global</p>
            <h1 className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>
              Perfil Administrativo
            </h1>
            <p className="mt-3 text-sm text-muted-foreground max-w-xl">
              Gestiona tus credenciales de acceso, preferencias del sistema y seguridad. Como administrador, los cambios aquí afectan tu experiencia en la plataforma.
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          {/* PERSONAL INFO CARD */}
          <motion.div whileHover={{ y: -5 }} className="lg:col-span-7 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-8 flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><User className="w-6 h-6" /></div>
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Identidad</h2>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Nombre Completo</label>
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
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Rol de Sistema</label>
                  <div className="relative group">
                    <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-primary/40 transition-colors" />
                    <input
                      type="text"
                      value={localRole}
                      onChange={(e) => setLocalRole(e.target.value)}
                      className="w-full bg-primary/5 text-primary border border-primary/10 rounded-3xl pl-14 pr-6 py-5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      style={premiumFontStyle}
                    />
                  </div>
                </div>
              </div>
            </div>

            <motion.button
              onClick={handleSave}
              className={cn(
                "relative z-10 w-full h-16 rounded-3xl font-black text-sm flex items-center justify-center gap-3 mt-8 transition-all active:scale-95 shadow-xl",
                saved ? "bg-green-500 text-white shadow-green-500/20" : "bg-foreground text-background",
              )}
            >
              {saved ? <Check className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
              {saved ? "Guardado" : "Guardar Cambios"}
            </motion.button>
          </motion.div>

          {/* SECURITY CARD */}
          <motion.div whileHover={{ y: -5 }} className="lg:col-span-5 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-8 relative overflow-hidden">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500"><Lock className="w-6 h-6" /></div>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Seguridad</h2>
            </div>

            <div className="space-y-6">
              <div 
                onClick={() => setShowChangePasswordModal(true)} 
                className="p-5 rounded-3xl bg-muted/30 border border-border/40 flex items-center justify-between group cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-background rounded-2xl shadow-sm"><Key className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" /></div>
                  <div>
                    <p className="text-sm font-black" style={premiumFontStyle}>Contraseña</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60">Actualizar credenciales</p>
                  </div>
                </div>
                <ChevronLeft className="w-5 h-5 text-muted-foreground rotate-180" />
              </div>

              <div className="p-5 rounded-3xl bg-muted/30 border border-border/40 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-background rounded-2xl shadow-sm"><Mail className="w-5 h-5 text-muted-foreground" /></div>
                  <div>
                    <p className="text-sm font-black" style={premiumFontStyle}>2FA Email</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60">Verificación en dos pasos</p>
                  </div>
                </div>
                <Switch defaultSelected aria-label="Verificación en dos pasos" />
              </div>

              <div className="p-5 rounded-3xl bg-muted/30 border border-border/40 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-background rounded-2xl shadow-sm"><Server className="w-5 h-5 text-muted-foreground" /></div>
                  <div>
                    <p className="text-sm font-black" style={premiumFontStyle}>Sesiones Activas</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60">1 dispositivo conectado</p>
                  </div>
                </div>
                <button className="text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-3 py-1.5 rounded-full hover:bg-red-500/20 transition-colors">
                  Cerrar todas
                </button>
              </div>
            </div>
          </motion.div>

          {/* STATS QUICK VIEW */}
          <div className="lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl mb-3"><Users className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Usuarios Totales</p>
              <p className="text-2xl font-black" style={premiumFontStyle}>{users.length}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl mb-3"><ShieldCheck className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Roles Activos</p>
              <p className="text-2xl font-black" style={premiumFontStyle}>{roleSummary.length}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl mb-3"><Database className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Base de Datos</p>
              <p className="text-lg font-black text-amber-500 mt-1" style={premiumFontStyle}>Estable</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl mb-3"><Server className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Servidor</p>
              <p className="text-lg font-black text-indigo-500 mt-1" style={premiumFontStyle}>99.9% Uptime</p>
            </div>
          </div>

          {/* SYSTEM PREFERENCES */}
          <div className="lg:col-span-12 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-6">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><Bell className="w-6 h-6" /></div>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Preferencias del Sistema</h2>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-6 rounded-3xl bg-background/50 border border-border/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-2 bg-primary/10 text-primary rounded-xl"><ShieldAlert className="w-4 h-4" /></div>
                  <Switch isSelected={strictMode} onChange={setStrictMode} aria-label="Modo estricto" />
                </div>
                <div>
                  <p className="font-black text-sm mb-1">Modo Estricto</p>
                  <p className="text-xs text-muted-foreground">Requiere confirmación extra para acciones destructivas.</p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-background/50 border border-border/40 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-2 bg-primary/10 text-primary rounded-xl"><Mail className="w-4 h-4" /></div>
                  <Switch isSelected={emailAlerts} onChange={setEmailAlerts} aria-label="Alertas por correo" />
                </div>
                <div>
                  <p className="font-black text-sm mb-1">Alertas por Correo</p>
                  <p className="text-xs text-muted-foreground">Recibe notificaciones críticas directamente en tu correo.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <ConfirmationModal 
        isOpen={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={handleLogout}
        title="¿Cerrar sesión?"
        description="Tendrás que volver a ingresar tu correo y contraseña la próxima vez."
        confirmText="Sí, cerrar sesión"
        icon={LogOut}
        danger={true}
      />

      <ChangePasswordModal 
        isOpenOverride={showChangePasswordModal} 
        onCloseOverride={() => setShowChangePasswordModal(false)} 
      />
    </motion.div>
  );
}

