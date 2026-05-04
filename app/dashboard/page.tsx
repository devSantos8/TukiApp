"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  DollarSign,
  Briefcase,
  Bell,
  Settings,
  LogOut,
  User,
  ChevronRight,
  MoreVertical,
  Activity
} from "lucide-react";
import { Sidebar } from "@/app/components/sidebar";
import { cn } from "@/lib/utils";

// --- DUMMY DATA ---
const stats = [
  { label: "Próximos Turnos", value: "4", icon: <Calendar className="w-5 h-5" />, trend: "+2 esta semana", color: "text-blue-500", bg: "bg-blue-500/10" },
  { label: "Horas Totales", value: "32.5", icon: <Clock className="w-5 h-5" />, trend: "+5% vs sem. pasada", color: "text-purple-500", bg: "bg-purple-500/10" },
  { label: "Ingresos Est.", value: "$540", icon: <DollarSign className="w-5 h-5" />, trend: "+12% vs sem. pasada", color: "text-green-500", bg: "bg-green-500/10" },
];

const upcomingShifts = [
  { id: 1, role: "Barista Principal", location: "Café Centro", date: "Hoy", time: "09:00 AM - 05:00 PM", duration: "8h", status: "Próximo" },
  { id: 2, role: "Gerente de Tienda", location: "Sucursal Norte", date: "Mañana", time: "10:00 AM - 06:00 PM", duration: "8h", status: "Próximo" },
  { id: 3, role: "Inventario", location: "Almacén A", date: "Mié, May 6", time: "08:00 AM - 02:00 PM", duration: "6h", status: "Pendiente" },
];

const recentActivity = [
  { id: 1, text: "Solicitud de cambio de turno aprobada", time: "hace 2 horas" },
  { id: 2, text: "Nuevo horario publicado para la próxima semana", time: "hace 5 horas" },
  { id: 3, text: "Nómina procesada de la semana pasada", time: "hace 1 día" },
];

// --- COMPONENTS ---
const StatCard = ({ stat, index }: { stat: any, index: number }) => (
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
      <h3 className="text-3xl font-serif tracking-tight text-foreground mb-1">{stat.value}</h3>
      <p className="text-sm font-medium text-foreground/80">{stat.label}</p>
      <p className="text-xs text-muted-foreground mt-2">{stat.trend}</p>
    </div>
  </motion.div>
);

const ShiftCard = ({ shift, index }: { shift: any, index: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.3 + index * 0.1, duration: 0.4, ease: "easeOut" }}
    className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 hover:bg-muted/60 border border-transparent hover:border-border/50 transition-all cursor-pointer group"
  >
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-card border border-border/50 shadow-sm group-hover:scale-105 transition-transform">
        <span className="text-xs font-semibold text-muted-foreground uppercase">{shift.date.substring(0, 3)}</span>
        <span className="text-sm font-bold text-foreground">{shift.date === 'Hoy' ? new Date().getDate() : shift.date === 'Mañana' ? new Date().getDate() + 1 : shift.date.split(' ')[2]}</span>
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
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden">

      {/* BACKGROUND EFFECTS */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/5 blur-[120px]" />
      </div>

      {/* SIDEBAR */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* MAIN CONTENT */}
      <main className="flex-1 h-screen overflow-y-auto relative z-10 p-6 lg:p-12">
        <div className="max-w-5xl mx-auto space-y-8 lg:space-y-12">

          {/* HEADER */}
          <motion.header
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4"
          >
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-1">Bienvenida,</h2>
              <h1 className="text-4xl lg:text-5xl font-serif tracking-tight text-foreground">Isidora!</h1>
            </div>

            <div className="flex items-center gap-3">
              <button className="p-3 rounded-full bg-card/50 border border-border/50 hover:bg-card hover:border-border transition-all relative">
                <Bell className="w-5 h-5 text-foreground" />
                <span className="absolute top-2 right-2.5 w-2 h-2 bg-primary rounded-full border border-card" />
              </button>
              <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5 cursor-pointer hover:scale-105 transition-transform">
                <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
                  <User className="w-6 h-6 text-foreground/50" />
                </div>
              </div>
            </div>
          </motion.header>

          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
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
                      <h3 className="text-2xl font-serif tracking-tight text-foreground">Tu Horario</h3>
                      <button className="text-sm font-medium text-primary hover:text-primary/80 transition-colors">Ver Todo</button>
                    </div>
                    <div className="bg-card/30 backdrop-blur-xl border border-border/50 rounded-3xl p-2 flex flex-col gap-2">
                      {upcomingShifts.map((shift, index) => (
                        <ShiftCard key={shift.id} shift={shift} index={index} />
                      ))}
                    </div>
                  </div>

                  {/* RECENT ACTIVITY */}
                  <div className="space-y-6">
                    <h3 className="text-2xl font-serif tracking-tight text-foreground">Actividad Reciente</h3>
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
            )}

            {activeTab !== "overview" && (
              <motion.div
                key="other"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="flex items-center justify-center h-64 bg-card/30 backdrop-blur-xl border border-border/50 rounded-3xl"
              >
                <div className="text-center space-y-2">
                  <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl font-medium text-foreground">Próximamente</h3>
                  <p className="text-muted-foreground">Esta sección está actualmente en construcción.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </main>
    </div>
  );
}
