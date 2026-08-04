"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  DollarSign, 
  User, 
  Briefcase, 
  Camera, 
  TrendingUp,
  Clock,
  LogOut,
  SunMoon,
  ChevronRight,
  ShieldCheck,
  KeyRound,
  Sparkles,
  Mail,
  CheckCircle2
} from "lucide-react";
import { ChangePasswordModal } from "@/app/components/ChangePasswordModal";
import { useSettings } from "@/app/contexts/SettingsContext";
import { useToast } from "@/app/contexts/ToastContext";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { AdminProfileView } from "@/app/components/admin/AdminProfileView";
import { UserProfileModules } from "@/app/components/UserProfileModules";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";
import { logoutUser } from "@/lib/auth";
import { auth } from "@/lib/firebase";
import { ConfirmationModal } from "@/app/components/ConfirmationModal";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

function SettingsRow({ 
  icon: Icon, 
  iconColorClass, 
  title, 
  children, 
  onClick, 
  isDestructive,
  subtitle
}: { 
  icon: React.ComponentType<{ className?: string }>, 
  iconColorClass: string, 
  title: string, 
  children?: React.ReactNode, 
  onClick?: () => void,
  isDestructive?: boolean,
  subtitle?: string
}) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-3 min-h-[4.25rem] transition-all group rounded-2xl",
        onClick && "cursor-pointer hover:bg-muted/30 active:scale-[0.99] active:bg-muted/50"
      )}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm shrink-0", iconColorClass)}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className={cn("text-sm sm:text-base font-bold tracking-tight truncate", isDestructive ? "text-red-500" : "text-foreground")} style={premiumFontStyle}>
            {title}
          </span>
          {subtitle && (
            <span className="text-[11px] text-muted-foreground font-medium mt-0.5 line-clamp-1">{subtitle}</span>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 text-muted-foreground w-full sm:w-auto shrink-0">
        {children}
        {onClick && !isDestructive && (
          <ChevronRight className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
        )}
      </div>
    </div>
  );
}

export default function PerfilPage() {
  const { hourlyRate, setHourlyRate, userName, setUserName, userRole, setUserRole, shiftsData, setIsNavHidden } = useSettings();
  const { showToast } = useToast();
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const [localRate, setLocalRate] = useState(() => hourlyRate.toString());
  const [localName, setLocalName] = useState(() => userName);
  const [localRole, setLocalRole] = useState(() => userRole);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const router = useRouter();

  const userEmail = auth.currentUser?.email || "";

  // Hide nav when logout modal is open
  useEffect(() => {
    setIsNavHidden(showLogoutModal);
    return () => setIsNavHidden(false);
  }, [showLogoutModal, setIsNavHidden]);

  // Sync local inputs when context updates during rendering
  const [prevRate, setPrevRate] = useState(hourlyRate);
  if (prevRate !== hourlyRate) {
    setPrevRate(hourlyRate);
    setLocalRate(hourlyRate.toString());
  }

  const [prevName, setPrevName] = useState(userName);
  if (prevName !== userName) {
    setPrevName(userName);
    setLocalName(userName);
  }

  const [prevRole, setPrevRole] = useState(userRole);
  if (prevRole !== userRole) {
    setPrevRole(userRole);
    setLocalRole(userRole);
  }

  // Auto-save handlers on blur
  const handleSaveName = () => {
    if (localName.trim() && localName !== userName) {
      setUserName(localName.trim());
      showToast("Nombre actualizado correctamente");
    }
  };

  const handleSaveRole = () => {
    if (localRole.trim() && localRole !== userRole) {
      setUserRole(localRole.trim());
      showToast("Cargo actualizado correctamente");
    }
  };

  const handleSaveRate = () => {
    const parsed = parseInt(localRate, 10);
    if (!isNaN(parsed) && parsed > 0 && parsed !== hourlyRate) {
      setHourlyRate(parsed);
      showToast("Valor por hora actualizado");
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      router.push("/");
    } catch (error) {
      console.error(error);
      showToast("Error al cerrar sesión");
    }
  };

  const totalEarnings = Object.values(shiftsData).reduce((acc, s) => acc + s.earnings, 0);
  const totalHours = Object.values(shiftsData).reduce((acc, s) => {
    const [sh, sm] = s.startTime.split(':').map(Number);
    const [eh, em] = s.endTime.split(':').map(Number);
    let diff = (eh + em / 60) - (sh + sm / 60);
    if (diff < 0) diff += 24;
    return acc + diff;
  }, 0);

  if (isAdmin) {
    return <AdminProfileView />;
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 px-3 sm:px-6 lg:px-10 pt-[max(1.25rem,env(safe-area-inset-top))] pb-32 lg:pb-12"
    >
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        
        {/* HEADER */}
        <header className="flex items-center justify-between pt-1 pb-1">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/70" style={premiumFontStyle}>
                Mi Cuenta & Preferencias
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tighter text-foreground" style={premiumFontStyle}>
              Perfil
            </h1>
          </div>
        </header>

        {/* HERO CARD - PROFILE BANNER */}
        <section className="relative overflow-hidden bg-card/80 backdrop-blur-2xl border border-border/50 p-5 sm:p-8 rounded-[2.5rem] shadow-sm">
          {/* Background Ambient Glow */}
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-indigo-500/15 blur-3xl rounded-full pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-purple-500/15 blur-3xl rounded-full pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 min-w-0 w-full sm:w-auto">
              {/* Avatar Circle */}
              <div className="relative group shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-1 shadow-xl shadow-indigo-500/20">
                  <div className="w-full h-full rounded-full bg-card flex items-center justify-center text-foreground">
                    <span className="text-3xl sm:text-4xl font-black tracking-tight" style={premiumFontStyle}>
                      {(localName || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-card text-foreground flex items-center justify-center shadow-md border border-border/60 group-hover:scale-110 transition-transform">
                  <Camera className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
                {/* Status Dot */}
                <div className="absolute top-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-card shadow-sm" title="En línea" />
              </div>

              {/* Identity info */}
              <div className="flex flex-col min-w-0">
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground truncate" style={premiumFontStyle}>
                    {localName || "Usuario"}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                    {localRole || "Cajera"}
                  </span>
                </div>

                {userEmail && (
                  <p className="text-xs font-medium text-muted-foreground flex items-center justify-center sm:justify-start gap-1.5 mt-1 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    <span className="truncate">{userEmail}</span>
                  </p>
                )}

                <div className="flex items-center justify-center sm:justify-start gap-3 mt-3 text-[11px] font-bold text-muted-foreground/70">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Sesión Activa
                  </span>
                  <span>•</span>
                  <span>Tuki App v1.0</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar Inside Hero */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-6 pt-6 border-t border-border/30">
            <div className="flex flex-col items-center sm:items-start p-2.5 sm:p-4 rounded-2xl bg-muted/20 border border-border/20">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-500" /> Horas
              </span>
              <span className="text-base sm:text-xl font-black text-foreground mt-0.5" style={premiumFontStyle}>
                {Math.round(totalHours)}h
              </span>
            </div>

            <div className="flex flex-col items-center sm:items-start p-2.5 sm:p-4 rounded-2xl bg-muted/20 border border-border/20">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-500" /> Total
              </span>
              <span className="text-base sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 truncate max-w-full" style={premiumFontStyle}>
                ${totalEarnings.toLocaleString('es-CL')}
              </span>
            </div>

            <div className="flex flex-col items-center sm:items-start p-2.5 sm:p-4 rounded-2xl bg-muted/20 border border-border/20">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-indigo-500" /> Turnos
              </span>
              <span className="text-base sm:text-xl font-black text-foreground mt-0.5" style={premiumFontStyle}>
                {Object.keys(shiftsData).length}
              </span>
            </div>
          </div>
        </section>

        {/* MAIN SETTINGS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
          
          {/* COLUMN 1: IDENTITY & COMPENSATION */}
          <div className="space-y-6">
            
            {/* INFORMACIÓN DE CUENTA */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-[0.15em] text-muted-foreground/80 px-2" style={premiumFontStyle}>
                Información Personal
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-border/40 rounded-[2.5rem] divide-y divide-border/30 shadow-sm overflow-hidden p-1.5 sm:p-2">
                
                {/* Nombre */}
                <SettingsRow 
                  icon={User} 
                  iconColorClass="bg-blue-500/10 text-blue-600 dark:text-blue-400" 
                  title="Nombre Completo"
                  subtitle="Tu nombre visible en turnos y reportes"
                >
                  <input 
                    type="text" 
                    value={localName} 
                    onChange={(e) => setLocalName(e.target.value)}
                    onBlur={handleSaveName}
                    className="w-full sm:w-44 bg-muted/30 border border-border/50 rounded-xl px-3 py-2 text-right text-sm font-bold text-foreground outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/30"
                    placeholder="Tu nombre"
                  />
                </SettingsRow>
                
                {/* Cargo */}
                <SettingsRow 
                  icon={Briefcase} 
                  iconColorClass="bg-purple-500/10 text-purple-600 dark:text-purple-400" 
                  title="Cargo o Puesto"
                  subtitle="Función principal en la sucursal"
                >
                  <input 
                    type="text" 
                    value={localRole} 
                    onChange={(e) => setLocalRole(e.target.value)}
                    onBlur={handleSaveRole}
                    className="w-full sm:w-44 bg-muted/30 border border-border/50 rounded-xl px-3 py-2 text-right text-sm font-bold text-foreground outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/30"
                    placeholder="Tu cargo"
                  />
                </SettingsRow>

                {/* Valor Hora */}
                <SettingsRow 
                  icon={DollarSign} 
                  iconColorClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                  title="Valor por Hora ($/hr)"
                  subtitle="Monto base para calcular tus horas de turno"
                >
                  <div className="flex items-center justify-end bg-muted/40 px-3 py-2 rounded-xl border border-border/50 w-full sm:w-auto">
                    <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">$</span>
                    <input 
                      type="number" 
                      value={localRate} 
                      onChange={(e) => setLocalRate(e.target.value)}
                      onBlur={handleSaveRate}
                      className="bg-transparent text-right text-sm font-black text-foreground outline-none w-20 ml-1"
                      placeholder="5000"
                    />
                  </div>
                </SettingsRow>

                {/* Cambiar Contraseña */}
                <SettingsRow 
                  icon={KeyRound} 
                  iconColorClass="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" 
                  title="Seguridad & Contraseña"
                  subtitle="Actualizar credenciales de inicio de sesión"
                  onClick={() => setShowChangePasswordModal(true)}
                />
              </div>
            </div>
          </div>

          {/* COLUMN 2: PREFERENCES & ACTIONS */}
          <div className="space-y-6">
            
            {/* PREFERENCIAS */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-[0.15em] text-muted-foreground/80 px-2" style={premiumFontStyle}>
                Preferencias de la App
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-border/40 rounded-[2.5rem] divide-y divide-border/30 shadow-sm overflow-hidden p-1.5 sm:p-2">
                
                {/* Theme Selector */}
                <div className="flex items-center justify-between p-4 sm:p-5 min-h-[4.25rem]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-sm shrink-0">
                      <SunMoon className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm sm:text-base font-bold tracking-tight text-foreground" style={premiumFontStyle}>
                        Aspecto Visual
                      </span>
                      <span className="text-[11px] text-muted-foreground font-medium mt-0.5">Alterna entre tema Claro y Oscuro</span>
                    </div>
                  </div>
                  <div className="scale-90 origin-right shrink-0">
                    <ThemeSwitcher />
                  </div>
                </div>

                {/* User Modules */}
                {!isAdmin && (
                  <div className="p-4 sm:p-5">
                    <UserProfileModules />
                  </div>
                )}
              </div>
            </div>

            {/* CERRAR SESIÓN / ACCIONES */}
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xs font-black uppercase tracking-[0.15em] text-red-500/80 px-2" style={premiumFontStyle}>
                Acciones de Cuenta
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-red-500/20 hover:border-red-500/40 rounded-[2.5rem] shadow-sm overflow-hidden p-1.5 sm:p-2 transition-colors">
                <SettingsRow 
                  icon={LogOut} 
                  iconColorClass="bg-red-500/10 text-red-500" 
                  title="Cerrar Sesión" 
                  subtitle="Salir de tu cuenta en este dispositivo"
                  isDestructive
                  onClick={() => setShowLogoutModal(true)} 
                />
              </div>
            </div>
          </div>

        </div>

        {/* MODAL DE CERRAR SESIÓN */}
        <ConfirmationModal
          isOpen={showLogoutModal}
          onClose={() => setShowLogoutModal(false)}
          onConfirm={handleLogout}
          title="¿Cerrar Sesión?"
          description="Tendrás que ingresar tus credenciales nuevamente para acceder a tu cuenta."
          confirmText="Cerrar Sesión"
          icon={LogOut}
          danger={true}
        />

        {/* MODAL DE CAMBIAR CONTRASEÑA */}
        <ChangePasswordModal 
          isOpenOverride={showChangePasswordModal} 
          onCloseOverride={() => setShowChangePasswordModal(false)} 
        />

      </div>
    </motion.div>
  );
}
