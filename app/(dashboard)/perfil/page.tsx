"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  DollarSign, 
  User, 
  Briefcase, 
  ChevronLeft, 
  Camera, 
  Settings, 
  TrendingUp,
  Clock,
  LogOut,
  Bell,
  SunMoon,
  ChevronRight,
  ShieldCheck,
  KeyRound
} from "lucide-react";
import { ChangePasswordModal } from "@/app/components/ChangePasswordModal";
import { useSettings } from "@/app/contexts/SettingsContext";
import { useToast } from "@/app/contexts/ToastContext";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { AdminProfileView } from "@/app/components/admin/AdminProfileView";
import { UserProfileModules } from "@/app/components/UserProfileModules";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";
import { logoutUser } from "@/lib/auth";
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
        "flex items-center justify-between p-5 min-h-[4.5rem] transition-colors group",
        onClick && "cursor-pointer hover:bg-muted/30 active:bg-muted/50"
      )}
    >
      <div className="flex items-center gap-4">
        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shadow-sm", iconColorClass)}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className={cn("text-base font-semibold tracking-tight", isDestructive ? "text-red-500" : "text-foreground")}>
            {title}
          </span>
          {subtitle && (
            <span className="text-xs text-muted-foreground font-medium mt-0.5">{subtitle}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 text-muted-foreground">
        {children}
        {onClick && !isDestructive && <ChevronRight className="w-5 h-5 opacity-30 group-hover:opacity-100 transition-opacity" />}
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

  // Hide nav when modal is open
  useEffect(() => {
    setIsNavHidden(showLogoutModal);
    return () => setIsNavHidden(false);
  }, [showLogoutModal, setIsNavHidden]);

  // Handle auto-save on blur
  const handleSaveName = () => {
    if (localName.trim() && localName !== userName) {
      setUserName(localName.trim());
      showToast("Nombre actualizado");
    }
  };
  const handleSaveRole = () => {
    if (localRole.trim() && localRole !== userRole) {
      setUserRole(localRole.trim());
      showToast("Cargo actualizado");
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
      router.push('/');
    } catch (error) {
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
      className="relative z-10 px-4 sm:px-6 lg:px-12 pt-[max(2.5rem,env(safe-area-inset-top))] pb-6"
    >
      <div className="max-w-2xl lg:max-w-5xl mx-auto space-y-8 lg:space-y-10">
        
        {/* iOS Large Title Header */}
        <header className="flex items-center justify-between pb-2">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter text-foreground" style={premiumFontStyle}>
            Perfil
          </h1>
        </header>

        {/* HERO SECTION - PROFILE AVATAR (AIRBNB STYLE) */}
        <section className="flex items-center justify-between bg-card p-6 rounded-[2rem] shadow-sm border border-border/40">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl lg:text-3xl font-black tracking-tight text-foreground" style={premiumFontStyle}>
              {localName || "Usuario"}
            </h2>
            <p className="text-sm font-medium text-muted-foreground">
              {localRole || "Configura tu puesto"}
            </p>
          </div>
          <div className="relative group cursor-pointer active:scale-95 transition-transform shrink-0">
            <div className="w-20 h-20 lg:w-24 lg:h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
              <span className="text-3xl font-black" style={premiumFontStyle}>
                {localName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-card text-foreground flex items-center justify-center shadow-md border border-border/50 group-hover:scale-110 transition-transform">
              <Camera className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </section>

        {/* GRID LAYOUT PARA ESCRITORIO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start">
          
          {/* COLUMNA 1 */}
          <div className="space-y-8 lg:space-y-10">
            {/* INFORMACIÓN PERSONAL */}
            <div className="space-y-3">
          <h3 className="text-sm font-bold tracking-tight text-foreground/80 px-2" style={premiumFontStyle}>
            Información
          </h3>
          <div className="bg-card border border-border/40 rounded-[2rem] divide-y divide-border/30 shadow-sm overflow-hidden">
            <SettingsRow icon={User} iconColorClass="bg-blue-500/10 text-blue-600 dark:text-blue-400" title="Nombre">
              <input 
                type="text" 
                value={localName} 
                onChange={(e) => setLocalName(e.target.value)}
                onBlur={handleSaveName}
                className="bg-transparent text-right text-base text-muted-foreground font-medium outline-none w-48 focus:text-foreground transition-colors"
                placeholder="Nombre"
              />
            </SettingsRow>
            
            <SettingsRow icon={Briefcase} iconColorClass="bg-purple-500/10 text-purple-600 dark:text-purple-400" title="Cargo">
              <input 
                type="text" 
                value={localRole} 
                onChange={(e) => setLocalRole(e.target.value)}
                onBlur={handleSaveRole}
                className="bg-transparent text-right text-base text-muted-foreground font-medium outline-none w-48 focus:text-foreground transition-colors"
                placeholder="Cargo"
              />
            </SettingsRow>

            <SettingsRow icon={DollarSign} iconColorClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" title="Pago por Hora">
              <div className="flex items-center justify-end bg-muted/30 px-4 py-2 rounded-2xl border border-border/50">
                <span className="text-foreground font-bold">$</span>
                <input 
                  type="number" 
                  value={localRate} 
                  onChange={(e) => setLocalRate(e.target.value)}
                  onBlur={handleSaveRate}
                  className="bg-transparent text-right text-base text-foreground font-black outline-none w-20 ml-1"
                  placeholder="0"
                />
              </div>
            </SettingsRow>

            <SettingsRow 
              icon={KeyRound} 
              iconColorClass="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" 
              title="Cambiar Contraseña" 
              onClick={() => setShowChangePasswordModal(true)}
            />
          </div>
            </div>
          </div>

          {/* AJUSTES & NOTIFICACIONES (Movido a columna 1) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold tracking-tight text-foreground/80 px-2" style={premiumFontStyle}>
              Preferencias
            </h3>
            <div className="bg-card border border-border/40 rounded-[2rem] divide-y divide-border/30 shadow-sm overflow-hidden flex flex-col">
              
              <div className="flex items-center justify-between p-5 min-h-[4.5rem]">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-sm">
                    <SunMoon className="w-5 h-5" />
                  </div>
                  <span className="text-base font-semibold tracking-tight text-foreground">Aspecto Visual</span>
                </div>
                <div className="scale-90 origin-right">
                  <ThemeSwitcher />
                </div>
              </div>

              {!isAdmin && <UserProfileModules />}
            </div>
          </div>
        </div>

        {/* COLUMNA 2 */}
        <div className="space-y-8 lg:space-y-10">
          {/* ESTADÍSTICAS */}
          <div className="space-y-3">
          <h3 className="text-sm font-bold tracking-tight text-foreground/80 px-2" style={premiumFontStyle}>
            Resumen Histórico
          </h3>
          <div className="bg-card border border-border/40 rounded-[2rem] divide-y divide-border/30 shadow-sm overflow-hidden">
            <SettingsRow icon={TrendingUp} iconColorClass="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" title="Total Recaudado">
              <span className="text-base font-bold">${totalEarnings.toLocaleString('es-CL')}</span>
            </SettingsRow>
                    <SettingsRow icon={Clock} iconColorClass="bg-sky-500/10 text-sky-600 dark:text-sky-400" title="Horas Trabajadas">
              <span className="text-base font-bold">{Math.round(totalHours)}h</span>
            </SettingsRow>

            <SettingsRow icon={ShieldCheck} iconColorClass="bg-rose-500/10 text-rose-600 dark:text-rose-400" title="Días Registrados">
              <span className="text-base font-bold">{Object.keys(shiftsData).length}</span>
            </SettingsRow>
          </div>
          </div>

          {/* ACCIONES DE CUENTA */}
          <div className="pt-2">
            <div className="bg-card border border-red-500/20 rounded-[2rem] shadow-sm overflow-hidden hover:bg-red-500/5 transition-colors">
              <SettingsRow 
                icon={LogOut} 
                iconColorClass="bg-red-500/10 text-red-500" 
                title="Cerrar Sesión" 
                isDestructive
                onClick={() => setShowLogoutModal(true)} 
              />
            </div>
          </div>
        </div>

        <p className="text-xs text-center text-muted-foreground/40 mt-10 font-medium">Tuki App v1.0.0</p>
        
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

        {/* MODAL DE CAMBIAR CONTRASEÑA VOLUNTARIO */}
        <ChangePasswordModal 
          isOpenOverride={showChangePasswordModal} 
          onCloseOverride={() => setShowChangePasswordModal(false)} 
        />
      </div>
    </motion.div>
  );
}
