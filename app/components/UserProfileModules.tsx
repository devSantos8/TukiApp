"use client";

import React from "react";
import { useModules } from "@/app/contexts/ModulesContext";
import { MODULE_REGISTRY } from "@/app/modules/registry";
import { CalendarDays, Receipt, Calculator, Settings } from "lucide-react";
import { Chip } from "@heroui/react";
import { IOSSpinner } from "@/app/components/IOSLoading";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function UserProfileModules() {
  const { modulesState, isLoading } = useModules();

  const getModuleIcon = (iconName: string) => {
    const icons: Record<string, React.ReactNode> = {
      CalendarDays: <CalendarDays className="w-5 h-5 text-primary" />,
      Receipt: <Receipt className="w-5 h-5 text-emerald-500" />,
      Calculator: <Calculator className="w-5 h-5 text-indigo-500" />,
    };
    return icons[iconName] || <Settings className="w-5 h-5" />;
  };

  if (isLoading) {
    return (
      <div className="w-full bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 flex items-center justify-center min-h-[200px]">
        <IOSSpinner size={24} className="text-muted-foreground/60" />
      </div>
    );
  }

  // Filter only enabled modules
  const activeModules = MODULE_REGISTRY.filter((mod) => {
    const config = modulesState[mod.id];
    return config?.enabled ?? mod.defaultEnabled;
  });

  return (
    <div className="w-full bg-card/30 backdrop-blur-2xl border border-border/40 rounded-[2.5rem] p-6 lg:p-10 space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-black tracking-tight" style={premiumFontStyle}>Mis Módulos</h2>
          <p className="text-xs text-muted-foreground/80 mt-1">Módulos y servicios activos en tu cuenta.</p>
        </div>
      </div>

      <div className="space-y-4">
        {activeModules.map((mod) => (
          <div
            key={mod.id}
            className="p-5 rounded-3xl bg-muted/20 border border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-350 hover:bg-muted/30"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-card rounded-2xl shadow-sm border border-border/30 shrink-0 mt-0.5">
                {getModuleIcon(mod.icon)}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground" style={premiumFontStyle}>
                  {mod.name}
                </h3>
                <p className="text-xs text-muted-foreground leading-normal max-w-lg">
                  {mod.description}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end shrink-0">
              <Chip
                color="success"
                size="sm"
                variant="soft"
                className="font-black uppercase tracking-widest text-[9px]"
              >
                Activo
              </Chip>
            </div>
          </div>
        ))}

        {activeModules.length === 0 && (
          <div className="p-8 text-center border border-dashed border-border/40 rounded-3xl">
            <p className="text-xs font-bold text-muted-foreground">No tienes módulos habilitados en este momento. Contacta a soporte para activarlos.</p>
          </div>
        )}
      </div>
    </div>
  );
}
