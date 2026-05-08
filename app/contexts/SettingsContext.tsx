"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type ThemeMode = "blanco" | "negro";

const normalizeTheme = (themeValue: string | null): ThemeMode => (
  themeValue === "negro" ? "negro" : "blanco"
);

export interface CashBreakdown {
  c50: number; c100: number; c500: number;
  b1000: number; b2000: number; b5000: number; b10000: number; b20000: number;
  debit: number;
}

export interface ShiftData {
  dateStr: string;
  startTime: string;
  endTime: string;
  role: string;
  location: string;
  earnings: number;
  registerTotal?: number;
  cashBreakdown?: CashBreakdown;
  isExtra: boolean;
  color?: string; // Color tag for the shift
}

interface SettingsContextType {
  hourlyRate: number;
  setHourlyRate: (rate: number) => void;
  userName: string;
  setUserName: (name: string) => void;
  userRole: string;
  setUserRole: (role: string) => void;
  shiftsData: Record<string, ShiftData>;
  setShiftsData: React.Dispatch<React.SetStateAction<Record<string, ShiftData>>>;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  isNavHidden: boolean;
  setIsNavHidden: (hidden: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const getInitialRate = (): number => {
  if (typeof window === "undefined") return 5000;
  const saved = localStorage.getItem("shiftly_hourly_rate");
  return saved ? parseInt(saved, 10) : 5000;
};

const getInitialName = (): string => {
  if (typeof window === "undefined") return "Isidora";
  const saved = localStorage.getItem("shiftly_user_name");
  return saved || "Isidora";
};

const getInitialRole = (): string => {
  if (typeof window === "undefined") return "Cajera";
  const saved = localStorage.getItem("shiftly_user_role");
  return saved || "Cajera";
};

const getInitialShifts = (): Record<string, ShiftData> => {
  if (typeof window === "undefined") return {};
  const saved = localStorage.getItem("shiftly_shifts_data_v2");
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return {};
    }
  }
  return {};
};

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "blanco";
  return normalizeTheme(localStorage.getItem("shiftly_theme"));
};

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [hourlyRate, setHourlyRateState] = useState(() => 5000);
  const [userName, setUserNameState] = useState(() => "Isidora");
  const [userRole, setUserRoleState] = useState(() => "Cajera");
  const [shiftsData, setShiftsData] = useState<Record<string, ShiftData>>({});
  const [theme, setThemeState] = useState<ThemeMode>("blanco");
  const [isNavHidden, setIsNavHidden] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
    setHourlyRateState(getInitialRate());
    setUserNameState(getInitialName());
    setUserRoleState(getInitialRole());
    setShiftsData(getInitialShifts());
    const initialTheme = getInitialTheme();
    setThemeState(initialTheme);
    document.documentElement.setAttribute("data-theme", initialTheme);
    if (initialTheme === "negro") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "negro") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme, isHydrated]);

  const setHourlyRate = (rate: number) => {
    setHourlyRateState(rate);
    localStorage.setItem("shiftly_hourly_rate", rate.toString());
  };

  const setUserName = (name: string) => {
    setUserNameState(name);
    localStorage.setItem("shiftly_user_name", name);
  };

  const setUserRole = (role: string) => {
    setUserRoleState(role);
    localStorage.setItem("shiftly_user_role", role);
  };

  const setTheme = (newTheme: ThemeMode) => {
    const safeTheme = normalizeTheme(newTheme);
    setThemeState(safeTheme);
    localStorage.setItem("shiftly_theme", safeTheme);
    document.documentElement.setAttribute("data-theme", safeTheme);
    if (safeTheme === "negro") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <SettingsContext.Provider value={{ 
      hourlyRate, setHourlyRate, 
      userName, setUserName, 
      userRole, setUserRole, 
      shiftsData, setShiftsData,
      theme, setTheme,
      isNavHidden, setIsNavHidden
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
