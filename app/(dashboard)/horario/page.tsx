"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon,
  Clock,
  Coffee,
  CheckCircle2,
  Plus,
  X,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings, CashBreakdown, ShiftData } from "@/app/contexts/SettingsContext";
import { ThemeSwitcher } from "@/app/components/ThemeSwitcher";

// Helper para obtener los días de la semana actual
const getDaysOfWeek = (currentDate: Date) => {
  const day = currentDate.getDay();
  // Ajustar para que la semana empiece el Lunes (1) en lugar de Domingo (0)
  const diff = currentDate.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(currentDate.setDate(diff));

  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
};

// Helper para obtener los días del mes (grilla de 42 días)
const getDaysOfMonth = (currentDate: Date) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);

  let startOffset = firstDay.getDay() - 1;
  if (startOffset === -1) startOffset = 6; // Domingo = 6

  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - startOffset);

  return Array.from({ length: 42 }).map((_, i) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    return d;
  });
};

// Historial global migrado a SettingsContext

const DIES_ES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIES_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MESES_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const premiumFontStyle = {
  fontFamily: "var(--font-space-grotesk), var(--font-geist-sans), sans-serif",
} as const;

const useMediaQuery = (query: string): boolean => {
  const getMatches = (q: string): boolean => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(q).matches;
    }
    return false;
  };

  const [matches, setMatches] = useState(() => getMatches(query));

  useEffect(() => {
    const media = window.matchMedia(query);
    
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', listener);
    
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
};

const useSwipeGesture = (
  ref: React.RefObject<HTMLDivElement | null>,
  onSwipeLeft: () => void,
  onSwipeRight: () => void,
  minSwipeDistance = 50
) => {
  const touchStart = useRef<number | null>(null);
  const touchEnd = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      touchEnd.current = null;
      touchStart.current = e.touches[0].clientX;
    };

    const onTouchMove = (e: TouchEvent) => {
      touchEnd.current = e.touches[0].clientX;
    };

    const onTouchEnd = () => {
      if (!touchStart.current || !touchEnd.current) return;
      
      const distance = touchStart.current - touchEnd.current;
      const isLeftSwipe = distance > minSwipeDistance;
      const isRightSwipe = distance < -minSwipeDistance;
      
      if (isLeftSwipe) onSwipeLeft();
      if (isRightSwipe) onSwipeRight();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [ref, onSwipeLeft, onSwipeRight, minSwipeDistance]);
};

const PRESET_COLORS = [
  { name: "Azul", class: "bg-blue-500", var: "blue" },
  { name: "Morado", class: "bg-purple-500", var: "purple" },
  { name: "Verde", class: "bg-emerald-500", var: "emerald" },
  { name: "Naranja", class: "bg-orange-500", var: "orange" },
  { name: "Rosa", class: "bg-rose-500", var: "rose" },
];

const getColorClass = (colorVar?: string) => {
  switch(colorVar) {
    case "purple": return "bg-purple-500/15 text-purple-500 border-purple-500/30";
    case "emerald": return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
    case "orange": return "bg-orange-500/15 text-orange-500 border-orange-500/30";
    case "rose": return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    case "blue":
    default: return "bg-primary/15 text-primary border-primary/30";
  }
};

export default function Horario() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const weekDays = React.useMemo(() => getDaysOfWeek(new Date(currentDate)), [currentDate]);
  const monthDays = React.useMemo(() => getDaysOfMonth(new Date(currentDate)), [currentDate]);
  const [currentTime, setCurrentTime] = useState("");
  const [viewMode, setViewMode] = useState<"semana" | "mes">("semana");
  const mobileWeekRef = useRef<HTMLDivElement>(null);

  // Estados para Turnos
  const { hourlyRate, shiftsData, setShiftsData, userName } = useSettings();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [showBatchSuccess, setShowBatchSuccess] = useState(false);
  const [batchSelectedDates, setBatchSelectedDates] = useState<string[]>([]);
  const [batchRole, setBatchRole] = useState("Turno Día");
  const [batchColor, setBatchColor] = useState("blue");
  const [stagedShifts, setStagedShifts] = useState<{ id: string, dates: string[], role: string, startTime: string, endTime: string, color: string }[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("18:00");
  const [registerTotal, setRegisterTotal] = useState("");
  const [shiftLabel, setShiftLabel] = useState("Turno");

  // Estado para el Arqueo de Caja
  const [showDetailedRegister, setShowDetailedRegister] = useState(false);
  const [cashDetails, setCashDetails] = useState<CashBreakdown>({
    c50: 0, c100: 0, c500: 0,
    b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0,
    debit: 0
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const detailedRegisterTotal = React.useMemo(() => {
    const total =
      (cashDetails.c50 * 50) +
      (cashDetails.c100 * 100) +
      (cashDetails.c500 * 500) +
      (cashDetails.b1000 * 1000) +
      (cashDetails.b2000 * 2000) +
      (cashDetails.b5000 * 5000) +
      (cashDetails.b10000 * 10000) +
      (cashDetails.b20000 * 20000) +
      cashDetails.debit;
    return total > 0 ? total.toString() : "";
  }, [cashDetails]);

  const effectiveRegisterTotal = showDetailedRegister ? detailedRegisterTotal : registerTotal;

  const handleCashDetailChange = (field: keyof CashBreakdown, value: string) => {
    const num = parseInt(value) || 0;
    setCashDetails(prev => ({ ...prev, [field]: num }));
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const calculateEarnings = (start: string, end: string, rate: number) => {
    if (!start || !end) return 0;
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    let diff = (endH + endM / 60) - (startH + startM / 60);
    if (diff < 0) diff += 24; // Pasa la medianoche
    return Math.round(diff * rate);
  };

  const getShiftForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const existing = shiftsData[dateStr];

    if (existing) {
      return {
        ...existing,
        earnings: calculateEarnings(existing.startTime, existing.endTime, hourlyRate)
      };
    }

    return null;
  };

  const prevPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "semana") newDate.setDate(newDate.getDate() - 7);
    else newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "semana") newDate.setDate(newDate.getDate() + 7);
    else newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  useSwipeGesture(mobileWeekRef, nextPeriod, prevPeriod);

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const isCurrentPeriod = (() => {
    const today = new Date();
    if (viewMode === "semana") {
      const d = today.getDay();
      const todayMonday = new Date(today);
      todayMonday.setDate(today.getDate() - d + (d === 0 ? -6 : 1));

      const currD = currentDate.getDay();
      const currentMonday = new Date(currentDate);
      currentMonday.setDate(currentDate.getDate() - currD + (currD === 0 ? -6 : 1));

      return todayMonday.toDateString() === currentMonday.toDateString();
    } else {
      return currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear();
    }
  })();

  const getVisibleShiftsList = () => {
    let filtered: ShiftData[] = [];
    if (viewMode === "mes") {
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const prefix = `${year}-${month}`;
      filtered = Object.keys(shiftsData)
        .filter(dateStr => dateStr.startsWith(prefix))
        .map(dateStr => getShiftForDate(new Date(dateStr + "T00:00:00"))!)
        .filter(Boolean);
    } else {
      if (weekDays.length < 7) return [];
      const startStr = weekDays[0].toISOString().split('T')[0];
      const endStr = weekDays[6].toISOString().split('T')[0];
      filtered = Object.keys(shiftsData)
        .filter(dateStr => dateStr >= startStr && dateStr <= endStr)
        .map(dateStr => getShiftForDate(new Date(dateStr + "T00:00:00"))!)
        .filter(Boolean);
    }
    return filtered.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  };

  const visibleShifts = getVisibleShiftsList();

  const handleSaveShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;

    const dateStr = selectedDate.toISOString().split('T')[0];
    const earnings = calculateEarnings(startTime, endTime, hourlyRate);
    const existing = shiftsData[dateStr] || getShiftForDate(selectedDate);

    const newShift: ShiftData = {
      dateStr,
      startTime,
      endTime,
      role: shiftLabel || (existing ? existing.role : "Turno"),
      location: "",
      earnings,
      registerTotal: effectiveRegisterTotal ? parseInt(effectiveRegisterTotal, 10) : undefined,
      cashBreakdown: showDetailedRegister ? cashDetails : undefined,
      isExtra: existing ? existing.isExtra : true
    };

    setShiftsData(prev => ({ ...prev, [dateStr]: newShift }));
    setIsModalOpen(false);
  };

  const handleDeleteShift = () => {
    if (!selectedDate) return;
    const dateStr = selectedDate.toISOString().split('T')[0];
    
    setShiftsData(prev => {
      const newData = { ...prev };
      delete newData[dateStr];
      return newData;
    });
    
    setIsModalOpen(false);
  };

  const handleStageShifts = () => {
    if (batchSelectedDates.length === 0) return;
    setStagedShifts(prev => [
      ...prev,
      {
        id: Math.random().toString(),
        dates: [...batchSelectedDates],
        role: batchRole,
        startTime,
        endTime,
        color: batchColor
      }
    ]);
    setBatchSelectedDates([]);
  };

  const handleRemoveStaged = (id: string) => {
    setStagedShifts(prev => prev.filter(s => s.id !== id));
  };

  const handleBatchSave = () => {
    if (stagedShifts.length === 0) return;
    
    const newShifts = { ...shiftsData };
    
    stagedShifts.forEach(stage => {
      const earnings = calculateEarnings(stage.startTime, stage.endTime, hourlyRate);
      stage.dates.forEach(dateStr => {
        newShifts[dateStr] = {
          dateStr,
          startTime: stage.startTime,
          endTime: stage.endTime,
          role: stage.role,
          location: "",
          earnings,
          isExtra: false,
          color: stage.color
        };
      });
    });

    setShiftsData(newShifts);
    setShowBatchSuccess(true);
    setTimeout(() => {
      setShowBatchSuccess(false);
      setStagedShifts([]);
      setBatchSelectedDates([]);
      setIsBatchModalOpen(false);
    }, 2000);
  };

  const toggleColumn = (colIndex: number) => {
    const daysInColumn = monthDays.filter((date, i) => {
      const isCurrentMonth = date.getMonth() === currentDate.getMonth();
      return isCurrentMonth && (i % 7 === colIndex);
    }).map(d => d.toISOString().split('T')[0]);

    setBatchSelectedDates(prev => {
      const allSelected = daysInColumn.every(d => prev.includes(d));
      if (allSelected) {
        return prev.filter(d => !daysInColumn.includes(d));
      } else {
        const newSet = new Set([...prev, ...daysInColumn]);
        return Array.from(newSet);
      }
    });
  };

  const openModal = (date: Date) => {
    setSelectedDate(date);
    const existing = getShiftForDate(date);
    if (existing) {
      setStartTime(existing.startTime);
      setEndTime(existing.endTime);
      setShiftLabel(existing.role || "Turno");
      setRegisterTotal(existing.registerTotal ? existing.registerTotal.toString() : "");
      if (existing.cashBreakdown) {
        setCashDetails(existing.cashBreakdown);
        setShowDetailedRegister(true);
      } else {
        setCashDetails({ c50: 0, c100: 0, c500: 0, b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0, debit: 0 });
        setShowDetailedRegister(false);
      }
    } else {
      setStartTime("10:00");
      setEndTime("18:00");
      setShiftLabel("Turno");
      setRegisterTotal("");
      setCashDetails({ c50: 0, c100: 0, c500: 0, b1000: 0, b2000: 0, b5000: 0, b10000: 0, b20000: 0, debit: 0 });
      setShowDetailedRegister(false);
    }
    setIsModalOpen(true);
  };

  return (
    <>
      <div className="relative z-10 p-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="max-w-6xl mx-auto space-y-6">

          {/* HEADER - Prominent for mobile */}
          <motion.header
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xs sm:text-sm font-medium text-muted-foreground uppercase tracking-widest">
                  Tu Horario
                </h2>
                <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-primary/10 text-primary text-[8px] sm:text-xs font-bold shadow-[0_0_15px_rgba(var(--primary),0.2)] animate-pulse">
                  En Vivo {currentTime && `• ${currentTime}`}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mt-1">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight text-foreground capitalize" style={premiumFontStyle}>
                  {MESES_ES[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h1>

                {/* Premium Date Navigation */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={goToToday}
                    disabled={isCurrentPeriod}
                    className={cn(
                      "px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300",
                      isCurrentPeriod
                        ? "bg-muted/30 text-muted-foreground/50 cursor-default"
                        : "bg-primary text-primary-foreground hover:bg-primary/90 hover:scale-105 shadow-md hover:shadow-primary/25 cursor-pointer"
                    )}
                  >
                    Hoy
                  </button>

                  <div className="flex items-center bg-card/50 border border-border/50 rounded-lg sm:rounded-xl p-1 shadow-sm backdrop-blur-md">
                    <button onClick={prevPeriod} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg sm:rounded-lg transition-colors group">
                      <ChevronLeft className="w-4 sm:w-5 h-4 sm:h-5 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                    <div className="w-[1px] h-4 sm:h-5 bg-border/50 mx-0.5 sm:mx-1" />
                    <button onClick={nextPeriod} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg sm:rounded-lg transition-colors group">
                      <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 mt-4 sm:mt-0 flex-wrap">
              <button
                onClick={() => setIsBatchModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-md hover:shadow-primary/25"
              >
                <CalendarIcon className="w-4 h-4" /> Planificar
              </button>

              {/* View Toggle */}
              <div className="flex items-center bg-card/50 border border-border/50 rounded-xl p-1">
                <button
                  onClick={() => setViewMode("semana")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    viewMode === "semana" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <List className="w-4 h-4" /> <span className="hidden sm:inline">Semana</span>
                </button>
                <button
                  onClick={() => setViewMode("mes")}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    viewMode === "mes" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <LayoutGrid className="w-4 h-4" /> <span className="hidden sm:inline">Mes</span>
                </button>
              </div>

              <ThemeSwitcher />
              
              <Link href="/perfil" className="h-10 sm:h-11 lg:h-12 w-10 sm:w-11 lg:w-12 rounded-full bg-gradient-to-tr from-primary to-secondary p-0.5 cursor-pointer hover:scale-105 transition-transform block">
                <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
                  <span className="text-base sm:text-lg lg:text-xl font-bold text-foreground">{userName?.charAt(0).toUpperCase()}</span>
                </div>
              </Link>
            </div>
          </motion.header>

          {/* SCHEDULE GRID */}
<AnimatePresence mode="wait">
            {viewMode === "semana" ? (
              <>
                {/* Mobile: Horizontal scroll */}
                <motion.div
                  key="semana-mobile"
                  ref={mobileWeekRef}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="lg:hidden flex gap-2 overflow-x-auto pb-4 -mx-4 px-4 snap-x"
                >
                  {weekDays.map((date, index) => {
                    const today = isToday(date);
                    const details = getShiftForDate(date);

                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05, duration: 0.4 }}
                        onClick={() => openModal(date)}
                        className={cn(
                          "flex-shrink-0 w-[140px] h-[140px] rounded-xl border p-3 relative overflow-hidden snap-start",
                          today
                            ? "bg-card border-primary ring-2 ring-primary/30"
                            : "bg-card/40 border-border/50"
                        )}
                      >
                        {today && (
                          <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
                        )}

                        <div className="mb-2">
                          <h3 className={cn("text-xs font-bold", today ? "text-primary" : "text-muted-foreground")}>
                            {DIES_CORTOS[date.getDay()]}
                          </h3>
                          <p className="text-lg font-bold text-foreground">{date.getDate()}</p>
                        </div>

                        {details ? (
                          <div className="space-y-1">
                            <p className="text-[10px] font-semibold truncate">{details.role}</p>
                            <p className="text-[9px] text-muted-foreground">{details.startTime}-{details.endTime}</p>
                            {details.earnings ? (
                              <p className="text-[10px] text-green-500 font-medium">+${(details.earnings/1000).toFixed(1)}k</p>
                            ) : (
                              <p className="text-[10px] text-green-500">OK</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[10px] text-muted-foreground mt-2">Libre</p>
                        )}
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Desktop: Grid original */}
                <motion.div
                  key="semana-desktop"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="hidden lg:grid grid-cols-1 lg:grid-cols-7 gap-4"
                >
                  {weekDays.map((date, index) => {
                    const today = isToday(date);
                    const details = getShiftForDate(date);

                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05, duration: 0.4 }}
                        onClick={() => openModal(date)}
                        className={cn(
                          "flex flex-col h-[280px] rounded-2xl border p-4 relative overflow-hidden group cursor-pointer",
                          today
                            ? "bg-card border-primary shadow-[0_0_30px_-5px_rgba(var(--primary),0.3)]"
                            : "bg-card/40 border-border/50 hover:bg-card/80"
                        )}
                      >
                        {today && (
                          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary" />
                        )}

                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-bold">{DIES_ES[date.getDay()]}</h3>
                            <p className="text-sm text-muted-foreground">
                              {date.getDate()} de {MESES_ES[date.getMonth()].slice(0, 3)}
                            </p>
                          </div>
                          {today && (
                            <span className="flex h-3 w-3 relative">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                              <span className="relative inline-flex h-3 w-3 rounded-full bg-primary"></span>
                            </span>
                          )}
                        </div>

                        <div className="flex-1 flex flex-col justify-center">
                          {details ? (
                            <div className="space-y-3">
                              <div className={cn("p-4 rounded-2xl relative border", getColorClass(details.color))}>
                                <h4 className="text-base font-bold mb-1">{details.role}</h4>
                                <div className="flex items-center gap-2 text-sm">
                                  <Clock className="w-4 h-4" />
                                  <span>{details.startTime} - {details.endTime}</span>
                                </div>
                              </div>
                              <div className="space-y-1 px-1">
                                {details.registerTotal !== undefined && (
                                  <div className="flex items-center gap-2 text-sm text-blue-400">
                                    <DollarSign className="w-4 h-4" />
                                    <span>Recaudado: ${details.registerTotal.toLocaleString('es-CL')}</span>
                                  </div>
                                )}
                                {details.earnings ? (
                                  <div className="flex items-center gap-2 text-sm text-green-500/80">
                                    <DollarSign className="w-4 h-4" />
                                    <span>Ganancia: ${details.earnings.toLocaleString('es-CL')}</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 text-sm text-green-500/80">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Confirmado</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center text-center space-y-3 opacity-50">
                              <Coffee className="w-8 h-8" />
                              <p className="font-medium">Día Libre</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </>
            ) : (
              <motion.div
                key="mes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-card/40 border border-border/50 rounded-2xl sm:rounded-3xl overflow-hidden backdrop-blur-xl"
              >
                {/* Header Días */}
                <div className="grid grid-cols-7 border-b border-border/50 bg-muted/20">
                  {DIES_CORTOS.map((dia) => (
                    <div key={dia} className="py-2 sm:py-4 text-[9px] sm:text-xs lg:text-sm font-bold text-muted-foreground uppercase tracking-wider">
                      {dia}
                    </div>
                  ))}
                </div>
                {/* Grid Mes */}
                <div className="grid grid-cols-7">
                  {monthDays.map((date, index) => {
                    const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                    const today = isToday(date);
                    const details = getShiftForDate(date);

                    return (
                      <div
                        key={index}
                        onClick={() => openModal(date)}
                        className={cn(
                          "min-h-[50px] sm:min-h-[60px] lg:min-h-[80px] p-1 sm:p-1.5 lg:p-2 border-r border-b border-border/30 cursor-pointer transition-colors relative group",
                          !isCurrentMonth ? "bg-background/40 opacity-30 sm:opacity-40 hover:opacity-60" : "hover:bg-muted/30",
                          today && isCurrentMonth && "bg-primary/5"
                        )}
                      >
                        {today && isCurrentMonth && <div className="absolute top-0 left-0 w-full h-0.5 bg-primary" />}
                        <div className="flex justify-between items-start mb-0.5 sm:mb-1">
                          <span className={cn(
                            "text-[10px] sm:text-xs lg:text-sm font-medium w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full",
                            today && isCurrentMonth ? "bg-primary text-primary-foreground font-bold" : "text-foreground/80"
                          )}>
                            {date.getDate()}
                          </span>
                        </div>

                        {details && (
                          <div className={cn(
                            "mt-0.5 px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[10px] lg:text-xs font-semibold leading-tight border",
                            getColorClass(details.color)
                          )}>
                            <div className="flex items-center justify-between gap-0.5">
                              <span className="truncate">{details.startTime}</span>
                              {details.registerTotal !== undefined && (
                                <span className="hidden sm:inline opacity-80 font-normal">
                                  ${(details.registerTotal / 1000).toFixed(0)}k
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>


          {/* EARNINGS STRIP */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="mt-6 sm:mt-8 bg-card border border-border/60 rounded-xl sm:rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row items-stretch divide-y sm:divide-y-0 sm:divide-x divide-border/50">
              {/* Main Stat */}
              <div className="flex-[2] p-3 sm:p-4 lg:p-8">
                <p className="text-[8px] sm:text-[9px] lg:text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5 sm:mb-2 lg:mb-3">
                  Ganancias · {viewMode === "mes" ? MESES_ES[currentDate.getMonth()] : "Esta Semana"}
                </p>
                <p className="text-xl sm:text-2xl lg:text-5xl font-extrabold text-foreground tracking-tight tabular-nums">
                  ${(viewMode === "semana" ? weekDays : monthDays).reduce((acc, date) => {
                    const d = getShiftForDate(date);
                    if (viewMode === "mes" && date.getMonth() !== currentDate.getMonth()) return acc;
                    return acc + (d?.earnings || 0);
                  }, 0).toLocaleString('es-CL')}
                </p>
              </div>
              {/* Turnos */}
              <div className="flex-1 p-3 sm:p-4 lg:p-8 flex flex-col justify-center">
                <p className="text-[8px] sm:text-[9px] lg:text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5 sm:mb-1">Turnos</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground tabular-nums">{visibleShifts.length}</p>
              </div>
              {/* Horas */}
              <div className="flex-1 p-3 sm:p-4 lg:p-8 flex flex-col justify-center">
                <p className="text-[8px] sm:text-[9px] lg:text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5 sm:mb-1">Horas</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground tabular-nums">
                  {visibleShifts.reduce((acc, shift) => {
                    const [sh, sm] = shift.startTime.split(':').map(Number);
                    const [eh, em] = shift.endTime.split(':').map(Number);
                    let diff = (eh + em/60) - (sh + sm/60);
                    if (diff < 0) diff += 24;
                    return acc + diff;
                  }, 0).toFixed(0)}<span className="text-xs sm:text-sm lg:text-lg text-muted-foreground font-semibold ml-0.5">h</span>
                </p>
              </div>
            </div>
          </motion.div>
          
          {/* DESGLOSE DE TURNOS */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="mt-6 sm:mt-8 overflow-x-auto"
          >
            <div className="rounded-2xl sm:rounded-[2rem] overflow-hidden border border-border/60 bg-card shadow-sm min-w-[600px]">
              {/* Table Header */}
              <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between border-b border-border/50">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-1 h-4 sm:h-6 rounded-full bg-primary" />
                  <h2 className="text-base sm:text-xl font-black text-foreground tracking-tight" style={premiumFontStyle}>
                    Desglose
                  </h2>
                </div>
                <span className="bg-muted text-muted-foreground text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-1 rounded-full uppercase tracking-wider">
                  {visibleShifts.length} {visibleShifts.length === 1 ? "turno" : "turnos"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-muted/30">
                      <th className="px-4 py-3 text-[8px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Fecha</th>
                      <th className="px-2 py-3 text-[8px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Nombre</th>
                      <th className="px-2 py-3 text-[8px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Horario</th>
                      <th className="px-2 py-3 text-[8px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap">Ganancia</th>
                      <th className="px-4 py-3 text-[8px] font-black uppercase tracking-[0.15em] text-muted-foreground whitespace-nowrap text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleShifts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 sm:py-20 text-center">
                          <div className="flex flex-col items-center gap-2 sm:gap-3 text-muted-foreground">
                            <div className="w-10 sm:w-16 h-10 sm:h-16 rounded-full bg-muted flex items-center justify-center">
                              <Clock className="w-4 sm:w-7 h-4 sm:h-7 opacity-50" />
                            </div>
                            <p className="text-xs sm:text-sm font-medium">No hay turnos en este periodo.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      visibleShifts.map((shift, i) => {
                        const d = new Date(shift.dateStr + "T00:00:00");
                        const isTodayShift = shift.dateStr === new Date().toISOString().split('T')[0];
                        const isPast = d < new Date(new Date().setHours(0,0,0,0));
                        
                        return (
                          <tr
                            key={i}
                            onClick={() => openModal(d)}
                            className="border-t border-border/40 hover:bg-muted/30 transition-colors cursor-pointer group"
                          >
                            <td className="px-4 py-3 sm:py-5 whitespace-nowrap">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className="flex flex-col items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-muted/60 border border-border/50 shrink-0">
                                  <span className="text-[7px] sm:text-[9px] font-black text-muted-foreground uppercase leading-none">{DIES_ES[d.getDay()].substring(0,3)}</span>
                                  <span className="text-xs sm:text-lg font-black text-foreground leading-none">{d.getDate()}</span>
                                </div>
                                {isTodayShift && (
                                  <span className="bg-primary text-primary-foreground text-[7px] sm:text-[9px] font-black px-1.5 sm:px-2 py-0.5 rounded-full uppercase tracking-wide">Hoy</span>
                                )}
                              </div>
                            </td>
                            <td className="px-2 sm:py-5 whitespace-nowrap">
                              <div className="flex items-center gap-1.5 sm:gap-2.5">
                                <div
                                  className="w-2 h-2 sm:w-3 sm:h-3 rounded-full shrink-0 ring-1 sm:ring-2 ring-offset-1 sm:ring-offset-2 ring-offset-card"
                                  style={{ backgroundColor: shift.color || 'var(--primary)' }}
                                />
                                <span className="font-bold text-foreground text-xs sm:text-sm group-hover:text-primary transition-colors">{shift.role}</span>
                              </div>
                            </td>
                            <td className="px-2 sm:py-5 whitespace-nowrap">
                              <div className="flex items-center gap-1 sm:gap-2 bg-muted/50 rounded-md sm:rounded-lg px-2 sm:px-3 py-1 sm:py-1.5 w-fit">
                                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted-foreground" />
                                <span className="text-xs sm:text-sm font-semibold text-foreground">{shift.startTime} – {shift.endTime}</span>
                              </div>
                            </td>
                            <td className="px-2 sm:py-5 whitespace-nowrap">
                              <span className="font-black text-primary text-sm sm:text-base">
                                ${shift.earnings.toLocaleString('es-CL')}
                              </span>
                            </td>
                            <td className="px-4 sm:py-5 whitespace-nowrap text-right">
                              {isTodayShift ? (
                                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[11px] font-black bg-orange-500/10 text-orange-500 border border-orange-500/20">
                                  <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                  <span className="hidden sm:inline">En Curso</span>
                                </span>
                              ) : isPast ? (
                                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[11px] font-black bg-green-500/10 text-green-500 border border-green-500/20">
                                  <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-green-500" />
                                  <span className="hidden sm:inline">Completado</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[11px] font-black bg-blue-500/10 text-blue-500 border border-blue-500/20">
                                  <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-blue-500" />
                                  <span className="hidden sm:inline">Próximo</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </div>
      </div>


      {/* MODAL TURNOS EXTRAS */}
      <AnimatePresence>
        {isModalOpen && selectedDate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-card border border-border/50 rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 w-full sm:max-w-md shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-3 sm:top-4 right-3 sm:right-4 p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-1 pr-8" style={premiumFontStyle}>{getShiftForDate(selectedDate) ? "Editar Turno" : "Añadir Turno"}</h2>
              <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                {DIES_ES[selectedDate.getDay()]}, {selectedDate.getDate()} de {MESES_ES[selectedDate.getMonth()]} del {selectedDate.getFullYear()}
              </p>

              <form onSubmit={handleSaveShift} className="space-y-3 sm:space-y-4">
                {/* Nombre / Etiqueta del turno */}
                <div className="space-y-1.5 sm:space-y-2">
                  <label className="text-xs sm:text-sm font-medium text-foreground">Nombre del Turno</label>
                  <input
                    type="text"
                    value={shiftLabel}
                    onChange={(e) => setShiftLabel(e.target.value)}
                    placeholder="Ej: Turno Mañana..."
                    className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1">
                    {["Turno", "Mañana", "Tarde", "Noche", "Extra"].map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setShiftLabel(s)}
                        className="text-[10px] sm:text-xs px-2 sm:px-3 py-1 rounded-full bg-muted/60 hover:bg-primary/10 hover:text-primary border border-border/50 transition-colors"
                      >{s}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="text-xs sm:text-sm font-medium text-foreground">Inicio</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="text-xs sm:text-sm font-medium text-foreground">Fin</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4 mt-3 sm:mt-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-medium text-foreground">Caja Recaudada</label>
                    <button
                      type="button"
                      onClick={() => setShowDetailedRegister(!showDetailedRegister)}
                      className="text-[9px] sm:text-xs text-primary font-bold hover:underline bg-primary/10 px-2 sm:px-3 py-1 rounded-full transition-colors"
                    >
                      {showDetailedRegister ? "Rápido" : "Detallado"}
                    </button>
                  </div>

                  {!showDetailedRegister ? (
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-muted-foreground" />
                      <input
                        type="number"
                        placeholder="Ej: 150000"
                        value={registerTotal}
                        onChange={(e) => setRegisterTotal(e.target.value)}
                        className="w-full bg-muted/50 border border-border/50 rounded-xl pl-9 sm:pl-10 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  ) : (
                    <div className="p-3 sm:p-4 rounded-xl border border-border/50 bg-muted/20 space-y-3 sm:space-y-4">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Ingresa <b>cantidad</b> de monedas/billetes:</p>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">$50</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c50 || ""} onChange={e => handleCashDetailChange('c50', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">$100</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c100 || ""} onChange={e => handleCashDetailChange('c100', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">$500</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.c500 || ""} onChange={e => handleCashDetailChange('c500', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-green-500/80 font-bold uppercase">$1k</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b1000 || ""} onChange={e => handleCashDetailChange('b1000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-green-500/80 font-bold uppercase">$2k</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b2000 || ""} onChange={e => handleCashDetailChange('b2000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-green-500/80 font-bold uppercase">$5k</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b5000 || ""} onChange={e => handleCashDetailChange('b5000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-blue-500/80 font-bold uppercase">$10k</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b10000 || ""} onChange={e => handleCashDetailChange('b10000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] sm:text-[10px] text-blue-500/80 font-bold uppercase">$20k</label>
                          <input type="number" min="0" placeholder="0" value={cashDetails.b20000 || ""} onChange={e => handleCashDetailChange('b20000', e.target.value)} className="w-full bg-card border border-border/50 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs sm:text-sm outline-none focus:border-primary" />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border/50 space-y-1">
                        <label className="text-[10px] sm:text-[11px] text-purple-400 font-bold uppercase">Débito</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="¿Tarjeta?"
                          value={cashDetails.debit || ""}
                          onChange={e => handleCashDetailChange('debit', e.target.value)}
                          className="w-full bg-card border border-purple-500/30 rounded-lg px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:ring-2 focus:ring-purple-400 outline-none"
                        />
                      </div>

                      <div className="pt-2 flex items-center justify-between font-bold border-t border-border/50">
                        <span className="text-xs sm:text-sm">Total:</span>
                        <span className="text-sm sm:text-lg text-primary">${parseInt(detailedRegisterTotal || "0", 10).toLocaleString('es-CL')}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-between mt-3 sm:mt-4">
                  <span className="text-xs sm:text-sm font-medium text-green-500/80">Ganancia Est.:</span>
                  <span className="text-lg sm:text-xl font-bold text-green-500">
                    ${calculateEarnings(startTime, endTime, hourlyRate).toLocaleString('es-CL')}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground text-right">* ${hourlyRate.toLocaleString('es-CL')}/hr</p>

                <div className="flex gap-2 sm:gap-3 mt-2 sm:mt-3">
                  {getShiftForDate(selectedDate) && (
                    <button
                      type="button"
                      onClick={handleDeleteShift}
                      className="w-1/3 py-3 sm:py-4 bg-red-500/10 text-red-500 font-bold rounded-xl sm:rounded-2xl hover:bg-red-500/20 transition-colors border border-red-500/20 shadow-sm text-xs sm:text-sm"
                    >
                      Eliminar
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-3 sm:py-4 bg-primary text-primary-foreground font-bold rounded-xl sm:rounded-2xl hover:bg-primary/90 transition-colors shadow-md hover:shadow-primary/25 text-xs sm:text-sm"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL PLANIFICAR MES - STAGING UI */}
      <AnimatePresence>
        {isBatchModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm p-2 sm:p-4 lg:p-8"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-6xl bg-card border border-border shadow-2xl rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col lg:flex-row h-[85vh] sm:h-[80vh] lg:h-[80vh] relative"
            >
              <button
                onClick={() => { setIsBatchModalOpen(false); setStagedShifts([]); setBatchSelectedDates([]); }}
                className="absolute top-2 right-2 sm:top-4 sm:right-4 lg:hidden p-2 text-muted-foreground hover:bg-muted rounded-full z-50"
              >
                <X className="w-5 h-5" />
              </button>

              {showBatchSuccess ? (
                <div className="w-full h-full flex flex-col items-center justify-center py-8 sm:py-12 space-y-3 sm:space-y-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-16 h-16 sm:w-24 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 sm:w-12 sm:h-12" />
                  </motion.div>
                  <h2 className="text-xl sm:text-3xl font-bold text-foreground" style={premiumFontStyle}>¡Guardado!</h2>
                  <p className="text-muted-foreground text-center text-sm">Turnos agendados.</p>
                </div>
              ) : (
                <>
                  {/* LEFT PANEL - CALENDAR */}
                  <div className="w-full lg:w-[40%] flex flex-col border-b lg:border-b-0 lg:border-r border-border bg-card/50 p-3 sm:p-4 lg:p-6">
                    <div className="mb-3 sm:mb-4 lg:mb-6">
                      <h2 className="text-lg sm:text-2xl font-bold text-foreground" style={premiumFontStyle}>Planificador</h2>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Selecciona los días.</p>
                    </div>

                    <div className="bg-muted/30 border border-border/50 rounded-lg sm:rounded-xl p-2 sm:p-3 lg:p-4 flex-1 overflow-auto">
                      <div className="grid grid-cols-7 mb-1.5 sm:mb-2">
                        {DIES_CORTOS.map((d, index) => (
                          <button 
                            key={d} 
                            onClick={() => toggleColumn(index)}
                            className="text-center text-[8px] sm:text-[10px] font-bold text-muted-foreground hover:bg-muted py-1 sm:py-1.5 rounded transition-colors uppercase"
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {monthDays.map((date, i) => {
                          const dateStr = date.toISOString().split('T')[0];
                          const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                          if (!isCurrentMonth) return <div key={i} className="aspect-square" />;
                          
                          const isSelected = batchSelectedDates.includes(dateStr);
                          const alreadyStaged = stagedShifts.find(s => s.dates.includes(dateStr));
                          const hasShift = !!shiftsData[dateStr] || !!alreadyStaged;
                          
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (hasShift && !alreadyStaged) return;
                                setBatchSelectedDates(prev => 
                                  isSelected ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
                                );
                              }}
                              className={cn(
                                "relative aspect-square flex items-center justify-center rounded text-[10px] sm:text-sm font-medium transition-all duration-200",
                                isSelected ? "bg-primary text-primary-foreground shadow-md scale-105" : 
                                alreadyStaged ? "bg-card border-2 border-dashed opacity-60 grayscale hover:grayscale-0" :
                                hasShift ? "bg-muted text-muted-foreground opacity-50 cursor-not-allowed" : 
                                "hover:bg-secondary bg-card border border-border/30 text-foreground"
                              )}
                              style={alreadyStaged ? { borderColor: `var(--${alreadyStaged.color}-500)` } : {}}
                            >
                              {date.getDate()}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* CENTER PANEL - SETTINGS */}
                  <div className="w-full lg:w-[35%] flex flex-col p-3 sm:p-4 lg:p-6 bg-card border-b lg:border-b-0 lg:border-r border-border">
                    <div className="mb-3 sm:mb-4 lg:mb-6">
                      <h3 className="text-base sm:text-lg font-bold text-foreground">Definir Horario</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">{batchSelectedDates.length} días seleccionados.</p>
                    </div>

                    <div className="space-y-4 sm:space-y-6 flex-1 overflow-y-auto pr-1 sm:pr-2">
                      <div className="space-y-2 sm:space-y-3 py-1">
                        <label className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase">Color</label>
                        <div className="flex gap-2 sm:gap-3 items-center px-1">
                          {PRESET_COLORS.map(c => (
                            <button
                              key={c.var}
                              onClick={() => setBatchColor(c.var)}
                              className={cn(
                                "w-7 h-7 sm:w-9 sm:h-9 rounded-full transition-all relative",
                                c.class,
                                batchColor === c.var
                                  ? "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110 shadow-lg"
                                  : "opacity-50 hover:opacity-100 hover:scale-105"
                              )}
                              title={c.name}
                            >
                              {batchColor === c.var && (
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-white drop-shadow" />
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5 sm:space-y-2">
                        <label className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase">Nombre</label>
                        <input
                          type="text"
                          value={batchRole}
                          onChange={(e) => setBatchRole(e.target.value)}
                          className="w-full bg-muted/50 border border-border/50 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:gap-4">
                        <div className="space-y-1.5 sm:space-y-2">
                          <label className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase">Entrada</label>
                          <input
                            type="time"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full bg-muted/50 border border-border/50 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                          />
                        </div>
                        <div className="space-y-1.5 sm:space-y-2">
                          <label className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase">Salida</label>
                          <input
                            type="time"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className="w-full bg-muted/50 border border-border/50 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm focus:ring-2 focus:ring-primary/50 outline-none text-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 sm:pt-4 mt-auto">
                      <button
                        onClick={handleStageShifts}
                        disabled={batchSelectedDates.length === 0}
                        className="w-full py-3 sm:py-4 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-lg sm:rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm"
                      >
                        <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                        Añadir ({batchSelectedDates.length})
                      </button>
                    </div>
                  </div>

                  {/* RIGHT PANEL - SUMMARY */}
                  <div className="w-full lg:w-[25%] flex flex-col p-3 sm:p-4 lg:p-6 bg-muted/10 relative">
                    <button
                      onClick={() => { setIsBatchModalOpen(false); setStagedShifts([]); setBatchSelectedDates([]); }}
                      className="absolute top-3 right-3 sm:top-4 sm:right-4 hidden lg:flex p-2 text-muted-foreground hover:bg-muted rounded-full z-50"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="mb-3 sm:mb-4 lg:mb-6">
                      <h3 className="text-base sm:text-lg font-bold text-foreground">Tu Mes</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Turnos готовos.</p>
                    </div>

                    <div className="flex-1 space-y-2 sm:space-y-3 overflow-y-auto pr-1 sm:pr-2">
                      {stagedShifts.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                          <CalendarIcon className="w-8 h-8 sm:w-10 mb-2" />
                          <p className="text-xs sm:text-sm">Sin turnos aún.</p>
                        </div>
                      ) : (
                        stagedShifts.map((stage) => {
                          const c = PRESET_COLORS.find(x => x.var === stage.color);
                          return (
                            <div key={stage.id} className={cn("p-2 sm:p-3 rounded-lg sm:rounded-xl border relative group", getColorClass(stage.color))}>
                              <button onClick={() => handleRemoveStaged(stage.id)} className="absolute top-1 right-1 p-1 bg-background/50 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white">
                                <X className="w-3 h-3" />
                              </button>
                              <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                                <span className={cn("w-2 h-2 rounded-full", c?.class)} />
                                <span className="font-bold text-xs sm:text-sm">{stage.role}</span>
                              </div>
                              <div className="text-[10px] sm:text-xs opacity-80 mb-1 sm:mb-2">{stage.startTime} - {stage.endTime}</div>
                              <div className="flex flex-wrap gap-1">
                                {stage.dates.slice(0, 5).map(d => {
                                  const date = new Date(d + "T00:00:00");
                                  return <span key={d} className="px-1 py-0.5 bg-background/50 rounded text-[8px] sm:text-[10px] font-bold">{DIES_CORTOS[date.getDay()]} {date.getDate()}</span>
                                })}
                                {stage.dates.length > 5 && (
                                  <span className="px-1 py-0.5 bg-background/50 rounded text-[8px] sm:text-[10px] font-bold">+{stage.dates.length - 5}</span>
                                )}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    <div className="pt-3 sm:pt-4 mt-auto">
                      <button
                        onClick={handleBatchSave}
                        disabled={stagedShifts.length === 0}
                        className="w-full py-3 sm:py-4 bg-foreground text-background hover:bg-foreground/90 font-bold rounded-lg sm:rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 sm:gap-2 shadow-xl text-xs sm:text-sm"
                      >
                        Confirmar
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
