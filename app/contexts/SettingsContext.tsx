"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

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
}

const generateHistoricalData = (rate: number): Record<string, ShiftData> => {
  const history: Record<string, ShiftData> = {};
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 1);

  for (let d = new Date(startOfYear); d < today; d.setDate(d.getDate() + 1)) {
    const dayIndex = d.getDay();
    const dateStr = d.toISOString().split('T')[0];

    if (dayIndex === 5 || dayIndex === 6 || dayIndex === 0) {
      let startTime = "";
      let endTime = "";
      let role = "";

      if (dayIndex === 5) { startTime = "18:00"; endTime = "02:00"; role = "Cierre"; }
      if (dayIndex === 6) { startTime = "20:00"; endTime = "04:00"; role = "Turno Noche"; }
      if (dayIndex === 0) { startTime = "12:00"; endTime = "20:00"; role = "Turno Día"; }

      let startH = parseInt(startTime.split(':')[0]);
      let endH = parseInt(endTime.split(':')[0]);
      let diff = endH - startH;
      if (diff < 0) diff += 24;

      const seed = parseInt(dateStr.replace(/-/g, ''));
      const randomValue = (seed % 150) + 150;

      history[dateStr] = {
        dateStr,
        startTime,
        endTime,
        role,
        location: "Botillería",
        earnings: diff * rate,
        registerTotal: randomValue * 1000,
        cashBreakdown: undefined,
        isExtra: false
      };
    }
  }
  return history;
};

interface SettingsContextType {
  hourlyRate: number;
  setHourlyRate: (rate: number) => void;
  userName: string;
  setUserName: (name: string) => void;
  userRole: string;
  setUserRole: (role: string) => void;
  shiftsData: Record<string, ShiftData>;
  setShiftsData: React.Dispatch<React.SetStateAction<Record<string, ShiftData>>>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [hourlyRate, setHourlyRateState] = useState(5000);
  const [userName, setUserNameState] = useState("Isidora");
  const [userRole, setUserRoleState] = useState("Cajera");
  const [shiftsData, setShiftsData] = useState<Record<string, ShiftData>>({});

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
    
    // Check if shifts are in local storage, otherwise generate historical
    const savedShifts = localStorage.getItem("shiftly_shifts_data");
    if (savedShifts) {
      try {
        setShiftsData(JSON.parse(savedShifts));
      } catch (e) {
        setShiftsData(generateHistoricalData(savedRate));
      }
    } else {
      setShiftsData(generateHistoricalData(savedRate));
    }
  }, []);

  // Save shifts to localStorage whenever they change
  useEffect(() => {
    if (Object.keys(shiftsData).length > 0) {
      localStorage.setItem("shiftly_shifts_data", JSON.stringify(shiftsData));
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
      shiftsData, setShiftsData 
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
