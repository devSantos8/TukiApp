"use client";

import React from "react";
import { useModules } from "@/app/contexts/ModulesContext";
import { MODULE_REGISTRY } from "@/app/modules/registry";
import { CalendarDays, Receipt, Calculator, Settings } from "lucide-react";

const premiumFontStyle = {
  fontFamily: "var(--font-inter), sans-serif",
} as const;

export function UserProfileModules() {
  const { modulesState, isLoading } = useModules();

  const getModuleIcon = (iconName: string) => {
    const icons: Record<string, React.ReactNode> = {
      CalendarDays: <CalendarDays className="size-4 text-primary" />,
      Receipt: <Receipt className="size-4 text-emerald-500" />,
      Calculator: <Calculator className="size-4 text-indigo-500" />,
    };
    return icons[iconName] || <Settings className="size-4 text-muted-foreground" />;
  };

  if (isLoading) {
    return (
      <div className="px-3 pb-3 pt-1 sm:px-3.5 sm:pb-3.5">
        <div className="px-1 pb-2">
          <div className="ios-skeleton h-2 w-20 rounded-full bg-muted" />
        </div>
        <div className="divide-y divide-border/20 overflow-hidden rounded-xl border border-border/25 bg-muted/10">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2.5 px-3 py-2.5">
              <div className="ios-skeleton size-8 shrink-0 rounded-lg bg-muted" />
              <div className="flex-1 space-y-1.5">
                <div className="ios-skeleton h-2.5 w-24 rounded-full bg-muted" />
                <div className="ios-skeleton h-2 w-32 rounded-full bg-muted/70" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Filter only enabled modules
  const activeModules = MODULE_REGISTRY.filter((mod) => {
    const config = modulesState[mod.id];
    return config?.enabled ?? mod.defaultEnabled;
  });

  return (
    <div className="px-3 pb-3 pt-1 sm:px-3.5 sm:pb-3.5">
      <div className="flex items-center justify-between px-1 pb-2">
        <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] text-muted-foreground/60">
          Módulos activos
        </p>
        {activeModules.length > 0 && (
          <span className="text-[9px] font-bold text-muted-foreground/50">{activeModules.length}</span>
        )}
      </div>

      <div className="divide-y divide-border/20 overflow-hidden rounded-xl border border-border/25 bg-muted/10">
        {activeModules.map((mod) => (
          <div key={mod.id} className="flex items-center gap-2.5 px-3 py-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/30 bg-card shadow-sm">
              {getModuleIcon(mod.icon)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-bold leading-tight text-foreground" style={premiumFontStyle}>
                {mod.name}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{mod.description}</p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Activo
            </span>
          </div>
        ))}

        {activeModules.length === 0 && (
          <div className="px-4 py-5 text-center">
            <p className="text-[11px] font-medium text-muted-foreground">
              No tienes módulos activos. Contacta a soporte para habilitarlos.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
