"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  DollarSign,
  ChevronRight,
  MoreVertical,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  Target,
  TrendingUp,
  History,
  Briefcase,
  AlertCircle,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

import { useSettings, type ShiftData } from "@/app/contexts/SettingsContext";
import { AdminDashboardView } from "@/app/components/admin/AdminDashboardView";

const DIES_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

type StatType = "next_shift" | "progress" | "earnings";

type StatItem = {
  type: StatType;
  label: string;
  value: string;
  subValue?: string;
  icon: React.ReactNode;
  trend?: { value: string; isPositive: boolean };
  progress?: number;
  color: string;
  bg: string;
};

type UpcomingShift = {
  id: string;
  role: string;
  location: string;
  date: string;
  time: string;
  duration: string;
  status: "En curso" | "Próximo";
};

type RecentActivityItem = {
  id: number;
  text: string;
  time: string;
};

// --- COMPONENTS ---
const ProgressRing = ({ progress, color, size = 12 }: { progress: number; color: string; size?: number }) => {
  const radius = size === 12 ? 14 : 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const viewBoxSize = (radius + 8) * 2;

  return (
    <div className={cn("relative flex items-center justify-center", size === 12 ? "w-10 h-10" : "w-32 h-32")}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}>
        <circle cx={viewBoxSize / 2} cy={viewBoxSize / 2} r={radius} fill="transparent" stroke="currentColor" strokeWidth={size === 12 ? "4" : "8"} className="text-muted/10" />
        <motion.circle
          cx={viewBoxSize / 2} cy={viewBoxSize / 2} r={radius} fill="transparent" stroke="currentColor" strokeWidth={size === 12 ? "4" : "8"}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={color}
        />
      </svg>
      <div className={cn("absolute inset-0 flex flex-col items-center justify-center font-black", size === 12 ? "text-[8px]" : "text-xl")} style={premiumFontStyle}>
        {Math.round(progress)}%
        {size !== 12 && <span className="text-[10px] font-bold text-muted-foreground uppercase" style={premiumFontStyle}>Meta</span>}
      </div>
    </div>
  );
};

const StatCard = ({ stat, index, onClick, className, isCompact = false }: { stat: StatItem; index: number; onClick: () => void; className?: string; isCompact?: boolean }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      onClick={onClick}
      className={cn("relative group cursor-pointer active:scale-[0.98] transition-transform", className)}
    >
      {/* Ambient Glow that spills out */}
      <div className={cn("absolute -inset-3 blur-3xl opacity-0 group-hover:opacity-20 transition-all duration-700 rounded-[3rem]", stat.bg)} />

      <div className="bg-card/80 backdrop-blur-xl border border-border/60 rounded-[2rem] p-4 relative overflow-hidden h-full group-hover:bg-card transition-all shadow-sm">
        <div className="flex flex-col h-full relative z-10">
          <div className="flex justify-between items-start mb-2">
            <div className={cn("p-2 rounded-xl relative overflow-hidden", stat.bg, stat.color)}>
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              {React.cloneElement(stat.icon as React.ReactElement<{ className?: string }>, { className: "w-4 h-4 sm:w-5 sm:h-5 relative z-10" })}
            </div>
            {stat.type === 'progress' && (
              <div className="relative">
                <div className={cn("absolute inset-0 blur-xl opacity-20", stat.color.replace('text-', 'bg-'))} />
                <ProgressRing progress={stat.progress || 0} color={stat.color} />
              </div>
            )}
            {stat.type === 'earnings' && stat.trend && (
              <div
                className={cn("flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full relative overflow-hidden", stat.trend.isPositive ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500")}
                style={premiumFontStyle}
              >
                <div className="absolute inset-0 bg-current opacity-5 animate-pulse" />
                {stat.trend.isPositive ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                {stat.trend.value}
              </div>
            )}
          </div>

          <div className="mt-auto">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/70 mb-0.5" style={premiumFontStyle}>{stat.label}</p>
            <h3 className={cn("font-black tracking-tighter text-foreground leading-tight truncate", isCompact ? "text-lg" : "text-xl sm:text-2xl")} style={premiumFontStyle}>
              {stat.value}
            </h3>
            {stat.subValue && !isCompact && <p className="text-[9px] font-bold text-muted-foreground truncate" style={premiumFontStyle}>{stat.subValue}</p>}
          </div>
        </div>
        <div className={cn("absolute -right-6 -bottom-6 w-16 h-16 bg-gradient-to-br blur-2xl opacity-25 group-hover:opacity-40 transition-opacity duration-500", stat.bg)} />
      </div>
    </motion.div>
  );
};

const ImmersiveModal = ({ isOpen, onClose, title, subtitle, icon, children }: { isOpen: boolean; onClose: () => void; title: string; subtitle: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end lg:items-center lg:justify-center bg-black/80 backdrop-blur-md p-0 lg:p-6">
        <motion.div initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%", scale: 1 }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="w-full h-[95dvh] lg:h-auto lg:max-w-2xl bg-[#f8f9fa] dark:bg-[#0f0f0f] rounded-t-[3.5rem] lg:rounded-[3rem] flex flex-col shadow-2xl overflow-hidden">
          <div className="p-6 flex items-center justify-between border-b border-border/10">
            <button onClick={onClose} className="w-12 h-12 rounded-full bg-muted/20 flex items-center justify-center shadow-sm active:scale-90 transition-transform"><ChevronLeft className="w-6 h-6" /></button>
            <div className="text-center">
              <h2 className="text-lg font-black tracking-tight" style={premiumFontStyle}>{title}</h2>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{subtitle}</p>
            </div>
            <div className="w-12 h-12 rounded-full bg-muted/20 flex items-center justify-center shadow-sm">{icon}</div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-20">
            {children}
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const ShiftCard = ({ shift, index }: { shift: UpcomingShift; index: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.3 + index * 0.1, duration: 0.4, ease: "easeOut" }}
    className="flex items-center justify-between gap-3 p-3.5 rounded-[1.5rem] bg-muted/50 hover:bg-muted/70 border border-transparent hover:border-border/40 transition-all cursor-pointer group"
  >
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex flex-col items-center justify-center w-10 h-10 rounded-xl bg-card border border-border/50 shadow-sm group-hover:scale-105 transition-transform shrink-0">
        <span className="text-[8px] font-black text-muted-foreground uppercase">{shift.date === 'Hoy' ? 'HOY' : shift.date.split(' ')[0]}</span>
        <span className="text-xs font-black text-foreground leading-none mt-0.5">{shift.date === 'Hoy' ? new Date().getDate() : shift.date.split(' ')[1]}</span>
      </div>
      <div className="min-w-0">
        <h4 className="text-sm font-black text-foreground truncate">{shift.role}</h4>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">
          <span className="flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> {shift.time}</span>
          <span>•</span>
          <span className="truncate">{shift.location}</span>
        </div>
      </div>
    </div>
    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all" />
  </motion.div>
);

export default function Dashboard() {
  const { shiftsData, userName, userRole, setIsNavHidden, hourlyRate, isHydrated } = useSettings();
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const [activeStat, setActiveStat] = useState<StatType | null>(null);
  const [dashboardReady, setDashboardReady] = useState(false);

  // Hide mobile nav when any stat modal is open
  React.useEffect(() => {
    setIsNavHidden(activeStat !== null);
    return () => setIsNavHidden(false); // Cleanup on unmount just in case
  }, [activeStat, setIsNavHidden]);

  React.useEffect(() => {
    if (isHydrated && !dashboardReady) {
      const timer = setTimeout(() => {
        setDashboardReady(true);
      }, 600);
      return () => clearTimeout(timer);
    }
    if (!isHydrated && dashboardReady) {
      setDashboardReady(false); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [isHydrated, dashboardReady]);

  const { stats, upcomingShifts, recentActivity, greeting, monthHours, monthEarnings, lastMonthEarnings, topShifts, longestShift, averageHours } = React.useMemo(() => {
    if (!dashboardReady) {
      return {
        stats: [] as StatItem[],
        upcomingShifts: [] as UpcomingShift[],
        recentActivity: [] as RecentActivityItem[],
        greeting: "",
        monthHours: 0,
        monthEarnings: 0,
        lastMonthEarnings: 0,
        topShifts: [] as (ShiftData & { durationHours: number })[],
        longestShift: null as (ShiftData & { durationHours: number }) | null,
        averageHours: 0,
      };
    }
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const lastMonth = new Date(today); lastMonth.setMonth(lastMonth.getMonth() - 1);
    const lastMonthPrefix = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;

    const hour = today.getHours();
    let greeting = "Buenas Noches";
    if (hour >= 5 && hour < 12) greeting = "Buenos Días";
    else if (hour >= 12 && hour < 19) greeting = "Buenas Tardes";

    const allShifts: ShiftData[] = Object.values(shiftsData).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    let monthEarnings = 0, lastMonthEarnings = 0, monthHours = 0;
    const upcoming: UpcomingShift[] = [];
    const currentMonthShifts: (ShiftData & { durationHours: number })[] = [];

    const pastShifts = allShifts.filter(s => s.dateStr < todayStr).reverse().slice(0, 3);
    const recentActivityList: RecentActivityItem[] = pastShifts.map((s, i) => {
      const d = new Date(s.dateStr + "T00:00:00");
      return { id: i, text: `Turno de ${s.role} completado. Ganancia: $${s.earnings.toLocaleString('es-CL')}`, time: `${DIES_CORTOS[d.getDay()]} ${d.getDate()}` };
    });

    allShifts.forEach(shift => {
      if (shift.dateStr.startsWith(currentMonthPrefix)) {
        monthEarnings += shift.earnings;
        const [sh, sm] = shift.startTime.split(':').map(Number);
        const [eh, em] = shift.endTime.split(':').map(Number);
        let diff = (eh + em / 60) - (sh + sm / 60);
        if (diff < 0) diff += 24;
        monthHours += diff;
        currentMonthShifts.push({ ...shift, durationHours: diff });
      }
      if (shift.dateStr.startsWith(lastMonthPrefix)) lastMonthEarnings += shift.earnings;
      if (shift.dateStr >= todayStr && upcoming.length < 10) {
        const d = new Date(shift.dateStr + "T00:00:00");
        const isToday = shift.dateStr === todayStr;
        const [sh, sm] = shift.startTime.split(':').map(Number);
        const [eh, em] = shift.endTime.split(':').map(Number);
        let diff = (eh + em / 60) - (sh + sm / 60);
        if (diff < 0) diff += 24;
        upcoming.push({ id: shift.dateStr, role: shift.role, location: shift.location, date: isToday ? "Hoy" : `${DIES_CORTOS[d.getDay()]} ${d.getDate()}`, time: `${shift.startTime} - ${shift.endTime}`, duration: `${diff}h`, status: isToday ? "En curso" : "Próximo" });
      }
    });

    const nextShift = upcoming[0];
    const earningsTrend = lastMonthEarnings > 0 ? Math.round(((monthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100) : 0;

    const statsData: StatItem[] = [
      { type: "next_shift", label: "Próximo Turno", value: nextShift ? nextShift.role : "Sin turnos", subValue: nextShift ? `${nextShift.date} · ${nextShift.time}` : "Planifica tu semana", icon: <Calendar />, color: "text-blue-500", bg: "bg-blue-500/10" },
      { type: "progress", label: "Horas Mes", value: `${Math.round(monthHours)}h`, subValue: "Meta: 160h", progress: Math.min((monthHours / 160) * 100, 100), icon: <Clock />, color: "text-purple-500", bg: "bg-purple-500/10" },
      { type: "earnings", label: "Ganancias", value: `$${monthEarnings.toLocaleString('es-CL')}`, trend: { value: `${Math.abs(earningsTrend)}%`, isPositive: earningsTrend >= 0 }, icon: <DollarSign />, color: "text-green-500", bg: "bg-green-500/10" },
    ];

    if (recentActivityList.length === 0) {
      recentActivityList.push({ id: 99, text: "Bienvenido a Tuki, comienza a registrar tus turnos.", time: "Ahora" });
    }

    const topShifts = [...currentMonthShifts].sort((a, b) => b.earnings - a.earnings).slice(0, 3);
    const longestShift = currentMonthShifts.length > 0 ? [...currentMonthShifts].sort((a, b) => b.durationHours - a.durationHours)[0] : null;
    const averageHours = currentMonthShifts.length > 0 ? monthHours / currentMonthShifts.length : 0;

    return {
      stats: statsData,
      upcomingShifts: upcoming,
      recentActivity: recentActivityList,
      greeting,
      monthHours,
      monthEarnings,
      lastMonthEarnings,
      topShifts,
      longestShift,
      averageHours
    };
  }, [shiftsData, dashboardReady]);

  if (!dashboardReady) {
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
              Cargando tu espacio...
            </motion.p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (isAdmin) {
    return <AdminDashboardView userName={userName} userRole={userRole} />;
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 px-3.5 sm:p-6 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="max-w-[390px] sm:max-w-5xl mx-auto space-y-5 sm:space-y-8 lg:space-y-12">

          {/* HEADER — NO CARD ON MOBILE, CLEAN & BOLD */}
          <motion.header
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
            className="relative overflow-visible flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-8"
          >
            <div className="flex items-start justify-between w-full md:w-auto pl-1 sm:pl-0">
              <div className="flex-1 relative z-10">
                <h2 className="text-sm sm:text-sm font-medium text-muted-foreground mb-1.5">{greeting},</h2>
                <h1 className="text-[38px] sm:text-5xl lg:text-6xl font-black tracking-tighter text-foreground leading-[0.9]" style={premiumFontStyle}>{userName}!</h1>
                <p className="text-[11px] sm:text-xs font-bold text-primary bg-primary/15 w-fit px-3 py-1 rounded-full uppercase tracking-wider mt-3.5">{userRole}</p>
              </div>

              {/* Mobile Profile Avatar */}
              <Link
                href="/perfil"
                className="md:hidden z-20 active:scale-90 transition-transform mt-1"
              >
                <div className="h-11 w-11 rounded-full bg-gradient-to-tr from-primary to-secondary p-[2px] shadow-lg shadow-primary/20">
                  <div className="h-full w-full rounded-full bg-card flex items-center justify-center">
                    <span className="text-sm font-black text-foreground" style={premiumFontStyle}>
                      {userName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="hidden md:flex items-center gap-3 sm:gap-4 relative z-10">
              <Link href="/perfil" className="h-11 w-11 sm:h-12 sm:w-12 lg:h-14 lg:w-14 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5 cursor-pointer hover:scale-105 transition-transform block shrink-0">
                <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
                  <span className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground" style={premiumFontStyle}>{userName.charAt(0).toUpperCase()}</span>
                </div>
              </Link>
            </div>
          </motion.header>

          <AnimatePresence mode="wait">
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 sm:space-y-8 lg:space-y-12"
            >
              {/* BENTO STATS GRID */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <StatCard stat={stats[0]} index={0} onClick={() => setActiveStat("next_shift")} className="col-span-2 md:col-span-1" />
                <StatCard stat={stats[1]} index={1} onClick={() => setActiveStat("progress")} className="col-span-1" isCompact />
                <StatCard stat={stats[2]} index={2} onClick={() => setActiveStat("earnings")} className="col-span-1" isCompact />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg min-[390px]:text-xl sm:text-2xl tracking-tight text-foreground" style={premiumFontStyle}>Tu Horario</h3>
                    <Link href="/horario" className="text-xs sm:text-sm font-black uppercase tracking-widest text-primary">Ver Todo</Link>
                  </div>
                  <div className="bg-card/70 backdrop-blur-xl border border-border/60 rounded-2xl sm:rounded-3xl p-2 flex flex-col gap-2">
                    {upcomingShifts.length > 0 ? upcomingShifts.slice(0, 4).map((shift, index) => (
                      <Link key={shift.id} href="/horario"><ShiftCard shift={shift} index={index} /></Link>
                    )) : <div className="p-8 text-center text-muted-foreground border border-dashed border-border/50 rounded-2xl mx-2 my-2">No hay turnos registrados.</div>}
                  </div>
                </div>

                <div className="space-y-4 sm:space-y-6">
                  <h3 className="text-lg min-[390px]:text-xl sm:text-2xl tracking-tight text-foreground" style={premiumFontStyle}>Actividad</h3>
                  <div className="bg-card/70 backdrop-blur-xl border border-border/60 rounded-2xl sm:rounded-3xl p-4 sm:p-6">
                    <div className="relative border-l border-border/50 ml-2 sm:ml-3 space-y-4 sm:space-y-6">
                      {recentActivity.map((activity, index) => (
                        <motion.div key={activity.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + index * 0.1 }} className="relative pl-5 sm:pl-6">
                          <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                          <p className="text-xs sm:text-sm text-foreground/90 leading-tight">{activity.text}</p>
                          <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold">{activity.time}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* IMMERSIVE VIEWS */}
      <ImmersiveModal isOpen={activeStat === 'next_shift'} onClose={() => setActiveStat(null)} title="Próximo Turno" subtitle="Detalle de jornada" icon={<Calendar className="w-5 h-5 text-blue-500" />}>
        {upcomingShifts[0] ? (
          <div className="space-y-6">
            <div className="bg-blue-500/5 border border-blue-500/10 rounded-[3rem] p-10 text-center relative overflow-hidden">
              <div className="w-20 h-20 bg-blue-500 text-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-blue-500/30 ring-8 ring-blue-500/5"><Briefcase className="w-10 h-10" /></div>
              <h3 className="text-3xl font-black mb-1" style={premiumFontStyle}>{upcomingShifts[0].role}</h3>
              <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">{upcomingShifts[0].date} · {upcomingShifts[0].time}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card border border-border/40 rounded-[2rem] p-6 text-center"><p className="text-[9px] font-black uppercase text-muted-foreground/50 mb-1">Duración</p><p className="text-xl font-black">{upcomingShifts[0].duration}</p></div>
              <div className="bg-card border border-border/40 rounded-[2rem] p-6 text-center"><p className="text-[9px] font-black uppercase text-muted-foreground/50 mb-1">Lugar</p><p className="text-xl font-black truncate">{upcomingShifts[0].location}</p></div>
            </div>
            <Link href="/horario" className="w-full h-16 bg-foreground text-background rounded-3xl font-black text-sm flex items-center justify-center gap-3 mt-4 shadow-xl">Ver Calendario <ArrowRight className="w-5 h-5" /></Link>
          </div>
        ) : <div className="text-center py-20 opacity-30 font-black uppercase text-xs">Sin turnos</div>}
      </ImmersiveModal>

      <ImmersiveModal isOpen={activeStat === 'progress'} onClose={() => setActiveStat(null)} title="Meta Mensual" subtitle="Progreso de Horas" icon={<Target className="w-5 h-5 text-purple-500" />}>
        <div className="space-y-6 py-2">
          <div className="flex flex-col items-center">
            <ProgressRing progress={Math.min((monthHours / 160) * 100, 100)} color="text-purple-500" size={32} />
            <div className="text-center mt-6">
              <h3 className="text-5xl font-black tracking-tighter" style={premiumFontStyle}>
                {Math.round(monthHours)} <span className="text-xl text-muted-foreground font-medium">/ 160h</span>
              </h3>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-2">Acumuladas en {MESES_ES[new Date().getMonth()]}</p>
            </div>
            {monthHours < 160 && (
              <div className="mt-4 text-xs font-bold text-purple-500 bg-purple-500/10 px-4 py-2 rounded-full uppercase tracking-wide">
                Faltan {Math.round(160 - monthHours)}h para la meta
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="bg-card border border-border/40 rounded-[2rem] p-6 text-center">
              <p className="text-[9px] font-black uppercase text-muted-foreground/60 mb-1">Promedio Diario</p>
              <p className="text-2xl font-black">{averageHours.toFixed(1)}h</p>
            </div>
            <div className="bg-card border border-border/40 rounded-[2rem] p-6 text-center">
              <p className="text-[9px] font-black uppercase text-muted-foreground/60 mb-1">Turno más largo</p>
              <p className="text-2xl font-black">{longestShift ? `${Math.round(longestShift.durationHours)}h` : "0h"}</p>
            </div>
          </div>
        </div>
      </ImmersiveModal>

      <ImmersiveModal isOpen={activeStat === 'earnings'} onClose={() => setActiveStat(null)} title="Ganancias" subtitle="Reporte Mensual" icon={<DollarSign className="w-5 h-5 text-green-500" />}>
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-8 sm:p-10 rounded-[3rem] text-white shadow-2xl shadow-green-500/20 relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">Total Recaudado</p>
            <h3 className="text-5xl sm:text-6xl font-black tracking-tighter" style={premiumFontStyle}>${monthEarnings.toLocaleString('es-CL')}</h3>
            <div className="flex flex-wrap items-center gap-2 mt-4 sm:mt-6 bg-white/20 w-fit px-4 py-2 rounded-2xl backdrop-blur-md border border-white/10">
              <TrendingUp className="w-4 h-4" />
              <span className="text-[10px] sm:text-xs font-black">
                {(monthEarnings > lastMonthEarnings ? "+" : "")}{lastMonthEarnings > 0 ? Math.round(((monthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100) : 0}% vs mes anterior
              </span>
            </div>
          </div>

          <div className="bg-card border border-border/40 rounded-[2rem] p-5 sm:p-6 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest mb-1">Desglose (Aprox.)</p>
              <p className="text-sm font-bold">{Math.round(monthHours)} hrs <span className="text-muted-foreground font-medium">×</span> ${hourlyRate.toLocaleString('es-CL')}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          {topShifts.length > 0 && (
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 px-2" style={premiumFontStyle}>Mejores Turnos</h4>
              <div className="bg-card border border-border/40 rounded-[2rem] divide-y divide-border/40 shadow-sm overflow-hidden">
                {topShifts.map((shift, idx) => {
                  const d = new Date(shift.dateStr + "T00:00:00");
                  return (
                    <div key={idx} className="flex items-center justify-between p-4 sm:p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-black text-xs sm:text-sm">
                          #{idx + 1}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm sm:text-base font-bold text-foreground">{shift.role}</span>
                          <span className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase">{DIES_CORTOS[d.getDay()]} {d.getDate()}</span>
                        </div>
                      </div>
                      <span className="text-sm sm:text-base font-black text-green-600 dark:text-green-400">
                        ${shift.earnings.toLocaleString('es-CL')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </ImmersiveModal>
    </>
  );
}
