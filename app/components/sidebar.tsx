"use client";

import React from "react";
import { motion } from "framer-motion";
import { 
  Calendar, 
  Briefcase, 
  Settings, 
  LogOut, 
  Activity 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-20 lg:w-64 border-r border-border/50 bg-card/30 backdrop-blur-2xl flex flex-col justify-between py-8 px-4 z-20"
    >
      <div>
        <div className="flex items-center gap-3 px-2 mb-12 lg:px-4">
          <div className="bg-primary text-primary-foreground rounded-xl p-2 shrink-0">
            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <h1 className="text-xl font-bold hidden lg:block tracking-tight">Shiftly</h1>
        </div>

        <nav className="space-y-2">
          {[
            { id: "overview", icon: <Activity className="w-5 h-5" />, label: "Resumen" },
            { id: "schedule", icon: <Calendar className="w-5 h-5" />, label: "Horario" },
            { id: "shifts", icon: <Briefcase className="w-5 h-5" />, label: "Turnos Libres" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-2xl transition-all duration-300 relative group",
                activeTab === item.id ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="active-nav"
                  className="absolute inset-0 bg-primary/10 rounded-2xl -z-10"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10 group-hover:scale-110 transition-transform">{item.icon}</span>
              <span className="font-medium hidden lg:block relative z-10">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="space-y-2">
        <button className="w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-2xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all">
          <Settings className="w-5 h-5 shrink-0" />
          <span className="font-medium hidden lg:block">Configuración</span>
        </button>
        <button className="w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-2xl text-red-500/70 hover:text-red-500 hover:bg-red-500/10 transition-all">
          <LogOut className="w-5 h-5 shrink-0" />
          <span className="font-medium hidden lg:block">Cerrar Sesión</span>
        </button>
      </div>
    </motion.aside>
  );
}
