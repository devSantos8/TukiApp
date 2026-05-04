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
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = () => {
    // Si más adelante añades tokens o localStorage, puedes limpiarlos aquí
    router.push("/");
  };

  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-[80px] lg:w-[260px] my-4 ml-4 rounded-[2rem] border border-border/50 bg-card/50 backdrop-blur-xl flex flex-col justify-between py-8 z-20 shadow-2xl relative overflow-hidden shrink-0"
    >
      {/* Decorative background glow */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none" />

      <div>
        <div className="flex items-center gap-4 px-4 lg:px-8 mb-12 relative z-10">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
            <svg className="h-5 w-5 text-primary-foreground" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden lg:block">
            <h1 className="text-2xl font-serif font-bold tracking-tight text-foreground leading-none">Shiftly</h1>
            <p className="text-[9px] uppercase tracking-[0.2em] text-muted-foreground font-bold mt-1.5 opacity-80">Management</p>
          </div>
        </div>

        <nav className="space-y-2 px-3 relative z-10">
          {[
            { path: "/dashboard", icon: <Activity className="w-5 h-5" />, label: "Resumen" },
            { path: "/horario", icon: <Calendar className="w-5 h-5" />, label: "Horario" },
            { path: "/turnos", icon: <Briefcase className="w-5 h-5" />, label: "Turnos Libres" },
          ].map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={cn(
                  "w-full flex items-center gap-4 px-3 lg:px-5 py-3.5 rounded-2xl transition-all duration-300 relative group",
                  isActive ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <span className={cn("relative z-10 transition-transform duration-300", isActive ? "scale-110" : "group-hover:scale-110")}>
                  {item.icon}
                </span>
                <span className="font-semibold text-sm hidden lg:block relative z-10">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="px-3 relative z-10">
        <button 
          onClick={handleSignOut}
          className="w-full flex items-center gap-4 px-3 lg:px-5 py-3.5 rounded-2xl text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all group"
        >
          <LogOut className="w-5 h-5 shrink-0 group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold text-sm hidden lg:block">Cerrar Sesión</span>
        </button>
      </div>
    </motion.aside>
  );
}
