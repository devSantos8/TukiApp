"use client";

import React from "react";
import { Sidebar } from "@/app/components/sidebar";
import { SettingsProvider } from "@/app/contexts/SettingsContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SettingsProvider>
      <div className="h-screen bg-background text-foreground flex overflow-hidden">
        {/* Minimal floating scrollbar */}
        <style>{`
          ::-webkit-scrollbar {
            width: 4px;
            background: transparent;
          }
          ::-webkit-scrollbar-track {
            background: transparent;
            border: none;
            box-shadow: none;
          }
          ::-webkit-scrollbar-thumb {
            background: rgba(0, 0, 0, 0.08);
            border-radius: 4px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: rgba(0, 0, 0, 0.2);
          }
          * {
            scrollbar-width: thin;
            scrollbar-color: rgba(0, 0, 0, 0.08) transparent;
          }
        `}</style>

        {/* SIDEBAR */}
        <div className="z-10 flex-shrink-0 flex">
          <Sidebar />
        </div>

        {/* RIGHT AREA */}
        <div className="flex-1 flex min-h-0 relative z-10 my-2 mx-2 lg:my-6 lg:mr-6 lg:ml-0">

          {/* STATIC VISUAL CARD BACKGROUND */}
          <div
            className="absolute inset-0 bg-card pointer-events-none -z-10"
            style={{
              borderRadius: '24px',
              border: '1px solid var(--border)',
              boxShadow: '0px 2px 16px 0px rgba(0, 0, 0, 0.04)',
            }}
          />

          {/* SCROLL CONTAINER */}
          <main className="flex-1 overflow-y-auto h-full scroll-smooth mr-[-12px] pr-[12px] lg:mr-[-16px] lg:pr-[16px] pb-32 lg:pb-0">
            {children}
          </main>

        </div>

        {/* MOBILE NAVIGATION BAR (Outside scroll and margins) */}
        <div className="lg:hidden fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-[400px]">
          <SidebarMobile />
        </div>

      </div>
    </SettingsProvider>
  );
}

// Separate component for mobile nav to use hooks
import { Home, Calendar, Briefcase, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

function SidebarMobile() {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { path: "/dashboard", icon: <Home className="w-5 h-5" />, label: "Inicio" },
    { path: "/horario", icon: <Calendar className="w-5 h-5" />, label: "Horario" },
    { path: "/turnos", icon: <Briefcase className="w-5 h-5" />, label: "Turnos" },
  ];

  return (
    <nav className="bg-card/90 backdrop-blur-2xl border border-border/50 rounded-[32px] p-2 flex items-center justify-around shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
      {navItems.map((item) => {
        const isActive = pathname === item.path;
        return (
          <Link
            key={item.path}
            href={item.path}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 px-3 transition-all relative rounded-2xl",
              isActive ? "text-primary" : "text-muted-foreground"
            )}
          >
            <div className={cn(
              "p-2 rounded-xl transition-all duration-300",
              isActive ? "bg-primary/10" : ""
            )}>
              {item.icon}
            </div>
            {isActive && (
              <motion.div
                layoutId="mobile-nav-indicator"
                className="absolute -bottom-1 w-1 h-1 bg-primary rounded-full"
              />
            )}
          </Link>
        );
      })}

      <button
        onClick={() => router.push("/")}
        className="flex flex-col items-center justify-center gap-1 py-2 px-3 text-muted-foreground"
      >
        <div className="p-2">
          <LogOut className="w-5 h-5" />
        </div>
      </button>
    </nav>
  );
}
