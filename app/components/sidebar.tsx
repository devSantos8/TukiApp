"use client";

import React from "react";
import { motion } from "framer-motion";
import { 
  LogOut, 
  Home,
  Users,
  LayoutDashboard,
  User,
  CalendarDays,
  Receipt,
  Calculator,
  Wallet,
  Settings
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSettings } from "@/app/contexts/SettingsContext";
import { useModules } from "@/app/contexts/ModulesContext";
import { logoutUser } from "@/lib/auth";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { userRole } = useSettings();
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const { enabledModules } = useModules();

  const handleSignOut = async () => {
    try {
      await logoutUser();
      router.push("/");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const getModuleIcon = (iconName: string) => {
    const icons: Record<string, React.ReactNode> = {
      CalendarDays: <CalendarDays className="w-5 h-5" />,
      Receipt: <Receipt className="w-5 h-5" />,
      Calculator: <Calculator className="w-5 h-5" />,
      Wallet: <Wallet className="w-5 h-5" />,
    };
    return icons[iconName] || <Home className="w-5 h-5" />;
  };

  const navItems = [
    isAdmin
      ? { path: "/dashboard", icon: <LayoutDashboard className="w-5 h-5" />, label: "Panel" }
      : { path: "/dashboard", icon: <Home className="w-5 h-5" />, label: "Resumen" },
    ...(isAdmin
      ? [
          { path: "/usuarios", icon: <Users className="w-5 h-5" />, label: "Usuarios" },
          { path: "/modulos", icon: <Settings className="w-5 h-5" />, label: "Módulos" },
        ]
      : []),
    ...(!isAdmin
      ? enabledModules.map((mod) => ({
          path: mod.route,
          icon: getModuleIcon(mod.icon),
          label: mod.name,
        }))
      : []),
    { path: "/perfil", icon: <User className="w-5 h-5" />, label: isAdmin ? "Admin" : "Perfil" },
  ];

  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="hidden lg:flex w-[240px] flex-col justify-between py-6 lg:py-8 z-20 relative shrink-0 h-full"
    >
      <div>
        <div className="flex items-center gap-3 px-4 lg:px-6 mb-10 relative z-10">
          <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center shrink-0">
            <svg className="h-4 w-4 text-background" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="hidden lg:block">
            <h1 className="text-xl font-serif font-bold tracking-tight text-foreground leading-none">Tuki</h1>
          </div>
        </div>

        <nav className="space-y-1 px-3 lg:px-4 relative z-10">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={cn(
                  "w-full flex items-center gap-4 px-4 lg:px-5 py-2.5 transition-colors duration-200 relative group rounded-xl",
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-foreground rounded-r-full"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <span className="relative z-10">
                  {item.icon}
                </span>
                <span className={cn("text-sm hidden lg:block relative z-10", isActive ? "font-semibold" : "font-medium")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="px-4 lg:px-6 relative z-10 mb-4">
        <button 
          onClick={handleSignOut}
          className="w-full flex items-center justify-center lg:justify-start gap-3 px-4 py-2.5 rounded-xl border border-border/80 bg-background hover:bg-muted transition-colors shadow-sm group"
        >
          <LogOut className="w-4 h-4 shrink-0 text-muted-foreground group-hover:text-foreground transition-colors" />
          <span className="font-medium text-sm hidden lg:block text-foreground">Cerrar Sesión</span>
        </button>
      </div>
    </motion.aside>
  );
}
