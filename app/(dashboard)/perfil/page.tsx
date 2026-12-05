"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  DollarSign, 
  User, 
  Briefcase, 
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
        "group flex min-h-[3.5rem] sm:min-h-[3.75rem] items-center justify-between gap-2 rounded-xl px-2 py-2.5 transition-all sm:rounded-2xl sm:px-3 sm:py-3",
        onClick && "cursor-pointer hover:bg-muted/30 active:scale-[0.995] active:bg-muted/50"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <div className={cn("flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-xl shadow-sm sm:rounded-2xl", iconColorClass)}>
          <Icon className="size-4 sm:size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <span className={cn("block truncate text-[13px] font-bold tracking-tight sm:text-sm", isDestructive ? "text-red-500" : "text-foreground")} style={premiumFontStyle}>
            {title}
          </span>
          {subtitle && (
            <span className="mt-0.5 hidden truncate text-[10px] font-medium text-muted-foreground min-[360px]:block sm:text-[11px]">{subtitle}</span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1">
        {children}
        {onClick && !isDestructive && (
          <ChevronRight className="size-4 opacity-35 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 sm:size-5" />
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
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-7">
        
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
        <section className="relative overflow-hidden rounded-[1.75rem] border border-border/50 bg-card/80 p-4 shadow-sm backdrop-blur-2xl sm:rounded-[2.25rem] sm:p-7">
          {/* Background Ambient Glow */}
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-indigo-500/15 blur-3xl rounded-full pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-purple-500/15 blur-3xl rounded-full pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
              {/* Avatar Circle */}
              <div className="relative shrink-0">
                <div className="size-16 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-[2px] shadow-xl shadow-indigo-500/20 sm:size-20">
                  <div className="size-full rounded-full bg-card flex items-center justify-center text-foreground">
                    <span className="text-2xl sm:text-3xl font-black tracking-tight" style={premiumFontStyle}>
                      {(localName || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                {/* Status Dot */}
                <div className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full bg-emerald-500 border-2 border-card shadow-sm" title="En línea" />
              </div>

              {/* Identity info */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="max-w-full truncate text-xl sm:text-2xl font-black tracking-tight text-foreground" style={premiumFontStyle}>
                    {localName || "Usuario"}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                    {localRole || "Cajera"}
                  </span>
                </div>

                {userEmail && (
                  <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] sm:text-xs font-medium text-muted-foreground">
                    <Mail className="size-3.5 shrink-0 opacity-60" />
                    <span className="truncate">{userEmail}</span>
                  </p>
                )}

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-bold text-muted-foreground/70">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> Sesión activa
                  </span>
                  <span className="text-muted-foreground/30">•</span>
                  <span>Tuki v1.0</span>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid shrink-0 grid-cols-3 divide-x divide-border/40 rounded-2xl border border-border/30 bg-muted/15 py-2.5 sm:w-[330px]">
              <div className="flex min-w-0 flex-col items-center px-2">
                <span className="flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-muted-foreground/60">
                  <Clock className="size-3 text-sky-500" /> Horas
                </span>
                <span className="mt-0.5 max-w-full truncate text-sm sm:text-base font-black text-foreground" style={premiumFontStyle}>
                  {Math.round(totalHours)}h
                </span>
              </div>

              <div className="flex min-w-0 flex-col items-center px-2">
                <span className="flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-muted-foreground/60">
                  <TrendingUp className="size-3 text-emerald-500" /> Total
                </span>
                <span className="mt-0.5 max-w-full truncate text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400" style={premiumFontStyle}>
                  ${totalEarnings.toLocaleString('es-CL')}
                </span>
              </div>

              <div className="flex min-w-0 flex-col items-center px-2">
                <span className="flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-muted-foreground/60">
                  <ShieldCheck className="size-3 text-indigo-500" /> Turnos
                </span>
                <span className="mt-0.5 max-w-full truncate text-sm sm:text-base font-black text-foreground" style={premiumFontStyle}>
                  {Object.keys(shiftsData).length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* MAIN SETTINGS GRID */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-6">
          
          {/* COLUMN 1: IDENTITY & COMPENSATION */}
          <div className="space-y-5">
            
            {/* INFORMACIÓN DE CUENTA */}
            <div className="space-y-2">
              <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.15em] text-muted-foreground/70 px-2" style={premiumFontStyle}>
                Información Personal
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-border/40 rounded-[1.75rem] sm:rounded-[2rem] divide-y divide-border/30 shadow-sm overflow-hidden p-1.5 sm:p-2">
                
                {/* Nombre */}
                <SettingsRow 
                  icon={User} 
                  iconColorClass="bg-blue-500/10 text-blue-600 dark:text-blue-400" 
                  title="Nombre Completo"
                  subtitle="Visible en turnos y reportes"
                >
                  <input 
                    type="text" 
                    value={localName} 
                    onChange={(e) => setLocalName(e.target.value)}
                    onBlur={handleSaveName}
                    aria-label="Nombre completo"
                    className="w-24 min-[360px]:w-[7.5rem] sm:w-48 rounded-lg sm:rounded-xl bg-muted/35 border border-border/40 px-2.5 py-1.5 text-right text-[13px] sm:text-sm font-bold text-foreground outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-muted-foreground/30"
                    placeholder="Tu nombre"
                  />
                </SettingsRow>
                
                {/* Cargo */}
                <SettingsRow 
                  icon={Briefcase} 
                  iconColorClass="bg-purple-500/10 text-purple-600 dark:text-purple-400" 
                  title="Cargo o Puesto"
                  subtitle="Función en la sucursal"
                >
                  <input 
                    type="text" 
                    value={localRole} 
                    onChange={(e) => setLocalRole(e.target.value)}
                    onBlur={handleSaveRole}
                    aria-label="Cargo o puesto"
                    className="w-24 min-[360px]:w-[7.5rem] sm:w-48 rounded-lg sm:rounded-xl bg-muted/35 border border-border/40 px-2.5 py-1.5 text-right text-[13px] sm:text-sm font-bold text-foreground outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-muted-foreground/30"
                    placeholder="Tu cargo"
                  />
                </SettingsRow>

                {/* Valor Hora */}
                <SettingsRow 
                  icon={DollarSign} 
                  iconColorClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                  title="Valor por Hora"
                  subtitle="Base para tus turnos"
                >
                  <div className="flex w-24 min-[360px]:w-[7.5rem] sm:w-32 items-center justify-end rounded-lg sm:rounded-xl bg-muted/35 border border-border/40 px-2.5 py-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 font-black text-[13px] sm:text-sm">$</span>
                    <input 
                      type="number" 
                      value={localRate} 
                      onChange={(e) => setLocalRate(e.target.value)}
                      onBlur={handleSaveRate}
                      aria-label="Valor por hora"
                      inputMode="numeric"
                      className="w-full min-w-0 bg-transparent text-right text-[13px] sm:text-sm font-black text-foreground outline-none ml-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      placeholder="5000"
                    />
                  </div>
                </SettingsRow>

                {/* Cambiar Contraseña */}
                <SettingsRow 
                  icon={KeyRound} 
                  iconColorClass="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" 
                  title="Seguridad & Contraseña"
                  subtitle="Actualiza tu contraseña"
                  onClick={() => setShowChangePasswordModal(true)}
                />
              </div>
            </div>
          </div>

          {/* COLUMN 2: PREFERENCES & ACTIONS */}
          <div className="space-y-5">
            
            {/* PREFERENCIAS */}
            <div className="space-y-2">
              <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.15em] text-muted-foreground/70 px-2" style={premiumFontStyle}>
                Preferencias de la App
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-border/40 rounded-[1.75rem] sm:rounded-[2rem] divide-y divide-border/30 shadow-sm overflow-hidden p-1.5 sm:p-2">
                
                {/* Theme Selector */}
                <SettingsRow
                  icon={SunMoon}
                  iconColorClass="bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  title="Aspecto Visual"
                  subtitle="Tema claro u oscuro"
                >
                  <div className="scale-90 origin-right shrink-0">
                    <ThemeSwitcher />
                  </div>
                </SettingsRow>

                {/* User Modules */}
                {!isAdmin && <UserProfileModules />}
              </div>
            </div>

            {/* CERRAR SESIÓN / ACCIONES */}
            <div className="space-y-2">
              <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.15em] text-red-500/80 px-2" style={premiumFontStyle}>
                Acciones de Cuenta
              </h3>
              
              <div className="bg-card/70 backdrop-blur-xl border border-red-500/20 hover:border-red-500/40 rounded-[1.75rem] sm:rounded-[2rem] shadow-sm overflow-hidden p-1.5 sm:p-2 transition-colors">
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
