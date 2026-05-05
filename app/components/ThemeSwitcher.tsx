"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useSettings } from "@/app/contexts/SettingsContext";
import { cn } from "@/lib/utils";

export function ThemeSwitcher() {
  const { theme, setTheme } = useSettings();
  const isDarkMode = theme === "negro";

  const handleToggleTheme = () => {
    setTheme(isDarkMode ? "blanco" : "negro");
  };

  return (
    <div className="relative z-[110]">
      <button
        onClick={handleToggleTheme}
        className={cn(
          "p-3 rounded-full border transition-all relative group",
          isDarkMode
            ? "bg-card border-border/80 hover:bg-card/90 hover:border-border"
            : "bg-card/70 border-border/60 hover:bg-card hover:border-border"
        )}
        title={isDarkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
        aria-label={isDarkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      >
        {isDarkMode ? (
          <Sun className="w-5 h-5 text-foreground group-hover:scale-110 transition-transform" />
        ) : (
          <Moon className="w-5 h-5 text-foreground group-hover:scale-110 transition-transform" />
        )}
      </button>
    </div>
  );
}
