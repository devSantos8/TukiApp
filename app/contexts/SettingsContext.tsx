"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import {
  createUserProfile,
  updateUserProfile,
  updateShift,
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
  isFixedSalary?: boolean; // Optional fixed salary override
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
  addShift: (dateStr: string, shift: ShiftData) => Promise<void>;
  deleteShift: (dateStr: string) => Promise<void>;
  bulkAddShifts: (shifts: Record<string, ShiftData>) => Promise<void>;
  budgetsData: Record<string, BudgetData>;
  setBudgetsData: React.Dispatch<React.SetStateAction<Record<string, BudgetData>>>;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  isNavHidden: boolean;
  setIsNavHidden: (hidden: boolean) => void;
  mustChangePassword: boolean;
  setMustChangePassword: (val: boolean) => void;
  isHydrated: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [hourlyRate, setHourlyRateState] = useState(() => 5000);
  const [userName, setUserNameState] = useState(() => "Usuario");
  const [userRole, setUserRoleState] = useState(() => "Cajera");
  const [shiftsData, setShiftsData] = useState<Record<string, ShiftData>>({});
  const [budgetsData, setBudgetsData] = useState<Record<string, BudgetData>>({});
  const [theme, setThemeState] = useState<ThemeMode>("blanco");
  const [isNavHidden, setIsNavHidden] = useState(false);
  const [mustChangePassword, setMustChangePasswordState] = useState(false);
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
            setHourlyRateState(Number(profile.hourlyRate) || 5000);
            setUserNameState(profile.name);
            setUserRoleState(profile.role);
            setThemeState(profile.theme);
            setMustChangePasswordState(!!profile.mustChangePassword);

            document.documentElement.setAttribute("data-theme", profile.theme);
            document.documentElement.classList.remove("dark");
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
    document.documentElement.classList.remove("dark");
  }, [theme, isHydrated]);

  const setHourlyRate = (rate: number) => {
    setHourlyRateState(rate);
    const user = getCurrentUser();
    if (user) {
      // Update the profile rate
      updateUserProfile(user.uid, { hourlyRate: rate }).catch((error) =>
        console.error("Error updating hourly rate:", error),
      );

      // Recalculate earnings for all existing shifts with the new rate
      setShiftsData((prevShifts) => {
        const updatedShifts = { ...prevShifts };
        Object.keys(updatedShifts).forEach((dateStr) => {
          const shift = updatedShifts[dateStr];
          if (shift.isFixedSalary) return;
          const [sh, sm] = shift.startTime.split(':').map(Number);
          const [eh, em] = shift.endTime.split(':').map(Number);
          let diff = (eh + em / 60) - (sh + sm / 60);
          if (diff < 0) diff += 24;
          const newEarnings = Math.round(diff * rate);
          updatedShifts[dateStr] = { ...shift, earnings: newEarnings };
          // Persist the recalculated earnings to Firestore
          updateShift(user.uid, dateStr, { earnings: newEarnings }).catch((error) =>
            console.error(`Error recalculating earnings for shift ${dateStr}:`, error),
          );
        });
        return updatedShifts;
      });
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

  const addShift = async (dateStr: string, shift: ShiftData) => {
    const user = getCurrentUser();
    if (!user) return;
    try {
      await import("@/lib/firestore").then(({ createShift }) => 
        createShift(user.uid, dateStr, shift)
      );
      // Local state is updated via the snapshot listener in useEffect, 
      // but we can update it immediately for better UX if we want.
      // However, since we have a real-time listener, it's safer to let the listener handle it
      // or update local state manually if latency is an issue.
      setShiftsData(prev => ({ ...prev, [dateStr]: shift }));
    } catch (error) {
      console.error("Error adding shift:", error);
    }
  };

  const deleteShiftLocal = async (dateStr: string) => {
    const user = getCurrentUser();
    if (!user) return;
    try {
      await import("@/lib/firestore").then(({ deleteShift }) => 
        deleteShift(user.uid, dateStr)
      );
      setShiftsData(prev => {
        const copy = { ...prev };
        delete copy[dateStr];
        return copy;
      });
    } catch (error) {
      console.error("Error deleting shift:", error);
    }
  };

  const bulkAddShifts = async (newShifts: Record<string, ShiftData>) => {
    const user = getCurrentUser();
    if (!user) return;
    try {
      const { createShift } = await import("@/lib/firestore");
      // Use Promise.all for batching or just loop. Firestore batch is better but this is simpler for now.
      const promises = Object.entries(newShifts).map(([dateStr, shift]) => 
        createShift(user.uid, dateStr, shift)
      );
      await Promise.all(promises);
      setShiftsData(prev => ({ ...prev, ...newShifts }));
    } catch (error) {
      console.error("Error in bulk adding shifts:", error);
    }
  };

  const setTheme = (newTheme: ThemeMode) => {
    const safeTheme = normalizeTheme(newTheme);
    setThemeState(safeTheme);
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.documentElement.classList.remove("dark");
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { theme: safeTheme }).catch((error) =>
        console.error("Error updating theme:", error),
      );
    }
  };

  const setMustChangePassword = (val: boolean) => {
    setMustChangePasswordState(val);
    const user = getCurrentUser();
    if (user) {
      updateUserProfile(user.uid, { mustChangePassword: val }).catch((error) =>
        console.error("Error updating mustChangePassword:", error),
      );
    }
  };

  // Handle foreground messages globally
  useEffect(() => {
    let unsubscribe = () => {};
    import("@/lib/notifications").then(({ listenForForegroundMessages, showLocalNotification, notificationsSupported }) => {
      notificationsSupported().then((supported) => {
        if (!supported) return;
        unsubscribe = listenForForegroundMessages((title, body) => {
          showLocalNotification(title, body).catch(err => console.error("Foreground notify error:", err));
        });
      });
    });
    return () => unsubscribe();
  }, []);

  return (
    <SettingsContext.Provider value={{ 
      hourlyRate, setHourlyRate, 
      userName, setUserName, 
      userRole, setUserRole, 
      shiftsData, setShiftsData,
      addShift,
      deleteShift: deleteShiftLocal,
      bulkAddShifts,
      budgetsData, setBudgetsData,
      theme, setTheme,
      isNavHidden, setIsNavHidden,
      mustChangePassword, setMustChangePassword,
      isHydrated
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
