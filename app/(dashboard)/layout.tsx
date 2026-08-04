"use client";

import React, { useEffect } from "react";
import { Sidebar } from "@/app/components/sidebar";
import { SettingsProvider, useSettings } from "@/app/contexts/SettingsContext";
import { Home, Briefcase, LogOut, User, Users, CalendarDays, Receipt, Calculator, Wallet, Settings } from "lucide-react";
import { ModulesProvider, useModules } from "@/app/contexts/ModulesContext";
import { MODULE_REGISTRY } from "@/app/modules/registry";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useSpring, useTransform, useScroll, useMotionValueEvent } from "framer-motion";
import { onAuthStateChange } from "@/lib/auth";
import SoftAurora from "@/app/components/SoftAurora";
import { ChangePasswordModal } from "@/app/components/ChangePasswordModal";

function NavItem({ item, isActive }: { item: { path: string; icon: React.ReactNode; label: string }; isActive: boolean }) {
  const spring = useSpring(1, { stiffness: 400, damping: 30 });
  const scale = useTransform(spring, [1, 0.92], [1, 0.96]);

  return (
    <Link href={item.path} className={cn(
      "relative flex-1 min-w-0 h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors",
      isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
    )}>
      <motion.div
        style={{ scale }}
        onPointerDown={() => spring.set(0.92)}
        onPointerUp={() => spring.set(1)}
        className="flex flex-col items-center justify-center gap-0.5"
      >
        <div className="relative">
          {item.icon}
          {isActive && (
            <motion.div
              layoutId="nav-glow"
              className="absolute inset-0 bg-primary/20 blur-lg rounded-full"
            />
          )}
        </div>
        <span className={cn("text-[10px] leading-none tracking-tight font-black uppercase transition-all", isActive ? "opacity-100" : "opacity-60")}>
          {item.label}
        </span>
      </motion.div>
    </Link>
  );
}

const getModuleIcon = (iconName: string) => {
  const icons: Record<string, React.ReactNode> = {
    CalendarDays: <CalendarDays className="w-5 h-5" />,
    Receipt: <Receipt className="w-5 h-5" />,
    Calculator: <Calculator className="w-5 h-5" />,
    Wallet: <Wallet className="w-5 h-5" />,
  };
  return icons[iconName] || <Home className="w-5 h-5" />;
};

function FloatingMobileNav() {
  const pathname = usePathname();
  const { userRole, isNavHidden } = useSettings();
  const isAdmin = userRole?.toLowerCase().includes("admin");
  const { enabledModules } = useModules();

  const navItems = [
    { path: "/dashboard", icon: isAdmin ? <Briefcase className="w-5 h-5" /> : <Home className="w-5 h-5" />, label: isAdmin ? "Panel" : "Inicio" },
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
    <AnimatePresence>
      {!isNavHidden && (
        <motion.div
          key="floating-nav"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-8 left-0 right-0 z-[100] flex justify-center lg:hidden px-6"
        >
          <nav className="relative flex items-center gap-1 bg-black/80 dark:bg-white/10 backdrop-blur-3xl p-2 rounded-[2.5rem] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link key={item.path} href={item.path} className="relative p-4 rounded-full group outline-none">
                  {isActive && (
                    <motion.div
                      layoutId="active-pill"
                      transition={{ type: "spring", duration: 0.6, bounce: 0.2 }}
                      className="absolute inset-0 bg-white dark:bg-white/20 rounded-full"
                    />
                  )}
                  <div className={cn(
                    "relative z-10 transition-transform duration-300 group-active:scale-90",
                    isActive ? "text-black dark:text-white" : "text-white/40 hover:text-white/70"
                  )}>
                    {item.icon}
                  </div>
                </Link>
              );
            })}
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SidebarMobile({ scrollY }: { scrollY: unknown }) {
  // Legacy component kept for reference or secondary uses if needed
  return null;
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (!user) {
        router.replace("/");
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  if (isLoading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-8 h-8 border-[3px] border-foreground/20 border-t-foreground rounded-full"
        />
      </div>
    );
  }

  return <>{children}</>;
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { isNavHidden } = useSettings();
  const mainRef = React.useRef<HTMLElement>(null);
  const { scrollY } = useScroll({ container: mainRef });
  const pathname = usePathname();
  const router = useRouter();
  const { isModuleEnabled } = useModules();

  // Protect module routes - redirect if module is disabled
  useEffect(() => {
    const currentModule = MODULE_REGISTRY.find((m) => pathname === m.route);
    if (currentModule && !isModuleEnabled(currentModule.id)) {
      router.replace("/dashboard");
    }
  }, [pathname, isModuleEnabled, router]);

  return (
    <div className="h-screen bg-background text-foreground flex overflow-hidden relative">
      {/* PREMIUM BACKGROUND ELEMENTS */}
      <SoftAurora />

      <style>{`
        ::-webkit-scrollbar { width: 4px; background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.08); border-radius: 4px; }
        * { scrollbar-width: thin; scrollbar-color: rgba(0, 0, 0, 0.08) transparent; }
      `}</style>

      <div className="z-20 flex-shrink-0 flex">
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

        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto overflow-x-hidden h-full scroll-smooth mr-[-12px] pr-[12px] lg:mr-[-16px] lg:pr-[16px] pb-36 lg:pb-0"
        >
          {children}
        </main>
      </div>

      <FloatingMobileNav />
      <ChangePasswordModal />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedLayout>
      <SettingsProvider>
        <ModulesProvider>
          <DashboardLayoutContent>{children}</DashboardLayoutContent>
        </ModulesProvider>
      </SettingsProvider>
    </ProtectedLayout>
  );
}
