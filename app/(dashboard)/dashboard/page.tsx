"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  DollarSign,
  ChevronRight,
  MoreVertical
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";
import { useSettings, type ShiftData } from "@/app/contexts/SettingsContext";

const DIES_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const premiumFontStyle = {
  fontFamily: "var(--font-space-grotesk), var(--font-geist-sans), sans-serif",
} as const;

type StatItem = {
  label: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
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
const StatCard = ({ stat, index }: { stat: StatItem; index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1, duration: 0.4, ease: "easeOut" }}
    className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-3xl p-6 relative overflow-hidden group hover:bg-card/80 transition-colors"
  >
    <div className="absolute -right-10 -top-10 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
    <div className="flex justify-between items-start mb-4 relative z-10">
      <div className={cn("p-3 rounded-2xl", stat.bg, stat.color)}>
        {stat.icon}
      </div>
      <button className="text-muted-foreground hover:text-foreground transition-colors">
        <MoreVertical className="w-5 h-5" />
      </button>
    </div>
    <div className="relative z-10">
      <h3 className="text-2xl lg:text-3xl tracking-tight text-foreground mb-1" style={premiumFontStyle}>{stat.value}</h3>
      <p className="text-sm font-medium text-foreground/80">{stat.label}</p>
      <p className="text-[10px] lg:text-xs text-muted-foreground mt-2">{stat.trend}</p>
    </div>
  </motion.div>
);

const ShiftCard = ({ shift, index }: { shift: UpcomingShift; index: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.3 + index * 0.1, duration: 0.4, ease: "easeOut" }}
    className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 hover:bg-muted/60 border border-transparent hover:border-border/50 transition-all cursor-pointer group"
  >
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-card border border-border/50 shadow-sm group-hover:scale-105 transition-transform">
        <span className="text-xs font-semibold text-muted-foreground uppercase">{shift.date === 'Hoy' ? 'HOY' : shift.date.split(' ')[0]}</span>
        <span className="text-sm font-bold text-foreground">{shift.date === 'Hoy' ? new Date().getDate() : shift.date.split(' ')[1]}</span>
      </div>
      <div>
        <h4 className="text-base font-semibold text-foreground">{shift.role}</h4>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {shift.time}</span>
          <span>•</span>
          <span>{shift.location}</span>
        </div>
      </div>
    </div>
    <div className="flex items-center gap-4">
      <span className={cn(
        "px-3 py-1 rounded-full text-xs font-medium",
        shift.status === 'Próximo' ? "bg-green-500/10 text-green-500" : "bg-orange-500/10 text-orange-500"
      )}>
        {shift.status}
      </span>
      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all" />
    </div>
  </motion.div>
);

export default function Dashboard() {
  const { shiftsData, userName, userRole } = useSettings();

  const { stats, upcomingShifts, recentActivity, greeting } = React.useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const hour = today.getHours();
    let greeting = "Buenas Noches";
    if (hour >= 5 && hour < 12) greeting = "Buenos Días";
    else if (hour >= 12 && hour < 19) greeting = "Buenas Tardes";

    const allShifts: ShiftData[] = Object.values(shiftsData).sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    let monthEarnings = 0;
    let monthHours = 0;
    const upcoming: UpcomingShift[] = [];

    // Recent activity (Last 3 past shifts)
    const pastShifts = allShifts.filter(s => s.dateStr < todayStr).reverse().slice(0, 3);
    const recentActivityList: RecentActivityItem[] = pastShifts.map((s, i) => {
      const d = new Date(s.dateStr + "T00:00:00");
      return {
        id: i,
        text: `Turno de ${s.role} completado. Ganancia: $${s.earnings.toLocaleString('es-CL')}`,
        time: `${DIES_CORTOS[d.getDay()]} ${d.getDate()}`
      };
    });

    allShifts.forEach(shift => {
      if (shift.dateStr.startsWith(currentMonthPrefix)) {
        monthEarnings += shift.earnings;

        const [startH, startM] = shift.startTime.split(':').map(Number);
        const [endH, endM] = shift.endTime.split(':').map(Number);
        let diff = (endH + endM / 60) - (startH + startM / 60);
        if (diff < 0) diff += 24;
        monthHours += diff;
      }

      if (shift.dateStr >= todayStr && upcoming.length < 4) {
        const d = new Date(shift.dateStr + "T00:00:00");
        const isToday = shift.dateStr === todayStr;
        const [startH, startM] = shift.startTime.split(':').map(Number);
        const [endH, endM] = shift.endTime.split(':').map(Number);
        let diff = (endH + endM / 60) - (startH + startM / 60);
        if (diff < 0) diff += 24;

        upcoming.push({
          id: shift.dateStr,
          role: shift.role,
          location: shift.location,
          date: isToday ? "Hoy" : `${DIES_CORTOS[d.getDay()]} ${d.getDate()}`,
          time: `${shift.startTime} - ${shift.endTime}`,
          duration: `${diff}h`,
          status: isToday ? "En curso" : "Próximo"
        });
      }
    });

    const statsData: StatItem[] = [
      { label: "Próximos Turnos", value: upcoming.length.toString(), icon: <Calendar className="w-5 h-5" />, trend: "Pendientes", color: "text-blue-500", bg: "bg-blue-500/10" },
      { label: "Horas del Mes", value: `${Math.round(monthHours)}h`, icon: <Clock className="w-5 h-5" />, trend: "Total acumulado", color: "text-purple-500", bg: "bg-purple-500/10" },
      { label: "Ganancias del Mes", value: `$${monthEarnings.toLocaleString('es-CL')}`, icon: <DollarSign className="w-5 h-5" />, trend: "Proyección actual", color: "text-green-500", bg: "bg-green-500/10" },
    ];

    if (recentActivityList.length === 0) {
      recentActivityList.push({ id: 99, text: "Bienvenido a Shiftly, comienza a registrar tus turnos.", time: "Ahora" });
    }

    return { stats: statsData, upcomingShifts: upcoming, recentActivity: recentActivityList, greeting };
  }, [shiftsData]);

  return (
    <div className="relative z-10 p-6 lg:p-12">
      <div className="max-w-5xl mx-auto space-y-8 lg:space-y-12">

        {/* HEADER */}
        <motion.header
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <h2 className="text-sm font-medium text-muted-foreground mb-1">{greeting},</h2>
            <h1 className="text-3xl lg:text-5xl tracking-tight text-foreground mb-2" style={premiumFontStyle}>{userName}!</h1>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-primary bg-primary/10 w-fit px-3 py-1 rounded-full uppercase tracking-wider">{userRole}</p>
              <div className="md:hidden">
                <ThemeSwitcher />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <ThemeSwitcher />
            </div>

            <Link href="/perfil" className="h-10 w-10 lg:h-12 lg:w-12 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5 cursor-pointer hover:scale-105 transition-transform block">
              <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
                <span className="text-lg lg:text-xl font-bold text-foreground" style={premiumFontStyle}>{userName.charAt(0).toUpperCase()}</span>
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
            className="space-y-8 lg:space-y-12"
          >
            {/* STATS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
              {stats.map((stat, index) => (
                <StatCard key={index} stat={stat} index={index} />
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {/* SHIFTS LIST */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl tracking-tight text-foreground" style={premiumFontStyle}>Tu Horario</h3>
                  <button className="text-sm font-medium text-primary hover:text-primary/80 transition-colors">Ver Todo</button>
                </div>
                <div className="bg-card/30 backdrop-blur-xl border border-border/50 rounded-3xl p-2 flex flex-col gap-2">
                  {upcomingShifts.length > 0 ? upcomingShifts.map((shift, index) => (
                    <ShiftCard key={shift.id} shift={shift} index={index} />
                  )) : (
                    <div className="p-8 text-center text-muted-foreground border border-dashed border-border/50 rounded-2xl mx-2 my-2">
                      No tienes próximos turnos registrados.
                    </div>
                  )}
                </div>
              </div>

              {/* RECENT ACTIVITY */}
              <div className="space-y-6">
                <h3 className="text-2xl tracking-tight text-foreground" style={premiumFontStyle}>Actividad Reciente</h3>
                <div className="bg-card/30 backdrop-blur-xl border border-border/50 rounded-3xl p-6">
                  <div className="relative border-l border-border/50 ml-3 space-y-6">
                    {recentActivity.map((activity, index) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + index * 0.1, duration: 0.4 }}
                        className="relative pl-6"
                      >
                        <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                        <p className="text-sm text-foreground/90">{activity.text}</p>
                        <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

      </div>
    </div>
  );
}
