"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  DollarSign, 
  Save, 
  User, 
  Briefcase, 
  ChevronLeft, 
  Camera, 
  Settings, 
  Check,
  TrendingUp,
  Clock,
  LogOut,
  Bell
} from "lucide-react";
import { useSettings } from "@/app/contexts/SettingsContext";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { NotificationControls } from "@/app/components/NotificationControls";
import { AdminProfileView } from "@/app/components/admin/AdminProfileView";
import { UserProfileModules } from "@/app/components/UserProfileModules";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export default function PerfilPage() {
  const { hourlyRate, setHourlyRate, userName, setUserName, userRole, setUserRole, shiftsData } = useSettings();
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const [localRate, setLocalRate] = useState(() => hourlyRate.toString());
  const [localName, setLocalName] = useState(() => userName);
  const [localRole, setLocalRole] = useState(() => userRole);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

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

  const handleSave = () => {
    const parsed = parseInt(localRate, 10);
    if (!isNaN(parsed) && parsed > 0) setHourlyRate(parsed);
    if (localName.trim()) setUserName(localName.trim());
    if (localRole.trim()) setUserRole(localRole.trim());
    
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="relative z-10 w-full min-h-screen pb-10"
      style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
    >
      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 space-y-8">
        
        {/* HEADER & NAV */}
        <div className="flex items-center justify-between">
          <Link 
            href="/dashboard"
            className="w-12 h-12 rounded-full bg-card/40 backdrop-blur-xl border border-border/40 flex items-center justify-center shadow-sm active:scale-90 transition-transform"
          >
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <div className="flex items-center gap-3">
            <button className="w-12 h-12 rounded-full bg-card/40 backdrop-blur-xl border border-border/40 flex items-center justify-center text-muted-foreground"><Bell className="w-5 h-5" /></button>
            <button className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500" onClick={() => router.push('/')}><LogOut className="w-5 h-5" /></button>
          </div>
        </div>

        {/* HERO SECTION - PROFILE AVATAR */}
        <section className="flex flex-col items-center text-center space-y-4">
          <div className="relative group">
            <div className="w-32 h-32 lg:w-40 lg:h-40 rounded-[3.5rem] bg-gradient-to-tr from-primary to-secondary p-1 shadow-2xl shadow-primary/20 transition-transform group-hover:scale-105 duration-500">
              <div className="w-full h-full rounded-[3.3rem] bg-card flex items-center justify-center overflow-hidden">
                <span className="text-4xl lg:text-5xl font-black text-foreground" style={premiumFontStyle}>{localName.charAt(0).toUpperCase()}</span>
              </div>
            </div>
            <button className="absolute bottom-1 right-1 w-10 h-10 rounded-2xl bg-foreground text-background flex items-center justify-center shadow-xl border-4 border-[#fafafa] dark:border-[#080808] active:scale-90 transition-transform">
              <Camera className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl lg:text-5xl font-black tracking-tighter text-foreground" style={premiumFontStyle}>{localName || "Tu Nombre"}</h1>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/60">{localRole || "Puesto de Trabajo"}</p>
          </div>
        </section>

        {/* BENTO GRID CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          
          {/* PERSONAL INFO CARD */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="lg:col-span-7 bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-8"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><User className="w-6 h-6" /></div>
              <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Información Personal</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Nombre de Usuario</label>
                <div className="relative group">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                  <input 
                    type="text" 
                    value={localName} 
                    onChange={(e) => setLocalName(e.target.value)}
                    className="w-full bg-muted/20 border-none rounded-3xl pl-14 pr-6 py-5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/20"
                    placeholder="Tu nombre aquí"
                    style={premiumFontStyle}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 ml-1">Cargo Actual</label>
                <div className="relative group">
                  <Briefcase className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                  <input 
                    type="text" 
                    value={localRole} 
                    onChange={(e) => setLocalRole(e.target.value)}
                    className="w-full bg-muted/20 border-none rounded-3xl pl-14 pr-6 py-5 text-lg font-black outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/20"
                    placeholder="Ej: Cajera Senior"
                    style={premiumFontStyle}
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* FINANCES CARD */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="lg:col-span-5 bg-foreground text-background rounded-[2.5rem] p-6 lg:p-10 flex flex-col justify-between overflow-hidden relative"
          >
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4 text-background/60">
                <div className="w-12 h-12 rounded-2xl bg-background/10 flex items-center justify-center text-background"><DollarSign className="w-6 h-6" /></div>
                <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Tarifa Base</h2>
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Pago por Hora (CLP)</label>
                <div className="flex items-end gap-2">
                  <span className="text-4xl lg:text-5xl font-black tracking-tighter" style={premiumFontStyle}>$</span>
                  <input 
                    type="number" 
                    value={localRate} 
                    onChange={(e) => setLocalRate(e.target.value)}
                    className="bg-transparent border-none p-0 text-4xl lg:text-6xl font-black outline-none w-full tracking-tighter"
                    style={premiumFontStyle}
                  />
                </div>
              </div>
            </div>
            
            <motion.button 
              onClick={handleSave}
              className={cn(
                "relative z-10 w-full h-16 rounded-3xl font-black text-sm flex items-center justify-center gap-3 mt-12 transition-all active:scale-95",
                saved ? "bg-green-500 text-white shadow-lg shadow-green-500/20" : "bg-background text-foreground shadow-xl"
              )}
            >
              {saved ? <Check className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              {saved ? "Guardado" : "Actualizar"}
            </motion.button>

            <DollarSign className="absolute -right-10 -bottom-10 w-48 h-48 opacity-10 rotate-12 pointer-events-none" />
          </motion.div>

          {/* STATS QUICK VIEW */}
          <div className="lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-green-500/10 text-green-500 rounded-2xl mb-3"><TrendingUp className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Total Ganado</p>
              <p className="text-xl font-black" style={premiumFontStyle}>${totalEarnings.toLocaleString('es-CL')}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-blue-500/10 text-blue-500 rounded-2xl mb-3"><Clock className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Horas Totales</p>
              <p className="text-xl font-black" style={premiumFontStyle}>{Math.round(totalHours)}h</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-purple-500/10 text-purple-500 rounded-2xl mb-3"><Settings className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Días Registrados</p>
              <p className="text-xl font-black" style={premiumFontStyle}>{Object.keys(shiftsData).length}</p>
            </div>
            <div className="bg-card/20 backdrop-blur-xl border border-border/40 rounded-[2rem] p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl mb-3"><Check className="w-5 h-5" /></div>
              <p className="text-[10px] font-black uppercase text-muted-foreground/40 mb-1">Estado</p>
              <p className="text-xl font-black text-green-500" style={premiumFontStyle}>Activo</p>
            </div>
          </div>

          <div className="lg:col-span-12">
            <UserProfileModules />
          </div>

          <NotificationControls />

        </div>

      </div>
    </motion.div>
  );
}
