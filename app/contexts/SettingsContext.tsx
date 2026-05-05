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
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [hourlyRate, setHourlyRateState] = useState(5000);
  const [userName, setUserNameState] = useState("Isidora");
  const [userRole, setUserRoleState] = useState("Cajera");
  const [shiftsData, setShiftsData] = useState<Record<string, ShiftData>>({});
  const [theme, setThemeState] = useState<ThemeMode>("blanco");

  const setTheme = (newTheme: ThemeMode) => {
    const safeTheme = normalizeTheme(newTheme);
    setThemeState(safeTheme);
    localStorage.setItem("shiftly_theme", safeTheme);
    document.documentElement.setAttribute("data-theme", safeTheme);
  };

  useEffect(() => {
    let savedRate = 5000;
    const saved = localStorage.getItem("shiftly_hourly_rate");
    if (saved) {
      savedRate = parseInt(saved, 10);
      setHourlyRateState(savedRate);
    }

    const savedName = localStorage.getItem("shiftly_user_name");
    if (savedName) setUserNameState(savedName);

    const savedRole = localStorage.getItem("shiftly_user_role");
    if (savedRole) setUserRoleState(savedRole);
    
    const savedTheme = normalizeTheme(localStorage.getItem("shiftly_theme"));
    setThemeState(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);

    // Check if shifts are in local storage, otherwise start empty
    const savedShifts = localStorage.getItem("shiftly_shifts_data_v2");
    if (savedShifts) {
      try {
        setShiftsData(JSON.parse(savedShifts));
      } catch (e) {
        setShiftsData({});
      }
    } else {
      setShiftsData({});
    }
  }, []);

  // Save shifts to localStorage whenever they change
  useEffect(() => {
    if (Object.keys(shiftsData).length > 0) {
      localStorage.setItem("shiftly_shifts_data_v2", JSON.stringify(shiftsData));
    }
  }, [shiftsData]);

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

  return (
    <SettingsContext.Provider value={{ 
      hourlyRate, setHourlyRate, 
      userName, setUserName, 
      userRole, setUserRole, 
      shiftsData, setShiftsData,
      theme, setTheme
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
