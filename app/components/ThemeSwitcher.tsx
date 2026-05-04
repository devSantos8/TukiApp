"use client";

import React, { useState, useRef, useEffect } from "react";
import { Palette, Check } from "lucide-react";
import { useSettings } from "@/app/contexts/SettingsContext";
import { cn } from "@/lib/utils";

const THEMES = [
  { id: "negro", name: "Oscuro", color: "#09090b" },
  { id: "blanco", name: "Claro", color: "#ffffff" },
  { id: "japones", name: "Japonés Minimalista", color: "#c2362b" },
  { id: "bubblegum", name: "Bubblegum", color: "#ff69b4" }
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-3 rounded-full bg-card/50 border border-border/50 hover:bg-card hover:border-border transition-all relative group"
        title="Cambiar Tema"
      >
        <Palette className="w-5 h-5 text-foreground group-hover:scale-110 transition-transform" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-2xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
          <div className="p-3 border-b border-border">
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Apariencia</h4>
          </div>
          <div className="p-2 space-y-1">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  theme === t.id ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground"
                )}
              >
                <div className="flex items-center gap-3">
                  <span 
                    className="w-4 h-4 rounded-full border border-border/50" 
                    style={{ backgroundColor: t.color }}
                  />
                  {t.name}
                </div>
                {theme === t.id && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
