"use client";

import React from "react";
import { Sidebar } from "@/app/components/sidebar";
import { SettingsProvider } from "@/app/contexts/SettingsContext";
import { Home, Calendar, Briefcase, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useSpring, useTransform } from "framer-motion";

function NavItem({ item, isActive }: { item: { path: string; icon: React.ReactNode; label: string }; isActive: boolean }) {
  const spring = useSpring(1, { stiffness: 400, damping: 30 });
  const scale = useTransform(spring, [1, 0.92], [1, 0.96]);

  return (
    <Link href={item.path} className={cn(
      "relative flex-1 min-w-0 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5",
      isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
    )}>
      <motion.div 
        style={{ scale }}
        onPointerDown={() => spring.set(0)}
        onPointerUp={() => spring.set(1)}
        onPointerCancel={() => spring.set(1)}
        className="flex flex-col items-center justify-center gap-0.5"
      >
        {isActive && (
          <motion.div
            layoutId="mobile-nav-active-line"
            className="absolute top-0 h-[2px] w-6 rounded-full bg-primary"
          />
        )}
        <span>{item.icon}</span>
        <span className={cn("text-[10px] leading-none tracking-[-0.014em]", isActive ? "font-semibold" : "font-medium")}>
          {item.label}
        </span>
      </motion.div>
    </Link>
  );
}

function SidebarMobile() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false);

  const navItems = [
    { path: "/dashboard", icon: <Home className="w-5 h-5" />, label: "Inicio" },
    { path: "/horario", icon: <Calendar className="w-5 h-5" />, label: "Horario" },
    { path: "/turnos", icon: <Briefcase className="w-5 h-5" />, label: "Turnos" },
  ];

  return (
    <>
      <nav className="relative rounded-full px-2 py-1.5 flex items-end justify-between gap-1 border border-border/70 bg-card/90 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
        {navItems.map((item) => (
          <NavItem key={item.path} item={item} isActive={pathname === item.path} />
        ))}

        <button
          onClick={() => setIsLogoutModalOpen(true)}
          className="h-12 min-w-[52px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] leading-none tracking-[-0.014em] font-medium">Salir</span>
        </button>
      </nav>

      <AnimatePresence>
        {isLogoutModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsLogoutModalOpen(false)}
            className="fixed inset-0 z-[120] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-[#ebebeb] bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
            >
              <h3 className="text-sm font-semibold text-foreground">¿Deseas salir?</h3>
              <p className="mt-1 text-xs text-[#707070]">Vas a cerrar la sesión actual.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="h-10 rounded-full border border-[#ebebeb] text-sm font-medium text-foreground"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => router.push("/")}
                  className="h-10 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                >
                  Sí, salir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SettingsProvider>
      <div className="h-screen bg-background text-foreground flex overflow-hidden">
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

        <div className="z-10 flex-shrink-0 flex">
          <Sidebar />
        </div>

        <div className="flex-1 flex min-h-0 relative z-10 my-2 mx-2 lg:my-6 lg:mr-6 lg:ml-0">
          <div
            className="hidden lg:block absolute inset-0 bg-card pointer-events-none -z-10"
            style={{
              borderRadius: '24px',
              border: '1px solid var(--border)',
              boxShadow: '0px 2px 16px 0px rgba(0, 0, 0, 0.04)',
            }}
          />

          <main className="flex-1 overflow-y-auto h-full scroll-smooth mr-[-12px] pr-[12px] lg:mr-[-16px] lg:pr-[16px] pb-36 lg:pb-0">
            {children}
          </main>
        </div>

        <div className="lg:hidden fixed inset-x-0 bottom-4 z-[100] px-2 flex justify-center">
          <div className="w-full max-w-[430px]">
            <SidebarMobile />
          </div>
        </div>

      </div>
    </SettingsProvider>
  );
}