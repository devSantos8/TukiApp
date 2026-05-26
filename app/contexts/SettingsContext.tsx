"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import {
  createUserProfile,
  updateUserProfile,
  subscribeToUserProfile,
  subscribeToAllShifts,
  subscribeToAllBudgets,
} from "@/lib/firestore";
import { getCurrentUser, onAuthStateChange } from "@/lib/auth";
import { auth } from "@/lib/firebase";

export type ThemeMode = "blanco" | "negro";

const normalizeTheme = (themeValue: string | null): ThemeMode => (
  themeValue === "negro" ? "negro" : "blanco"
);

export interface CashBreakdown {
  c50: number; c100: number; c500: number;
  b1000: number; b2000: number; b5000: number; b10000: number; b20000: number;
  debit: number;
}

export type ExpenseCategory = "normal" | "capricho" | "obligatorio";

export interface Expense {
  id: string;
  name: string;
  amount: number;
  category?: ExpenseCategory;
  note?: string;
  createdAt: string;
}

export interface BudgetData {
  monthStr: string;
  expenses: Expense[];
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
  budgetsData: Record<string, BudgetData>;
  setBudgetsData: React.Dispatch<React.SetStateAction<Record<string, BudgetData>>>;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  isNavHidden: boolean;
  setIsNavHidden: (hidden: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const getInitialRate = (): number => {
  return 5000;
};

const getInitialName = (): string => {
  return "Usuario";
};

const getInitialRole = (): string => {
  return "Cajera";
};

const getInitialShifts = (): Record<string, ShiftData> => {
  return {};
};

const getInitialTheme = (): ThemeMode => {
  return "blanco";
};

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [hourlyRate, setHourlyRateState] = useState(() => 5000);
  const [userName, setUserNameState] = useState(() => "Usuario");
  const [userRole, setUserRoleState] = useState(() => "Cajera");
  const [shiftsData, setShiftsData] = useState<Record<string, ShiftData>>({});
  const [budgetsData, setBudgetsData] = useState<Record<string, BudgetData>>({});
  const [theme, setThemeState] = useState<ThemeMode>("blanco");
  const [isNavHidden, setIsNavHidden] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Sync Firestore data on mount
  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;
    let unsubscribeShifts: (() => void) | null = null;
    let unsubscribeBudgets: (() => void) | null = null;

    // Use Firebase's auth state listener to wait for user
    const unsubscribeAuth = onAuthStateChange((user) => {
      unsubscribeProfile?.();
      unsubscribeShifts?.();
      unsubscribeBudgets?.();
      unsubscribeProfile = null;
      unsubscribeShifts = null;
      unsubscribeBudgets = null;

      if (!user) {
        setHourlyRateState(5000);
        setUserNameState("Usuario");
        setUserRoleState("Cajera");
        setShiftsData({});
        setBudgetsData({});
        setThemeState("blanco");
        document.documentElement.setAttribute("data-theme", "blanco");
        document.documentElement.classList.remove("dark");
        setIsHydrated(true);
        return;
      }

      // Subscribe to user profile
      unsubscribeProfile = subscribeToUserProfile(
        user.uid,
        (profile) => {
          if (profile) {
            if (profile.isSuspended) {
              setHourlyRateState(5000);
              setUserNameState("Usuario");
              setUserRoleState("Cajera");
              setShiftsData({});
              setBudgetsData({});
              setThemeState("blanco");
              document.documentElement.setAttribute("data-theme", "blanco");
              document.documentElement.classList.remove("dark");
              signOut(auth).catch((error) =>
                console.error("Error signing out suspended user:", error),
              );
              return;
            }
            setHourlyRateState(profile.hourlyRate);
            setUserNameState(profile.name);
            setUserRoleState(profile.role);
            setThemeState(profile.theme);

            document.documentElement.setAttribute("data-theme", profile.theme);
            if (profile.theme === "negro") {
              document.documentElement.classList.add("dark");
            } else {
              document.documentElement.classList.remove("dark");
            }
          } else {
            const fallbackName =
              user.displayName?.trim() ||
              user.email?.split("@")[0] ||
              "Usuario";
            const fallbackRole =
              user.email?.toLowerCase().includes("santos") || user.email?.toLowerCase().includes("admin")
                ? "Admin"
                : "Cajera";

            setHourlyRateState(5000);
            setUserNameState(fallbackName);
            setUserRoleState(fallbackRole);
            setThemeState("blanco");
            document.documentElement.setAttribute("data-theme", "blanco");
            document.documentElement.classList.remove("dark");

            createUserProfile(user.uid, {
              name: fallbackName,
              email: user.email || `${fallbackName.toLowerCase()}@tuki.app`,
              role: fallbackRole,
              hourlyRate: 5000,
              theme: "blanco",
            }).catch((error) =>
              console.error("Error creating missing profile:", error),
            );
          }
        },
        (error) => console.error("Error loading profile:", error),
      );

      // Subscribe to shifts
      unsubscribeShifts = subscribeToAllShifts(
        user.uid,
        (shifts) => {
          setShiftsData(shifts);
        },
        (error) => console.error("Error loading shifts:", error),
      );

      // Subscribe to budgets
      unsubscribeBudgets = subscribeToAllBudgets(
        user.uid,
        (budgets) => {
          setBudgetsData(budgets);
        },
        (error) => console.error("Error loading budgets:", error),
      );

      setIsHydrated(true);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile?.();
      unsubscribeShifts?.();
      unsubscribeBudgets?.();
    };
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
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { hourlyRate: rate }).catch((error) =>
        console.error("Error updating hourly rate:", error),
      );
    }
  };

  const setUserName = (name: string) => {
    setUserNameState(name);
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { name }).catch((error) =>
        console.error("Error updating name:", error),
      );
    }
  };

  const setUserRole = (role: string) => {
    setUserRoleState(role);
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { role }).catch((error) =>
        console.error("Error updating role:", error),
      );
    }
  };

  const setTheme = (newTheme: ThemeMode) => {
    const safeTheme = normalizeTheme(newTheme);
    setThemeState(safeTheme);
    document.documentElement.setAttribute("data-theme", safeTheme);
    if (safeTheme === "negro") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { theme: safeTheme }).catch((error) =>
        console.error("Error updating theme:", error),
      );
    }
  };

  return (
    <SettingsContext.Provider value={{ 
      hourlyRate, setHourlyRate, 
      userName, setUserName, 
      userRole, setUserRole, 
      shiftsData, setShiftsData,
      budgetsData, setBudgetsData,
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
